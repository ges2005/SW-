// Menünün işe yaramayan tuşlarının sözleri. Her tuş küçük bir konuşmadır:
//   ad, ic: tuşun yazısı ve simgesi; kim: konuşan; bas: her girişte sırayla kullanılan ilk adımlar
//   adım: r resim (saka.js), o resmin ayarı, k ses (0 Yeniçeri, 2 Sahrani, 3 Viking), soz, d şıklar [yazı, sonraki adım; null = kapat; dizi = sırayla biri]
// Sözler ses/k-<tuş>-<adım>.mp3 olarak seslendirilir; değiştirince kaydı silip scripts/voices.py çalıştırılır.
export const SAKALAR = {
  magaza: { ad: 'Mağaza', ic: 'dukkan', kim: 'Tüccar Seyfi', bas: ['a', 'b'],
    a: { r: 'dukkan', k: 2, soz: 'Elmas yok, altın yok. Bıyık var, taze geldi. Buyur!', d: [['Pala bıyık (2 çay)', 'al'], ['İkinci el bıyık (1 çay)', 'ikinci'], ['Sadece bakıyorum', 'bak']] },
    b: { r: 'dukkan', k: 2, soz: 'Hoş geldin! Geçen sattığım bıyıktan şikâyetin varsa, ben o gün yoktum.', d: [['Pala bıyık (2 çay)', 'al'], ['İkinci el bıyık (1 çay)', 'ikinci'], ['Sadece bakıyorum', 'bak']] },
    al: { r: 'kac', k: 2, soz: 'Hayırlı olsun! Yalnız bu biraz hareketli. Tutun, kaçıyor!', d: [['Paramı geri verin', 'iade'], ['Bırakın, özgür olsun', null]] },
    iade: { r: 'dukkan', k: 2, soz: 'Para mı verdin ki? Oyun bedava, üstüne bir de çay içtin.', d: [['Doğru söylüyorsun', null]] },
    ikinci: { r: 'dukkan', o: { eski: 1 }, k: 2, soz: 'Az kullanılmış, tek sahibinden. Sahibi üç gündür kapıda, geri istiyor.', d: [['Olsun, alıyorum', 'al'], ['Ver garibana', null]] },
    bak: { r: 'dukkan', k: 2, soz: 'Bakmak bedava. Dokunmak bir çay. Koklamak iki.', d: [['Kokladım bile', null]] } },
  odul: { ad: 'Günlük ödül', ic: 'hediye', kim: 'Sandık Emini', bas: ['a'],
    a: { r: 'sandik', o: { boy: 1 }, k: 0, soz: 'Bugünkü ödülün hazır. Aç bakalım!', d: [['Sandığı aç', 'b']] },
    b: { r: 'sandik', o: { boy: 0.66 }, k: 0, soz: 'İçinden bir sandık daha çıktı. Güzel başladık.', d: [['Onu da aç', 'c']] },
    c: { r: 'sandik', o: { boy: 0.4 }, k: 0, soz: 'Bunun içinde de sandık varmış. Marangoz biraz coşmuş.', d: [['Aç artık!', ['kil', 'buhar', 'corap']]] },
    kil: { r: 'odul', o: { ne: 'kil' }, k: 0, soz: 'Tebrikler, bir tel bıyık kılı kazandın! On bin tane biriktir, bıyık olsun.', d: [['Çerçeveletirim', null]] },
    buhar: { r: 'odul', o: { ne: 'buhar' }, k: 0, soz: 'Bir bardak çayın buharını kazandın! Çabuk ol, kaçıyor. Kaçtı.', d: [['Güzeldi be', null]] },
    corap: { r: 'odul', o: { ne: 'corap' }, k: 0, soz: 'Tek çorap kazandın! Eşi bir Vikingde. Git iste, biz karışmayız.', d: [['Sağ ol, kalsın', null]] } },
  sira: { ad: 'Sıralama', ic: 'kupa', kim: 'Baş Ölçücü', bas: ['a'],
    a: { r: 'kursu', k: 0, soz: 'Bıyık sıralaması burada. Cetvelle ölçüldü, torpil yok.', satir: [['1', 'Dursun Ağa', '3,40 metre'], ['2', 'Sir Ricardo', 'miğfere sığmadı'], ['3', 'Olaf', 'sakaldan ayıramadık'], ['9.999.999', 'Sen', 'yeni terlemiş']], d: [['Beni de ölç', 'olc'], ['Kaderim buymuş', null]] },
    olc: { r: 'cetvel', k: 0, soz: 'Tam üç milim! Cetvel senden utandı.', d: [['İtiraz ediyorum!', 'itiraz']] },
    itiraz: { r: 'cetvel', o: { yok: 1 }, k: 0, soz: 'Haklısın, yuvarlayalım. Sıfır.', d: [['Sormaz olaydım', null]] } },
  puan: { ad: 'Bizi puanla', ic: 'yildiz', kim: 'Gönül Alıcı', bas: ['a'],
    a: { r: 'rica', k: 0, soz: 'Oyunu sevdin mi? Kaç bıyık verirsin?', arac: 'puan', d: [['Sonra', 'sonra']] },
    sonra: { r: 'rica', o: { cay: 1 }, k: 0, soz: 'Sonra dediğin ne zaman? Ben burada beklerim. Çayım da var.', d: [['Tamam, veriyorum', 'a'], ['Bekle sen', null]] },
    az: { r: 'rica', k: 0, soz: 'Parmağın kaydı herhâlde. Dert etme, biz düzelttik.', arac: 'duzelt', d: [['El mecbur', null]] },
    bes: { r: 'rica', o: { aglar: 1 }, k: 0, soz: 'Beş bıyık! Duygulandım. Bıyığım ıslandı, kusura bakma.', arac: 'dolu', d: [['Ağlama be ağam', null]] } },
  geri: { ad: 'Geri bildirim', ic: 'laf', kim: 'Dert Memuru Dursun', bas: ['a', 'b'],
    a: { r: 'dert', k: 0, soz: 'Hayırdır, bıyıkların mı kaşındı? Ne derdin var?', d: [['Şikâyetim var', 'sikayet'], ['Bir önerim var', 'oneri'], ['Hiç, geçiyordum', 'hic']] },
    b: { r: 'dert', k: 0, soz: 'Yine mi sen? Derdin bitmedi mi be yiğidim?', d: [['Şikâyetim var', 'sikayet'], ['Bir önerim var', 'oneri'], ['Çay içmeye geldim', 'hic']] },
    sikayet: { r: 'dert', o: { kagit: 1 }, k: 0, soz: 'Yazdım. Bıyığımın altına koydum, orada güvende.', d: [['Müdürünü çağır!', 'mudur'], ['Peki, sağ ol', null]] },
    mudur: { r: 'dert', o: { isim: 'MÜDÜR', biyik: 2 }, k: 0, soz: 'Buyur, müdür benim.', d: [['Onun da müdürünü!', 'mudur2'], ['Peki müdürüm', null]] },
    mudur2: { r: 'dert', o: { isim: 'MÜDÜRÜN MÜDÜRÜ', biyik: 3 }, k: 0, soz: 'O da benim. Ama bugün izinliyim.', d: [['Pes', null]] },
    oneri: { r: 'dert', o: { kagit: 1 }, k: 0, soz: 'Çok güzel fikir! Bardağın altına altlık yaptım.', d: [['Müdürünü çağır!', 'mudur'], ['Afiyet olsun', null]] },
    hic: { r: 'dert', k: 0, soz: 'Geçerken bir tarak vur o bıyığa. Sahipsiz bahçeye dönmüş.', d: [['Vuruyorum', null]] } },
  dil: { ad: 'Dil', ic: 'kure', kim: 'Baş Tercüman', bas: ['a'],
    a: { r: 'dil', k: 0, soz: 'Hangi dilden konuşalım?', d: [['Bıyıkça', 'biyikca'], ['Vikingce', 'viking'], ['Kuş dili', 'kus']] },
    biyikca: { r: 'dil', o: { laf: 'Bıyık!' }, k: 0, soz: 'Bıyık bıyık, bıyıcık bıyık! Bıyık?', etki: 'biyikca', d: [['Yardım edin', 'don']] },
    don: { r: 'dil', o: { laf: '...' }, k: 0, soz: 'Kimse bir şey anlamadı. Türkçeye döndük.', d: [['Çok şükür', null]] },
    viking: { r: 'dil', o: { ordu: 3, laf: 'Skål!' }, k: 3, soz: 'Skol! Başka kelime bilmiyorum. Hiç de gerek olmadı.', d: [['Skål!', null]] },
    kus: { r: 'dil', o: { kus: 1, laf: 'Cik?' }, k: 0, soz: 'Cik cik. Cik? Cik cik cik!', d: [['Cik', 'kus2']] },
    kus2: { r: 'dil', o: { kus: 1, laf: 'Cik!!' }, k: 0, soz: 'Çok ayıp ettin. Kuşlar bunu duymasın.', d: [['Özür cik', null]] } },
  reklam: { ad: 'Reklamları kaldır', ic: 'megafon', kim: 'Reklam Memuru', bas: ['a'],
    a: { r: 'dert', o: { isim: 'REKLAM MEMURU', biyik: 5 }, k: 0, soz: 'Oyunda hiç reklam yok. Kaldırasın diye bir tane koyduk.', d: [['Getir bakalım', 'b'], ['Dokunma, kalsın', null]] },
    b: { r: 'reklam', k: 0, soz: 'Kapatmak için çarpıya dokun. Kolay gelsin!', arac: 'carpi', d: [['Pes ediyorum', 'pes']] },
    c: { r: 'sevinc', k: 0, soz: 'Helal olsun! Reklamı kaldırdın, geriye parmak yorgunluğu kaldı.', d: [['Çayımı alırım', null]] },
    pes: { r: 'reklam', k: 0, soz: 'Reklam kazandı. Berber Nuri selam söyledi.', d: [['Aleyküm selam', null]] } },
  gizli: { ad: 'Gizlilik', ic: 'goz', kim: 'Bir çalı', bas: ['a'],
    a: { r: 'cali', k: 0, soz: 'Burada kimse yok. Yürü git.', d: [['Seni görüyorum', 'gor'], ['Bıyığın dışarıda kalmış', 'biyik']] },
    gor: { r: 'cali', k: 0, soz: 'Göremezsin. Ben çalıyım.', d: [['Çalılar konuşmaz', 'konusmaz']] },
    konusmaz: { r: 'cali', o: { sus: 1 }, k: 0, soz: 'Haklısın. Hışır, hışır, hışır.', d: [['Rüzgârdır herhâlde', null]] },
    biyik: { r: 'cali', o: { tirtil: 1 }, k: 0, soz: 'Ne bıyığı? O bir tırtıl. Adı Kâmil.', d: [['Selam Kâmil', 'kamil'], ['İyi, iyi', null]] },
    kamil: { r: 'cali', o: { tirtil: 1, sus: 1 }, k: 0, soz: 'Kâmil bugün konuşmak istemiyor.', d: [['Saygı duyarım', null]] } },
};
export const adimlar = s => Object.entries(s).filter(([, v]) => v && v.soz);

