import { LoadSkiaWeb } from "@shopify/react-native-skia/lib/module/web/LoadSkiaWeb";

/**
 * CanvasKit WASM'ını public/canvaskit.wasm konumundan yükler ve
 * global `CanvasKit` nesnesini hazır hale getirir.
 */
export async function loadSkiaWeb(): Promise<void> {
  await LoadSkiaWeb({
    locateFile: () => "/canvaskit.wasm",
  });
}
