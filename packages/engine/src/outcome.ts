import {
  opponent,
  type GameOutcome,
  type MatchConfig,
  type MatchScore,
  type BoardState,
  type Player,
  type WinType,
} from "@tavla/shared";
import { pointValue, signOf } from "./board";

export function isGameFinished(board: BoardState, player: Player): boolean {
  return board.off[player] >= 15;
}

export function getWinner(board: BoardState): Player | null {
  if (isGameFinished(board, "white")) return "white";
  if (isGameFinished(board, "black")) return "black";
  return null;
}

export function winMultiplier(type: WinType): number {
  switch (type) {
    case "single":
      return 1;
    case "gammon":
      return 2;
    case "backgammon":
      return 3;
  }
}

/**
 * Kazanan belli olduktan sonra oyun türü:
 * - Rakip hiç taş çıkaramadıysa tek (single).
 * - Çıkardıysa ama bar'da taşı varsa veya kazananın home board'unda taşı kalmışsa backgammon.
 * - Aksi halde gammon.
 */
export function getWinType(board: BoardState, winner: Player): WinType {
  const loser = opponent(winner);
  if (board.off[loser] > 0) return "single";
  if (board.bar[loser] > 0) return "backgammon";
  const sign = signOf(loser);
  const [lo, hi] = winner === "white" ? [1, 6] : [19, 24];
  for (let point = lo; point <= hi; point++) {
    if (Math.sign(pointValue(board, point)) === sign) return "backgammon";
  }
  return "gammon";
}

export function computeOutcome(
  board: BoardState,
  winner: Player,
  cubeValue: number,
): GameOutcome {
  const type = getWinType(board, winner);
  return {
    winner,
    type,
    cubeValue,
    pointsAwarded: winMultiplier(type) * cubeValue,
  };
}

/** Skor, maç puanına ulaşıp kazananı belirledi mi? */
export function getMatchWinner(
  score: MatchScore,
  config: MatchConfig,
): Player | null {
  if (score.white >= config.pointsToWin) return "white";
  if (score.black >= config.pointsToWin) return "black";
  return null;
}

/**
 * Crawford: Bir oyuncu maç puanının bir eksiğine ulaşmış ve diğeri ulaşmamışsa
 * bir sonraki oyunda küp kapalıdır (Crawford oyunu).
 */
export function isCrawfordGame(score: MatchScore, config: MatchConfig): boolean {
  const target = config.pointsToWin - 1;
  if (config.pointsToWin <= 1) return false;
  const whiteAt = score.white >= target;
  const blackAt = score.black >= target;
  return whiteAt !== blackAt;
}
