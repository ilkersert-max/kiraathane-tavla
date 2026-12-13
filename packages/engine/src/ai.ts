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
import { createRng, type Rng } from "./rng";

export type Difficulty = "easy" | "medium" | "hard";

/**
 * `player` perspektifinden tahta değerlendirmesi (büyük = iyi).
 * El yapımı özellikler: pipa farkı, çıkarılmış taş, bar, blot açıklığı,
 * yapılmış puanlar, prime uzunluğu ve çapalama (anchor).
 */
export function evaluateBoard(board: BoardState, player: Player): number {
  const winner = getWinner(board);
  if (winner === player) return 100_000;
  if (winner !== null) return -100_000;

  const opp = opponent(player);
  const ownSign = signOf(player);
  const oppSign = signOf(opp);

  let score = 0;
  score += (pipCount(board, opp) - pipCount(board, player)) * 0.8;
  score += (board.off[player] - board.off[opp]) * 6;
  score -= board.bar[player] * 14;
  score += board.bar[opp] * 10;

  // Rakip taşlarının konumları (blot vurulabilirliği için).
  const oppPoints: number[] = [];
  const ownPoints: number[] = [];
  for (let p = 1; p <= 24; p++) {
    const v = pointValue(board, p);
    if (Math.sign(v) === oppSign) oppPoints.push(p);
    else if (Math.sign(v) === ownSign) ownPoints.push(p);
  }
  const canHit = (fromPoints: number[], mover: Player, target: number): boolean =>
    fromPoints.some((q) => {
      const d = mover === "white" ? q - target : target - q;
      return d >= 1 && d <= 6;
    });

  let ownPrime = 0;
  let oppPrime = 0;
  let runOwn = 0;
  let runOpp = 0;
  const [ownHomeLo, ownHomeHi] = player === "white" ? [1, 6] : [19, 24];
  const [oppHomeLo, oppHomeHi] = opp === "white" ? [1, 6] : [19, 24];

  for (let p = 1; p <= 24; p++) {
    const v = pointValue(board, p);
    const s = Math.sign(v);
    const n = Math.abs(v);
    if (s === ownSign) {
      runOpp = 0;
      if (n === 1) {
        score -= canHit(oppPoints, opp, p) ? 5 : 1.2;
      } else if (n >= 2) {
        score += 0.6;
        if (p >= ownHomeLo && p <= ownHomeHi) score += 0.5;
        runOwn += 1;
        ownPrime = Math.max(ownPrime, runOwn);
      }
      if (p >= oppHomeLo && p <= oppHomeHi) score += 1.2; // çapalama
    } else if (s === oppSign) {
      runOwn = 0;
      if (n === 1) {
        score += canHit(ownPoints, player, p) ? 5 : 1.2;
      } else if (n >= 2) {
        score -= 0.6;
        if (p >= oppHomeLo && p <= oppHomeHi) score -= 0.5;
        runOpp += 1;
        oppPrime = Math.max(oppPrime, runOpp);
      }
      if (p >= ownHomeLo && p <= ownHomeHi) score -= 1.2;
    } else {
      runOwn = 0;
      runOpp = 0;
    }
  }
  score += ownPrime ** 1.5 * 0.9;
  score -= oppPrime ** 1.5 * 0.9;
  return score;
}

function bestByEval(
  board: BoardState,
  player: Player,
  turns: Turn[],
  noise: (turn: Turn) => number,
): Turn {
  let best = turns[0]!;
  let bestScore = -Infinity;
  for (const turn of turns) {
    const s = evaluateBoard(applyTurn(board, turn), player) + noise(turn);
    if (s > bestScore) {
      bestScore = s;
      best = turn;
    }
  }
  return best;
}

/** Zor seviye: aday turlar üzerinde rakip cevabını bekleyen 2 katmanlı beklenti. */
function chooseHard(board: BoardState, player: Player, turns: Turn[]): Turn {
  const opp = opponent(player);
  // Önce 1 katmanla en iyi 12 adayı bırak (performans).
  const ranked = turns
    .map((turn) => ({ turn, key: turnKey(turn), value: evaluateBoard(applyTurn(board, turn), player) }))
    .sort((a, b) => b.value - a.value || a.key.localeCompare(b.key))
    .slice(0, 12);

  // 21 zar sonucu; çiftler ağırlık 1, diğerleri 2 (toplam 36).
  const outcomes: { dice: DiceRoll; weight: number }[] = [];
  for (let a = 1; a <= 6; a++) {
    for (let b = a; b <= 6; b++) {
      outcomes.push({ dice: [a, b], weight: a === b ? 1 : 2 });
    }
  }

  let best = ranked[0]!.turn;
  let bestScore = -Infinity;
  for (const { turn } of ranked) {
    const after = applyTurn(board, turn);
    if (getWinner(after) === player) return turn;
    let expected = 0;
    for (const { dice, weight } of outcomes) {
      const oppTurns = getLegalTurns(after, opp, dice).filter((t) => t.length > 0);
      let value: number;
      if (oppTurns.length === 0) {
        value = evaluateBoard(after, player);
      } else {
        value = Infinity; // rakip kendi lehine en iyiyi seçer
        for (const ot of oppTurns) {
          const applied = applyTurn(after, ot);
          if (getWinner(applied) === opp) {
            value = -100_000;
            break;
          }
          value = Math.min(value, evaluateBoard(applied, player));
        }
      }
      expected += (weight / 36) * value;
    }
    if (expected > bestScore) {
      bestScore = expected;
      best = turn;
    }
  }
  return best;
}

/**
 * Bot için yasal bir tur seç. Döndürülen tur her zaman `getLegalTurns` kümesinin
 * bir elemanıdır; hamle yoksa boş tur döner.
 */
export function chooseTurn(
  board: BoardState,
  player: Player,
  dice: DiceRoll,
  difficulty: Difficulty,
  rng: Rng = createRng(0),
): Turn {
  const turns = getLegalTurns(board, player, dice).filter((t) => t.length > 0);
  if (turns.length === 0) return [];

  if (difficulty === "easy") {
    return turns[Math.floor(rng() * turns.length)]!;
  }
  if (difficulty === "medium") {
    return bestByEval(board, player, turns, () => rng() * 10 - 5);
  }
  return chooseHard(board, player, turns);
}

/** En iyi tur (analiz/solver çekirdeği; gürültüsüz, deterministik). */
export function getBestTurn(
  board: BoardState,
  player: Player,
  dice: DiceRoll,
): Turn {
  return chooseTurn(board, player, dice, "hard", createRng(0));
}
