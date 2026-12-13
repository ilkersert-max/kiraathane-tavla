import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

/**
 * Increment 2: yerel (cihazda) hesap. Increment 3'te Firebase Auth aynı
 * arayüzün arkasına geçecek; ekranlar değişmeyecek.
 */
export interface LocalUser {
  displayName: string;
  email: string | null;
  guest: boolean;
}

export interface LocalStats {
  played: number;
  won: number;
  lost: number;
}

interface AuthContextValue {
  user: LocalUser | null;
  stats: LocalStats;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  continueAsGuest: () => Promise<void>;
  logout: () => Promise<void>;
  recordResult: (won: boolean) => void;
}

const STORAGE_KEY = "tavla-local-account-v1";
const EMPTY_STATS: LocalStats = { played: 0, won: 0, lost: 0 };

const AuthContext = createContext<AuthContextValue | null>(null);

function validateCredentials(email: string, password: string) {
  if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
    throw new Error("Geçerli bir e-posta adresi girin.");
  }
  if (password.length < 4) {
    throw new Error("Şifre en az 4 karakter olmalı.");
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<LocalUser | null>(null);
  const [stats, setStats] = useState<LocalStats>(EMPTY_STATS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (!cancelled && raw) {
          const parsed = JSON.parse(raw) as { user: LocalUser; stats: LocalStats };
          setUser(parsed.user);
          setStats({ ...EMPTY_STATS, ...parsed.stats });
        }
      } catch {
        // bozuk kayıt yoksayılır
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const persist = useCallback((nextUser: LocalUser | null, nextStats: LocalStats) => {
    setUser(nextUser);
    setStats(nextStats);
    if (nextUser) {
      void AsyncStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ user: nextUser, stats: nextStats }),
      );
    } else {
      void AsyncStorage.removeItem(STORAGE_KEY);
    }
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      validateCredentials(email, password);
      const name = email.trim().split("@")[0] ?? "Oyuncu";
      persist(
        { displayName: name, email: email.trim(), guest: false },
        stats.played > 0 ? stats : EMPTY_STATS,
      );
    },
    [persist, stats],
  );

  const register = useCallback(
    async (name: string, email: string, password: string) => {
      if (name.trim().length < 2) throw new Error("Kullanıcı adı en az 2 karakter olmalı.");
      validateCredentials(email, password);
      persist({ displayName: name.trim(), email: email.trim(), guest: false }, stats);
    },
    [persist, stats],
  );

  const continueAsGuest = useCallback(async () => {
    if (user) return;
    const suffix = Math.floor(1000 + Math.random() * 9000);
    persist({ displayName: `Misafir-${suffix}`, email: null, guest: true }, EMPTY_STATS);
  }, [persist, user]);

  const logout = useCallback(async () => {
    persist(null, EMPTY_STATS);
  }, [persist]);

  const recordResult = useCallback(
    (won: boolean) => {
      setStats((prev) => {
        const next: LocalStats = {
          played: prev.played + 1,
          won: prev.won + (won ? 1 : 0),
          lost: prev.lost + (won ? 0 : 1),
        };
        if (user) {
          void AsyncStorage.setItem(
            STORAGE_KEY,
            JSON.stringify({ user, stats: next }),
          );
        }
        return next;
      });
    },
    [user],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      stats,
      loading,
      login,
      register,
      continueAsGuest,
      logout,
      recordResult,
    }),
    [user, stats, loading, login, register, continueAsGuest, logout, recordResult],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth AuthProvider içinde kullanılmalı");
  return ctx;
}
