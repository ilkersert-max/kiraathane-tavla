import { loadSkiaWeb } from "./src/loadSkiaWeb";

declare const require: (id: string) => unknown;

/**
 * Web giriş noktası: Skia'nın web modülü, CanvasKit global'ini modül
 * yüklenirken yakalar. Bu yüzden expo-router (ve dolayısıyla Skia)
 * yüklenmeden ÖNCE CanvasKit WASM'ının hazır olması gerekir.
 * (Dinamik import() yerine require() kullanılır; Metro web'de
 *  dinamik import chunk'ları sorun çıkarabiliyor.)
 */
async function bootstrap() {
  // locateFile yolu src/loadSkiaWeb.web.ts içinde (GitHub Pages alt dizini dahil)
  await loadSkiaWeb();
  require("expo-router/entry");
}

void bootstrap();
