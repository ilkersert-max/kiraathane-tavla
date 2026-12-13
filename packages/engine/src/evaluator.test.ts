import { describe, expect, it } from "vitest";
import { createInitialBoard } from "./board";
import { evaluatePosition, getBestMoveSequence, gradeMove } from "./evaluator";
import { getLegalTurns, turnKey } from "./moves";
import { SCENARIOS, getScenario } from "./scenarios";
import { validateBoard } from "./board";

describe("değerlendirme motoru", () => {
  it("açılış pozisyonunda pip farkı sıfırdır", () => {
    const score = evaluatePosition(createInitialBoard(), "white");
    expect(score.pipCountDiff).toBe(0);
    expect(Number.isFinite(score.total)).toBe(true);
  });

  it("en iyi hamle yasal turlardan biridir ve en yüksek skorludur", () => {
    const board = createInitialBoard();
    const best = getBestMoveSequence(board, "white", [3, 1]);
    const legalKeys = getLegalTurns(board, "white", [3, 1]).map(turnKey);
    expect(legalKeys).toContain(turnKey(best.turn));
    expect(best.score).toBeGreaterThanOrEqual(best.ranked[1]?.score ?? -Infinity);
  });

  it("en iyi hamleyi oynamak 'perfect' notu alır", () => {
    const board = createInitialBoard();
    const best = getBestMoveSequence(board, "white", [6, 5]);
    const graded = gradeMove(board, "white", [6, 5], best.turn);
    expect(graded.grade).toBe("perfect");
    expect(graded.equityLoss).toBeLessThanOrEqual(0.01);
  });
});

describe("usta senaryoları", () => {
  it("tüm senaryolar geçerli tahta üretir ve yasal hamlesi vardır", () => {
    expect(SCENARIOS.length).toBeGreaterThanOrEqual(3);
    for (const s of SCENARIOS) {
      expect(validateBoard(s.board)).toEqual([]);
      const legal = getLegalTurns(s.board, s.player, s.dice);
      expect(legal.some((t) => t.length > 0)).toBe(true);
      expect(getScenario(s.id)?.title).toBe(s.title);
    }
  });
});
