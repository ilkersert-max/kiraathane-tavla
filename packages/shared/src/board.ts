import { z } from "zod";
import { PlayerSchema, type Player } from "./player";

/**
 * Tahta gösterimi (işaretli dizi):
 * - points[i], (i+1). puanı temsil eder (1..24).
 * - Pozitif değer beyaz taş, negatif değer siyah taş sayısıdır.
 *   Örn. points[23] = 2  -> 24. puanda 2 beyaz taş.
 *
 * Hamle konumu kodlaması (MoveStep.from / to):
 * - 1..24   : puan numaraları
 * - -1      : bar (kırmak için giriş kaynağı)
 * - 0       : beyazın taşıma (bear-off) hedefi (1'in ötesi)
 * - 25      : siyahın taşıma hedefi (24'ün ötesi)
 */
export const BoardStateSchema = z.object({
  points: z.array(z.number().int().min(-15).max(15)).length(24),
  bar: z.object({
    white: z.number().int().min(0).max(15),
    black: z.number().int().min(0).max(15),
  }),
  off: z.object({
    white: z.number().int().min(0).max(15),
    black: z.number().int().min(0).max(15),
  }),
});
export type BoardState = z.infer<typeof BoardStateSchema>;

/** İki zar. Çiftse [d, d]. */
export const DiceRollSchema = z.tuple([
  z.number().int().min(1).max(6),
  z.number().int().min(1).max(6),
]);
export type DiceRoll = z.infer<typeof DiceRollSchema>;

/** Tek zar adımı. `hit: true` zar rakibin blotunu kırdı (bar'a gitti). */
export const MoveStepSchema = z.object({
  player: PlayerSchema,
  die: z.number().int().min(1).max(6),
  from: z.number().int().min(-1).max(24),
  to: z.number().int().min(0).max(25),
  hit: z.boolean(),
});
export type MoveStep = z.infer<typeof MoveStepSchema>;

/** Bir turun hamle adımları (zarların tamamı kullanıldıysa maks. uzunlukta). */
export type Turn = MoveStep[];

export const TurnSchema = z.array(MoveStepSchema);

export type Checkers = { white: number; black: number };

export function emptyBoard(): BoardState {
  return {
    points: new Array<number>(24).fill(0),
    bar: { white: 0, black: 0 },
    off: { white: 0, black: 0 },
  };
}

export function cloneBoard(board: BoardState): BoardState {
  return {
    points: [...board.points],
    bar: { ...board.bar },
    off: { ...board.off },
  };
}

/** Puan üzerindeki taş sayısı (işaretsiz). */
export function countAt(board: BoardState, point: number): number {
  return Math.abs(board.points[point - 1] ?? 0);
}

/** Puandaki taşların sahibi; boşsa null. */
export function ownerAt(board: BoardState, point: number): Player | null {
  const v = board.points[point - 1] ?? 0;
  if (v > 0) return "white";
  if (v < 0) return "black";
  return null;
}
