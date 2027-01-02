# Proje Planı — BıyıkLord (izometrik strateji, tarayıcı, mobil öncelikli)

Karar: izometrik görünüm, tarayıcıda çalışan web oyunu, her aşamada telefon düşünülür.
Bu oyun School Wars'ın kopyası değil; çekirdek mantığı (nokta ele geçirme → üretim/kapasite/buff → savaş) alıp çok daha gelişmiş bir oyuna dönüştürmek için bir temel.

## Mimari (katmanlar ayrı)
| Katman | Dosya | Görev |
|---|---|---|
| Denge değerleri | `src/config.js` | Tüm sayılar tek yerde |
| Oyun mantığı | `src/sim.js` | Saf mantık; çizim ve girdiden bağımsız, Node'da test edilir |
| Yapay zeka | `src/ai.js` | Takım karar verme |
| Çizim + izometrik dönüşüm | `src/iso.js` | Canvas; tıklama ve çizim aynı dönüşümü kullanır |
| Girdi | `src/input.js` | Pointer Events: dokunma ve fare aynı kod |
| Birleştirme | `src/main.js`, `index.html` | Döngü, HUD, butonlar |

Mantık ayrı olduğu için çizim/girdi değişse (başka kamera, yeni ekran) mantık bozulmaz. Uygulamaya çevirirken (Capacitor / Electron) aynı kod paketlenir.

## Mobil kuralları
- Tek parmak = tek sol tık: dokun→seç/gönder, sürükle→kaydır, basılı tut+sürükle→kutu seçimi, iki parmak→yakınlaştır.
- Dokunma hedefleri en az 48px; "Hepsi / İptal / Üs" butonları baş parmak bölgesinde (sol alt), mini harita sağ altta.
- `touch-action:none`, güvenli alan (çentik) boşlukları, `devicePixelRatio` desteği.
- Küçük ekranda başlangıç yakınlaştırması düşük; HUD tek satır.
- Her yeni özellik için kural: "parmakla nasıl yapılır?" sorusu cevaplanmadan eklenmez.

## Şu an çalışan (Aşama 1 prototip)
24x24 izometrik harita, 4 takım (köşelerde), 21 nokta (simetrik dizilim, 4 tür), noktada bekleyerek ele geçirme, nokta sayısına bağlı üretim hızı / kapasite / güç buff'ı, otomatik savaş, 3 yapay zeka takımı, mini harita, mobil girdi.
`npm start` ile http://localhost:8080 adresinde açılır. `npm test` mantık testini koşar.

**Geçici kararlar (değiştirilebilir):** ana noktası düşen takım elenir, kalan tek takım kazanır; buff her ek nokta için +%5 hp/hasar; üretim 6sn'den noktayla azalır (en az 1.5sn); kapasite 6 + 3/nokta.

## Tamamlanan aşamalar
- **Aşama 1 — Hissiyat:** yürüme sekmesi, vuruş atılması, kıvılcım, ölüm efekti, ele geçirme dalgası, üretim halkası, WebAudio sesleri (mobilde ilk dokunuşta açılır, ses düğmesi var). Efektler `src/fx.js`, sesler `src/audio.js`; mantık yalnızca olay (`events`) üretir.
- **Aşama 2 (kısmen) — Derinlik:**
  - Birim türleri: Piyon > Okçu > Zırhlı > Piyon (üstünlük x1.5, dezavantaj x0.75). Okçu menzilli (3.2), zırhlı yavaş ve dayanıklı, her tür farklı üretim maliyetinde. Üretilecek tür sol alttaki ⚔️ 🏹 🛡️ butonlarıyla seçilir.
  - Nokta türleri: ekonomi (köy), demirci (buff için 2 nokta sayılır), kule (yakın düşmana ateş eder). Amblemler işlevine göre: köy 🏠, örs, nişangâh, ana üs için kale.
  - Yapay zeka, en kalabalık düşman türünü yenen türü üretir.
  - Test: türlerin 1'e 1 düello sonuçları ve kule hasarı `npm test` içinde.

- **Aşama 2b — Sis ve görüş (`src/vision.js`):** her birimin görüş menzili türe bağlı (okçu 6, piyon 5, zırhlı 4), sahip olunan noktalar 5, ana nokta 7 kare görüyor. Üç durum: keşfedilmemiş (koyu), görülmüş ama şu an görünmeyen (yarı soluk, noktalar son bilinen sahibiyle çizilir), görünen. Sisteki düşman birimleri, vuruş efektleri ve sesleri oyuncuya sızmaz. Mini harita da aynı sisi uygular. `CFG.fog.enabled` ile kapatılabilir.
  - Bilinen sınır: yapay zeka takımları sisten etkilenmiyor (tüm haritayı görüyor). Zorluk seviyeleri aşamasında kendi görüşleriyle sınırlanacak.

- **Aşama 3 — Komutlar (düğmeleri sonradan harekete çevrildi, aşağıdaki "Dokunmatik-öncelikli kontrol" maddesine bak):**
  - Kipler (önceden sağdaki buton, şimdi dokun=saldır / basılı tut=koş): **⚔️ Saldır** (varsayılan; yolda gördüğü düşmanı kovalar, sonra yoluna devam eder) ve **🏃 Yürü** (düşmanı yok sayıp koşar, geri çekilme için).
  - **Asker modu (seçiliyken iki resimli düğme):** Saldırı (elde kılıç, varsayılan): boştayken türünün görüş yarıçapındaki düşmanı kovalar, görüşünden çıkınca bırakır. Savunma (kında kılıç): durduğu noktanın görüş yarıçapına giren düşmana gider, sonra yerine döner; başında küçük kın simgesi. Yolda her iki mod da eskisi gibi. Yapay zekanın askerlerinde mod yoktur (`stance: ''`).
  - **✋ Dur:** hedefi iptal eder, mevzi tutar (yalnızca menzildeki düşmana vurur, kovalamaz).
  - **Gruplar 1-3:** yalnızca klavye kısayoluyla (Ctrl+1-3 kaydet, 1-3 seç); düğmeler kaldırıldı.
  - **Çift dokunma:** bir birime iki kez dokununca ekrandaki aynı türden tüm birimler seçilir.
  - Masaüstü bonusu (isteğe bağlı): 1-3 seç, Ctrl+1-3 kaydet, S dur, Esc seçimi bırak, ok tuşları kaydır, sağ tuşla sürükle kaydır.

