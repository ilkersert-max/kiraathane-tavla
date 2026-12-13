import { describe, expect, it } from "vitest";
import { createInitialBoard } from "./board";
import {
  computeOutcome,
  getMatchWinner,
  getWinner,
  getWinType,
  isCrawfordGame,
} from "./outcome";
import { makeBoard } from "./testUtils";
import { DEFAULT_MATCH_CONFIG } from "@tavla/shared";

describe("oyun sonucu", () => {
  it("başlangıçta kazanan yok", () => {
    expect(getWinner(createInitialBoard())).toBeNull();
  });

  it("rakip taş çıkarmışsa tek puan", () => {
    const board = makeBoard(
      { 12: -5, 19: -6 },
      { offWhite: 15, offBlack: 4 },
    );
    expect(getWinner(board)).toBe("white");
    expect(getWinType(board, "white")).toBe("single");
    expect(computeOutcome(board, "white", 2).pointsAwarded).toBe(2);
  });

  it("gammon: rakip hiç çıkaramadı, bar/home'da da taşı yok", () => {
    const board = makeBoard({ 12: -9, 19: -6 }, { offWhite: 15 });
    expect(getWinType(board, "white")).toBe("gammon");
    expect(computeOutcome(board, "white", 2).pointsAwarded).toBe(4);
  });

  it("backgammon: rakip kazananın home'unda kaldıysa", () => {
    const board = makeBoard(
      { 3: -1, 12: -8, 19: -6 },
      { offWhite: 15 },
    );
    expect(getWinType(board, "white")).toBe("backgammon");
    expect(computeOutcome(board, "white", 2).pointsAwarded).toBe(6);
  });

  it("backgammon: rakibin bar'da taşı varsa", () => {
    const board = makeBoard(
      { 12: -8, 19: -6 },
      { offWhite: 15, barBlack: 1 },
    );
    expect(getWinType(board, "white")).toBe("backgammon");
  });
});

describe("maç durumu", () => {
  const cfg5 = { ...DEFAULT_MATCH_CONFIG, pointsToWin: 5 as const };

  it("maç puanı dolunca kazanan ilan edilir", () => {
    expect(getMatchWinner({ white: 5, black: 2 }, cfg5)).toBe("white");
    expect(getMatchWinner({ white: 3, black: 2 }, cfg5)).toBeNull();
  });

  it("Crawford yalnızca tek taraf maç puanındayken geçerli", () => {
    expect(isCrawfordGame({ white: 4, black: 2 }, cfg5)).toBe(true);
    expect(isCrawfordGame({ white: 4, black: 4 }, cfg5)).toBe(false);
    expect(isCrawfordGame({ white: 0, black: 0 }, { ...cfg5, pointsToWin: 1 as const })).toBe(false);
  });
});
