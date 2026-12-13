import { describe, expect, it } from "vitest";
import { validateBoard } from "./board";
import { getBestMoveSequence } from "./evaluator";
import { getLegalTurns } from "./moves";
import {
  dateKeyOf,
  dailyPuzzleSet,
  generatePuzzle,
  type PuzzleTier,
} from "./puzzle-generator";

describe("puzzle-generator", () => {
  it("aynı tohum aynı bulmacayı üretir (deterministik)", () => {
    const a = generatePuzzle("2030-01-01:hard", "hard");
    const b = generatePuzzle("2030-01-01:hard", "hard");
    expect(b).toEqual(a);
  });

  it("farklı günler farklı pozisyonlar üretir", () => {
    const a = generatePuzzle("2030-01-01:hard", "hard");
    const b = generatePuzzle("2030-01-02:hard", "hard");
    expect(b.board.points).not.toEqual(a.board.points);
  });

  it.each(["easy", "medium", "hard"] as PuzzleTier[])(
    "%s seviyesi geçerli tahta ve benzersiz en iyi hamle üretir",
    (tier) => {
      const p = generatePuzzle(`2099-05-17:${tier}`, tier);
      expect(validateBoard(p.board)).toEqual([]);
      expect(p.dice[0]).toBeGreaterThanOrEqual(1);
      expect(p.dice[1]).toBeLessThanOrEqual(6);
      expect(getLegalTurns(p.board, "white", p.dice).length).toBeGreaterThan(0);

      const ranked = getBestMoveSequence(p.board, "white", p.dice).ranked;
      expect(ranked.length).toBeGreaterThan(1);
      const margin = ranked[0]!.score - ranked[1]!.score;
      expect(margin).toBeGreaterThan(0);
      expect(p.candidateCount).toBe(ranked.length);
    },
    20_000,
  );

  it("hard seviyesi aday bolluğu ve belirgin fark ister", () => {
    for (const key of ["2099-05-17:hard", "2099-05-18:hard", "2099-05-19:hard"]) {
      const p = generatePuzzle(key, "hard");
      expect(p.candidateCount).toBeGreaterThanOrEqual(5);
      expect(p.margin).toBeGreaterThanOrEqual(1);
    }
  }, 30_000);

  it("dailyPuzzleSet günün usta bulmacası + 4 günlük pozisyon üretir", () => {
    const set = dailyPuzzleSet("2099-05-17");
    expect(set.featured.tier).toBe("hard");
    expect(set.featured.id).toContain("2099-05-17");
    expect(set.puzzles).toHaveLength(4);
    expect(set.puzzles.map((p) => p.tier)).toEqual([
      "easy",
      "medium",
      "medium",
      "hard",
    ]);
    for (const p of [set.featured, ...set.puzzles]) {
      expect(validateBoard(p.board)).toEqual([]);
      expect(getLegalTurns(p.board, "white", p.dice).length).toBeGreaterThan(0);
    }
    const titles = [set.featured, ...set.puzzles].map((p) => p.title);
    expect(new Set(titles).size).toBe(titles.length);
  }, 30_000);

  it("dateKeyOf YYYY-MM-DD biçimi verir", () => {
    expect(dateKeyOf(new Date(2026, 0, 5))).toBe("2026-01-05");
    expect(dateKeyOf(new Date(2026, 11, 31))).toBe("2026-12-31");
  });
});
