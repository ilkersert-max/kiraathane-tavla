import { useEffect, useMemo } from "react";
import { View } from "react-native";
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  LinearTransition,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { DiceFace } from "./Dice";
import { barX, computeLayout } from "./boardLayout";

export interface BoardDieItem {
  id: number;
  value: number;
}

interface BoardDiceProps {
  items: BoardDieItem[];
  rolling: boolean;
  rollId: number;
  /** İnsan zarı alttan, bot zarı üstten fırlatılır. */
  origin: "top" | "bottom";
  dim?: boolean;
  /** Düşeşte altın hale + parçacık efekti. */
  glow?: boolean;
  width: number;
  height: number;
}

const GOLD = "#E3B341";

/** Deterministik sözde-rastgele [0,1) — aynı atışta aynı fizik parametreleri. */
function hash01(n: number): number {
  const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

interface Travel {
  startX: number;
  startY: number;
  x: number;
  y: number;
  startRot: number;
  restRot: number;
}

/** Geride kalan siluet (hareket bulanıklığı hissi). */
function GhostDie({
  progress,
  lag,
  travel,
  size,
}: {
  progress: SharedValue<number>;
  lag: number;
  travel: Travel;
  size: number;
}) {
  const style = useAnimatedStyle(() => {
    const p = Math.max(0, Math.min(1, progress.value - lag));
    const hop =
      Math.abs(Math.sin(p * Math.PI * 2.2)) * (1 - p) * 20 +
      Math.sin(p * Math.PI) * 24;
    return {
      transform: [
        { translateX: interpolate(p, [0, 1], [travel.startX, travel.x]) },
        {
          translateY:
            interpolate(p, [0, 1], [travel.startY, travel.y]) - hop,
        },
        {
          rotate: `${interpolate(p, [0, 1], [travel.startRot, travel.restRot])}deg`,
        },
      ],
      opacity: (1 - p) * 0.3,
    };
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: "absolute", left: 0, top: 0 }, style]}
    >
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size * 0.25,
          backgroundColor: "#FFFEF9",
          borderWidth: 1.5,
          borderColor: "#141414",
        }}
      />
    </Animated.View>
  );
}

/** Yükseklikle küçülüp solan dinamik gölge. */
function DieShadow({
  progress,
  altitude,
  travel,
  size,
}: {
  progress: SharedValue<number>;
  altitude: SharedValue<number>;
  travel: Travel;
  size: number;
}) {
  const style = useAnimatedStyle(() => {
    const p = progress.value;
    const alt = altitude.value;
    return {
      transform: [
        { translateX: interpolate(p, [0, 1], [travel.startX, travel.x]) },
        { translateY: interpolate(p, [0, 1], [travel.startY, travel.y]) + 10 },
        { scale: Math.max(0.72, 1 - alt * 0.28) },
      ],
      opacity: Math.max(0.12, 0.32 - alt * 0.2),
    };
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: "absolute", left: 0, top: 0 }, style]}
    >
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size * 0.25,
          backgroundColor: "#000000",
        }}
      />
    </Animated.View>
  );
}

/** Düşeşte altın parçacık. */
function Sparkle({
  progress,
  cx,
  cy,
  dx,
  dy,
  delay,
}: {
  progress: SharedValue<number>;
  cx: number;
  cy: number;
  dx: number;
  dy: number;
  delay: number;
}) {
  const style = useAnimatedStyle(() => {
    const p = Math.max(0, Math.min(1, progress.value - delay));
    return {
      transform: [
        { translateX: dx * p },
        { translateY: dy * p },
        { scale: 1 - p * 0.6 },
      ],
      opacity: 1 - p,
    };
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.sparkle,
        { left: cx - 3.5, top: cy - 3.5 },
        style,
      ]}
    />
  );
}

