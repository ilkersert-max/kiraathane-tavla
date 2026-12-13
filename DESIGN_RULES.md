# DESIGN_RULES

Token kaynağı: `apps/mobile/src/theme.ts` (`colors`, `fonts`, `spacing`, `iconSize`).
UI işi yapmadan önce bu dosyayı ve theme.ts'i oku; yeni renk/boşluk/yazı tipi
eklemeden önce buraya işle.

## Anchor

- Midnight Pro yapısı (koyu zemin, tonally katmanlı yüzeyler) + Material
  token disiplini; marka tohumu: ceviz kahvesi zemin + pirinç altın vurgu.
- Dark-first; açık tema varyantı yok (tahta ışıklı nesne olarak öne çıkar).

## Renk rolleri (tek kaynak: theme.colors)

| Rol | Değer | Kullanım |
|---|---|---|
| bg | #14100B | Ekran zemini |
| bgDeep | #0E0A06 | Başlık çubuğu, içe gömük alanlar (input) |
| panel | #211912 | Kartlar, alt butonlar |
| panelLight | #2D2115 | İkincil yüzeyler, stat kutuları |
| border | #4A3823 | Saç çizgisi kenarlıklar |
| gold (primary) | #C9A227 | Birincil butonlar, aktif segment |
| onPrimary | #1A1206 | Primary üstü metin/ikon |
| goldBright | #E3B341 | Vurgular, ikonlar, altın detaylar |
| accent | #B45309 | Zar orta noktası, switch aktif |
| cream | #F3EBDD | Birincil metin |
| creamDim | #B8A88F | İkincil metin |
| danger | #EF4444 | Hata / teslim ol |
| success | #22C55E | Başarı |

## Tipografi (theme.fonts)

- Display/başlık: Cormorant SemiBold (logo, skor, sonuç başlığı)
- Gövde: Montserrat 400/500/600/700
- Ölçek: başlık 15–26, gövde 13–16, etiket 11–13 (12 altı gövde yok)

## Boşluk (theme.spacing)

4 tabanlı: xs 4, sm 8, md 16, lg 24, xl 32. Bileşen içi boşluklar token'dan.

## Şekil (theme dışı sabitler)

- Kartlar: 16 köşe yarıçapı, 1px kenarlık (gölgeyle birlikte değil)
- Butonlar: hap (999) — marka şekil ailesi
- Dokunma hedefi: en az 48dp

## Hareket

- Ana ekran girişi: tek FadeInDown (550ms)
- Oyun: zar/pul animasyonları mevcut süreler (380–650ms), reduced-motion'da kısalır

## Yasaklar

- Bileşende yeni hex renk veya sihirli boşluk değeri uydurma
- Emoji ile ikon
- Oyun tahtasına (`TavlaBoard`, `BoardDice`, `Dice`, `FlyingChecker`) bu
  dosya gerekçesiyle dokunma; tahta muhafaza edilir

## Doğrulama

```bash
npm run typecheck
npm run test:engine
.agents/skills/impeccable/scripts/impeccable.cmd detect --json <değişen dosyalar>
```
