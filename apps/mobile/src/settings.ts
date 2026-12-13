import AsyncStorage from "@react-native-async-storage/async-storage";

/** Kullanıcı ayarları (backgammon-navigation-ui skill'i). */
export interface Settings {
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  showPipCount: boolean;
  showValidMoves: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  soundEnabled: true,
  hapticsEnabled: true,
  showPipCount: true,
  showValidMoves: true,
};

const KEY = "tavla-settings-v1";

export async function loadSettings(): Promise<Settings> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<Settings>) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export async function saveSettings(patch: Partial<Settings>): Promise<void> {
  const current = await loadSettings();
  await AsyncStorage.setItem(KEY, JSON.stringify({ ...current, ...patch }));
}

/** Zar geçmişi: atılan çiftlerin kaydı (şeffaflık istatistiği için). */
const DICE_HISTORY_KEY = "tavla-dice-history-v1";

export async function loadDiceHistory(): Promise<[number, number][]> {
  try {
    const raw = await AsyncStorage.getItem(DICE_HISTORY_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw) as unknown;
    if (!Array.isArray(arr)) return [];
    return arr.filter(
      (p): p is [number, number] =>
        Array.isArray(p) &&
        p.length === 2 &&
        p.every((v) => typeof v === "number" && v >= 1 && v <= 6),
    );
  } catch {
    return [];
  }
}

export async function saveDiceHistory(pairs: [number, number][]): Promise<void> {
  try {
    await AsyncStorage.setItem(
      DICE_HISTORY_KEY,
      JSON.stringify(pairs.slice(-2000)),
    );
  } catch {
    // yoksay
  }
}
