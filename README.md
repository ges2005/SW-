# BıyıkLord

İzometrik, mobil uyumlu, nokta ele geçirme odaklı bir strateji oyunu. Tarayıcıda çalışır, PWA olarak kurulabilir, Android APK olarak paketlenebilir.

## Çalıştırma
```bash
npm start        # http://localhost:8080
npm test         # oyun mantığı testleri
npm run e2e      # telefon boyutunda uçtan uca tarayıcı testi (Playwright gerekir)
npm run kredi    # can çubukları, tek kişilik 2'ye 2 ve Emeği Geçenler ekranı
npm run saka     # ☰ menüsündeki şaka tuşlarının bütün yolları
npm run dokun    # dokununca çıkan şakalar: ana ekrandaki askerler, Bıyık gürlüğü, haritadaki ağaç, göl, koyun
npm run pwa      # PWA, çevrimdışı ve yerleşim testi
npm run online   # 4 telefonla çevrimiçi oyun testi (sahte sunucu)
npm run balance  # yapay zeka zorluk dengesi ölçümü
npm run armies   # dört ordunun kazanma oranları
```

## Belgeler
- [PLAN.md](PLAN.md): mimari, aşamalar, ölçüm sonuçları
- [MEKANIKLER.md](MEKANIKLER.md): oyunun çekirdek mekanikleri
- [docs/YAYIN-VE-MOBIL.md](docs/YAYIN-VE-MOBIL.md): yayınlama (Pages), Android APK ve iOS için yapılacaklar

## Sesler
Askerlerin konuşmaları gerçek kişilere ait değildir; yapay zekâyla üretildi ([Supertonic 3](https://github.com/supertone-inc/supertonic), © Supertone Inc., OpenRAIL-M). Müzik ve savaş sesleri `scripts/sfx.py` ile sentezlenir.
