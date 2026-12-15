import { useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
} from "react-native-reanimated";
import {
  Canvas,
  Circle,
  Group,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Turbulence,
  RoundedRect,
  vec,
} from "@shopify/react-native-skia";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import type { BoardState } from "@tavla/shared";
import { colors } from "../src/theme";
import {
  barCheckerPosition,
  barX,
  checkerPosition,
  columnCenterX,
  columnX,
  computeLayout,
  hitTest,
  pointColumn,
  trayDiscPosition,
  visualPoint,
  type TapTarget,
} from "./boardLayout";

interface TavlaBoardProps {
  board: BoardState;
  width: number;
  height: number;
  /** Seçili kaynak: puan numarası (1..24) veya -1 (bar). */
  selectedFrom: number | null;
  /** Vurgulanacak hedefler: puanlar (1..24) ve/veya 0 (beyaz taşıma). */
  destinations: number[];
  /** Siyah bakışı: tablo izleyiciye göre çevrilir (çevrimiçi/yerel siyah oyuncu). */
  flipped?: boolean;
  /** Menü sahnesi gibi dekoratif kullanımda sayı katmanını gizler. */
  decorative?: boolean;
  /** Sürüklenebilir kaynaklar: puanlar (1..24) ve/veya -1 (bar). */
  draggableSources?: number[];
  onTap: (target: TapTarget) => void;
  onDragStart?: (target: TapTarget) => void;
  onDragEnd?: (target: TapTarget) => void;
}

function trianglePath(
  layout: ReturnType<typeof computeLayout>,
  point: number,
): string {
  const vp = visualPoint(point, layout.flipped);
  const col = pointColumn(vp);
  const x0 = columnX(layout, col);
  const x1 = x0 + layout.colW;
  const cx = columnCenterX(layout, col);
  if (vp > 12) {
    const baseY = layout.topRowY;
    const apexY = layout.topRowY + layout.topRowH * 0.8;
    return `M ${x0} ${baseY} L ${x1} ${baseY} L ${cx} ${apexY} Z`;
  }
  const baseY = layout.bottomRowY + layout.bottomRowH;
  const apexY = layout.bottomRowY + layout.bottomRowH * 0.2;
  return `M ${x0} ${baseY} L ${x1} ${baseY} L ${cx} ${apexY} Z`;
}

/**
 * Dokunma iyileştirme: Bir pula yakın dokunulursa o pul seçilir
 * (dar mobil sütunlarda ıskalamayı önler).
 */
function enhanceTap(
  layout: ReturnType<typeof computeLayout>,
  board: BoardState,
  x: number,
  y: number,
): TapTarget {
  const candidates: { dist: number; target: TapTarget }[] = [];
  const consider = (cx: number, cy: number, target: TapTarget) => {
    candidates.push({ dist: Math.hypot(cx - x, cy - y), target });
  };
  for (let point = 1; point <= 24; point++) {
    const n = Math.abs(board.points[point - 1] ?? 0);
    if (n === 0) continue;
    for (let i = 0; i < Math.min(n, 5); i++) {
      const pos = checkerPosition(layout, point, i, Math.min(n, 5));
      consider(pos.x, pos.y, { kind: "point", point });
    }
    if (n > 5) {
      const layer = n - 4;
      const base = checkerPosition(layout, point, 4, 5);
      consider(
        base.x + layer * 3.5,
        base.y +
          (visualPoint(point, layout.flipped) > 12
            ? layer * 3.5
            : -layer * 3.5),
        { kind: "point", point },
      );
    }
  }
  for (const player of ["white", "black"] as const) {
    const n = board.bar[player];
    for (let i = 0; i < Math.min(n, 5); i++) {
      const pos = barCheckerPosition(layout, player, i, Math.max(1, n));
      consider(pos.x, pos.y, { kind: "bar" });
    }
  }
  candidates.sort((a, b) => a.dist - b.dist);
  const best = candidates[0];
  if (best && best.dist <= layout.checkerR + 10) return best.target;
  return hitTest(layout, x, y);
}

