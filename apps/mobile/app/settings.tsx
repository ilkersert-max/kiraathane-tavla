import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import type { ComponentProps } from "react";
import { useCallback, useState } from "react";
import { ScrollView, StyleSheet, Switch, Text, View } from "react-native";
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
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Ayarlar</Text>
        <View style={styles.card}>
          {ROWS.map((row, i) => (
            <View
              key={row.key}
              style={[styles.row, i > 0 && styles.rowBorder]}
            >
              <View style={styles.rowIcon}>
                <MaterialCommunityIcons
                  name={row.icon}
                  size={22}
                  color={colors.onPrimary}
                  accessible={false}
                />
              </View>
              <View style={styles.rowText}>
                <Text style={styles.rowTitle}>{row.title}</Text>
                <Text style={styles.rowSubtitle}>{row.subtitle}</Text>
              </View>
              <Switch
                value={settings[row.key]}
                onValueChange={(v) => toggle(row.key, v)}
                trackColor={{ false: "#B9B9B2", true: colors.accent }}
                thumbColor="#FFFFFF"
                accessibilityLabel={row.title}
              />
            </View>
          ))}
        </View>
        <Text style={styles.statsTitle}>Zar İstatistiği</Text>
        <View style={styles.card}>
          {history.length === 0 ? (
            <Text style={styles.emptyText}>
              Henüz zar atılmadı. Bir maçta attığın zarlar burada görünür.
            </Text>
          ) : (
            <>
              <Text style={styles.statsSummary}>
                {`${totalRolls} atış, ${doublesCount} düşeş`}
              </Text>
              {counts.map((c, i) => (
                <View key={i} style={styles.statRowDice}>
                  <View style={styles.dieBadge}>
                    <Text style={styles.dieBadgeText}>{i + 1}</Text>
                  </View>
                  <View style={styles.barTrack}>
                    <View
                      style={[
                        styles.barFill,
                        { width: `${Math.round((c / maxCount) * 100)}%` },
                      ]}
                    />
                  </View>
                  <Text style={styles.statCount}>{c}</Text>
                </View>
              ))}
            </>
          )}
        </View>
        <Text style={styles.hint}>
          Ayarlar bu cihazda saklanır ve oyuna anında yansır.
        </Text>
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
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    gap: spacing.md,
  },
  rowBorder: { borderTopWidth: 1, borderTopColor: colors.panelLight },
  rowText: { flex: 1, gap: 2 },
  rowIcon: {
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
  rowTitle: {
    color: colors.cream,
    fontSize: 16,
    fontFamily: fonts.bodyBold,
  },
  rowSubtitle: {
    color: colors.creamDim,
    fontSize: 13,
    lineHeight: 18,
    fontFamily: fonts.body,
  },
  hint: {
    color: colors.creamDim,
    fontSize: 13,
    fontFamily: fonts.body,
  },
  statsTitle: {
    color: colors.cream,
    fontSize: 18,
    fontFamily: fonts.heading,
    marginTop: spacing.sm,
  },
  statsSummary: {
    color: colors.creamDim,
    fontSize: 13,
    fontFamily: fonts.bodySemi,
    marginBottom: spacing.xs,
  },
  emptyText: {
    color: colors.creamDim,
    fontSize: 14,
    lineHeight: 20,
    fontFamily: fonts.body,
  },
  statRowDice: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: 3,
  },
  dieBadge: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: "#FFFEF9",
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  dieBadgeText: {
    color: "#141414",
    fontSize: 13,
    fontFamily: fonts.bodyBold,
  },
  barTrack: {
    flex: 1,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.panelLight,
    overflow: "hidden",
  },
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
});
