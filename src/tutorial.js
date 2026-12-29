import { ownedCount } from './sim.js';

// Rehberli öğretici: her adım bir koşul tamamlanınca ilerler. Metinler kısa tutulur (mobil ekran).
export function createTutorial(game, cam, ui) {
  const steps = [
    { text: 'Bir birime dokun: seçilir. Birçoğunu seçmek için boş yerde parmağını sürükleyip çerçeve çiz; çift dokunursan ekrandaki aynı türden hepsi seçilir. Üssüne dokunursan hepsi seçilir.', done: () => ui.selected.size > 0 },
    { text: 'Seçiliyken haritaya dokun: birimler sıraya girip oraya gider ve seçim kendiliğinden bırakılır. Alttaki yuvarlaklardan birine dokunursan yalnızca o tür seçili kalır. Seçiliyken başka bir birime dokunursan seçili birimler onun yanına gider. Hızlısı: bir birime dokunup parmağını sürükle ve bırak. Düşmana dokunursan hepsi ona odaklanır. Yanlış birimi seçtiysen sağda beliren yuvarlağa dokun: seçim bırakılır. Çekil: kimseyle savaşmadan ana üsse koşarlar.', done: () => game.units.some(u => u.team === 0 && u.tx !== null) },
    { text: 'Askerlerin az ve değerli: en fazla 12 olur, savaştıkça yıldız kazanıp güçlenirler. Bir noktada beklerlerse orayı ele geçirirler (içeride düşman varken durur); daha çok nokta = daha hızlı üretim, daha çok asker yeri. Bir nokta ele geçir.', done: () => ownedCount(game, 0) >= 2 },
    { text: 'Üretilecek türü sol alttaki kartlardan seç: ⚔️ 🏹 🛡️. Kılıçlı okçuyu, okçu kalkanlıyı, kalkanlı kılıçlıyı yener. 3 noktan olunca dev de çıkarabilirsin: çok güçlü ama yavaş, 2 asker yeri tutar. Birini değiştir.', done: () => game.teams[0].prod !== 'piyon' },
    { text: 'Haritayı iki parmakla kaydır ve yakınlaştır. Köşedeki mini haritaya dokunarak da gidebilirsin.', done: () => ui.camMoved },
    { text: 'Savaştan kaçmak için birimleri seçip Çekil düğmesine bas (ya da üssüne dokun): kimseyle savaşmadan ana üssüne koşar ve orada bekler. Kendi noktanda dinlenen yaralılar iyileşir. Boş yere basılı tutmak da savaşmadan koşturur. Dur yerinde tutar. Birini dene.', done: () => ui.usedRun || ui.usedRetreat },
    { text: 'Askerin iki modu var. Elde kılıç = Saldırı: dururken gördüğü düşmanın peşine düşer, gözden kaybolana kadar bırakmaz. Kılıç kında = Savunma: yerini bekler, yaklaşanı karşılar, sonra yerine döner. Bir birim seçip modunu Savunma yap.', done: () => ui.usedStance },
    { text: 'Sağdaki özel yetenekler: 💚 Şifa (alanda kalan dostlara 5 saniyede %30 can), ☄️ Ok Yağmuru (alanda kalan düşmanların 5 saniyede %25 canı gider, devlerin %15) ve ordunun kendi gücü. Düğmeyi basılı tutup doğrudan haritaya sürükle ve bırak (düğmenin yanında bırakırsan iptal), ya da dokun sonra haritada parmağını bas, ayarla, bırak. Hepsinin bekleme süresi var; ilk 30 sn dolar. Birini kullan.', done: () => ui.usedSkill },
    { text: 'Koyu alan keşfedilmemiş, soluk alan şu an görünmüyor; düşmanı ancak gördüğünde bilirsin. Rakibin ana noktasını (köşedeki büyük kare) ele geçirirsen kazanırsın. Başarılar!', done: null },
  ];
  let i = 0, doneAt = 0;
  return {
    get index() { return i; },
    get total() { return steps.length; },
    get step() { return steps[i]; },
    finished() { return i >= steps.length; },
    skip() { i = steps.length; },
    next() { i++; doneAt = 0; },
    update(now) {
      const s = steps[i]; if (!s || !s.done) return;
      if (s.done()) { if (!doneAt) doneAt = now; else if (now - doneAt > 900) this.next(); } else doneAt = 0;
    },
  };
}
