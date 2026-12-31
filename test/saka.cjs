// ☰ menüsünün işe yaramayan tuşları: her şakanın her yolu dolaşılır, kart her ekrana sığar. SS=klasör verilirse ekran görüntüsü de alır.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const root = path.join(__dirname, '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp4': 'video/mp4', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  const f = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(root) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  const n = fs.statSync(f).size, h = { 'content-type': types[path.extname(f)] || 'application/octet-stream', 'accept-ranges': 'bytes' }, m = /bytes=(\d+)-(\d*)/.exec(req.headers.range || ''); // film parça parça istenir
  if (!m) { res.writeHead(200, { ...h, 'content-length': n }); return fs.createReadStream(f).pipe(res); }
  const a = +m[1], b = m[2] ? +m[2] : n - 1; res.writeHead(206, { ...h, 'content-range': `bytes ${a}-${b}/${n}`, 'content-length': b - a + 1 }); fs.createReadStream(f, { start: a, end: b }).pipe(res);
});
const ok = (c, m) => { if (!c) throw new Error('BAŞARISIZ: ' + m); console.log('  ✓', m); };

(async () => {
  await new Promise(r => server.listen(0, r)); const url = `http://localhost:${server.address().port}/`, browser = await chromium.launch(), errs = [];
  // bütün adımlar dört ekranda: kart taşmaz, düğmeler ekranda, resim çizilir
  await Promise.all([[393, 852], [320, 568], [852, 393], [1024, 768]].map(async ([w, h]) => {
    const p = await (await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, serviceWorkers: 'block' })).newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto(url); await p.tap('#m-menu');
    const kutular = await p.evaluate(() => { const r = [...document.querySelectorAll('#anamenu button')].map(b => b.getBoundingClientRect()); return { n: r.length, yan: r.every(b => b.left >= 0 && b.right <= innerWidth), dik: r.every(b => b.top >= 0 && b.bottom <= innerHeight), carp: r.some((a, i) => r.some((b, j) => j > i && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1)) }; });
    ok(kutular.n === 12 && kutular.yan && kutular.dik && !kutular.carp, `${w}x${h}: menüde 4 gerçek, 8 şaka tuşu sığıyor`); if (process.env.SS) await p.screenshot({ path: `${process.env.SS}/menu${w}.png` });
    const kotu = await p.evaluate(async () => { // şıklara basa basa bütün adımlar gezilir
      const { SAKALAR, adimlar } = await import('./src/sakalar.js'), kart = document.querySelector('#saka>div'), kotu = [], bekle = ms => new Promise(r => setTimeout(r, ms)), adimi = () => kart.dataset.adim;
      for (const [k, s] of Object.entries(SAKALAR)) { const gor = new Set(); for (let tur = 0; tur < 14 && gor.size < adimlar(s).length; tur++) {
        document.querySelector(`[data-saka="${k}"]`).click(); for (let adim = 0; adim < 8 && !document.getElementById('saka').hidden; adim++) {
          const a = [adimi(), s[adimi()]]; if (a[0] !== 'biyikca' && kart.querySelector('p').textContent !== a[1].soz) kotu.push(k + '/' + a[0] + ' sözü yanlış'); const ilk = !gor.has(a[0]); gor.add(a[0]);
          if (ilk) { await bekle(10); kart.getAnimations().forEach(x => x.finish()); const b = kart.getBoundingClientRect(), t = [...kart.querySelectorAll('button:not([hidden]),p,li,.by')].filter(e => e.offsetParent).map(e => e.getBoundingClientRect()); if (b.top < 0 || b.bottom > innerHeight || b.left < 0 || b.right > innerWidth || t.some(e => e.left < b.left || e.right > b.right + 1 || e.bottom > b.bottom || e.top < b.top) || kart.scrollWidth > kart.clientWidth + 1) kotu.push(`${k}/${a[0]} sığmıyor ${Math.round(b.top)}..${Math.round(b.bottom)}`); if (!s.kim || !kart.querySelector('.kim').textContent) kotu.push(k + ' konuşan yok'); }
          const by = [...kart.querySelectorAll('button.by')], x = kart.querySelector('.carpi'); if (by.length && tur % 3) { by[tur % 3 === 1 ? 1 : 4].click(); continue; } if (x && !gor.has('c')) { for (let i = 0; i < 5; i++) { await bekle(130); x.click(); } continue; }
          const d = [...kart.querySelectorAll('.siklar button')], yeni = a[1].d.findIndex(([, h]) => h !== null && [].concat(h).some(q => !gor.has(q))); d[yeni >= 0 ? yeni : (tur + adim) % d.length].click(); }
        if (!document.getElementById('saka').hidden) window.__game().saka.kapat(); }
        for (const [a] of adimlar(s)) if (!gor.has(a)) kotu.push(`${k}/${a} görülmedi`); }
      return kotu; });
    ok(kotu.length === 0, `${w}x${h}: bütün şakaların bütün adımları görülüyor ve sığıyor` + (kotu.length ? ': ' + kotu.join(' | ') : ''));
    if (process.env.SS) for (const k of ['geri', 'sira', 'puan', 'magaza']) { await p.evaluate(k => window.__game().saka.ac(k), k); await p.waitForTimeout(2200); await p.screenshot({ path: `${process.env.SS}/${k}${w}.png` }); await p.evaluate(() => window.__game().saka.kapat()); }
  }));

  // parmakla: geri bildirim, puan, reklam, dil
  const q = await (await browser.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' })).newPage(); q.on('pageerror', e => errs.push(e.message)); await q.goto(url); await q.tap('#m-menu');
  const soz = () => q.textContent('#saka p'), sik = s => q.locator('#saka .siklar button', { hasText: s }).tap(), kapali = () => q.evaluate(() => document.getElementById('saka').hidden);
  ok(await q.textContent('#am-kredi') === 'Emeği Geçenler' && !(await q.textContent('body')).includes('Credits'), 'credits artık "Emeği Geçenler"');
  await q.tap('[data-saka="geri"]'); ok(/bıyıkların mı kaşındı/.test(await soz()), 'geri bildirim: "Hayırdır, bıyıkların mı kaşındı?"'); await sik('Şikâyetim var'); await sik('Müdürünü çağır'); await sik('Onun da müdürünü'); ok(/izinliyim/.test(await soz()), 'müdürün müdürü de aynı adam'); await sik('Pes'); ok(await kapali(), 'son şık kapatıyor');
  await q.tap('[data-saka="geri"]'); ok(/Yine mi sen/.test(await soz()), 'ikinci gelişte başka karşılıyor'); await q.touchscreen.tap(195, 6); ok(await kapali() && await q.isVisible('#anamenu'), 'kartın dışına dokununca kapanıyor, menü duruyor');
  await q.tap('[data-saka="puan"]'); await q.tap('#saka button.by >> nth=1'); const once = await q.locator('#saka .by.on').count(); await q.waitForFunction(() => document.querySelectorAll('#saka .by.on').length === 5, null, { timeout: 5000 }); ok(once === 2, '2 bıyık verilince kendiliğinden 5 oluyor'); await sik('El mecbur');
  await q.tap('[data-saka="reklam"]'); await sik('Getir bakalım'); const yer = async () => { const b = await q.locator('#saka .carpi').boundingBox(); return [b.x, b.y]; }, yerler = []; for (let i = 0; i < 4; i++) { yerler.push((await yer()).map(Math.round).join()); await q.tap('#saka .carpi'); await q.waitForTimeout(260); }
  ok(new Set(yerler).size === 4 && await q.isHidden('#saka .x'), 'reklamın çarpısı her dokunuşta kaçıyor'); await q.tap('#saka .carpi'); ok(/Helal olsun/.test(await soz()), 'beşincide yakalanıyor'); await sik('Çayımı');
  await q.tap('[data-saka="dil"]'); await sik('Bıyıkça'); const menu = () => q.textContent('#anamenu'); ok(/^Bıy|^Bıb/.test(await menu()) && !/Mağaza|Kapat/.test(await menu()), 'bıyıkça bütün menüyü çeviriyor'); await sik(/./); ok(/Mağaza/.test(await menu()) && /Nasıl oynanır/.test(await menu()) && /Türkçeye döndük/.test(await soz()), 'sonra Türkçeye dönüyor'); await sik('şükür');
  await q.tap('[data-saka="dil"]'); await sik('Bıyıkça'); await q.keyboard.press('Escape'); ok(await kapali() && /Emeği Geçenler/.test(await menu()), 'yarıda kapatınca da menü düzeliyor');
  await q.tap('#am-kapat'); ok(await q.isHidden('#anamenu'), 'menü kapanıyor');
  ok(errs.length === 0, 'sayfa hatası yok' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await browser.close(); server.close(); console.log('menü şakaları testi tamam');
})().catch(e => { console.error(e.message); process.exit(1); });
