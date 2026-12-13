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
import type { ComponentProps } from "react";
import {
  SCENARIOS,
  dailyPuzzleSet,
  dateKeyOf,
  type ScenarioPreset,
} from "@tavla/engine";
import { colors, fonts, iconSize, spacing } from "../src/theme";

const SCENARIO_ICONS = ["anchor", "timer-sand", "flash"] as const;

export default function PuzzlesScreen() {
  const { height: windowHeight } = useWindowDimensions();
  // Kısa pencerelerde kompakt mod: tek sayfa, kaydırma yok (ana ekranla aynı düzen)
  const compact = windowHeight < 800;
  const now = new Date();
  const dayOfYear = Math.floor(
    (now.getTime() - new Date(now.getFullYear(), 0, 0).getTime()) / 86400000,
  );
  // Günlük set: tarihten tohumlanan dinamik pozisyonlar (kolay/orta) +
  // günün usta (zor) bulmacası; üçüncü kart günün klasik pozisyonu.
  const daily = dailyPuzzleSet(dateKeyOf(now));
  const featured = daily.featured;
  const classic = SCENARIOS[dayOfYear % SCENARIOS.length]!;
  type IconName = ComponentProps<typeof MaterialCommunityIcons>["name"];
  const DAILY_ICONS: IconName[] = ["leaf", "sword", "target", "crown-outline"];
  const listItems: { scenario: ScenarioPreset; icon: IconName }[] = [
    ...daily.puzzles.map((scenario, i) => ({
      scenario,
      icon: DAILY_ICONS[i % DAILY_ICONS.length]!,
    })),
    {
      scenario: classic,
      icon: SCENARIO_ICONS[dayOfYear % SCENARIO_ICONS.length]!,
    },
  ];
  return (
    <SafeAreaView style={styles.screen} edges={["left", "right", "bottom"]}>
      <ScrollView
        contentContainerStyle={[styles.container, compact && styles.containerCompact]}
      >
        <Text style={[styles.title, compact && styles.titleCompact]}>
          Usta Pozisyonları
        </Text>
        {!compact ? (
          <Text style={styles.subtitle}>
            Her gün yenilenen usta pozisyonları. Verilen zarla en iyi hamleyi
            bul, hamlen anında puanlanır.
          </Text>
        ) : null}
        <View style={[styles.card, styles.featuredCard, compact && styles.cardCompact]}>
          <View style={styles.featuredHead}>
            <View style={styles.featuredBadge}>
              <Text style={styles.featuredBadgeText}>Günün Bulmacası</Text>
            </View>
            <Text style={[styles.cardTitle, compact && styles.cardTitleCompact]}>
              {featured.title}
            </Text>
          </View>
          <Text
            numberOfLines={3}
            style={[styles.cardText, compact && styles.cardTextCompact]}
          >
            {featured.objective}
          </Text>
          <Pressable
            hitSlop={6}
            accessibilityLabel={`${featured.title} bulmacasını çözmeye başla`}
            style={({ pressed }) => [
              styles.button,
              compact && styles.buttonCompact,
              pressed && styles.pressed,
            ]}
            onPress={() =>
              router.push(
                `/game?mode=scenario&scenario=${featured.id}` as Href,
              )
            }
          >
            <MaterialCommunityIcons
              name="play"
              size={18}
              color={colors.onPrimary}
              accessible={false}
            />
            <Text style={styles.buttonText}>Çözmeye Başla</Text>
          </Pressable>
        </View>
        {listItems.map(({ scenario: s, icon }) => (
          <View key={s.id} style={[styles.card, compact && styles.cardCompact]}>
            <View style={styles.cardRow}>
              <View style={[styles.cardIcon, compact && styles.cardIconCompact]}>
                <MaterialCommunityIcons
                  name={icon}
                  size={compact ? 20 : iconSize.md}
                  color={colors.onPrimary}
                  accessible={false}
                />
              </View>
              <View style={styles.cardTexts}>
                <Text style={[styles.cardTitle, compact && styles.cardTitleCompact]}>
                  {s.title}
                </Text>
                <Text
                  numberOfLines={2}
                  style={[styles.cardText, compact && styles.cardTextCompact]}
                >
                  {s.objective}
                </Text>
              </View>
              <Pressable
                hitSlop={6}
                accessibilityLabel={`${s.title} bulmacasını çöz`}
                style={({ pressed }) => [
                  styles.rowButton,
                  compact && styles.rowButtonCompact,
                  pressed && styles.pressed,
                ]}
                onPress={() =>
                  router.push(`/game?mode=scenario&scenario=${s.id}` as Href)
                }
              >
                <MaterialCommunityIcons
                  name="play"
                  size={16}
                  color={colors.onPrimary}
                  accessible={false}
                />
                <Text style={styles.rowButtonText}>Çöz</Text>
              </Pressable>
            </View>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  container: {
    paddingTop: 12,
    paddingBottom: 12,
    paddingHorizontal: 16,
    gap: 8,
    width: "100%",
    maxWidth: 600,
    alignSelf: "center",
  },
  containerCompact: { paddingTop: 8, paddingBottom: 8, gap: 6 },
  title: {
    fontSize: 24,
    fontFamily: fonts.heading,
    color: colors.cream,
  },
  titleCompact: { fontSize: 20 },
  subtitle: {
    color: colors.creamDim,
    fontSize: 14,
    lineHeight: 19,
    fontFamily: fonts.body,
  },
  card: {
    backgroundColor: colors.panel,
    borderColor: colors.border,
    borderWidth: 1.5,
    borderRadius: 16,
    padding: 12,
    gap: 6,
  },
  cardCompact: { padding: 10, gap: 4 },
  cardRow: { flexDirection: "row", gap: 10, alignItems: "center" },
  cardIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.gold,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  cardIconCompact: { width: 36, height: 36, borderRadius: 18 },
  cardTexts: { flex: 1, gap: 2 },
  cardTitle: {
    color: colors.cream,
    fontSize: 16,
    fontFamily: fonts.bodyBold,
  },
  cardTitleCompact: { fontSize: 15 },
  cardText: {
    color: colors.creamDim,
    fontSize: 13,
    lineHeight: 17,
    fontFamily: fonts.body,
  },
  cardTextCompact: { fontSize: 12, lineHeight: 16 },
  button: {
    backgroundColor: colors.gold,
    borderRadius: 999,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 4,
    marginTop: 2,
  },
  buttonCompact: { minHeight: 40 },
  buttonText: {
    color: colors.onPrimary,
    fontFamily: fonts.bodyBold,
    fontSize: 14,
  },
  rowButton: {
    backgroundColor: colors.gold,
    borderRadius: 999,
    minHeight: 38,
    paddingHorizontal: 14,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 4,
    flexShrink: 0,
  },
  rowButtonCompact: { minHeight: 36, paddingHorizontal: 12 },
  rowButtonText: {
    color: colors.onPrimary,
    fontFamily: fonts.bodyBold,
    fontSize: 13,
  },
  pressed: { opacity: 0.85, transform: [{ scale: 0.97 }] },
  featuredCard: { borderColor: colors.goldBright, borderWidth: 2 },
  featuredHead: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  featuredBadge: {
    backgroundColor: colors.gold,
    borderRadius: 999,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  featuredBadgeText: {
    color: colors.onPrimary,
    fontSize: 11,
    fontFamily: fonts.bodyBold,
    letterSpacing: 0.5,
  },
});
