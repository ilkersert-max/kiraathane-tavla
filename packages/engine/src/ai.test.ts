import { describe, expect, it } from "vitest";
import { chooseTurn, evaluateBoard, getBestTurn, type Difficulty } from "./ai";
import { createInitialBoard } from "./board";
import { applyTurn, getLegalTurns, turnKey } from "./moves";
import { getWinner } from "./outcome";
import { createRng } from "./rng";
import { makeBoard } from "./testUtils";

const DIFFS: Difficulty[] = ["easy", "medium", "hard"];

describe("AI", () => {
  it("her seviye yasal ve dolu bir tur seçer (açılış 3-1)", () => {
    const board = createInitialBoard();
    const legal = new Set(getLegalTurns(board, "white", [3, 1]).map(turnKey));
    for (const diff of DIFFS) {
      const turn = chooseTurn(board, "white", [3, 1], diff, createRng(42));
      expect(turn.length).toBeGreaterThan(0);
      expect(legal.has(turnKey(turn))).toBe(true);
    }
  });

  it("aynı tohumla tekrarlanabilir (medium)", () => {
    const board = createInitialBoard();
    const a = chooseTurn(board, "white", [6, 5], "medium", createRng(7));
    const b = chooseTurn(board, "white", [6, 5], "medium", createRng(7));
    expect(turnKey(a)).toBe(turnKey(b));
  });

  it("bitiren hamleyi bulur", () => {
    const board = makeBoard(
      { 1: 1, 2: 1, 24: -2 },
      { offWhite: 13, offBlack: 13 },
    );
    const turn = getBestTurn(board, "white", [1, 2]);
    expect(getWinner(applyTurn(board, turn))).toBe("white");
  });

  it("değerlendirme bitmiş oyunda uç değer verir", () => {
    const board = makeBoard({}, { offWhite: 15 });
    expect(evaluateBoard(board, "white")).toBeGreaterThan(50_000);
    expect(evaluateBoard(board, "black")).toBeLessThan(-50_000);
  });
});
