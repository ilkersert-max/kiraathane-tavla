import { z } from "zod";
import { PlayerSchema } from "./player";
import { BoardStateSchema, DiceRollSchema } from "./board";

/** Maç uzunluğu seçenekleri (puan). */
export const MatchPointsSchema = z.union([
  z.literal(1),
  z.literal(3),
  z.literal(5),
  z.literal(7),
]);
export type MatchPoints = z.infer<typeof MatchPointsSchema>;

export const MatchConfigSchema = z.object({
  pointsToWin: MatchPointsSchema,
  /** Katlama küpü açık mı? */
  cubeEnabled: z.boolean(),
  /** Dereceli maç mı (Elo etkiler)? */
  rated: z.boolean(),
  /** Skorlu maçta tur süresi (saniye). 0 = süresiz. */
  turnSeconds: z.number().int().min(0).max(3600),
});
export type MatchConfig = z.infer<typeof MatchConfigSchema>;

export const DEFAULT_MATCH_CONFIG: MatchConfig = {
  pointsToWin: 3,
  cubeEnabled: true,
  rated: true,
  turnSeconds: 60,
};

export const WinTypeSchema = z.enum(["single", "gammon", "backgammon"]);
export type WinType = z.infer<typeof WinTypeSchema>;

/** Oyun sonucu. pointsAwarded = winType çarpanı × cube değeri (motor hesaplar). */
export const GameOutcomeSchema = z.object({
  winner: PlayerSchema,
  type: WinTypeSchema,
  cubeValue: z.number().int().min(1).max(64),
  pointsAwarded: z.number().int().min(1),
});
export type GameOutcome = z.infer<typeof GameOutcomeSchema>;

export const MatchScoreSchema = z.object({
  white: z.number().int().min(0),
  black: z.number().int().min(0),
});
export type MatchScore = z.infer<typeof MatchScoreSchema>;

export const MatchStatusSchema = z.enum([
  "waiting", // arkadaş odası: rakip bekleniyor
  "playing",
  "cube-offer", // küp teklifi bekliyor
  "finished",
]);
export type MatchStatus = z.infer<typeof MatchStatusSchema>;

export const CubeStateSchema = z.object({
  value: z.number().int().min(1).max(64),
  /** Küpün sahibi; null = ortada (ilk kez katlanabilir). */
  owner: PlayerSchema.nullable(),
  /** Crawford oyunu mu (önde olan tek sayı almışken küp kapalı)? */
  crawford: z.boolean(),
});
export type CubeState = z.infer<typeof CubeStateSchema>;

/**
 * Firestore'da saklanacak maç durumu. Zaman alanları ISO string;
 * Functions katmanı Timestamp <-> string dönüşümünü kendisi yapar.
 */
export const MatchStateSchema = z.object({
  id: z.string().min(1),
  /** "white" / "black" tarafındaki kullanıcı id'leri; arkadaş odasında biri boş olabilir. */
  players: z.object({
    white: z.string().nullable(),
    black: z.string().nullable(),
  }),
  config: MatchConfigSchema,
  score: MatchScoreSchema,
  cube: CubeStateSchema,
  status: MatchStatusSchema,
  /** Kaçıncı oyun (1'den başlar). */
  gameNumber: z.number().int().min(1),
  board: BoardStateSchema,
  turn: PlayerSchema.nullable(),
  dice: DiceRollSchema.nullable(),
  /** Tur süresi bitiş zamanı (ISO). Sunucu otoritesi için. */
  turnDeadlineAt: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type MatchState = z.infer<typeof MatchStateSchema>;
