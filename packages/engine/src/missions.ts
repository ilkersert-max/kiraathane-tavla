import { createRng, type Rng } from "./rng";

/**
 * Günlük ustalık görevleri ve seviye (XP) modeli.
 *
 * Görevler tarihten tohumlanır: aynı gün herkes aynı görevleri görür, ertesi
 * gün havuzdan farklı bir üçlü gelir. İlerleme oyun içi olaylarla (maç, kırma,
 * kusursuz hamle, bulmaca) beslenir; tamamlanan görev XP kazandırır ve toplam
 * XP seviyeyi belirler. Bu modül saftır (AsyncStorage/React yok), böylece
 * kurallar birim testleriyle doğrulanabilir.
 */
export type MissionKind =
  | "matchWin"
  | "gameFinished"
  | "checkerHit"
  | "perfectMove"
  | "puzzleSolved";

export interface Mission {
  id: string;
  kind: MissionKind;
  title: string;
  /** Kısa hedef metni, örn. "3 maç kazan". */
  detail: string;
  target: number;
  xp: number;
}

export interface DailyMissions {
  dateKey: string;
  missions: Mission[];
  /** Üç görev de bitince verilen ek XP. */
  bonusXp: number;
}

export interface LevelInfo {
  level: number;
  rank: string;
  totalXp: number;
  /** Bu seviyenin başladığı toplam XP. */
  levelFloor: number;
  /** Sonraki seviyenin başladığı toplam XP. */
  nextFloor: number;
  /** Seviye içinde kazanılan XP. */
  intoLevel: number;
  /** Seviyenin toplam XP genişliği. */
  span: number;
  /** Sonraki seviyeye yüzde (0-100, tam sayı). */
  percent: number;
  toNext: number;
}

interface MissionTemplate {
  kind: MissionKind;
  titles: readonly string[];
  /** "{n}" hedef sayısıyla değiştirilir. */
  details: readonly string[];
  min: number;
  max: number;
  baseXp: number;
  xpPerTarget: number;
}

const TEMPLATES: readonly MissionTemplate[] = [
  {
    kind: "matchWin",
    titles: ["Galibiyet Serisi", "Maç Avcısı", "Kazanma Vakti"],
    details: ["{n} maç kazan", "{n} galibiyet al"],
    min: 2,
    max: 3,
    baseXp: 45,
    xpPerTarget: 15,
  },
  {
    kind: "gameFinished",
    titles: ["Masa Başında", "Sabırlı Oyuncu", "Tam Gaz"],
    details: ["{n} maç tamamla", "{n} oyunu bitir"],
    min: 2,
    max: 4,
    baseXp: 25,
    xpPerTarget: 10,
  },
  {
    kind: "checkerHit",
    titles: ["Kırıcı", "Pul Avcısı", "Sert Savunma"],
    details: ["{n} pul kır", "rakibin {n} pulunu kır"],
    min: 3,
    max: 6,
    baseXp: 20,
    xpPerTarget: 8,
  },
  {
    kind: "perfectMove",
    titles: ["Kusursuz Hamle", "Usta Dokunuşu", "Altın Hamle"],
    details: ["{n} hamleyi kusursuz oyna", "{n} kusursuz tur tamamla"],
    min: 2,
    max: 4,
    baseXp: 30,
    xpPerTarget: 12,
  },
  {
    kind: "puzzleSolved",
    titles: ["Bulmaca Ustası", "Pozisyon Avcısı", "Zihin Jimnastiği"],
    details: ["{n} usta pozisyonu çöz", "{n} günlük bulmaca çöz"],
    min: 2,
    max: 3,
    baseXp: 40,
    xpPerTarget: 15,
  },
];

/** Günün görev sayısı ve tamamlama bonusu. */
export const MISSIONS_PER_DAY = 3;
const BONUS_XP = 60;

const RANKS: readonly { minLevel: number; name: string }[] = [
  { minLevel: 15, name: "Efsane" },
  { minLevel: 10, name: "Üstat" },
  { minLevel: 6, name: "Usta" },
  { minLevel: 3, name: "Oyuncu" },
  { minLevel: 1, name: "Çaylak" },
];

