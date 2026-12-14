/**
 * Tasarım sistemi — iki tema, tek dil.
 *
 * "Gündüz" (varsayılan): kıraathane kâğıdı, espresso mürekkep, pirinç çizgi.
 * "Kulüp" (gece): ceviz salonu, bordo deri, pirinç; referansın malzeme
 * hiyerarşisi (ceviz > deri > pirinç > krem yazı).
 *
 * Kurallar:
 * - Panel kutuları yerine saç çizgisi ve tipografi hiyerarşisi.
 * - Pirinç yalnızca vurgu: aktif sekme alt çizgisi, küçük etiket, ince çizgi.
 * - Birincil eylem tek: dolu blok (gündüz espresso, gece pirinç).
 * - Yuvarlak "hap" yalnızca durum/rozet; düğme ve paneller 12-16 köşe.
 */
export type ThemeMode = "day" | "club";

export interface Palette {
  bg: string;
  bgDeep: string;
  panel: string;
  panelLight: string;
  border: string;
  hairline: string;
  /** Ana metin. */
  cream: string;
  /** İkincil metin. */
  creamDim: string;
  ink: string;
  /** Pirinç dolgu (rozet, ikon çipi). */
  gold: string;
  /** Zemine göre okunur pirinç metin. */
  goldBright: string;
  /** Pirinç üzerindeki metin. */
  onPrimary: string;
  /** Birincil dolu eylem zemini. */
  primary: string;
  /** Birincil dolu eylem metni. */
  onPrimarySolid: string;
  /** Birincil eylemde ikincil metin. */
  onPrimaryDim: string;
  /** Birincil eylemde ok dairesi. */
  primaryCircle: string;
  accent: string;
  danger: string;
  dangerSoft: string;
  success: string;
  successSoft: string;
  whiteChecker: string;
  blackChecker: string;
  shadow: string;
  scrim: string;
}

export const palettes: Record<ThemeMode, Palette> = {
  day: {
    bg: "#F4EBD9",
    bgDeep: "#E9DCC2",
    panel: "#FCF7EC",
    panelLight: "#F0E4CE",
    border: "#D9C6A2",
    hairline: "#C4AC82",
    cream: "#241811",
    creamDim: "#7A6347",
    ink: "#141414",
    gold: "#B8893C",
    goldBright: "#855A1B",
    onPrimary: "#1C1207",
    primary: "#231710",
    onPrimarySolid: "#F8EFDD",
    onPrimaryDim: "rgba(248,239,221,0.72)",
    primaryCircle: "rgba(248,239,221,0.14)",
    accent: "#8E3B22",
    danger: "#A82A20",
    dangerSoft: "#F6E2DE",
    success: "#1F6F45",
    successSoft: "#E3F0E5",
    whiteChecker: "#FFFDF5",
    blackChecker: "#17100B",
    shadow: "rgba(54,34,12,0.16)",
    scrim: "rgba(24,14,6,0.55)",
  },
  club: {
    bg: "#1B110A",
    bgDeep: "#0B0705",
    panel: "#1E140D",
    panelLight: "#2B1C11",
    border: "#3A2A1C",
    hairline: "#3D2F1D",
    cream: "#F6EAD2",
    creamDim: "#B3A083",
    ink: "#0D0805",
    gold: "#D9B25A",
    goldBright: "#F3D98F",
    onPrimary: "#2A1A0B",
    primary: "#D9B25A",
    onPrimarySolid: "#2A1A0B",
    onPrimaryDim: "rgba(42,26,11,0.72)",
    primaryCircle: "rgba(42,26,11,0.14)",
    accent: "#C2704F",
    danger: "#E4796C",
    dangerSoft: "#3A1D18",
    success: "#7FC29A",
    successSoft: "#1E3326",
    whiteChecker: "#FFFDF5",
    blackChecker: "#17100B",
    shadow: "rgba(0,0,0,0.5)",
    scrim: "rgba(0,0,0,0.6)",
  },
};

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

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  pill: 999,
} as const;

/** İkon boyut tokenları (pro-rules: tutarlı ikon boyutları). */
export const iconSize = {
  sm: 18,
  md: 24,
  lg: 32,
} as const;

/** Tipografi ölçeği: etiketler küçük ve aralıklı, rakamlar serif ve büyük. */
export const type = {
  label: 10,
  caption: 11,
  body: 13,
  bodyLg: 15,
  heading: 20,
  title: 28,
  display: 44,
} as const;

/**
 * Tahta, pul ve zar gibi "fiziksel" nesneler onaylı gündüz paletini kullanır;
 * tema yalnızca arayüz kabuğunu değiştirir.
 */
export const colors = palettes.day;

