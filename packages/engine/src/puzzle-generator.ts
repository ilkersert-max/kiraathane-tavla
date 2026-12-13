import {
  emptyBoard,
  opponent,
  type BoardState,
  type DiceRoll,
  type Player,
  type Turn,
} from "@tavla/shared";
import { createInitialBoard, validateBoard } from "./board";
import { getBestMoveSequence } from "./evaluator";
import { applyTurn, getLegalTurns } from "./moves";
import { getWinner } from "./outcome";
import { createRng, rollDice, type Rng } from "./rng";
import type { ScenarioPreset } from "./scenarios";

/**
 * Dinamik günlük bulmaca üreteci: tarihten tohumlanan deterministik
 * rastgele oyunlarla pozisyonlar kurulur ve yalnızca tek, net bir en iyi
 * hamlesi olanlar kabul edilir (benzersiz optimum şartı). Zor seviye
 * ya derin orta oyun ya da hassas taşıma (bearoff) pozisyonudur.
 */
export type PuzzleTier = "easy" | "medium" | "hard";

export interface GeneratedPuzzle extends ScenarioPreset {
  tier: PuzzleTier;
  /** En iyi ile ikinci hamle arasındaki skor farkı (benzersizlik payı). */
  margin: number;
  /** Yasal tur sayısı (aday hamle bolluğu). */
  candidateCount: number;
}

interface TierSpec {
  pliesMin: number;
  pliesMax: number;
  minCandidates: number;
  minMargin: number;
  interestingRequired: boolean;
  maxAttempts: number;
}

const TIER_SPECS: Record<PuzzleTier, TierSpec> = {
  easy: { pliesMin: 4, pliesMax: 8, minCandidates: 3, minMargin: 3, interestingRequired: false, maxAttempts: 60 },
  medium: { pliesMin: 14, pliesMax: 26, minCandidates: 5, minMargin: 1.5, interestingRequired: true, maxAttempts: 80 },
  hard: { pliesMin: 34, pliesMax: 56, minCandidates: 6, minMargin: 1.2, interestingRequired: true, maxAttempts: 90 },
};

const TITLES: Record<string, string[]> = {
  hit: ["Vur ve Kaç", "Açık Taşı Cezalandır", "Kırma Ustası", "Kır ve Sıvış", "Son Nefeste Kır"],
  bearoff: ["Son Taşlar", "Hassas Taşıma", "Bitiş Çizgisi", "Az Kaldı", "Tek Taş Zamanı"],
  prime: ["Kapıyı Kapat", "Duvarı Ör", "İç Sahayı Kilitle", "Kilit Duvar", "Önünü Kapat"],
  entry: ["Bar Girişi", "Cehennemden Dönüş", "İlk Adımı Sen At"],
  easy: ["Isınma Turu", "İlk Adım", "Kolay Lokma"],
  medium: ["Dengede Kal", "İnce Hesap", "Kritik An"],
  hard: ["Usta İşi", "Şampiyonun Hamlesi", "Altın Hamle"],
};

