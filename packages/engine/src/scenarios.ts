import { emptyBoard, type BoardState, type DiceRoll, type Player } from "@tavla/shared";

/**
 * Usta pozisyonları (ProScenarios): kritik senaryolar, oyuncu doğru
 * hamleyi bulmaya çalışır. `player` her senaryoda beyazdır.
 */
export interface ScenarioPreset {
  id: string;
  title: string;
  objective: string;
  board: BoardState;
  dice: DiceRoll;
  player: Player;
}

function makeBoard(
  points: Record<number, number>,
  extras: { barWhite?: number; barBlack?: number; offWhite?: number; offBlack?: number } = {},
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

export const SCENARIOS: ScenarioPreset[] = [
  {
    id: "bar-home-close",
    title: "Kırık Taşla İç Saha Kapama",
    objective:
      "Bardaki taşınla doğru girişi yap, iç sahayı (1-6) kapat ve rakibin dışarıda kalmasını sağla. Zarlar: 5-3",
    dice: [5, 3],
    player: "white",
    board: makeBoard(
      {
        24: -3,
        19: -5,
        17: -3,
        12: -4,
        13: 3,
        8: 3,
        6: 1,
        5: 2,
        4: 3,
        3: 2,
      },
      { barWhite: 1 },
    ),
  },
  {
    id: "timing-bearoff",
    title: "Zamanlama Oyunu",
    objective:
      "Tüm taşların iç sahada. Doğru taşıma sırası kazandırır; yanlış zar oyunu rakibe nefes aldırır. Zarlar: 6-1",
    dice: [6, 1],
    player: "white",
    board: makeBoard({
      24: -2,
      13: -5,
      8: -3,
      7: -5,
      6: 2,
      5: 2,
      4: 3,
      3: 3,
      2: 3,
      1: 2,
    }),
  },
  {
    id: "entry-hit",
    title: "Son Zar Kırılma Anı",
    objective:
      "Bardasın ve rakibin 24'teki tek taşı açıkta. Giriş zarını doğru kullanıp kır ve avantajı ele geçir. Zarlar: 3-1",
    dice: [3, 1],
    player: "white",
    board: makeBoard(
      {
        24: -1,
        21: -2,
        19: -5,
        17: -3,
        13: -4,
        12: 2,
        9: 3,
        6: 4,
        4: 3,
        2: 2,
      },
      { barWhite: 1 },
    ),
  },
];

export function getScenario(id: string): ScenarioPreset | undefined {
  return SCENARIOS.find((s) => s.id === id);
}
