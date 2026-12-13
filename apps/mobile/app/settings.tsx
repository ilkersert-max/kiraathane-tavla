import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import type { ComponentProps } from "react";
import { useCallback, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  DEFAULT_SETTINGS,
  loadDiceHistory,
  loadSettings,
  saveSettings,
  type Settings,
} from "../src/settings";
import { colors, fonts, spacing } from "../src/theme";

interface RowDef {
  key: keyof Settings;
  title: string;
  subtitle: string;
  icon: ComponentProps<typeof MaterialCommunityIcons>["name"];
}

const ROWS: RowDef[] = [
  { key: "soundEnabled", title: "Ses Efektleri", subtitle: "Zar, pul ve kazanma sesleri", icon: "volume-high" },
  { key: "hapticsEnabled", title: "Titreşim", subtitle: "Dokunsal geri bildirim", icon: "vibrate" },
  { key: "showPipCount", title: "Pip Sayacı", subtitle: "Skor panelinde adım sayısını göster", icon: "numeric" },
  { key: "showValidMoves", title: "Geçerli Hamle Vurgusu", subtitle: "Gidilebilecek haneleri halka ile göster", icon: "check-circle-outline" },
];

export default function SettingsScreen() {
  const { height: windowHeight } = useWindowDimensions();
  // Kısa pencerelerde kompakt mod: tek sayfa, kaydırma yok (ana ekranla aynı düzen)
  const compact = windowHeight < 800;
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [history, setHistory] = useState<[number, number][]>([]);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      loadSettings()
        .then((s) => {
          if (alive) setSettings(s);
        })
        .catch(() => {});
      loadDiceHistory()
        .then((h) => {
          if (alive) setHistory(h);
        })
        .catch(() => {});
      return () => {
        alive = false;
      };
    }, []),
  );

  const counts = [0, 0, 0, 0, 0, 0];
  for (const pair of history) {
    for (const v of pair) counts[v - 1]!++;
  }
  const totalRolls = history.length;
  const doublesCount = history.filter((p) => p[0] === p[1]).length;
  const maxCount = Math.max(1, ...counts);

  const toggle = (key: keyof Settings, value: boolean) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
    void saveSettings({ [key]: value });
  };

  return (
    <SafeAreaView style={styles.screen} edges={["left", "right", "bottom"]}>
      <ScrollView
        contentContainerStyle={[styles.container, compact && styles.containerCompact]}
      >
        <Text style={[styles.title, compact && styles.titleCompact]}>Ayarlar</Text>
        <View style={styles.card}>
          {ROWS.map((row, i) => (
            <View
              key={row.key}
              style={[styles.row, compact && styles.rowCompact, i > 0 && styles.rowBorder]}
            >
              <View style={[styles.rowIcon, compact && styles.rowIconCompact]}>
                <MaterialCommunityIcons
                  name={row.icon}
                  size={compact ? 19 : 20}
                  color={colors.onPrimary}
                  accessible={false}
                />
              </View>
              <View style={styles.rowText}>
                <Text style={[styles.rowTitle, compact && styles.rowTitleCompact]}>
                  {row.title}
                </Text>
                <Text
                  numberOfLines={2}
                  style={[styles.rowSubtitle, compact && styles.rowSubtitleCompact]}
                >
                  {row.subtitle}
                </Text>
              </View>
              <Switch
                value={settings[row.key]}
                onValueChange={(v) => toggle(row.key, v)}
                trackColor={{ false: "#D9CBAE", true: colors.accent }}
                thumbColor="#FFFFFF"
                accessibilityLabel={row.title}
              />
            </View>
          ))}
        </View>
        <Text style={[styles.statsTitle, compact && styles.statsTitleCompact]}>
          Zar İstatistiği
        </Text>
        <View style={[styles.card, styles.statsCard, compact && styles.statsCardCompact]}>
          {history.length === 0 ? (
            <Text style={[styles.emptyText, compact && styles.emptyTextCompact]}>
              Henüz zar atılmadı. Bir maçta attığın zarlar burada görünür.
            </Text>
          ) : (
            <>
              <Text style={[styles.statsSummary, compact && styles.statsSummaryCompact]}>
                {`${totalRolls} atış, ${doublesCount} düşeş`}
              </Text>
              {counts.map((c, i) => (
                <View
                  key={i}
                  style={[styles.statRowDice, compact && styles.statRowDiceCompact]}
                >
                  <View style={[styles.dieBadge, compact && styles.dieBadgeCompact]}>
                    <Text style={[styles.dieBadgeText, compact && styles.dieBadgeTextCompact]}>
                      {i + 1}
                    </Text>
                  </View>
                  <View style={[styles.barTrack, compact && styles.barTrackCompact]}>
                    <View
                      style={[
                        styles.barFill,
                        { width: `${Math.round((c / maxCount) * 100)}%` },
                      ]}
                    />
                  </View>
                  <Text style={[styles.statCount, compact && styles.statCountCompact]}>
                    {c}
                  </Text>
                </View>
              ))}
            </>
          )}
        </View>
        {!compact ? (
          <Text style={styles.hint}>
            Ayarlar bu cihazda saklanır ve oyuna anında yansır.
          </Text>
        ) : null}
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
  card: {
    backgroundColor: colors.panel,
    borderColor: colors.border,
    borderWidth: 1.5,
    borderRadius: 16,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 10,
  },
  rowCompact: { paddingHorizontal: 12, paddingVertical: 8, gap: 8 },
  rowBorder: { borderTopWidth: 1, borderTopColor: colors.border },
  rowText: { flex: 1, gap: 2 },
  rowIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.gold,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  rowIconCompact: { width: 34, height: 34, borderRadius: 17 },
  rowTitle: {
    color: colors.cream,
    fontSize: 15,
    fontFamily: fonts.bodyBold,
  },
  rowTitleCompact: { fontSize: 14 },
  rowSubtitle: {
    color: colors.creamDim,
    fontSize: 13,
    lineHeight: 17,
    fontFamily: fonts.body,
  },
  rowSubtitleCompact: { fontSize: 12, lineHeight: 16 },
  hint: {
    color: colors.creamDim,
    fontSize: 12,
    fontFamily: fonts.body,
  },
  statsTitle: {
    color: colors.cream,
    fontSize: 15,
    fontFamily: fonts.heading,
    marginTop: 4,
  },
  statsTitleCompact: { fontSize: 14, marginTop: 2 },
  statsCard: { padding: 12 },
  statsCardCompact: { padding: 10 },
  statsSummary: {
    color: colors.creamDim,
    fontSize: 13,
    fontFamily: fonts.bodySemi,
    marginBottom: 6,
  },
  statsSummaryCompact: { fontSize: 12, marginBottom: 4 },
  emptyText: {
    color: colors.creamDim,
    fontSize: 13,
    lineHeight: 18,
    fontFamily: fonts.body,
  },
  emptyTextCompact: { fontSize: 12, lineHeight: 16 },
  statRowDice: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: 2,
  },
  statRowDiceCompact: { paddingVertical: 1 },
  dieBadge: {
    width: 26,
    height: 26,
    borderRadius: 8,
    backgroundColor: "#FFFEF9",
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  dieBadgeCompact: { width: 24, height: 24, borderRadius: 7 },
  dieBadgeText: {
    color: "#141414",
    fontSize: 13,
    fontFamily: fonts.bodyBold,
  },
  dieBadgeTextCompact: { fontSize: 12 },
  barTrack: {
    flex: 1,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.panelLight,
    overflow: "hidden",
  },
  barTrackCompact: { height: 7 },
  barFill: {
    height: "100%",
    borderRadius: 4,
    backgroundColor: colors.goldBright,
  },
  statCount: {
    color: colors.cream,
    fontSize: 13,
    fontFamily: fonts.bodyBold,
    fontVariant: ["tabular-nums"],
    width: 36,
    textAlign: "right",
  },
  statCountCompact: { fontSize: 12, width: 32 },
});
