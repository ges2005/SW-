// Tüm denge değerleri tek yerde; oyun hissi buradan ayarlanır.
export const CFG = {
  mapSize: 24,
  // ordu: takımın asker görünümü (src/soldiers.js); yalnızca görsel, değerler bütün ordularda aynı
  teams: [
    { name: 'Mor', ordu: 'Yeniçeri', color: '#b400b4' },
    { name: 'Gri', ordu: 'Haçlı', color: '#555b61' },
    { name: 'Sarı', ordu: 'Çöl', color: '#d9a400' },
    { name: 'Yeşil', ordu: 'Viking', color: '#2a9d3a' },
  ],
  // Birim türleri: piyon > okçu > zırhlı > piyon (taş-kağıt-makas)
  types: {
    piyon: { label: 'Piyon', hp: 100, dmg: 10, cooldown: 0.8, range: 1.1, speed: 2.2, cost: 1, vision: 5, beats: 'okcu' },
    okcu:  { label: 'Okçu',  hp: 60,  dmg: 9,  cooldown: 1.0, range: 3.2, speed: 2.0, cost: 1.2, vision: 6, beats: 'zirh' },
    zirh:  { label: 'Zırhlı', hp: 140, dmg: 7,  cooldown: 0.9, range: 1.1, speed: 1.6, cost: 1.5, vision: 4, beats: 'piyon' },
  },
  counter: { advantage: 1.5, disadvantage: 0.75 },
  // Özel yetenekler: her takımın üçü de var; alan etkili, bekleme süreli. Başlangıçta 15 sn beklenir.
  skills: {
    sifa:   { ad: 'Şifa', kisa: 'Şifa', ikon: '💚', radius: 3.2, heal: 0.3, cd: 45, renk: '#4cd964' },
    yagmur: { ad: 'Ok Yağmuru', kisa: 'Yağmur', ikon: '☄️', radius: 2.6, dmg: 45, cd: 35, renk: '#ff7a3d' },
    hiz:    { ad: 'Hız', kisa: 'Hız', ikon: '⚡', radius: 3.4, dur: 6, mult: 1.6, atkMult: 1.5, cd: 40, renk: '#5ac8fa' },
  },
  skillStartCd: 15,
  sight: 4,
  // Görüş alanı (kare). Sis yalnızca oyuncu takımı için uygulanır.
  fog: { enabled: true, point: 5, base: 7 },
  capture: { radius: 0.9, seconds: 2.5 },
  // Nokta türleri
  //  ekonomi: üretim hızı/kapasite/güç buff'ı (hepsi bunu sağlar)
  //  demirci: ek buff sağlar (2 nokta gibi sayılır)
  //  kule: yakındaki düşmana ateş eder
  tower: { range: 4.5, dmg: 8, cooldown: 1.2 },
  economy: {
    spawnBase: 6, spawnPerPoint: 0.6, spawnMin: 1.5, // saniye
    capBase: 6, capPerPoint: 3,
    buffPerPoint: 0.05, // sahip olunan her ek nokta için hp/hasar çarpanı
  },
  // Geri dönüş mekaniği: ana noktalar da kule gibi yakındaki düşmana ateş eder. Erken elenmeyi zorlaştırır, oyunu uzatır.
  // (Üretim hızı lastik bandı denendi: kartopunu kırıyor ama zorluk sıralamasını bozuyor, bu yüzden kaldırıldı.)
  baseTower: true,
};
