/**
 * Tasarım sistemi (ui-android token disiplini + Midnight Pro yapısı,
 * marka: sıcak ceviz/bronz altın):
 * - Koyu zemin üzerinde tonally katmanlı yüzeyler (derinlik gölgeyle değil,
 *   yüzey tonuyla), saç çizgisi kenarlıklar
 * - Birincil eylem: pirinç altın üzerinde koyu metin
 * - Tipografi: Cormorant (display) + Montserrat (gövde)
 */
export const colors = {
  bg: "#14100B",
  bgDeep: "#0E0A06",
  panel: "#211912",
  panelLight: "#2D2115",
  border: "#4A3823",
  woodDark: "#0E0A06",
  wood: "#211912",
  woodLight: "#2D2115",
  gold: "#C9A227",
  goldBright: "#E3B341",
  accent: "#B45309",
  onPrimary: "#1A1206",
  cream: "#F3EBDD",
  creamDim: "#B8A88F",
  ink: "#141414",
  whiteChecker: "#FFFDF5",
  blackChecker: "#17100B",
  danger: "#EF4444",
  success: "#22C55E",
} as const;

export const fonts = {
  heading: "Cormorant_600SemiBold",
  body: "Montserrat_400Regular",
  bodyMedium: "Montserrat_500Medium",
  bodySemi: "Montserrat_600SemiBold",
  bodyBold: "Montserrat_700Bold",
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

/** İkon boyut tokenları (pro-rules: tutarlı ikon boyutları). */
export const iconSize = {
  sm: 18,
  md: 24,
  lg: 32,
} as const;
