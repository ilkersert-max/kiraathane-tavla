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
  compact = false,
}: {
  options: { value: string; label: string }[];
  value: string;
  onPick: (v: string) => void;
  compact?: boolean;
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
            compact && styles.segButtonCompact,
            value === opt.value && styles.segButtonActive,
            pressed && styles.pressed,
          ]}
        >
          <Text
            style={[
              styles.segText,
              compact && styles.segTextCompact,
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
  compact = false,
}: {
  title: string;
  subtitle?: string;
  onPress?: () => void;
  disabled?: boolean;
  primary?: boolean;
  icon?: IconName;
  compact?: boolean;
}) {
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [
        styles.button,
        compact && styles.buttonCompact,
        primary ? styles.buttonPrimary : styles.buttonNormal,
        disabled && styles.buttonDisabled,
        pressed && !disabled && styles.buttonPressed,
      ]}
    >
      {icon ? (
        <MaterialCommunityIcons
          name={icon}
          size={compact ? 20 : iconSize.md}
          color={primary ? colors.onPrimary : colors.goldBright}
          accessible={false}
          style={styles.buttonIcon}
        />
      ) : null}
      <View style={styles.buttonTextWrap}>
        <Text
          style={[
            styles.buttonTitle,
            compact && styles.buttonTitleCompact,
            primary && styles.buttonTitlePrimary,
          ]}
        >
          {title}
        </Text>
        {subtitle && !compact ? (
          <Text style={[styles.buttonSubtitle, primary && styles.buttonSubtitlePrimary]}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {!disabled ? (
        <MaterialCommunityIcons
          name="chevron-right"
          size={compact ? 20 : iconSize.md}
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
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  // Kısa pencerelerde (örn. masaüstü tarayıcı) kompakt mod: tek sayfa, kaydırma yok
  const compact = windowHeight < 800;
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
        contentContainerStyle={[styles.container, compact && styles.containerCompact]}
      >
        <View style={[styles.logoWrap, compact && styles.logoWrapCompact]}>
          <View style={[styles.logoBadge, compact && styles.logoBadgeCompact]}>
            <MaterialCommunityIcons
              name="dice-multiple"
              size={compact ? 18 : 22}
              color={colors.onPrimary}
              accessible={false}
            />
          </View>
          <Text style={[styles.logo, compact && styles.logoCompact]}>TAVLA</Text>
        </View>
        {!compact ? (
          <Text style={styles.tagline}>Her zarında heyecan, her hamlede strateji</Text>
        ) : null}

        {loading ? (
          <Text style={styles.info}>Yükleniyor…</Text>
        ) : user ? (
          <View style={[styles.profileCard, compact && styles.profileCardCompact]}>
            <View style={styles.profileRow}>
              <View style={[styles.profileAvatar, compact && styles.profileAvatarCompact]}>
                <MaterialCommunityIcons
                  name={user.guest ? "account-outline" : "account"}
                  size={compact ? 20 : 24}
                  color={colors.onPrimary}
                  accessible={false}
                />
              </View>
              <View style={styles.profileTexts}>
                <Text style={[styles.profileName, compact && styles.profileNameCompact]}>
                  {user.displayName}
                </Text>
                <Text style={[styles.profileStats, compact && styles.profileStatsCompact]}>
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
            <View style={[styles.statRow, compact && styles.statRowCompact]}>
              <View style={[styles.statBox, compact && styles.statBoxCompact]}>
                <Text style={[styles.statValue, compact && styles.statValueCompact]}>{stats.played}</Text>
                <Text style={styles.statLabel}>Maç</Text>
              </View>
              <View style={[styles.statBox, compact && styles.statBoxCompact]}>
                <Text style={[styles.statValue, compact && styles.statValueCompact]}>{stats.won}</Text>
                <Text style={styles.statLabel}>Galibiyet</Text>
              </View>
              <View style={[styles.statBox, compact && styles.statBoxCompact]}>
                <Text style={[styles.statValue, compact && styles.statValueCompact]}>{stats.lost}</Text>
                <Text style={styles.statLabel}>Yenilgi</Text>
              </View>
              <View style={[styles.statBox, compact && styles.statBoxCompact]}>
                <Text style={[styles.levelValue, compact && styles.levelValueCompact]}>{level}</Text>
                <Text style={styles.statLabel}>Seviye</Text>
              </View>
            </View>
          </View>
        ) : (
          <View style={[styles.profileCard, compact && styles.profileCardCompact]}>
            <Text style={[styles.profileStats, compact && styles.profileStatsCompact]}>
              Skorların ve maç geçmişin için giriş yap ya da misafir devam et.
            </Text>
          </View>
        )}

        <View style={[styles.optionsCard, compact && styles.optionsCardCompact]}>
          <Text style={[styles.optionsTitle, compact && styles.optionsTitleCompact]}>
            Maç Ayarları
          </Text>
          <Text style={[styles.optionsLabel, compact && styles.optionsLabelCompact]}>
            Bot zorluğu
          </Text>
          <Segmented
            compact={compact}
            options={[
              { value: "easy", label: "Kolay" },
              { value: "medium", label: "Orta" },
              { value: "hard", label: "Zor" },
            ]}
            value={difficulty}
            onPick={(v) => setDifficulty(v as Difficulty)}
          />
          <Text style={[styles.optionsLabel, compact && styles.optionsLabelCompact]}>
            Maç uzunluğu
          </Text>
          <Segmented
            compact={compact}
            options={[1, 3, 5, 7].map((p) => ({
              value: String(p),
              label: `${p} puan`,
            }))}
            value={String(points)}
            onPick={(v) => setPoints(Number(v))}
          />
        </View>

        <MenuButton title="Hızlı Oyun" subtitle="Bota karşı, seçiminle anında başla" onPress={playBot} primary icon="robot-outline" compact={compact} />
        <MenuButton
          title="İki Kişilik"
          subtitle="Aynı cihazda karşılıklı oyna"
          onPress={() => router.push(`/game?mode=local&points=${points}` as Href)}
          icon="account-group"
          compact={compact}
        />
        <MenuButton
          title="Usta Pozisyonları"
          subtitle="Kritik pozisyonlar ve bulmacalar"
          onPress={() => router.push("/puzzles" as Href)}
          icon="puzzle-outline"
          compact={compact}
        />
        <MenuButton title="Çevrimiçi Maç" subtitle="Eşleştirme + Elo (yakında Firebase)" disabled icon="earth" compact={compact} />

        {!user ? (
          <View style={styles.guestRow}>
            <View style={styles.guestCell}>
              <MenuButton
                title="Giriş Yap"
                subtitle="E-posta ve şifre ile"
                onPress={() => router.push("/auth" as Href)}
                icon="login"
                compact={compact}
              />
            </View>
            <View style={styles.guestCell}>
              <MenuButton
                title="Misafir Devam Et"
                onPress={() => void continueAsGuest()}
                icon="account-outline"
                compact={compact}
              />
            </View>
          </View>
        ) : null}

        <MenuButton
          title="Ayarlar"
          subtitle="Ses, titreşim ve görünüm"
          onPress={() => router.push("/settings" as Href)}
          icon="cog-outline"
          compact={compact}
        />

        <Text style={[styles.footer, compact && styles.footerCompact]}>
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
    paddingTop: 16,
    paddingBottom: 12,
    paddingHorizontal: 20,
    gap: 12,
    alignItems: "stretch",
    width: "100%",
    maxWidth: 600,
    alignSelf: "center",
  },
  logoWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginTop: 6,
  },
  logo: {
    fontSize: 30,
    fontFamily: fonts.heading,
    letterSpacing: 2,
    color: colors.goldBright,
  },
  tagline: {
    color: colors.creamDim,
    fontSize: 14,
    lineHeight: 20,
    fontFamily: fonts.body,
    marginBottom: 4,
  },
  info: { color: colors.creamDim, fontFamily: fonts.body },
  profileCard: {
    backgroundColor: colors.panel,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    gap: spacing.xs,
  },
  profileName: {
    color: colors.cream,
    fontSize: 16,
    fontFamily: fonts.bodyBold,
  },
  profileStats: { color: colors.creamDim, fontSize: 13, fontFamily: fonts.body },
  button: {
    borderRadius: 999,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderWidth: 1,
    position: "relative",
    flexDirection: "row",
    alignItems: "center",
    minHeight: 52,
  },
  buttonIcon: { marginRight: 10 },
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
    fontSize: 16,
    fontFamily: fonts.heading,
  },
  buttonTitlePrimary: { color: colors.onPrimary },
  buttonSubtitle: {
    color: colors.creamDim,
    fontSize: 13,
    lineHeight: 17,
    fontFamily: fonts.body,
    marginTop: 1,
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
    fontSize: 12,
    lineHeight: 16,
    fontFamily: fonts.body,
    marginTop: 4,
    textAlign: "center",
  },
  logoBadge: {
    width: 44,
    height: 44,
    borderRadius: 12,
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
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.gold,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  profileTexts: { flex: 1, gap: 2 },
  logoutBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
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
    paddingVertical: 6,
    alignItems: "center",
    gap: 1,
  },
  statValue: {
    color: colors.cream,
    fontSize: 16,
    fontFamily: fonts.heading,
    fontVariant: ["tabular-nums"],
  },
  levelValue: {
    color: colors.goldBright,
    fontSize: 14,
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
    padding: 12,
    gap: spacing.xs,
  },
  optionsTitle: {
    color: colors.cream,
    fontSize: 15,
    fontFamily: fonts.heading,
    marginBottom: 2,
  },
  optionsLabel: {
    color: colors.creamDim,
    fontSize: 12,
    fontFamily: fonts.bodyBold,
    marginTop: 4,
  },
  segRow: { flexDirection: "row", gap: 6 },
  segButton: {
    flex: 1,
    minHeight: 36,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bgDeep,
    paddingVertical: 6,
  },
  segButtonActive: { backgroundColor: colors.gold, borderColor: colors.gold },
  segText: { color: colors.cream, fontFamily: fonts.bodyBold, fontSize: 13 },
  segTextActive: { color: colors.onPrimary },
  pressed: { opacity: 0.85, transform: [{ scale: 0.97 }] },
  guestRow: { flexDirection: "row", gap: 8 },
  guestCell: { flex: 1 },
  /* Kompakt mod (kısa pencere): tek sayfa, kaydırma yok */
  containerCompact: { paddingTop: 8, paddingBottom: 8, gap: 6 },
  logoWrapCompact: { marginTop: 0, gap: 6 },
  logoBadgeCompact: { width: 30, height: 30, borderRadius: 9 },
  logoCompact: { fontSize: 22 },
  profileCardCompact: { padding: 8, gap: 2 },
  profileAvatarCompact: { width: 34, height: 34, borderRadius: 17 },
  profileNameCompact: { fontSize: 15 },
  profileStatsCompact: { fontSize: 12 },
  statRowCompact: { marginTop: 6, gap: 6 },
  statBoxCompact: { paddingVertical: 5, borderRadius: 10 },
  statValueCompact: { fontSize: 15 },
  levelValueCompact: { fontSize: 13 },
  optionsCardCompact: { padding: 8, gap: 3 },
  optionsTitleCompact: { fontSize: 13, marginBottom: 0 },
  optionsLabelCompact: { fontSize: 11, marginTop: 2 },
  segButtonCompact: { minHeight: 28, paddingVertical: 3 },
  segTextCompact: { fontSize: 12 },
  buttonCompact: { minHeight: 42, paddingVertical: 6, paddingHorizontal: 12 },
  buttonTitleCompact: { fontSize: 15 },
  footerCompact: { fontSize: 11, lineHeight: 13, marginTop: 0 },
});