- **Aşama 4 — Yapay zeka (`src/ai.js`):**
  - Açılışta zorluk menüsü (Kolay / Normal / Zor, seçim hatırlanır).
  - Yapay zeka **sisle sınırlı**: nokta konumlarını bilir ama sahibini ancak gördüğünde öğrenir, düşmanı yalnızca kendi görüşündeki kadar bilir.
  - Davranışlar: görülen düşmana karşı tür seçimi, savunma (yeterince güçlüyse tehdit eden düşmana gider), yakın tarafsız noktalara küçük ekiplerle genişleme, görülmemiş noktaya keşif birimi, birim toplanınca saldırı dalgası, ele geçirme sürerken birimleri başka işe çekmeme.
  - Zorluklar: Kolay yavaş düşünür, bazen hiçbir şey yapmaz (`lazy`), hedefi sık sık rastgele seçer (`sloppy`), savunma/keşif/karşı tür yok. Normal tam davranış seti. Zor daha sık düşünür (1 sn) ve daha küçük dalgalarla (4) erken baskı yapar. Hile (gizli bonus) yok.
  - **Ölçüm** (`node test/ai-balance.js zor,normal,zor,normal 8 600`, köşegen ikili düzen, 64 oyun): ortalama nokta zor 6.3 / normal 2.9; normal 6.0 / kolay 3.2; zor 5.5 / kolay 3.5. Sıralama zor > normal > kolay.
  - **Öğrenilenler:** (1) Zırhsız "geri çekilme" (Yürü kipiyle kaçış) birimleri arkadan öldürttüğü için yapay zekayı zayıflattı, kaldırıldı. (2) Ele geçirme 2.5 sn sürdüğü için birimleri hemen başka işe çekmek ağır bedel; (3) denge ölçümünde zorlukları köşegen ikili düzenle karşılaştırmak şart, yoksa zayıf komşusu olan taraf yanlış yüksek görünür.

- **Aşama 5 — İçerik:**
  - **Harita üretimi (`src/mapgen.js`):** seed'li rastgele harita. Bir sektör üretilip 4 köşeye 90° döndürüldüğü için her takım için birebir adil; her sektörde en az 1 demirci, 1 kule ve 2 ekonomi noktası, noktalar arası en az 2.8 kare. Seed 0 = klasik sabit harita. Aynı seed her zaman aynı haritayı verir ("Harita #123" etiketi). Testler: tekrarlanabilirlik, 4 köşenin eşitliği, sınırlar, türler.
  - **Takım sayısı:** 1, 2 veya 3 rakip; kullanılmayan köşe tarafsız noktaya dönüşür.
  - **Bölümler (`src/levels.js`):** Öğretici + 5 bölüm (rakip sayısı, zorluk ve harita artarak), kilit açma, ilerleme `localStorage`'da; bitişte "Sonraki bölüm".
  - **Hızlı oyun:** zorluk, rakip sayısı (1-3), rastgele/klasik harita seçimi.
  - **Öğretici (`src/tutorial.js`):** 7 adımlık rehber; her adım yapılınca otomatik ilerler (seçme, gönderme, ele geçirme, üretim türü, kamera, grup, sis ve amaç). "Atla" düğmesi var; öğretici bölümünde rakip ilk 150 saniye hareketsiz.
  - Bilinmeyen: rastgele haritalarda yapay zekanın dengesi ayrıca ölçülmedi (yalnızca çalıştığı test edildi).

- **Dengeleme ve geri dönüş (goal 2. madde):**
  - Zorluk sıralaması rastgele haritalarda da korunuyor (`RAND=1 node test/ai-balance.js ...`). 96 oyunluk örnekte zor normale göre +%42 (klasik) / +%49 (rastgele) nokta. Normal kolaya göre ise yalnızca 32 oyunluk örnekte ölçüldü (klasik 5.7 / 3.7, rastgele 8.0 / 2.0); bu daha gürültülü.
  - Kartopu ölçümü (`node test/snowball.js 100`): taban çizgide 120. saniyedeki lider sonda %91 önde, ortalama oyun 139 sn, oyunların yarısı 120 sn'ye varmadan bitiyor.
  - **Denenen 1:** üretim süresi lastik bandı (liderin %50 altındaki takım hızlanır): sonuç değişmedi (%94).
  - **Denenen 2:** güçlü lastik bant (%70 / x0.4): lider-kalma %55'e düştü ama zorluk sıralaması bozuldu (kolay, normali geçti) → **kaldırıldı**. Beceri farkı ile kartopu aynı şey; ikisini birden korumak için zayıf mekanik gerekir.
  - **Seçilen:** ana noktalar kule gibi ateş eder (`CFG.baseTower`). Erken elenmeyi zorlaştırıyor: 120 sn'ye ulaşan oyun 53'ten 72'ye, ortalama süre 139'dan 161 sn'ye çıktı. Lider-kalma oranı (%92) pek değişmedi; yani kartopu tamamen çözülmedi, yalnızca geri dönüş penceresi uzadı. Kalan iş: daha ince bir mekanik (örn. kuşatma bonusu, nokta kaybında kademeli kayıp).

