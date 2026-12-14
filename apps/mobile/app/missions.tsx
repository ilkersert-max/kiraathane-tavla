import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router, type Href } from "expo-router";
import {
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { dailyXpBudget } from "@tavla/engine";
import { useMissions } from "../src/missions";
import { useTheme, useThemedStyles } from "../src/ThemeContext";
import {
  Chip,
  GhostButton,
  Hairline,
  Meter,
  PrimaryButton,
  SectionLabel,
} from "../src/ui";
import { fonts, type Palette } from "../src/theme";

const MONTHS = [
  "Ocak",
  "Şubat",
  "Mart",
  "Nisan",
  "Mayıs",
  "Haziran",
  "Temmuz",
  "Ağustos",
  "Eylül",
  "Ekim",
  "Kasım",
  "Aralık",
];

function formatDateKey(key: string): string {
  const [y, m, d] = key.split("-").map(Number);
  if (!y || !m || !d) return key;
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

function formatXp(value: number): string {
  return value.toLocaleString("tr-TR");
}

export default function MissionsScreen() {
  const { height: windowHeight } = useWindowDimensions();
  const compact = windowHeight < 800;
  const data = useMissions();
  const { colors } = useTheme();
  const styles = useThemedStyles(missionStyles);
  const budget = data ? dailyXpBudget(data.daily) : 0;

  return (
    <SafeAreaView
      testID="missions-screen"
      style={styles.screen}
      edges={["left", "right", "bottom"]}
    >
      <ScrollView
        contentContainerStyle={[styles.container, compact && styles.containerCompact]}
        showsVerticalScrollIndicator={false}
      >
        {/* Künye */}
        <View style={styles.head}>
          <View style={styles.headMain}>
            <View style={styles.eyebrowRow}>
              <View style={styles.eyebrowTick} />
              <Text style={styles.eyebrow}>Günlük Ustalık</Text>
            </View>
            <Text style={[styles.title, compact && styles.titleCompact]}>Görevler</Text>
          </View>
          <Text style={styles.date}>{data ? formatDateKey(data.dateKey) : "…"}</Text>
        </View>
        <Hairline strong />

        {data ? (
          <>
            {/* Seviye */}
            <View style={[styles.levelCard, compact && styles.levelCardCompact]}>
              <View style={styles.levelRow}>
                <View style={styles.levelGutter}>
                  <Text style={[styles.levelNumber, compact && styles.levelNumberCompact]}>
                    {data.level.level}
                  </Text>
                  <Text style={styles.levelTag}>Seviye</Text>
                </View>
                <View style={styles.levelMain}>
                  <View style={styles.levelTopRow}>
                    <Text style={[styles.rank, compact && styles.rankCompact]}>
                      {data.level.rank}
                    </Text>
                    <Chip label={`BUGÜN +${formatXp(data.earnedToday)} XP`} tone="brass" />
                  </View>
                  <Meter
                    percent={data.level.percent}
                    height={5}
                    tone={data.allDone ? "success" : "brass"}
                  />
                  <View style={styles.levelFootRow}>
                    <Text style={styles.levelHint}>
                      {`${formatXp(data.totalXp)} XP · sonraki seviyeye ${formatXp(data.level.toNext)} XP`}
                    </Text>
                    <Text style={styles.levelPercent}>{`${data.level.percent}%`}</Text>
                  </View>
                </View>
              </View>
            </View>

            <SectionLabel right={`${data.completedCount}/${data.missions.length} · ${budget} XP`}>
              Bugün
            </SectionLabel>

            <View style={styles.list}>
              {data.missions.map((mission, index) => (
                <View key={mission.id}>
                  {index > 0 ? <Hairline /> : null}
                  <View style={[styles.missionRow, compact && styles.missionRowCompact]}>
                    <View style={styles.indexGutter}>
                      <Text style={[styles.index, compact && styles.indexCompact]}>
                        {String(index + 1).padStart(2, "0")}
                      </Text>
                    </View>
                    <View style={styles.missionMain}>
                      <View style={styles.missionTopRow}>
                        <Text
                          style={[
                            styles.missionTitle,
                            compact && styles.missionTitleCompact,
                            mission.done && styles.missionTitleDone,
                          ]}
                        >
                          {mission.title}
                        </Text>
                        <Chip
                          label={mission.done ? "TAMAM" : `+${mission.xp} XP`}
                          tone={mission.done ? "success" : "brass"}
                        />
                      </View>
                      <Text
                        numberOfLines={1}
                        style={[styles.missionDetail, compact && styles.missionDetailCompact]}
                      >
                        {mission.detail}
                      </Text>
                      <View style={styles.meterRow}>
                        <Meter
                          percent={mission.percent}
                          height={3}
                          tone={mission.done ? "success" : "brass"}
                        />
                        <Text style={styles.meterValue}>
                          {`${mission.value}/${mission.target}`}
                        </Text>
                      </View>
                    </View>
                  </View>
                </View>
              ))}
            </View>

            {/* Gün bonusu */}
            <View style={[styles.bonusRow, compact && styles.bonusRowCompact]}>
              <MaterialCommunityIcons
                name={data.bonusEarned ? "check-decagram" : "gift-outline"}
                size={18}
                color={data.bonusEarned ? colors.success : colors.goldBright}
                accessible={false}
              />
              <View style={styles.bonusTexts}>
                <Text style={styles.bonusTitle}>
                  {data.bonusEarned ? "Gün tamamlandı" : "Günü tamamla"}
                </Text>
                <Text style={styles.bonusDetail}>
                  Üç görevin hepsini bitir, bonus XP kazan.
                </Text>
              </View>
              <Text style={styles.bonusXp}>{`+${data.daily.bonusXp} XP`}</Text>
            </View>

            <View style={styles.ctaRow}>
              <View style={styles.ctaCell}>
                <PrimaryButton
                  title="Hızlı Oyun"
                  subtitle="Orta bot · 3 puan"
                  icon="dice-multiple-outline"
                  compact
                  onPress={() =>
                    router.push("/game?difficulty=medium&points=3" as Href)
                  }
                />
              </View>
              <View style={styles.ctaCell}>
                <GhostButton
                  title="Pozisyonlar"
                  icon="puzzle-outline"
                  compact
                  onPress={() => router.push("/puzzles" as Href)}
                />
              </View>
            </View>

            <Text style={styles.hint}>
              Görevler gece yarısı yenilenir. Gün içindeki ilerlemen bu cihazda saklanır.
            </Text>
          </>
        ) : (
          <Text style={styles.hint}>Görevler hazırlanıyor…</Text>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const missionStyles = (colors: Palette) =>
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
    date: {
      color: colors.creamDim,
      fontFamily: fonts.bodySemi,
      fontSize: 11,
      fontVariant: ["tabular-nums"],
      paddingBottom: 4,
    },
    levelCard: { paddingVertical: 8 },
    levelCardCompact: { paddingVertical: 4 },
    levelRow: { flexDirection: "row", alignItems: "center", gap: 14 },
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
      fontSize: 44,
      lineHeight: 48,
      fontVariant: ["tabular-nums"],
    },
    levelNumberCompact: { fontSize: 34, lineHeight: 38 },
    levelTag: {
      color: colors.goldBright,
      fontFamily: fonts.bodyBold,
      fontSize: 8,
      letterSpacing: 1.6,
      textTransform: "uppercase",
      paddingBottom: 7,
    },
    levelMain: { flex: 1, gap: 5 },
    levelTopRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 8,
    },
    rank: {
      color: colors.cream,
      fontFamily: fonts.heading,
      fontSize: 22,
      lineHeight: 24,
    },
    rankCompact: { fontSize: 18, lineHeight: 20 },
    levelFootRow: {
      flexDirection: "row",
      alignItems: "baseline",
      justifyContent: "space-between",
      gap: 8,
    },
    levelHint: {
      color: colors.creamDim,
      fontFamily: fonts.bodyMedium,
      fontSize: 10,
      fontVariant: ["tabular-nums"],
      flexShrink: 1,
    },
    levelPercent: {
      color: colors.goldBright,
      fontFamily: fonts.bodyBold,
      fontSize: 10,
      fontVariant: ["tabular-nums"],
    },
    list: { gap: 0 },
    missionRow: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 12,
      paddingVertical: 12,
    },
    missionRowCompact: { paddingVertical: 8, gap: 10 },
    indexGutter: { width: 28, paddingTop: 1 },
    index: {
      color: colors.goldBright,
      fontFamily: fonts.heading,
      fontSize: 22,
      lineHeight: 24,
      fontVariant: ["tabular-nums"],
    },
    indexCompact: { fontSize: 18, lineHeight: 20 },
    missionMain: { flex: 1, gap: 3 },
    missionTopRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 8,
    },
    missionTitle: {
      flexShrink: 1,
      color: colors.cream,
      fontFamily: fonts.bodySemi,
      fontSize: 14,
    },
    missionTitleCompact: { fontSize: 13 },
    missionTitleDone: { color: colors.success },
    missionDetail: {
      color: colors.creamDim,
      fontFamily: fonts.body,
      fontSize: 11.5,
    },
    missionDetailCompact: { fontSize: 11 },
    meterRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      marginTop: 2,
    },
    meterValue: {
      color: colors.creamDim,
      fontFamily: fonts.bodyBold,
      fontSize: 10,
      fontVariant: ["tabular-nums"],
      width: 34,
      textAlign: "right",
    },
    bonusRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      borderTopWidth: 1,
      borderTopColor: colors.hairline,
      paddingTop: 12,
    },
    bonusRowCompact: { paddingTop: 8, gap: 8 },
    bonusTexts: { flex: 1, gap: 1 },
    bonusTitle: {
      color: colors.cream,
      fontFamily: fonts.bodySemi,
      fontSize: 13,
    },
    bonusDetail: {
      color: colors.creamDim,
      fontFamily: fonts.body,
      fontSize: 11,
    },
    bonusXp: {
      color: colors.goldBright,
      fontFamily: fonts.bodyBold,
      fontSize: 12,
      fontVariant: ["tabular-nums"],
    },
    ctaRow: { flexDirection: "row", gap: 8, alignItems: "stretch" },
    ctaCell: { flex: 1 },
    hint: {
      color: colors.creamDim,
      fontFamily: fonts.body,
      fontSize: 10.5,
      lineHeight: 15,
      textAlign: "center",
    },
  });
