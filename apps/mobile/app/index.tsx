import { MaterialCommunityIcons } from "@expo/vector-icons";
import Animated, { FadeInDown } from "react-native-reanimated";
import { router, type Href } from "expo-router";
import { useState, type ComponentProps } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { createInitialBoard, type Difficulty } from "@tavla/engine";
import { TavlaBoard } from "../components/TavlaBoard";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "../src/AuthContext";
import { colors, fonts, iconSize, spacing } from "../src/theme";

type IconName = ComponentProps<typeof MaterialCommunityIcons>["name"];

function Segmented({
  options,
  value,
  onPick,
}: {
  options: { value: string; label: string }[];
  value: string;
  onPick: (v: string) => void;
}) {
  return (
    <View style={styles.segRow}>
      {options.map((opt) => (
        <Pressable
          key={opt.value}
          onPress={() => onPick(opt.value)}
          accessibilityRole="button"
          accessibilityState={{ selected: value === opt.value }}
          style={({ pressed }) => [
            styles.segButton,
            value === opt.value && styles.segButtonActive,
            pressed && styles.pressed,
          ]}
        >
          <Text
            style={[
              styles.segText,
              value === opt.value && styles.segTextActive,
            ]}
          >
            {opt.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

function MenuButton({
  title,
  subtitle,
  onPress,
  disabled,
  primary,
  icon,
}: {
  title: string;
  subtitle?: string;
  onPress?: () => void;
  disabled?: boolean;
  primary?: boolean;
  icon?: IconName;
}) {
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [
        styles.button,
        primary ? styles.buttonPrimary : styles.buttonNormal,
        disabled && styles.buttonDisabled,
        pressed && !disabled && styles.buttonPressed,
      ]}
    >
      {icon ? (
        <MaterialCommunityIcons
          name={icon}
          size={iconSize.md}
          color={primary ? colors.onPrimary : colors.goldBright}
          accessible={false}
          style={styles.buttonIcon}
        />
      ) : null}
      <View style={styles.buttonTextWrap}>
        <Text style={[styles.buttonTitle, primary && styles.buttonTitlePrimary]}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={[styles.buttonSubtitle, primary && styles.buttonSubtitlePrimary]}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {!disabled ? (
        <MaterialCommunityIcons
          name="chevron-right"
          size={iconSize.md}
          color={primary ? colors.onPrimary : colors.creamDim}
          accessible={false}
        />
      ) : null}
      {disabled ? <Text style={styles.badge}>Yakında</Text> : null}
    </Pressable>
  );
}

export default function HomeScreen() {
  const { user, stats, continueAsGuest, logout, loading } = useAuth();
  const { width: windowWidth } = useWindowDimensions();
  const initialBoard = createInitialBoard();
  const level =
    stats.won >= 25
      ? "Üstat"
      : stats.won >= 10
        ? "Usta"
        : stats.won >= 3
          ? "Oyuncu"
          : "Çaylak";
  const [difficulty, setDifficulty] = useState<Difficulty>("medium");
  const [points, setPoints] = useState(3);

  const playBot = () => {
    router.push(`/game?difficulty=${difficulty}&points=${points}` as Href);
  };

  return (
    <SafeAreaView style={styles.screen} edges={["left", "right", "bottom"]}>
      {/* Bulanık tahta silüeti arka planı */}
      <View pointerEvents="none" style={styles.bgBoard}>
        <View style={styles.bgBoardInner}>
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
      <Animated.ScrollView
        entering={FadeInDown.duration(550)}
        contentContainerStyle={styles.container}
      >
        <View style={styles.logoWrap}>
          <View style={styles.logoBadge}>
            <MaterialCommunityIcons
              name="dice-multiple"
              size={26}
              color={colors.onPrimary}
              accessible={false}
            />
          </View>
          <Text style={styles.logo}>TAVLA</Text>
        </View>
        <Text style={styles.tagline}>Her zarında heyecan, her hamlede strateji</Text>

        {loading ? (
          <Text style={styles.info}>Yükleniyor…</Text>
        ) : user ? (
          <View style={styles.profileCard}>
            <View style={styles.profileRow}>
              <View style={styles.profileAvatar}>
                <MaterialCommunityIcons
                  name={user.guest ? "account-outline" : "account"}
                  size={26}
                  color={colors.onPrimary}
                  accessible={false}
                />
              </View>
              <View style={styles.profileTexts}>
                <Text style={styles.profileName}>{user.displayName}</Text>
                <Text style={styles.profileStats}>
                  {user.guest ? "Misafir hesabı" : user.email}
                </Text>
              </View>
              <Pressable
                onPress={() => void logout()}
                hitSlop={10}
                style={styles.logoutBtn}
                accessibilityLabel="Çıkış yap"
              >
                <MaterialCommunityIcons
                  name="logout"
                  size={22}
                  color={colors.creamDim}
                />
              </Pressable>
            </View>
            <View style={styles.statRow}>
              <View style={styles.statBox}>
                <Text style={styles.statValue}>{stats.played}</Text>
                <Text style={styles.statLabel}>Maç</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statValue}>{stats.won}</Text>
                <Text style={styles.statLabel}>Galibiyet</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statValue}>{stats.lost}</Text>
                <Text style={styles.statLabel}>Yenilgi</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.levelValue}>{level}</Text>
                <Text style={styles.statLabel}>Seviye</Text>
              </View>
            </View>
          </View>
        ) : (
          <View style={styles.profileCard}>
            <Text style={styles.profileStats}>
              Skorların ve maç geçmişin için giriş yap ya da misafir devam et.
            </Text>
          </View>
        )}

        <View style={styles.optionsCard}>
          <Text style={styles.optionsTitle}>Maç Ayarları</Text>
          <Text style={styles.optionsLabel}>Bot zorluğu</Text>
          <Segmented
            options={[
              { value: "easy", label: "Kolay" },
              { value: "medium", label: "Orta" },
              { value: "hard", label: "Zor" },
            ]}
            value={difficulty}
            onPick={(v) => setDifficulty(v as Difficulty)}
          />
          <Text style={styles.optionsLabel}>Maç uzunluğu</Text>
          <Segmented
            options={[1, 3, 5, 7].map((p) => ({
              value: String(p),
              label: `${p} puan`,
            }))}
            value={String(points)}
            onPick={(v) => setPoints(Number(v))}
          />
        </View>

        <MenuButton title="Hızlı Oyun" subtitle="Bota karşı, seçiminle anında başla" onPress={playBot} primary icon="robot-outline" />
        <MenuButton
          title="İki Kişilik"
          subtitle="Aynı cihazda karşılıklı oyna"
          onPress={() => router.push(`/game?mode=local&points=${points}` as Href)}
          icon="account-group"
        />
        <MenuButton
          title="Usta Pozisyonları"
          subtitle="Kritik pozisyonlar ve bulmacalar"
          onPress={() => router.push("/puzzles" as Href)}
          icon="puzzle-outline"
        />
        <MenuButton title="Çevrimiçi Maç" subtitle="Eşleştirme + Elo (yakında Firebase)" disabled icon="earth" />

        {!user ? (
          <>
            <MenuButton
              title="Giriş Yap / Kayıt Ol"
              subtitle="E-posta ve şifre ile"
              onPress={() => router.push("/auth" as Href)}
              icon="login"
            />
            <MenuButton
              title="Misafir Devam Et"
              onPress={() => void continueAsGuest()}
              icon="account-outline"
            />
          </>
        ) : null}

        <MenuButton
          title="Ayarlar"
          subtitle="Ses, titreşim ve görünüm"
          onPress={() => router.push("/settings" as Href)}
          icon="cog-outline"
        />

        <Text style={styles.footer}>
          Tavla v0.1.0. Çevrimiçi modlar yakında geliyor.
        </Text>
      </Animated.ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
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
    opacity: 0.16,
    transform: [{ scale: 1.15 }, { translateY: -24 }],
  },
  container: {
    padding: spacing.lg,
    gap: spacing.md,
    alignItems: "stretch",
  },
  logoWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  logo: {
    fontSize: 36,
    fontFamily: fonts.heading,
    letterSpacing: 2,
    color: colors.goldBright,
  },
  tagline: {
    color: colors.creamDim,
    fontSize: 16,
    lineHeight: 24,
    fontFamily: fonts.body,
    marginBottom: spacing.md,
  },
  info: { color: colors.creamDim, fontFamily: fonts.body },
  profileCard: {
    backgroundColor: colors.panel,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 14,
    padding: spacing.md,
    gap: spacing.xs,
  },
  profileName: {
    color: colors.cream,
    fontSize: 18,
    fontFamily: fonts.bodyBold,
  },
  profileStats: { color: colors.creamDim, fontSize: 14, fontFamily: fonts.body },
  button: {
    borderRadius: 999,
    padding: spacing.md,
    borderWidth: 1,
    position: "relative",
    flexDirection: "row",
    alignItems: "center",
    minHeight: 60,
  },
  buttonIcon: { marginRight: spacing.md },
  buttonTextWrap: { flex: 1 },
  buttonPrimary: { backgroundColor: colors.gold, borderColor: colors.goldBright },
  buttonNormal: {
    backgroundColor: colors.panel,
    borderColor: colors.border,
  },
  buttonDisabled: { opacity: 0.5 },
  buttonPressed: { opacity: 0.8 },
  buttonTitle: {
    color: colors.cream,
    fontSize: 18,
    fontFamily: fonts.heading,
  },
  buttonTitlePrimary: { color: colors.onPrimary },
  buttonSubtitle: {
    color: colors.creamDim,
    fontSize: 14,
    lineHeight: 20,
    fontFamily: fonts.body,
    marginTop: 2,
  },
  buttonSubtitlePrimary: { color: "rgba(26,18,6,0.75)" },
  badge: {
    position: "absolute",
    right: spacing.md,
    top: spacing.md,
    color: colors.goldBright,
    fontWeight: "800",
    fontSize: 12,
    textTransform: "uppercase",
  },
  footer: {
    color: colors.creamDim,
    fontSize: 13,
    lineHeight: 19,
    fontFamily: fonts.body,
    marginTop: spacing.sm,
    textAlign: "center",
  },
  logoBadge: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: colors.gold,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
    transform: [{ rotate: "-6deg" }],
  },
  profileRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  profileAvatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.gold,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  profileTexts: { flex: 1, gap: 2 },
  logoutBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  statRow: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.sm },
  statBox: {
    flex: 1,
    backgroundColor: colors.panelLight,
    borderRadius: 12,
    paddingVertical: spacing.sm,
    alignItems: "center",
    gap: 1,
  },
  statValue: {
    color: colors.cream,
    fontSize: 18,
    fontFamily: fonts.heading,
    fontVariant: ["tabular-nums"],
  },
  levelValue: {
    color: colors.goldBright,
    fontSize: 15,
    fontFamily: fonts.heading,
  },
  statLabel: {
    color: colors.creamDim,
    fontSize: 11,
    fontFamily: fonts.bodySemi,
  },
  optionsCard: {
    backgroundColor: colors.panel,
    borderColor: colors.border,
    borderWidth: 1.5,
    borderRadius: 16,
    padding: spacing.md,
    gap: spacing.xs,
  },
  optionsTitle: {
    color: colors.cream,
    fontSize: 16,
    fontFamily: fonts.heading,
    marginBottom: spacing.xs,
  },
  optionsLabel: {
    color: colors.creamDim,
    fontSize: 13,
    fontFamily: fonts.bodyBold,
    marginTop: spacing.xs,
  },
  segRow: { flexDirection: "row", gap: spacing.sm },
  segButton: {
    flex: 1,
    minHeight: 48,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bgDeep,
    paddingVertical: spacing.sm,
  },
  segButtonActive: { backgroundColor: colors.gold, borderColor: colors.gold },
  segText: { color: colors.cream, fontFamily: fonts.bodyBold, fontSize: 14 },
  segTextActive: { color: colors.onPrimary },
  pressed: { opacity: 0.85, transform: [{ scale: 0.97 }] },
});
