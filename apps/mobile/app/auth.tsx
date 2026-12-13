import { router } from "expo-router";
import { useState } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "../src/AuthContext";
import { colors, fonts, spacing } from "../src/theme";

type Mode = "login" | "register";

export default function AuthScreen() {
  const { login, register, continueAsGuest } = useAuth();
  const [mode, setMode] = useState<Mode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [focused, setFocused] = useState<string | null>(null);

  const inputStyle = (field: string) => [
    styles.input,
    focused === field && styles.inputFocused,
  ];

  const submit = async () => {
    setError(null);
    setBusy(true);
    try {
      if (mode === "login") await login(email, password);
      else await register(name, email, password);
      (router.canGoBack() ? router.back() : router.replace("/"));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Bir hata oluştu.");
    } finally {
      setBusy(false);
    }
  };

  const inputProps = {
    placeholderTextColor: colors.creamDim,
    autoCapitalize: "none" as const,
    autoCorrect: false,
  };

  return (
    <SafeAreaView style={styles.screen} edges={["left", "right", "bottom"]}>
      <View style={styles.container}>
        <Text style={styles.title}>Hesabın</Text>
        <Text style={styles.subtitle}>
          Çevrimiçi özellikler hazır olduğunda bu hesapla giriş yapacaksın.
          Şimdilik bilgiler yalnızca bu cihazda saklanıyor.
        </Text>

        <View style={styles.formCard}>
        <View style={styles.modeRow}>
          <Pressable
            style={[styles.modeButton, mode === "login" && styles.modeButtonActive]}
            onPress={() => setMode("login")}
          >
            <Text style={[styles.modeText, mode === "login" && styles.modeTextActive]}>
              Giriş Yap
            </Text>
          </Pressable>
          <Pressable
            style={[styles.modeButton, mode === "register" && styles.modeButtonActive]}
            onPress={() => setMode("register")}
          >
            <Text style={[styles.modeText, mode === "register" && styles.modeTextActive]}>
              Kayıt Ol
            </Text>
          </Pressable>
        </View>

        {mode === "register" ? (
          <>
          <Text style={styles.fieldLabel}>Kullanıcı adı</Text>
          <TextInput
            {...inputProps}
            style={inputStyle("name")}
            placeholder="Kullanıcı adı"
            value={name}
            onChangeText={setName}
            onFocus={() => setFocused("name")}
            onBlur={() => setFocused(null)}
          />
          </>
        ) : null}
        <Text style={styles.fieldLabel}>E-posta</Text>
        <TextInput
          {...inputProps}
          style={inputStyle("email")}
          placeholder="E-posta"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
          onFocus={() => setFocused("email")}
          onBlur={() => setFocused(null)}
        />
        <Text style={styles.fieldLabel}>Şifre</Text>
        <TextInput
          {...inputProps}
          style={inputStyle("password")}
          placeholder="Şifre"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
          onFocus={() => setFocused("password")}
          onBlur={() => setFocused(null)}
        />

        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.error}>{error}</Text>
          </View>
        ) : null}

        <Pressable
          style={({ pressed }) => [styles.primary, pressed && styles.pressed]}
          onPress={() => void submit()}
          disabled={busy}
        >
          <Text style={styles.primaryText}>
            {busy ? "Bekle…" : mode === "login" ? "Giriş Yap" : "Hesap Oluştur"}
          </Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [styles.secondary, pressed && styles.pressed]}
          onPress={async () => {
            await continueAsGuest();
            (router.canGoBack() ? router.back() : router.replace("/"));
          }}
        >
          <Text style={styles.secondaryText}>Misafir Devam Et</Text>
        </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  container: { padding: spacing.lg, gap: spacing.md },
  title: {
    fontSize: 28,
    fontFamily: fonts.heading,
    color: colors.goldBright,
  },
  subtitle: {
    color: colors.creamDim,
    fontSize: 14,
    lineHeight: 21,
    fontFamily: fonts.body,
  },
  modeRow: { flexDirection: "row", gap: spacing.sm },
  modeButton: {
    flex: 1,
    minHeight: 48,
    justifyContent: "center",
    paddingVertical: spacing.sm,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    backgroundColor: colors.panel,
  },
  modeButtonActive: { backgroundColor: colors.gold, borderColor: colors.goldBright },
  modeText: { color: colors.cream, fontFamily: fonts.bodyBold },
  modeTextActive: { color: colors.onPrimary },
  input: {
    backgroundColor: colors.bgDeep,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    minHeight: 48,
    color: colors.cream,
    fontSize: 16,
    fontFamily: fonts.body,
  },
  inputFocused: { borderColor: colors.goldBright },
  formCard: {
    backgroundColor: colors.panel,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 16,
    padding: spacing.md,
    gap: spacing.sm,
  },
  fieldLabel: {
    color: colors.cream,
    fontSize: 13,
    fontFamily: fonts.bodyBold,
    marginBottom: -spacing.xs,
  },
  errorBox: {
    backgroundColor: "#FDECEC",
    borderWidth: 1,
    borderColor: colors.danger,
    borderRadius: 10,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  error: { color: colors.danger, fontFamily: fonts.bodyBold, fontSize: 14 },
  primary: {
    backgroundColor: colors.gold,
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: "center",
  },
  primaryText: {
    color: colors.onPrimary,
    fontFamily: fonts.heading,
    fontSize: 16,
  },
  secondary: {
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.panel,
  },
  secondaryText: {
    color: colors.cream,
    fontFamily: fonts.bodyBold,
    fontSize: 16,
  },
  pressed: { opacity: 0.85, transform: [{ scale: 0.97 }] },
});
