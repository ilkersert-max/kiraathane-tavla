import {
  cloneBoard,
  opponent,
  type BoardState,
  type DiceRoll,
  type MoveStep,
  type Player,
  type Turn,
} from "@tavla/shared";
import {
  canBearOff,
  pipDistance,
  pointValue,
  signOf,
} from "./board";

/** Bar'dan giriş kaynağı kodu. */
export const BAR_FROM = -1;

export function offTarget(player: Player): number {
  return player === "white" ? 0 : 25;
}

function isBlocked(board: BoardState, player: Player, point: number): boolean {
  const v = pointValue(board, point);
  return Math.sign(v) === -signOf(player) && Math.abs(v) >= 2;
}

function isHit(board: BoardState, player: Player, point: number): boolean {
  const v = pointValue(board, point);
  return Math.sign(v) === -signOf(player) && Math.abs(v) === 1;
}

/** Belirli bir zara göre tek adımlık yasal hamleler. */
export function getSingleMoves(
  board: BoardState,
  player: Player,
  die: number,
): MoveStep[] {
  const moves: MoveStep[] = [];
  const sign = signOf(player);

  // Bar'da taş varken önce giriş zorunlu.
  if (board.bar[player] > 0) {
    const to = player === "white" ? 25 - die : die;
    if (!isBlocked(board, player, to)) {
      moves.push({
        player,
        die,
        from: BAR_FROM,
        to,
        hit: isHit(board, player, to),
      });
    }
    return moves;
  }

  const bearOffOk = canBearOff(board, player);
  for (let point = 1; point <= 24; point++) {
    const v = pointValue(board, point);
    if (Math.sign(v) !== sign) continue;

    const dest = player === "white" ? point - die : point + die;
    if (dest >= 1 && dest <= 24) {
      if (!isBlocked(board, player, dest)) {
        moves.push({ player, die, from: point, to: dest, hit: isHit(board, player, dest) });
      }
      continue;
    }

    // Taşıma (bear-off): hedef tahtanın ötesi.
    if (!bearOffOk) continue;
    const dist = pipDistance(player, point);
    if (die < dist) continue; // bu durum dest aralığa düşerdi, ama güvence
    if (die === dist) {
      moves.push({ player, die, from: point, to: offTarget(player), hit: false });
      continue;
    }
    // die > dist: yalnızca en uzaktaki (en büyük mesafeli) taştan taşıma yapılabilir.
    let hasFarther = false;
    for (let p = 1; p <= 24; p++) {
      if (
        Math.sign(pointValue(board, p)) === sign &&
        pipDistance(player, p) > dist
      ) {
        hasFarther = true;
        break;
      }
    }
    if (!hasFarther) {
      moves.push({ player, die, from: point, to: offTarget(player), hit: false });
    }
  }
  return moves;
}

/** Tek adımı uygula (girdiyi değiştirmez). Adımın yasal olduğu varsayılır. */
export function applyStep(board: BoardState, step: MoveStep): BoardState {
  const next = cloneBoard(board);
  const sign = signOf(step.player);
  const opp = opponent(step.player);

  if (step.from === BAR_FROM) {
    next.bar[step.player] -= 1;
  } else {
    next.points[step.from - 1] =
      (next.points[step.from - 1] ?? 0) - sign;
  }

  if (step.to === offTarget(step.player)) {
    next.off[step.player] += 1;
    return next;
  }

  const target = next.points[step.to - 1] ?? 0;
  if (Math.sign(target) === -sign && Math.abs(target) === 1) {
    // Blot kırıldı: rakip bar'a, puan bize geçti.
    next.points[step.to - 1] = sign;
    next.bar[opp] += 1;
  } else {
    next.points[step.to - 1] = target + sign;
  }
  return next;
}

/** Bir turun adımlarını sırayla uygula (uygulanan tahtayı döndürür). */
export function applyTurn(board: BoardState, turn: Turn): BoardState {
  let current = board;
  for (const step of turn) current = applyStep(current, step);
  return current;
}

