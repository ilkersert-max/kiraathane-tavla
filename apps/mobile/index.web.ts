import { LoadSkiaWeb } from "@shopify/react-native-skia/lib/module/web/LoadSkiaWeb";

declare const require: (id: string) => unknown;

/**
 * Web giriş noktası: Skia'nın web modülü, CanvasKit global'ini modül
 * yüklenirken yakalar. Bu yüzden expo-router (ve dolayısıyla Skia)
 * yüklenmeden ÖNCE CanvasKit WASM'ının hazır olması gerekir.
 * (Dinamik import() yerine require() kullanılır; Metro web'de
 *  dinamik import chunk'ları sorun çıkarabiliyor.)
 */
async function bootstrap() {
  await LoadSkiaWeb({
    locateFile: () => "/canvaskit.wasm",
  });
  require("expo-router/entry");
}

void bootstrap();