export function TavlaBoard({
  board,
  width,
  height,
  selectedFrom,
  destinations,
  flipped = false,
  decorative = false,
  draggableSources,
  onTap,
  onDragStart,
  onDragEnd,
}: TavlaBoardProps) {
  const layout = useMemo(
    () => computeLayout(width, height, flipped),
    [width, height, flipped],
  );

  // --- Sürükle-bırak: hayalet pul konumu (UI thread) + kaynak durumu (JS) ---
  const ghostX = useSharedValue(0);
  const ghostY = useSharedValue(0);
  const ghostOpacity = useSharedValue(0);
  const dragStartX = useSharedValue(0);
  const dragStartY = useSharedValue(0);
  const dragMoved = useSharedValue(0);
  const [dragCode, setDragCode] = useState<number | null>(null);
  const [dragIsWhite, setDragIsWhite] = useState(true);

  const beginDragJS = (target: TapTarget, code: number, isWhite: boolean) => {
    setDragCode(code);
    setDragIsWhite(isWhite);
    onDragStart?.(target);
  };
  const endDragJS = (target: TapTarget) => {
    setDragCode(null);
    onDragEnd?.(target);
    setTimeout(() => {
      dragMoved.value = 0;
    }, 120);
  };

  const panGesture = useMemo(
    () =>
      Gesture.Pan()
        .minDistance(6)
        .onBegin((event) => {
          dragStartX.value = event.x;
          dragStartY.value = event.y;
          dragMoved.value = 0;
          const target = enhanceTap(layout, board, event.x, event.y);
          const code =
            target.kind === "bar"
              ? -1
              : target.kind === "point"
                ? target.point
                : null;
          if (code === null || !draggableSources?.includes(code)) return;
          const isWhite =
            code === -1
              ? board.bar.white > 0
              : (board.points[code - 1] ?? 0) > 0;
          ghostX.value = event.x;
          ghostY.value = event.y;
          ghostOpacity.value = 1;
          runOnJS(beginDragJS)(target, code, isWhite);
        })
        .onUpdate((event) => {
          if (ghostOpacity.value === 0) return;
          const dx = event.x - dragStartX.value;
          const dy = event.y - dragStartY.value;
          if (dx * dx + dy * dy > 100) dragMoved.value = 1;
          ghostX.value = event.x;
          ghostY.value = event.y;
        })
        .onEnd((event) => {
          const wasDrag = dragMoved.value === 1 && ghostOpacity.value === 1;
          ghostOpacity.value = 0;
          if (!wasDrag) return;
          const target = hitTest(layout, event.x, event.y);
          runOnJS(endDragJS)(target);
        }),
    // Jestler her render yenilenir (beginDragJS/endDragJS kapanımları güncel kalsın)
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [layout, board, draggableSources, onDragStart, onDragEnd],
  );

  const boardGesture = useMemo(
    () =>
      Gesture.Simultaneous(
        Gesture.Tap().onEnd((event) => {
          if (dragMoved.value === 1) return;
          onTap(enhanceTap(layout, board, event.x, event.y));
        }),
        panGesture,
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [layout, board, onTap, panGesture],
  );

  const ghostStyle = useAnimatedStyle(() => ({
    opacity: ghostOpacity.value,
    transform: [
      { translateX: ghostX.value - layout.checkerR },
      { translateY: ghostY.value - layout.checkerR },
      { scale: 1.14 },
    ],
  }));

  const r = layout.checkerR;
  const destinationSet = new Set(destinations);

  const points = Array.from({ length: 24 }, (_, i) => i + 1);

  // Prosedürel ahşap damarı (deterministik): oyun alanı ve çerçeve için
  // dalgalı damar çizgileri üretir.
  const grain = useMemo(() => {
    let seed = 987654321;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const wavyH = (x0: number, x1: number, y: number) => {
      let d = `M ${x0} ${y.toFixed(1)}`;
      let x = x0;
      while (x < x1 - 1) {
        const nx = Math.min(x1, x + 28 + rand() * 46);
        const cy = y + (rand() * 2 - 1) * 1.6;
        d += ` Q ${((x + nx) / 2).toFixed(1)} ${cy.toFixed(1)} ${nx.toFixed(1)} ${y.toFixed(1)}`;
        x = nx;
      }
      return d;
    };
    const wavyV = (y0: number, y1: number, x: number) => {
      let d = `M ${x} ${y0.toFixed(1)}`;
      let y = y0;
      while (y < y1 - 1) {
        const ny = Math.min(y1, y + 28 + rand() * 46);
        const cx = x + (rand() * 2 - 1) * 1.6;
        d += ` Q ${cx.toFixed(1)} ${((y + ny) / 2).toFixed(1)} ${x.toFixed(1)} ${ny.toFixed(1)}`;
        y = ny;
      }
      return d;
    };
    type GrainLine = { d: string; color: string; opacity: number; width: number };
    const field: GrainLine[] = [];
    const fieldColors = ["#B98A4E", "#F0D29A", "#9A6B35", "#C79A5C"];
    for (
      let y = layout.innerY0 + 5;
      y < layout.innerY0 + layout.innerH - 3;
      y += 5 + rand() * 5
    ) {
      field.push({
        d: wavyH(layout.innerX0 + 5, layout.innerX0 + layout.innerW - 5, y),
        color: fieldColors[Math.floor(rand() * fieldColors.length)]!,
        opacity: 0.1 + rand() * 0.16,
        width: 0.8 + rand() * 1.6,
      });
    }
    const frame: GrainLine[] = [];
    const frameColors = ["#2E1A0C", "#8A5A33", "#3E2716"];
    const pick = () => frameColors[Math.floor(rand() * frameColors.length)]!;
    for (const fx of [3.5, 6.5, 9.5, width - 9.5, width - 6.5, width - 3.5]) {
      frame.push({
        d: wavyV(14, height - 14, fx),
        color: pick(),
        opacity: 0.18 + rand() * 0.18,
        width: 0.8 + rand() * 1.4,
      });
    }
    for (const fy of [3.5, 6.5, 9.5, height - 9.5, height - 6.5, height - 3.5]) {
      frame.push({
        d: wavyH(16, width - 16, fy),
        color: pick(),
        opacity: 0.18 + rand() * 0.18,
        width: 0.8 + rand() * 1.4,
      });
    }
    return { field, frame };
  }, [layout, width, height]);

  const renderChecker = (
    cx: number,
    cy: number,
    isWhite: boolean,
    radius: number,
    key: string,
    selected = false,
  ) => (
    <Group key={key}>
      {/* Parlak taş: gölge + radyal gradyan + iç halka + parlama */}
      <Circle cx={cx} cy={cy + 2.5} r={radius} color="#000000" opacity={0.25} />
      <Circle cx={cx} cy={cy} r={radius}>
        <RadialGradient
          c={vec(cx - radius * 0.35, cy - radius * 0.35)}
          r={radius * 1.15}
          colors={
            isWhite
              ? ["#FFFDF5", "#F3E9D2", "#D9C69C"]
              : ["#5A4030", "#2A1B10", "#120B06"]
          }
        />
      </Circle>
      <Circle
        cx={cx}
        cy={cy}
        r={radius}
        color={isWhite ? "#8A6D3B" : "#C9A227"}
        style="stroke"
        strokeWidth={1.5}
      />
      <Circle
        cx={cx}
        cy={cy}
        r={radius * 0.62}
        color={isWhite ? "rgba(138,109,59,0.35)" : "rgba(255,230,180,0.35)"}
        style="stroke"
        strokeWidth={1.1}
      />
      {/* Parlama yayı (specular arc) */}
      <Path
        path={`M ${cx - radius * 0.48} ${cy - radius * 0.16} A ${radius * 0.62} ${radius * 0.62} 0 0 1 ${cx - radius * 0.16} ${cy - radius * 0.48}`}
        color="#FFFFFF"
        opacity={0.55}
        style="stroke"
        strokeWidth={1.6}
      />
      {/* Parlama yayı (specular arc) */}
      <Path
        path={`M ${cx - radius * 0.48} ${cy - radius * 0.16} A ${radius * 0.62} ${radius * 0.62} 0 0 1 ${cx - radius * 0.16} ${cy - radius * 0.48}`}
        color="#FFFFFF"
        opacity={0.55}
        style="stroke"
        strokeWidth={1.6}
      />
      {/* Parmak çukuru (içbükey merkez) */}
      <Circle
        cx={cx}
        cy={cy}
        r={radius * 0.3}
        color={isWhite ? "#CBB489" : "#000000"}
        opacity={isWhite ? 0.5 : 0.35}
      />
      <Circle
        cx={cx - radius * 0.34}
        cy={cy - radius * 0.38}
        r={radius * 0.2}
        color="#FFFFFF"
        opacity={isWhite ? 0.7 : 0.35}
      />
      {selected ? (
        <Circle
          cx={cx}
          cy={cy}
          r={radius + 3}
          color="#E3B341"
          style="stroke"
          strokeWidth={3}
        />
      ) : null}
    </Group>
  );

  return (
    <View style={[{ width, height }, styles.boardShadow]}>
      <GestureDetector gesture={boardGesture}>
        <Canvas style={{ width, height }}>
          {/* Ceviz çerçeve + damar çizgileri */}
          <RoundedRect x={0} y={0} width={width} height={height} r={16}>
            <LinearGradient
              start={vec(0, 0)}
              end={vec(width, height)}
              colors={["#6B4226", "#4A2C17", "#2E1A0C", "#5A3A20"]}
            />
          </RoundedRect>
          {grain.frame.map((g, i) => (
            <Path
              key={`fg-${i}`}
              path={g.d}
              color={g.color}
              opacity={g.opacity}
              style="stroke"
              strokeWidth={g.width}
            />
          ))}
          <RoundedRect
            x={5}
            y={5}
            width={width - 10}
            height={height - 10}
            r={12}
            color="#D9A441"
            opacity={0.55}
            style="stroke"
            strokeWidth={1.5}
          />
          <RoundedRect
            x={1}
            y={1}
            width={width - 2}
            height={height - 2}
            r={15}
            color="#2E1A0C"
            style="stroke"
            strokeWidth={2}
          />
          {/* Pirinç menteşeler: dış çerçevenin üst/alt uçlarında (cep şeritlerinin dışında) */}
          {[2, height - 12].map(
            (hy) => {
              const hx = barX(layout) - 3;
              return (
                <Group key={`hinge-${hy}`}>
                  <RoundedRect
                    x={hx}
                    y={hy}
                    width={layout.barWidth + 6}
                    height={10}
                    r={3}
                  >
                    <LinearGradient
                      start={vec(0, hy)}
                      end={vec(0, hy + 10)}
                      colors={["#8A6D1F", "#E3B341", "#8A6D1F"]}
                    />
                  </RoundedRect>
                  <Circle cx={hx + 7} cy={hy + 5} r={2} color="#2E1C10" />
                  <Circle
                    cx={hx + layout.barWidth - 1}
                    cy={hy + 5}
                    r={2}
                    color="#2E1C10"
                  />
                </Group>
              );
            },
          )}
          {/* Oyun alanı */}
          <RoundedRect
            x={layout.innerX0}
            y={layout.innerY0}
            width={layout.innerW}
            height={layout.innerH}
            r={6}
          >
            <LinearGradient
              start={vec(0, layout.innerY0)}
              end={vec(0, layout.innerY0 + layout.innerH)}
              colors={["#E7C184", "#C99A5B"]}
            />
          </RoundedRect>
          {/* Akçaağaç damarları */}
          {grain.field.map((g, i) => (
            <Path
              key={`fld-${i}`}
              path={g.d}
              color={g.color}
              opacity={g.opacity}
              style="stroke"
              strokeWidth={g.width}
            />
          ))}
          <RoundedRect
            x={layout.innerX0}
            y={layout.innerY0}
            width={layout.innerW}
            height={layout.innerH}
            r={6}
            color="#3A2410"
            opacity={0.9}
            style="stroke"
            strokeWidth={1.5}
          />
          {/* İçe dönük dudak (bevel/lip): zarların sekmesi için yükselti */}
          <RoundedRect
            x={layout.innerX0 - 4}
            y={layout.innerY0 - 4}
            width={layout.innerW + 8}
            height={layout.innerH + 8}
            r={10}
            color="#3A2410"
            opacity={0.85}
            style="stroke"
            strokeWidth={3}
          />

          {/* Orta şerit */}
          <Rect
            x={layout.innerX0}
            y={layout.midY}
            width={layout.innerW}
            height={layout.midH}
            color="#4A2E1B"
          />
          {/* Bar dikmesi (orta şeritle aynı ton: tek parça birleşir) */}
          <Rect
            x={barX(layout)}
            y={layout.topRowY}
            width={layout.barWidth}
            height={layout.innerH}
            color="#4A2E1B"
          />
          <Rect
            x={barX(layout) + layout.barWidth / 2 - 1.5}
            y={layout.topRowY}
            width={3}
            height={layout.innerH}
            color="#D9A441"
          />
          {/* Bar yuva halkaları kaldırıldı (pul sanılmasına yol açıyordu) */}

          {/* İç gölgeler (kasa derinliği hissi) */}
          <Rect
            x={layout.innerX0}
            y={layout.innerY0}
            width={layout.innerW}
            height={18}
          >
            <LinearGradient
              start={vec(0, layout.innerY0)}
              end={vec(0, layout.innerY0 + 18)}
              colors={["rgba(46,28,17,0.35)", "rgba(46,28,17,0)"]}
            />
          </Rect>
          <Rect
            x={layout.innerX0}
            y={layout.innerY0 + layout.innerH - 18}
            width={layout.innerW}
            height={18}
          >
            <LinearGradient
              start={vec(0, layout.innerY0 + layout.innerH)}
              end={vec(0, layout.innerY0 + layout.innerH - 18)}
              colors={["rgba(46,28,17,0.35)", "rgba(46,28,17,0)"]}
            />
          </Rect>
          <Rect
            x={layout.innerX0}
            y={layout.innerY0}
            width={14}
            height={layout.innerH}
          >
            <LinearGradient
              start={vec(layout.innerX0, 0)}
              end={vec(layout.innerX0 + 14, 0)}
              colors={["rgba(46,28,17,0.28)", "rgba(46,28,17,0)"]}
            />
          </Rect>
          <Rect
            x={layout.innerX0 + layout.innerW - 14}
            y={layout.innerY0}
            width={14}
            height={layout.innerH}
          >
            <LinearGradient
              start={vec(layout.innerX0 + layout.innerW, 0)}
              end={vec(layout.innerX0 + layout.innerW - 14, 0)}
              colors={["rgba(46,28,17,0.28)", "rgba(46,28,17,0)"]}
            />
          </Rect>
          {/* Prosedürel damar dokusu (Turbulence shader) */}
          <RoundedRect
            x={layout.innerX0}
            y={layout.innerY0}
            width={layout.innerW}
            height={layout.innerH}
            r={6}
            opacity={0.07}
          >
            <Turbulence
              freqX={0.008}
              freqY={0.16}
              octaves={3}
              seed={7}
              tileWidth={256}
              tileHeight={256}
            />
          </RoundedRect>

          {/* İç gölgeler (kasa derinliği hissi) */}
          <Rect x={layout.innerX0} y={layout.innerY0} width={layout.innerW} height={18}>
            <LinearGradient
              start={vec(0, layout.innerY0)}
              end={vec(0, layout.innerY0 + 18)}
              colors={["rgba(46,28,17,0.35)", "rgba(46,28,17,0)"]}
            />
          </Rect>
          <Rect
            x={layout.innerX0}
            y={layout.innerY0 + layout.innerH - 18}
            width={layout.innerW}
            height={18}
          >
            <LinearGradient
              start={vec(0, layout.innerY0 + layout.innerH)}
              end={vec(0, layout.innerY0 + layout.innerH - 18)}
              colors={["rgba(46,28,17,0.35)", "rgba(46,28,17,0)"]}
            />
          </Rect>
          <Rect x={layout.innerX0} y={layout.innerY0} width={14} height={layout.innerH}>
            <LinearGradient
              start={vec(layout.innerX0, 0)}
              end={vec(layout.innerX0 + 14, 0)}
              colors={["rgba(46,28,17,0.28)", "rgba(46,28,17,0)"]}
            />
          </Rect>
          <Rect
            x={layout.innerX0 + layout.innerW - 14}
            y={layout.innerY0}
            width={14}
            height={layout.innerH}
          >
            <LinearGradient
              start={vec(layout.innerX0 + layout.innerW, 0)}
              end={vec(layout.innerX0 + layout.innerW - 14, 0)}
              colors={["rgba(46,28,17,0.28)", "rgba(46,28,17,0)"]}
            />
          </Rect>
          {/* Prosedürel damar dokusu (Turbulence shader) */}
          <RoundedRect
            x={layout.innerX0}
            y={layout.innerY0}
            width={layout.innerW}
            height={layout.innerH}
            r={6}
            opacity={0.07}
          >
            <Turbulence
              freqX={0.008}
              freqY={0.16}
              octaves={3}
              seed={7}
              tileWidth={256}
              tileHeight={256}
            />
          </RoundedRect>

          {/* Puan üçgenleri */}
          {points.map((point) => (
            <Group key={`tri-${point}`}>
              <Path
                path={trianglePath(layout, point)}
                color={point % 2 === 0 ? "#2E1C11" : "#A9713F"}
              />
              <Path
                path={trianglePath(layout, point)}
                color="#141414"
                opacity={0.35}
                style="stroke"
                strokeWidth={1}
              />
            </Group>
          ))}

          {/* Sıcak masa ışığı (yumuşak spot havası) */}
          <RoundedRect
            x={layout.innerX0}
            y={layout.innerY0}
            width={layout.innerW}
            height={layout.innerH}
            r={6}
          >
            <RadialGradient
              c={vec(width / 2, layout.topRowY + 40)}
              r={Math.max(width, height) * 0.75}
              colors={["rgba(255,214,150,0.20)", "rgba(255,214,150,0)"]}
            />
          </RoundedRect>

          {/* Seçim vurgusu */}
          {selectedFrom !== null && selectedFrom >= 1 ? (
            <Path
              path={trianglePath(layout, selectedFrom)}
              color="#E3B341"
              opacity={0.45}
            />
          ) : null}
          {selectedFrom === -1 ? (
            <Rect
              x={barX(layout)}
              y={layout.topRowY}
              width={layout.barWidth}
              height={layout.innerH}
              color="#E3B341"
              opacity={0.35}
            />
          ) : null}

          {/* Hedef vurguları */}
          {destinations.map((to) => {
            if (to === 0 || to === 25) {
              const t = to === 25 ? layout.offTrayBlack : layout.offTrayWhite;
              return (
                <RoundedRect
                  key="dest-off"
                  x={t.x}
                  y={t.y}
                  width={t.width}
                  height={t.height}
                  r={6}
                  color={colors.accent}
                  opacity={0.35}
                />
              );
            }
            const existing = board.points[to - 1] ?? 0;
            const idx = existing > 0 ? existing : 0;
            const pos = checkerPosition(layout, to, idx, idx + 1);
            return (
              <Group key={`dest-${to}`}>
                <Circle
                  cx={pos.x}
                  cy={pos.y}
                  r={r * 1.28}
                  color="#E3B341"
                  opacity={0.22}
                />
                <Circle
                  cx={pos.x}
                  cy={pos.y}
                  r={r * 0.95}
                  color="#E3B341"
                  opacity={0.95}
                />
                <Circle
                  cx={pos.x}
                  cy={pos.y}
                  r={r * 0.95}
                  color="#141414"
                  style="stroke"
                  strokeWidth={2}
                />
                <Circle cx={pos.x} cy={pos.y} r={r * 0.22} color="#2E1C11" />
              </Group>
            );
          })}

          {/* Taşlar */}
          {points.map((point) => {
            const v = board.points[point - 1] ?? 0;
            if (v === 0) return null;
            const isWhite = v > 0;
            const n = Math.abs(v);
            const vp = visualPoint(point, layout.flipped);
            const elements = [];
            for (let i = 0; i < n; i++) {
              // Sürüklenen pulun üstteki taşı hayaletle birlikte gizlenir
              if (dragCode === point && i === n - 1) continue;
              // 5'e kadar doğal dizilim; 6+ pullar ikinci kat (bindirme) olur
              const baseIdx = Math.min(i, 4);
              let pos = checkerPosition(
                layout,
                point,
                baseIdx,
                Math.min(n, 5),
              );
              if (i >= 5) {
                const layer = i - 4;
                pos = {
                  x: pos.x + layer * 3.5,
                  y: pos.y + (vp > 12 ? layer * 3.5 : -layer * 3.5),
                };
              }
              // Seçilen pul hafif kalkar (hover hissi)
              const isSelTop = point === selectedFrom && i === n - 1;
              if (isSelTop) {
                pos = {
                  x: pos.x,
                  y: pos.y + (vp > 12 ? 5 : -5),
                };
              }
              elements.push(
                renderChecker(
                  pos.x,
                  pos.y,
                  isWhite,
                  isSelTop ? r * 1.12 : r,
                  `${point}-${i}`,
                  isSelTop,
                ),
              );
            }
            return elements;
          })}

          {/* Bar taşları */}
          {(["white", "black"] as const).map((player) => {
            const n = board.bar[player];
            const visible = Math.min(n, 5);
            const arr = [];
            for (let i = 0; i < visible; i++) {
              if (
                dragCode === -1 &&
                (player === "white") === dragIsWhite &&
                i === visible - 1
              )
                continue;
              const pos = barCheckerPosition(layout, player, i, n);
              const br = Math.min(r, layout.barWidth / 2 - 3);
              arr.push(
                renderChecker(
                  pos.x,
                  pos.y,
                  player === "white",
                  br,
                  `bar-${player}-${i}`,
                ),
              );
            }
            return arr;
          })}

          {/* Taşıma tepsisi */}
          <RoundedRect
            x={layout.offTrayWhite.x}
            y={layout.offTrayWhite.y}
            width={layout.offTrayWhite.width}
            height={layout.offTrayWhite.height}
            r={6}
            color="#2E1C10"
            opacity={1}
          />
          <RoundedRect
            x={layout.offTrayWhite.x}
            y={layout.offTrayWhite.y}
            width={layout.offTrayWhite.width}
            height={layout.offTrayWhite.height}
            r={6}
            color="#C9A227"
            opacity={0.85}
            style="stroke"
            strokeWidth={1.5}
          />
          {destinationSet.has(0) ? (
            <RoundedRect
              x={layout.offTrayWhite.x}
              y={layout.offTrayWhite.y}
              width={layout.offTrayWhite.width}
              height={layout.offTrayWhite.height}
              r={6}
              color="#E3B341"
              style="stroke"
              strokeWidth={2.5}
            />
          ) : null}
          {/* Çıkan taş göstergeleri (yatay cep şeridi) */}
          {Array.from({ length: Math.min(board.off.white, 15) }, (_, i) => {
            const r = layout.trayDiscR;
            const pos = trayDiscPosition(layout, "white", i);
            const cx = pos.x;
            const cy = pos.y;
            return (
              <Group key={`offw-${i}`}>
                <Circle cx={cx} cy={cy} r={r} color={colors.whiteChecker} />
                <Circle
                  cx={cx}
                  cy={cy}
                  r={r}
                  color="#8A6D3B"
                  style="stroke"
                  strokeWidth={1.2}
                />
                <Circle cx={cx} cy={cy} r={r * 0.3} color="#CBB489" opacity={0.7} />
              </Group>
            );
          })}
          {/* Siyahın topladığı pullar (cep şeridi) */}
          <RoundedRect
            x={layout.offTrayBlack.x}
            y={layout.offTrayBlack.y}
            width={layout.offTrayBlack.width}
            height={layout.offTrayBlack.height}
            r={6}
            color="#2E1C10"
          />
          <RoundedRect
            x={layout.offTrayBlack.x}
            y={layout.offTrayBlack.y}
            width={layout.offTrayBlack.width}
            height={layout.offTrayBlack.height}
            r={6}
            color="#C9A227"
            opacity={0.85}
            style="stroke"
            strokeWidth={1.5}
          />
          {destinationSet.has(25) ? (
            <RoundedRect
              x={layout.offTrayBlack.x}
              y={layout.offTrayBlack.y}
              width={layout.offTrayBlack.width}
              height={layout.offTrayBlack.height}
              r={6}
              color="#E3B341"
              style="stroke"
              strokeWidth={2.5}
            />
          ) : null}
          {Array.from({ length: Math.min(board.off.black, 15) }, (_, i) => {
            const r = layout.trayDiscR;
            const pos = trayDiscPosition(layout, "black", i);
            const cx = pos.x;
            const cy = pos.y;
            return (
              <Group key={`offb-${i}`}>
                <Circle cx={cx} cy={cy} r={r} color="#17100B" />
                <Circle
                  cx={cx}
                  cy={cy}
                  r={r}
                  color="#C9A227"
                  style="stroke"
                  strokeWidth={1.2}
                />
                <Circle cx={cx} cy={cy} r={r * 0.22} color="#E3B341" opacity={0.85} />
              </Group>
            );
          })}
        </Canvas>
      </GestureDetector>

      {/* Sürüklenen pulun hayaleti */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.dragGhost,
          {
            width: layout.checkerR * 2,
            height: layout.checkerR * 2,
            borderRadius: layout.checkerR,
            backgroundColor: dragIsWhite ? "#FFFDF5" : "#17100B",
            borderColor: dragIsWhite ? "#8A6D3B" : "#C9A227",
          },
          ghostStyle,
        ]}
      >
        <View
          style={[
            styles.dragGhostInner,
            {
              borderColor: dragIsWhite
                ? "rgba(138,109,59,0.4)"
                : "rgba(255,230,180,0.4)",
            },
          ]}
        />
      </Animated.View>

      {/* Puan numaraları: üçgen uçlarının boş alanlarında */}
      {decorative ? null : (
      <View
        pointerEvents="none"
        style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }}
      >
        {points.map((point) => {
          const vp = visualPoint(point, layout.flipped);
          const col = pointColumn(vp);
          const isTop = vp > 12;
          // Dolu hanelerde (5+ pul) numara pulun altında kalır; gösterme
          if (Math.abs(board.points[point - 1] ?? 0) >= 5) return null;
          const tipY = isTop
            ? layout.topRowY + layout.topRowH * 0.8
            : layout.bottomRowY + layout.bottomRowH * 0.2;
          const isDarkPoint = point % 2 === 0;
          return (
            <Text
              key={`pnum-${point}`}
              style={[
                styles.pointNumberInside,
                {
                  left: columnX(layout, col) + 1,
                  width: layout.colW - 2,
                  top: isTop ? tipY - 15 : tipY + 3,
                  color: isDarkPoint ? "#E3B341" : "#2E1C11",
                },
              ]}
            >
              {point}
            </Text>
          );
        })}
        {/* Marka yazısı kaldırıldı: bot zarları bu alana oturuyor */}
        {/* Cep sayaçları: pulların dizildiği yönün karşı ucunda */}
        <Text
          style={[
            styles.trayCount,
            {
              left:
                layout.offTrayWhite.y < height / 2
                  ? layout.offTrayWhite.x + layout.offTrayWhite.width - 28
                  : layout.offTrayWhite.x + 4,
              width: 24,
              top: layout.offTrayWhite.y + layout.offTrayWhite.height / 2 - 9,
            },
          ]}
        >
          {`${board.off.white}`}
        </Text>
        <Text
          style={[
            styles.trayCount,
            {
              left:
                layout.offTrayBlack.y < height / 2
                  ? layout.offTrayBlack.x + layout.offTrayBlack.width - 28
                  : layout.offTrayBlack.x + 4,
              width: 24,
              top: layout.offTrayBlack.y + layout.offTrayBlack.height / 2 - 9,
            },
          ]}
        >
          {`${board.off.black}`}
        </Text>
        {/* 5+ pul yığınlarında adet göstergesi */}
        {points.map((point) => {
          const v = board.points[point - 1] ?? 0;
          const n = Math.abs(v);
          if (n <= 5) return null;
          const layer = n - 4;
          const base = checkerPosition(layout, point, 4, 5);
          const px = base.x + layer * 3.5;
          const py =
            base.y +
            (visualPoint(point, layout.flipped) > 12
              ? layer * 3.5
              : -layer * 3.5);
          return (
            <Text
              key={`cnt-${point}`}
              style={[
                styles.pointCount,
                { left: px - 11, top: py - 7 },
              ]}
            >
              {n}
            </Text>
          );
        })}
        {board.bar.white > 5 ? (
          <Text
            style={[
              styles.barCount,
              {
                left: barX(layout),
                width: layout.barWidth,
                top: layout.flipped
                  ? layout.topRowY + 3
                  : layout.bottomRowY + layout.bottomRowH - 14,
              },
            ]}
          >
            {board.bar.white}
          </Text>
        ) : null}
        {board.bar.black > 5 ? (
          <Text
            style={[
              styles.barCount,
              {
                left: barX(layout),
                width: layout.barWidth,
                top: layout.flipped
                  ? layout.bottomRowY + layout.bottomRowH - 14
                  : layout.topRowY + 3,
              },
            ]}
          >
            {board.bar.black}
          </Text>
        ) : null}
      </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  boardShadow: {
    borderRadius: 16,
    shadowColor: "#000000",
    shadowOpacity: 0.35,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  trayCount: {
    position: "absolute",
    fontSize: 16,
    fontWeight: "800",
    textAlign: "center",
    color: "#E3B341",
  },
  barCount: {
    position: "absolute",
    fontSize: 11,
    fontWeight: "800",
    textAlign: "center",
    color: "#F0D9A8",
  },
  pointNumberInside: {
    position: "absolute",
    height: 12,
    fontSize: 10,
    fontWeight: "800",
    textAlign: "center",
    textShadowColor: "rgba(46,28,17,0.45)",
    textShadowOffset: { width: 0.5, height: 0.5 },
    textShadowRadius: 2,
  },
  pointCount: {
    position: "absolute",
    width: 22,
    fontSize: 11,
    fontWeight: "800",
    textAlign: "center",
    color: "#2E1C11",
  },
  dragGhost: {
    position: "absolute",
    left: 0,
    top: 0,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000000",
    shadowOpacity: 0.45,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 6 },
    elevation: 12,
  },
  dragGhostInner: {
    width: "62%",
    height: "62%",
    borderRadius: 99,
    borderWidth: 1.2,
  },
});