function diceSequence(dice: DiceRoll): number[] {
  return dice[0] === dice[1]
    ? [dice[0]!, dice[0]!, dice[0]!, dice[0]!]
    : [dice[0]!, dice[1]!];
}

/** Tur anahtarı (dedupe / üyelik testi için kararlı temsil). */
export function turnKey(turn: Turn): string {
  return turn.map((s) => `${s.from}>${s.to}:${s.die}`).join(",");
}

/**
 * Zarlara göre oynanabilecek tüm MAKSİMAL yasal turlar.
 * - Bar girişi önceliği, blok, kırma ve taşıma kuralları dahildir.
 * - İki zar da (mümkünse) kullanılmak zorundadır; çiftte dört zar.
 * - Yalnızca tek zar oynanabiliyorsa büyük zar zorunludur.
 * - Hiç hamle yoksa [[]] (boş tur) döner.
 */
export function getLegalTurns(
  board: BoardState,
  player: Player,
  dice: DiceRoll,
): Turn[] {
  const terminals: Turn[] = [];

  const dfs = (current: BoardState, remaining: number[], steps: Turn) => {
    if (remaining.length === 0) {
      terminals.push([...steps]);
      return;
    }
    const distinctDice = [...new Set(remaining)];
    let foundAny = false;
    for (const die of distinctDice) {
      for (const move of getSingleMoves(current, player, die)) {
        foundAny = true;
        const idx = remaining.indexOf(die);
        const nextRemaining = [...remaining];
        nextRemaining.splice(idx, 1);
        steps.push(move);
        dfs(applyStep(current, move), nextRemaining, steps);
        steps.pop();
      }
    }
    if (!foundAny) terminals.push([...steps]);
  };

  dfs(board, diceSequence(dice), []);

  const maxLen = Math.max(...terminals.map((t) => t.length), 0);
  let candidates = terminals.filter((t) => t.length === maxLen);

  const isDouble = dice[0] === dice[1];
  if (!isDouble && maxLen === 1) {
    const higher = Math.max(dice[0]!, dice[1]!);
    const higherTurns = candidates.filter((t) => t[0]?.die === higher);
    if (higherTurns.length > 0) candidates = higherTurns;
  }

  const seen = new Set<string>();
  const result: Turn[] = [];
  for (const t of candidates) {
    const key = turnKey(t);
    if (!seen.has(key)) {
      seen.add(key);
      result.push(t);
    }
  }
  return result;
}

export type ValidateTurnResult =
  | { ok: true; board: BoardState }
  | { ok: false; error: string };

/**
 * Sunucu tarafı doğrulama: istemciden gelen tur, motorun ürettiği yasal
 * MAKSİMAL turlardan biri olmalı ve her adımın `hit` bayrağı gerçekle uyuşmalı.
 */
export function validateTurn(
  board: BoardState,
  player: Player,
  dice: DiceRoll,
  turn: Turn,
): ValidateTurnResult {
  for (const step of turn) {
    if (step.player !== player) return { ok: false, error: "wrong-player" };
  }

  const legal = getLegalTurns(board, player, dice);
  const legalKeys = new Set(legal.map(turnKey));
  const key = turnKey(turn);
  if (!legalKeys.has(key)) {
    const maxLen = Math.max(...legal.map((t) => t.length), 0);
    if (turn.length < maxLen) return { ok: false, error: "underused-dice" };
    return { ok: false, error: "illegal-turn" };
  }

  // hit bayraklarını gerçek durumla karşılaştırarak uygula.
  let current = board;
  for (const step of turn) {
    const canonical = getSingleMoves(current, player, step.die).find(
      (m) => m.from === step.from && m.to === step.to,
    );
    if (!canonical) return { ok: false, error: "illegal-step" };
    if (canonical.hit !== step.hit) return { ok: false, error: "hit-flag-mismatch" };
    current = applyStep(current, canonical);
  }
  return { ok: true, board: current };
}

export function hasLegalMove(
  board: BoardState,
  player: Player,
  dice: DiceRoll,
): boolean {
  return getLegalTurns(board, player, dice).some((t) => t.length > 0);
}
