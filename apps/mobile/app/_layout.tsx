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
import { MissionsBoot } from "../src/MissionsBoot";
import { loadSkiaWeb } from "../src/loadSkiaWeb";
import { ThemeProvider, useTheme } from "../src/ThemeContext";
import { fonts } from "../src/theme";

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <AuthProvider>
            <MissionsBoot />
            <RootNavigator />
          </AuthProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function RootNavigator() {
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
  const { colors, mode } = useTheme();
  const styles = themedStyles(colors);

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
    <>
      <StatusBar style={mode === "day" ? "dark" : "light"} />
      {ready ? (
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: colors.bg },
            headerShadowVisible: false,
            headerTintColor: colors.cream,
            headerTitleStyle: {
              fontFamily: fonts.heading,
              fontSize: 19,
            },
            contentStyle: { backgroundColor: colors.bg },
            animation: "fade",
          }}
        >
          <Stack.Screen name="index" options={{ headerShown: false }} />
          <Stack.Screen name="auth" options={{ title: "" }} />
          <Stack.Screen
            name="game"
            options={{ title: "Bot Maçı", headerShown: false }}
          />
          <Stack.Screen
            name="puzzles"
            options={{ title: "" }}
          />
          <Stack.Screen name="missions" options={{ title: "" }} />
          <Stack.Screen name="settings" options={{ title: "" }} />
        </Stack>
      ) : (
        <View style={styles.loading}>
          <Text style={styles.loadingBrand}>TAVLA</Text>
          <Text style={styles.loadingText}>hazırlanıyor…</Text>
        </View>
      )}
    </>
  );
}

const themedStyles = (colors: ReturnType<typeof useTheme>["colors"]) =>
  StyleSheet.create({
    loading: {
      flex: 1,
      backgroundColor: colors.bg,
      alignItems: "center",
      justifyContent: "center",
      gap: 4,
    },
    loadingBrand: {
      color: colors.goldBright,
      fontSize: 34,
      letterSpacing: 6,
      fontFamily: fonts.heading,
    },
    loadingText: {
      color: colors.creamDim,
      fontSize: 11,
      letterSpacing: 2,
      textTransform: "uppercase",
      fontFamily: fonts.bodySemi,
    },
  });
