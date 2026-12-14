import { MaterialCommunityIcons } from "@expo/vector-icons";
import type { ComponentProps, ReactNode } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { useTheme, useThemedStyles } from "./ThemeContext";
import { fonts, radius, spacing, type Palette } from "./theme";

type IconName = ComponentProps<typeof MaterialCommunityIcons>["name"];

/**
 * Ortak arayüz kiti: tek tasarım dilini ekranlara taşır.
 * Panel/kutu yerine saç çizgisi + tipografi; pirinç yalnızca vurgu.
 */

export function PageTitle({
  eyebrow,
  title,
  subtitle,
  right,
  compact,
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  right?: ReactNode;
  compact?: boolean;
}) {
  const styles = useThemedStyles(uiStyles);
  return (
    <View style={styles.pageTitleWrap}>
      <View style={styles.eyebrowRow}>
        <View style={styles.eyebrowTick} />
        <Text style={styles.eyebrow}>{eyebrow}</Text>
        {right ? <View style={styles.eyebrowRight}>{right}</View> : null}
      </View>
      <Text style={[styles.pageTitle, compact && styles.pageTitleCompact]}>{title}</Text>
      {subtitle ? (
        <Text style={[styles.pageSubtitle, compact && styles.pageSubtitleCompact]}>
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
}

export function SectionLabel({
  children,
  right,
}: {
  children: string;
  right?: string;
}) {
  const styles = useThemedStyles(uiStyles);
  return (
    <View style={styles.sectionLabelRow}>
      <Text style={styles.sectionLabel}>{children}</Text>
      {right ? <Text style={styles.sectionLabelRight}>{right}</Text> : null}
    </View>
  );
}

export function Hairline({
  strong = false,
  style,
}: {
  strong?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const styles = useThemedStyles(uiStyles);
  return (
    <View
      style={[styles.hairline, strong && styles.hairlineStrong, style]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    />
  );
}

export function PrimaryButton({
  title,
  subtitle,
  onPress,
  disabled,
  compact,
  icon = "arrow-right",
  accessibilityLabel,
}: {
  title: string;
  subtitle?: string;
  onPress?: () => void;
  disabled?: boolean;
  compact?: boolean;
  icon?: IconName;
  accessibilityLabel?: string;
}) {
  const styles = useThemedStyles(uiStyles);
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [
        styles.primaryButton,
        compact && styles.primaryButtonCompact,
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed,
      ]}
    >
      <View style={styles.primaryTexts}>
        <Text style={[styles.primaryTitle, compact && styles.primaryTitleCompact]}>
          {title}
        </Text>
        {subtitle ? (
          <Text numberOfLines={1} style={styles.primarySubtitle}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      <View style={[styles.primaryCircle, compact && styles.primaryCircleCompact]}>
        <MaterialCommunityIcons
          name={icon}
          size={compact ? 16 : 18}
          color={colors.onPrimarySolid}
          accessible={false}
        />
      </View>
    </Pressable>
  );
}

export function GhostButton({
  title,
  icon,
  onPress,
  compact,
  accessibilityLabel,
}: {
  title: string;
  icon?: IconName;
  onPress?: () => void;
  compact?: boolean;
  accessibilityLabel?: string;
}) {
  const styles = useThemedStyles(uiStyles);
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      style={({ pressed }) => [
        styles.ghostButton,
        compact && styles.ghostButtonCompact,
        pressed && styles.pressed,
      ]}
    >
      {icon ? (
        <MaterialCommunityIcons
          name={icon}
          size={compact ? 16 : 18}
          color={colors.goldBright}
          accessible={false}
        />
      ) : null}
      <Text style={[styles.ghostText, compact && styles.ghostTextCompact]}>{title}</Text>
    </Pressable>
  );
}

export function ListRow({
  icon,
  title,
  subtitle,
  value,
  onPress,
  disabled,
  compact,
  accessibilityLabel,
  divider,
}: {
  icon?: IconName;
  title: string;
  subtitle?: string;
  value?: string;
  onPress?: () => void;
  disabled?: boolean;
  compact?: boolean;
  accessibilityLabel?: string;
  divider?: boolean;
}) {
  const styles = useThemedStyles(uiStyles);
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || !onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [
        styles.listRow,
        divider && styles.listRowDivider,
        compact && styles.listRowCompact,
        disabled && styles.listRowDisabled,
        pressed && !disabled && styles.rowPressed,
      ]}
    >
      {icon ? (
        <MaterialCommunityIcons
          name={icon}
          size={compact ? 18 : 20}
          color={disabled ? colors.creamDim : colors.goldBright}
          accessible={false}
        />
      ) : null}
      <View style={styles.listTexts}>
        <Text style={[styles.listTitle, compact && styles.listTitleCompact]}>
          {title}
        </Text>
        {subtitle ? (
          <Text
            numberOfLines={1}
            style={[styles.listSubtitle, compact && styles.listSubtitleCompact]}
          >
            {subtitle}
          </Text>
        ) : null}
      </View>
      {disabled ? (
        <Text style={styles.soon}>Yakında</Text>
      ) : (
        <>
          {value ? <Text style={styles.listValue}>{value}</Text> : null}
          <MaterialCommunityIcons
            name="chevron-right"
            size={18}
            color={colors.creamDim}
            accessible={false}
          />
        </>
      )}
    </Pressable>
  );
}

export function UnderlineTabs({
  options,
  value,
  onChange,
  compact,
  groupLabel,
}: {
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
  compact?: boolean;
  groupLabel?: string;
}) {
  const styles = useThemedStyles(uiStyles);
  return (
    <View style={styles.tabsRow} accessibilityLabel={groupLabel}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
            style={({ pressed }) => [
              styles.tab,
              compact && styles.tabCompact,
              pressed && styles.pressed,
            ]}
          >
            <Text style={[styles.tabText, active && styles.tabTextActive]}>
              {option.label}
            </Text>
            <View style={[styles.tabRule, active && styles.tabRuleActive]} />
          </Pressable>
        );
      })}
    </View>
  );
}