// Dokununca söylenenler: [ses, söz]. ses: 0-3 ordular, 4 koyun, 5 balık, 6 kuş. Kayıt ses/k-<ad>.mp3
//   gid: ana ekranda gıdıklanan asker (gid-<ordu>-<sıra>), kus: küsünce, kusken: küskünken dokununca, baris: barışınca
export const TEPKI = {
  'gid-0-0': [0, 'Hihihi! Dur ağam, gıdıklanıyorum!'], 'gid-0-1': [0, 'Bıyığa dokunma, daha yeni taradım!'], 'gid-0-2': [0, 'Yapma ulan, çayı dökeceğim!'],
  'gid-1-0': [1, 'Hohoho! Zırhın içinden nasıl gıdıkladın?'], 'gid-1-1': [1, 'Miğferime vurma, içerisi çınlıyor!'], 'gid-1-2': [1, 'Bak kılıcımı çekerim! Sıkışmasa çekerdim.'],
  'gid-2-0': [2, 'Yapma kardeşim, içime kum kaçtı!'], 'gid-2-1': [2, 'Peçeme dokunma, altında yemek var!'], 'gid-2-2': [2, 'Bir dokunuş iki çay. Yazdım hesabına.'],
  'gid-3-0': [3, 'Hah hah! Sakalımda kuş uyuyordu, uyandırdın!'], 'gid-3-1': [3, 'Dur, baltam gıdıklanıyor!'], 'gid-3-2': [3, 'Bir daha dokun, seni gemiye alırım. Kürek çekersin.'],
  // fazla gıdıklayınca ekranın dibine gelip sırayla bunları söyler (kizgin.js); sonuncuda bıyığını çıkarıp cama yapıştırır
  'sinir-0': [0, 'Bir daha yaparsan senin bıyıklarını uçururum!'], 'sinir-1': [0, 'Olum akıllı ol lan! Elin kolun rahat dursun!'],
  'sinir-2': [0, 'Hâlâ dokunuyor ya! Camı kırar, gelirim oraya!'], 'sinir-3': [0, 'Parmağını ısırırım ha! Zaten acıktım!'], 'sinir-4': [0, 'Tamam ulan, pes! Al bıyığımı, sen tak!'],
  // haritada boş yere dokununca: ağaçta uyuyan asker, kaktüse oturan asker, ağaçtaki kuş, göldeki ve buzun altındaki balık, koyun
  'uyku-0': [0, 'Beş dakika daha, anne...'], 'uyku-1': [0, 'Savaş mı varmış? Beni kimse uyandırmadı!'], 'uyku-2': [0, 'Uyumuyordum, gözümü dinlendiriyordum!'], 'uyku-3': [0, 'Rüyamda kazanmıştık, niye uyandırdın?'],
  'kaktus-0': [0, 'Buraya oturulmuyormuş!'], 'kaktus-1': [0, 'Diken! Diken varmış burada!'],
  'yuva-0': [6, 'Kirayı ödedim ben, sallama ağacı!'], 'yuva-1': [6, 'Kapıyı çalsana be adam!'],
  'balik-0': [5, 'Bu bıyık doğuştan, ben yayın balığıyım!'], 'balik-1': [5, 'Olta mı o? Yemezler!'], 'balik-2': [5, 'Su çok güzel, sen de gelsene!'],
  'buz-0': [5, 'Kapat şu kapağı, üşüdüm!'], 'buz-1': [5, 'Bıyığım dondu, kırma sakın!'],
  'koyun-0': [4, 'Meee! Ne bakıyorsun birader?'], 'koyun-1': [4, 'Meee! Bıyığın yoksa konuşma!'], 'koyun-2': [4, 'Meee! Siz savaşın, ben ot yiyorum.'], 'koyun-3': [4, 'Meee! Komutan ben olsam çoktan bitmişti.'],
  'koyun-son': [4, 'Meee! Yeter be, ben gidiyorum!'],
  // Ayarlar'daki Bıyık gürlüğü
  'gur-0': [0, 'Köse oldum! Kimse beni ciddiye almıyor!'], 'gur-1': [0, 'Dur ağam, bıyık ekrana sığmıyor!'],
};
// oyuncunun kendi askerinin söyledikleri: her ordunun sesiyle ayrı kaydı vardır (k-<ad>, k-<ad>-1, -2, -3)
export const ORDULU = /^(sinir|uyku|kaktus)-/;
// seslendirilecek bütün satırlar: [dosya adı, ses, söz]
export const KAYITLAR = [...Object.entries(SAKALAR).flatMap(([k, s]) => adimlar(s).map(([a, v]) => [`k-${k}-${a}`, v.k, v.soz])), ...Object.entries(TEPKI).flatMap(([k, [ses, soz]]) => (ORDULU.test(k) ? [0, 1, 2, 3].map(a => [`k-${k}${a ? '-' + a : ''}`, a, soz]) : [[`k-${k}`, ses, soz]]))];
