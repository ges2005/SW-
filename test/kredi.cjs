// Can çubuğu renkleri, tek kişilik 2'ye 2 ve credits penceresi. SS=klasör verilirse ekran görüntüsü de alır.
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
  // Can çubukları, 2'ye 2 ve credits
  { const c3 = await browser.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block' }), q = await c3.newPage(); q.on('pageerror', e => errs.push(e.message)); await q.goto(url);
    await q.tap('[data-tab="quick"]'); await q.tap('[data-ayar="en"]'); await q.tap('[data-en="2v2"]');
    await q.evaluate(() => { const r = Math.random; Math.random = () => 0.1; document.getElementById('play').addEventListener('click', () => { Math.random = r; }, { once: true }); }); await q.tap('#play'); // harita sabit await q.waitForTimeout(400);
    ok(await q.evaluate(async () => { const { game: g } = window.__game(), { friend } = await import('./src/sim.js'), m = g.points.find(p => p.base && p.team === 1), b = g.points.find(p => p.base && p.team === 0); return g.seats.length === 4 && friend(g, 0, 1) && friend(g, 2, 3) && !friend(g, 0, 2) && /Ortağın/.test(document.getElementById('banner').textContent) && g.points.filter(p => p.base).every(p => p === b || Math.hypot(p.x - b.x, p.y - b.y) >= Math.hypot(m.x - b.x, m.y - b.y) - 0.01); }), "hızlı oyunda 2'ye 2: yan köşede ortak, iki rakip");
    await q.waitForSelector('#banner[hidden]', { state: 'attached', timeout: 5000 }).catch(() => {});
    // her durum için bir asker yan yana: çubuğun dolu yerindeki renk okunur
    const renk = await q.evaluate(async () => { const { spawnUnit } = await import('./src/sim.js'), { game: g, cam, ui, rig } = window.__game(), b = g.points.find(p => p.base && p.team === 0), sx = Math.sign(g.field.c.x - b.x) || 1, sy = Math.sign(g.field.c.y - b.y) || 1; g.units.length = 0; g.teams.forEach(t => { t.spawnT = -1e9; }); g.points.forEach(p => { p.cd = 1e9; }); g.hp = 0;
      const X = b.x + sx * 3, Y = b.y + sy * 3, hal = [[0, 0.95], [0, 0.3], [1, 0.95], [1, 0.3], [2, 0.95], [2, 0.3]], us = hal.map(([t, f], i) => { const u = spawnUnit(g, t, 'piyon', X + (i - 2.5) * 0.9, Y - (i - 2.5) * 0.9); u.hold = true; u.cd = 1e9; return [u, f]; }); us.forEach(([u, f]) => { u.hp = u.maxHp * f; }); rig.glide && rig.glide((X - Y) * 32, (X + Y) * 16, 1, 0);
      await new Promise(r => setTimeout(r, 900)); us.forEach(([u, f]) => { u.hp = u.maxHp * f; }); await new Promise(r => setTimeout(r, 700)); const cv = document.getElementById('c'), k = cv.width / cv.clientWidth, c = cv.getContext('2d');
      // çubuğun alt yarısının rengi (yeri: src/iso.js bars)
      const { CAN } = await import('./src/iso.js'), z = cam.zoom; return us.map(([u, f]) => { const { x, y } = ui.project(u.x, u.y), d = c.getImageData(Math.round((x - 14 * z + 14 * z * f) * k), Math.round((y - 73 * z + 3.45 * z) * k), 1, 1).data, h = '#' + [d[0], d[1], d[2]].map(v => v.toString(16).padStart(2, '0')).join(''); return (Object.entries(CAN).find(([, q]) => [1, 3, 5].every(o => Math.abs(parseInt(q[1].slice(o, o + 2), 16) - parseInt(h.slice(o, o + 2), 16)) < 12)) || [h])[0]; }); });
    console.log('  · çubuk renkleri:', JSON.stringify(renk));
    ok(renk.join() === 'ben,az,ortak,az,dusman,dusman', 'ekranda da öyle: canı azalan dostun çubuğu kırmızı, düşmanınki gri');
    ok(await q.evaluate(async () => { const { canRengi, CAN } = await import('./src/iso.js'), { game: g } = window.__game(); return canRengi(g, 0, 1) === CAN.ben && canRengi(g, 1, 1) === CAN.ortak && canRengi(g, 0, 0.3) === CAN.az && canRengi(g, 1, 0.3) === CAN.az && [1, 0.5, 0.1].every(f => canRengi(g, 2, f) === CAN.dusman && canRengi(g, 3, f) === CAN.dusman); }), 'can çubuğu: bizimki yeşil, ortağınki mavi, azalınca kırmızı; düşmanınki hep gri');
    if (process.env.SS) await q.screenshot({ path: process.env.SS + '/cubuk.png' });
    await q.tap('#menubtn'); await q.tap('#p-menu'); await q.waitForTimeout(200);
    const kr = () => q.evaluate(() => { const { kredi, music } = window.__game(), d = kredi.durum(); return { acik: kredi.acik(), t: d.saat, film: d.film.currentTime, bozuk: d.bozuk, dur: d.film.paused, muzik: music.want }; });
    await q.tap('#m-menu'); await q.tap('#am-kredi'); await q.waitForFunction(() => window.__game().kredi.durum().saat > 0.6, null, { timeout: 15000 }); await q.waitForTimeout(500); let k = await kr();
    ok(k.acik && !k.bozuk && !k.dur && Math.abs(k.t - k.film) < 0.3 && k.muzik === null, `Emeği Geçenler açılıyor: film oynuyor, sahne filmle aynı saniyede (${k.t.toFixed(1)}), oyun müziği susuyor`);
    const dolu = await q.evaluate(async () => { const { kredi } = window.__game(), c = document.querySelector('#kredi canvas'), o = []; for (const t of [5, 10, 15, 19, 26, 34, 41, 47]) { kredi.git(t); await new Promise(r => setTimeout(r, 260)); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, s = new Set(); for (let i = 0; i < d.length; i += 404) s.add((d[i] >> 4) + ',' + (d[i + 1] >> 4) + ',' + (d[i + 2] >> 4)); o.push(s.size); } return o; });
    ok(dolu.every(n => n > 150), 'bütün sahneler çiziliyor (renk sayısı ' + dolu.join() + ')');
    await q.evaluate(() => window.__game().kredi.git(49)); await q.waitForSelector('#kr-son:not([hidden])', { timeout: 6000 }); await q.tap('#kr-bir'); await q.waitForTimeout(400); k = await kr(); ok(k.acik && k.t < 3, '"Bir daha" baştan oynatıyor');
    await q.tap('#kr-kapat'); k = await kr(); ok(!k.acik && k.dur && k.muzik === 'menu', 'Emeği Geçenler kapanınca film duruyor, ana ekran müziği dönüyor');
    await q.route('**/film.mp4', r => r.abort()); await q.reload(); await q.tap('#m-menu'); await q.tap('#am-kredi'); await q.waitForFunction(() => window.__game().kredi.durum().saat > 0.5, null, { timeout: 8000 }); ok((await kr()).bozuk, 'film inmezse sahne sessiz oynuyor'); await q.tap('#kr-kapat');
    await c3.close(); }

  ok(errs.length === 0, 'sayfa hatası yok' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await browser.close(); server.close(); console.log('credits ve takım ekranı testi tamam');
})().catch(e => { console.error(e.message); process.exit(1); });
