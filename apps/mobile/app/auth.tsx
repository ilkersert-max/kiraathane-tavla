import { router } from "expo-router";
import { useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "../src/AuthContext";
import { useTheme, useThemedStyles } from "../src/ThemeContext";
import { GhostButton, Hairline, PrimaryButton, UnderlineTabs } from "../src/ui";
import { fonts, type Palette } from "../src/theme";

type Mode = "login" | "register";

const MODE_OPTIONS = [
  { value: "login", label: "Giriş Yap" },
  { value: "register", label: "Kayıt Ol" },
];

export default function AuthScreen() {
  const { login, register, continueAsGuest } = useAuth();
  const { colors } = useTheme();
  const styles = useThemedStyles(authStyles);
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
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.card}>
          <View style={styles.head}>
            <View style={styles.eyebrowRow}>
              <View style={styles.eyebrowTick} />
              <Text style={styles.eyebrow}>Hesap</Text>
            </View>
            <Text style={styles.title}>Oturum</Text>
            <Text style={styles.subtitle}>
              Çevrimiçi özellikler hazır olduğunda bu hesapla giriş yapacaksın.
              Şimdilik bilgiler yalnızca bu cihazda saklanıyor.
            </Text>
          </View>

          <UnderlineTabs
            groupLabel="Oturum türü"
            options={MODE_OPTIONS}
            value={mode}
            onChange={(value) => setMode(value === "register" ? "register" : "login")}
          />

          <Hairline strong />

          <View style={styles.form}>
            {mode === "register" ? (
              <View style={styles.field}>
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
              </View>
            ) : null}
            <View style={styles.field}>
              <Text style={styles.fieldLabel}>E-posta</Text>
              <TextInput
                {...inputProps}
                style={inputStyle("email")}
                placeholder="ornek@eposta.com"
                keyboardType="email-address"
                value={email}
                onChangeText={setEmail}
                onFocus={() => setFocused("email")}
                onBlur={() => setFocused(null)}
              />
            </View>
            <View style={styles.field}>
              <Text style={styles.fieldLabel}>Şifre</Text>
              <TextInput
                {...inputProps}
                style={inputStyle("password")}
                placeholder="••••••••"
                secureTextEntry
                value={password}
                onChangeText={setPassword}
                onFocus={() => setFocused("password")}
                onBlur={() => setFocused(null)}
              />
            </View>
          </View>

          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.error}>{error}</Text>
            </View>
          ) : null}

          <PrimaryButton
            title={busy ? "Bekle…" : mode === "login" ? "Giriş Yap" : "Hesap Oluştur"}
            subtitle={
              mode === "login"
                ? "Skorların ve maç geçmişin seninle kalsın"
                : "Yeni bir oyuncu kaydı oluştur"
            }
            icon="arrow-right"
            disabled={busy}
            onPress={() => void submit()}
          />

          <GhostButton
            title="Misafir Devam Et"
            icon="account-outline"
            onPress={async () => {
              await continueAsGuest();
              (router.canGoBack() ? router.back() : router.replace("/"));
            }}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const authStyles = (colors: Palette) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.bg },
    container: {
      padding: 22,
      paddingBottom: 28,
      width: "100%",
      maxWidth: 460,
      alignSelf: "center",
      justifyContent: "center",
      flexGrow: 1,
    },
    card: { gap: 16 },
    head: { gap: 5 },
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
      fontSize: 36,
      lineHeight: 38,
    },
    subtitle: {
      color: colors.creamDim,
      fontFamily: fonts.body,
      fontSize: 12.5,
      lineHeight: 18,
      maxWidth: 400,
    },
    form: { gap: 14 },
    field: { gap: 2 },
    fieldLabel: {
      color: colors.goldBright,
      fontFamily: fonts.bodyBold,
      fontSize: 9,
      letterSpacing: 1.6,
      textTransform: "uppercase",
    },
    input: {
      borderBottomWidth: 1,
      borderBottomColor: colors.hairline,
      paddingVertical: 8,
      minHeight: 40,
      color: colors.cream,
      fontSize: 15,
      fontFamily: fonts.body,
    },
    inputFocused: { borderBottomColor: colors.gold, borderBottomWidth: 2 },
    errorBox: {
      borderLeftWidth: 2,
      borderLeftColor: colors.danger,
      paddingLeft: 10,
      paddingVertical: 2,
    },
    error: {
      color: colors.danger,
      fontFamily: fonts.bodySemi,
      fontSize: 12,
      lineHeight: 17,
    },
  });
