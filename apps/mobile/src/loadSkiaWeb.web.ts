import { LoadSkiaWeb } from "@shopify/react-native-skia/lib/module/web/LoadSkiaWeb";

/**
 * CanvasKit WASM'ını public/canvaskit.wasm konumundan yükler ve
 * global `CanvasKit` nesnesini hazır hale getirir.
 */
export async function loadSkiaWeb(): Promise<void> {
  // GitHub Pages proje sitesi alt dizinde sunulur: /kiraathane-tavla/canvaskit.wasm
  const base =
    typeof window !== "undefined" &&
    window.location.hostname.endsWith("github.io")
      ? `/${window.location.pathname.split("/").filter(Boolean)[0] ?? ""}`
      : "";
  await LoadSkiaWeb({
    locateFile: () => `${base}/canvaskit.wasm`,
  });
}
