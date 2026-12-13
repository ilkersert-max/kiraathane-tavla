import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { colors } from "../src/theme";

const PIP_MAP: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

interface DiceFaceProps {
  value: number;
  dim?: boolean;
  /** Zar atılıyorken true: yüzler hızla döner, zar takla atar. */
  rolling?: boolean;
  /** Her yeni atışta artar; iniş sekmesi (pop) bunu tetikler. */
  rollId?: number;
  /** Zar kenar uzunluğu (tahta ölçeğine göre oranlanır). */
  size?: number;
}

export function DiceFace({
  value,
  dim,
  rolling = false,
  rollId = 0,
  size = 52,
}: DiceFaceProps) {
  const [displayValue, setDisplayValue] = useState(value);

  // Dönüş animasyonu (progress 0->1 tekrarlı) + iniş sekmesi
  const spin = useSharedValue(0);
  const pop = useSharedValue(1);

  useEffect(() => {
    if (rolling) {
      spin.value = withRepeat(
        withTiming(1, { duration: 300, easing: Easing.linear }),
        -1,
        false,
      );
    } else {
      spin.value = withTiming(0, { duration: 160, easing: Easing.out(Easing.quad) });
    }
  }, [rolling, spin]);

  useEffect(() => {
    if (!rolling && rollId > 0) {
      pop.value = withSequence(
        withTiming(1.3, { duration: 110, easing: Easing.out(Easing.quad) }),
        withSpring(1, { damping: 11, stiffness: 280 }),
      );
    }
  }, [rolling, rollId, pop]);

  // Atış sırasında yüzleri hızla değiştir
  useEffect(() => {
    if (!rolling) {
      setDisplayValue(value);
      return;
    }
    setDisplayValue(1 + Math.floor(Math.random() * 6));
    const id = setInterval(() => {
      setDisplayValue(1 + Math.floor(Math.random() * 6));
    }, 65);
    return () => clearInterval(id);
  }, [rolling, value]);

  const animatedStyle = useAnimatedStyle(() => {
    const bob = Math.sin(spin.value * Math.PI * 2);
    return {
      transform: [
        { rotate: `${spin.value * 360}deg` },
        { translateY: bob * -4 },
        { scale: pop.value * (1 + bob * 0.08) },
      ],
    };
  });

  const pips = PIP_MAP[displayValue] ?? [];

  return (
    <Animated.View style={animatedStyle}>
      <View style={[styles.dieWrap, { width: size, height: size }]}>
        {/* Ekstrüzyon: alt/sağ kenarda derinlik katmanı */}
        <View
          style={[
            styles.extrusion,
            {
              width: size,
              height: size,
              left: size * 0.06,
              top: size * 0.08,
              borderRadius: size * 0.25,
            },
          ]}
        />
        <View
          style={[
            styles.die,
            {
              width: size,
              height: size,
              borderRadius: size * 0.25,
              padding: size * 0.13,
            },
            dim && styles.dieDim,
          ]}
        >
          <View
            pointerEvents="none"
            style={[
              styles.sheen,
              {
                width: size * 0.27,
                height: size * 1.45,
                left: size * 0.15,
                top: -size * 0.23,
                borderRadius: size * 0.15,
              },
            ]}
          />
          {Array.from({ length: 9 }, (_, i) => (
            <View key={i} style={styles.pipCell}>
              {pips.includes(i) ? (
                <View
                  style={[
                    styles.pip,
                    {
                      width: size * 0.19,
                      height: size * 0.19,
                      borderRadius: size * 0.095,
                    },
                    i === 4 && styles.pipCenter,
                    i === 4 && {
                      width: size * 0.21,
                      height: size * 0.21,
                      borderRadius: size * 0.105,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.pipHighlight,
                      {
                        width: Math.max(2, size * 0.06),
                        height: Math.max(2, size * 0.06),
                        left: size * 0.04,
                        top: size * 0.04,
                        borderRadius: size * 0.03,
                      },
                    ]}
                  />
                </View>
              ) : null}
            </View>
          ))}
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  dieWrap: {
    width: 52,
    height: 52,
    position: "relative",
  },
  extrusion: {
    position: "absolute",
    left: 3,
    top: 4,
    width: 52,
    height: 52,
    borderRadius: 13,
    backgroundColor: "#D8C69C",
  },
  die: {
    position: "absolute",
    left: 0,
    top: 0,
    width: 52,
    height: 52,
    borderRadius: 13,
    backgroundColor: "#FFFEF9",
    borderWidth: 1.5,
    borderColor: "#141414",
    padding: 7,
    flexDirection: "row",
    flexWrap: "wrap",
    overflow: "hidden",
    shadowColor: "#000000",
    shadowOpacity: 0.28,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 3 },
    elevation: 5,
  },
  dieDim: { opacity: 0.55 },
  pipCell: {
    width: "33.33%",
    height: "33.33%",
    alignItems: "center",
    justifyContent: "center",
  },
  pip: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#171310",
  },
  pipCenter: {
    backgroundColor: colors.accent,
    width: 11,
    height: 11,
    borderRadius: 6,
  },
  pipHighlight: {
    position: "absolute",
    left: 2,
    top: 2,
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: "#FFFFFF",
    opacity: 0.45,
  },
  sheen: {
    position: "absolute",
    left: 8,
    top: -12,
    width: 14,
    height: 76,
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
    opacity: 0.16,
    transform: [{ rotate: "24deg" }],
  },
});
