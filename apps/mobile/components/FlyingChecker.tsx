import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";

export interface FlyerPiece {
  id: number;
  isWhite: boolean;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  size: number;
  /** Kırılan pul: dönerken uçar. */
  spin?: boolean;
  /** Varışta ahşap tozu/kıvılcım patlaması. */
  burst?: boolean;
  /** Başlangıç gecikmesi (kırılan pul, saldıran indikten sonra uçar). */
  delay?: number;
  /** Parça süresi (varsayılan: genel duration). */
  duration?: number;
}

function BurstSparkles({
  progress,
  cx,
  cy,
}: {
  progress: SharedValue<number>;
  cx: number;
  cy: number;
}) {
  return (
    <>
      {Array.from({ length: 6 }, (_, k) => (
        <BurstSparkle
          key={k}
          progress={progress}
          cx={cx}
          cy={cy}
          index={k}
        />
      ))}
    </>
  );
}

function BurstSparkle({
  progress,
  cx,
  cy,
  index,
}: {
  progress: SharedValue<number>;
  cx: number;
  cy: number;
  index: number;
}) {
  const angle = (index / 6) * Math.PI * 2;
  const dist = 24 + (index % 3) * 7;
  const style = useAnimatedStyle(() => {
    const p = Math.max(0, Math.min(1, (progress.value - 0.78) / 0.22));
    return {
      transform: [
        { translateX: Math.cos(angle) * dist * p },
        { translateY: Math.sin(angle) * dist * p },
        { scale: 1 - p * 0.5 },
      ],
      opacity: 1 - p,
    };
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.sparkle, { left: cx - 3, top: cy - 3 }, style]}
    />
  );
}

/** Çarpışma anında genişleyen şok halkası. */
function RippleRing({
  progress,
  cx,
  cy,
  size,
}: {
  progress: SharedValue<number>;
  cx: number;
  cy: number;
  size: number;
}) {
  const style = useAnimatedStyle(() => ({
    transform: [
      { scale: interpolate(progress.value, [0.78, 1], [0.6, 1.9]) },
    ],
    opacity: interpolate(progress.value, [0.78, 1], [0.85, 0]),
  }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.ripple,
        { left: cx - size / 2, top: cy - size / 2, width: size, height: size, borderRadius: size / 2 },
        style,
      ]}
    />
  );
}

function FlyerPieceView({
  piece,
  duration,
}: {
  piece: FlyerPiece;
  duration: number;
}) {
  const t = useSharedValue(0);

  const pieceDuration = piece.duration ?? duration;
  useEffect(() => {
    t.value = 0;
    t.value = withDelay(
      piece.delay ?? 0,
      withTiming(1, {
        duration: pieceDuration,
        easing: Easing.bezier(0.16, 1, 0.3, 1),
      }),
    );
  }, [piece.delay, pieceDuration, t]);

  // Dinamik gölge: pul havadayken küçülür ve solar
  const shadowStyle = useAnimatedStyle(() => {
    const p = t.value;
    const hop = Math.sin(p * Math.PI);
    return {
      transform: [
        { translateX: interpolate(p, [0, 1], [piece.x1, piece.x2]) },
        { translateY: interpolate(p, [0, 1], [piece.y1, piece.y2]) + 8 },
        { scale: 1 - hop * 0.28 },
      ],
      opacity: 0.3 - hop * 0.15,
    };
  });

  const style = useAnimatedStyle(() => {
    const p = t.value;
    const lift = Math.sin(p * Math.PI);
    const land = interpolate(p, [0, 0.82, 1], [0, 0, 1]);
    return {
      transform: [
        { translateX: interpolate(p, [0, 1], [piece.x1, piece.x2]) },
        {
          translateY:
            interpolate(p, [0, 1], [piece.y1, piece.y2]) - lift * (piece.spin ? 42 : 30),
        },
        {
          rotate: `${piece.spin ? interpolate(p, [0, 1], [0, 360]) : interpolate(p, [0, 1], [0, 6])}deg`,
        },
        { scaleX: 1 + lift * 0.12 - land * 0.06 },
        { scaleY: 1 + lift * 0.18 - land * 0.04 },
      ],
    };
  });

  return (
    <>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.flyShadow,
          {
            width: piece.size,
            height: piece.size,
            borderRadius: piece.size / 2,
          },
          shadowStyle,
        ]}
      />
      {piece.burst ? (
        <>
          <RippleRing
            progress={t}
            cx={piece.x2 + piece.size / 2}
            cy={piece.y2 + piece.size / 2}
            size={piece.size}
          />
          <BurstSparkles
            progress={t}
            cx={piece.x2 + piece.size / 2}
            cy={piece.y2 + piece.size / 2}
          />
        </>
      ) : null}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.checker,
          {
            width: piece.size,
            height: piece.size,
            borderRadius: piece.size / 2,
            backgroundColor: piece.isWhite ? "#FFFDF5" : "#17100B",
            borderColor: piece.isWhite ? "#8A6D3B" : "#C9A227",
          },
          style,
        ]}
      >
        <View
          style={[
            styles.innerRing,
            {
              borderColor: piece.isWhite
                ? "rgba(138,109,59,0.4)"
                : "rgba(255,230,180,0.4)",
            },
          ]}
        />
        <View
          style={[
            styles.dimple,
            {
              backgroundColor: piece.isWhite ? "#CBB489" : "#000000",
              opacity: piece.isWhite ? 0.6 : 0.45,
            },
          ]}
        />
      </Animated.View>
    </>
  );
}

/**
 * Parabolik yay ile uçan pullar: saldıran pul hanesine süzülür,
 * kırılan pul dönerek bara fırlar, varışta parçacık patlaması olur.
 */
export function FlyingCheckers({
  pieces,
  duration,
}: {
  pieces: FlyerPiece[];
  duration: number;
}) {
  return (
    <>
      {pieces.map((piece) => (
        <FlyerPieceView key={piece.id} piece={piece} duration={duration} />
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  checker: {
    position: "absolute",
    left: 0,
    top: 0,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000000",
    shadowOpacity: 0.3,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 3 },
    elevation: 6,
  },
  innerRing: {
    position: "absolute",
    width: "62%",
    height: "62%",
    borderRadius: 99,
    borderWidth: 1.2,
  },
  dimple: {
    width: "30%",
    height: "30%",
    borderRadius: 99,
  },
  flyShadow: {
    position: "absolute",
    left: 0,
    top: 0,
    backgroundColor: "#000000",
  },
  ripple: {
    position: "absolute",
    borderWidth: 2.5,
    borderColor: "#E3B341",
  },
  sparkle: {
    position: "absolute",
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#E3B341",
  },
});