- **Aşama 6 — Paketleme (goal 3-6. maddeler):**
  - **PWA:** manifest, 192/512/maskable ikonlar, çevrimdışı hizmet çalışanı, dikey ve yatay düzen. `npm run pwa`: Chromium kurulabilirlik denetimi hatasız, çevrimdışı açılış çalışıyor, 4 ekran boyutunda (390x780, 780x390, 360x640, 844x390) kontroller çakışmıyor ve ekran dışına taşmıyor. `/SW-/` alt yolunda (GitHub Pages) çevrimdışı çalıştığı ayrıca doğrulandı.
  - **Yayın:** `.github/workflows/pages.yml` (testler geçerse Pages'e yayın). Çalıştırılmadı; etkinleştirme adımları `docs/YAYIN-VE-MOBIL.md`.
  - **Android:** Capacitor 8 projesi (`android/`), özel simge ve açılış ekranı, tam ekran tema, `.github/workflows/android.yml` (debug APK). **Derleme doğrulanamadı:** bu ortamda Google Maven/SDK erişimi yok (`./gradlew tasks` → 403). İlk gerçek doğrulama GitHub Actions çalıştırmasıdır.
  - **iOS:** yapılmadı, gereksinimler `docs/YAYIN-VE-MOBIL.md` içinde.

- **iPhone geri bildirimi (ilk gerçek cihaz testi):**
  1. *Dokunulan yere gitmiyordu:* iki neden. (a) Tuval CSS'te `100vh`, çizim alanı `innerHeight` idi; iPhone Safari'de adres çubuğu açıkken ikisi farklı olduğu için tuval dikeyde esniyor, hedef ~3 kare kayıyordu (simülasyonla yeniden üretildi: hata 2.9 kare → 0). Çizim boyutu artık tuvalin gerçek boyutundan alınıyor, dokunma koordinatı ölçekle düzeltiliyor, yeniden boyutlanınca yakınlaştırma sıfırlanmıyor. (b) Birime dokunma testi gövdenin 18 px **altını** ölçüyordu (işaret hatası); gövdeye dokununca tanımıyordu. Düzeltildi, dokunma alanı da büyütüldü.
  2. *Seçimi bırakamıyordu:* "İptal" düğmesi "✕ Bırak" oldu ve seçim varken sarıya dönüyor; seçili birime tekrar dokunmak da seçimi kaldırıyor.
  3. *Çoklu seçim zordu:* yeni **▭ Kutu** kipi: açıkken tek parmakla sürükleyip çerçeve çizilir, birime dokunmak seçime ekler/çıkarır. İki parmakla hem yakınlaştırma hem kaydırma. Basılı tutma süresi 350→300 ms. Öğretici metni güncellendi.
  Testler: `test/e2e.cjs` bu üç senaryoyu (ölçü kayması, bırakma, kutu/ekleme) gerçek dokunma olaylarıyla sınıyor.

- **Dokunmatik-öncelikli kontrol (kullanıcı geri bildirimi: "çok tuş, modern değil"):** sürekli görünen düğme sayısı 12'den 4'e indi (3 üretim kartı + ses); ✋ Dur ve ✕ yalnızca seçim varken beliriyor. Hareketler (`src/input.js`):
  - birime dokun = seçime ekle/çıkar; çift dokun = ekrandaki aynı tür; üsse dokun (seçim yokken) = hepsi
  - boş yerde sürükle = çerçeveyle seç; **iki parmak** = kaydır + yakınlaştır (tek parmakla kaydırma bilerek kaldırıldı)
  - birimden sürükle ve bırak = ok çizer gibi gönder (seç + gönder tek hareket)
  - seçiliyken boşa dokun = saldır; boşa **basılı tut** = savaşmadan koş (geri çekilme)
  - görsel geri bildirim: hedef halkası, kesik çizgi yol, ok; saldır sarı, koş mavi
  - kaldırılanlar: Hepsi, İptal/Bırak, Üs, Kutu, Saldır/Yürü kipi, grup düğmeleri (klavye kısayolları 1-3, S, Esc duruyor)
  - Bilinen bedel: tek parmakla kaydırma yok. Harita küçük olduğu için sorun olmaması bekleniyor, cihazda doğrulanmadı.

- **Seçim ve nokta görünümü (kullanıcı isteği):**
  - Nokta üstündeki ele geçirme barı kaldırıldı. Tarafsız nokta **silik gri**, ele geçirilince **takımın rengi** (beyaz sembol); ele geçirme sürerken karo rengi gri→takım rengi yavaşça geçiş yapar. Piksel ölçümüyle test edildi.
  - **Emirden sonra seçim kendiliğinden bırakılır** (saldır, ok ile gönder, basılı tutup koş). Başka birine dokununca önceki emir bozulmaz. Tüm kendi birimlerinin yolu (kesik çizgi + hedef) seçili olmasa da görünür.
  - **İki parmakla tek sefer dokunma = iptal** (zamanlama gerektirmez): seçim varsa bırakır, yoksa son emri (5 sn içinde) geri alır. Kayma/yakınlaşma olmayan, 350 ms'den kısa iki parmak dokunuşu sayılır; kaydırma/yakınlaştırma ile karışmaz.
  - **Boşa çift dokunma (tek parmak, art arda iki kez) = emri geri al + seçimi bırak** (yanlış seçildiyse). İlk dokunuş emri verir ve önceki durumu saklar, ikincisi (600 ms, 90 px içinde) eski durumu geri yükler ve "Emir geri alındı" mesajı gösterir. (İlk sürümde pencere 320 ms idi; gerçek iPhone denemesinde çift dokunma çoğu zaman daha yavaş çıktığı için genişletildi.)
  - ✋ Dur artık seçimle çalıştığı için, durdurmak istenen birimler önce seçilir (üsse dokun = hepsi).

## Kullanıcı geri bildirimi: komut, zemin ve ele geçirme (yapıldı; yukarıdaki eski kararların yerine geçer)
- **Git emri (`commandGo`):** dövüşen asker savaşı hemen bırakıp gider; yakındaki düşmandan uzağa gönderilen de öyle. Boştaki asker yolda düşman görürse savaşır.
- **↩ Çekil:** ana üsse, 1,25 hızla (`retreatSpeed`), kimseye vurmadan. Yapay zeka eskisi gibi en yakın noktasına çekilir.
- **Seçim yuvarlağı (`#selclear`):** yeteneklerin üstünde seçili askerleri ve sayılarını gösterir, dokununca seçim bırakılır. Boşa çift dokunmayla geri alma kaldırıldı; iki parmakla dokunma duruyor.
- **Ana üs uyarısı (`#alarm`):** düşman üsse yaklaşınca yazı, ses, mini haritada halka; dokununca kamera üsse gider.
- **Ele geçirme:** boş nokta 6 sn, rakibin noktası 12 sn, ana üs 18 sn, yarıçap 1,4. İçeride iki taraf varken durur, boş kalınca söner; ilerleme noktanın çevresinde halka olarak görünür.
- **Zemin (`src/ground.js`):** Yeniçeri çayır, Haçlı güz kırı, Sahrani kum, Viking karlı; bir kez çizilip kopyalanır, oynanışa etkisi yok.
- **Devler** insansı çizildi (Kum Devi, Buz Devi), sesleri kalınlaştırıldı. Kalkanlar büyüdü ve silahın önüne alındı.

## Sıra düzeni, tür yuvarlakları ve isimler (yapıldı)
- **Sıra düzeni (`lineUp`, `CFG.formation`):** oyuncunun birlikte gönderdiği askerler önde kalkanlı, sonra dev, kılıçlı, en arkada okçu olarak yürür; öndekiler geridekini bekler. Savaştan çıkanlar ve Çekil bu düzene girmez.
- **Tür yuvarlakları (`#groups`):** birden çok asker seçiliyken her türden kaç tane olduğu görünür; dokununca yalnızca o tür seçili kalır.
- **İsimler:** Çöl ordusu Sahrani oldu. Birimler orduya göre adlanır (`armies.adlar`); koddaki tür anahtarları (piyon, okcu, zirh) aynı kaldı.
- **Kim ne duyar:** oyuncu yalnızca kendi askerlerinin sözlerini duyar; düşmandan sözsüz bağırma, ölme ve dev kükremesi gelir (`CRIES`, `scripts/cries.py`).
- **Dev sesleri:** ayrı sözler (`dev…` anahtarları) ve kayıtlar; çalarken yavaşlatma kaldırıldı.

## 4 kişilik çevrimiçi oyun (yapıldı)
- **Kullanım:** menüde 👥 Arkadaşlarla → Oda kur → davet linki (`?oda=KOD`) ya da 6 harfli kod. 2-4 oyuncu, herkes tek; boş yerler yapay zeka ya da boş.
- **Kurucu otoriter:** oyun kuranın telefonunda çalışır (`src/online.js`). Misafir emir yollar (`src/orders.js`, sahiplik ve değerler kurucuda denetlenir), yalnızca kendi gördüğünü alır (`src/netstate.js`, sis kurucuda uygulanır). Misafir kendini hep 0 numara görür, bu yüzden arayüz kodu ortaktır.
- **Bağlantı (`src/room.js`, `src/relay.js`):** ücretsiz, hesapsız. Buluşma ortak MQTT sunucularından (emqx, hivemq, eclipse; biri yeter), ardından WebRTC ile doğrudan (10 paket/sn). Doğrudan kurulamazsa aynı sunuculardan aktarma (~5 paket/sn). Sunucudan geçen her şey oda kodundan türetilen anahtarla şifreli.
- **Kopma:** 8 sn ses gelmezse köşeyi yapay zeka yönetir, dönen oyuncu geri alır. Kurucu uygulamadan çıkarsa oyun bekler, odadan çıkarsa biter.
- **Ağ biçimi değişince** `PROTO` artırılmalı; farklı sürümler birbirine bağlanmaz ve oyuncuya söylenir.
- **Test:** `npm run online` (sahte sunucu, 4 telefon); `.github/workflows/online.yml` aynısını gerçek sunucularla dener. Geliştirme ortamının ağ geçidi WebSocket desteklemez, gerçek deneme yalnızca GitHub'da yapılabilir.
- **Sınır:** ortak sunucular garanti vermez; hepsi kapanırsa oda kurulamaz.

- **Özel yetenekler (kullanıcı isteği, 3 adet):** her takımın üçü de var, alan etkili, bekleme süreli (başlangıçta 15 sn beklenir). Değerler `CFG.skills`.
  - 💚 **Şifa:** alanda kalan dostlara 5 sn boyunca toplam %30 can (yarıçap 3,2; bekleme 45 sn).
  - ☄️ **Ok Yağmuru:** alanda kalan düşmanların 5 sn'de toplam %25 canı, devlerin %15'i; bunun %40'ı ilk anda iner, alandan çıkan kalanından kurtulur (yarıçap 2,6; bekleme 40 sn).
  - ⚡ **Hız:** alandaki dostlar 6 sn %60 hızlı koşar ve %50 hızlı vurur (yarıçap 3,4; bekleme 40 sn).
  - Kullanım (`src/input.js`, `src/main.js`): sağdaki yuvarlak düğmeye dokun, haritada parmağı bas (alan parmağın 44 px üstünde görünür), sürükleyip ayarla, bırakınca kullan. İki parmakla dokunma hedeflemeyi iptal eder. Düğmede soğuma çemberi ve kalan saniye görünür. Masaüstü: Q/W/E.
  - Yapay zeka da kullanır: kolay hiç, normal Şifa + Ok Yağmuru, zor üçünü (eşikler `DIFFICULTY[..].skills`). Zorluk sıralaması yeteneklerle yeniden ölçüldü ve korundu (6 oyun/koltuk: zor 6,8 / normal 2,3 klasik; zor 6,7 / normal 3,4 rastgele; normal 6,5 / kolay 2,2 klasik).
  - Efektler (yayılan dolgulu elips, ✚ parçacıkları, düşen oklar, hız çizgileri) ve sesler eklendi. Sim olayı: `skill`.
- **Giriş ekranı yenilendi:** logo ve degrade başlık, hareketli izometrik desenli arka plan, cam efektli seviye kartları (numara/✓/🔒 rozeti, zorluk ve rakip sayısı etiketi), seçim çipleri (emojili), parlayan BAŞLA düğmesi, bitiş ekranında 🏆/💥. `prefers-reduced-motion` desteklenir.

- **Amblem okunurluğu ve anlamı (iPhone geri bildirimi):** noktalardaki ♥ ♠ ♦ ♣ iskambil karakterleri oyunla ilgisizdi ve (metin karakteri oldukları için) iPhone'da iPhone'da emoji gibi çizilip rengini kaybedebildiği için mor zeminde zor görünüyordu. Artık işlevine uygun vektör amblemler çiziliyor (`emblemPath`/`drawEmblem`, `src/iso.js`): **köy** (ekonomi), **örs** (demirci), **nişangâh** (kule), **kale** (ana üs): ele geçirilmiş noktada **beyaz + koyu ince kenarlık**, tarafsızda silik gri. Kule amblemi kule gövdesinin üstünde. Piksel ölçümüyle test edildi.

- **Üretim, menü ve geri çekilme (kullanıcı isteği):**
  - **Üretim kartı ilerlemesi:** seçili üretim kartında sıradaki birime kalan süre dolan yeşil çember ve "n sn" olarak görünür; kapasite dolunca "Dolu". Diğer kartlar adını gösterir. (`spawnProgress` in `sim.js`)
  - **Sağ üstte ☰ menü** (ses düğmesinin yerine): oyunu duraklatır; ▶ Devam, ses aç/kapat (tercih saklanır), 🔄 Yeniden başla, 🏠 Ana menü. Başka uygulamaya geçince otomatik duraklar (iPhone). Esc masaüstünde açar/kapatır.
  - **↩ Geri çekil** (`commandRetreat`): seçili birimler savaşı bırakıp en yakın **kendi** noktasına (yoksa üsse) savaşmadan koşar, varınca mevzi tutar (kovalamaz); yeni emir bekleme durumunu bozar. Seçim varken **üsse dokunmak** da aynı komut. Seçim bırakılır; iki parmak dokunuşu geri alabilir.
  - Tasarım kararı: normal dokunuş **saldır-hareket** olarak kaldı (savaştaki birim emri alsa da dövüşür, bilinçli). Savaştan kaçmak için ↩ Çekil / üsse dokunma / boşa basılı tutma kullanılır. Bu, kuralların öngörülebilir kalmasını sağlıyor.
  - Bilinen bedel: kaçan birim sırtından vurulabilir (rakip daha hızlı ya da okçuysa); eşit hızlı rakip yakalayamaz. Yapay zeka geri çekilmeyi kullanmıyor (önceki denemede yapay zekayı zayıflatmıştı).

- **Oyun adı: BıyıkLord** (önceki: TONTON GAMES) (sayfa başlığı, giriş ekranı, PWA adı/kısa adı, iOS ana ekran etiketi, Android uygulama adı). İç kimlikler bilerek değişmedi (Android paket kimliği `io.github.ges2005.strateji`, önbellek öneki, APK artifact adı): değişirse kurulu uygulamalar güncelleme olarak tanınmaz. **Not:** iPhone ana ekran etiketi simge eklenirken okunur; eski simge eski adı gösterir, yeni ad için silip yeniden eklemek gerekir.

- **Logo (kullanıcı isteği):** siyah yeniçeri bıyığı; kıvrık uçları kavisli çelik palalara dönüşür ve kılıçlar tepede çaprazlanır (kıvılcım/ışık yok). Zemin fildişi, kabartma Selçuklu yıldızı deseni. Kaynak `icons/icon.svg`; PNG'ler, Android başlatıcı simgeleri ve açılış ekranları bundan üretildi. Giriş ekranı PNG kullanır (SVG'deki bulanıklık süzgeçleri animasyonda pahalı).

