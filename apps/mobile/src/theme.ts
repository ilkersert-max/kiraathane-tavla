/**
 * Tasarım sistemi (ui-android token disiplini + açık, ferah gündüz teması,
 * marka: sıcak krem masa + ceviz tahta + canlı amber):
 * - Krem zemin üzerinde beyaz paneller (derinlik gölgeyle değil,
 *   yüzey tonuyla), saç çizgisi kenarlıklar; ahşap tahta ışıklı nesne
 * - Birincil eylem: canlı amber üzerinde koyu metin
 * - Tipografi: Cormorant (display) + Montserrat (gövde)
 */
export const colors = {
  bg: "#FBF3E4",
  bgDeep: "#F0E3C8",
  panel: "#FFFFFF",
  panelLight: "#F7ECD7",
  border: "#E6D3AC",
  woodDark: "#0E0A06",
  wood: "#211912",
  woodLight: "#2D2115",
  gold: "#F0A91E",
  goldBright: "#9C6E0B",
  accent: "#B45309",
  onPrimary: "#2A1802",
  cream: "#2E1E10",
  creamDim: "#83643F",
  ink: "#141414",
  whiteChecker: "#FFFDF5",
  blackChecker: "#17100B",
  danger: "#D92D20",
  success: "#178A45",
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
