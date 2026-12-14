import { useCallback, useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import type { BoardState } from "@tavla/shared";
import { TavlaBoard } from "./TavlaBoard";
import { playDiceRollSounds } from "../src/diceSounds";

const FACES: number[][] = [
  [4],
  [0, 8],
  [0, 4, 8],
  [0, 2, 6, 8],
  [0, 2, 4, 6, 8],
  [0, 2, 3, 5, 6, 8],
];

interface MenuStageProps {
  board: BoardState;
  width: number;
  height: number;
  compact?: boolean;
  soundOn: boolean;
}

/** A-gece sahnesi: perspektifli tahta + düşen zarlar. Sahneye dokunmak zar atar. */
export function MenuStage({
  board,
  width,
  height,
  compact,
  soundOn,
}: MenuStageProps) {
  const [faces, setFaces] = useState<[number, number]>([3, 5]);
  const settle = useSharedValue(0);
  const drop = useSharedValue(0);
  const rollSpin = useSharedValue(0);

  // Açılış: tahta yerine oturur, ardından zarlar düşer.
  useEffect(() => {
    settle.value = withTiming(1, {
      duration: 1300,
      easing: Easing.bezier(0.2, 0.9, 0.25, 1),
    });
    drop.value = withDelay(
      700,
      withTiming(1, { duration: 620, easing: Easing.out(Easing.quad) }),
    );
  }, [drop, settle]);

  const boardStyle = useAnimatedStyle(() => ({
    transform: [
      { perspective: 850 },
      { rotateX: `${88 - 32 * settle.value}deg` },
      { rotateZ: `${-30 + 23 * settle.value}deg` },
      { scale: 0.7 + 0.2 * settle.value },
    ],
    opacity: settle.value,
  }));

  const diceStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: -70 + 76 * drop.value },
      { rotate: `${-260 + 268 * drop.value}deg` },
      { scale: 0.6 + 0.4 * drop.value },
    ],
    opacity: drop.value,
  }));

  const diceSpinStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rollSpin.value}deg` }],
  }));

  const roll = useCallback(() => {
    setFaces([
      1 + Math.floor(Math.random() * 6),
      1 + Math.floor(Math.random() * 6),
    ]);
    rollSpin.value = withSequence(
      withTiming(rollSpin.value - 360, { duration: 700, easing: Easing.out(Easing.quad) }),
      withTiming(rollSpin.value, { duration: 0 }),
    );
    playDiceRollSounds(soundOn);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  }, [rollSpin, soundOn]);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Zar at"
      onPress={roll}
      style={styles.stage}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          styles.board,
          {
            width,
            height,
            shadowColor: "#000",
            shadowOpacity: 0.55,
            shadowRadius: 22,
            shadowOffset: { width: 0, height: 24 },
          },
          boardStyle,
        ]}
      >
        <TavlaBoard
          board={board}
          width={width}
          height={height}
          selectedFrom={null}
          destinations={[]}
          decorative
          onTap={() => {}}
        />
      </Animated.View>

      <Animated.View
        pointerEvents="none"
        style={[styles.dice, compact && styles.diceCompact, diceStyle]}
      >
        <Animated.View style={[styles.dieWrap, diceSpinStyle]}>
          <Die value={faces[0]} />
        </Animated.View>
        <Animated.View style={[styles.dieWrap, styles.dieSecond, diceSpinStyle]}>
          <Die value={faces[1]} />
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}

function Die({ value }: { value: number }) {
  const pips = FACES[value - 1] ?? FACES[0]!;
  return (
    <View style={styles.die}>
      {Array.from({ length: 9 }, (_, i) => (
        <View
          key={i}
          style={[styles.pip, pips.includes(i) && styles.pipOn]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { flex: 1, alignItems: "center", justifyContent: "center" },
  board: { position: "absolute" },
  dice: {
    position: "absolute",
    right: "10%",
    top: "12%",
    flexDirection: "row",
    gap: 10,
    transform: [{ rotate: "-8deg" }],
  },
  diceCompact: { right: "6%", top: "6%" },
  dieWrap: { transform: [{ rotate: "8deg" }] },
  dieSecond: { marginTop: 6 },
  die: {
    width: 50,
    height: 50,
    borderRadius: 12,
    backgroundColor: "#FFF9E8",
    borderWidth: 1,
    borderColor: "rgba(62,40,20,0.18)",
    flexDirection: "row",
    flexWrap: "wrap",
    padding: 9,
    shadowColor: "#000",
    shadowOpacity: 0.35,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
  pip: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "transparent",
    margin: 1,
  },
  pipOn: { backgroundColor: "#2A1A0E" },
});
