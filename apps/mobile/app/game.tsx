import {
  router,
  useFocusEffect,
  useLocalSearchParams,
  useNavigation,
  type Href,
} from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  AccessibilityInfo,
  Pressable,
  type TextStyle,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  acceptCube,
  applyStep,
  applyTurn,
  canDouble,
  chooseTurn,
  computeOutcome,
  createInitialBoard,
  createRng,
  evaluateBoard,
  getBestMoveSequence,
  getLegalTurns,
  getMatchWinner,
  getScenario,
  getWinner,
  gradeMove,
  initialCube,
  isCrawfordGame,
  pipCount,
  secureRollDice,
  type Difficulty,
  type MoveGrade,
  type ScenarioPreset,
} from "@tavla/engine";
import * as Haptics from "expo-haptics";
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  ZoomIn,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import type {
  BoardState,
  CubeState,
  DiceRoll,
  GameOutcome,
  MatchConfig,
  MatchScore,
  MoveStep,
  Player,
} from "@tavla/shared";
import { BoardDice, type BoardDieItem } from "../components/BoardDice";
import { Confetti } from "../components/Confetti";
import { FlyingCheckers, type FlyerPiece } from "../components/FlyingChecker";
import {
  initDiceSounds,
  playCheckerSound,
  playDiceRollSounds,
  playHitSound,
  playWinSound,
  primeAudio,
} from "../src/diceSounds";
import { GhostMove } from "../components/GhostMove";
import {
  loadDiceHistory,
  loadSettings,
  saveDiceHistory,
  saveSettings,
  type Settings,
} from "../src/settings";
import { ownerAt } from "@tavla/shared";
import { TavlaBoard } from "../components/TavlaBoard";
import {
  barCheckerPosition,
  barX,
  checkerPosition,
  computeLayout,
  trayDiscPosition,
  type TapTarget,
} from "../components/boardLayout";
import { useAuth } from "../src/AuthContext";
import { recordMissionEvent, type MissionEventResult } from "../src/missions";
import { useTheme, useThemedStyles } from "../src/ThemeContext";
import { fonts, iconSize, radius, spacing, type Palette } from "../src/theme";

type Phase =
  | "setup"
  | "human-roll"
  | "human-move"
  | "bot-move"
  | "game-over"
  | "match-over"
  | "scenario-done";

const GRADE_LABELS: Record<MoveGrade, string> = {
  perfect: "Mükemmel Hamle",
  good: "İyi Hamle",
  dubious: "Şüpheli Hamle",
  blunder: "Büyük Hata",
};

interface TurnContext {
  startBoard: BoardState;
  dice: DiceRoll;
  steps: MoveStep[];
  player: Player;
}

// Zorluk/puan seçimleri ana menüden parametreyle gelir (bkz. index.tsx)

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

function expandDice(dice: DiceRoll): number[] {
  return dice[0] === dice[1]
    ? [dice[0], dice[0], dice[0], dice[0]]
    : [dice[0], dice[1]];
}

function sameStep(a: MoveStep, b: MoveStep | undefined): boolean {
  return !!b && a.from === b.from && a.to === b.to && a.die === b.die && a.player === b.player;
}

/** Aynı hedefe giden adaylardan tam taşıma zarını tercih et. */
function preferredMove(moves: MoveStep[]): MoveStep | undefined {
  return [...moves].sort((a, b) => {
    const aExact = a.to === 0 && a.die === a.from ? 0 : 1;
    const bExact = b.to === 0 && b.die === b.from ? 0 : 1;
    return aExact - bExact;
  })[0];
}

{/* Zar bileşeni components/Dice.tsx içinde (animasyonlu) */}

function outcomeText(
  outcome: GameOutcome,
  mode: "bot" | "local" | "scenario" = "bot",
): string {
  const who =
    mode === "local"
      ? outcome.winner === "white"
        ? "Beyaz"
        : "Siyah"
      : outcome.winner === "white"
        ? "Sen"
        : "Bot";
  const type =
    outcome.type === "gammon"
      ? "gammon"
      : outcome.type === "backgammon"
        ? "backgammon"
        : "tek puan";
  return `${who} ${type} ile kazandı (+${outcome.pointsAwarded} puan)`;
}

/** Nabız gibi atan geçerli hamle halkası. */
function ValidMarker({
  x,
  y,
  size,
  progress,
}: {
  x: number;
  y: number;
  size: number;
  progress: ReturnType<typeof useSharedValue<number>>;
}) {
  const styles = useThemedStyles(gameStyles);
  const style = useAnimatedStyle(() => {
    const p = progress.value;
    return {
      transform: [{ scale: 1 + p * 0.25 }],
      opacity: 0.95 - p * 0.55,
    };
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.validMarker,
        { left: x - size / 2, top: y - size / 2, width: size, height: size, borderRadius: size / 2 },
        style,
      ]}
    />
  );
}

/** Oyuncu avatarı: sıradaki oyuncuda altın halka + parlama. */
function PlayerAvatar({
  isWhite,
  active,
  bot,
}: {
  isWhite: boolean;
  active: boolean;
  bot?: boolean;
}) {
  const styles = useThemedStyles(gameStyles);
  return (
    <View
      style={[
        styles.avatar,
        isWhite ? styles.avatarWhite : styles.avatarBlack,
        active && styles.avatarActive,
      ]}
    >
      <MaterialCommunityIcons
        name={isWhite ? "account" : bot ? "robot-outline" : "account-outline"}
        size={24}
        color={isWhite ? "#141414" : "#F5EFE2"}
        accessible={false}
      />
    </View>
  );
}

/** Skor sayısı: değişiminde zoom ile belirir (teleport yok). */
function ScoreNumber({
  value,
  style,
}: {
  value: number;
  style?: TextStyle;
}) {
  return (
    <Animated.Text key={value} entering={ZoomIn.duration(260)} style={style}>
      {value}
    </Animated.Text>
  );
}

/** Vido zarı: barın üzerinde durur, teklif anında merkeze süzülür. */
function CubeMarker({
  value,
  phase,
  x,
  y,
  cx,
  cy,
  acceptX,
  acceptY,
}: {
  value: number;
  phase: "idle" | "offering" | "accepted";
  x: number;
  y: number;
  cx: number;
  cy: number;
  acceptX: number;
  acceptY: number;
}) {
  const styles = useThemedStyles(gameStyles);
  const t = useSharedValue(0);
  const flip = useSharedValue(0);

  useEffect(() => {
    const target = phase === "idle" ? 0 : phase === "offering" ? 1 : 2;
    t.value = withTiming(target, {
      duration: 520,
      easing: Easing.out(Easing.cubic),
    });
  }, [phase, t]);

  useEffect(() => {
    flip.value = 0;
    flip.value = withTiming(
      1,
      { duration: 450, easing: Easing.out(Easing.quad) },
      (finished) => {
        if (finished) flip.value = 0;
      },
    );
  }, [value, flip]);

  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: interpolate(t.value, [0, 1, 2], [x, cx, acceptX]) },
      { translateY: interpolate(t.value, [0, 1, 2], [y, cy, acceptY]) },
      { scale: interpolate(t.value, [0, 1, 2], [1, 1.5, 1.12]) },
      { rotateY: `${flip.value * 180}deg` },
      { rotate: `${interpolate(t.value, [0, 1, 2], [0, -8, 3])}deg` },
    ],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: "absolute", left: 0, top: 0 }, style]}
    >
      <View style={styles.cubeFace}>
        <Text style={styles.cubeText}>{value}</Text>
      </View>
    </Animated.View>
  );
}

