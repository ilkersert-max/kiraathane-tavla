import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { Platform, StyleSheet, Text, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useFonts } from "expo-font";
import { Cormorant_600SemiBold } from "@expo-google-fonts/cormorant";
import {
  Montserrat_400Regular,
  Montserrat_500Medium,
  Montserrat_600SemiBold,
  Montserrat_700Bold,
} from "@expo-google-fonts/montserrat";
import { AuthProvider } from "../src/AuthContext";
import { loadSkiaWeb } from "../src/loadSkiaWeb";
import { colors, fonts } from "../src/theme";

export default function RootLayout() {
  // Web'de CanvasKit hazır olmadan ekranları render etme (güvenlik ağı;
  // asıl yükleme index.web.ts girişinde yapılır).
  const [skiaReady, setSkiaReady] = useState(Platform.OS !== "web");
  const [fontsLoaded, fontError] = useFonts({
    [fonts.heading]: Cormorant_600SemiBold,
    [fonts.body]: Montserrat_400Regular,
    [fonts.bodyMedium]: Montserrat_500Medium,
    [fonts.bodySemi]: Montserrat_600SemiBold,
    [fonts.bodyBold]: Montserrat_700Bold,
  });
  const ready = skiaReady && (fontsLoaded || !!fontError);

  useEffect(() => {
    if (Platform.OS !== "web") return;
    let alive = true;
    loadSkiaWeb()
      .then(() => {
        if (alive) setSkiaReady(true);
      })
      .catch((error) => {
        console.error("CanvasKit yüklenemedi:", error);
        if (alive) setSkiaReady(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AuthProvider>
          <StatusBar style="light" />
          {ready ? (
            <Stack
              screenOptions={{
                headerStyle: { backgroundColor: colors.bgDeep },
                headerTintColor: colors.cream,
                headerTitleStyle: { fontWeight: "700", fontSize: 15 },
                contentStyle: { backgroundColor: colors.bg },
              }}
            >
              <Stack.Screen name="index" options={{ title: "Tavla" }} />
              <Stack.Screen name="auth" options={{ title: "Hesap" }} />
              <Stack.Screen
              name="game"
              options={{ title: "Bot Maçı", headerShown: false }}
            />
            <Stack.Screen name="puzzles" options={{ title: "Usta Pozisyonları" }} />
            <Stack.Screen name="settings" options={{ title: "Ayarlar" }} />
            </Stack>
          ) : (
            <View style={styles.loading}>
              <Text style={styles.loadingText}>Tavla yükleniyor…</Text>
            </View>
          )}
        </AuthProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: "center",
    justifyContent: "center",
  },
  loadingText: {
    color: colors.goldBright,
    fontSize: 18,
    fontFamily: fonts.heading,
  },
});
