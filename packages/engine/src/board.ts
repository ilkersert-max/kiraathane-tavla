import {
  cloneBoard,
  emptyBoard,
  type BoardState,
  type Player,
} from "@tavla/shared";

export { cloneBoard };

export function signOf(player: Player): 1 | -1 {
  return player === "white" ? 1 : -1;
}

/** Standart başlangıç dizilimi. */
export function createInitialBoard(): BoardState {
  const board = emptyBoard();
  const set = (point: number, signed: number) => {
    board.points[point - 1] = signed;
  };
  // Beyaz
  set(24, 2);
  set(13, 5);
  set(8, 3);
  set(6, 5);
  // Siyah
  set(1, -2);
  set(12, -5);
  set(17, -3);
  set(19, -5);
  return board;
}

export function pointValue(board: BoardState, point: number): number {
  return board.points[point - 1] ?? 0;
}

/** Toplam taş sayısı (puanlar + bar + off) = 15 olmalı. */
export function totalCheckers(board: BoardState, player: Player): number {
  const sign = signOf(player);
  let total = board.bar[player] + board.off[player];
  for (const v of board.points) {
    if (Math.sign(v) === sign) total += Math.abs(v);
  }
  return total;
}

/** Tahtanın temel bütünlük kontrolleri. Hatalar boşsa tahta geçerlidir. */
export function validateBoard(board: BoardState): string[] {
  const errors: string[] = [];
  if (board.points.length !== 24) errors.push("points-length");
  for (const p of ["white", "black"] as Player[]) {
    if (totalCheckers(board, p) !== 15) errors.push(`checker-total-${p}`);
    if (board.bar[p] < 0 || board.off[p] < 0) errors.push(`negative-${p}`);
  }
  return errors;
}

/** Taşın taşıma noktasına uzaklığı (pipa). Bar = 25. */
export function pipDistance(player: Player, point: number): number {
  return player === "white" ? point : 25 - point;
}

export function pipCount(board: BoardState, player: Player): number {
  const sign = signOf(player);
  let pips = board.bar[player] * 25;
  for (let point = 1; point <= 24; point++) {
    const v = pointValue(board, point);
    if (Math.sign(v) === sign) pips += Math.abs(v) * pipDistance(player, point);
  }
  return pips;
}

/** Tüm taşlar home board'da mı (taşıma için ön koşul, bar hariç ayrıca bakılır)? */
export function allInHome(board: BoardState, player: Player): boolean {
  const sign = signOf(player);
  const [lo, hi] = player === "white" ? [1, 6] : [19, 24];
  for (let point = 1; point <= 24; point++) {
    if (Math.sign(pointValue(board, point)) === sign && (point < lo || point > hi)) {
      return false;
    }
  }
  return true;
}

export function canBearOff(board: BoardState, player: Player): boolean {
  return board.bar[player] === 0 && allInHome(board, player);
}

/** Temas var mı? (iki tarafın en ileri taşları çakışıyorsa) */
export function hasContact(board: BoardState, player: Player): boolean {
  if (board.bar.white > 0 || board.bar.black > 0) return true;
  const sign = signOf(player);
  let ownMax = -1;
  let oppMin = 25;
  for (let point = 1; point <= 24; point++) {
    const v = pointValue(board, point);
    if (Math.sign(v) === sign) ownMax = Math.max(ownMax, point);
    else if (v !== 0) oppMin = Math.min(oppMin, point);
  }
  // Beyaz için: en ileri = en büyük puan; siyah için en küçük puan.
  // Her iki yönde de temas, rakip taşların en yakınına kadar ilerlendiyse vardır.
  if (player === "white") return ownMax >= oppMin;
  // siyah: kendi en küçük puanı, beyazın en büyük puanıyla karşılaştırılır
  let blackMin = 25;
  let whiteMax = -1;
  for (let point = 1; point <= 24; point++) {
    const v = pointValue(board, point);
    if (v < 0) blackMin = Math.min(blackMin, point);
    if (v > 0) whiteMax = Math.max(whiteMax, point);
  }
  return whiteMax >= blackMin;
}
