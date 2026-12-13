import { useMemo } from "react";
import { View } from "react-native";
import { Canvas, Circle, Path } from "@shopify/react-native-skia";
import { applyStep } from "@tavla/engine";
import type { BoardState, Player, Turn } from "@tavla/shared";
import {
  barCheckerPosition,
  checkerPosition,
  computeLayout,
} from "./boardLayout";

function centerFor(
  layout: ReturnType<typeof computeLayout>,
  board: BoardState,
  from: number,
  player: Player,
): { x: number; y: number } {
  if (from === -1) {
    return barCheckerPosition(layout, player, 0, Math.max(1, board.bar[player]));
  }
  const cnt = Math.abs(board.points[from - 1] ?? 0);
  return checkerPosition(
    layout,
    from,
    Math.max(0, Math.min(cnt, 5) - 1),
    Math.min(Math.max(cnt, 1), 5),
  );
}

/** Kesikli ok segmentleri üretir. */
function dashedSegments(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): string[] {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 8) return [];
  const ux = dx / len;
  const uy = dy / len;
  const segs: string[] = [];
  for (let d = 4; d + 9 < len; d += 15) {
    const sx = x1 + ux * d;
    const sy = y1 + uy * d;
    const ex = x1 + ux * (d + 9);
    const ey = y1 + uy * (d + 9);
    segs.push(`M ${sx.toFixed(1)} ${sy.toFixed(1)} L ${ex.toFixed(1)} ${ey.toFixed(1)}`);
  }
  return segs;
}

/**
 * En iyi hamleyi tahtayı bozmadan gösterir: kesikli altın oklar +
 * varış hanesinde yarı saydam hayalet pul.
 */
export function GhostMove({
  beforeBoard,
  turn,
  width,
  height,
  flipped = false,
}: {
  beforeBoard: BoardState;
  turn: Turn;
  width: number;
  height: number;
  flipped?: boolean;
}) {
  const layout = useMemo(
    () => computeLayout(width, height, flipped),
    [width, height, flipped],
  );

  const { arrows, ghosts } = useMemo(() => {
    let cur: BoardState = beforeBoard;
    const arrows: string[] = [];
    const ghosts: { x: number; y: number; isWhite: boolean }[] = [];

    for (const step of turn) {
      const src = centerFor(layout, cur, step.from, step.player);
      cur = applyStep(cur, step);
      const dst =
        step.to === 0 || step.to === 25
          ? step.player === "white"
            ? {
                x: layout.offTrayWhite.x + layout.offTrayWhite.width / 2,
                y: layout.offTrayWhite.y + layout.offTrayWhite.height / 2,
              }
            : {
                x: layout.offTrayBlack.x + layout.offTrayBlack.width / 2,
                y: layout.offTrayBlack.y + layout.offTrayBlack.height / 2,
              }
          : centerFor(layout, cur, step.to, step.player);
      arrows.push(...dashedSegments(src.x, src.y, dst.x, dst.y));
      ghosts.push({ x: dst.x, y: dst.y, isWhite: step.player === "white" });
    }
    return { arrows, ghosts };
  }, [beforeBoard, turn, layout]);

  if (turn.length === 0) return null;

  const r = layout.checkerR * 0.85;

  return (
    <View
      pointerEvents="none"
      style={{ position: "absolute", left: 0, top: 0, width, height }}
    >
      <Canvas style={{ width, height }}>
        {arrows.map((d, i) => (
          <Path
            key={`arr-${i}`}
            path={d}
            color="#E3B341"
            opacity={0.9}
            style="stroke"
            strokeWidth={3}
          />
        ))}
        {ghosts.map((g, i) => (
          <Circle
            key={`gh-${i}`}
            cx={g.x}
            cy={g.y}
            r={r}
            color={g.isWhite ? "#FFFDF5" : "#17100B"}
            opacity={0.45}
          />
        ))}
        {ghosts.map((g, i) => (
          <Circle
            key={`ghr-${i}`}
            cx={g.x}
            cy={g.y}
            r={r}
            color="#E3B341"
            opacity={0.9}
            style="stroke"
            strokeWidth={2}
          />
        ))}
      </Canvas>
    </View>
  );
}
