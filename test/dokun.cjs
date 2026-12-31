// Dokununca çıkan şakalar: ana ekrandaki askerler, Bıyık gürlüğü ayarı ve haritadaki ağaç, göl, koyun. SS=klasör verilirse ekran görüntüsü de alır.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const root = path.join(__dirname, '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  const f = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(root) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
const ok = (c, m) => { if (!c) throw new Error('BAŞARISIZ: ' + m); console.log('  ✓', m); };

(async () => {
  await new Promise(r => server.listen(0, r)); const url = `http://localhost:${server.address().port}/`, browser = await chromium.launch(), errs = [];
  const ac = async (w, h, once) => { const c = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, serviceWorkers: 'block' }); if (once) await c.addInitScript(once); const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto(url); await p.waitForFunction(() => window.__game && document.getElementById('levels').children.length); return p; };
  const cek = (p, ad) => process.env.SS && p.screenshot({ path: `${process.env.SS}/${ad}.png` });

  // ana ekran, dört ekran boyunda
  const anaEkran = async ([w, h]) => {
    const E = `${w}x${h}: `, p = await ac(w, h), yer = async a => p.evaluate(async a => { const { army } = { army: window.__game().gecit && +(localStorage.getItem('sw-ordu') || 0) }, r = document.getElementById('sahne').getBoundingClientRect(), o = [0, 1, 2, 3].filter(q => q !== army), x = { [o[0]]: 190, [o[1]]: 725, [o[2]]: 585, [army]: 400 }[a]; return [r.left + x / 920 * r.width, r.top + r.height * 0.62]; }, a);
    const balon = () => p.evaluate(() => { const b = document.getElementById('balon'), r = b.getBoundingClientRect(); return { acik: !b.hidden, soz: b.textContent, sig: r.left >= 0 && r.right <= innerWidth && r.top >= 0 }; }), soz = ad => p.evaluate(async ad => (await import('./src/sakalar.js')).TEPKI[ad][1], ad);
    for (const a of [0, 1, 2, 3]) { await p.touchscreen.tap(...await yer(a)); await p.waitForTimeout(350); const b = await balon(); if (!b.acik || !b.sig || b.soz !== await soz(`gid-${a}-0`)) throw new Error(`BAŞARISIZ: ${E}${a}. ordu gıdıklanmadı: ${JSON.stringify(b)}`); }
    ok(true, E + 'dört asker de dokununca gıdıklanıyor, balon ekrana sığıyor'); await cek(p, `gid${w}`);
    for (let i = 0; i < 5; i++) await p.touchscreen.tap(...await yer(1)); ok(await p.evaluate(() => window.__game().gecit.hal[1].kus > 0) && (await balon()).soz === await soz('kus-1'), E + 'çok dokununca küsüyor');
    await p.touchscreen.tap(...await yer(1)); ok((await balon()).soz === await soz('kusken-1'), E + 'küskünken konuşmuyor'); await cek(p, `kus${w}`); await p.evaluate(() => { window.__game().gecit.hal[1].kus = 0.001; }); await p.waitForTimeout(200); ok((await balon()).soz === await soz('baris-1'), E + 'sonra barışıyor');
    // Ayarlar: üç satır da ekranda; gürlük askerlerin bıyığını büyütür
    await p.tap('#m-sound'); const sig = await p.evaluate(() => [...document.querySelectorAll('#a-vol .vol, #a-tamam')].map(e => e.getBoundingClientRect()).every(r => r.left >= 0 && r.right <= innerWidth && r.top >= document.getElementById('sahne').getBoundingClientRect().top + 60 && r.bottom <= innerHeight)); ok(sig && await p.locator('#a-vol .vol').count() === 3, E + 'ayarlar askerlerin altına sığıyor');
    const cekis = async f => { const r = await p.locator('#a-vol .gur .ray').boundingBox(); await p.touchscreen.tap(r.x + 14 + (r.width - 28) * f, r.y + r.height / 2); await p.waitForTimeout(150); }, ad = () => p.textContent('#a-vol .gur b'), boya = () => p.evaluate(() => { const c = document.getElementById('biyiklar'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let sol = c.width, sag = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) { const x = (i >> 2) % c.width; if (x < sol) sol = x; if (x > sag) sag = x; } return Math.max(0, sag - sol) / c.width; });
    ok(await ad() === 'Normal', E + 'gürlük normalde başlıyor'); await cekis(0.5); const orta = await boya(); await cekis(1); const son = await boya(); ok(await ad() === 'İmdat!' && son > orta && son * w > Math.min(w, 640) * 0.98 && (await balon()).soz === await soz('gur-1'), `${E}sonuna çekince bıyık ekrana sığmıyor (%${Math.round(orta * 100)} → %${Math.round(son * 100)})`); await cek(p, `gur${w}`);
    await p.tap('#a-tamam'); ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.getElementById('menu').scrollWidth <= innerWidth && ['m-sound', 'm-menu'].every(id => { const r = document.getElementById(id).getBoundingClientRect(); return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2).closest('#' + id); })), E + 'koca bıyık sayfayı taşırmıyor, tuşların önüne geçmiyor'); await p.tap('[data-tab="quick"]'); ok(await p.isVisible('#tab-quick'), E + 'sekmeler basılabiliyor');
    await p.reload(); await p.waitForFunction(() => window.__game); ok(await p.evaluate(() => window.__game().gurluk.v) === 100, E + 'ayar hatırlanıyor'); await p.tap('#m-sound'); await cekis(0); ok(await ad() === 'Köse' && (await balon()).soz === await soz('gur-0') && await boya() === 0, E + 'dibine çekince herkes köse'); await cek(p, `kose${w}`); await p.tap('#a-vol .gur button'); ok(await ad() === 'Normal', E + 'düğmesi normale döndürüyor'); await p.context().close();
  };

  // harita: her şey sırayla görünür yere getirilip dokunulur
  const harita = async ordu => {
    const p = await ac(393, 852, `localStorage.setItem('sw-ordu', '${ordu}')`), E = `${['Yeniçeri', 'Haçlı', 'Sahrani', 'Viking'][ordu]}: `; await p.tap('#levels button:nth-child(3)'); await p.waitForTimeout(300);
    const sis = await p.evaluate(async () => { const w = window.__game(), { ground } = await import('./src/ground.js'), { armyOf, toWorld, toScreen } = await import('./src/iso.js'), { lightAt } = await import('./src/fogview.js'), l = ground(w.game, armyOf); window.L = l; w.rig.stop(); // sisin altındaki hiçbir şey ses vermez, koyun da sızmaz
      const t = l.trees.find(t => lightAt(w.ui.vision, t.i, t.j) < 0.3), q = toWorld(t.i, t.j); w.cam.x = q.x; w.cam.y = q.y; const s = toScreen(w.cam, t.i, t.j); return [w.ui.surpriz.dokun({ x: s.x, y: s.y - 10 }, w.cam), w.ui.surpriz.koyunlar.length]; });
    ok(!sis[0] && sis[1] >= 3, `${E}sisin altı sessiz; haritada ${sis[1]} koyun var`);
    await p.evaluate(async () => { (await import('./src/config.js')).CFG.fog.enabled = false; }); await p.waitForTimeout(1300);
    const dokun = async (tur, n = 0) => { const q = await p.evaluate(async ([tur, n]) => { // hedefi ortaya alır, ekrandaki yerini verir; yapıya denk geleni atlar
      const w = window.__game(), { toWorld, toScreen } = await import('./src/iso.js'), { koyunNerede } = await import('./src/surpriz.js'), S = w.ui.surpriz, uzak = t => w.game.points.every(p => { const f = p.x + p.y - t.i - t.j; return !(f > -4 && f < 9 && Math.abs(p.x - p.y - t.i + t.j) < 4); });
      const f = { agac: () => window.L.trees.filter(t => t.type !== 'kaktus' && uzak(t))[n], kaktus: () => window.L.trees.filter(t => t.type === 'kaktus' && uzak(t))[n], gol: () => window.L.ponds.filter(t => t.b === 0 && uzak(t))[n], buz: () => window.L.ponds.filter(t => t.b === 3 && uzak(t))[n], koyun: () => koyunNerede(S.koyunlar[n], S.zaman) }[tur](); if (!f) return null;
      w.cam.zoom = 1; w.rig.stop(); const W = toWorld(f.i, f.j); w.cam.x = W.x; w.cam.y = W.y; w.ui.info = null; w.ui.selected.clear(); S.olay.length = 0; const s = toScreen(w.cam, f.i, f.j); return [s.x, s.y - (tur === 'gol' || tur === 'buz' ? 0 : tur === 'koyun' ? 14 : 20)]; }, [tur, n]);
      if (!q) return null; await p.touchscreen.tap(...q); return p.evaluate(() => window.__game().ui.surpriz.olay.map(o => o.tur + ':' + o.ad).join()); };
    const adet = await p.evaluate(() => JSON.stringify([window.__game().game.units.filter(u => u.team === 0).map(u => u.tx), window.__game().game.teams[0].res]));
    const a = [await dokun('agac', 0), await dokun('agac', 1), await dokun('agac', 2)]; ok(/^asker:uyku-0/.test(a[0]) && /^asker:uyku-1/.test(a[1]) && /^kus:yuva-0/.test(a[2]), `${E}ağaçtan iki asker, sonra kuş çıkıyor (${a.join(' | ')})`);
    for (const [tur, re] of [['gol', /^balik:balik-0/], ['buz', /^buz:buz-0/], ['kaktus', /^kaktus:kaktus-0/]]) { const r = await dokun(tur); if (r !== null) { ok(re.test(r), `${E}${tur}: ${r}`); await p.waitForTimeout(700); await cek(p, `harita-${ordu}-${tur}`); } }
    const k = []; for (let i = 0; i < 5; i++) { k.push(await dokun('koyun')); await p.waitForTimeout(560); } ok(k.slice(0, 4).every((s, i) => s === `soz:koyun-${i}`) && k[4] === 'soz:koyun-son' && await p.evaluate(() => window.__game().ui.surpriz.koyunlar[0].kac >= 0), `${E}koyun dört kez laf atıyor, beşincide gidiyor (${k.join(' | ')})`); await cek(p, `harita-${ordu}-koyun`);
    ok(adet === await p.evaluate(() => JSON.stringify([window.__game().game.units.filter(u => u.team === 0).slice(0, 2).map(u => u.tx), window.__game().game.teams[0].res])), E + 'şakalar askerlere emir vermiyor');
    // seçili asker varken ağaca dokunmak emirdir; binaya dokunmak kart açar
    const emir = await p.evaluate(async () => { const w = window.__game(), u = w.game.units.find(u => u.team === 0), S = w.ui.surpriz, { toScreen, toWorld } = await import('./src/iso.js'), t = window.L.trees.filter(t => t.type !== 'kaktus' && w.game.points.every(p => Math.hypot(p.x - t.i, p.y - t.j) > 5) && !w.game.units.some(q => Math.hypot(q.x - t.i, q.y - t.j) < 4))[0] || window.L.trees[0], W = toWorld(t.i, t.j); w.cam.x = W.x; w.cam.y = W.y; S.olay.length = 0; w.ui.selected.clear(); w.ui.selected.add(u.id); const s = toScreen(w.cam, t.i, t.j); return [s.x, s.y - 20, u.id]; });
    await p.touchscreen.tap(emir[0], emir[1]); ok(await p.evaluate(id => { const w = window.__game(), u = w.game.units.find(u => u.id === id); return w.ui.surpriz.olay.length === 0 && u.tx !== null; }, emir[2]), E + 'asker seçiliyken ağaca dokunmak emirdir'); await p.context().close();
  };
  const ogretici = async () => { const p = await ac(393, 852); await p.tap('#m-menu'); await p.tap('#am-ogren'); await p.waitForTimeout(300); ok(await p.evaluate(() => window.__game().ui.surpriz === null && !!window.__game().tut), 'öğreticide harita şakası yok'); await p.context().close(); };

  await Promise.all([anaEkran([393, 852]).then(() => anaEkran([852, 393])), anaEkran([320, 568]).then(() => anaEkran([1024, 768])), harita(0).then(() => harita(3)), harita(2).then(ogretici)]);
  ok(errs.length === 0, 'sayfa hatası yok' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await browser.close(); server.close(); console.log('dokunma şakaları testi tamam');
})().catch(e => { console.error(e.message); process.exit(1); });
