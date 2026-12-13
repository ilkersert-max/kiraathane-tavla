import { router, type Href } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { SCENARIOS } from "@tavla/engine";
import { colors, fonts, iconSize, spacing } from "../src/theme";

const SCENARIO_ICONS = ["anchor", "timer-sand", "flash"] as const;

export default function PuzzlesScreen() {
  const now = new Date();
  const dayOfYear = Math.floor(
    (now.getTime() - new Date(now.getFullYear(), 0, 0).getTime()) / 86400000,
  );
  const featured = SCENARIOS[dayOfYear % SCENARIOS.length]!;
  return (
    <SafeAreaView style={styles.screen} edges={["left", "right", "bottom"]}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Usta Pozisyonları</Text>
        <Text style={styles.subtitle}>
          Efsane maçlardan kritik anlar. Verilen zarla en iyi hamleyi bul,
          hamlen anında puanlanır.
        </Text>
        <View style={[styles.card, styles.featuredCard]}>
          <View style={styles.featuredBadge}>
            <Text style={styles.featuredBadgeText}>Günün Bulmacası</Text>
          </View>
          <Text style={styles.cardTitle}>{featured.title}</Text>
          <Text style={styles.cardText}>{featured.objective}</Text>
          <Pressable
            style={({ pressed }) => [
              styles.button,
              pressed && styles.pressed,
            ]}
            onPress={() =>
              router.push(
                `/game?mode=scenario&scenario=${featured.id}` as Href,
              )
            }
          >
            <Text style={styles.buttonText}>Çözmeye Başla</Text>
          </Pressable>
        </View>
        {SCENARIOS.map((s, i) => (
          <View key={s.id} style={styles.card}>
            <View style={styles.cardRow}>
              <View style={styles.cardIcon}>
                <MaterialCommunityIcons
                  name={SCENARIO_ICONS[i % SCENARIO_ICONS.length]!}
                  size={iconSize.md}
                  color={colors.onPrimary}
                  accessible={false}
                />
              </View>
              <View style={styles.cardTexts}>
                <Text style={styles.cardTitle}>{s.title}</Text>
                <Text style={styles.cardText}>{s.objective}</Text>
              </View>
            </View>
            <Pressable
              style={({ pressed }) => [
                styles.button,
                pressed && styles.pressed,
              ]}
              onPress={() =>
                router.push(`/game?mode=scenario&scenario=${s.id}` as Href)
              }
            >
              <Text style={styles.buttonText}>Çözmeye Başla</Text>
            </Pressable>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  container: { padding: spacing.lg, gap: spacing.md },
  title: {
    fontSize: 26,
    fontFamily: fonts.heading,
    color: colors.cream,
  },
  subtitle: {
    color: colors.creamDim,
    fontSize: 15,
    lineHeight: 22,
    fontFamily: fonts.body,
    marginBottom: spacing.sm,
  },
  card: {
    backgroundColor: colors.panel,
    borderColor: colors.border,
    borderWidth: 1.5,
    borderRadius: 16,
    padding: spacing.md,
    gap: spacing.sm,
  },
  cardRow: { flexDirection: "row", gap: spacing.md, alignItems: "flex-start" },
  cardIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.gold,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  cardTexts: { flex: 1, gap: spacing.xs },
  cardTitle: {
    color: colors.cream,
    fontSize: 18,
    fontFamily: fonts.bodyBold,
  },
  cardText: {
    color: colors.creamDim,
    fontSize: 14,
    lineHeight: 20,
    fontFamily: fonts.body,
  },
  button: {
    backgroundColor: colors.gold,
    borderRadius: 999,
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    marginTop: spacing.xs,
  },
  buttonText: {
    color: colors.onPrimary,
    fontFamily: fonts.heading,
    fontSize: 15,
  },
  pressed: { opacity: 0.85, transform: [{ scale: 0.97 }] },
  featuredCard: { borderColor: colors.goldBright, borderWidth: 2 },
  featuredBadge: {
    alignSelf: "flex-start",
    backgroundColor: colors.gold,
    borderRadius: 999,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
  },
  featuredBadgeText: {
    color: colors.onPrimary,
    fontSize: 11,
    fontFamily: fonts.heading,
    letterSpacing: 0.5,
  },
});
