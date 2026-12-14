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
import { useTheme, useThemedStyles } from "../src/ThemeContext";
import { Hairline, SectionLabel, UnderlineTabs } from "../src/ui";
import { fonts, type Palette } from "../src/theme";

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

const THEME_OPTIONS = [
  { value: "day", label: "Gündüz" },
  { value: "club", label: "Kulüp" },
];

export default function SettingsScreen() {
  const { height: windowHeight } = useWindowDimensions();
  // Kısa pencerelerde kompakt mod: tek sayfa, kaydırma yok (ana ekranla aynı düzen)
  const compact = windowHeight < 800;
  const { colors, mode, setMode } = useTheme();
  const styles = useThemedStyles(settingsStyles);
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
    <SafeAreaView
      testID="settings-screen"
      style={styles.screen}
      edges={["left", "right", "bottom"]}
    >
      <ScrollView
        contentContainerStyle={[styles.container, compact && styles.containerCompact]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.head}>
          <View style={styles.headMain}>
            <View style={styles.eyebrowRow}>
              <View style={styles.eyebrowTick} />
              <Text style={styles.eyebrow}>Tercihler</Text>
            </View>
            <Text style={[styles.title, compact && styles.titleCompact]}>Ayarlar</Text>
          </View>
          <Text style={styles.headMeta}>Bu cihaz</Text>
        </View>
        <Hairline strong />

        {/* Görünüm */}
        <View style={[styles.appearance, compact && styles.appearanceCompact]}>
          <SectionLabel right={mode === "day" ? "Krem" : "Ceviz"}>Görünüm</SectionLabel>
          <UnderlineTabs
            groupLabel="Tema"
            options={THEME_OPTIONS}
            value={mode}
            onChange={(value) => setMode(value === "club" ? "club" : "day")}
            compact={compact}
          />
        </View>

        {/* Oyun */}
        <SectionLabel>Oyun</SectionLabel>
        <View style={styles.rows}>
          {ROWS.map((row, i) => (
            <View key={row.key}>
              {i > 0 ? <Hairline /> : null}
              <View style={[styles.row, compact && styles.rowCompact]}>
                <MaterialCommunityIcons
                  name={row.icon}
                  size={compact ? 17 : 18}
                  color={colors.goldBright}
                  accessible={false}
                />
                <View style={styles.rowText}>
                  <Text style={[styles.rowTitle, compact && styles.rowTitleCompact]}>
                    {row.title}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={[styles.rowSubtitle, compact && styles.rowSubtitleCompact]}
                  >
                    {row.subtitle}
                  </Text>
                </View>
                <Switch
                  value={settings[row.key]}
                  onValueChange={(v) => toggle(row.key, v)}
                  trackColor={{ false: colors.bgDeep, true: colors.gold }}
                  thumbColor={mode === "day" ? "#FFFFFF" : colors.cream}
                  ios_backgroundColor={colors.bgDeep}
                  accessibilityLabel={row.title}
                />
              </View>
            </View>
          ))}
        </View>

        {/* Zar istatistiği */}
        <SectionLabel right={`${totalRolls} atış`}>Zar İstatistiği</SectionLabel>
        <View style={[styles.stats, compact && styles.statsCompact]}>
          {history.length === 0 ? (
            <Text style={styles.emptyText}>
              Henüz zar atılmadı. Bir maçta attığın zarlar burada görünür.
            </Text>
          ) : (
            <>
              <Text style={styles.statsSummary}>
                {`${totalRolls} atış · ${doublesCount} düşeş · en sık ${counts.indexOf(Math.max(...counts)) + 1}`}
              </Text>
              {counts.map((c, i) => (
                <View key={i} style={styles.statRowDice}>
                  <Text style={styles.dieValue}>{i + 1}</Text>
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

const settingsStyles = (colors: Palette) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.bg },
    container: {
      paddingTop: 16,
      paddingBottom: 18,
      paddingHorizontal: 22,
      gap: 9,
      width: "100%",
      maxWidth: 620,
      alignSelf: "center",
    },
    containerCompact: { paddingTop: 10, paddingBottom: 10, gap: 6 },
    head: {
      flexDirection: "row",
      alignItems: "flex-end",
      justifyContent: "space-between",
      gap: 12,
    },
    headMain: { gap: 3 },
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
      fontSize: 34,
      lineHeight: 36,
      letterSpacing: 0.3,
    },
    titleCompact: { fontSize: 26, lineHeight: 28 },
    headMeta: {
      color: colors.creamDim,
      fontFamily: fonts.bodySemi,
      fontSize: 10,
      letterSpacing: 0.8,
      textTransform: "uppercase",
      paddingBottom: 4,
    },
    appearance: { gap: 2 },
    appearanceCompact: { gap: 0 },
    rows: { gap: 0 },
    row: {
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: 10,
      gap: 12,
      minHeight: 52,
    },
    rowCompact: { paddingVertical: 7, gap: 10, minHeight: 44 },
    rowText: { flex: 1, gap: 1 },
    rowTitle: {
      color: colors.cream,
      fontFamily: fonts.bodySemi,
      fontSize: 14,
    },
    rowTitleCompact: { fontSize: 13 },
    rowSubtitle: {
      color: colors.creamDim,
      fontFamily: fonts.body,
      fontSize: 11.5,
    },
    rowSubtitleCompact: { fontSize: 11 },
    stats: { gap: 4 },
    statsCompact: { gap: 2 },
    statsSummary: {
      color: colors.creamDim,
      fontFamily: fonts.bodySemi,
      fontSize: 11,
      marginBottom: 2,
    },
    emptyText: {
      color: colors.creamDim,
      fontFamily: fonts.body,
      fontSize: 12,
      lineHeight: 17,
    },
    statRowDice: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      paddingVertical: 1,
    },
    dieValue: {
      width: 12,
      color: colors.cream,
      fontFamily: fonts.heading,
      fontSize: 14,
      fontVariant: ["tabular-nums"],
      textAlign: "center",
    },
    barTrack: {
      flex: 1,
      height: 3,
      borderRadius: 2,
      backgroundColor: colors.bgDeep,
      overflow: "hidden",
    },
    barFill: {
      height: "100%",
      borderRadius: 2,
      backgroundColor: colors.gold,
    },
    statCount: {
      color: colors.creamDim,
      fontFamily: fonts.bodyBold,
      fontSize: 10,
      fontVariant: ["tabular-nums"],
      width: 28,
      textAlign: "right",
    },
    hint: {
      color: colors.creamDim,
      fontFamily: fonts.body,
      fontSize: 10.5,
      lineHeight: 15,
      textAlign: "center",
    },
  });