function randInt(rng: Rng, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

function pick<T>(rng: Rng, arr: readonly T[]): T {
  return arr[Math.floor(rng() * arr.length)]!;
}

function shuffle<T>(rng: Rng, input: readonly T[]): T[] {
  const arr = [...input];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j]!, arr[i]!];
  }
  return arr;
}

/** Hafta sonu hedefleri bir tık yükselir; gün içinde görevler sabittir. */
function weekendBoost(dateKey: string): number {
  const day = new Date(`${dateKey}T12:00:00Z`).getUTCDay();
  return day === 0 || day === 6 ? 1 : 0;
}

/**
 * Tarihten tohumlanan günlük görev üçlüsü. Havuzdan üç farklı tür seçilir;
 * hedef aralığı, başlık ve XP tohumla belirlenir (deterministik).
 */
export function dailyMissions(dateKey: string): DailyMissions {
  const rng = createRng(`missions:${dateKey}`);
  const boost = weekendBoost(dateKey);
  const pickedKinds = shuffle(rng, TEMPLATES).slice(0, MISSIONS_PER_DAY);
  const missions = pickedKinds.map((tpl, index): Mission => {
    const target = Math.min(
      tpl.max + boost,
      randInt(rng, tpl.min, tpl.max) + boost,
    );
    return {
      id: `${dateKey}:${index}:${tpl.kind}`,
      kind: tpl.kind,
      title: pick(rng, tpl.titles),
      detail: pick(rng, tpl.details).replace("{n}", String(target)),
      target,
      xp: tpl.baseXp + tpl.xpPerTarget * target,
    };
  });
  return { dateKey, missions, bonusXp: BONUS_XP };
}

/** Takvim günü anahtarı (yerel saat): "YYYY-MM-DD". */
export function missionDateKey(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Görev ilerlemesi hedefe ulaştı mı? */
export function isMissionComplete(mission: Mission, value: number): boolean {
  return value >= mission.target;
}

/** İlerlemeyi hedefe kırpar (aşırı sayaç birikmesini önler). */
export function clampProgress(mission: Mission, value: number): number {
  return Math.max(0, Math.min(mission.target, Math.floor(value)));
}

/** Bir günde kazanılabilecek toplam XP (görevler + bonus). */
export function dailyXpBudget(daily: DailyMissions): number {
  return daily.missions.reduce((sum, m) => sum + m.xp, daily.bonusXp);
}

/** Tamamlanan görevlerin XP'si (bonus ayrı). */
export function earnedMissionXp(
  daily: DailyMissions,
  progress: Readonly<Record<string, number>>,
): number {
  return daily.missions.reduce(
    (sum, m) => (isMissionComplete(m, progress[m.id] ?? 0) ? sum + m.xp : sum),
    0,
  );
}

/** Seviye eşiği: L seviyesine ulaşmak için gereken toplam XP. */
export function xpForLevel(level: number): number {
  const n = Math.max(1, Math.floor(level)) - 1;
  return 200 * n + 60 * n * n;
}

export function rankForLevel(level: number): string {
  const found = RANKS.find((r) => level >= r.minLevel);
  return found?.name ?? "Çaylak";
}

/**
 * Toplam XP'den seviye, unvan ve sonraki seviyeye ilerleme yüzdesini hesaplar.
 * Seviye 1'de başlar; eşikler kademeli büyür (200, 640, 1140, ... XP).
 */
export function levelInfo(totalXp: number): LevelInfo {
  const xp = Math.max(0, Math.floor(totalXp));
  let level = 1;
  while (level < 999 && xp >= xpForLevel(level + 1)) level++;
  const levelFloor = xpForLevel(level);
  const nextFloor = xpForLevel(level + 1);
  const span = nextFloor - levelFloor;
  const intoLevel = xp - levelFloor;
  return {
    level,
    rank: rankForLevel(level),
    totalXp: xp,
    levelFloor,
    nextFloor,
    intoLevel,
    span,
    percent: Math.max(0, Math.min(100, Math.round((intoLevel / span) * 100))),
    toNext: Math.max(0, nextFloor - xp),
  };
}
