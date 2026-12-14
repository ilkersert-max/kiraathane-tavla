import { MaterialCommunityIcons } from "@expo/vector-icons";
import Animated, { FadeIn } from "react-native-reanimated";
import { router, type Href } from "expo-router";
import { useEffect, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { createInitialBoard, levelInfo, type Difficulty } from "@tavla/engine";
import { MenuStage } from "../components/MenuStage";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "../src/AuthContext";
import { useMissions } from "../src/missions";
import { playDiceRollSounds, primeAudio } from "../src/diceSounds";
import { loadSettings } from "../src/settings";
import { useTheme, useThemedStyles } from "../src/ThemeContext";
import { Backdrop } from "../src/Backdrop";
import { fonts, type Palette } from "../src/theme";

/** A-gece (Kulüp) ana menü: tahta sahne + alt kontrol paneli. */
function Choice({
  label,
  options,
  value,
  onPick,
  compact,
}: {
  label: string;
  options: { value: string; label: string }[];
  value: string;
  onPick: (value: string) => void;
  compact?: boolean;
}) {
  const styles = useThemedStyles(homeStyles);
  return (
    <View style={[styles.choiceRow, compact && styles.choiceRowCompact]}>
      <Text style={styles.choiceLabel}>{label}</Text>
      <View style={styles.seg}>
        {options.map((option) => {
          const active = option.value === value;
          return (
            <Pressable
              key={option.value}
              onPress={() => onPick(option.value)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={({ pressed }) => [
                styles.segBtn,
                active && styles.segBtnActive,
                pressed && styles.pressed,
              ]}
            >
              <Text style={[styles.segText, active && styles.segTextActive]}>
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function formatXp(value: number): string {
  return value.toLocaleString("tr-TR");
}

function ModeButton({
  icon,
  label,
  badge,
  onPress,
}: {
  icon: React.ComponentProps<typeof MaterialCommunityIcons>["name"];
  label: string;
  badge?: string;
  onPress: () => void;
}) {
  const styles = useThemedStyles(homeStyles);
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.mode, pressed && styles.pressed]}
    >
      <View style={styles.modeIconWrap}>
        <MaterialCommunityIcons name={icon} size={20} color={colors.goldBright} accessible={false} />
        {badge ? (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{badge}</Text>
          </View>
        ) : null}
      </View>
      <Text style={styles.modeLabel} numberOfLines={1}>{label}</Text>
    </Pressable>
  );
}

export default function HomeScreen() {
  const { user, stats, continueAsGuest, logout, loading } = useAuth();
  const missions = useMissions();
  const { colors, mode, toggleMode } = useTheme();
  const styles = useThemedStyles(homeStyles);
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const compact = windowHeight < 800;
  const initialBoard = createInitialBoard();
  const level = missions?.level ?? levelInfo(0);
  const [difficulty, setDifficulty] = useState<Difficulty>("medium");
  const [points, setPoints] = useState(3);
  const difficultyLabel =
    difficulty === "easy" ? "Kolay" : difficulty === "hard" ? "Zor" : "Orta";
  const played = stats.played;
  const winRate = played > 0 ? Math.round((stats.won / played) * 100) : 0;
  const boardW = Math.min(windowWidth * 0.96, 520);
  const boardH = boardW * 0.72;
  const heroH = compact ? Math.max(150, windowHeight * 0.24) : Math.max(210, windowHeight * 0.31);
  const [soundOn, setSoundOn] = useState(true);

  useEffect(() => {
    let alive = true;
    void loadSettings()
      .then((s) => {
        if (alive) setSoundOn(s.soundEnabled);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const playBot = () => {
    void primeAudio();
    router.push(`/game?difficulty=${difficulty}&points=${points}` as Href);
  };

  return (
    <SafeAreaView style={styles.screen} edges={["left", "right", "bottom"]}>
      <Backdrop />
      <Animated.View entering={FadeIn.duration(420)} style={styles.flex}>
        <ScrollView
          contentContainerStyle={[styles.container, compact && styles.containerCompact]}
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          <View style={styles.top}>
            <View>
              <Text style={[styles.logo, compact && styles.logoCompact]}>TAVLA</Text>
            </View>
            <View style={styles.topActions}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={mode === "day" ? "Gece temasına geç" : "Gündüz temasına geç"}
                hitSlop={10}
                onPress={toggleMode}
                style={({ pressed }) => [styles.ic, pressed && styles.pressed]}
              >
                <MaterialCommunityIcons
                  name={mode === "day" ? "weather-night" : "weather-sunny"}
                  size={18}
                  color={colors.creamDim}
                  accessible={false}
                />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Çıkış yap"
                hitSlop={10}
                onPress={() => void logout()}
                style={({ pressed }) => [styles.ic, pressed && styles.pressed]}
              >
                <MaterialCommunityIcons name="logout" size={18} color={colors.creamDim} accessible={false} />
              </Pressable>
            </View>
          </View>

          <Pressable
            accessibilityRole="button"
            onPress={() => router.push("/missions" as Href)}
            style={({ pressed }) => [styles.xpRow, pressed && styles.pressed]}
          >
            <Text style={styles.xpLevel}>Sv {level.level}</Text>
            <Text style={styles.xpRank}>{level.rank}</Text>
            <View style={styles.xpBar}>
              <View style={[styles.xpFill, { width: `${Math.max(3, level.percent)}%` }]} />
            </View>
            <Text style={styles.xpRemain}>{formatXp(level.toNext)} XP kaldı</Text>
          </Pressable>

          <View style={[styles.stage, { height: heroH }]}>
            <View pointerEvents="none" style={styles.stageGlow} />
            <MenuStage
              board={initialBoard}
              width={boardW}
              height={boardH}
              compact={compact}
              soundOn={soundOn}
            />
          </View>

          <View style={[styles.sheet, compact && styles.sheetCompact]}>
            <View style={styles.sheetHead}>
              <Text style={[styles.sheetTitle, compact && styles.sheetTitleCompact]}>Hızlı oyun</Text>
              <Text style={styles.sheetSub}>{difficultyLabel} bot, {points} puanlık maç</Text>
            </View>

            <Choice
              label="Bot"
              compact={compact}
              options={[
                { value: "easy", label: "Kolay" },
                { value: "medium", label: "Orta" },
                { value: "hard", label: "Zor" },
              ]}
              value={difficulty}
              onPick={(v) => setDifficulty(v as Difficulty)}
            />
            <Choice
              label="Puan"
              compact={compact}
              options={[1, 3, 5, 7].map((p) => ({ value: String(p), label: String(p) }))}
              value={String(points)}
              onPick={(v) => setPoints(Number(v))}
            />

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Hızlı Oyun"
              onPress={playBot}
              style={({ pressed }) => [styles.playBtn, compact && styles.playBtnCompact, pressed && styles.playPressed]}
            >
              <Text style={styles.playBtnText}>Hızlı Oyun</Text>
            </Pressable>

            <View style={styles.modes}>
              <ModeButton
                icon="account-multiple-outline"
                label="İki Kişilik"
                onPress={() => router.push(`/game?mode=local&points=${points}` as Href)}
              />
              <ModeButton
                icon="puzzle-outline"
                label="Usta Pozisyonları"
                onPress={() => router.push("/puzzles" as Href)}
              />
              <ModeButton
                icon="medal-outline"
                label="Ustalık Görevleri"
                badge={`${missions?.completedCount ?? 0}/${missions?.missions.length ?? 3}`}
                onPress={() => router.push("/missions" as Href)}
              />
              <ModeButton
                icon="cog-outline"
                label="Ayarlar"
                onPress={() => router.push("/settings" as Href)}
              />
            </View>

            <View style={styles.footerRow}>
              {loading ? (
                <Text style={styles.footerText}>Yükleniyor…</Text>
              ) : user ? (
                <>
                  <Text style={styles.footerText} numberOfLines={1}>
                    {user.displayName}{user.guest ? " · Misafir" : ""}
                  </Text>
                  <Text style={styles.footerText}>Maç {played} · Galibiyet {stats.won} · %{winRate}</Text>
                </>
              ) : (
                <Pressable accessibilityRole="button" onPress={() => void continueAsGuest()}>
                  <Text style={styles.footerLink}>Misafir Devam Et</Text>
                </Pressable>
              )}
            </View>
          </View>
        </ScrollView>
      </Animated.View>
    </SafeAreaView>
  );
}

const homeStyles = (colors: Palette) =>
  StyleSheet.create({
    flex: { flex: 1 },
    screen: { flex: 1, backgroundColor: colors.bg },
    container: {
      paddingTop: 14,
      paddingBottom: 14,
      paddingHorizontal: 16,
      gap: 10,
      width: "100%",
      maxWidth: 560,
      alignSelf: "center",
      flexGrow: 1,
    },
    containerCompact: { paddingTop: 8, paddingBottom: 8, gap: 6 },
    top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
    logo: {
      color: colors.cream,
      fontFamily: fonts.heading,
      fontSize: 36,
      lineHeight: 38,
      letterSpacing: 6,
    },
    logoCompact: { fontSize: 28, lineHeight: 30, letterSpacing: 4 },
    topActions: { flexDirection: "row", gap: 6 },
    ic: {
      width: 38,
      height: 38,
      borderRadius: 19,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: colors.hairline,
      backgroundColor: "rgba(255,255,255,0.04)",
    },
    xpRow: { flexDirection: "row", alignItems: "center", gap: 10 },
    xpLevel: { color: colors.cream, fontFamily: fonts.heading, fontSize: 20, lineHeight: 22 },
    xpRank: { color: colors.creamDim, fontFamily: fonts.bodySemi, fontSize: 12 },
    xpBar: {
      flex: 1,
      height: 5,
      borderRadius: 9,
      backgroundColor: "rgba(255,255,255,0.08)",
      overflow: "hidden",
    },
    xpFill: { height: "100%", borderRadius: 9, backgroundColor: colors.gold },
    xpRemain: {
      color: colors.creamDim,
      fontFamily: fonts.bodyMedium,
      fontSize: 11,
      fontVariant: ["tabular-nums"],
    },
    stage: { alignItems: "center", justifyContent: "center", overflow: "visible" },
    stageGlow: {
      position: "absolute",
      width: "70%",
      height: "45%",
      bottom: "8%",
      borderRadius: 999,
      backgroundColor: colors.gold,
      opacity: 0.16,
      transform: [{ scaleY: 0.45 }],
    },
    sheet: {
      borderRadius: 28,
      padding: 16,
      paddingBottom: 12,
      backgroundColor: colors.panel,
      borderWidth: 1,
      borderColor: colors.hairline,
      gap: 10,
      shadowColor: "#000",
      shadowOpacity: 0.45,
      shadowRadius: 28,
      shadowOffset: { width: 0, height: -10 },
      elevation: 12,
    },
    sheetCompact: { padding: 12, paddingBottom: 10, gap: 8, borderRadius: 22 },
    sheetHead: { gap: 2 },
    sheetTitle: { color: colors.cream, fontFamily: fonts.heading, fontSize: 34, lineHeight: 36 },
    sheetTitleCompact: { fontSize: 28, lineHeight: 30 },
    sheetSub: { color: colors.creamDim, fontFamily: fonts.bodyMedium, fontSize: 12 },
    choiceRow: { flexDirection: "row", alignItems: "center", gap: 10 },
    choiceRowCompact: { gap: 8 },
    choiceLabel: { width: 40, color: colors.creamDim, fontFamily: fonts.bodySemi, fontSize: 13 },
    seg: {
      flex: 1,
      flexDirection: "row",
      padding: 3,
      borderRadius: 12,
      backgroundColor: "rgba(0,0,0,0.35)",
      borderWidth: 1,
      borderColor: colors.hairline,
      gap: 3,
    },
    segBtn: {
      flex: 1,
      minHeight: 36,
      borderRadius: 9,
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 7,
    },
    segBtnActive: { backgroundColor: colors.gold },
    segText: { color: colors.creamDim, fontFamily: fonts.bodySemi, fontSize: 13 },
    segTextActive: { color: colors.onPrimary, fontFamily: fonts.bodyBold },
    playBtn: {
      marginTop: 2,
      minHeight: 52,
      borderRadius: 16,
      backgroundColor: colors.gold,
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 14,
      shadowColor: colors.gold,
      shadowOpacity: 0.35,
      shadowRadius: 18,
      shadowOffset: { width: 0, height: 8 },
    },
    playBtnCompact: { minHeight: 46, paddingVertical: 11 },
    playPressed: { opacity: 0.9, transform: [{ scale: 0.99 }] },
    playBtnText: {
      color: colors.onPrimary,
      fontFamily: fonts.bodyBold,
      fontSize: 17,
      letterSpacing: 0.2,
    },
    modes: {
      flexDirection: "row",
      justifyContent: "space-between",
      gap: 6,
      borderTopWidth: 1,
      borderTopColor: colors.hairline,
      paddingTop: 10,
      marginTop: 2,
    },
    mode: { flex: 1, alignItems: "center", gap: 6, minHeight: 56 },
    modeIconWrap: {
      width: 42,
      height: 42,
      borderRadius: 14,
      backgroundColor: "rgba(217,178,90,0.14)",
      borderWidth: 1,
      borderColor: colors.hairline,
      alignItems: "center",
      justifyContent: "center",
    },
    modeLabel: { color: colors.creamDim, fontFamily: fonts.bodyMedium, fontSize: 11, textAlign: "center" },
    badge: {
      position: "absolute",
      top: -5,
      right: -10,
      backgroundColor: colors.gold,
      borderRadius: 999,
      paddingHorizontal: 5,
      paddingVertical: 1,
      minWidth: 22,
      alignItems: "center",
    },
    badgeText: { color: colors.onPrimary, fontFamily: fonts.bodyBold, fontSize: 9 },
    footerRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      gap: 8,
      flexWrap: "wrap",
    },
    footerText: { color: colors.creamDim, fontFamily: fonts.body, fontSize: 10 },
    footerLink: {
      color: colors.goldBright,
      fontFamily: fonts.bodyBold,
      fontSize: 12,
      textDecorationLine: "underline",
    },
    pressed: { opacity: 0.82 },
  });
