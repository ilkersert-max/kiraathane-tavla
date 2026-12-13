import {
  opponent,
  type BoardState,
  type DiceRoll,
  type Player,
  type Turn,
} from "@tavla/shared";
import { pipCount, pointValue, signOf } from "./board";
import { applyTurn, getLegalTurns, turnKey } from "./moves";
import { getWinner } from "./outcome";

/**
 * Profesyonel pozisyon değerlendirmesi (backgammon-pro-analysis skill'i).
 * Tüm skorlar `player` lehine pozitiftir.
 */
export interface PositionScore {
  /** Toplam equity benzeri puan. */
  total: number;
  /** Rakip pip - kendi pip (pozitif = öndeyiz). */
  pipCountDiff: number;
  /** Net prime uzunluğu (kendi prime - rakip prime). */
  primeLength: number;
  /** Net blot riski (rakip açıkları - kendi açıkların; negatif = riskliyiz). */
  blotExposure: number;
  /** Net iç saha kapalı kapı farkı (kendi - rakip). */
  homeBoardStrength: number;
}

function longestPrime(board: BoardState, player: Player): number {
  const sign = signOf(player);
  let best = 0;
  let run = 0;
  for (let p = 1; p <= 24; p++) {
    const v = pointValue(board, p);
    if (Math.sign(v) === sign && Math.abs(v) >= 2) {
      run += 1;
      best = Math.max(best, run);
    } else {
      run = 0;
    }
  }
  return best;
}

function exposedBlots(
  board: BoardState,
  player: Player,
  attacker: Player,
): number {
  const sign = signOf(player);
  const attSign = signOf(attacker);
  let exposed = 0;
  for (let p = 1; p <= 24; p++) {
    const v = pointValue(board, p);
    if (Math.sign(v) !== sign || Math.abs(v) !== 1) continue;
    // Rakip bu blot'a 1-6 zarla vurabilir mi?
    let hit = board.bar[attacker] > 0;
    if (!hit) {
      for (let q = 1; q <= 24 && !hit; q++) {
        const av = pointValue(board, q);
        if (Math.sign(av) !== attSign || av === 0) continue;
        const d = attacker === "white" ? q - p : p - q;
        if (d >= 1 && d <= 6) hit = true;
      }
    }
    exposed += hit ? 1 : 0.25;
  }
  return exposed;
}

function homeMadePoints(board: BoardState, player: Player): number {
  const sign = signOf(player);
  const [lo, hi] = player === "white" ? [1, 6] : [19, 24];
  let made = 0;
  for (let p = lo; p <= hi; p++) {
    const v = pointValue(board, p);
    if (Math.sign(v) === sign && Math.abs(v) >= 2) made += 1;
  }
  return made;
}

export function evaluatePosition(
  board: BoardState,
  player: Player,
): PositionScore {
  const opp = opponent(player);
  const winner = getWinner(board);
  const pipCountDiff = pipCount(board, opp) - pipCount(board, player);
  const primeLength =
    longestPrime(board, player) - longestPrime(board, opp);
  const blotExposure =
    exposedBlots(board, opp, player) - exposedBlots(board, player, opp);
  const homeBoardStrength =
    homeMadePoints(board, player) - homeMadePoints(board, opp);
  const offDiff = board.off[player] - board.off[opp];

  let total =
    pipCountDiff * 0.8 +
    primeLength * 2.0 +
    blotExposure * 3.0 +
    homeBoardStrength * 1.5 +
    offDiff * 4;

  if (winner === player) total += 100_000;
  else if (winner !== null) total -= 100_000;

  return { total, pipCountDiff, primeLength, blotExposure, homeBoardStrength };
}

export interface BestMoveSequence {
  turn: Turn;
  score: number;
  ranked: { turn: Turn; score: number }[];
}

/** Verilen zar için tüm yasal turları simüle edip en iyisini bulur (1 katman). */
export function getBestMoveSequence(
  board: BoardState,
  player: Player,
  dice: DiceRoll,
): BestMoveSequence {
  const legal = getLegalTurns(board, player, dice);
  const ranked = legal
    .map((turn) => ({
      turn,
      score: evaluatePosition(applyTurn(board, turn), player).total,
    }))
    .sort((a, b) => b.score - a.score || turnKey(a.turn).localeCompare(turnKey(b.turn)));
  const best = ranked[0];
  return {
    turn: best?.turn ?? [],
    score: best?.score ?? evaluatePosition(board, player).total,
    ranked,
  };
}

export type MoveGrade = "perfect" | "good" | "dubious" | "blunder";

export interface GradedMove {
  grade: MoveGrade;
  /** En iyi hamleye göre equity kaybı (>= 0). */
  equityLoss: number;
  bestTurn: Turn;
  bestScore: number;
  playedScore: number;
}

/** Oyuncunun oynadığı turu en iyi hamleyle karşılaştırıp notlandırır. */
export function gradeMove(
  board: BoardState,
  player: Player,
  dice: DiceRoll,
  played: Turn,
): GradedMove {
  const best = getBestMoveSequence(board, player, dice);
  const playedScore = evaluatePosition(applyTurn(board, played), player).total;
  const equityLoss = Math.max(0, best.score - playedScore);
  const grade: MoveGrade =
    equityLoss <= 0.01
      ? "perfect"
      : equityLoss <= 2
        ? "good"
        : equityLoss <= 6
          ? "dubious"
          : "blunder";
  return { grade, equityLoss, bestTurn: best.turn, bestScore: best.score, playedScore };
}
