import { useEffect, useMemo } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

const COLORS = ["#E3B341", "#F5EFE2", "#FF4D00", "#C9A227", "#2E1C11"];
const COUNT = 36;

function hash01(n: number): number {
  const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function ConfettiPiece({
  index,
  burstKey,
  width,
  height,
  side,
}: {
  index: number;
  burstKey: number;
  width: number;
  height: number;
  side: "top" | "bottom";
}) {
  const cfg = useMemo(() => {
    const h = (salt: number) => hash01(burstKey * 131 + index * 17 + salt);
    return {
      startX: h(1) * width,
      delay: h(2) * 500,
      duration: 1700 + h(3) * 900,
      drift: (h(4) - 0.5) * 60,
      spin: 360 + h(5) * 540,
      color: COLORS[index % COLORS.length]!,
      wobble: 6 + h(6) * 10,
    };
  }, [burstKey, index, width]);

  const startY = side === "bottom" ? height * 0.48 : -16;
  const fallDist = side === "bottom" ? height * 0.45 : height * 0.75;

  const p = useSharedValue(0);
  useEffect(() => {
    p.value = 0;
    p.value = withDelay(
      cfg.delay,
      withRepeat(
        withTiming(1, { duration: cfg.duration, easing: Easing.linear }),
        -1,
        false,
      ),
    );
  }, [burstKey, cfg.delay, cfg.duration, p]);

  const style = useAnimatedStyle(() => {
    const v = p.value;
    return {
      transform: [
        { translateY: startY + fallDist * v },
        { translateX: Math.sin(v * Math.PI * 3) * cfg.wobble + cfg.drift * v },
        { rotate: `${v * cfg.spin}deg` },
      ],
      opacity: v < 0.82 ? 1 : 1 - (v - 0.82) / 0.18,
    };
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.piece,
        { left: cfg.startX, backgroundColor: cfg.color },
        style,
      ]}
    />
  );
}

/** Oyun sonunda kazanan tarafta patlayan konfeti yağmuru. */
export function Confetti({
  active,
  burstKey,
  width,
  height,
  side,
}: {
  active: boolean;
  burstKey: number;
  width: number;
  height: number;
  side: "top" | "bottom";
}) {
  if (!active) return null;
  return (
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: 0,
        bottom: 0,
        overflow: "hidden",
      }}
    >
      {Array.from({ length: COUNT }, (_, i) => (
        <ConfettiPiece
          key={`${burstKey}-${i}`}
          index={i}
          burstKey={burstKey}
          width={width}
          height={height}
          side={side}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  piece: {
    position: "absolute",
    top: 0,
    width: 9,
    height: 13,
    borderRadius: 2,
  },
});
