/** Elo: beklenen skor (a için, b'ye karşı). */
export function expectedScore(a: number, b: number): number {
  return 1 / (1 + 10 ** ((b - a) / 400));
}

/** Tek oyun/maç sonrası yeni Elo. K varsayılanı 32. */
export function eloUpdate(
  rating: number,
  opponentRating: number,
  score: 0 | 0.5 | 1,
  k = 32,
): number {
  return Math.round(rating + k * (score - expectedScore(rating, opponentRating)));
}
