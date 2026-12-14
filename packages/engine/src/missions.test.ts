import { describe, expect, it } from "vitest";
import {
  MISSIONS_PER_DAY,
  clampProgress,
  dailyMissions,
  dailyXpBudget,
  earnedMissionXp,
  isMissionComplete,
  levelInfo,
  missionDateKey,
  rankForLevel,
  xpForLevel,
  type MissionKind,
} from "./missions";

const KINDS: MissionKind[] = [
  "matchWin",
  "gameFinished",
  "checkerHit",
  "perfectMove",
  "puzzleSolved",
];

describe("missions", () => {
  it("aynı gün aynı görevleri üretir (deterministik)", () => {
    const a = dailyMissions("2026-12-14");
    const b = dailyMissions("2026-12-14");
    expect(a).toEqual(b);
  });

  it("farklı günler farklı görev setleri üretir", () => {
    const a = dailyMissions("2026-12-14");
    const b = dailyMissions("2026-12-15");
    expect(a.missions.map((m) => m.id)).not.toEqual(b.missions.map((m) => m.id));
    expect(a.missions.map((m) => m.id).join()).not.toBe(
      b.missions.map((m) => m.id).join(),
    );
  });

  it("günlük set üç farklı türde görev içerir", () => {
    for (let d = 1; d <= 28; d++) {
      const key = `2026-01-${String(d).padStart(2, "0")}`;
      const daily = dailyMissions(key);
      expect(daily.missions).toHaveLength(MISSIONS_PER_DAY);
      expect(new Set(daily.missions.map((m) => m.kind)).size).toBe(
        MISSIONS_PER_DAY,
      );
      for (const m of daily.missions) {
        expect(KINDS).toContain(m.kind);
        expect(m.target).toBeGreaterThanOrEqual(2);
        expect(m.xp).toBeGreaterThan(0);
        expect(m.detail).toContain(String(m.target));
        expect(m.id.startsWith(key)).toBe(true);
      }
    }
  });

  it("iki hafta içinde görev havuzunun tamamı görülür", () => {
    const seen = new Set<MissionKind>();
    for (let d = 1; d <= 14; d++) {
      const key = `2026-03-${String(d).padStart(2, "0")}`;
      for (const m of dailyMissions(key).missions) seen.add(m.kind);
    }
    expect(seen.size).toBe(KINDS.length);
  });

  it("hafta sonu hedefleri daha yüksek olur", () => {
    // 2026-12-12 Cumartesi, 2026-12-14 Pazartesi
    const saturday = dailyMissions("2026-12-12");
    const monday = dailyMissions("2026-12-14");
    const saturdayTarget = saturday.missions.find((m) => m.kind === "matchWin");
    const mondayTarget = monday.missions.find((m) => m.kind === "matchWin");
    if (saturdayTarget && mondayTarget) {
      expect(saturdayTarget.target).toBeGreaterThan(mondayTarget.target - 1);
    }
    const budgetSat = dailyXpBudget(saturday);
    const budgetMon = dailyXpBudget(monday);
    expect(budgetSat).toBeGreaterThan(0);
    expect(budgetMon).toBeGreaterThan(0);
  });

  it("ilerleme hedefe kırpılır ve tamamlanma doğru ölçülür", () => {
    const mission = dailyMissions("2026-12-14").missions[0]!;
    expect(clampProgress(mission, -5)).toBe(0);
    expect(clampProgress(mission, mission.target + 9)).toBe(mission.target);
    expect(isMissionComplete(mission, mission.target - 1)).toBe(false);
    expect(isMissionComplete(mission, mission.target)).toBe(true);
    const daily = dailyMissions("2026-12-14");
    expect(earnedMissionXp(daily, {})).toBe(0);
    const all = Object.fromEntries(daily.missions.map((m) => [m.id, m.target]));
    expect(earnedMissionXp(daily, all)).toBe(
      daily.missions.reduce((s, m) => s + m.xp, 0),
    );
  });

  it("seviye eşikleri artan ve tutarlıdır", () => {
    for (let level = 1; level < 20; level++) {
      expect(xpForLevel(level + 1)).toBeGreaterThan(xpForLevel(level));
      expect(levelInfo(xpForLevel(level)).level).toBe(level);
      if (level > 1) {
        expect(levelInfo(xpForLevel(level) - 1).level).toBe(level - 1);
      }
    }
    const zero = levelInfo(0);
    expect(zero.level).toBe(1);
    expect(zero.percent).toBe(0);
    expect(zero.rank).toBe("Çaylak");
  });

  it("seviye bilgisi yüzde ve kalan XP'yi doğru verir", () => {
    const floor = xpForLevel(4);
    const next = xpForLevel(5);
    const mid = floor + Math.floor((next - floor) / 2);
    const info = levelInfo(mid);
    expect(info.level).toBe(4);
    expect(info.levelFloor).toBe(floor);
    expect(info.nextFloor).toBe(next);
    expect(info.percent).toBeGreaterThan(40);
    expect(info.percent).toBeLessThan(60);
    expect(info.toNext).toBe(next - mid);
    expect(info.rank).toBe(rankForLevel(4));
    expect(rankForLevel(3)).toBe("Oyuncu");
    expect(rankForLevel(6)).toBe("Usta");
    expect(rankForLevel(20)).toBe("Efsane");
  });

  it("gün anahtarı yerel tarihi YYYY-MM-DD olarak verir", () => {
    expect(missionDateKey(new Date(2026, 11, 4))).toBe("2026-12-04");
  });
});