function randInt(rng: Rng, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

function pick<T>(rng: Rng, arr: readonly T[]): T {
  return arr[Math.floor(rng() * arr.length)]!;
}

/** Tek bir rastgele yasal tur oynar (kırma hamleleri %35 olasılıkla tercih edilir). */
function doPly(board: BoardState, player: Player, rng: Rng): BoardState {
  if (getWinner(board)) return board;
  const legal = getLegalTurns(board, player, rollDice(rng));
  if (legal.length === 0) return board;
  let pool: Turn[] = legal;
  if (rng() < 0.35) {
    const hitting = legal.filter((t) => t.some((s) => s.hit));
    if (hitting.length > 0) pool = hitting;
  }
  return applyTurn(board, pick(rng, pool));
}

/** Rastgele oyun oynayıp beyazın sıraya gelmesiyle bitirir. */
function playout(rng: Rng, plies: number): BoardState {
  let board = createInitialBoard();
  let player: Player = "white";
  for (let i = 0; i < plies && !getWinner(board); i++) {
    board = doPly(board, player, rng);
    player = opponent(player);
  }
  while (player !== "white" && !getWinner(board)) {
    board = doPly(board, player, rng);
    player = opponent(player);
  }
  return board;
}

/** Taşıma (bearoff) yarışı pozisyonu: beyaz iç sahada, siyah geride. */
function bearoffBoard(rng: Rng): BoardState {
  const board = emptyBoard();
  const whiteOff = randInt(rng, 3, 9);
  let whiteLeft = 15 - whiteOff;
  while (whiteLeft > 0) {
    const p = randInt(rng, 1, 6);
    if (board.points[p - 1]! < 5) {
      board.points[p - 1]! += 1;
      whiteLeft--;
    }
  }
  board.off.white = whiteOff;
  let blackLeft = 15 - randInt(rng, 0, 6);
  board.off.black = 15 - blackLeft;
  while (blackLeft > 0) {
    const p = randInt(rng, 13, 24);
    if (board.points[p - 1]! > -5) {
      board.points[p - 1]! -= 1;
      blackLeft--;
    }
  }
  return board;
}

/** Bar girişi pozisyonu: beyaz barda, siyah iç saha önünde kısmi prime ile. */
function entryBoard(rng: Rng): BoardState {
  const board = emptyBoard();
  const place = (p: number, delta: number): boolean => {
    const cur = board.points[p - 1]!;
    const next = cur + delta;
    if (next !== 0 && Math.sign(next) !== Math.sign(delta)) return false;
    if (Math.abs(next) > 5) return false;
    board.points[p - 1] = next;
    return true;
  };
  let blackLeft = 15;
  const primeStart = randInt(rng, 3, 5);
  const primeLen = randInt(rng, 3, 4);
  for (let p = primeStart; p < primeStart + primeLen; p++) {
    const n = randInt(rng, 2, 3);
    for (let k = 0; k < n && blackLeft > 0; k++) {
      if (place(p, -1)) blackLeft--;
    }
  }
  const blackSpots = [24, 19, 17, 13, 12];
  let guard = 0;
  while (blackLeft > 0 && guard++ < 200) {
    if (place(pick(rng, blackSpots), -1)) blackLeft--;
  }
  board.off.black = blackLeft;
  const barWhite = randInt(rng, 1, 2);
  board.bar.white = barWhite;
  let whiteLeft = 15 - barWhite;
  const whiteSpots = [24, 13, 12, 8, 6, 5];
  guard = 0;
  while (whiteLeft > 0 && guard++ < 200) {
    if (place(pick(rng, whiteSpots), 1)) whiteLeft--;
  }
  board.off.white = whiteLeft;
  return board;
}

/** Saf yarış pozisyonu: iki taraf da kendi sahasında, temas yok. */
function raceBoard(rng: Rng): BoardState {
  const board = emptyBoard();
  const distribute = (off: number, lo: number, hi: number, sign: 1 | -1) => {
    let left = 15 - off;
    let guard = 0;
    while (left > 0 && guard++ < 300) {
      const p = randInt(rng, lo, hi);
      if (Math.abs(board.points[p - 1]!) < 5) {
        board.points[p - 1]! += sign;
        left--;
      }
    }
    return 15 - left;
  };
  board.off.white = distribute(randInt(rng, 0, 7), 1, 6, 1);
  board.off.black = distribute(randInt(rng, 0, 7), 19, 24, -1);
  return board;
}

interface Features {
  hit: boolean;
  bearoff: boolean;
  madePoint: boolean;
  fromBar: boolean;
}

function featuresOf(board: BoardState, turn: Turn): Features {
  const after = applyTurn(board, turn);
  let madePoint = false;
  for (let p = 1; p <= 24; p++) {
    const before = board.points[p - 1] ?? 0;
    const now = after.points[p - 1] ?? 0;
    if (before < 2 && now >= 2) madePoint = true;
  }
  return {
    hit: turn.some((s) => s.hit),
    bearoff: turn.some((s) => s.to === 0),
    madePoint,
    fromBar: turn.some((s) => s.from === -1),
  };
}

function titleFor(rng: Rng, tier: PuzzleTier, f: Features): string {
  if (f.hit) return pick(rng, TITLES.hit!);
  if (f.bearoff) return pick(rng, TITLES.bearoff!);
  if (f.fromBar) return pick(rng, TITLES.entry!);
  if (f.madePoint) return pick(rng, TITLES.prime!);
  return pick(rng, TITLES[tier]!);
}

function objectiveFor(f: Features, dice: DiceRoll): string {
  const d = `${dice[0]}-${dice[1]}`;
  if (f.hit)
    return `Zarlar: ${d}. Rakibin açık taşını kırıp avantajı ele geçir; en iyi hamleyi bul.`;
  if (f.bearoff)
    return `Zarlar: ${d}. Taşların iç sahada; doğru taşıma sırası oyunu bitirir, yanlışı rakibe nefes aldırır.`;
  if (f.fromBar)
    return `Zarlar: ${d}. Barda taşın var; giriş zarını doğru kullanıp oyuna tutun.`;
  if (f.madePoint)
    return `Zarlar: ${d}. Doğru hamleyle iç sahayı kapat ve rakibin girişini zorlaştır.`;
  return `Zarlar: ${d}. Verilen zarla en iyi hamleyi bul; hamlen anında puanlanır.`;
}

interface Attempt {
  board: BoardState;
  dice: DiceRoll;
  margin: number;
  candidates: number;
  features: Features;
  quality: number;
}

function evaluateAttempt(
  board: BoardState,
  dice: DiceRoll,
  spec: TierSpec,
): Attempt | null {
  if (getWinner(board) || validateBoard(board).length > 0) return null;
  const ranked = getBestMoveSequence(board, "white", dice).ranked;
  if (ranked.length === 0) return null;
  const best = ranked[0]!;
  const margin = ranked.length > 1 ? best.score - ranked[1]!.score : 999;
  const features = featuresOf(board, best.turn);
  const interesting =
    features.hit || features.bearoff || features.madePoint || features.fromBar;
  let quality = 0;
  quality += margin >= spec.minMargin ? 3 : Math.max(0, margin / spec.minMargin);
  quality +=
    ranked.length >= spec.minCandidates
      ? 3
      : ranked.length / spec.minCandidates;
  quality += interesting ? 3 : 0;
  if (features.hit) quality += 1;
  return { board, dice, margin, candidates: ranked.length, features, quality };
}

function passes(a: Attempt, spec: TierSpec): boolean {
  const interesting =
    a.features.hit || a.features.bearoff || a.features.madePoint || a.features.fromBar;
  if (a.candidates < spec.minCandidates) return false;
  if (a.margin < spec.minMargin) return false;
  if (spec.interestingRequired && !interesting) return false;
  if (!spec.interestingRequired && !interesting && a.margin < 6) return false;
  return true;
}

const cache = new Map<string, GeneratedPuzzle>();

/**
 * Tohum anahtarından deterministik bulmaca üretir. Aynı anahtar her
 * cihazda aynı pozisyonu verir (günlük bulmaca senkronu için).
 */
export function generatePuzzle(seedKey: string, tier: PuzzleTier): GeneratedPuzzle {
  const cacheKey = `${seedKey}:${tier}`;
  const cached = cache.get(cacheKey);
  if (cached) return cached;

  const spec = TIER_SPECS[tier];
  const rng = createRng(seedKey);
  let best: Attempt | null = null;

  for (let i = 0; i < spec.maxAttempts; i++) {
    const roll = rng();
    let board: BoardState;
    if (tier === "hard") {
      board =
        roll < 0.34
          ? playout(rng, randInt(rng, spec.pliesMin, spec.pliesMax))
          : roll < 0.62
            ? bearoffBoard(rng)
            : roll < 0.81
              ? entryBoard(rng)
              : raceBoard(rng);
    } else if (tier === "medium" && roll < 0.25) {
      board = entryBoard(rng);
    } else {
      board = playout(rng, randInt(rng, spec.pliesMin, spec.pliesMax));
    }
    const attempt = evaluateAttempt(board, rollDice(rng), spec);
    if (!attempt) continue;
    if (passes(attempt, spec)) {
      best = attempt;
      break;
    }
    if (!best || attempt.quality > best.quality) best = attempt;
  }

  const chosen =
    best ??
    ({
      board: createInitialBoard(),
      dice: [6, 1] as DiceRoll,
      margin: 0,
      candidates: 0,
      features: { hit: false, bearoff: false, madePoint: false, fromBar: false },
      quality: 0,
    } satisfies Attempt);

  const puzzle: GeneratedPuzzle = {
    id: `daily-${seedKey}-${tier}`,
    title: titleFor(rng, tier, chosen.features),
    objective: objectiveFor(chosen.features, chosen.dice),
    board: chosen.board,
    dice: chosen.dice,
    player: "white",
    tier,
    margin: chosen.margin,
    candidateCount: chosen.candidates,
  };
  cache.set(cacheKey, puzzle);
  return puzzle;
}

/** YYYY-MM-DD anahtarı (yerel tarih). */
export function dateKeyOf(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

/**
 * Bir günün bulmaca seti: günün usta (zor) bulmacası + 4 günlük pozisyon
 * (kolay, orta×2, zor). Mobil ekran bunlara dönen klasiği ekler.
 */
export function dailyPuzzleSet(dateKey: string): {
  featured: GeneratedPuzzle;
  puzzles: GeneratedPuzzle[];
} {
  const usedTitles = new Set<string>();
  const unique = (seedKey: string, tier: PuzzleTier): GeneratedPuzzle => {
    let candidate = generatePuzzle(seedKey, tier);
    for (let retry = 1; retry <= 4 && usedTitles.has(candidate.title); retry++) {
      candidate = generatePuzzle(`${seedKey}:r${retry}`, tier);
    }
    usedTitles.add(candidate.title);
    return candidate;
  };
  return {
    featured: unique(`${dateKey}:hard:1`, "hard"),
    puzzles: [
      unique(`${dateKey}:easy:1`, "easy"),
      unique(`${dateKey}:medium:1`, "medium"),
      unique(`${dateKey}:medium:2`, "medium"),
      unique(`${dateKey}:hard:2`, "hard"),
    ],
  };
}