function BoardDie({
  item,
  index,
  count,
  x,
  y,
  size,
  rolling,
  rollId,
  origin,
  dim,
  glow,
}: {
  item: BoardDieItem;
  index: number;
  count: number;
  x: number;
  y: number;
  size: number;
  rolling: boolean;
  rollId: number;
  origin: "top" | "bottom";
  dim?: boolean;
  glow?: boolean;
}) {
  const rnd = hash01(item.id * 12.9 + rollId * 78.2 + index * 3.7);
  const duration = 600 + Math.round(rnd * 140) + index * 45;
  const travel: Travel = {
    x,
    y,
    startX:
      x +
      (origin === "bottom" ? 120 + rnd * 50 : -(120 + rnd * 50)) +
      (index - (count - 1) / 2) * 30,
    startY: y + (origin === "bottom" ? 150 + rnd * 50 : -(150 + rnd * 50)),
    startRot: (origin === "bottom" ? -1 : 1) * (150 + rnd * 70),
    restRot: Math.round(hash01(item.id * 3.1 + rollId * 7.7) * 17 - 8.5),
  };

  const t = useSharedValue(1);
  const pulse = useSharedValue(0);
  const sparks = useSharedValue(0);
  const alt = useSharedValue(0);
  const rotT = useSharedValue(1);
  const burstT = useSharedValue(0);

  // Her yeni atışta zar kenardan uçarak gelir; 2-3 sekme + sürtünme ile durur.
  useEffect(() => {
    if (rollId === 0) return;
    t.value = 0;
    t.value = withTiming(1, {
      duration,
      easing: Easing.out(Easing.cubic),
    });
    // Çok aşamalı sekme: yükseklik 1 -> 0.45 -> 0.14 -> 0 (sönümlenen)
    alt.value = 1;
    alt.value = withSequence(
      withTiming(0.45, { duration: 210, easing: Easing.out(Easing.quad) }),
      withTiming(0.14, { duration: 170, easing: Easing.in(Easing.quad) }),
      withTiming(0, { duration: 170, easing: Easing.out(Easing.quad) }),
    );
    // Slerp kilitlenmesi: son ~0,24 sn'de hedef yüze yumuşak oturuş.
    // Cocked dice (eğik zar) imkansız: son açı her zaman restRot'a gider.
    rotT.value = 0;
    rotT.value = withDelay(
      400,
      withTiming(1, { duration: 240, easing: Easing.out(Easing.quad) }),
    );
    if (glow) {
      burstT.value = 0;
      burstT.value = withTiming(1, {
        duration: 650,
        easing: Easing.out(Easing.quad),
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rollId]);

  // Düşeş halesi nabzı
  useEffect(() => {
    if (glow) {
      pulse.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 320, easing: Easing.inOut(Easing.quad) }),
          withTiming(0.35, { duration: 320 }),
        ),
        -1,
        true,
      );
    } else {
      pulse.value = withTiming(0, { duration: 200 });
    }
  }, [glow, pulse]);

  // Düşeş parçacıkları
  useEffect(() => {
    if (glow && rollId > 0) {
      sparks.value = 0;
      sparks.value = withTiming(1, {
        duration: 950,
        easing: Easing.out(Easing.quad),
      });
    }
  }, [glow, rollId, sparks]);

  const haloStyle = useAnimatedStyle(() => ({ opacity: pulse.value }));

  const burstStyle = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(burstT.value, [0, 1], [1, 1.8]) }],
    opacity: (1 - burstT.value) * 0.85,
  }));

  const mainStyle = useAnimatedStyle(() => {
    const p = t.value;
    const a = alt.value;
    return {
      transform: [
        { translateX: interpolate(p, [0, 1], [travel.startX, travel.x]) },
        {
          translateY:
            interpolate(p, [0, 1], [travel.startY, travel.y]) - a * 46,
        },
        {
          rotate: `${interpolate(rotT.value, [0, 1], [travel.startRot, travel.restRot])}deg`,
        },
        { skewX: `${(1 - p) * p * -16}deg` },
        { skewY: `${(1 - p) * p * 10}deg` },
        {
          scale:
            interpolate(p, [0, 1], [0.7, 1]) * (1 + a * 0.3),
        },
      ],
      opacity: interpolate(p, [0, 0.12, 1], [0, 1, 1]),
    };
  });

  const sparkles = glow
    ? Array.from({ length: 10 }, (_, k) => {
        const angle = (k / 10) * Math.PI * 2 + hash01(item.id + k) * 0.8;
        const dist = 30 + hash01(item.id * 7 + k * 3) * 22;
        return {
          key: k,
          dx: Math.cos(angle) * dist,
          dy: Math.sin(angle) * dist,
          delay: k * 0.06,
        };
      })
    : [];

  return (
    <>
      <DieShadow progress={t} altitude={alt} travel={travel} size={size} />
      {rolling ? (
        <>
          <GhostDie progress={t} lag={0.07} travel={travel} size={size} />
          <GhostDie progress={t} lag={0.14} travel={travel} size={size} />
        </>
      ) : null}
      {glow ? (
        <>
          <Animated.View
            pointerEvents="none"
            style={[
              styles.burstRing,
              {
                left: x - 2,
                top: y - 2,
                width: size + 4,
                height: size + 4,
                borderRadius: (size + 4) * 0.3,
              },
              burstStyle,
            ]}
          />
          <Animated.View
            pointerEvents="none"
            style={[
              styles.halo,
              {
                left: x - 9,
                top: y - 9,
                width: size + 18,
                height: size + 18,
                borderRadius: (size + 18) * 0.32,
              },
              haloStyle,
            ]}
          />
        </>
      ) : null}
      {sparkles.map((s) => (
        <Sparkle
          key={s.key}
          progress={sparks}
          cx={x + size / 2}
          cy={y + size / 2}
          dx={s.dx}
          dy={s.dy}
          delay={s.delay}
        />
      ))}
      <Animated.View
        entering={FadeIn.duration(120)}
        exiting={FadeOut.duration(180)}
        layout={LinearTransition.duration(200)}
        pointerEvents="none"
        style={[{ position: "absolute", left: 0, top: 0 }, mainStyle]}
      >
        <DiceFace
          value={item.value}
          size={size}
          dim={dim}
          rolling={rolling}
          rollId={rollId}
        />
      </Animated.View>
    </>
  );
}