export default function GameScreen() {
  const { user, recordResult, continueAsGuest, loading: authLoading } = useAuth();
  const { colors } = useTheme();
  const styles = useThemedStyles(gameStyles);
  const navigation = useNavigation();

  /** Geçmiş yoksa (doğrudan link) ana ekrana dön; GO_BACK hatası vermez. */
  const goBackSafe = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/");
  };
  const params = useLocalSearchParams<{
    mode?: string;
    scenario?: string;
    difficulty?: string;
    points?: string;
  }>();
  const gameMode: "bot" | "local" | "scenario" =
    params.mode === "local"
      ? "local"
      : params.mode === "scenario"
        ? "scenario"
        : "bot";
  const scenario: ScenarioPreset | undefined =
    gameMode === "scenario" ? getScenario(params.scenario ?? "") : undefined;
  const screenTitle =
    gameMode === "local"
      ? "İki Kişilik"
      : gameMode === "scenario"
        ? "Usta Pozisyonu"
        : "Bot Maçı";
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  // Sabit boyut: yalnızca pencere boyutuna bağlıdır (faz değişimlerinde
  // tahta büyüyüp küçülmez). Yükseklik rezervi ince HUD'a göre hesaplanır.
  // Yatayda yan sütunlar (skor + kontroller) tahtayı sarar; dikeyde tek sütun.
  const isLandscape = windowWidth > windowHeight * 1.05;
  const BOARD_ASPECT = isLandscape ? 0.86 : 1.05;
  const isWideLayout = isLandscape;
  const sideColumnW = windowWidth < 1080 ? 196 : 240;
  const availW = Math.max(260, windowWidth - spacing.sm * 2);
  const fitWidth = (reserve: number) =>
    Math.min(availW, Math.max(300, windowHeight - reserve) / BOARD_ASPECT, 980);
  let boardWidth: number;
  if (isWideLayout) {
    boardWidth = Math.max(
      300,
      Math.min(
        windowWidth - sideColumnW * 2 - spacing.sm * 4 - spacing.xs * 2,
        (windowHeight - spacing.sm * 2) / BOARD_ASPECT,
        980,
      ),
    );
  } else {
    boardWidth = fitWidth(168);
    if ((windowWidth - boardWidth) / 2 >= 150) {
      const railWidth = fitWidth(72);
      if ((windowWidth - railWidth) / 2 >= 150) boardWidth = railWidth;
    }
  }
  const boardHeight = boardWidth * BOARD_ASPECT;
  // Yan boşluk yeterliyse düğmeler tahtanın yanında dikey rayda durur.
  const showSideRail =
    !isWideLayout && (windowWidth - boardWidth) / 2 >= 150;
  // Tablo bakışı: varsayılan beyaz; siyah oyuncu kendi tarafına çevirir.
  const [boardFlipped, setBoardFlipped] = useState(false);
  const boardLayout = useMemo(
    () => computeLayout(boardWidth, boardHeight, boardFlipped),
    [boardWidth, boardHeight, boardFlipped],
  );
  const camScale = useSharedValue(1);
  const camX = useSharedValue(0);
  const flyerIdRef = useRef(0);
  const pulse = useSharedValue(0);

  const [board, setBoard] = useState<BoardState>(() => createInitialBoard());
  const [phase, setPhase] = useState<Phase>("setup");
  const [difficulty, setDifficulty] = useState<Difficulty>(() =>
    params.difficulty === "easy" || params.difficulty === "hard"
      ? params.difficulty
      : "medium",
  );
  const [pointsToWin, setPointsToWin] = useState<number>(() => {
    const p = Number.parseInt(params.points ?? "", 10);
    return [1, 3, 5, 7].includes(p) ? p : 3;
  });
  const [score, setScore] = useState<MatchScore>({ white: 0, black: 0 });
  const [gameNumber, setGameNumber] = useState(1);
  const [message, setMessage] = useState("Maç başlıyor…");
  const [turnCtx, setTurnCtx] = useState<TurnContext | null>(null);
  const [selectedFrom, setSelectedFrom] = useState<number | null>(null);
  const [lastBotRoll, setLastBotRoll] = useState<DiceRoll | null>(null);
  const [diceRolling, setDiceRolling] = useState(false);
  const [humanRollId, setHumanRollId] = useState(0);
  const [botRollId, setBotRollId] = useState(0);
  const [soundOn, setSoundOn] = useState(true);
  const [glowFor, setGlowFor] = useState<"human" | "bot" | null>(null);
  const [cube, setCube] = useState<CubeState>(() => initialCube(false));
  const [cubePhase, setCubePhase] = useState<"idle" | "offering" | "accepted">(
    "idle",
  );
  const [cubeOffered, setCubeOffered] = useState(false);
  const [flyers, setFlyers] = useState<FlyerPiece[]>([]);
  const [diceHistory, setDiceHistory] = useState<[number, number][]>([]);
  const [activePlayer, setActivePlayer] = useState<Player>("white");
  const [showGhost, setShowGhost] = useState(false);
  const [lastGrade, setLastGrade] = useState<MoveGrade | null>(null);
  const [showPipCount, setShowPipCount] = useState(true);
  const [showValidMoves, setShowValidMoves] = useState(true);
  const [outcome, setOutcome] = useState<GameOutcome | null>(null);
  const [matchWinner, setMatchWinner] = useState<Player | null>(null);
  const [missionToast, setMissionToast] = useState<string | null>(null);
  const missionToastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const boardRef = useRef(board);
  boardRef.current = board;
  const botTokenRef = useRef(0);
  const pendingBotDiceRef = useRef<DiceRoll | null>(null);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const reduceMotionRef = useRef(false);
  const soundOnRef = useRef(true);
  const hapticsRef = useRef(true);

  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((v) => {
        if (alive) reduceMotionRef.current = v;
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    initDiceSounds();
    loadDiceHistory().then(setDiceHistory).catch(() => {});
  }, []);

  const applySettings = (s: Settings) => {
    setSoundOn(s.soundEnabled);
    soundOnRef.current = s.soundEnabled;
    hapticsRef.current = s.hapticsEnabled;
    setShowPipCount(s.showPipCount);
    setShowValidMoves(s.showValidMoves);
  };

  useEffect(() => {
    loadSettings().then(applySettings).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useFocusEffect(() => {
    loadSettings().then(applySettings).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  });

  // Geçerli hamle halkalarının nabız animasyonu
  useEffect(() => {
    pulse.value = withRepeat(
      withTiming(1, { duration: 700, easing: Easing.inOut(Easing.quad) }),
      -1,
      true,
    );
  }, [pulse]);

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    soundOnRef.current = next;
    void saveSettings({ soundEnabled: next });
  };

  const hapticImpact = (style: Haptics.ImpactFeedbackStyle) => {
    if (!hapticsRef.current) return;
    void Haptics.impactAsync(style).catch(() => {});
  };

  const hapticNotify = (type: Haptics.NotificationFeedbackType) => {
    if (!hapticsRef.current) return;
    void Haptics.notificationAsync(type).catch(() => {});
  };

  useEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <Pressable accessibilityRole="button"
          onPress={toggleSound}
          hitSlop={10}
          style={styles.headerSoundButton}
          accessibilityLabel={soundOn ? "Sesi kapat" : "Sesi aç"}
        >
          <MaterialCommunityIcons
            name={soundOn ? "volume-high" : "volume-off"}
            size={24}
            color={colors.cream}
          />
        </Pressable>
      ),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigation, soundOn]);

  useEffect(() => {
    navigation.setOptions({
      title:
        gameMode === "local"
          ? "İki Kişilik"
          : gameMode === "scenario"
            ? "Usta Pozisyonu"
            : "Bot Maçı",
    });
  }, [navigation, gameMode]);

  // Kamera: oyun sonunda hafif yakınlaşma; her turda zar teklifi sıfırlanır
  useEffect(() => {
    if (phase === "game-over" || phase === "match-over") {
      camScale.value = withSpring(1.035, { damping: 14, stiffness: 120 });
    } else {
      camScale.value = withSpring(1, { damping: 16, stiffness: 160 });
    }
  }, [phase, camScale]);

  useEffect(() => {
    if (phase === "human-roll") setCubeOffered(false);
  }, [phase]);
  const matchIdRef = useRef(0);
  const recordedRef = useRef<string | null>(null);

  const config: MatchConfig = useMemo(
    () => ({
      pointsToWin: pointsToWin as MatchConfig["pointsToWin"],
      cubeEnabled: true,
      rated: false,
      turnSeconds: 0,
    }),
    [pointsToWin],
  );

  const clearTimers = () => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
    if (missionToastTimer.current) {
      clearTimeout(missionToastTimer.current);
      missionToastTimer.current = null;
    }
  };

  /** Zar atış animasyonunu başlat (yüzler döner, inişte sekme olur). */
  const triggerRollAnimation = (duration = 600, player: "human" | "bot" = "human") => {
    setDiceRolling(true);
    void primeAudio();
    playDiceRollSounds(soundOnRef.current);
    if (player === "human") setHumanRollId((id) => id + 1);
    else setBotRollId((id) => id + 1);
    const wait = reduceMotionRef.current ? Math.min(duration, 250) : duration;
    const timer = setTimeout(() => {
      setDiceRolling(false);
      hapticImpact(Haptics.ImpactFeedbackStyle.Medium);
    }, wait);
    timersRef.current.push(timer);
  };

  /** Düşeşte altın hale + parçacık efektini kısa süreliğine açar. */
  /** Atılan zarı geçmişe ekler (şeffaflık istatistiği). */
  const recordRoll = (dice: DiceRoll) => {
    setDiceHistory((prev) => {
      const next = [...prev, dice] as [number, number][];
      void saveDiceHistory(next);
      return next;
    });
  };

  const setGlowForRoll = (dice: DiceRoll, player: "human" | "bot") => {
    if (dice[0] !== dice[1]) return;
    hapticImpact(Haptics.ImpactFeedbackStyle.Heavy);
    setGlowFor(player);
    const timer = setTimeout(() => setGlowFor(null), 1800);
    timersRef.current.push(timer);
  };

  const loadScenario = (scn: ScenarioPreset) => {
    botTokenRef.current += 1;
    clearTimers();
    setBoard(scn.board);
    boardRef.current = scn.board;
    setTurnCtx({
      startBoard: scn.board,
      dice: scn.dice,
      steps: [],
      player: "white",
    });
    setActivePlayer("white");
    setCube(initialCube(false));
    setCubePhase("idle");
    setCubeOffered(false);
    setLastBotRoll(null);
    setOutcome(null);
    setLastGrade(null);
    setShowGhost(false);
    setPhase("human-move");
    setMessage(scn.objective);
    triggerRollAnimation(650);
  };

  useEffect(() => {
    if (scenario) loadScenario(scenario);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scenario?.id]);

  useEffect(() => {
    return () => {
      botTokenRef.current += 1;
      clearTimers();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const boardCamStyle = useAnimatedStyle(() => ({
    transform: [{ scale: camScale.value }, { translateX: camX.value }],
  }));

  /** Geçersiz dokunmada mikro sarsıntı geri bildirimi. */
  const shakeBoard = () => {
    camX.value = withSequence(
      withTiming(2.5, { duration: 35 }),
      withTiming(-2.5, { duration: 45 }),
      withTiming(1.2, { duration: 45 }),
      withTiming(0, { duration: 55 }),
    );
  };

  // --- Türetilmiş tur durumu -------------------------------------------------
  const displayBoard = turnCtx
    ? applyTurn(turnCtx.startBoard, turnCtx.steps)
    : board;

  const legalTurns = turnCtx
    ? getLegalTurns(turnCtx.startBoard, turnCtx.player, turnCtx.dice)
    : [];

  const consistentTurns = turnCtx
    ? legalTurns.filter((t) =>
        turnCtx.steps.every((s, i) => sameStep(s, t[i])),
      )
    : [];

  const nextCandidates: MoveStep[] = turnCtx
    ? consistentTurns
        .map((t) => t[turnCtx.steps.length])
        .filter((s): s is MoveStep => !!s)
    : [];

  const destinations = useMemo(() => {
    if (selectedFrom === null) return [];
    const byTarget = new Map<number, MoveStep>();
    for (const move of nextCandidates.filter((m) => m.from === selectedFrom)) {
      const current = byTarget.get(move.to);
      byTarget.set(move.to, current ? preferredMove([current, move])! : move);
    }
    return [...byTarget.keys()];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedFrom, turnCtx?.steps.length, board]);

  /** Sürüklenebilir kaynaklar (puanlar + bar). */
  const draggableSources = [
    ...new Set(nextCandidates.map((m) => m.from)),
  ];

  // Tahta üzerinde gösterilecek zarlar (kullanılanlar adım adım düşer)
  const humanDiceItems: BoardDieItem[] = turnCtx
    ? (() => {
        const expanded = expandDice(turnCtx.dice);
        const used = [...turnCtx.steps];
        return expanded
          .map((value, id) => ({ id, value }))
          .filter((item) => {
            const si = used.findIndex((s) => s.die === item.value);
            if (si >= 0) {
              used.splice(si, 1);
              return false;
            }
            return true;
          });
      })()
    : [];
  const botDiceItems: BoardDieItem[] = lastBotRoll
    ? lastBotRoll.map((value, i) => ({ id: 100 + i, value }))
    : [];

  // --- Geri bildirim: pul oturma / kırma sesleri + haptics -------------------
  const playCheckerFeedback = (hit: boolean) => {
    if (hit) {
      playHitSound(soundOnRef.current);
      hapticImpact(Haptics.ImpactFeedbackStyle.Heavy);
    } else {
      playCheckerSound(soundOnRef.current);
      hapticImpact(Haptics.ImpactFeedbackStyle.Medium);
    }
  };

  // --- Pul uçuşu (parabolik yay + kırma fırlatma) ----------------------------
  const sourceCenter = (b: BoardState, from: number, player: Player) => {
    if (from === -1) {
      return barCheckerPosition(
        boardLayout,
        player,
        0,
        Math.max(1, b.bar[player]),
      );
    }
    const cnt = Math.abs(b.points[from - 1] ?? 0);
    return checkerPosition(
      boardLayout,
      from,
      Math.max(0, Math.min(cnt, 5) - 1),
      Math.min(Math.max(cnt, 1), 5),
    );
  };

  const destCenter = (b: BoardState, step: MoveStep) => {
    if (step.to === 0 || step.to === 25) {
      const count = b.off[step.player];
      return trayDiscPosition(boardLayout, step.player, count);
    }
    const v = b.points[step.to - 1] ?? 0;
    const own = step.player === "white" ? Math.max(0, v) : Math.max(0, -v);
    return checkerPosition(
      boardLayout,
      step.to,
      Math.min(own, 4),
      Math.min(Math.max(own, 1), 5),
    );
  };

  const triggerFlyers = (fromBoard: BoardState, step: MoveStep) => {
    const reduced = reduceMotionRef.current;
    const duration = reduced ? 130 : 420;
    const size = boardLayout.checkerR * 2;
    const src = sourceCenter(fromBoard, step.from, step.player);
    const dst = destCenter(fromBoard, step);
    const pieces: FlyerPiece[] = [
      {
        id: ++flyerIdRef.current,
        isWhite: step.player === "white",
        x1: src.x - size / 2,
        y1: src.y - size / 2,
        x2: dst.x - size / 2,
        y2: dst.y - size / 2,
        size,
        burst: step.hit,
        duration,
      },
    ];
    if (step.hit) {
      const opp: Player = step.player === "white" ? "black" : "white";
      const barPos = barCheckerPosition(
        boardLayout,
        opp,
        fromBoard.bar[opp],
        fromBoard.bar[opp] + 1,
      );
      pieces.push({
        id: ++flyerIdRef.current,
        isWhite: opp === "white",
        x1: dst.x - size / 2,
        y1: dst.y - size / 2,
        x2: barPos.x - size / 2,
        y2: barPos.y - size / 2,
        size,
        spin: true,
        delay: reduced ? 60 : 180,
        duration: reduced ? 180 : 560,
      });
    }
    const ids = pieces.map((p) => p.id);
    setFlyers((prev) => [...prev, ...pieces]);
    const removeAfter =
      Math.max(
        ...pieces.map((p) => (p.delay ?? 0) + (p.duration ?? duration)),
      ) + 80;
    const t1 = setTimeout(() => {
      setFlyers((prev) => prev.filter((f) => !ids.includes(f.id)));
    }, removeAfter);
    timersRef.current.push(t1);
    const t2 = setTimeout(
      () => playCheckerFeedback(step.hit),
      Math.max(0, duration - 30),
    );
    timersRef.current.push(t2);
  };

  // --- Oyun akışı -------------------------------------------------------------
  /** Tamamlanan günlük görevi kısa bir rozetle duyurur. */
  const announceMissions = (result: MissionEventResult | null) => {
    if (!result || result.completed.length === 0) return;
    const titles = result.completed.map((m) => m.title).join(" · ");
    setMissionToast(`Görev tamam: ${titles} · +${result.gainedXp} XP`);
    if (missionToastTimer.current) clearTimeout(missionToastTimer.current);
    missionToastTimer.current = setTimeout(() => setMissionToast(null), 4200);
  };

  const applyOutcome = (result: GameOutcome) => {
    const winner = result.winner;
    const newScore: MatchScore =
      winner === "white"
        ? { white: score.white + result.pointsAwarded, black: score.black }
        : { white: score.white, black: score.black + result.pointsAwarded };
    setScore(newScore);
    setOutcome(result);
    setTurnCtx(null);
    setShowGhost(false);
    void AsyncStorage.removeItem(`tavla-match-${gameMode}-v1`).catch(() => {});
    setSelectedFrom(null);
    setFlyers([]);

    const recordKey = `${matchIdRef.current}:${gameNumber}`;
    if (recordedRef.current !== recordKey) {
      recordedRef.current = recordKey;
      recordResult(winner === "white");
      const scoreEvent = winner === "white" ? (["matchWin", "gameFinished"] as const) : (["gameFinished"] as const);
      for (const kind of scoreEvent) {
        void recordMissionEvent(kind).then(announceMissions);
      }
    }

    if (winner === "white") {
      hapticNotify(Haptics.NotificationFeedbackType.Success);
      playWinSound(soundOnRef.current);
    }

    const mw = getMatchWinner(newScore, config);
    if (mw) {
      setMatchWinner(mw);
      setPhase("match-over");
      setMessage(
        mw === "white" ? "Maçı kazandın!" : "Maçı bot kazandı. Bir daha dene!",
      );
    } else {
      setPhase("game-over");
      setMessage(outcomeText(result, gameMode));
    }
  };

  const finishGame = (finalBoard: BoardState): boolean => {
    const winner = getWinner(finalBoard);
    if (!winner) return false;
    applyOutcome(computeOutcome(finalBoard, winner, cube.value));
    return true;
  };

  const endGameByDecline = () => {
    applyOutcome({
      winner: "white",
      type: "single",
      cubeValue: cube.value,
      pointsAwarded: cube.value,
    });
  };

  /** Vido zarı teklifi: bot basit bir değerlendirmeyle kabul/reddeder. */
  /** Turu bitirip sırayı diğer oyuncuya/bota devreder. */
  const endTurnToNext = (
    finalBoard: BoardState,
    current: Player,
    gradePrefix = "",
  ) => {
    if (finishGame(finalBoard)) return;
    const next: Player = current === "white" ? "black" : "white";
    setActivePlayer(next);
    if (gameMode === "bot" && next === "black") {
      setPhase("bot-move");
      setMessage(`${gradePrefix}Hamlen tamam. Bot düşünüyor…`);
    } else {
      setPhase("human-roll");
      setMessage(
        `${gradePrefix}Sıra ${next === "white" ? "Beyazda" : "Siyahta"} — zar at.`,
      );
    }
  };

  const resign = () => {
    const winner: Player = activePlayer === "white" ? "black" : "white";
    applyOutcome({
      winner,
      type: "single",
      cubeValue: cube.value,
      pointsAwarded: cube.value,
    });
  };

  const offerCube = () => {
    if (phase !== "human-roll" || cubeOffered) return;
    setCubeOffered(true);
    setCubePhase("offering");
    setMessage("Zarı teklif ettin, bot düşünüyor…");
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    const timer = setTimeout(() => {
      const botEval = evaluateBoard(boardRef.current, "black");
      const doubled = cube.value * 2;
      const accept = botEval - doubled * 4 > -140;
      if (accept) {
        setCube(acceptCube(cube, "white"));
        setCubePhase("accepted");
        setMessage(`Bot zarı kabul etti! Çarpan ×${doubled}`);
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(
          () => {},
        );
      } else {
        setCubePhase("idle");
        setMessage("Bot zarı reddetti!");
        endGameByDecline();
      }
    }, reduceMotionRef.current ? 450 : 950);
    timersRef.current.push(timer);
  };

  const startGame = (
    nextGameNumber: number,
    opts?: { scoreOverride?: MatchScore },
  ) => {
    botTokenRef.current += 1;
    clearTimers();
    const initial = createInitialBoard();
    setBoard(initial);
    boardRef.current = initial;
    setOutcome(null);
    setMatchWinner(null);
    setTurnCtx(null);
    setSelectedFrom(null);
    setLastBotRoll(null);
    setGameNumber(nextGameNumber);
    setCube(
      initialCube(isCrawfordGame(opts?.scoreOverride ?? score, config)),
    );
    setCubePhase("idle");
    setCubeOffered(false);
    setGlowFor(null);
    setFlyers([]);

    // Açılış atışı: yüksek atan başlar ve iki zarını oynar.
    let humanDie = 0;
    let botDie = 0;
    do {
      const roll = secureRollDice();
      humanDie = roll[0];
      botDie = roll[1];
    } while (humanDie === botDie);

    const dice: DiceRoll = [humanDie, botDie];
    recordRoll(dice);
    if (humanDie > botDie) {
      setActivePlayer("white");
      setTurnCtx({ startBoard: initial, dice, steps: [], player: "white" });
      triggerRollAnimation(650);
      setPhase("human-move");
      setMessage(
        gameMode === "bot"
          ? `Açılışı sen yaptın (${humanDie}-${botDie}). Taş seç!`
          : `Beyaz başladı (${humanDie}-${botDie}). Taş seç!`,
      );
    } else if (gameMode === "bot") {
      pendingBotDiceRef.current = dice;
      setPhase("bot-move");
      setMessage(`Bot açılışı kazandı (${botDie}-${humanDie}) ve başlıyor.`);
    } else {
      setActivePlayer("black");
      setTurnCtx({ startBoard: initial, dice, steps: [], player: "black" });
      triggerRollAnimation(650, "bot");
      setPhase("human-move");
      setMessage(
        `Siyah başladı (${botDie}-${humanDie}). Taş seç!`,
      );
    }
  };

  const startMatch = () => {
    matchIdRef.current += 1;
    recordedRef.current = null;
    void AsyncStorage.removeItem(`tavla-match-${gameMode}-v1`).catch(() => {});
    setScore({ white: 0, black: 0 });
    startGame(1, { scoreOverride: { white: 0, black: 0 } });
  };

  // Giriş yoksa oyunu başlatmak yerine karşılama mesajı göster
  useEffect(() => {
    if (!authLoading && !user && gameMode !== "scenario") {
      setMessage("Oyuna başlamak için giriş yap ya da misafir devam et.");
    }
  }, [authLoading, user, gameMode]);

  // Seçimler ana menüde yapılır; oyun parametrelerle otomatik başlar.
  const startedRef = useRef(false);
  useEffect(() => {
    if (startedRef.current || scenario || !user) return;
    startedRef.current = true;
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(
          `tavla-match-${gameMode}-v1`,
        );
        if (raw) {
          const saved = JSON.parse(raw) as {
            board: BoardState;
            score: MatchScore;
            gameNumber: number;
            cube: CubeState;
            activePlayer?: Player;
            turnCtx: TurnContext | null;
            lastBotRoll: DiceRoll | null;
            pointsToWin: number;
            difficulty: Difficulty;
            phase: Phase;
          };
          const ctxPlayer = saved?.turnCtx?.player ?? saved?.activePlayer;
          const ctxValid =
            !saved?.turnCtx ||
            ((ctxPlayer === "white" || ctxPlayer === "black") &&
              !(gameMode === "bot" && ctxPlayer === "black") &&
              Array.isArray(saved.turnCtx.dice) &&
              Array.isArray(saved.turnCtx.steps));
          if (saved?.board && saved?.score && ctxValid) {
            if (saved.turnCtx && !saved.turnCtx.player && ctxPlayer) {
              saved.turnCtx.player = ctxPlayer;
            }
            setBoard(saved.board);
            boardRef.current = saved.board;
            setScore(saved.score);
            setGameNumber(saved.gameNumber ?? 1);
            if (saved.cube) setCube(saved.cube);
            if (saved.pointsToWin) setPointsToWin(saved.pointsToWin);
            if (saved.difficulty) setDifficulty(saved.difficulty);
            setLastBotRoll(saved.lastBotRoll ?? null);
            if (saved.turnCtx && saved.phase === "human-move") {
              setTurnCtx(saved.turnCtx);
              setActivePlayer(saved.turnCtx.player);
              setPhase("human-move");
            } else {
              setTurnCtx(null);
              setActivePlayer("white");
              setPhase("human-roll");
            }
            setMessage("Kaydedilen maçtan devam ediliyor.");
            return;
          }
        }
      } catch {
        // kayıt bozuksa yeni maç başlat
      }
      startMatch();
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, scenario]);

  // Maç kaydı (yarım kalan maç kaldığı yerden sürer)
  useEffect(() => {
    if (gameMode === "scenario") return;
    if (
      phase === "setup" ||
      phase === "game-over" ||
      phase === "match-over" ||
      phase === "scenario-done"
    ) {
      return;
    }
    const save = {
      board,
      score,
      gameNumber,
      cube,
      activePlayer,
      phase,
      turnCtx,
      lastBotRoll,
      pointsToWin,
      difficulty,
    };
    void AsyncStorage.setItem(
      `tavla-match-${gameMode}-v1`,
      JSON.stringify(save),
    ).catch(() => {});
  }, [
    board,
    score,
    gameNumber,
    cube,
    activePlayer,
    phase,
    turnCtx,
    lastBotRoll,
    pointsToWin,
    difficulty,
    gameMode,
  ]);

  const rollForHuman = () => {
    if (phase !== "human-roll" || !user) return;
    const dice = secureRollDice();
    recordRoll(dice);
    const ctx: TurnContext = {
      startBoard: boardRef.current,
      dice,
      steps: [],
      // Bot modunda atıcı her zaman beyaz (savunma: bayat activePlayer'a karşı)
      player: gameMode === "bot" ? "white" : activePlayer,
    };
    setTurnCtx(ctx);
    setSelectedFrom(null);
    setShowGhost(false);
    triggerRollAnimation(600, ctx.player === "black" ? "bot" : "human");
    setGlowForRoll(dice, ctx.player === "black" ? "bot" : "human");

    const legal = getLegalTurns(ctx.startBoard, ctx.player, dice);
    const hasMove = legal.some((t) => t.length > 0);
    if (!hasMove) {
      setMessage(
        `Zarların ${dice[0]}-${dice[1]}. Oynanacak hamle yok, sıra botta.`,
      );
      const timer = setTimeout(() => {
        setTurnCtx(null);
        endTurnToNext(boardRef.current, ctx.player);
      }, 1200);
      timersRef.current.push(timer);
      return;
    }
    setPhase("human-move");
    setMessage(`Zarların ${dice[0]}-${dice[1]}. Taş seç, hedefe dokun.`);
  };

  const applyHumanStep = (step: MoveStep) => {
    if (!turnCtx) return;
    if (step.hit && turnCtx.player === "white") {
      void recordMissionEvent("checkerHit").then(announceMissions);
    }
    const beforeBoard = applyTurn(turnCtx.startBoard, turnCtx.steps);
    triggerFlyers(beforeBoard, step);
    const newSteps = [...turnCtx.steps, step];
    const finalBoard = applyTurn(turnCtx.startBoard, newSteps);
    const maxLen = Math.max(...consistentTurns.map((t) => t.length), 0);
    setSelectedFrom(null);

    if (newSteps.length >= maxLen) {
      setBoard(finalBoard);
      boardRef.current = finalBoard;
      setTurnCtx(null);
      if (gameMode === "scenario") {
        const graded = gradeMove(beforeBoard, "white", turnCtx.dice, newSteps);
        setLastGrade(graded.grade);
        setPhase("scenario-done");
        setMessage(`${GRADE_LABELS[graded.grade]}! Senaryo tamamlandı.`);
        if (graded.grade === "perfect" || graded.grade === "good") {
          playWinSound(soundOnRef.current);
          hapticNotify(Haptics.NotificationFeedbackType.Success);
          void recordMissionEvent(
            "puzzleSolved",
            1,
            `scenario:${scenario?.id ?? "x"}`,
          ).then(announceMissions);
        } else {
          hapticNotify(Haptics.NotificationFeedbackType.Warning);
        }
        return;
      }
      const graded =
        gameMode === "bot"
          ? gradeMove(beforeBoard, turnCtx.player, turnCtx.dice, newSteps)
          : null;
      if (graded && graded.grade === "perfect" && turnCtx.player === "white") {
        void recordMissionEvent("perfectMove").then(announceMissions);
      }
      if (graded) {
        setLastGrade(graded.grade);
        endTurnToNext(
          finalBoard,
          turnCtx.player,
          `${GRADE_LABELS[graded.grade]}! `,
        );
      } else {
        endTurnToNext(finalBoard, turnCtx.player);
      }
    } else {
      setTurnCtx({ ...turnCtx, steps: newSteps });
      setMessage("Devam et: sıradaki taşı seç.");
    }
  };

  const handleTap = (target: TapTarget) => {
    if (phase !== "human-move" || !turnCtx) return;

    const active = turnCtx.player;
    const ownAt = (fromCode: number): boolean =>
      fromCode === -1
        ? displayBoard.bar[active] > 0
        : ownerAt(displayBoard, fromCode) === active;

    const tryApply = (toCode: number): boolean => {
      if (selectedFrom === null) return false;
      const matches = nextCandidates.filter(
        (m) => m.from === selectedFrom && m.to === toCode,
      );
      const move = preferredMove(matches);
      if (!move) return false;
      applyHumanStep(move);
      return true;
    };

    if (target.kind === "off") {
      const offCode = turnCtx?.player === "black" ? 25 : 0;
      if (!tryApply(offCode)) setMessage("Taşıma için önce bir taş seç.");
      return;
    }
    if (target.kind === "none") {
      setSelectedFrom(null);
      return;
    }

    const fromCode = target.kind === "bar" ? -1 : target.point;
    if (target.kind === "point" && tryApply(fromCode)) return;

    if (ownAt(fromCode)) {
      // Seçili pulu tekrar tıklayınca cebe koy (bearing-off mümkünse)
      if (selectedFrom === fromCode) {
        const offCode = active === "black" ? 25 : 0;
        if (tryApply(offCode)) return;
      }
      if (nextCandidates.some((m) => m.from === fromCode)) {
        hapticImpact(Haptics.ImpactFeedbackStyle.Light);
        setSelectedFrom(fromCode);
        if (
          nextCandidates.some(
            (m) => m.from === fromCode && (m.to === 0 || m.to === 25),
          )
        ) {
          setMessage("Cebe atmak için taşı tekrar tıklayın ya da tepsiye sürükleyin.");
        }
      } else {
        setSelectedFrom(null);
        shakeBoard();
        hapticNotify(Haptics.NotificationFeedbackType.Warning);
        setMessage("Bu taştan oynanacak hamle yok.");
      }
      return;
    }
    setSelectedFrom(null);
    if (selectedFrom !== null) {
      shakeBoard();
      hapticNotify(Haptics.NotificationFeedbackType.Warning);
      setMessage("Önce kendi taşlarından birini seç.");
    }
  };

  /** Sürükle-bırak başlangıcı: kaynak pulu seçer (hedef vurguları açılır). */
  const handleDragStart = (target: TapTarget) => {
    if (phase !== "human-move" || !turnCtx) return;
    const code =
      target.kind === "bar"
        ? -1
        : target.kind === "point"
          ? target.point
          : null;
    if (code === null) return;
    if (!nextCandidates.some((m) => m.from === code)) return;
    if (code !== selectedFrom) {
      hapticImpact(Haptics.ImpactFeedbackStyle.Light);
      setSelectedFrom(code);
    }
  };

  /** Sürükle-bırak bitişi: hedef geçerliyse tek adım uygular, değilse geri bırakır. */
  const handleDragEnd = (target: TapTarget) => {
    if (phase !== "human-move" || !turnCtx || selectedFrom === null) return;
    if (target.kind === "bar" || target.kind === "none") return;
    const dest =
      target.kind === "off"
        ? turnCtx.player === "black"
          ? 25
          : 0
        : target.point;
    if (dest === selectedFrom) return;
    const move = preferredMove(
      nextCandidates.filter((m) => m.from === selectedFrom && m.to === dest),
    );
    if (!move) return;
    applyHumanStep(move);
  };

  const undoStep = () => {
    if (!turnCtx || turnCtx.steps.length === 0) return;
    setTurnCtx({ ...turnCtx, steps: turnCtx.steps.slice(0, -1) });
    setSelectedFrom(null);
    setMessage("Son hamle geri alındı.");
  };

  // --- Bot sırası ---------------------------------------------------------------
  useEffect(() => {
    if (phase !== "bot-move" || gameMode !== "bot") return;
    let cancelled = false;
    const token = ++botTokenRef.current;

    (async () => {
      await sleep(reduceMotionRef.current ? 150 : 750);
      if (cancelled || token !== botTokenRef.current) return;

      let current = boardRef.current;
      const dice = pendingBotDiceRef.current ?? secureRollDice();
      pendingBotDiceRef.current = null;
      setLastBotRoll(dice);
      recordRoll(dice);

      // Bot zarı da dönerek gelsin
      setDiceRolling(true);
      setBotRollId((id) => id + 1);
      playDiceRollSounds(soundOnRef.current);
      setGlowForRoll(dice, "bot");
      await sleep(reduceMotionRef.current ? 200 : 600);
      if (cancelled || token !== botTokenRef.current) return;
      setDiceRolling(false);
      hapticImpact(Haptics.ImpactFeedbackStyle.Medium);

      const turn = chooseTurn(
        current,
        "black",
        dice,
        difficulty,
        createRng(Date.now()),
      );

      if (turn.length === 0) {
        setMessage(`Bot ${dice[0]}-${dice[1]} attı ama oynayamadı. Zar at!`);
        await sleep(reduceMotionRef.current ? 100 : 500);
        if (cancelled || token !== botTokenRef.current) return;
        setActivePlayer("white");
        setPhase("human-roll");
        return;
      }

      setMessage(`Bot ${dice[0]}-${dice[1]} attı ve oynuyor…`);
      for (const step of turn) {
        triggerFlyers(current, step);
        await sleep(reduceMotionRef.current ? 130 : 400);
        if (cancelled || token !== botTokenRef.current) return;
        current = applyStep(current, step);
        setBoard(current);
        boardRef.current = current;
        await sleep(reduceMotionRef.current ? 40 : 160);
        if (cancelled || token !== botTokenRef.current) return;
      }
      if (finishGame(current)) return;
      setActivePlayer("white");
      setPhase("human-roll");
      setMessage("Sıra sende — zar at.");
    })();

    return () => {
      cancelled = true;
    };
    // finishGame/difficulty o anki render'dan bilinçli olarak alınır.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  // --- Arayüz -------------------------------------------------------------------
  // (Seçim kontrolleri ana menüde; bkz. app/index.tsx)

  const resultTitle = !outcome
    ? ""
    : outcome.type === "backgammon"
      ? outcome.winner === "white"
        ? "Üçlü Mars!"
        : "Bot Üçlü Mars Yaptı"
      : outcome.type === "gammon"
        ? outcome.winner === "white"
          ? "Mars!"
          : "Bot Mars Yaptı"
        : outcome.winner === "white"
          ? gameMode === "local"
            ? "Beyaz Kazandı"
            : "Tebrikler, Kazandınız!"
          : gameMode === "local"
            ? "Siyah Kazandı"
            : "Bot Kazandı";

  return (
    <SafeAreaView
      style={styles.screen}
      edges={["left", "right", "bottom", "top"]}
    >
      <View style={[styles.container, isWideLayout && styles.containerWide]}>
        {!isWideLayout && !showSideRail ? (
          <View style={styles.topBar}>
            <Pressable accessibilityRole="button"
              onPress={() => goBackSafe()}
              hitSlop={10}
              style={styles.iconButton}
              accessibilityLabel="Geri dön"
            >
              <MaterialCommunityIcons
                name="arrow-left"
                size={24}
                color={colors.cream}
              />
            </Pressable>
            <Text style={styles.topBarTitle}>{screenTitle}</Text>
            <Pressable accessibilityRole="button"
              onPress={toggleSound}
              hitSlop={10}
              style={styles.iconButton}
              accessibilityLabel={soundOn ? "Sesi kapat" : "Sesi aç"}
            >
              <MaterialCommunityIcons
                name={soundOn ? "volume-high" : "volume-off"}
                size={24}
                color={colors.cream}
              />
            </Pressable>
            <Pressable accessibilityRole="button"
              onPress={() => {
                setBoardFlipped((v) => !v);
                setSelectedFrom(null);
              }}
              hitSlop={10}
              style={styles.iconButton}
              accessibilityLabel="Tabloyu kendi tarafına çevir"
            >
              <MaterialCommunityIcons
                name="swap-vertical"
                size={24}
                color={boardFlipped ? colors.accent : colors.cream}
              />
            </Pressable>
          </View>
        ) : null}
        <View style={[styles.sideColumn, isWideLayout && styles.sideColumnWide, isWideLayout && { width: sideColumnW }]}>
        {isWideLayout ? (
          <View style={styles.topBar}>
            <Pressable accessibilityRole="button"
              onPress={() => goBackSafe()}
              hitSlop={10}
              style={styles.iconButton}
              accessibilityLabel="Geri dön"
            >
              <MaterialCommunityIcons
                name="arrow-left"
                size={24}
                color={colors.cream}
              />
            </Pressable>
            <Text style={styles.topBarTitle}>{screenTitle}</Text>
            <Pressable accessibilityRole="button"
              onPress={toggleSound}
              hitSlop={10}
              style={styles.iconButton}
              accessibilityLabel={soundOn ? "Sesi kapat" : "Sesi aç"}
            >
              <MaterialCommunityIcons
                name={soundOn ? "volume-high" : "volume-off"}
                size={24}
                color={colors.cream}
              />
            </Pressable>
            <Pressable accessibilityRole="button"
              onPress={() => {
                setBoardFlipped((v) => !v);
                setSelectedFrom(null);
              }}
              hitSlop={10}
              style={styles.iconButton}
              accessibilityLabel="Tabloyu kendi tarafına çevir"
            >
              <MaterialCommunityIcons
                name="swap-vertical"
                size={24}
                color={boardFlipped ? colors.accent : colors.cream}
              />
            </Pressable>
          </View>
        ) : null}
        {!showSideRail ? (
        <View
          style={[styles.scoreboard, isWideLayout && styles.scoreboardWide]}
        >
          <View style={[styles.playerSide, isWideLayout && styles.playerSideWide]}>
            <PlayerAvatar
              isWhite
              active={
                activePlayer === "white" &&
                (phase === "human-roll" || phase === "human-move")
              }
            />
            <View>
              <Text style={styles.playerName}>
                {gameMode === "bot" ? "Sen" : "Beyaz"}
              </Text>
              {showPipCount ? (
                <Text style={styles.pipText}>
                  {pipCount(displayBoard, "white")} pip
                </Text>
              ) : null}
            </View>
          </View>
          <View style={styles.scoreCenter}>
            <View style={styles.scoreRow}>
              <ScoreNumber value={score.white} style={styles.scoreBig} />
              <Text style={styles.scoreDash}>—</Text>
              <ScoreNumber value={score.black} style={styles.scoreBig} />
            </View>
            <View style={styles.dotsRow}>
              {Array.from({ length: pointsToWin }, (_, i) => (
                <View
                  key={`wd-${i}`}
                  style={[
                    styles.dot,
                    i < score.white ? styles.dotFilled : styles.dotEmpty,
                  ]}
                />
              ))}
              <View style={styles.dotSep} />
              {Array.from({ length: pointsToWin }, (_, i) => (
                <View
                  key={`bd-${i}`}
                  style={[
                    styles.dot,
                    i < score.black ? styles.dotFilled : styles.dotEmpty,
                  ]}
                />
              ))}
            </View>
            <Text style={styles.matchSub}>{pointsToWin} puanlık maç</Text>
            {cube.value > 1 ? (
              <View style={styles.cubeChip}>
                <Text style={styles.cubeChipText}>Zar ×{cube.value}</Text>
              </View>
            ) : null}
          </View>
          <View
            style={[
              styles.playerSide,
              styles.scoreSide,
              isWideLayout && styles.playerSideWide,
            ]}
          >
            <View style={styles.playerSideText}>
              <Text style={styles.playerName}>
                {gameMode === "bot" ? "Bot" : "Siyah"}
              </Text>
              {showPipCount ? (
                <Text style={styles.pipText}>
                  {pipCount(displayBoard, "black")} pip
                </Text>
              ) : null}
            </View>
            <PlayerAvatar
              isWhite={false}
              bot={gameMode === "bot"}
              active={
                gameMode === "bot"
                  ? phase === "bot-move"
                  : activePlayer === "black" &&
                    (phase === "human-roll" || phase === "human-move")
              }
            />
          </View>
        </View>
        ) : null}
        </View>

        <View style={styles.boardArea}>
        <Animated.View
          style={[
            { width: boardWidth, height: boardHeight, opacity: user ? 1 : 0.55 },
            boardCamStyle,
          ]}
        >
          <TavlaBoard
            board={displayBoard}
            width={boardWidth}
            height={boardHeight}
            selectedFrom={selectedFrom}
            destinations={showValidMoves ? destinations : []}
            flipped={boardFlipped}
            draggableSources={draggableSources}
            onTap={handleTap}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
          />
          {/* Zarlar tahta üzerinde yuvarlanarak atılır */}
          {turnCtx ? (
            <BoardDice
              items={humanDiceItems}
              rolling={diceRolling}
              rollId={humanRollId}
              origin="bottom"
              glow={glowFor === "human"}
              width={boardWidth}
              height={boardHeight}
            />
          ) : null}
          {lastBotRoll ? (
            <BoardDice
              items={botDiceItems}
              rolling={diceRolling && phase === "bot-move"}
              rollId={botRollId}
              origin="top"
              dim={phase !== "bot-move"}
              glow={glowFor === "bot"}
              width={boardWidth}
              height={boardHeight}
            />
          ) : null}
          <CubeMarker
            value={cube.value}
            phase={cubePhase}
            x={barX(boardLayout) + boardLayout.barWidth / 2 - 19}
            y={boardLayout.midY + boardLayout.midH / 2 - 19}
            cx={boardWidth / 2 - 19}
            cy={boardHeight / 2 - 19}
            acceptX={barX(boardLayout) + boardLayout.barWidth / 2 - 19}
            acceptY={boardLayout.bottomRowY + boardLayout.bottomRowH - 48}
          />
          {showGhost && turnCtx ? (
            <GhostMove
              beforeBoard={turnCtx.startBoard}
              turn={
                getBestMoveSequence(
                  turnCtx.startBoard,
                  turnCtx.player,
                  turnCtx.dice,
                ).turn
              }
              width={boardWidth}
              height={boardHeight}
              flipped={boardFlipped}
            />
          ) : null}
          {showValidMoves && turnCtx && selectedFrom !== null
            ? destinations
                .filter((to) => to >= 1 && to <= 24)
                .map((to) => {
                  const v = displayBoard.points[to - 1] ?? 0;
                  const own =
                    turnCtx.player === "white" ? Math.max(0, v) : Math.max(0, -v);
                  const c = checkerPosition(
                    boardLayout,
                    to,
                    Math.min(own, 4),
                    Math.min(Math.max(own, 1), 5),
                  );
                  const sz = boardLayout.checkerR * 2 + 12;
                  return (
                    <ValidMarker
                      key={`vm-${to}`}
                      x={c.x}
                      y={c.y}
                      size={sz}
                      progress={pulse}
                    />
                  );
                })
            : null}
          <FlyingCheckers
            pieces={flyers}
            duration={reduceMotionRef.current ? 130 : 420}
          />
          <Confetti
            active={phase === "game-over" || phase === "match-over"}
            burstKey={gameNumber}
            width={boardWidth}
            height={boardHeight}
            side={outcome?.winner === "white" ? "bottom" : "top"}
          />
          {(phase === "game-over" || phase === "match-over") && outcome ? (
            <View style={styles.resultCard}>
              <Text style={styles.resultTitle}>{resultTitle}</Text>
              <Text style={styles.resultSub}>{outcomeText(outcome, gameMode)}</Text>
              <Text style={styles.resultScore}>
                {gameMode === "local"
                  ? `Beyaz ${score.white} — ${score.black} Siyah`
                  : `Sen ${score.white} — ${score.black} Bot`}
              </Text>
              {phase === "game-over" ? (
                <Pressable accessibilityRole="button"
                  style={styles.resultPrimary}
                  onPress={() => startGame(gameNumber + 1)}
                >
                  <Text style={styles.resultPrimaryText}>Sonraki Oyun</Text>
                </Pressable>
              ) : (
                <>
                  <Pressable accessibilityRole="button" style={styles.resultPrimary} onPress={startMatch}>
                    <Text style={styles.resultPrimaryText}>Yeni Maç</Text>
                  </Pressable>
                  <Pressable accessibilityRole="button"
                    style={styles.resultSecondary}
                    onPress={() => goBackSafe()}
                  >
                    <Text style={styles.resultSecondaryText}>Ana Ekrana Dön</Text>
                  </Pressable>
                </>
              )}
            </View>
          ) : null}
        </Animated.View>
        </View>

        {showSideRail ? (
          <View
            pointerEvents="box-none"
            style={[
              styles.sideRail,
              styles.sideRailLeft,
              { width: Math.min(156, (windowWidth - boardWidth) / 2 - 24) },
            ]}
          >
            <View style={styles.railTopRow}>
              <Pressable accessibilityRole="button"
                onPress={() => goBackSafe()}
                hitSlop={10}
                style={styles.iconButton}
                accessibilityLabel="Geri dön"
              >
                <MaterialCommunityIcons
                  name="arrow-left"
                  size={24}
                  color={colors.cream}
                />
              </Pressable>
              <Pressable accessibilityRole="button"
                onPress={toggleSound}
                hitSlop={10}
                style={styles.iconButton}
                accessibilityLabel={soundOn ? "Sesi kapat" : "Sesi aç"}
              >
                <MaterialCommunityIcons
                  name={soundOn ? "volume-high" : "volume-off"}
                  size={24}
                  color={colors.cream}
                />
              </Pressable>
              <Pressable accessibilityRole="button"
                onPress={() => {
                  setBoardFlipped((v) => !v);
                  setSelectedFrom(null);
                }}
                hitSlop={10}
                style={styles.iconButton}
                accessibilityLabel="Tabloyu kendi tarafına çevir"
              >
                <MaterialCommunityIcons
                  name="swap-vertical"
                  size={24}
                  color={boardFlipped ? colors.accent : colors.cream}
                />
              </Pressable>
            </View>
            <Text style={styles.railTitle}>{screenTitle}</Text>
            <View style={styles.sideCard}>
              <PlayerAvatar
                isWhite
                active={
                  activePlayer === "white" &&
                  (phase === "human-roll" || phase === "human-move")
                }
              />
              <Text style={styles.playerName}>
                {gameMode === "bot" ? "Sen" : "Beyaz"}
              </Text>
              {showPipCount ? (
                <Text style={styles.pipText}>
                  {pipCount(displayBoard, "white")} pip
                </Text>
              ) : null}
              <ScoreNumber value={score.white} style={styles.scoreBig} />
            </View>
          </View>
        ) : null}
        {showSideRail ? (
          <View
            pointerEvents="box-none"
            style={[
              styles.sideRail,
              styles.sideRailRight,
              { width: Math.min(156, (windowWidth - boardWidth) / 2 - 24) },
            ]}
          >
            <View style={styles.sideCard}>
              <PlayerAvatar
                isWhite={false}
                bot={gameMode === "bot"}
                active={
                  gameMode === "bot"
                    ? phase === "bot-move"
                    : activePlayer === "black" &&
                      (phase === "human-roll" || phase === "human-move")
                }
              />
              <Text style={styles.playerName}>
                {gameMode === "bot" ? "Bot" : "Siyah"}
              </Text>
              {showPipCount ? (
                <Text style={styles.pipText}>
                  {pipCount(displayBoard, "black")} pip
                </Text>
              ) : null}
              <ScoreNumber value={score.black} style={styles.scoreBig} />
            </View>
            {phase === "bot-move" ? (
              <Text style={styles.waiting}>Bot oynuyor…</Text>
            ) : null}
            {phase === "human-roll" ? (
              <>
                {gameMode === "bot" &&
                config.cubeEnabled &&
                !cubeOffered &&
                canDouble(cube, "white") ? (
                  <Pressable accessibilityRole="button"
                    onPress={offerCube}
                    accessibilityLabel="Zarı katla"
                    style={({ pressed }) => [
                      styles.secondaryButton,
                      pressed && styles.pressed,
                    ]}
                  >
                    <MaterialCommunityIcons
                      name="cube-outline"
                      size={iconSize.md}
                      color={colors.cream}
                      accessible={false}
                    />
                    <Text style={styles.secondaryButtonText}>
                      Zar ×{cube.value * 2}
                    </Text>
                  </Pressable>
                ) : null}
                <Pressable accessibilityRole="button"
                  disabled={!!turnCtx}
                  style={({ pressed }) => [
                    styles.primaryButton,
                    !!turnCtx && styles.buttonDisabled,
                    pressed && styles.pressed,
                  ]}
                  onPress={rollForHuman}
                >
                  <MaterialCommunityIcons
                    name="dice-multiple"
                    size={iconSize.md}
                    color={colors.onPrimary}
                    accessible={false}
                  />
                  <Text style={styles.primaryButtonText}>Zar At</Text>
                </Pressable>
              </>
            ) : null}
            {phase === "human-move" ? (
              <>
                <Pressable accessibilityRole="button"
                  disabled={!turnCtx || turnCtx.steps.length === 0}
                  style={({ pressed }) => [
                    styles.secondaryButton,
                    (!turnCtx || turnCtx.steps.length === 0) &&
                      styles.buttonDisabled,
                    pressed && styles.pressed,
                  ]}
                  onPress={undoStep}
                >
                  <MaterialCommunityIcons
                    name="undo"
                    size={iconSize.md}
                    color={colors.cream}
                    accessible={false}
                  />
                  <Text style={styles.secondaryButtonText}>Geri Al</Text>
                </Pressable>
                <Pressable accessibilityRole="button"
                  onPress={() => setShowGhost((v) => !v)}
                  accessibilityState={{ selected: showGhost }}
                  style={({ pressed }) => [
                    styles.secondaryButton,
                    showGhost && styles.ghostActive,
                    pressed && styles.pressed,
                  ]}
                >
                  <MaterialCommunityIcons
                    name="lightbulb-outline"
                    size={iconSize.md}
                    color={colors.cream}
                    accessible={false}
                  />
                  <Text style={styles.secondaryButtonText}>
                    {showGhost ? "Gizle" : "En İyi Hamle"}
                  </Text>
                </Pressable>
              </>
            ) : null}
            {(phase === "human-roll" || phase === "human-move") &&
            gameMode !== "scenario" ? (
              <>
                <Pressable accessibilityRole="button"
                  onPress={resign}
                  style={({ pressed }) => [
                    styles.secondaryButton,
                    pressed && styles.pressed,
                  ]}
                >
                  <MaterialCommunityIcons
                    name="flag-outline"
                    size={iconSize.md}
                    color={colors.danger}
                    accessible={false}
                  />
                  <Text style={[styles.secondaryButtonText, styles.resignText]}>
                    Teslim Ol
                  </Text>
                </Pressable>
                <Pressable accessibilityRole="button"
                  onPress={startMatch}
                  accessibilityLabel="Yeni maç başlat"
                  style={({ pressed }) => [
                    styles.secondaryButton,
                    pressed && styles.pressed,
                  ]}
                >
                  <MaterialCommunityIcons
                    name="refresh"
                    size={iconSize.md}
                    color={colors.cream}
                    accessible={false}
                  />
                  <Text style={styles.secondaryButtonText}>Yeni Maç</Text>
                </Pressable>
              </>
            ) : null}
          </View>
        ) : null}
        <View style={[styles.sideColumn, isWideLayout && styles.sideColumnWide, isWideLayout && { width: sideColumnW }]}>
        {missionToast ? (
          <Text style={styles.missionToast} accessibilityLiveRegion="polite">
            {missionToast}
          </Text>
        ) : null}
        <Text style={styles.message}>{message}</Text>

        {/* Zarlar artık tahta üzerinde gösteriliyor (BoardDice) */}

        {!user ? (
          <View style={styles.panel}>
            <Text style={styles.panelText}>
              Oyuna başlamak için giriş yap ya da misafir devam et.
            </Text>
            <Pressable accessibilityRole="button"
              style={({ pressed }) => [
                styles.primaryButton,
                pressed && styles.pressed,
              ]}
              onPress={() => void continueAsGuest()}
            >
              <Text style={styles.primaryButtonText}>Misafir Devam Et</Text>
            </Pressable>
            <Pressable accessibilityRole="button"
              style={({ pressed }) => [
                styles.secondaryButton,
                pressed && styles.pressed,
              ]}
              onPress={() => router.push("/auth" as Href)}
            >
              <Text style={styles.secondaryButtonText}>Hesap Ekranı</Text>
            </Pressable>
          </View>
        ) : null}

        {/* Kurulum seçimleri ana menüde; oyun parametreyle başlar */}

        <View style={[styles.phaseSlot, showSideRail && styles.phaseSlotOff]}>
        {phase === "human-roll" && !showSideRail ? (
          <View style={[styles.actionBar, isWideLayout && styles.actionBarWide]}>
            {gameMode === "bot" && config.cubeEnabled && !cubeOffered && canDouble(cube, "white") ? (
              <Pressable accessibilityRole="button"
                onPress={offerCube}
                accessibilityLabel="Zarı katla"
                style={({ pressed }) => [
                  styles.secondaryButton,
                  !isWideLayout && styles.rowFlex,
                  pressed && styles.pressed,
                ]}
              >
                <MaterialCommunityIcons
                  name="cube-outline"
                  size={iconSize.md}
                  color={colors.cream}
                  accessible={false}
                />
                <Text style={styles.secondaryButtonText}>
                  Zar ×{cube.value * 2}
                </Text>
              </Pressable>
            ) : null}
            <Pressable accessibilityRole="button"
              disabled={!!turnCtx}
              style={({ pressed }) => [
                styles.primaryButton,
                !isWideLayout ? styles.actionPrimary : styles.rowFlex,
                turnCtx && styles.buttonDisabled,
                pressed && styles.pressed,
              ]}
              onPress={rollForHuman}
            >
              <MaterialCommunityIcons
                name="dice-multiple"
                size={iconSize.md}
                color={colors.onPrimary}
                accessible={false}
              />
              <Text style={styles.primaryButtonText}>Zar At</Text>
            </Pressable>
            {gameMode !== "scenario" ? (
              <>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Teslim Ol"
                  onPress={resign}
                  style={({ pressed }) => [
                    styles.secondaryButton,
                    !isWideLayout && styles.iconActionBtn,
                    pressed && styles.pressed,
                  ]}
                >
                  <MaterialCommunityIcons
                    name="flag-outline"
                    size={iconSize.md}
                    color={colors.danger}
                    accessible={false}
                  />
                  {isWideLayout ? (
                    <Text style={[styles.secondaryButtonText, styles.resignText]}>
                      Teslim Ol
                    </Text>
                  ) : null}
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Yeni maç başlat"
                  onPress={startMatch}
                  style={({ pressed }) => [
                    styles.secondaryButton,
                    !isWideLayout && styles.iconActionBtn,
                    pressed && styles.pressed,
                  ]}
                >
                  <MaterialCommunityIcons
                    name="refresh"
                    size={iconSize.md}
                    color={colors.cream}
                    accessible={false}
                  />
                  {isWideLayout ? (
                    <Text style={styles.secondaryButtonText}>Yeni Maç</Text>
                  ) : null}
                </Pressable>
              </>
            ) : null}
          </View>
        ) : null}

        {phase === "human-move" &&
        gameMode !== "scenario" &&
        !showSideRail ? (
          <View style={[styles.actionBar, isWideLayout && styles.actionBarWide]}>
            {phase === "human-move" ? (
              <>
                <Pressable accessibilityRole="button"
                  disabled={!turnCtx || turnCtx.steps.length === 0}
                  style={({ pressed }) => [
                    styles.secondaryButton,
                    styles.rowFlex,
                    (!turnCtx || turnCtx.steps.length === 0) &&
                      styles.buttonDisabled,
                    pressed && styles.pressed,
                  ]}
                  onPress={undoStep}
                >
                  <MaterialCommunityIcons
                    name="undo"
                    size={iconSize.md}
                    color={colors.cream}
                    accessible={false}
                  />
                  <Text style={styles.secondaryButtonText}>Geri Al</Text>
                </Pressable>
                <Pressable accessibilityRole="button"
                  onPress={() => setShowGhost((v) => !v)}
                  accessibilityState={{ selected: showGhost }}
                  style={({ pressed }) => [
                    styles.secondaryButton,
                    styles.rowFlex,
                    showGhost && styles.ghostActive,
                    pressed && styles.pressed,
                  ]}
                >
                  <MaterialCommunityIcons
                    name="lightbulb-outline"
                    size={iconSize.md}
                    color={colors.cream}
                    accessible={false}
                  />
                  <Text style={styles.secondaryButtonText}>
                    {showGhost ? "Gizle" : "En İyi Hamle"}
                  </Text>
                </Pressable>
              </>
            ) : null}
            <Pressable accessibilityRole="button"
              onPress={resign}
              accessibilityLabel="Teslim Ol"
              style={({ pressed }) => [
                styles.secondaryButton,
                !isWideLayout && styles.iconActionBtn,
                pressed && styles.pressed,
              ]}
            >
              <MaterialCommunityIcons
                name="flag-outline"
                size={iconSize.md}
                color={colors.danger}
                accessible={false}
              />
              {isWideLayout ? (
                <Text style={[styles.secondaryButtonText, styles.resignText]}>
                  Teslim Ol
                </Text>
              ) : null}
            </Pressable>
            <Pressable accessibilityRole="button"
              onPress={startMatch}
              accessibilityLabel="Yeni maç başlat"
              style={({ pressed }) => [
                styles.secondaryButton,
                !isWideLayout && styles.iconActionBtn,
                pressed && styles.pressed,
              ]}
            >
              <MaterialCommunityIcons
                name="refresh"
                size={iconSize.md}
                color={colors.cream}
                accessible={false}
              />
              {isWideLayout ? (
                <Text style={styles.secondaryButtonText}>Yeni Maç</Text>
              ) : null}
            </Pressable>
          </View>
        ) : null}

        {phase === "scenario-done" && scenario ? (
          <View style={styles.panel}>
            <Text style={styles.outcomeText}>
              {lastGrade ? GRADE_LABELS[lastGrade] : "Tamamlandı"}
            </Text>
            <Text style={styles.panelText}>{scenario.objective}</Text>
            <Pressable accessibilityRole="button"
              style={styles.primaryButton}
              onPress={() => loadScenario(scenario)}
            >
              <Text style={styles.primaryButtonText}>Tekrar Dene</Text>
            </Pressable>
            <Pressable accessibilityRole="button"
              style={styles.secondaryButton}
              onPress={() => goBackSafe()}
            >
              <Text style={styles.secondaryButtonText}>Bulmacalara Dön</Text>
            </Pressable>
          </View>
        ) : null}

        {phase === "bot-move" && !showSideRail ? (
          <Text style={styles.waiting}>Bot oynuyor…</Text>
        ) : null}
        </View>

        {/* Sonuç kartı tahta üzerinde gösteriliyor */}

        {/* Maç sonu kartı da tahta üzerinde */}
        </View>
      </View>
    </SafeAreaView>
  );
}

const gameStyles = (colors: Palette) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.bg },
    container: {
      flex: 1,
      paddingHorizontal: spacing.sm,
      paddingVertical: spacing.xs,
      gap: spacing.xs,
      alignItems: "center",
    },
    containerWide: {
      flexDirection: "row",
      alignItems: "stretch",
    },
    sideColumn: {
      width: "100%",
      gap: 6,
    },
    sideColumnWide: {
      width: 240,
      flexShrink: 0,
    },
    boardArea: {
      flex: 1,
      width: "100%",
      alignItems: "center",
      justifyContent: "center",
    },
    sideRail: {
      position: "absolute",
      top: 0,
      bottom: 0,
      justifyContent: "center",
      gap: 6,
    },
    sideRailRight: {
      right: spacing.md,
      justifyContent: "flex-start",
      // Sol raydaki geri/ses satırı + başlık yüksekliği: kartlar aynı hizada
      paddingTop: 60,
    },
    sideRailLeft: {
      left: spacing.md,
      justifyContent: "flex-start",
      paddingTop: spacing.sm,
    },
    railTopRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      width: "100%",
    },
    railTitle: {
      color: colors.creamDim,
      fontSize: 10,
      fontFamily: fonts.bodyBold,
      letterSpacing: 2,
      textTransform: "uppercase",
      textAlign: "center",
    },
    sideCard: {
      paddingVertical: 2,
      paddingHorizontal: 0,
      alignItems: "center",
      gap: 2,
      width: "100%",
    },
    topBar: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      width: "100%",
    },
    topBarTitle: {
      color: colors.cream,
      fontSize: 15,
      fontFamily: fonts.heading,
      letterSpacing: 1.2,
    },
    iconButton: {
      width: 36,
      height: 36,
      borderRadius: radius.sm,
      alignItems: "center",
      justifyContent: "center",
    },
    scoreboard: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      width: "100%",
      borderBottomWidth: 1,
      borderBottomColor: colors.hairline,
      paddingHorizontal: 2,
      paddingVertical: 3,
    },
    message: {
      color: colors.cream,
      fontSize: 13,
      lineHeight: 17,
      fontFamily: fonts.bodyMedium,
      textAlign: "center",
      minHeight: 20,
    },
    missionToast: {
      alignSelf: "center",
      backgroundColor: colors.gold,
      color: colors.onPrimary,
      fontSize: 11,
      fontFamily: fonts.bodyBold,
      borderRadius: radius.sm,
      paddingHorizontal: 10,
      paddingVertical: 4,
      overflow: "hidden",
      textAlign: "center",
      marginBottom: 4,
    },
    /* Zar stilleri components/Dice.tsx içinde */
    panel: {
      width: "100%",
      borderTopWidth: 1,
      borderTopColor: colors.hairline,
      paddingVertical: 8,
      gap: 8,
    },
    panelLabel: {
      color: colors.creamDim,
      fontFamily: fonts.bodyBold,
      fontSize: 12,
    },
    panelText: { color: colors.cream, fontSize: 13, fontFamily: fonts.body },
    outcomeText: {
      color: colors.goldBright,
      fontSize: 22,
      fontFamily: fonts.heading,
      textAlign: "center",
    },
    primaryButton: {
      backgroundColor: colors.primary,
      borderRadius: radius.md,
      paddingVertical: 10,
      minHeight: 42,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      width: "100%",
    },
    primaryButtonText: {
      color: colors.onPrimarySolid,
      fontFamily: fonts.heading,
      fontSize: 15,
      letterSpacing: 0.4,
    },
    secondaryButton: {
      borderRadius: radius.md,
      paddingVertical: 8,
      minHeight: 40,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      width: "100%",
      borderWidth: 1,
      borderColor: colors.hairline,
    },
    secondaryButtonText: {
      color: colors.cream,
      fontSize: 12,
      fontFamily: fonts.bodySemi,
    },
    buttonDisabled: { opacity: 0.45 },
    pressed: { opacity: 0.85, transform: [{ scale: 0.97 }] },
    headerSoundButton: { marginRight: 4, padding: 6 },
    scoreboardWide: {
      flexDirection: "column",
      alignItems: "center",
      gap: 6,
      paddingVertical: 10,
    },
    playerSide: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.sm,
    },
    playerSideWide: {
      width: "100%",
      justifyContent: "space-between",
    },
    playerSideText: { alignItems: "flex-end" },
    playerName: {
      color: colors.cream,
      fontSize: 14,
      fontFamily: fonts.heading,
      letterSpacing: 0.6,
    },
    avatar: {
      width: 26,
      height: 26,
      borderRadius: 13,
      borderWidth: 2,
      borderColor: "#141414",
      alignItems: "center",
      justifyContent: "center",
    },
    avatarWhite: { backgroundColor: "#FFFDF5" },
    avatarBlack: { backgroundColor: "#17100B" },
    avatarActive: {
      borderColor: "#E3B341",
      borderWidth: 3,
      shadowColor: "#E3B341",
      shadowOpacity: 0.55,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 3 },
      elevation: 6,
    },
    scoreCenter: { alignItems: "center", gap: 3 },
    scoreRow: { flexDirection: "row", alignItems: "center", gap: spacing.xs },
    scoreBig: {
      color: colors.cream,
      fontSize: 17,
      fontFamily: fonts.heading,
      fontVariant: ["tabular-nums"],
    },
    scoreDash: {
      color: colors.creamDim,
      fontSize: 14,
      fontFamily: fonts.heading,
    },
    dotsRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 3,
    },
    dot: {
      width: 7,
      height: 7,
      borderRadius: 4,
      borderWidth: 1,
      borderColor: colors.hairline,
    },
    dotFilled: { backgroundColor: colors.gold },
    dotEmpty: { backgroundColor: "transparent" },
    dotSep: { width: 8, height: 1 },
    matchSub: {
      color: colors.creamDim,
      fontSize: 9,
      fontFamily: fonts.bodySemi,
      letterSpacing: 1,
      textTransform: "uppercase",
    },
    chipSlot: {
      minHeight: 0,
      justifyContent: "center",
      alignItems: "center",
    },
    cubeChip: {
      backgroundColor: colors.gold,
      borderWidth: 1,
      borderColor: colors.hairline,
      borderRadius: 999,
      paddingHorizontal: spacing.sm,
      paddingVertical: 2,
      marginTop: 2,
    },
    cubeChipText: {
      color: colors.onPrimary,
      fontSize: 11,
      fontFamily: fonts.heading,
    },
    pipText: {
      color: colors.creamDim,
      fontSize: 10,
      fontFamily: fonts.bodySemi,
      fontVariant: ["tabular-nums"],
    },
    scoreSide: { alignItems: "flex-end" },
    controlsRow: { flexDirection: "row", gap: spacing.sm, width: "100%" },
    actionBar: { flexDirection: "row", gap: 6, width: "100%", alignItems: "stretch" },
    actionBarWide: { flexDirection: "column" },
    actionPrimary: { flex: 1.6 },
    iconActionBtn: { width: 44, flexGrow: 0, flexShrink: 0, paddingHorizontal: 0 },
    phaseSlot: { minHeight: 46 },
    phaseSlotOff: { minHeight: 0 },
    resignText: { color: colors.danger },
    ghostActive: { borderColor: colors.gold, borderWidth: 1.5 },
    validMarker: {
      position: "absolute",
      borderWidth: 2.5,
      borderColor: "#E3B341",
    },
    resultCard: {
      position: "absolute",
      left: "12%",
      right: "12%",
      top: "32%",
      backgroundColor: "rgba(20,16,12,0.95)",
      borderWidth: 2,
      borderColor: "#E3B341",
      borderRadius: 18,
      padding: spacing.lg,
      alignItems: "center",
      gap: spacing.sm,
      shadowColor: "#000000",
      shadowOpacity: 0.5,
      shadowRadius: 18,
      shadowOffset: { width: 0, height: 8 },
      elevation: 12,
    },
    resultTitle: {
      color: "#E3B341",
      fontSize: 24,
      fontFamily: fonts.heading,
      textAlign: "center",
    },
    resultSub: {
      color: "#F5EFE2",
      fontSize: 15,
      fontFamily: fonts.body,
      textAlign: "center",
    },
    resultScore: {
      color: "#C9A227",
      fontSize: 14,
      fontFamily: fonts.bodyBold,
      textAlign: "center",
    },
    buttonRow: { flexDirection: "row", gap: spacing.sm, width: "100%" },
    resultPrimary: {
      backgroundColor: colors.gold,
      borderRadius: radius.sm,
      paddingVertical: 10,
      minHeight: 42,
      alignItems: "center",
      justifyContent: "center",
      width: "100%",
    },
    resultPrimaryText: {
      color: colors.onPrimary,
      fontFamily: fonts.heading,
      fontSize: 15,
      letterSpacing: 0.4,
    },
    resultSecondary: {
      borderRadius: radius.sm,
      borderWidth: 1,
      borderColor: "rgba(245,239,226,0.35)",
      paddingVertical: 9,
      minHeight: 40,
      alignItems: "center",
      justifyContent: "center",
      width: "100%",
    },
    resultSecondaryText: {
      color: "#F5EFE2",
      fontSize: 12,
      fontFamily: fonts.bodySemi,
    },
    rowFlex: { flex: 1 },
    banner: {
      alignSelf: "center",
      backgroundColor: "#141414",
      color: "#E3B341",
      fontFamily: fonts.heading,
      fontSize: 15,
      letterSpacing: 2,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.xs,
      borderRadius: 8,
      overflow: "hidden",
    },
    cubeFace: {
      width: 38,
      height: 38,
      borderRadius: 9,
      backgroundColor: "#FFFEF9",
      borderWidth: 1.5,
      borderColor: "#141414",
      alignItems: "center",
      justifyContent: "center",
      shadowColor: "#000000",
      shadowOpacity: 0.35,
      shadowRadius: 5,
      shadowOffset: { width: 0, height: 2 },
      elevation: 5,
    },
    cubeText: {
      color: "#141414",
      fontFamily: fonts.heading,
      fontSize: 16,
    },
    waiting: {
      color: colors.creamDim,
      fontFamily: fonts.bodySemi,
      fontSize: 12,
      letterSpacing: 0.6,
      minHeight: 20,
      textAlign: "center",
    },
});
