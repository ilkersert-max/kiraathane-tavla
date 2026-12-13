# Kıraathane Tavla

Türkçe öncelikli, modern kahvehane estetiğinde (sıcak ahşap, koyu yeşil, altın)
bir tavla mobil oyunu. Expo (React Native) + TypeScript istemcisi ve Firebase
(Auth + Firestore + Cloud Functions) backend'i ile geliştirilir.

Tavlanın evi kıraathanedir; burası da öyle — pullar ahşap, zarlar gerçek
fizikle, ustalar pozisyonlarıyla bu masada.

## Monorepo yapısı

```
apps/mobile        Expo Router uygulaması (2. increment'te scaffold edilecek)
functions/         Firebase Cloud Functions - sunucu otoriter oyun mantığı
packages/shared    Paylaşılan tipler + Zod şemaları (tahta, maç, kullanıcı)
packages/engine    Saf kural motoru + bot AI + küp + Elo (birim testli)
e2e/               Playwright E2E — smoke (@smoke) + erişilebilirlik (@a11y), masaüstü/mobil
```

## Komutlar

```bash
npm install
npm run typecheck   # tüm paketler
npm test            # tüm paket testleri
npm run test:engine # yalnızca motor testleri
npm run test:e2e    # Playwright (dev sunucu otomatik başlar)
```

PowerShell'de `npm.ps1` çalıştırma politikasına takılırsanız `npm.cmd` kullanın.

## Durum

- [x] **Increment 1:** Monorepo iskeleti, `packages/shared` tipleri, `packages/engine`
  kural motoru + bot AI + birim testler, `LICENSES.md`
- [x] **Increment 2:** Expo Router uygulaması (SDK 58) — yerel auth ekranları (e-posta/misafir),
  Skia tahta, bot'a karşı tam oynanabilir maçlar (açılış atışı, undo, gammon/maç akışı)
- [ ] **Increment 3:** Firebase emülatör + Functions (zar/hamle otoritesi, arkadaş odaları, eşleştirme)
- [ ] **Increment 4:** Skor/geçmiş/liderlik tablosu, E2E, yayın kapıları

Referans projeler ve lisans durumları için bkz. `LICENSES.md`. Hiçbir dış
projeden kod veya ağırlık kopyalanmamıştır.
