# Lisanslar ve Kaynak Notları

Bu proje sıfırdan, temiz TypeScript ile yazılmıştır. Referans olarak incelenen
dış projelerden **kod, ağırlık (neural-net weights) veya varlık kopyalanmamıştır**.
Aşağıdaki liste, yalnızca hangi projelerin fikir/UX/algoritma referansı olarak
incelendiğini ve lisans durumlarını kayıt altına alır.

| Proje | Lisans | Kullanım |
|---|---|---|
| `clavierhaus/gnubg-android` | GPL-3.0 | Davranış referansı. Kod/ağırlık kullanılmaz. `gnubg` CLI yalnızca ileride, pakete dahil edilmeyen offline benchmark oracle olarak değerlendirilebilir. |
| `BoldBlot/backgammon-plyground` | AGPL-3.0 | Kavram referansı (hamle notlandırma, maç incelemesi). Kod kullanılmaz. |
| `KilledByAPixel/Backgammonics` | GPL-3.0 | UX referansı (koç açıklamaları, hata sınıflandırması). Kod/ağırlık kullanılmaz. |
| `dabisa/Backgammon` | Lisans dosyası yok (tüm hakları saklı) | Yalnızca TD-Gammon yaklaşımı bilgisi. Hiçbir içerik kullanılmaz. |
| `nodots/backgammon-ai` (`@nodots/*`) | GPL-3.0 (npm) | Uygulama paketine **dahil edilmez**. |

Kendi kodumuz MIT lisanslıdır (bkz. kök `package.json`).

Not: İleride GNU Backgammon tabanlı bir "Uzman" ipucu servisi eklenirse, lisans
yükümlülükleri (GPL kaynak sunma vb.) o servisin ayrı süreç olarak dağıtılmasını
ve zincirleme lisans koşullarının ayrıca değerlendirilmesini gerektirir.