export function Chip({
  label,
  tone = "neutral",
}: {
  label: string;
  tone?: "neutral" | "brass" | "success" | "danger";
}) {
  const styles = useThemedStyles(uiStyles);
  return (
    <View
      style={[
        styles.chip,
        tone === "brass" && styles.chipBrass,
        tone === "success" && styles.chipSuccess,
        tone === "danger" && styles.chipDanger,
      ]}
    >
      <Text
        style={[
          styles.chipText,
          tone === "brass" && styles.chipTextBrass,
          tone === "success" && styles.chipTextSuccess,
          tone === "danger" && styles.chipTextDanger,
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

export function Meter({
  percent,
  tone = "brass",
  height = 3,
}: {
  percent: number;
  tone?: "brass" | "success";
  height?: number;
}) {
  const styles = useThemedStyles(uiStyles);
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  return (
    <View style={[styles.meterTrack, { height, borderRadius: height / 2 }]}>
      <View
        style={[
          styles.meterFill,
          tone === "success" && styles.meterFillSuccess,
          { width: `${clamped}%`, borderRadius: height / 2 },
        ]}
      />
    </View>
  );
}

export function StatBlock({
  label,
  value,
  align = "left",
  compact,
}: {
  label: string;
  value: string | number;
  align?: "left" | "center";
  compact?: boolean;
}) {
  const styles = useThemedStyles(uiStyles);
  return (
    <View style={[styles.statBlock, align === "center" && styles.statBlockCenter]}>
      <Text style={[styles.statValue, compact && styles.statValueCompact]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const uiStyles = (colors: Palette) =>
  StyleSheet.create({
    eyebrowRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.sm,
    },
    eyebrowTick: {
      width: 7,
      height: 7,
      backgroundColor: colors.gold,
      transform: [{ rotate: "45deg" }],
    },
    eyebrow: {
      color: colors.goldBright,
      fontSize: 10,
      fontFamily: fonts.bodyBold,
      letterSpacing: 1.8,
      textTransform: "uppercase",
    },
    eyebrowRight: { marginLeft: "auto" },
    pageTitleWrap: { gap: 6 },
    pageTitle: {
      color: colors.cream,
      fontSize: 34,
      lineHeight: 36,
      fontFamily: fonts.heading,
      letterSpacing: 0.2,
    },
    pageTitleCompact: { fontSize: 27, lineHeight: 29 },
    pageSubtitle: {
      color: colors.creamDim,
      fontSize: 13,
      lineHeight: 19,
      fontFamily: fonts.body,
      maxWidth: 460,
    },
    pageSubtitleCompact: { fontSize: 12, lineHeight: 17 },
    sectionLabelRow: {
      flexDirection: "row",
      alignItems: "baseline",
      justifyContent: "space-between",
      gap: spacing.sm,
    },
    sectionLabel: {
      color: colors.creamDim,
      fontSize: 10,
      fontFamily: fonts.bodyBold,
      letterSpacing: 1.8,
      textTransform: "uppercase",
    },
    sectionLabelRight: {
      color: colors.goldBright,
      fontSize: 10,
      fontFamily: fonts.bodyBold,
      letterSpacing: 0.6,
      fontVariant: ["tabular-nums"],
    },
    hairline: {
      height: StyleSheet.hairlineWidth * 2,
      backgroundColor: colors.hairline,
      opacity: 0.7,
    },
    hairlineStrong: { height: 1, opacity: 1 },
    primaryButton: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.md,
      backgroundColor: colors.primary,
      borderRadius: radius.md,
      paddingVertical: 14,
      paddingHorizontal: spacing.md,
      minHeight: 62,
    },
    primaryButtonCompact: { minHeight: 52, paddingVertical: 10 },
    primaryTexts: { flex: 1, gap: 2 },
    primaryTitle: {
      color: colors.onPrimarySolid,
      fontSize: 21,
      lineHeight: 24,
      fontFamily: fonts.heading,
    },
    primaryTitleCompact: { fontSize: 18, lineHeight: 21 },
    primarySubtitle: {
      color: colors.onPrimaryDim,
      fontSize: 12,
      fontFamily: fonts.body,
    },
    primaryCircle: {
      width: 38,
      height: 38,
      borderRadius: 19,
      backgroundColor: colors.primaryCircle,
      alignItems: "center",
      justifyContent: "center",
    },
    primaryCircleCompact: { width: 32, height: 32, borderRadius: 16 },
    ghostButton: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      minHeight: 44,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: spacing.md,
    },
    ghostButtonCompact: { minHeight: 40 },
    ghostText: {
      color: colors.cream,
      fontSize: 13,
      fontFamily: fonts.bodyBold,
    },
    ghostTextCompact: { fontSize: 12 },
    listRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      paddingVertical: 13,
      minHeight: 54,
    },
    listRowCompact: { paddingVertical: 9, minHeight: 46 },
    listRowDivider: { borderTopWidth: 1, borderTopColor: colors.hairline },
    listRowDisabled: { opacity: 0.55 },
    listTexts: { flex: 1, gap: 1 },
    listTitle: {
      color: colors.cream,
      fontSize: 15,
      fontFamily: fonts.bodySemi,
    },
    listTitleCompact: { fontSize: 14 },
    listSubtitle: {
      color: colors.creamDim,
      fontSize: 11.5,
      fontFamily: fonts.body,
    },
    listSubtitleCompact: { fontSize: 11 },
    listValue: {
      color: colors.goldBright,
      fontSize: 12,
      fontFamily: fonts.bodyBold,
      fontVariant: ["tabular-nums"],
    },
    soon: {
      color: colors.creamDim,
      fontSize: 9,
      fontFamily: fonts.bodyBold,
      letterSpacing: 1,
      textTransform: "uppercase",
    },
    tabsRow: { flexDirection: "row", alignItems: "flex-end", gap: 18 },
    tab: { paddingTop: 8, paddingBottom: 6, minHeight: 40, justifyContent: "flex-end" },
    tabCompact: { paddingTop: 5, paddingBottom: 4, minHeight: 34 },
    tabText: {
      color: colors.creamDim,
      fontSize: 13,
      fontFamily: fonts.bodySemi,
    },
    tabTextActive: { color: colors.cream, fontFamily: fonts.bodyBold },
    tabRule: {
      height: 2,
      marginTop: 5,
      backgroundColor: "transparent",
      borderRadius: 1,
    },
    tabRuleActive: { backgroundColor: colors.gold },
    chip: {
      borderRadius: radius.pill,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.panelLight,
      paddingHorizontal: 9,
      paddingVertical: 3,
      alignSelf: "flex-start",
    },
    chipBrass: { backgroundColor: colors.gold, borderColor: colors.gold },
    chipSuccess: { backgroundColor: colors.successSoft, borderColor: colors.success },
    chipDanger: { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
    chipText: {
      color: colors.creamDim,
      fontSize: 10,
      fontFamily: fonts.bodyBold,
      letterSpacing: 0.4,
      fontVariant: ["tabular-nums"],
    },
    chipTextBrass: { color: colors.onPrimary },
    chipTextSuccess: { color: colors.success },
    chipTextDanger: { color: colors.danger },
    meterTrack: {
      flex: 1,
      backgroundColor: colors.bgDeep,
      overflow: "hidden",
    },
    meterFill: { height: "100%", backgroundColor: colors.gold },
    meterFillSuccess: { backgroundColor: colors.success },
    statBlock: { gap: 1 },
    statBlockCenter: { alignItems: "center" },
    statValue: {
      color: colors.cream,
      fontSize: 27,
      lineHeight: 29,
      fontFamily: fonts.heading,
      fontVariant: ["tabular-nums"],
    },
    statValueCompact: { fontSize: 22, lineHeight: 24 },
    statLabel: {
      color: colors.creamDim,
      fontSize: 9,
      fontFamily: fonts.bodyBold,
      letterSpacing: 1.2,
      textTransform: "uppercase",
    },
    pressed: { opacity: 0.85, transform: [{ scale: 0.985 }] },
    rowPressed: { opacity: 0.7 },
    disabled: { opacity: 0.45 },
  });
