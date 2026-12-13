# DESIGN_RULES

Token kaynağı: `apps/mobile/src/theme.ts` (`colors`, `fonts`, `spacing`, `iconSize`).
UI işi yapmadan önce bu dosyayı ve theme.ts'i oku; yeni renk/boşluk/yazı tipi
eklemeden önce buraya işle.

## Anchor

- Açık, ferah gündüz teması (krem zemin, tonally katmanlı beyaz paneller) +
  Material token disiplini; marka tohumu: sıcak krem masa + ceviz tahta +
  canlı amber vurgu. (2026-12: koyu "midnight" palet tek ton kahve ve
  cazibesiz kaldığı için açık temaya geçildi; referans: Play Store rakipleri.)
- Light-first; tahta (Skia) ışıklı nesne olarak öne çıkar, etrafı krem masa.

## Renk rolleri (tek kaynak: theme.colors)

| Rol | Değer | Kullanım |
|---|---|---|
| bg | #FBF3E4 | Ekran zemini (sıcak krem) |
| bgDeep | #F0E3C8 | Başlık çubuğu, içe gömük alanlar (segmented track) |
| panel | #FFFFFF | Kartlar, alt butonlar |
| panelLight | #F7ECD7 | İkincil yüzeyler, stat kutuları, ikon çipleri |
| border | #E6D3AC | Saç çizgisi kenarlıklar |
| gold (primary) | #F0A91E | Birincil butonlar, aktif segment |
| onPrimary | #2A1802 | Primary üstü metin/ikon |
| goldBright | #9C6E0B | Vurgular, ikonlar (açık zeminde okunaklı derin altın) |
| accent | #B45309 | Zar orta noktası, switch aktif |
| cream | #2E1E10 | Birincil metin (açık temada koyu ceviz; rol adı korunur) |
| creamDim | #83643F | İkincil metin |
| danger | #D92D20 | Hata / teslim ol |
| success | #178A45 | Başarı |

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
