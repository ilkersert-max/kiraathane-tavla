import { MaterialCommunityIcons } from "@expo/vector-icons";
import Animated, { FadeIn } from "react-native-reanimated";
import { router, type Href } from "expo-router";
import { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { createInitialBoard, levelInfo, type Difficulty } from "@tavla/engine";
import { TavlaBoard } from "../components/TavlaBoard";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "../src/AuthContext";
import { useMissions } from "../src/missions";
import { useTheme, useThemedStyles } from "../src/ThemeContext";
import { Hairline, ListRow, Meter, PrimaryButton, SectionLabel, StatBlock } from "../src/ui";
import { fonts, radius, spacing, type Palette } from "../src/theme";

/** Seçim şeridi: hap yok, aktif seçenek pirinç alt çizgiyle işaretlenir. */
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
    <View style={styles.choiceRow}>
      <Text style={[styles.choiceLabel, compact && styles.choiceLabelCompact]}>
        {label}
      </Text>
      <View style={styles.choiceOptions}>
        {options.map((option) => {
          const active = option.value === value;
          return (
            <Pressable
              key={option.value}
              onPress={() => onPick(option.value)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
              style={({ pressed }) => [
                styles.choiceOption,
                compact && styles.choiceOptionCompact,
                pressed && styles.pressed,
              ]}
            >
              <Text
                style={[
                  styles.choiceText,
                  compact && styles.choiceTextCompact,
                  active && styles.choiceTextActive,
                ]}
              >
                {option.label}
              </Text>
              <View style={[styles.choiceRule, active && styles.choiceRuleActive]} />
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

export default function HomeScreen() {
  const { user, stats, continueAsGuest, logout, loading } = useAuth();
  const missions = useMissions();
  const { colors, mode, toggleMode } = useTheme();
  const styles = useThemedStyles(homeStyles);
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  // Kısa pencerelerde (örn. masaüstü tarayıcı) kompakt mod: tek sayfa, kaydırma yok
  const compact = windowHeight < 800;
  const initialBoard = createInitialBoard();
  const level = missions?.level ?? levelInfo(0);
  const [difficulty, setDifficulty] = useState<Difficulty>("medium");
  const [points, setPoints] = useState(3);
  const difficultyLabel =
    difficulty === "easy" ? "Kolay" : difficulty === "hard" ? "Zor" : "Orta";
  const played = stats.played;
  const winRate = played > 0 ? Math.round((stats.won / played) * 100) : 0;

  const playBot = () => {
    router.push(`/game?difficulty=${difficulty}&points=${points}` as Href);
  };

  return (
    <SafeAreaView style={styles.screen} edges={["left", "right", "bottom"]}>
      {/* Tahta silüeti: tema yalnızca arayüzü değiştirir, tahta aynı kalır */}
      <View pointerEvents="none" style={styles.bgBoard}>
        <View style={[styles.bgBoardInner, mode === "club" && styles.bgBoardInnerClub]}>
          <TavlaBoard
            board={initialBoard}
            width={windowWidth}
            height={windowWidth * 1.04}
            selectedFrom={null}
            destinations={[]}
            onTap={() => {}}
          />
        </View>
      </View>

      <Animated.View entering={FadeIn.duration(420)} style={styles.flex}>
        <ScrollView
          contentContainerStyle={[styles.container, compact && styles.containerCompact]}
          showsVerticalScrollIndicator={false}
        >
          {/* Künye */}
          <View style={styles.masthead}>
            <View style={styles.brandBlock}>
              <Text style={[styles.brand, compact && styles.brandCompact]}>TAVLA</Text>
              <View style={styles.brandMetaRow}>
                <View style={styles.brandRule} />
                <Text style={styles.brandMeta}>Kıraathane · 2026</Text>
              </View>
            </View>
            <View style={styles.mastheadActions}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  mode === "day" ? "Gece temasına geç" : "Gündüz temasına geç"
                }
                hitSlop={10}
                onPress={toggleMode}
                style={({ pressed }) => [styles.iconAction, pressed && styles.pressed]}
              >
                <MaterialCommunityIcons
                  name={mode === "day" ? "weather-night" : "weather-sunny"}
                  size={20}
                  color={colors.creamDim}
                  accessible={false}
                />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Ayarlar"
                hitSlop={10}
                onPress={() => router.push("/settings" as Href)}
                style={({ pressed }) => [styles.iconAction, pressed && styles.pressed]}
              >
                <MaterialCommunityIcons
                  name="tune-variant"
                  size={20}
                  color={colors.creamDim}
                  accessible={false}
                />
              </Pressable>
              {user ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Çıkış yap"
                  hitSlop={10}
                  onPress={() => void logout()}
                  style={({ pressed }) => [styles.iconAction, pressed && styles.pressed]}
                >
                  <MaterialCommunityIcons
                    name="logout"
                    size={20}
                    color={colors.creamDim}
                    accessible={false}
                  />
                </Pressable>
              ) : null}
            </View>
          </View>

          <Hairline strong />

          {/* Seviye & günün görevleri */}
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push("/missions" as Href)}
            style={({ pressed }) => [
              styles.levelStrip,
              compact && styles.levelStripCompact,
              pressed && styles.rowPressed,
            ]}
          >
            <View style={styles.levelGutter}>
              <Text style={[styles.levelNumber, compact && styles.levelNumberCompact]}>
                {level.level}
              </Text>
              <Text style={styles.levelTag}>Seviye</Text>
            </View>
            <View style={styles.levelMain}>
              <View style={styles.levelTopRow}>
                <Text style={[styles.rank, compact && styles.rankCompact]}>{level.rank}</Text>
                <Text style={styles.levelMeta}>
                  {`${formatXp(missions?.totalXp ?? 0)} XP`}
                </Text>
              </View>
              <Meter percent={level.percent} height={4} tone={missions?.allDone ? "success" : "brass"} />
              <View style={styles.levelFootRow}>
                <Text style={styles.levelHint}>
                  {`Sonraki seviyeye ${formatXp(level.toNext)} XP`}
                </Text>
                <Text style={styles.levelHintBrass}>
                  {`Bugün ${missions?.completedCount ?? 0}/${missions?.missions.length ?? 3}`}
                </Text>
              </View>
            </View>
            <MaterialCommunityIcons
              name="chevron-right"
              size={18}
              color={colors.creamDim}
              accessible={false}
            />
          </Pressable>

          <Hairline />

          {/* Masa ayarları */}
          <View style={[styles.setup, compact && styles.setupCompact]}>
            <SectionLabel right={`${difficultyLabel} · ${points} puan`}>Masa</SectionLabel>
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
              options={[1, 3, 5, 7].map((p) => ({
                value: String(p),
                label: String(p),
              }))}
              value={String(points)}
              onPick={(v) => setPoints(Number(v))}
            />
          </View>

          <PrimaryButton
            title="Hızlı Oyun"
            subtitle={`${difficultyLabel} bot · ${points} puanlık maç`}
            icon="dice-multiple-outline"
            compact={compact}
            onPress={playBot}
          />

          {/* Modlar */}
          <View style={[styles.menu, compact && styles.menuCompact]}>
            <ListRow
              icon="account-group-outline"
              title="İki Kişilik"
              subtitle="Aynı cihazda karşılıklı"
              compact={compact}
              onPress={() => router.push(`/game?mode=local&points=${points}` as Href)}
            />
            <ListRow
              icon="puzzle-outline"
              title="Usta Pozisyonları"
              subtitle="Her gün yenilenen pozisyonlar"
              compact={compact}
              divider
              onPress={() => router.push("/puzzles" as Href)}
            />
            <ListRow
              icon="medal-outline"
              title="Ustalık Görevleri"
              subtitle="Günlük üç görev, XP kazan"
              value={`${missions?.completedCount ?? 0}/${missions?.missions.length ?? 3}`}
              compact={compact}
              divider
              onPress={() => router.push("/missions" as Href)}
            />
            <ListRow
              icon="cog-outline"
              title="Ayarlar"
              subtitle="Ses · titreşim · görünüm"
              compact={compact}
              divider
              onPress={() => router.push("/settings" as Href)}
            />
          </View>

          {/* Oyuncu */}
          {loading ? (
            <Text style={styles.dim}>Yükleniyor…</Text>
          ) : user ? (
            <View style={[styles.playerBlock, compact && styles.playerBlockCompact]}>
              <View style={styles.playerRow}>
                <View style={[styles.playerAvatar, compact && styles.playerAvatarCompact]}>
                  <Text style={styles.playerInitial}>
                    {user.displayName.trim().charAt(0).toLocaleUpperCase("tr-TR") || "?"}
                  </Text>
                </View>
                <View style={styles.playerTexts}>
                  <Text style={[styles.playerName, compact && styles.playerNameCompact]}>
                    {user.displayName}
                  </Text>
                  <Text style={styles.playerMeta} numberOfLines={1}>
                    {user.guest ? "Misafir hesabı · bu cihazda" : user.email}
                  </Text>
                </View>
                <View style={styles.playerStats}>
                  <StatBlock label="Maç" value={stats.played} align="center" compact={compact} />
                  <StatBlock label="Galibiyet" value={stats.won} align="center" compact={compact} />
                  <StatBlock label="Oran" value={`%${winRate}`} align="center" compact={compact} />
                </View>
              </View>
            </View>
          ) : (
            <View style={styles.menu}>
              <ListRow
                icon="login"
                title="Giriş Yap"
                subtitle="E-posta ve şifre ile"
                compact={compact}
                divider
                onPress={() => router.push("/auth" as Href)}
              />
              <ListRow
                icon="account-outline"
                title="Misafir Devam Et"
                subtitle="Hemen oyna, skorlar cihazda kalsın"
                compact={compact}
                divider
                onPress={() => void continueAsGuest()}
              />
            </View>
          )}

          <Text style={[styles.footer, compact && styles.footerCompact]}>
            Tavla v0.1.0 · Çevrimiçi modlar yakında
          </Text>
        </ScrollView>
      </Animated.View>
    </SafeAreaView>
  );
}

const homeStyles = (colors: Palette) =>
  StyleSheet.create({
    flex: { flex: 1 },
    screen: { flex: 1, backgroundColor: colors.bg },
    bgBoard: {
      position: "absolute",
      left: 0,
      right: 0,
      top: 0,
      bottom: 0,
      overflow: "hidden",
    },
    bgBoardInner: {
      opacity: 0.1,
      transform: [{ scale: 1.18 }, { translateY: -32 }],
    },
    bgBoardInnerClub: { opacity: 0.13 },
    container: {
      paddingTop: 18,
      paddingBottom: 16,
      paddingHorizontal: 22,
      gap: 12,
      width: "100%",
      maxWidth: 620,
      alignSelf: "center",
    },
    containerCompact: { paddingTop: 10, paddingBottom: 8, gap: 8 },
    masthead: {
      flexDirection: "row",
      alignItems: "flex-start",
      justifyContent: "space-between",
      gap: spacing.md,
    },
    brandBlock: { gap: 2 },
    brand: {
      color: colors.cream,
      fontFamily: fonts.heading,
      fontSize: 36,
      lineHeight: 38,
      letterSpacing: 8,
    },
    brandCompact: { fontSize: 27, lineHeight: 29, letterSpacing: 6 },
    brandMetaRow: { flexDirection: "row", alignItems: "center", gap: 8 },
    brandRule: { width: 22, height: 2, backgroundColor: colors.gold },
    brandMeta: {
      color: colors.creamDim,
      fontFamily: fonts.bodySemi,
      fontSize: 9,
      letterSpacing: 2,
      textTransform: "uppercase",
    },
    mastheadActions: { flexDirection: "row", alignItems: "center", gap: 2 },
    iconAction: {
      width: 36,
      height: 36,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: radius.sm,
    },
    levelStrip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 14,
      paddingVertical: 2,
    },
    levelStripCompact: { paddingVertical: 0, gap: 10 },
    levelGutter: {
      flexDirection: "row",
      alignItems: "baseline",
      gap: 6,
      paddingRight: 14,
      borderRightWidth: 1,
      borderRightColor: colors.hairline,
      alignSelf: "stretch",
    },
    levelNumber: {
      color: colors.cream,
      fontFamily: fonts.heading,
      fontSize: 42,
      lineHeight: 46,
      fontVariant: ["tabular-nums"],
    },
    levelNumberCompact: { fontSize: 34, lineHeight: 38 },
    levelTag: {
      color: colors.goldBright,
      fontFamily: fonts.bodyBold,
      fontSize: 8,
      letterSpacing: 1.6,
      textTransform: "uppercase",
      paddingBottom: 6,
    },
    levelMain: { flex: 1, gap: 5 },
    levelTopRow: {
      flexDirection: "row",
      alignItems: "baseline",
      justifyContent: "space-between",
      gap: 8,
    },
    rank: {
      color: colors.cream,
      fontFamily: fonts.heading,
      fontSize: 21,
      lineHeight: 23,
    },
    rankCompact: { fontSize: 18, lineHeight: 20 },
    levelMeta: {
      color: colors.goldBright,
      fontFamily: fonts.bodyBold,
      fontSize: 11,
      letterSpacing: 0.4,
      fontVariant: ["tabular-nums"],
    },
    levelFootRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "baseline",
      gap: 8,
    },
    levelHint: {
      color: colors.creamDim,
      fontFamily: fonts.bodyMedium,
      fontSize: 10,
      fontVariant: ["tabular-nums"],
    },
    levelHintBrass: {
      color: colors.goldBright,
      fontFamily: fonts.bodyBold,
      fontSize: 10,
      fontVariant: ["tabular-nums"],
    },
    setup: { gap: 4 },
    setupCompact: { gap: 2 },
    choiceRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },
    choiceLabel: {
      width: 46,
      color: colors.creamDim,
      fontFamily: fonts.bodySemi,
      fontSize: 12,
    },
    choiceLabelCompact: { width: 40, fontSize: 11 },
    choiceOptions: { flex: 1, flexDirection: "row", gap: 16 },
    choiceOption: {
      paddingTop: 8,
      paddingBottom: 5,
      minHeight: 40,
      justifyContent: "flex-end",
      gap: 5,
    },
    choiceOptionCompact: { paddingTop: 4, paddingBottom: 4, minHeight: 32, gap: 4 },
    choiceText: {
      color: colors.creamDim,
      fontFamily: fonts.bodySemi,
      fontSize: 13,
    },
    choiceTextCompact: { fontSize: 12 },
    choiceTextActive: { color: colors.cream, fontFamily: fonts.bodyBold },
    choiceRule: { height: 2, borderRadius: 1, backgroundColor: "transparent" },
    choiceRuleActive: { backgroundColor: colors.gold },
    menu: { gap: 0 },
    menuCompact: { gap: 0 },
    playerBlock: { gap: 4 },
    playerBlockCompact: { gap: 2 },
    playerRow: { flexDirection: "row", alignItems: "center", gap: 10 },
    playerAvatar: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.panelLight,
      borderWidth: 1,
      borderColor: colors.hairline,
      alignItems: "center",
      justifyContent: "center",
    },
    playerAvatarCompact: { width: 34, height: 34, borderRadius: 17 },
    playerInitial: {
      color: colors.cream,
      fontFamily: fonts.heading,
      fontSize: 20,
    },
    playerTexts: { flex: 1, gap: 1 },
    playerName: {
      color: colors.cream,
      fontFamily: fonts.bodySemi,
      fontSize: 14,
    },
    playerNameCompact: { fontSize: 13 },
    playerMeta: {
      color: colors.creamDim,
      fontFamily: fonts.body,
      fontSize: 11,
    },
    playerStats: { flexDirection: "row", gap: 14 },
    dim: { color: colors.creamDim, fontFamily: fonts.body, fontSize: 12 },
    footer: {
      color: colors.creamDim,
      fontSize: 10,
      letterSpacing: 0.6,
      fontFamily: fonts.body,
      textAlign: "center",
      marginTop: 2,
    },
    footerCompact: { fontSize: 9 },
    pressed: { opacity: 0.8 },
    rowPressed: { opacity: 0.75 },
  });
