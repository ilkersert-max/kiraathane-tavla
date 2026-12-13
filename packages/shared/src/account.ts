import { z } from "zod";

export const PlayerStatsSchema = z.object({
  rating: z.number().int(),
  played: z.number().int().min(0),
  won: z.number().int().min(0),
  lost: z.number().int().min(0),
  gammonWins: z.number().int().min(0),
  backgammonWins: z.number().int().min(0),
});
export type PlayerStats = z.infer<typeof PlayerStatsSchema>;

export const DEFAULT_STATS: PlayerStats = {
  rating: 1200,
  played: 0,
  won: 0,
  lost: 0,
  gammonWins: 0,
  backgammonWins: 0,
};

export const UserProfileSchema = z.object({
  uid: z.string().min(1),
  displayName: z.string().min(1).max(40),
  /** email/password | guest | google | apple (son ikisi v2) */
  provider: z.enum(["password", "guest", "google", "apple"]),
  stats: PlayerStatsSchema,
  createdAt: z.string(),
});
export type UserProfile = z.infer<typeof UserProfileSchema>;

/** Arkadaş odası kodu: 6 harf/rakam, karışık karakter kümesi. */
export const RoomCodeSchema = z
  .string()
  .length(6)
  .regex(/^[A-Z2-9]+$/, "Room code must be 6 chars A-Z2-9");
export type RoomCode = z.infer<typeof RoomCodeSchema>;
