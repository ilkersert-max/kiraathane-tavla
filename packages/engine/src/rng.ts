import type { DiceRoll } from "@tavla/shared";

/** [0, 1) aralığında deterministik sözde-rastgele sayı üreteci. */
export type Rng = () => number;

/** mulberry32: hızlı, tohumlanabilir PRNG (testlerde tekrarlanabilirlik için). */
export function createRng(seed: number | string): Rng {
  let state = (typeof seed === "string" ? hashString(seed) : seed) >>> 0;
  if (state === 0) state = 0x9e3779b9;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function rollDie(rng: Rng): number {
  return 1 + Math.floor(rng() * 6);
}

export function rollDice(rng: Rng): DiceRoll {
  return [rollDie(rng), rollDie(rng)];
}

/**
 * Kripto-güçlü zar (istemci/sunucu varsayılanı). Sunucuda dereceli oyunlarda
 * Cloud Functions kendi tarafında da aynısını kullanmalıdır.
 */
interface CryptoLike {
  getRandomValues(array: Uint8Array): unknown;
}

export function secureRollDice(): DiceRoll {
  const cryptoObj = (globalThis as { crypto?: CryptoLike }).crypto;
  if (cryptoObj?.getRandomValues) {
    const buf = new Uint8Array(2);
    cryptoObj.getRandomValues(buf);
    return [1 + (buf[0]! % 6), 1 + (buf[1]! % 6)];
  }
  return rollDice(Math.random);
}
