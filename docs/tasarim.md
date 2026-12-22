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
