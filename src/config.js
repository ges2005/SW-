// Tüm denge değerleri tek yerde; oyun hissi buradan ayarlanır.
export const CFG = {
  mapSize: 24,
  // Ordular: görünüm (src/soldiers.js), renk, ses ve özel güç buradan gelir. Birim değerleri bütün ordularda aynıdır.
  // Hangi köşede hangi ordunun olduğu createGame({ armies }) ile seçilir (varsayılan: köşe no = ordu no).
  armies: [
    { ad: 'Yeniçeri', ikon: '🥁', color: '#c8102e', guc: 'mehter', dev: 'Dev Pehlivan', adlar: { piyon: 'Çeri', okcu: 'Kemankeş', zirh: 'Cebeli' } },
    { ad: 'Haçlı', ikon: '✝️', color: '#555b61', guc: 'kalkan', dev: 'Demir Golyat', adlar: { piyon: 'Şövalye', okcu: 'Arbaletçi', zirh: 'Muhafız' } },
    { ad: 'Sahrani', ikon: '🌪️', color: '#d9a400', guc: 'kum', dev: 'Kum Devi', adlar: { piyon: 'Faris', okcu: 'Kavvas', zirh: 'Memlük' } },
    { ad: 'Viking', ikon: '🪓', color: '#2a9d3a', guc: 'ofke', dev: 'Buz Devi', adlar: { piyon: 'Berserk', okcu: 'Baltacı', zirh: 'Huskarl' } },
  ],
  // Birim türleri (oyunda ordunun kendi adıyla görünür, bkz. armies.adlar): piyon > okçu > zırhlı > piyon (taş-kağıt-makas). cost: üretim süresi çarpanı, slots: kapasitede kapladığı yer
  types: {
    piyon: { label: 'Kılıçlı', hp: 250, dmg: 10, cooldown: 0.8, range: 1.1, speed: 2.2, cost: 1, slots: 1, vision: 5, beats: 'okcu' },
    okcu:  { label: 'Okçu',  hp: 150, dmg: 9,  cooldown: 1.0, range: 3.2, speed: 2.0, cost: 1.1, slots: 1, vision: 6, beats: 'zirh' },
    zirh:  { label: 'Kalkanlı', hp: 350, dmg: 7, cooldown: 0.9, range: 1.1, speed: 1.6, cost: 1.3, slots: 1, vision: 4, beats: 'piyon' },
    // dev: en güçlü, en dayanıklı, en yavaş; vuruşu hedefin çevresine de sıçrar. Takımda en fazla bir tane, yeterli nokta ister.
    dev:   { label: 'Dev', hp: 1100, dmg: 34, cooldown: 1.8, range: 1.4, speed: 1.1, cost: 5, slots: 2, vision: 4, beats: null, max: 1, minPoints: 3, splash: 1.2, splashMult: 0.5 },
  },
  counter: { advantage: 1.5, disadvantage: 0.75 },
  // Tecrübe: verilen hasar (düşmanın canına oranı) + yenen hasar (kendi canına oranı) x wound + öldürme başına 1 (dev 3). Eşik geçilince seviye atlar.
  levels: { xp: [0, 2.5, 6.5, 13], mult: [1, 1.2, 1.4, 1.55], heal: 0.25, wound: 0.3 },
  // Dinlenme: kendi noktasının yanında, son çatışmadan `calm` sn sonra saniyede canının `rate` kadarı iyileşir.
  rest: { radius: 2, calm: 4, rate: 0.03 },
  // Şifa ve yağmur yere bağlı kalır: `over` sn boyunca o an alanda olanlara işler. Oranlar en yüksek cana göredir ve bütün süre alanda
  // kalana toplam etkidir; burst: ilk anda inen pay (yağmurdan hemen çıkan bile bu kadarını alır).
  // Yetenekler: şifa ve ok yağmuru herkeste, üçüncüsü ordunun kendi gücü. Alan etkili, bekleme süreli. Başlangıçta beklenir.
  skills: {
    sifa:   { ad: 'Şifa', kisa: 'Şifa', ikon: '💚', radius: 3.2, heal: 0.3, over: 5, cd: 45, renk: '#4cd964' },
    yagmur: { ad: 'Ok Yağmuru', kisa: 'Yağmur', ikon: '☄️', radius: 2.6, dmg: 0.25, dmgDev: 0.15, burst: 0.4, over: 5, cd: 40, renk: '#ff7a3d' },
    mehter: { ad: 'Mehter', kisa: 'Mehter', ikon: '🥁', radius: 3.4, dur: 8, cd: 45, dmgMult: 1.3, renk: '#e8323c', ipucu: 'dostlar daha sert vurur' },
    kalkan: { ad: 'Kutsal Kalkan', kisa: 'Kalkan', ikon: '✝️', radius: 3.4, dur: 5, cd: 45, takenMult: 0.5, renk: '#dfe8ff', ipucu: 'dostlar yarı hasar alır' },
    kum:    { ad: 'Kum Fırtınası', kisa: 'Fırtına', ikon: '🌪️', radius: 3.4, dur: 6, cd: 45, foe: true, speedMult: 0.55, rangeMult: 0.65, atkMult: 0.8, renk: '#e6b655', ipucu: 'düşman yavaşlar, menzili kısalır' },
    ofke:   { ad: 'Öfke', kisa: 'Öfke', ikon: '🪓', radius: 3.4, dur: 7, cd: 45, leech: 0.5, renk: '#58c26a', ipucu: 'dostlar vurdukça iyileşir' },
  },
  skillStartCd: 30,
  // Birlikte yürüyüş sırası: önden arkaya türler, bir sıradaki en çok asker, sıra ve asker aralığı (kare).
  // Beklenen: en geridekine göre yavaşlanır; `far` kareden çok geride kalan beklenmez.
  formation: { order: ['zirh', 'dev', 'piyon', 'okcu'], row: 5, depth: 0.85, gap: 0.75, devGap: 1.3, far: 7 },
  sight: 4,
  retreatSpeed: 1.25, // geri çekilen asker bu kadar hızlı koşar
  // Görüş alanı (kare). Sis yalnızca oyuncu takımı için uygulanır.
  fog: { enabled: true, point: 5, base: 7 },
  // Ele geçirme (sn): boş nokta, rakibin noktası, ana üs. İçeride rakip varken durur; başında kimse kalmazsa `decay` sn'de geri söner.
  // Ortadaki saray geç alınır (sn): boş, rakibin.
  capture: { radius: 1.4, neutral: 6, owned: 12, base: 18, decay: 12, rescue: 4, saray: [9, 14] },
  // Binalar: her birinin sahibine kattığı. Oyundaki bilgi kartı da bu sayıları okur (src/binakart.js).
  //  yer: asker yeri, hiz: askerlerin geliş hızına eklenen pay, guc: yeni askerin canına ve herkesin hasarına eklenen pay
  // Zenginliğin yarısı kalelerden uzakta, ortadadır: dört kışla iki komşunun tam arasında, saray herkese eşit uzaklıkta durur.
  buildings: {
    ana:     { ad: 'Kale', yer: 4 },
    eko:     { ad: 'Köy', yer: 1, hiz: 0.15 },
    demirci: { ad: 'Demirci', yer: 1, guc: 0.1 },
    kule:    { ad: 'Kule', yer: 1 },
    kisla:   { ad: 'Kışla', yer: 3 },
    saray:   { ad: 'Saray', yer: 4, hiz: 0.3 },
  },
  // Kule ve kale yakındaki düşmana ateş eder
  tower: { range: 4.5, dmg: 14, cooldown: 1.2 },
  economy: {
    start: 2, // başlangıç askeri
    spawnBase: 15, spawnMin: 5, // sn: spawnBase / (1 + binaların hızı), en az spawnMin
    capMax: 20, // hiçbir takım bunu geçemez (telefon akıcı kalsın; dev 2 yer tutar)
  },
  // Geri dönüş mekaniği: ana noktalar da kule gibi yakındaki düşmana ateş eder. Erken elenmeyi zorlaştırır, oyunu uzatır.
  // (Üretim hızı lastik bandı denendi: kartopunu kırıyor ama zorluk sıralamasını bozuyor, bu yüzden kaldırıldı.)
  baseTower: true,
};
