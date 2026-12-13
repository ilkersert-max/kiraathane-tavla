import { emptyBoard, type BoardState } from "@tavla/shared";

/** Testlerde kısmi konum kurmak için: puan -> işaretli taş sayısı. */
export function makeBoard(
  points: Record<number, number>,
  extras: Partial<{
    barWhite: number;
    barBlack: number;
    offWhite: number;
    offBlack: number;
  }> = {},
): BoardState {
  const board = emptyBoard();
  for (const [point, value] of Object.entries(points)) {
    board.points[Number(point) - 1] = value;
  }
  board.bar.white = extras.barWhite ?? 0;
  board.bar.black = extras.barBlack ?? 0;
  board.off.white = extras.offWhite ?? 0;
  board.off.black = extras.offBlack ?? 0;
  return board;
}
