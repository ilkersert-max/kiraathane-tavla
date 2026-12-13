import { randomInt } from "node:crypto";
import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { HttpsError, onCall } from "firebase-functions/v2/https";
import { z } from "zod";
import { validateTurn } from "@tavla/engine";
import {
  BoardStateSchema,
  DiceRollSchema,
  PlayerSchema,
  TurnSchema,
} from "@tavla/shared";

initializeApp();

function requireAuth(auth: { uid: string } | undefined | null): string {
  if (!auth?.uid) {
    throw new HttpsError("unauthenticated", "Giriş gerekli");
  }
  return auth.uid;
}

/**
 * Sunucu taraflı zar üretimi: istemci zarı asla kendisi üretmez.
 * crypto.randomInt ile kriptografik zar + istenirse maç dokümanına yazar.
 */
export const rollDice = onCall(async (request) => {
  requireAuth(request.auth);
  const dice: [number, number] = [randomInt(1, 7), randomInt(1, 7)];
  const matchId = (request.data as { matchId?: unknown } | undefined)?.matchId;
  if (typeof matchId === "string" && matchId.length > 0) {
    await getFirestore()
      .doc(`matches/${matchId}`)
      .set(
        { dice, updatedAt: new Date().toISOString() },
        { merge: true },
      );
  }
  return { dice };
});

const submitMoveSchema = z.object({
  board: BoardStateSchema,
  currentPlayer: PlayerSchema,
  dice: DiceRollSchema,
  turn: TurnSchema,
});

/**
 * Hamle doğrulama: istemcinin hamle dizisi packages/engine'in
 * validateTurn fonksiyonundan geçirilir; geçersiz hamle reddedilir.
 */
export const submitMove = onCall(async (request) => {
  requireAuth(request.auth);
  const parsed = submitMoveSchema.safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError("invalid-argument", "Geçersiz hamle verisi");
  }
  const { board, currentPlayer, dice, turn } = parsed.data;
  const result = validateTurn(board, currentPlayer, dice, turn);
  if (!result.ok) {
    throw new HttpsError("invalid-argument", result.error);
  }
  return { board: result.board };
});
