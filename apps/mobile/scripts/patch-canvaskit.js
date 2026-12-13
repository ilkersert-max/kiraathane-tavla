/**
 * canvaskit-wasm'in Metro'da Node'un fs/path/os modüllerini import etmeye
 * çalışmasını engeller (tarayıcıda zaten kullanılmıyorlar).
 * Metro web/native bundle'larında "attempted to import Node standard
 * library module fs" hatasını önler.
 */
const fs = require("fs");

let pkgPath;
try {
  pkgPath = require.resolve("canvaskit-wasm/package.json");
} catch {
  console.log("canvaskit-wasm bulunamadı, yama atlandı.");
  process.exit(0);
}

const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
const existing =
  pkg.browser && typeof pkg.browser === "object" ? pkg.browser : {};
pkg.browser = { ...existing, fs: false, path: false, os: false };
fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2));
console.log("canvaskit-wasm yaması uygulandı:", pkgPath);
