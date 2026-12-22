# Park Ustası — tasarım (v0.1 prototip)

## Oyun
Kuşbakışı otopark. Oyuncu kırmızı arabayı sürüp yeşil hedef alana park eder; alanın içinde, doğru yönde ve durmuş halde 0,6 sn kalınca bölüm biter.

- **Kontroller:** klavye (ok/WASD, boşluk fren, R yeniden) · dokunmatik (◀ ▶ direksiyon, R geri, ▲ gaz).
- **Fizik:** bisiklet modeli (`src/car.js`): dingil mesafesi 56, en çok 36° direksiyon, ileri 240 / geri 140 birim/sn.
- **Hasar:** 3 can. Her çarpma 1 can; 3 çarpmada bölüm başarısız.
- **Yıldız:** 3 = çarpmadan ve hedef süre içinde · 2 = en fazla 1 çarpma · 1 = park edildi.
- **İlerleme:** bir bölüm, öncekinden en az 1 yıldız alınca açılır (localStorage).
- **Kamera:** bölüm başında 1 sn tüm harita, sonra arabayı takip eden yakın görünüm; hedef ekran dışındaysa kenarda yeşil ok.

## Bölümler
Dünya 720×1280 birim. Bölümler `src/levels.js` içinde veri olarak; hedef yerin yönü `dir`: any / forward (burunla) / reverse (geri geri).
1 İlk Park · 2 Sağa Kıvrıl · 3 Geri Vites · 4 Paralel Park · 5 Açılı Park · 6 Dar Koridor · 7 Sıkı Paralel · 8 Garaj · 9 Huni Slalomu · 10 Büyük Otopark

## Yüzlerce bölüme giden yol
`src/solver.js` arabanın kendi kinematiğiyle A* araması yapar; testler her bölümün park edilebilir olduğunu kanıtlar. Sonraki adım: parçalardan (park sırası, koridor, huni dizisi, paralel sokak) bölüm üreten bir üretici + çözücüyle süzme + zorluk puanı (çözüm uzunluğu, vites değişimi, açılan düğüm sayısı).

## Sonraki fikirler
İpucu (çözücü yolu), ses, farklı araçlar (kamyonet, römork), park sensörü bip sesi, günlük bölüm, mobil (Capacitor) sürüm.

## Otomatik bölüm üretimi (v0.8)
- 1–10 el yapımı öğretici bölümler; 11+ `src/gen.js` kurallarıyla üretilir.
- Zorluk `d(n) = 1 - e^(-(n-11)/110)`: her bölümde ~%1 artar (100. ≈ 0,55, 200. ≈ 0,82), her 10. bölümde küçük bir zirve.
- 7 mekân türü sırayla açılır: dikey koridor, sıralı otopark, arka sokak, açılı park, paralel park, ev garajı, katlı otopark. Her tür ilk geldiğinde en kolay haliyle gelir.
- Zorlukla daralan ayarlar: park yeri genişliği/boyu, koridor genişliği, paralel boşluk uzunluğu, sokak genişliği ve çöp sayısı, garaj genişliği, huniler, kaç sıra, yön zorunluluğu (ileri/geri), boş komşu olasılığı.
- Harita rastgele yatay/dikey aynalanır.
- `npm run uret` (tools/uret.mjs) her bölümü çözücüden geçirir, çözülemeyende tohumu (salt) değiştirip zorluğu biraz gevşetir, par'ı çözümden hesaplar ve `src/gen-table.js`'e yazar. Kural değişirse tabloyu yeniden üret.