- **Ordular (kullanıcı isteği):** mor = Yeniçeri (oyuncu), gri = Haçlı, sarı = Çöl savaşçısı, yeşil = Viking. Her ordunun piyon/okçu/zırhlısı ayrı kıyafet ve silahla `src/soldiers.js` içinde vektör çizilir; bekleme, yürüme, vuruş (savurma, mızrak dürtme, yay germe, arbalet kurma, balta fırlatma) ve devrilerek ölme hareketleri vardır. **Yalnızca görsel**: değerler bütün ordularda aynı, denge değişmedi. Vuruş hareketi `cd` alanından hesaplanır, sim'e yeni durum eklenmedi (yalnızca `death` ve `hit` olaylarına çizim bilgisi).

- **CI'da yakalanan test kırılganlığı:** kedi amblemi sürümünde Pages iş akışının e2e adımı bir testte düştü ("seçiliyken üsse dokunmak geri çekilmeyi başlatıyor") ve yayın (deploy) atlandı. Neden ürün hatası değil, testin zamanlamasıydı: birimler üsse 1,5 kare uzaktaydı, çekilme ~0,6 sn sürüyor ve yavaş CI'da test bakana kadar bitmişti. Düzeltme: birimler 5 kare uzağa konuyor (çekilme ~2,3 sn), varış `waitForFunction` ile bekleniyor. Üç paralel koşuyla yük altında doğrulandı. Not: test kapısı yayını bilerek engelliyor; testi atlamak yerine kök neden düzeltildi.

