// Askerlerin sözleri: [ordu no][durum] = seçenekler. seviye üç sözlüyse yıldız sırasıyla, ötekiler rastgele çalınır. dev… anahtarları devin ağır ve kalın sesidir. Değiştirince scripts/voices.py ile kayıtlar yeniden üretilir.
export const VOICES = [
  { // Yeniçeri: Türkçe
    sec: ['Emret reis!', 'Buyur ağam!', 'Bıyığım emrinde!', 'Pala hazır!'],
    git: ['Haydi bre!', 'Yürüyün yiğitler!', 'Baş üstüne!'],
    saldir: ['Hücum!', 'Vurun aslanlarım!', 'Şunun bıyığını yolun!'],
    cekil: ['Geri çekilin!', 'Çaya gidiyoruz!'],
    olum: ['Bıyıklarım koptu!', 'Bıyıklarım uçtu!', 'Bıyıklarımı kestiler!'],
    seviye: ['Bıyıklarım uzadı!', 'Bıyıkların fenasal!', 'Bıyık çıldırdııı!'], // sırayla 1., 2. ve 3. yıldız
    kidemli: ['Reisi kaybediyoruuuz!', 'Reis gidiyor, yetişin!'],
    guc: ['Vur davula!'], dev: ['Pehlivan geldi, hoş geldi!'], zafer: ['Zafer bizim! Bıyıklar şahit!'],
    devsec: ['Söyle, yiğidim.', 'Dağ gibi buradayım.'], devgit: ['Yol açın, geliyorum.', 'Ağır ağır gidiyorum.'],
    devsaldir: ['Hepsini ezerim!', 'Bu meydan benimdir!'], devcekil: ['Peki, geri dönüyorum.'], devolum: ['Bu pehlivan yoruldu.'],
    us: ['Kaleye girdiler, yetişin!', 'Üs elden gidiyor reis!'],
  },
  { // Haçlı: İngilizce, arada Latince
    sec: ['Yes, my lord?', 'At your service!', 'My sword is yours.'],
    git: ['Onward!', 'As you command!', 'We march!'],
    saldir: ['Deus vult!', 'For the king!', 'Charge!'],
    cekil: ['Fall back!', 'Retreat, bravely!'],
    olum: ['Tell my horse, I loved him!', 'My armour, just polished!', 'Oh, dear!'],
    seviye: ['I am a sir now!', 'Knighted, at last!'],
    kidemli: ["We're losing the boss!", 'Save the old knight!'],
    guc: ['Hold the holy shield!'], dev: ['Behold, the iron giant!'], zafer: ['Victory! Tea for everyone!'],
    devsec: ['Speak, my lord.', 'I stand ready.'], devgit: ['Make way for me.', 'I am coming.'],
    devsaldir: ['I will crush them all!', 'Kneel before me!'], devcekil: ['Very well, I return.'], devolum: ['The giant has fallen.'],
    us: ['They are at the gates!', 'Defend the castle!'],
  },
  { // Sahrani: Arapça, okunduğu gibi yazılı (Türkçe ses okur)
    sec: ['Neam ya seydi!', 'Ene cahiz!', 'Tefaddal ya zaim!'],
    git: ['Yalla yalla!', 'Heyya bina!', 'Hadır!'],
    saldir: ['Hücum yalla!', 'Yalla, idribu!', 'Ya şabab, ilel kıtal!'],
    cekil: ['İrcau, yalla!', 'İlel vaha!'],
    olum: ['Ya veyli!', 'Eynel ma!', 'Ah, ya cemeli!'],
    seviye: ['Maşallah, ene batal!', 'Ene esed!'],
    kidemli: ['Ya habibi, zaim gidiyor!', 'Ya latif, zaimi kurtarın!'],
    guc: ['Asıfa geliyor, yalla!'], dev: ['Kum devi geldi, ya selam!'], zafer: ['En nasru lena! Yalla!'],
    devsec: ['Emret, büyük sultan.', 'Ben çölün deviyim.'], devgit: ['Yalla, yol açın.', 'Fırtına gibi geliyorum.'],
    devsaldir: ['Hepsini kuma gömerim!', 'Çölün gazabı geldi!'], devcekil: ['Peki, geri dönüyorum.'], devolum: ['Çöl beni geri çağırıyor.'],
    us: ['Kaleye geldiler, yalla yalla!', 'Ya latif, kale gidiyor!'],
  },
  { // Viking: Norveççe
    sec: ['Ja, høvding?', 'Øksa er klar!', 'Hva skjer?'],
    git: ['Kom igjen!', 'Vi går!', 'Fremover!'],
    saldir: ['Til kamp!', 'Knus dem!', 'For Odin!'],
    cekil: ['Trekk tilbake!', 'Tilbake til skipet!'],
    olum: ['Vi sees i Valhall!', 'Å nei, skjegget mitt!', 'Au!'],
    seviye: ['Skjegget vokser!', 'Nå er jeg sterk!'],
    kidemli: ['Vi mister høvdingen!', 'Redd sjefen!'],
    guc: ['Berserk!'], dev: ['Jotunen kommer!'], zafer: ['Seier! Skål!'],
    devsec: ['Hva vil du, høvding?', 'Jeg er klar.'], devgit: ['Nå kommer jeg.', 'Gi plass til meg.'],
    devsaldir: ['Jeg skal knuse dem!', 'Ingen kan stoppe meg!'], devcekil: ['Jeg går tilbake.'], devolum: ['Nå faller fjellet.'],
    us: ['De angriper borgen!', 'Forsvar hjemmet!'],
  },
];

// Çevrimiçi oyunda tek dokunuşla atılan laflar: ses/l-<sıra>.mp3 (scripts/voices.py üretir). ortak: 2'ye 2'de yalnızca ortağa gider
export const LAFLAR = [
  { soz: 'Gelirim, bıyığını yolarım!' }, { soz: 'Kaleni boşalt, geliyorum!' }, { soz: 'Tıraş vaktin geldi!' }, { soz: 'Bu ne biçim bıyık?' },
  { soz: 'Kaçma, çay demledim!' }, { soz: 'Helal olsun!' }, { soz: 'Yetiş ortak!', ortak: true },
];

// Düşmanın sözsüz sesleri (tür: kayıt sayısı): ses/c-<tür>-<sıra>.mp3, scripts/cries.py üretir
export const CRIES = { olum: 4, bagir: 4, dev: 3 };