/**
 * Zarları tahta yüzeyinde gösterir. Zar boyutu pul çapına oranlanır
 * (pul çapının ~0.95'i) — tahta büyüdükçe zar da büyür.
 */
export function BoardDice({
  items,
  rolling,
  rollId,
  origin,
  dim,
  glow,
  width,
  height,
}: BoardDiceProps) {
  const layout = useMemo(() => computeLayout(width, height), [width, height]);

  if (items.length === 0) return null;

  const dieSize = Math.max(
    20,
    Math.min(48, Math.round(layout.checkerR * 2 * 0.95)),
  );
  const gap = Math.round(dieSize * 0.45);
  const totalWidth = items.length * dieSize + (items.length - 1) * gap;
  // Orta şeridin boş kısımlarına otururlar (pulları kapatmazlar):
  // insan zarı sağda, bot zarı solda.
  const barLeft = barX(layout);
  const barRight = barLeft + layout.barWidth;
  const centerX =
    origin === "bottom"
      ? barRight + (layout.innerX0 + layout.innerW - barRight) * 0.62
      : layout.innerX0 + (barLeft - layout.innerX0) * 0.38;
  const startX = centerX - totalWidth / 2;
  const centerY = layout.midY + layout.midH / 2;

  return (
    <>
      {items.map((item, i) => (
        <BoardDie
          key={item.id}
          item={item}
          index={i}
          count={items.length}
          x={startX + i * (dieSize + gap)}
          y={centerY - dieSize / 2}
          size={dieSize}
          rolling={rolling}
          rollId={rollId}
          origin={origin}
          dim={dim}
          glow={glow}
        />
      ))}
    </>
  );
}

const styles = {
  burstRing: {
    position: "absolute",
    borderWidth: 2.5,
    borderColor: GOLD,
  } as const,
  halo: {
    position: "absolute",
    borderWidth: 2,
    borderColor: GOLD,
    shadowColor: GOLD,
    shadowOpacity: 0.9,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 0 },
  } as const,
  sparkle: {
    position: "absolute",
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: GOLD,
  } as const,
};
