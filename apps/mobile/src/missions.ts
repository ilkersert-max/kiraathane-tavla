import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";
import {
  clampProgress,
  dailyMissions,
  earnedMissionXp,
  isMissionComplete,
  levelInfo,
  missionDateKey,
  type DailyMissions,
  type LevelInfo,
  type Mission,
  type MissionKind,
} from "@tavla/engine";

/**
 * Günlük ustalık görevlerinin cihazdaki durumu.
 *
 * - Görev tanımları tarihten tohumlanır (motorda); burada yalnızca o günün
 *   ilerlemesi tutulur. Gün değişince ilerleme sıfırlanır, toplam XP kalır.
 * - Olaylar oyun ekranından gelir (maç, kırma, kusursuz hamle, bulmaca).
 * - Ekranlar `useMissions()` ile abone olur; XP/görev değişimi anında yansır.
 */
export interface MissionState {
  dateKey: string;
  totalXp: number;
  progress: Record<string, number>;
  /** Gün içinde bir kez sayılan olayların anahtarları (örn. bulmaca id'si). */
  seen: string[];
  bonusAwarded: boolean;
}

export interface MissionView extends Mission {
  value: number;
  done: boolean;
  percent: number;
}

export interface MissionSnapshot {
  dateKey: string;
  daily: DailyMissions;
  missions: MissionView[];
  level: LevelInfo;
  totalXp: number;
  completedCount: number;
  allDone: boolean;
  earnedToday: number;
  bonusEarned: boolean;
}

export interface MissionEventResult {
  completed: Mission[];
  gainedXp: number;
}

const STORAGE_KEY = "tavla-missions-v1";

/** İlk kurulumda maç geçmişinden devredilen XP (seviye sıfırdan başlamasın). */
export function seedXpFromStats(stats: { won: number; played: number }): number {
  return Math.max(0, stats.won * 40 + stats.played * 15);
}

let state: MissionState | null = null;
let daily: DailyMissions | null = null;
let snapshot: MissionSnapshot | null = null;
let initPromise: Promise<void> | null = null;
let seededXp = 0;
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) listener();
}

function persist(): void {
  if (!state) return;
  void AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => {});
}

function buildSnapshot(): MissionSnapshot | null {
  if (!state || !daily) return null;
  const missions: MissionView[] = daily.missions.map((mission) => {
    const value = state!.progress[mission.id] ?? 0;
    return {
      ...mission,
      value,
      done: isMissionComplete(mission, value),
      percent: Math.round((Math.min(value, mission.target) / mission.target) * 100),
    };
  });
  const completedCount = missions.filter((m) => m.done).length;
  const allDone = completedCount === missions.length;
  return {
    dateKey: state.dateKey,
    daily,
    missions,
    level: levelInfo(state.totalXp),
    totalXp: state.totalXp,
    completedCount,
    allDone,
    earnedToday:
      earnedMissionXp(daily, state.progress) +
      (state.bonusAwarded ? daily.bonusXp : 0),
    bonusEarned: state.bonusAwarded,
  };
}

function rebuild(): void {
  snapshot = buildSnapshot();
}

/** Gün değiştiyse ilerlemeyi sıfırlar; toplam XP korunur. */
function refreshDay(): boolean {
  if (!state || !daily) return false;
  const key = missionDateKey();
  if (state.dateKey === key) return false;
  state = {
    ...state,
    dateKey: key,
    progress: {},
    seen: [],
    bonusAwarded: false,
  };
  daily = dailyMissions(key);
  rebuild();
  persist();
  emit();
  return true;
}

/** Uygulama açılışında bir kez çağrılır (AuthContext istatistikleriyle). */
export function initMissions(seedXp = 0): Promise<void> {
  seededXp = seedXp;
  if (initPromise) return initPromise;
  initPromise = (async () => {
    let raw: Partial<MissionState> | null = null;
    try {
      const text = await AsyncStorage.getItem(STORAGE_KEY);
      if (text) raw = JSON.parse(text) as Partial<MissionState>;
    } catch {
      raw = null;
    }
    const hasHistory = typeof raw?.totalXp === "number";
    const base: MissionState = {
      dateKey: missionDateKey(),
      totalXp: hasHistory ? raw!.totalXp! : seedXp,
      progress: hasHistory && raw!.progress ? raw!.progress : {},
      seen: hasHistory && Array.isArray(raw!.seen) ? raw!.seen : [],
      bonusAwarded: hasHistory ? !!raw!.bonusAwarded : false,
    };
    if (raw?.dateKey && raw.dateKey !== base.dateKey) {
      // Eski günden kalan ilerleme taşınmaz.
      base.progress = {};
      base.seen = [];
      base.bonusAwarded = false;
    }
    state = base;
    daily = dailyMissions(base.dateKey);
    rebuild();
    persist();
    emit();
  })();
  return initPromise;
}

async function ensureReady(): Promise<void> {
  if (!initPromise) await initMissions(seededXp);
  await initPromise;
  refreshDay();
}

export function subscribeMissions(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getMissionSnapshot(): MissionSnapshot | null {
  return snapshot;
}

/**
 * Oyun içi olayı günün görevlerine işler.
 * `dedupeKey` verilirse aynı gün aynı olay ikinci kez sayılmaz (bulmaca id'si).
 */
export async function recordMissionEvent(
  kind: MissionKind,
  amount = 1,
  dedupeKey?: string,
): Promise<MissionEventResult | null> {
  await ensureReady();
  if (!state || !daily) return null;
  if (dedupeKey) {
    const token = `${state.dateKey}:${dedupeKey}`;
    if (state.seen.includes(token)) return null;
    state.seen = [...state.seen, token];
  }
  const completed: Mission[] = [];
  let gainedXp = 0;
  for (const mission of daily.missions) {
    if (mission.kind !== kind) continue;
    const prev = state.progress[mission.id] ?? 0;
    if (prev >= mission.target) continue;
    const next = clampProgress(mission, prev + amount);
    state.progress = { ...state.progress, [mission.id]: next };
    if (next >= mission.target) {
      gainedXp += mission.xp;
      completed.push(mission);
    }
  }
  if (completed.length > 0) {
    const allDone = daily.missions.every((m) =>
      isMissionComplete(m, state!.progress[m.id] ?? 0),
    );
    if (allDone && !state.bonusAwarded) {
      state.bonusAwarded = true;
      gainedXp += daily.bonusXp;
    }
    state.totalXp += gainedXp;
  }
  rebuild();
  persist();
  emit();
  return { completed, gainedXp };
}

/** Yeni günü elle kontrol eder (ekran odaklandığında). */
export function refreshMissionsDay(): void {
  refreshDay();
}

/** Ekranların görev/XP durumuna abone olduğu kanca. */
export function useMissions(): MissionSnapshot | null {
  const [snap, setSnap] = useState<MissionSnapshot | null>(() => snapshot);
  useEffect(() => {
    const unsubscribe = subscribeMissions(() => setSnap(snapshot));
    void ensureReady().then(() => setSnap(snapshot));
    const timer = setInterval(() => refreshDay(), 60_000);
    return () => {
      unsubscribe();
      clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return snap;
}
