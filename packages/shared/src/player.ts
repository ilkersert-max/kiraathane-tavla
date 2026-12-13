import { z } from "zod";

/** Oyuncu tarafı. Beyaz 24 -> 1 yönünde, siyah 1 -> 24 yönünde oynar. */
export const PlayerSchema = z.enum(["white", "black"]);
export type Player = z.infer<typeof PlayerSchema>;

export function opponent(player: Player): Player {
  return player === "white" ? "black" : "white";
}