- **Dokunma düzeltmeleri (iPhone geri bildirimi):**
  - **Yeteneği sürükleyerek kullan:** düğmeyi basılı tutup doğrudan haritaya sürükle, alan parmağın 44 px üstünde görünür, bırakınca kullanılır. Düğmenin yakınında (50 px) bırakırsan **iptal** olur. Eski yol da duruyor: dokun, sonra haritada basılı tutup ayarla, bırak. Soğumadaki düğmede sürükleme başlamaz (dokununca kalan süre görünür). (`src/main.js`; düğmelerde `touch-action:none`)
  - **Birime dokunma semantiği değişti:** seçiliyken **başka** bir birime dokunmak onu seçime **katmaz**; seçili birimleri o birimin yanına gönderir (emirden sonra seçim bırakılır). Çoklu seçim için çerçeve çizilir ya da çift dokunulur (ekrandaki aynı tür). Seçiliye tekrar dokunmak seçimi bırakır. Bilinen sınır: hareket eden birimin yanına gönderilince hedef emir anındaki konumudur (takip etmez).

## Büyük oynanış güncellemesi (eski maddelerin üstüne yazar)
- **Köşe ≠ ordu:** `CFG.armies` ordunun renk, güç, dev ve adını tutar; `createGame({ armies })` köşelere dağıtır. Hızlı oyunda oyuncu ordusunu seçer (kalan ordular rakiplere), bölümlerde Yeniçeri'dir. Yeniçeri artık **kırmızı**: ak börk, dolama, burma bıyık.
- **Değerli asker:** 2 askerle başlanır; asker yeri ve üretim hızı eldeki binalardan gelir (aşağıda "Orta alan ve binalar"), **en çok 20**. Can 2,5 kat.
- **Dev** (Dev Pehlivan, Demir Golyat, Kum Devi, Buz Devi): 2 yer, takımda bir tane, en az 3 nokta, üretimi 5 kat uzun, vuruşu çevreye sıçrar, en yavaş.
- **Tecrübe:** verilen hasar + öldürme + yenen hasarın %30'u (`levels.wound`); 2. seviye ×1,2, 3. seviye ×1,4, 4. seviye (üçüncü yıldız) ×1,55 can ve hasar. Üstünde yıldız, omuzluk ve pelerin. 3. ve 4. seviye askerin canı %30 altına inince esprili uyarı ("Reisi kaybediyoruuuz!").
- **Dinlenme:** kendi noktasında 4 sn çatışmasız duran yaralı saniyede %3 iyileşir. **Hedef seçme:** birlik seçiliyken düşmana dokun, hepsi ona odaklanır.
- **Ordu güçleri** (Hız kaldırıldı): Mehter (+%30 hasar, 8 sn), Kutsal Kalkan (yarı hasar, 5 sn), Kum Fırtınası (düşman yavaşlar, menzili kısalır, 6 sn), Öfke (verilen hasarın yarısı can olur, 7 sn).
- **Sesler:** `src/voices.js` sözleri, `scripts/voices.py` kayıtları (`ses/`), `src/voice.js` çalmayı yönetir. Model Supertonic 3 (Supertone Inc.; kod MIT, model OpenRAIL-M: ücretsiz, ticari kullanıma açık, kötüye kullanım yasak), sherpa-onnx ile çevrimdışı çalışır. Robot gibi duyulmaması için: her karakter modelin beş erkek sesinden ya da karışımlarından ayrı bir kişidir (perde oynatılmaz; yalnızca dev ve hayvanlar hariç), her söz en çok 7 kez okunur ve Whisper'ın en iyi anladığı, tonlaması en canlı okuma seçilir, sert sıkıştırma ve tekrarlı yankı yerine hafif sıkıştırma ve kısa doğal yankı vardır. Sataşmalar ve askerin kendi sözleri (`sinir`, `uyku`, `kaktus`) dört ordunun sesiyle ayrı ayrı kayıtlıdır. Sahrani'nin Arapça sözleri Arap harfleriyle okutulur; model Norveççe bilmediği için Viking sözleri İsveççe okutulur (Whisper Norveççe olarak doğru anlıyor). Kulakla dinlenmedi; ölçü anlaşılırlık ve tonlama oynaklığı.
- **Yapay zeka:** yaralıyı geri çeker (normal, zor); zor ayrıca sayıca ezilince çekilir, zayıf savunulan hedefi seçer, zayıf düşmana odaklanır.
- **Denge ölçümü:** `npm run armies` (ordular köşelerde döndürülür), `test/ai-balance.js` (zorluk sırası), `test/arena.js` (dört komutanın emirle yönettiği maç). Son ölçüm: zor, 240 oyun: Yeniçeri %23, Haçlı %26, Çöl %21, Viking %30; normal, 100 oyun: 25/26/23/26. Zorluk sırası (128'er oyun): zor–normal %33–%15, normal–kolay %45–%4 (koltuk başına kazanma). Ajan komutanlarla iki maç: birini Çöl kazandı, diğeri Haçlı–Çöl 12–12 nokta (Haçlı 10, Çöl 3 asker); iki maç denge için kanıt değildir, ama harita dışına itilme hatasını ve dev ilerlemesinin kaybolmasını ortaya çıkardı.

## Cila paketi (10 maddelik istek)
- [x] Vuruş hissi: beyaz parlama, geri yaylanma, hasar sayıları, dev vuruşunda titreme, toz, yere devrilme (`src/fx.js`, `src/soldiers.js`). Sim `hit` olayı hedefi ve hasarı taşır (`id, ft, d, k`), eski kurucuda alan yoksa efekt sade kalır.
- [x] Hareketler: 20 Hz sim adımları arası konumlar ekran hızında akar (`u.ox/oy`, `ui.alpha`); boşta bıyık burma, silah çevirme, gerinme; zafer sevinci.
- [x] Binalar: `src/buildings.js` (4 ordu + sahipsiz harabe), direkte dalgalanan sancak `src/banner.js`; ağaçlar `src/trees.js` zeminden ayrı, derinliğe göre sıralı, arkasında asker varken saydam.
- [x] Harita: yumuşak sis `src/fogview.js`, su, bulut, kuş, bölge havası `src/ambient.js`.
- [x] Ses: `scripts/sfx.py` sentezler (savaş sesleri + 4 ordu müziği, sakin/savaş katmanı); `src/audio.js` kanallar, konuşurken müzik kısılır, müzik ayrı kapatılır. Kulakla dinlenmedi, yalnızca sayısal denetlendi (perde, dikiş, seviye).
- [x] Yetenek gösterileri `src/fx.js` SKILL; kamera `src/camera.js` (tur, savurma, süzülme).
- [x] Yavaş cihaz: kare süresi 27 ms üstündeyse `ui.quality` düşer (çözünürlük, bulut, hava). "Hareketi azalt" açıksa titreme, tur ve savurma kapalıdır; testler çoğunlukla bu hâlde koşar.
- [x] Arayüz: Baloo 2 yazısı (`yazi/`, OFL), emoji yerine çizilmiş simgeler `src/icons.js`, üst bilgi, kartlarda ordunun askerleri, giriş geçidi, maç özeti `src/stats.js`.
- [x] Görünüm sekmesi `src/look.js`: bıyık, renk, sancak, sevinç. Hepsi baştan açık; çevrimiçinde `look`/`looks` alanıyla gider (isteğe bağlı, PROTO 3 sürer, `cleanLook` süzer).
- [x] Öğretici `src/tutorial.js`: komutan balonu, aydınlatma, el işareti, 13 kısa adım; rakip öğretici bitene kadar bekler. `test/ogretici.cjs` gösterilen hareketleri gerçek dokunuşla yapıp baştan sona oynar.
- [x] Bölümler: hepsi baştan açık; hedefli bölümler (`goal`: dayan + akın dalgaları, reis). (Güncel ölçüm aşağıda.)
- Oynadıkça açılan içerik YOK (istek).
- [x] Ses: her düğme tık sesi çıkarır; `src/volume.js` müzik ve ses efektleri için ayrı seviye çubuğu (duraklatma ekranı + menüdeki hoparlör), 70 = ayarlanan seviye.
- [x] Sade harita: kelebek yok, ağaç ve yer süslerinin %40'ı ayıklandı (`src/ground.js`).
- [x] iPhone'da çift dokununca sayfanın yukarı kayması: `lockPage` (`src/input.js`) ve her öğede `touch-action`.

## Orta alan ve binalar
- [x] **Her haritada orta alan var** (`src/mapgen.js`): tam merkezde bir **saray**, iki komşu kalenin arasında birer **kışla** (4 tane). Köşe başına 2 köy, 1 demirci, 1 kule. Eskiden rastgele haritaların %30'unda merkez boştu ve merkez fazladan bir şey vermiyordu. Zenginliğin yarısı ortadadır (saray 4 + kışlalar 12 = 16 asker yeri; kale çevreleri de toplam 16).
- [x] **Binaların katkısı tek tabloda** (`CFG.buildings`): kale 4 asker; köy 1 asker, %15 hız; demirci 1 asker, %10 güç; kule 1 asker, ok atar; kışla 3 asker; saray 4 asker, %30 hız. Üretim = 15 sn / (1 + hızlar), en az 5 sn. Güç artık yalnız demirciden gelir (genişleyen hem kalabalık hem çok güçlü olmasın diye nokta başına %5 kalktı).
- [x] Saray 9 sn'de (rakipten 14 sn) alınır; sancağı ve ortadaki binaların yeri sisin altından bilinir, el değiştirince herkese haber verilir. Yapay zeka orta alana fazladan yol göze alır (`WORTH`).
- [x] **Bina kartı** (`src/binakart.js`): seçim yokken binaya dokununca ne olduğu, kimin olduğu, ne kattığı çıkar; sayılar tablodan okunur. Ele geçirince binanın üstünde "+3 asker" yükselir, kaybedince ne gittiği yazar.
- [x] **Hızlı oyun:** zorluk, rakip ve harita birer düğme; seçenekler açılır pencerede (`src/secim.js`).
- [x] **Mehter:** Yeniçeri müziği "Ceddin Deden" (Kaptanzade Ali Rıza Bey, 1881-1934; kamu malı). Nota SymbTr arşivindeki transkripsiyonla karşılaştırıldı, düzen `scripts/sfx.py` içinde sentezlenir: üç zurna, kös, davul, nakkare, halile, çevgen, boru, erkek koro. Kulakla dinlenmedi; ezginin iki katmanda da doğru perdeden ve belirgin olduğu ölçüldü.
- [x] **Çift dokunuş:** seçiliyken bir yere çift dokununca varana kadar savaşmadan, durmadan gider; tek dokunuşta yolda gördüğüne saldırır. Savaştan geri çağrılan asker de peşindekilerden kurtulunca yeniden önüne çıkanla savaşır (`u.flee`).
- **Ölçüm:** ordular (zor, 160 oyun) Yeniçeri %19, Haçlı %29, Sahrani %26, Viking %27. Zorluk (16'şar oyun): zor–normal 7,3–4,3 nokta, 3–0 kazanma; normal–kolay 9,4–2,1 nokta, 9–0 kazanma. En büyük ordu ortalama 16-18 (eskiden 12), haritada aynı anda en çok 28 asker. 120. saniyedeki lider 12 oyunun 4'ünde sonda da önde. Bölümler (yapay zeka normal): dayanma akını ve reis avı için aşağıya bak.

## Alanın biçimi oyuncu sayısına göre
- [x] **`src/alan.js`:** 2 kişi dikdörtgen (14×28), 3 kişi ucu küt üçgen, 4 kişi kare (24×24). Alan bir çokgendir; `depth` kenara uzaklığı, `clamp` alanın içindeki en yakın yeri verir. Kural, sis, zemin, mini harita ve kamera sınırı buradan okur; sabit harita boyu kalmadı.
- [x] **Adalet:** `src/mapgen.js` tek bir payı üretip oyuncu sayısı kadar döndürür; kullanılmayan köşe kalmadı. Kişi başına aynı binalar (teke tekte bir köy fazla). Kışla iki komşunun arasında, saray tam ortada.
- [x] **Biz soldayız:** tek kişilikte 0. takım hep ekranın solundadır; açılışta kamera kaleyi ekranın soluna alır. Çevrimiçinde köşeler rastgeledir: kurucu `yer` sırasını gönderir, bozuksa yok sayılır. `PROTO` 5.
- [x] **Ana ekran müziği:** "Bûselik Mehter", Zurnazen İbrahim Ağa (17. yüzyıl, kamu malı), ney ve uzaktan zurnayla hafif düzen (`m-menu-sakin`). Ordu müziği savaş başlayınca çalar. Kulakla dinlenmedi; 190 notanın 190'ı doğru perdede ölçüldü. Telefonlar ilk dokunuştan önce ses çalmaz.
- [x] **Yeniçeri:** Mehter gücü %30 yerine %40 hasar. Kazanma payı 4 ve 3 kişide %27 (25 = eşit; öncesi %19).
- **Ölçüm (yapay zeka, zor):** teke tek ortalama 4 dk, 3 kişi 10-11 dk, 4 kişi 15-16 dk. Köşe payları: 2 kişi 50/50, 3 kişi (90 oyun) 38/34/28. Zorluk sırası 2 kişide 23/24 ve 24/24, 3 kişide nokta 7,6-4,9. Dayanma bölümünün akını 2 + 0,7 (30 oyunda %67), reis avı 10'da 7.

## Ana ekran düğmeleri
- [x] Ses düğmesi sol üstte, menü (☰) sağ üstte. Menüde "Nasıl oynanır?" (öğreticiyi başlatır) ve "Oyunu arkadaşına gönder" var.
- [x] **Emeği Geçenler** (eski adı Credits)**:** kullanıcı üçüncü örneği (BIYIK GECESİ) seçti. ☰ menüsünde "Emeği Geçenler". `src/kredi-sahne.js` t. saniyenin karesini çizer, `src/kredi.js` pencereyi ve saati yönetir, `kredi/film.mp4` (3,4 MB) dans videosunu, kendi müziğini ve efektleri taşır (`scripts/kredi.py` üretir). Film inmezse sahne sessiz oynar; film önceden indirilmez. Oyun müziği açılınca susar, kapanınca döner. Kel fotoğraf yerine güneş gözlüklüsü (GÜNEŞ PAŞASI), cübbeli fotoğrafta bıyık devir teslimi var. Fotoğraflar konum bilgisi olmadan kırpıldı, arkadaki klasörlerdeki adlar bulanık. Depo ve site herkese açık.

## Can çubukları
- [x] Kırmızı yalnızca bizim taraftadır ve "yetiş" demektir: bizimki yeşil, ortağınki mavi, ikisi de %40'ın altında kırmızı. Düşmanınki her zaman gri, yeni kaybettiği can turuncu (`canRengi`, `src/iso.js`). Mini haritada bizimkiler yeşil, ortağınkiler açık mavi nokta.

## 2'ye 2
- [x] **Kural** (`friend`, `src/sim.js`): takımların `taraf`ı vardır. Ortaklar birbirine vurmaz, görüşleri birdir, yetenekler ortağa da işler, ortağın binasında dinlenilir. Bina, üretim ve emirler ayrıdır. İki ortak aynı noktada beklerse ele geçirme durmaz; nokta başlayanın olur. Kalesi düşen, ortağı ayaktaysa oyunu onun gözünden izler; iki rakip de düşünce iki ortak birden kazanır.
- [x] **Yerleşim:** ortaklar hep yan yana köşededir. Tek kişilikte Hızlı oyun → Rakip → "2'ye 2" (ortak ve rakipler yapay zeka). Çevrimiçinde kurucu "2'ye 2"yi seçer, bir oyuncuya dokunarak ortağını değiştirir; eksik yerleri yapay zeka doldurur. `PROTO` 6: herkesin oyunu güncel olmalı.
- **Ölçüm (yapay zeka, zor, 72 oyun):** taraflar 41/31, ortalama 6 dk; ordular Yeniçeri 27, Haçlı 41, Sahrani 39, Viking 37 galibiyet.

## Sataşma balonları
- [x] Yalnızca çevrimiçi oyunda ☰ altındaki balon düğmesi: altı hazır laf ve 2'ye 2'de yalnızca ortağa giden "Kanki, koş!" (`LAFLAR`, `src/voices.js`). Söyleyenin askeri, adı ve lafı sol üstte çıkar, sesli okunur (`ses/l-*.mp3`). Kurucu her misafirden 1,5 saniyede bir laf kabul eder, geçersizini atar.

## Şaka tuşları
- [x] ☰ menüsünün altında her oyunda bulunan sekiz tuş var: Mağaza, Günlük ödül, Sıralama, Bizi puanla, Geri bildirim, Dil, Reklamları kaldır, Gizlilik. Hiçbiri bir işe yaramaz; her biri resimli, sesli, şıklı küçük bir şaka oynar. Mağazada para, bildirimde gönderim yoktur.
- [x] Metinler `src/sakalar.js` (41 söz), çizim ve pencere `src/saka.js`, kayıtlar `ses/k-<tuş>-<adım>.mp3` (`scripts/voices.py`). "Bıyık kılların" sayacı telefonda durur, hiçbir şey açmaz. `npm run saka` bütün yolları dört ekran boyunda dolaşır.

## Dokununca çıkan şakalar
- [x] **Ana ekrandaki askerler** (`src/gecit.js`): dokununca gıdıklanırlar, bıyıkları yüzlerinden fırlayıp geri konar. Altı kez üst üste dokununca sinirlenir, ekranın dibine kadar yürür, karşıdan bize bakıp parmağını sallayarak söylenir (`src/kizgin.js`, çizim `onden`, `src/soldiers.js`). Üstüne gidildikçe beş sözü sırayla söyler; sonuncuda pes edip bıyığını cama yapıştırır. 25 saniye rahat bırakılırsa baştan başlar.
- [x] **Haritadaki boş şeyler** (`src/surpriz.js`, çizimler `src/hayvanlar.js`): ağaçtan uyuyan asker düşer (her üçüncüde kuş çıkar), kaktüse oturan asker zıplar, gölden bıyıklı balık, buzun altından üşümüş balık çıkar, koyun laf atar, beşincide çekip gider. Yalnızca hiçbir asker seçili değilken ve sisin dışında çalışır; tamamen görüntüdür, simülasyona ve arkadaşın ekranına dokunmaz. Öğreticide kapalıdır.
- [x] **Bıyık gürlüğü** (Ayarlar): hiçbir işe yaramayan kaydırıcı. Ana ekrandaki bıyıkları köseden ekrana sığmayana kadar büyütür, telefonda hatırlanır.
- [x] Sözler `TEPKI` (`src/sakalar.js`), kayıtlar `ses/k-*.mp3`; `npm run dokun` hepsini dener. "Ver mehteri!" ile "As bayrakları" üç sesli koro, dev tellalı bağırarak okunur (`KORO`, `HAYKIR`, `scripts/voices.py`).

## Doğrulanmadı / açık işler
- Gerçek telefonda dokunma hissi, performans (çok birimli savaşlar), ses.
- Android APK derlemesi ve cihaza kurulumu; Pages yayını.
- Kartopu etkisi tam çözülmedi (lider-kalma ~%92); daha ince bir geri dönüş mekaniği gerekebilir.

## Öneriler (hedef dışı)
- Yeni birim türleri, daha çok nokta türü, çok oyunculu mod, ses/müzik içeriği, kampanya hikayesi, başarımlar.

## Sıradaki aşamalar (eski liste)

6. **Paketleme:** PWA, sonra Capacitor ile mobil uygulama.
7. **Dengeleme:** kartopu etkisini sınırlayan geri dönüş mekanikleri; tür ve nokta değerlerinin oyun testiyle ayarı.
