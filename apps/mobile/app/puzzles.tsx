import { router, type Href } from "expo-router";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import {
  SCENARIOS,
  dailyPuzzleSet,
  dateKeyOf,
  type GeneratedPuzzle,
  type PuzzleTier,
  type ScenarioPreset,
} from "@tavla/engine";
import { useTheme, useThemedStyles } from "../src/ThemeContext";
import { Hairline, PrimaryButton, SectionLabel } from "../src/ui";
import { fonts, type Palette } from "../src/theme";

const TIER_LABELS: Record<PuzzleTier, string> = {
  easy: "Kolay",
  medium: "Orta",
  hard: "Usta",
};

interface PuzzleRow {
  scenario: ScenarioPreset;
  tier: string;
}

function rowTier(scenario: ScenarioPreset): string {
  return (scenario as GeneratedPuzzle).tier
    ? TIER_LABELS[(scenario as GeneratedPuzzle).tier]
    : "Klasik";
}

export default function PuzzlesScreen() {
  const { height: windowHeight } = useWindowDimensions();
  // Kısa pencerelerde kompakt mod: tek sayfa, kaydırma yok (ana ekranla aynı düzen)
  const compact = windowHeight < 800;
  const { colors } = useTheme();
  const styles = useThemedStyles(puzzleStyles);
  const now = new Date();
  const dayOfYear = Math.floor(
    (now.getTime() - new Date(now.getFullYear(), 0, 0).getTime()) / 86400000,
  );
  // Günlük set: tarihten tohumlanan dinamik pozisyonlar (kolay/orta) +
  // günün usta (zor) bulmacası; üçüncü kart günün klasik pozisyonu.
  const daily = dailyPuzzleSet(dateKeyOf(now));
  const featured = daily.featured;
  const classic = SCENARIOS[dayOfYear % SCENARIOS.length]!;
  const listItems: PuzzleRow[] = [...daily.puzzles, classic].map((scenario) => ({
    scenario,
    tier: rowTier(scenario),
  }));

  return (
    <SafeAreaView style={styles.screen} edges={["left", "right", "bottom"]}>
      <ScrollView
        contentContainerStyle={[styles.container, compact && styles.containerCompact]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.head}>
          <View style={styles.headMain}>
            <View style={styles.eyebrowRow}>
              <View style={styles.eyebrowTick} />
              <Text style={styles.eyebrow}>Günlük Masa</Text>
            </View>
            <Text style={[styles.title, compact && styles.titleCompact]}>
              Usta Pozisyonları
            </Text>
          </View>
          <Text style={styles.headMeta}>{`${listItems.length + 1} pozisyon`}</Text>
        </View>
        <Hairline strong />

        {/* Günün bulmacası */}
        <View style={[styles.featured, compact && styles.featuredCompact]}>
          <View style={styles.featuredLabelRow}>
            <Text style={styles.featuredLabel}>Günün Bulmacası</Text>
            <Text style={styles.featuredLevel}>Usta</Text>
          </View>
          <Text style={[styles.featuredTitle, compact && styles.featuredTitleCompact]}>
            {featured.title}
          </Text>
          <Text
            numberOfLines={compact ? 2 : 3}
            style={[styles.featuredText, compact && styles.featuredTextCompact]}
          >
            {featured.objective}
          </Text>
          <PrimaryButton
            title="Çözmeye Başla"
            subtitle="En iyi hamleyi bul, anında puanlan"
            icon="arrow-right"
            compact={compact}
            onPress={() =>
              router.push(`/game?mode=scenario&scenario=${featured.id}` as Href)
            }
          />
        </View>

        <SectionLabel right="Bugünün serisi">Pozisyonlar</SectionLabel>

        <View style={styles.list}>
          {listItems.map(({ scenario, tier }, index) => (
            <View key={scenario.id}>
              {index > 0 ? <Hairline /> : null}
              <View style={[styles.row, compact && styles.rowCompact]}>
                <Text style={[styles.index, compact && styles.indexCompact]}>
                  {String(index + 1).padStart(2, "0")}
                </Text>
                <View style={styles.rowMain}>
                  <View style={styles.rowTitleRow}>
                    <Text
                      numberOfLines={1}
                      style={[styles.rowTitle, compact && styles.rowTitleCompact]}
                    >
                      {scenario.title}
                    </Text>
                    <Text style={styles.rowTier}>{tier}</Text>
                  </View>
                  <Text
                    numberOfLines={1}
                    style={[styles.rowText, compact && styles.rowTextCompact]}
                  >
                    {scenario.objective}
                  </Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${scenario.title} bulmacasını çöz`}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  onPress={() =>
                    router.push(`/game?mode=scenario&scenario=${scenario.id}` as Href)
                  }
                  style={({ pressed }) => [styles.solve, pressed && styles.pressed]}
                >
                  <Text style={styles.solveText}>Çöz</Text>
                  <MaterialCommunityIcons
                    name="chevron-right"
                    size={15}
                    color={colors.goldBright}
                    accessible={false}
                  />
                </Pressable>
              </View>
            </View>
          ))}
        </View>

        <Text style={[styles.footer, compact && styles.footerCompact]}>
          Pozisyonlar her gün yenilenir. Hamlen motor tarafından anında derecelendirilir.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const puzzleStyles = (colors: Palette) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.bg },
    container: {
      paddingTop: 16,
      paddingBottom: 18,
      paddingHorizontal: 22,
      gap: 10,
      width: "100%",
      maxWidth: 620,
      alignSelf: "center",
    },
    containerCompact: { paddingTop: 10, paddingBottom: 10, gap: 7 },
    head: {
      flexDirection: "row",
      alignItems: "flex-end",
      justifyContent: "space-between",
      gap: 12,
    },
    headMain: { gap: 3, flexShrink: 1 },
    eyebrowRow: { flexDirection: "row", alignItems: "center", gap: 7 },
    eyebrowTick: {
      width: 6,
      height: 6,
      backgroundColor: colors.gold,
      transform: [{ rotate: "45deg" }],
    },
    eyebrow: {
      color: colors.goldBright,
      fontFamily: fonts.bodyBold,
      fontSize: 9,
      letterSpacing: 1.8,
      textTransform: "uppercase",
    },
    title: {
      color: colors.cream,
      fontFamily: fonts.heading,
      fontSize: 32,
      lineHeight: 34,
      letterSpacing: 0.2,
    },
    titleCompact: { fontSize: 25, lineHeight: 27 },
    headMeta: {
      color: colors.creamDim,
      fontFamily: fonts.bodySemi,
      fontSize: 10,
      letterSpacing: 0.6,
      textTransform: "uppercase",
      paddingBottom: 4,
    },
    featured: { gap: 6 },
    featuredCompact: { gap: 4 },
    featuredLabelRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 8,
    },
    featuredLabel: {
      color: colors.goldBright,
      fontFamily: fonts.bodyBold,
      fontSize: 10,
      letterSpacing: 1.4,
      textTransform: "uppercase",
    },
    featuredLevel: {
      color: colors.creamDim,
      fontFamily: fonts.bodySemi,
      fontSize: 9,
      letterSpacing: 1.4,
      textTransform: "uppercase",
    },
    featuredTitle: {
      color: colors.cream,
      fontFamily: fonts.heading,
      fontSize: 26,
      lineHeight: 28,
    },
    featuredTitleCompact: { fontSize: 21, lineHeight: 23 },
    featuredText: {
      color: colors.creamDim,
      fontFamily: fonts.body,
      fontSize: 12.5,
      lineHeight: 18,
      marginBottom: 2,
    },
    featuredTextCompact: { fontSize: 11.5, lineHeight: 16 },
    list: { gap: 0 },
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      paddingVertical: 10,
    },
    rowCompact: { paddingVertical: 7, gap: 10 },
    index: {
      width: 30,
      color: colors.goldBright,
      fontFamily: fonts.heading,
      fontSize: 22,
      lineHeight: 24,
      fontVariant: ["tabular-nums"],
    },
    indexCompact: { width: 26, fontSize: 18, lineHeight: 20 },
    rowMain: { flex: 1, gap: 2 },
    rowTitleRow: {
      flexDirection: "row",
      alignItems: "baseline",
      justifyContent: "space-between",
      gap: 8,
    },
    rowTitle: {
      flexShrink: 1,
      color: colors.cream,
      fontFamily: fonts.bodySemi,
      fontSize: 14,
    },
    rowTitleCompact: { fontSize: 13 },
    rowTier: {
      color: colors.goldBright,
      fontFamily: fonts.bodyBold,
      fontSize: 9,
      letterSpacing: 1.1,
      textTransform: "uppercase",
    },
    rowText: {
      color: colors.creamDim,
      fontFamily: fonts.body,
      fontSize: 11.5,
    },
    rowTextCompact: { fontSize: 11 },
    solve: {
      flexDirection: "row",
      alignItems: "center",
      gap: 1,
      minHeight: 40,
      paddingLeft: 6,
    },
    solveText: {
      color: colors.goldBright,
      fontFamily: fonts.bodyBold,
      fontSize: 12,
      letterSpacing: 0.4,
    },
    pressed: { opacity: 0.65 },
    footer: {
      color: colors.creamDim,
      fontFamily: fonts.body,
      fontSize: 10.5,
      lineHeight: 15,
      textAlign: "center",
      marginTop: 2,
    },
    footerCompact: { fontSize: 9.5, lineHeight: 13 },
  });
