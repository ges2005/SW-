// Uçtan uca test: telefon boyutunda headless Chromium. Kullanım: node test/e2e.cjs
// Kendi statik sunucusunu açar; konsol hatası olursa başarısız olur.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const root = path.join(__dirname, '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  const f = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
const ok = (c, m) => { if (!c) throw new Error('BAŞARISIZ: ' + m); console.log('  ✓', m); };

(async () => {
  await new Promise(r => server.listen(0, r));
  const url = `http://localhost:${server.address().port}/`;
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce', deviceScaleFactor: 2 });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  const cdp = await ctx.newCDPSession(p);
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
  const wait = ms => p.waitForTimeout(ms);
  const st = () => p.evaluate(() => { const { ui, game } = window.__game(); return { sel: ui.selected.size, selBar: !document.getElementById('sel').hidden, run: ui.usedRun, units: game.units.filter(u => u.team === 0).length }; });
  // ekran (CSS) koordinatları: birim gövdesi, nokta
  const unitXY = i => p.evaluate(i => { const { game, ui, cam } = window.__game(); const u = game.units.filter(x => x.team === 0)[i]; const s = ui.project(u.x, u.y); const r = document.getElementById('c').getBoundingClientRect(); return { x: s.x * r.width / cam.w, y: (s.y - 18 * cam.zoom) * r.height / cam.h }; }, i);
  const tileXY = (i, j) => p.evaluate(([i, j]) => { const { ui, cam } = window.__game(); const s = ui.project(i, j); const r = document.getElementById('c').getBoundingClientRect(); return { x: s.x * r.width / cam.w, y: s.y * r.height / cam.h }; }, [i, j]);
  const swipe = async (from, to, steps = 6) => { await touch('touchStart', [from]); for (let k = 1; k <= steps; k++) await touch('touchMove', [{ x: from.x + (to.x - from.x) * k / steps, y: from.y + (to.y - from.y) * k / steps }]); await touch('touchEnd', []); await wait(600); };
  // birimleri sabitle ve üssün önüne diz (testler hareketten etkilenmesin)
  const freeze = () => p.evaluate(() => { const { game, cam, ui } = window.__game(); game.teams.forEach(t => { t.spawnT = -1e9; }); cam.zoom = 0.7; ui.selected.clear(); window.__min3(); game.units.forEach(u => { u.tx = u.ty = null; u.hold = true; u.mode = 'attack'; }); const b = game.points.find(x => x.base && x.team === 0); game.units.filter(u => u.team === 0).forEach((u, k) => { u.x = b.x + (k - 1) * 1.6; u.y = b.y + 1.5; }); });

  // testler 3 askerle yürür (oyun 2 askerle başlar): eksikse kopyayla tamamla
  await p.addInitScript(() => { window.__min3 = () => { const { game } = window.__game(); const mine = game.units.filter(u => u.team === 0), b = game.points.find(q => q.base && q.team === 0); for (let k = mine.length; k < 3; k++) game.units.push({ id: game.nextId++, team: 0, type: 'piyon', x: b.x, y: b.y, hp: 250, maxHp: 250, base: 250, lvl: 1, xp: 0, calm: 0, focus: 0, mehter: 0, kalkan: 0, kum: 0, ofke: 0, warned: false, retreat: false, tx: null, ty: null, mode: 'attack', hold: true, cd: 0, atk: 0, moving: false, fx: 0, fy: 0 }); }; });
  await p.goto(url); await wait(400);
  ok(await p.isVisible('#menu'), 'menü açılışta görünüyor');
  ok((await p.title()) === 'BıyıkLord' && /BIYIK\s*LORD/.test(await p.textContent('.brand h1')), 'oyun adı BıyıkLord (sayfa başlığı ve giriş ekranı)');
  ok(await p.locator('.level').count() === 8, '8 bölüm listeleniyor');
  ok(await p.locator('.level:disabled').count() === 0, 'bütün bölümler baştan açık (oynadıkça açılan bir şey yok)');

  // Öğretici: birime dokun -> adım ilerler
  await p.tap('.level:nth-child(1)'); await wait(300);
  ok(!(await p.isVisible('#menu')) && await p.isVisible('#tut'), 'bölüm başladı, öğretici bandı görünüyor');
  const u0 = await unitXY(0);
  await p.touchscreen.tap(u0.x, u0.y); await wait(1500);
  ok((await p.textContent('#tut-n')) === '2/13', 'öğretici birime dokununca 2. adıma geçti');

  // Kazanma / kaybetme akışı
  await p.evaluate(() => { const { game } = window.__game(); game.teams.forEach(t => { if (t.id !== 0) t.alive = false; }); game.winner = 0; });
  await wait(400);
  ok((await p.textContent('#msg > span')) === 'Kazandın!', 'kazanma ekranı');
  ok(await p.isVisible('#next'), '"Sonraki bölüm" görünüyor');
  ok((await p.evaluate(() => JSON.parse(localStorage.getItem('sw-progress')).done.join())) === 'ogretici', 'ilerleme kaydedildi');
  await p.tap('#next'); await wait(400);
  ok((await p.evaluate(() => window.__game().game.seed)) === 11, 'bölüm 1 rastgele harita seed 11 ile başladı');
  await p.evaluate(() => { window.__game().game.winner = -2; }); await wait(400);
  ok((await p.textContent('#msg > span')) === 'Kaybettin', 'kaybetme ekranı');
  ok(!(await p.isVisible('#next')), 'kayıpta "Sonraki bölüm" yok');
  await p.tap('#restart'); await wait(200);
  ok(await p.isVisible('#menu') && (await p.locator('.level.done').count()) === 1, 'menüye dönüldü, biten bölüm işaretli');

  // Özel hedefli bölümler: süre dayanma ve komutan
  await p.tap('.level:nth-child(4)'); await wait(300);
  ok(await p.isVisible('#goal') && /Dayan: 3:5\d|Dayan: 4:00/.test(await p.textContent('#goal')) && (await p.isVisible('#banner')), 'Kaleyi Koru: geri sayım ve bölüm başlığı görünüyor');
  await p.evaluate(() => { window.__game().game.t = 239.9; }); await wait(700); ok((await p.textContent('#msg > span')) === 'Kazandın!' && (await p.locator('#stats div').count()) === 5, 'süre dolunca kazanılıyor, maç özeti geliyor');
  await p.tap('#restart'); await p.tap('.level:nth-child(6)'); await wait(300);
  ok(await p.evaluate(() => { const { game } = window.__game(), u = game.units.find(q => q.reis); return u && u.team === 2 && u.lvl === 4 && u.id === game.goal.id; }) && /Dev reis/.test(await p.textContent('#goal')), 'Reis Avı: düşman komutanı sahada, canı üstte görünüyor');
  await p.evaluate(() => { const { game } = window.__game(); game.units = game.units.filter(u => !u.reis); }); await wait(400); ok((await p.textContent('#msg > span')) === 'Kazandın!', 'komutan yenilince kazanılıyor'); await p.tap('#restart'); await wait(200);

  // ses: her düğme tık sesi çıkarır; müzik ve efekt seviyesi ayrı ayarlanır, saklanır, iki yerde aynı görünür
  await p.evaluate(() => { window.__cal = 0; const f = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...a) { if (this.buffer && this.buffer.duration < 0.4) window.__cal++; return f.apply(this, a); }; });
  { const sessiz = []; for (const q of ['[data-tab="look"]', '[data-tab="quick"]', '[data-ayar="diff"]', '[data-diff="kolay"]', '[data-ayar="en"]', '[data-en="2"]', '[data-ayar="map"]', '[data-map="classic"]', '[data-tab="net"]', '[data-tab="camp"]', '#m-menu', '#am-kapat', '#m-sound']) { const n = await p.evaluate(() => window.__cal); await p.tap(q); await wait(130); if (await p.evaluate(() => window.__cal) <= n) sessiz.push(q); } ok(sessiz.length === 0, 'menüdeki bütün düğmeler ses çıkarıyor ' + sessiz.join()); }
  const slide = async (box, k, f) => { const r = await p.locator(`${box} [data-vol="${k}"] .ray`).boundingBox(); await p.touchscreen.tap(r.x + 14 + (r.width - 28) * f, r.y + r.height / 2); await wait(60); };
  const seviye = () => p.evaluate(() => ['sw-muzik-seviye', 'sw-ses-seviye', 'sw-muzik'].map(k => localStorage.getItem(k)).join()), yazan = b => p.evaluate(b => [...document.querySelectorAll(b + ' [data-vol] .ad b')].map(e => e.textContent).join(), b);
  ok((await yazan('#a-vol')) === '70,70', 'ses penceresi açılıyor, başlangıç seviyesi 70'); await slide('#a-vol', 'muzik', 0.3); await slide('#a-vol', 'ses', 1);
  ok((await yazan('#a-vol')) === '100,30' && (await yazan('#p-vol')) === '100,30' && (await seviye()) === '30,100,1', 'müzik ve efekt seviyesi ayrı ayarlanıyor, saklanıyor, duraklatmada da aynı');
  await wait(500); const g1 = await p.evaluate(() => window.__game().music.gain); ok(g1.ses > 1.5 && g1.muzik > 0.01 && g1.muzik < 0.1, `seviye gerçekten değişiyor (efekt ${g1.ses.toFixed(2)}, müzik ${g1.muzik.toFixed(3)})`);
  await slide('#a-vol', 'muzik', 0); await wait(700); ok((await yazan('#a-vol')) === '100,Kapalı' && (await p.evaluate(() => window.__game().music.gain.muzik)) < 0.005, 'çubuk sıfırda müzik susuyor');
  await p.tap('#a-vol [data-vol="muzik"] button'); ok((await yazan('#a-vol')) === '100,30', 'düğmeyle eski seviyesine dönüyor'); await slide('#a-vol', 'muzik', 0.7); await slide('#a-vol', 'ses', 0.7); await p.tap('#a-tamam'); ok(!(await p.isVisible('#ayar')), 'ses penceresi kapanıyor');
  { const [s, m, h] = await Promise.all(['#m-sound', '#m-menu', '.brand h1'].map(q => p.locator(q).boundingBox())), ad = await p.evaluate(() => { const r = document.createRange(); r.selectNodeContents(document.querySelector('.brand h1')); const b = r.getBoundingClientRect(); return [b.left, b.right]; }); ok(s.x < 30 && m.x + m.width > 360 && Math.abs(s.y - m.y) < 2 && ad[0] >= s.x + s.width && ad[1] <= m.x && h, 'ses solda, menü sağda, oyun adına değmiyorlar');
    await p.tap('#m-menu'); await wait(200); const acik = await p.isVisible('#anamenu'); await p.tap('#am-kapat'); ok(acik && !(await p.isVisible('#anamenu')), 'ana menü açılıp kapanıyor');
    await p.tap('#m-menu'); await p.tap('#am-ogren'); await wait(400); ok(await p.evaluate(() => !!window.__game().tut && !document.getElementById('tut').hidden) && !(await p.isVisible('#anamenu')), 'menüdeki "Nasıl oynanır" öğreticiyi başlatıyor'); await p.tap('#menubtn'); await p.tap('#p-menu'); await wait(300); }

  // Görünüm: hepsi baştan seçilebilir, kalıcıdır ve askerde görünür
  await p.tap('[data-tab="look"]'); ok(await p.evaluate(() => ['biyik', 'sancak', 'sevinc'].every(k => [...document.querySelectorAll(`[data-look="${k}"]`)].length > 3 && [...document.querySelectorAll(`[data-look="${k}"]`)].every(b => !b.disabled))), 'bıyık, sancak ve sevinç seçeneklerinin hepsi açık');
  await p.tap('[data-look="biyik"][data-i="2"]'); await p.tap('[data-look="kil"][data-i="2"]'); await p.tap('[data-look="sancak"][data-i="3"]');
  ok(await p.evaluate(() => localStorage.getItem('sw-gorunum')) === '{"biyik":2,"kil":2,"sancak":3,"sevinc":0}', 'seçim saklanıyor');
  ok(await p.evaluate(async () => { const { cleanLook } = await import('./src/look.js'), { drawSoldier } = await import('./src/soldiers.js'), c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 200; const shot = o => { x.clearRect(0, 0, 200, 200); drawSoldier(x, { x: 90, y: 180, z: 2, army: 0, type: 'piyon', id: 0, dir: 1, back: false, moving: false, cd: 0, t: 0.3, lvl: 1, ...o }); return c.toDataURL(); };
    const bad = JSON.stringify(cleanLook({ biyik: 99, kil: '<b>', sancak: -1, sevinc: 1.5 })); return bad === '{"biyik":0,"kil":0,"sancak":0,"sevinc":0}' && new Set([shot({}), shot({ look: { biyik: 2, kil: 2 } }), shot({ look: { biyik: 3, kil: 2 } }), shot({ cheer: 1 }), shot({ cheer: 2 }), shot({ cheer: 3 }), shot({ cheer: 4 }), shot({ flash: true })]).size === 8; }), 'bıyıklar ve sevinçler ayrı görünüyor, ağdan gelen bozuk seçim zararsız');
  await p.evaluate(() => localStorage.removeItem('sw-gorunum'));

  // Hızlı oyun
  const sec = async (k, v) => { await p.tap(`[data-ayar="${k}"]`); await wait(250); await p.tap(`#secim [data-${k}="${v}"]`); await wait(80); };
  await p.tap('[data-tab="quick"]'); await sec('map', 'rand');
  ok((await p.locator('#tab-quick button:visible').count()) === 8 && !(await p.isVisible('[data-diff], [data-en], [data-map]')), 'hızlı oyunda ordu dışında ayar başına tek düğme var, seçenekler kapalı');
  await p.tap('[data-ayar="diff"]'); await wait(250); ok((await p.locator('#secim button:visible').count()) === 3 && (await p.locator('#secim button.on').count()) === 1, 'düğmeye basınca seçenekler açılıyor, seçili olan belli');
  await p.touchscreen.tap(190, 40); await wait(80); ok(!(await p.isVisible('#secim')), 'dışına dokununca kapanıyor');
  await sec('diff', 'zor'); await sec('en', 2); ok(!(await p.isVisible('#secim')) && /Zor/.test(await p.textContent('[data-ayar="diff"]')) && /2 rakip/.test(await p.textContent('[data-ayar="en"]')) && (await p.evaluate(() => localStorage.getItem('sw-diff'))) === 'zor', 'seçince pencere kapanıyor, düğme seçimi gösteriyor');
  { const m = await p.evaluate(() => window.__game().music); ok(m.want === 'menu' && m.army === 'menu' && m.playing, 'ana ekranda hafif mehter çalıyor'); }
  // harita sabit olsun (rastgelesinde bazen dokunacak boş yer kalmıyor; harita çeşitliliğini sim testi sınar)
  await p.evaluate(() => { const r = Math.random; Math.random = () => 0.1; document.getElementById('play').addEventListener('click', () => { Math.random = r; }, { once: true }); });
  await p.tap('#play'); await wait(2500); ok((await p.evaluate(() => window.__game().music.army)) === 0, 'oyun başlayınca Yeniçerinin kendi marşı çalıyor');
  const q = await p.evaluate(() => { const { game } = window.__game(); return { seats: game.seats.join(), t: game.t }; });
  ok(q.seats === '0,1,3' && q.t > 1, 'hızlı oyun 2 rakiple çalışıyor ve zaman ilerliyor');
  ok(await p.evaluate(() => { const { game: g } = window.__game(), b = g.points.filter(q => q.base), sx = q => q.x - q.y, me = b.find(q => q.team === 0); return g.field.k === 3 && b.length === 3 && g.points.filter(q => q.kind === 'kisla').length === 3 && b.every(q => q === me || sx(q) > sx(me) + 5); }), 'üç kişide üçgen harita, oyuncu solda');
  { const m = await p.evaluate(async () => { const { minimap } = await import('./src/iso.js'), { cam, game } = window.__game(), e = game.points.find(q => q.base && q.team === 3), m = minimap(cam, game.field), s = m.to(e.x, e.y), r = document.getElementById('c').getBoundingClientRect(); return { x: s.x * r.width / cam.w, y: s.y * r.height / cam.h, wx: (e.x - e.y) * 32, wy: (e.x + e.y) * 16, in: game.field.poly.every(p => { const q = m.to(...p); return q.x >= m.x && q.x <= m.x + m.w && q.y >= m.y && q.y <= m.y + m.h; }) }; });
    await p.touchscreen.tap(m.x, m.y); await wait(250); const c = await p.evaluate(() => { const { cam } = window.__game(); return { x: cam.x, y: cam.y }; }); ok(m.in && Math.hypot(c.x - m.wx, c.y - m.wy) < 40, 'mini harita alana sığıyor, dokununca kamera oraya gidiyor');
    await p.evaluate(() => { const { game, cam } = window.__game(), b = game.points.find(q => q.base && q.team === 0); cam.x = (b.x - b.y) * 32; cam.y = (b.x + b.y) * 16; }); }
  ok((await p.locator('button:visible').count()) <= 8, 'oyun ekranında en fazla 8 düğme görünüyor (seçim yokken 5)');

  // --- Dokunmatik hareketler ---
  await freeze(); await wait(100);
  ok(!(await st()).selBar, 'seçim yokken ✋/✕ çubuğu gizli');

  // binaya dokun = ne işe yaradığını anlatan kart; emir vermeye engel olmaz
  { const bina = k => p.evaluate(async k => { const { game, cam, ui, rig } = window.__game(), q = game.points.find(o => o.kind === k && !(o.base && o.team)); rig.stop(); cam.x = (q.x - q.y) * 32; cam.y = (q.x + q.y) * 16; ui.selected.clear(); await new Promise(r => requestAnimationFrame(r)); const s = ui.project(q.x, q.y), on = game.points.filter(o => o !== q && o.x + o.y > q.x + q.y).map(o => ui.project(o.x, o.y)), z = cam.zoom, acik = [[0, -22], [0, -40], [-28, -14], [28, -14], [-36, -4], [36, -4], [0, 6]].map(([a, b]) => ({ x: s.x + a * z, y: s.y + b * z })).find(t => on.every(o => Math.abs(o.x - t.x) > 48 || t.y < o.y - 90 * z || t.y > o.y + 18)) || { x: s.x, y: s.y - 22 * z }; return { ...acik, id: q.id }; }, k), eski = await p.evaluate(() => { const { cam } = window.__game(); return [cam.x, cam.y]; });
    const oku = async k => { const q = await bina(k); await p.touchscreen.tap(q.x, q.y); await wait(200); const r = (await p.isVisible('#bina')) ? await p.evaluate(() => { const b = document.getElementById('bina').getBoundingClientRect(); return { t: document.getElementById('bina').innerText, sig: b.left >= 0 && b.right <= innerWidth && b.top >= 0 && b.bottom <= innerHeight }; }) : { t: '', sig: false }; return { ...r, q }; };
    const s = await oku('saray'), k = await oku('kisla'); ok(/Saray/.test(s.t) && /Boş/.test(s.t) && /\+4 asker/.test(s.t) && /%30/.test(s.t) && s.sig, 'saraya dokununca kart ne kattığını anlatıyor'); ok(/Kışla/.test(k.t) && /\+3 asker/.test(k.t) && k.sig, 'kışlanın kartı ayrı');
    await p.touchscreen.tap(k.q.x, k.q.y); await wait(120); ok(!(await p.isVisible('#bina')), 'aynı binaya ikinci dokunuş kartı kapatıyor');
    await p.evaluate(id => { window.__game().game.points[id].owner = 0; }, k.q.id); const m = await oku('kisla'); ok(/Senin/.test(m.t) && !/gönder/.test(m.t), 'benim binamda sahibi "Senin" yazıyor ' + JSON.stringify(m.t));
    const u = await oku('ana'); ok(/Kale/.test(u.t) && /7 asker/.test(u.t) && (await st()).sel === (await st()).units, 'kaleye dokunmak hem hepsini seçiyor hem toplam asker yerini gösteriyor');
    await p.evaluate(([id, x, y]) => { const { game, ui, cam } = window.__game(); game.points[id].owner = -1; ui.selected.clear(); ui.info = null; ui.toast = null; cam.x = x; cam.y = y; }, [k.q.id, ...eski]); await wait(120); }

  // birime dokun = seç; seçiliyken BAŞKA birime dokun = seçimi onun yanına gönder (onu seçime katmaz)
  const a = await unitXY(0), b = await unitXY(1), c = await unitXY(2);
  await p.touchscreen.tap(a.x, a.y); await wait(450);
  ok((await st()).sel === 1 && (await st()).selBar, 'birime dokununca seçiliyor, çubuk görünüyor');
  await p.touchscreen.tap(b.x, b.y); await wait(450);
  const nb = await p.evaluate(() => { const { game, ui } = window.__game(); const us = game.units.filter(u => u.team === 0); const ua = us[0], ub = us[1]; return { sel: ui.selected.size, aMoves: ua.tx !== null, dist: ua.tx === null ? 99 : Math.hypot(ua.tx - ub.x, ua.ty - ub.y), bIdle: ub.tx === null && !ui.selected.has(ub.id) }; });
  ok(nb.sel === 0 && nb.aMoves && nb.dist < 0.5 && nb.bIdle, 'seçiliyken başka birime dokunmak seçili birimi onun yanına gönderiyor, ikincisini seçime katmıyor');
  await freeze(); await wait(100);
  await p.touchscreen.tap(a.x, a.y); await wait(450); await p.touchscreen.tap(a.x, a.y); await wait(450);
  ok((await st()).sel === 0, 'seçili birime tekrar dokunmak seçimi bırakıyor');
  await p.touchscreen.tap(a.x, a.y); await wait(100); await p.touchscreen.tap(a.x, a.y); await wait(300);
  { const t = await st(); ok(t.sel === t.units && t.sel >= 2, `birime çift dokunmak ekrandaki aynı türden hepsini seçiyor (${t.sel}/${t.units})`); }
  await p.tap('#selclear'); await wait(150);
  ok((await st()).sel === 0 && !(await st()).selBar, '✕ düğmesi seçimi bırakıyor ve çubuk kayboluyor');

  // üsse dokun = hepsi
  const base = await p.evaluate(() => { const { game } = window.__game(); const b2 = game.points.find(x => x.base && x.team === 0); return { i: b2.x, j: b2.y }; });
  // binalardan uzak, ekranda düğmelerin altında kalmayan boş bir yer (dokunuş binaya denk gelmesin)
  const goal = await p.evaluate(b => { const { game, ui, cam } = window.__game(); let best = null; for (let i = b.i - 6; i <= b.i + 6; i += 0.5) for (let j = b.j - 6; j <= b.j + 6; j += 0.5) { const s = ui.project(i, j), d = Math.min(...game.points.map(q => Math.hypot(q.x - i, q.y - j) - (q.base ? 0.8 : 0))); if (game.field.depth(i, j) < 1.2 || s.x < 50 || s.x > cam.w - 120 || s.y < 240 || s.y > 460 || Math.hypot(i - b.i, j - b.j) < 2.6 || [-1, 0, 1].some(k => { const o = ui.project(b.i + k * 1.6, b.j + 1.5); return Math.hypot(o.x - s.x, o.y - 18 - s.y) < 70; }) || game.points.some(q => { const o = ui.project(q.x, q.y); return Math.abs(o.x - s.x) < 52 && s.y > o.y - 90 && s.y < o.y + 22; })) continue; if (!best || d > best.d) best = { i, j, d }; } return best; }, base);
  ok(goal && goal.d > 1.2, `kalenin yakınında boş yer var (${goal && goal.d.toFixed(1)})`);
  const bxy = await tileXY(base.i + 0.4, base.j - 0.9);
  await p.touchscreen.tap(bxy.x, bxy.y); await wait(450);
  ok((await st()).sel === (await st()).units, 'üsse dokununca hepsi seçiliyor');
  await p.tap('#selclear'); await wait(150);

  // boş yerde sürükle = çerçeveyle seç (tek parmak, düğmeye gerek yok)
  const cam0 = await p.evaluate(() => { const { cam } = window.__game(); return { x: cam.x, y: cam.y }; });
  const xs = [a, b, c].map(q => q.x), ys = [a, b, c].map(q => q.y);
  await swipe({ x: Math.min(...xs) - 55, y: Math.min(...ys) - 55 }, { x: Math.max(...xs) + 55, y: Math.max(...ys) + 55 });
  ok((await st()).sel === 3, 'boş yerde tek parmakla sürükleyince çerçevedekiler seçiliyor');
  ok(await p.evaluate(c0 => { const { cam } = window.__game(); return cam.x === c0.x && cam.y === c0.y; }, cam0), 'tek parmak sürükleme haritayı kaydırmıyor');

  // seçiliyken dokun = saldır, doğru kareye (tuval ölçüsü kaysa bile)
  await p.evaluate(() => { document.getElementById('c').style.height = 'calc(100vh * 1.12)'; }); await wait(300);
  const gxy = await tileXY(goal.i, goal.j);
  await p.touchscreen.tap(gxy.x, gxy.y); await wait(200);
  const got = await p.evaluate(() => { const us = window.__game().game.units.filter(x => x.team === 0 && x.tx !== null), avg = k => us.reduce((s, u) => s + u[k], 0) / us.length; return us.length && { tx: avg('tx'), ty: avg('ty'), mode: us[0].mode }; });
  ok(got && Math.hypot(got.tx - goal.i, got.ty - goal.j) < 0.7 && got.mode === 'attack', 'seçiliyken dokunulan yere saldır-hareketiyle gidiyor (tuval ölçüsü kaysa bile) ' + JSON.stringify([got, goal]));
  ok((await st()).sel === 0, 'emir verilince seçim kendiliğinden bırakılıyor');
  await p.evaluate(() => { document.getElementById('c').style.height = ''; }); await wait(300);
  await p.evaluate(() => { const { cam } = window.__game(); cam.zoom = 1.3; window.dispatchEvent(new Event('resize')); }); await wait(150);
  ok((await p.evaluate(() => window.__game().cam.zoom)) === 1.3, 'yeniden boyutlandırma yakınlaştırmayı sıfırlamıyor');

  // ✋ Dur (önce üsse dokunup hepsini seç)
  await p.evaluate(() => { window.__game().cam.zoom = 0.7; }); await wait(100);
  const bxy2 = await tileXY(base.i + 0.4, base.j - 0.9);
  await p.touchscreen.tap(bxy2.x, bxy2.y); await wait(450);
  await p.tap('#stop'); await wait(150);
  ok(await p.evaluate(() => (() => { const { game, ui } = window.__game(); const sel = game.units.filter(u => ui.selected.has(u.id)); return sel.length > 0 && sel.every(u => u.tx === null && u.hold); })()), '✋ Dur hedefi iptal edip mevzi tutturuyor');
  // asker modu: varsayılan saldırı; savunmaya geçince düğme yanar, seçim kalır
  const mod = () => p.evaluate(() => { const { game, ui } = window.__game(), sel = game.units.filter(u => ui.selected.has(u.id)); return { n: sel.length, sav: sel.every(u => u.stance === 'sav'), sal: sel.every(u => u.stance === 'sal'), hold: sel.some(u => u.hold), on: [...document.querySelectorAll('[data-stance].on')].map(b => b.dataset.stance).join() }; });
  await p.tap('[data-stance="sav"]'); await wait(200); { const m = await mod(); ok(m.n > 0 && m.sav && m.on === 'sav', 'Savunma düğmesi seçili askerleri savunma moduna alıyor, seçim kalıyor'); }
  await p.tap('[data-stance="sal"]'); await wait(200); { const m = await mod(); ok(m.n > 0 && m.sal && !m.hold && m.on === 'sal', 'Saldırı düğmesi geri alıyor ve beklemeyi bitiriyor'); }
  await p.tap('#stop'); await wait(100);

  // birimden sürükle = ok çizip gönder (tek hareketle seç + gönder)
  await freeze(); await wait(100);
  const a2 = await unitXY(0);
  const gx = await tileXY(goal.i, goal.j);
  await swipe(a2, gx);
  const arr = await p.evaluate(() => { const { game, ui } = window.__game(); const us = game.units.filter(u => u.team === 0); return { moving: us.filter(u => u.tx !== null).length, sel: ui.selected.size, t: us[0].tx }; });
  ok(arr.moving === 1 && arr.sel === 0 && arr.t !== null, 'birimden sürükleyip bırakmak yalnızca o birimi gönderiyor ve seçimi bırakıyor');

  // boşta basılı tut = koş (savaşmaz)
  await freeze(); await wait(100);
  await p.touchscreen.tap(a2.x, a2.y); await wait(450);
  const far = await tileXY(goal.i, goal.j);
  await touch('touchStart', [far]); await wait(600); await touch('touchEnd', []); await wait(600);
  const run = await p.evaluate(() => { const { game, ui } = window.__game(); const u = game.units.filter(x => x.team === 0).find(x => x.tx !== null); return { mode: u && u.mode, used: ui.usedRun }; });
  ok(run.mode === 'move' && run.used && (await st()).sel === 0, 'boşta basılı tutmak birimleri koşturuyor (savaşmaz kipi) ve seçimi bırakıyor');

  const empty = await tileXY(goal.i, goal.j);
  // iki parmakla tek sefer dokunma = iptal (seçim bırakılır; seçim yoksa son emir geri alınır)
  await freeze(); await wait(100);
  const t1 = await unitXY(0);
  await p.touchscreen.tap(t1.x, t1.y); await wait(450);
  ok((await st()).sel === 1, 'birim seçildi (iki parmak iptali senaryosu)');
  const camT = await p.evaluate(() => { const { cam } = window.__game(); return { x: cam.x, y: cam.y, z: cam.zoom }; });
  await touch('touchStart', [{ x: 150, y: 300 }, { x: 230, y: 300 }]); await wait(80); await touch('touchEnd', []); await wait(600);
  const afterTT = await p.evaluate(() => { const { cam, ui } = window.__game(); return { x: cam.x, y: cam.y, z: cam.zoom, sel: ui.selected.size, toast: ui.toast && ui.toast.text }; });
  ok(afterTT.sel === 0 && afterTT.x === camT.x && afterTT.y === camT.y && afterTT.z === camT.z, 'iki parmakla tek dokunuş seçimi bırakıyor, haritayı kaydırmıyor/yakınlaştırmıyor');
  // seçim yokken: son emri geri al
  await p.touchscreen.tap(t1.x, t1.y); await wait(450);
  await p.touchscreen.tap(empty.x, empty.y); await wait(500);
  ok(await p.evaluate(() => window.__game().game.units.some(u => u.team === 0 && u.tx !== null)), 'emir verildi (geri alma senaryosu)');
  await touch('touchStart', [{ x: 150, y: 300 }, { x: 230, y: 300 }]); await wait(80); await touch('touchEnd', []); await wait(600);
  ok(await p.evaluate(() => !window.__game().game.units.some(u => u.team === 0 && u.tx !== null)), 'seçim yokken iki parmakla dokunuş son emri geri alıyor');

  // --- Özel yetenekler ---
  await freeze(); await wait(100);
  ok((await p.locator('#skills button:visible').count()) === 3, '3 yetenek düğmesi görünüyor');
  const tgt = await tileXY(base.i, base.j + 1.5);
  // soğumadayken dokunmak hedeflemeyi başlatmaz
  await p.evaluate(() => { const { game } = window.__game(); game.teams[0].skills.sifa = 20; });
  await p.tap('[data-skill="sifa"]'); await wait(120);
  ok(await p.evaluate(() => window.__game().ui.aimSkill === null), 'soğumadaki yetenek hedeflemeyi başlatmıyor');
  // Şifa: hazırken dokun, parmağı bas-sürükle-bırak
  await p.evaluate(() => { const { game } = window.__game(); game.teams[0].skills.sifa = 0; game.units.filter(u => u.team === 0).forEach(u => { u.hp = u.maxHp * 0.4; }); });
  await p.tap('[data-skill="sifa"]'); await wait(120);
  ok(await p.evaluate(() => window.__game().ui.aimSkill === 'sifa'), 'hazır yeteneğe dokununca hedefleme başladı');
  await touch('touchStart', [{ x: tgt.x + 30, y: tgt.y + 44 }]);
  for (let k = 1; k <= 4; k++) await touch('touchMove', [{ x: tgt.x + 30 - k * 7.5, y: tgt.y + 44 }]);
  const aimNow = await p.evaluate(() => { const { ui } = window.__game(); return ui.aim && { x: ui.aim.x, y: ui.aim.y }; });
  ok(aimNow !== null, 'hedeflerken alan önizlemesi var');
  await touch('touchEnd', []); await wait(600);
  const healed = await p.evaluate(() => { const { game, ui } = window.__game(); const us = game.units.filter(u => u.team === 0 && Math.hypot(u.x - ui.lastCast.x, u.y - ui.lastCast.y) <= 3.2); return { n: us.length, min: Math.min(...us.map(u => u.hp / u.maxHp)), cd: game.teams[0].skills.sifa, aim: ui.aimSkill, used: ui.usedSkill }; });
  await p.waitForFunction(() => { const { game, ui } = window.__game(); const us = game.units.filter(u => u.team === 0 && Math.hypot(u.x - ui.lastCast.x, u.y - ui.lastCast.y) <= 3.2); return us.length >= 3 && us.every(u => u.hp / u.maxHp > 0.65); }, null, { timeout: 15000 });
  ok(healed.n >= 3 && healed.cd > 30 && healed.aim === null && healed.used, 'Şifa zamanla %30 can bastı, bekleme başladı, hedefleme kapandı');
  ok(await p.evaluate(() => document.querySelector('[data-skill="sifa"]').classList.contains('cool')), 'kullanılan yetenek düğmesinde soğuma göstergesi var');
  // Ok Yağmuru: yalnızca düşmana hasar
  await p.evaluate(() => { const { game } = window.__game(); game.teams[0].skills.yagmur = 0; const b3 = game.points.find(x => x.base && x.team === 0); const e0 = game.units.find(u => u.team !== 0); e0.x = b3.x; e0.y = b3.y + 1.5; e0.hp = e0.maxHp; window.__foe = e0.id; });
  await p.tap('[data-skill="yagmur"]'); await wait(120);
  await touch('touchStart', [{ x: tgt.x, y: tgt.y + 44 }]); await touch('touchMove', [{ x: tgt.x, y: tgt.y + 44 }]); await touch('touchEnd', []); await wait(600);
  await p.waitForFunction(() => { const e0 = window.__game().game.units.find(u => u.id === window.__foe); return !e0 || e0.hp <= e0.maxHp * 0.85; }, null, { timeout: 15000 }); ok(true, 'Ok Yağmuru alandaki düşmana zamanla hasar verdi');
  await p.evaluate(() => { const { game } = window.__game(); game.units = game.units.filter(u => u.id !== window.__foe); }); // yağmurdan sağ çıkan düşman sonraki adımlarda askerlere saldırmasın
  // düğmeyi basılı tutup doğrudan haritaya sürükle ve bırak = kullan; düğmenin yanında bırak = iptal
  await freeze(); await wait(100);
  await p.evaluate(() => { const { game } = window.__game(); game.teams[0].skills.sifa = 0; game.teams[0].skills.mehter = 0; game.units.filter(u => u.team === 0).forEach(u => { u.hp = u.maxHp * 0.4; }); });
  const sb = await p.evaluate(() => { const r = document.querySelector('[data-skill="sifa"]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  const tg2 = await tileXY(base.i, base.j + 1.5);
  await touch('touchStart', [{ x: sb.x, y: sb.y }]);
  for (let k = 1; k <= 8; k++) await touch('touchMove', [{ x: sb.x + (tg2.x - sb.x) * k / 8, y: sb.y + (tg2.y + 44 - sb.y) * k / 8 }]);
  const during = await p.evaluate(() => { const { ui } = window.__game(); return { aiming: ui.aimSkill, hasAim: !!ui.aim }; });
  ok(during.aiming === 'sifa' && during.hasAim, 'düğmeyi basılı tutup sürüklerken alan önizlemesi çıkıyor');
  await touch('touchEnd', []); await wait(600);
  await p.waitForFunction(() => { const { game, ui } = window.__game(); const us = game.units.filter(u => u.team === 0 && Math.hypot(u.x - ui.lastCast.x, u.y - ui.lastCast.y) <= 3.2); return us.length >= 2 && us.every(u => u.hp / u.maxHp > 0.5); }, null, { timeout: 15000 });
  const dragCast = await p.evaluate(() => { const { game, ui } = window.__game(); const us = game.units.filter(u => u.team === 0 && Math.hypot(u.x - ui.lastCast.x, u.y - ui.lastCast.y) <= 3.2); return { n: us.length, min: Math.min(...us.map(u => u.hp / u.maxHp)), cd: game.teams[0].skills.sifa, aim: ui.aimSkill }; });
  ok(dragCast.n >= 2 && dragCast.min > 0.5 && dragCast.cd > 30 && dragCast.aim === null, 'düğmeden sürükleyip bırakmak yeteneği kullandı (şifa bastı, bekleme başladı)');
  // iptal: düğmenin yanında bırak
  await touch('touchStart', [{ x: sb.x, y: sb.y }]);
  for (let k = 1; k <= 8; k++) await touch('touchMove', [{ x: sb.x + (tg2.x - sb.x) * k / 8, y: sb.y + (tg2.y + 44 - sb.y) * k / 8 }]);
  const hb = await p.evaluate(() => { const r = document.querySelector('[data-skill="mehter"]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await touch('touchEnd', []); await wait(400);
  await p.evaluate(() => { const { game } = window.__game(); game.teams[0].skills.yagmur = 0; });
  const hs = await p.evaluate(() => { const r = document.querySelector('[data-skill="mehter"]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await touch('touchStart', [{ x: hs.x, y: hs.y }]);
  for (let k = 1; k <= 6; k++) await touch('touchMove', [{ x: hs.x - k * 25, y: hs.y - k * 30 }]);
  for (let k = 1; k <= 6; k++) await touch('touchMove', [{ x: hs.x - 150 + k * 25, y: hs.y - 180 + k * 30 }]);
  await touch('touchEnd', []); await wait(500);
  const cancelled = await p.evaluate(() => { const { game, ui } = window.__game(); return { cd: game.teams[0].skills.mehter, aim: ui.aimSkill }; });
  ok(cancelled.cd === 0 && cancelled.aim === null, 'sürükleyip düğmenin yanında bırakmak yeteneği iptal ediyor (kullanılmıyor)');

  // iki parmakla dokunma hedeflemeyi iptal eder
  await p.evaluate(() => { const { game } = window.__game(); game.teams[0].skills.mehter = 0; });
  await p.tap('[data-skill="mehter"]'); await wait(120);
  await touch('touchStart', [{ x: 150, y: 300 }, { x: 230, y: 300 }]); await wait(80); await touch('touchEnd', []); await wait(600);
  ok(await p.evaluate(() => window.__game().ui.aimSkill === null), 'iki parmakla dokunma yetenek hedeflemeyi iptal ediyor');

  // --- Hedef seçme: seçiliyken düşmana dokun ---
  await freeze(); await wait(150);
  const foePos = await p.evaluate(async () => {
    const { game, ui, cam } = window.__game(), iso = await import('./src/iso.js'), sim = await import('./src/sim.js');
    const me = game.units.find(u => u.team === 0), t = game.teams.find(q => q.id !== 0 && q.alive).id;
    game.units = game.units.filter(u => u.team === 0); game.points.forEach(q => { q.cd = 1e9; });
    const b = game.points.find(q => q.base && q.team === 0), e = sim.spawnUnit(game, t, 'zirh', b.x + 1.9, b.y - 1.9); e.hold = true; e.cd = 1e9; window.__foe = e;
    ui.selected.clear(); ui.selected.add(me.id); window.__me = me; const s = iso.toScreen(cam, e.x, e.y); return { x: s.x, y: s.y - 18 * cam.zoom };
  });
  await wait(120); await p.touchscreen.tap(foePos.x, foePos.y); await wait(120);
  ok(await p.evaluate(() => window.__me.focus === window.__foe.id && window.__game().ui.selected.size === 0), 'seçiliyken düşmana dokununca asker o hedefe odaklanıyor');
  await p.evaluate(() => { const { game } = window.__game(); game.units = game.units.filter(u => u !== window.__foe); });

  // --- Üretim kartında ilerleme ---
  await freeze(); await wait(150);
  const cards = () => p.evaluate(() => [...document.querySelectorAll('[data-prod]')].map(b => ({ k: b.dataset.prod, on: b.classList.contains('on'), t: b.querySelector('small').textContent, pg: parseFloat(b.style.getPropertyValue('--pg') || '0') })));
  let cs = await cards();
  ok(cs.find(c => c.on).t.match(/^(\d+ sn|Çeri)$/) && cs.filter(c => !c.on).every(c => (c.k === 'dev' ? c.t === 'Dev' : c.t === (c.k === 'okcu' ? 'Kemankeş' : 'Cebeli'))), 'seçili üretim kartı kalan süreyi gösteriyor, diğerleri adını');
  await p.evaluate(() => { const { game } = window.__game(); game.teams[0].spawnT = 0; game.units = game.units.filter(u => u.team !== 0 || game.units.indexOf(u) < 2); });
  await p.tap('[data-prod="okcu"]'); await wait(200);
  const c1 = (await cards()).find(c => c.k === 'okcu');
  await p.evaluate(() => { window.__game().game.teams[0].spawnT = 3; }); await wait(150);
  const c2 = (await cards()).find(c => c.k === 'okcu');
  ok(c1.on && c2.pg > c1.pg && c2.t !== c1.t, `üretim çemberi doluyor (${c1.pg} → ${c2.pg}) ve saniye azalıyor (${c1.t} → ${c2.t})`);
  await p.evaluate(() => { const { game } = window.__game(); for (let i = 0; i < 25; i++) game.units.push({ id: 5000 + i, team: 0, type: 'piyon', x: game.points.find(q => q.base && q.team === 0).x - 1 + (i % 5) * 0.5, y: game.points.find(q => q.base && q.team === 0).y + 2 + Math.floor(i / 5) * 0.5, hp: 1000, maxHp: 1000, tx: null, ty: null, mode: 'attack', hold: true, haste: 0, cd: 0, atk: 0, moving: false, fx: 0, fy: 0 }); }); await wait(150);
  const dolu = await p.evaluate(() => { const { game } = window.__game(); return { n: game.units.filter(u => u.team === 0).length, owned: game.points.filter(q => q.owner === 0).length, txt: [...document.querySelectorAll('[data-prod].on small')].map(e => e.textContent).join() }; });
  ok((await wait(250), (await cards()).find(c => c.on).t === 'Kemankeş') && await p.evaluate(() => [...document.querySelectorAll('[data-prod]')].every(b => +getComputedStyle(b).opacity < 0.7)), `kapasite dolunca kartlarda adları duruyor ve silikleşiyorlar (${JSON.stringify(dolu)})`);
  await p.evaluate(() => { const { game } = window.__game(); game.units = game.units.filter(u => u.id < 5000); }); await p.tap('[data-prod="piyon"]');
  await p.evaluate(() => { const { game } = window.__game(); game.points.filter(q => !q.base).slice(0, 4).forEach(q => { q.owner = 0; }); game.teams[0].devT = 25; }); await wait(150);
  ok(/^Dev %\d+$/.test((await cards()).find(c => c.k === 'dev').t), 'yarım kalan devin ilerlemesi kartında yazıyor');
  await p.evaluate(() => { const { game } = window.__game(); game.points.forEach(q => { if (!q.base) q.owner = -1; }); game.teams[0].devT = 0; });

  // --- ↩ Çekil: düğme ve üsse dokunma ---
  await freeze(); await wait(150);
  await p.evaluate(() => { const { game, cam } = window.__game(); const b4 = game.points.find(x => x.base && x.team === 0); cam.zoom = 0.7; cam.x = (b4.x - b4.y) * 32; cam.y = (b4.x + b4.y) * 16; }); await wait(150);
  const bxy3 = await tileXY(base.i + 0.4, base.j - 0.9);
  await p.touchscreen.tap(bxy3.x, bxy3.y); await wait(450);   // seçim yokken üsse dokun = hepsini seç
  { const t = await st(); ok(t.sel === t.units && t.sel >= 2, `üsse dokununca hepsi seçildi (${t.sel}/${t.units}, çekilme senaryosu)`); }
  // çekilme uzun sürsün (yavaş CI'da da bayrakları yakalayabilelim): birimleri üsten 5 kare uzağa al
  await p.evaluate(() => { const { game } = window.__game(); const b5 = game.points.find(x => x.base && x.team === 0); game.units.filter(u => u.team === 0).forEach((u, k) => { u.x = b5.x + 3.6 + (k - 1) * 0.8; u.y = b5.y - 3.6 + (k - 1) * 0.8; }); });
  await p.tap('#retreat'); await wait(150);
  const rt = await p.evaluate(() => { const { game, ui } = window.__game(); const us = game.units.filter(u => u.team === 0); return { sel: ui.selected.size, all: us.every(u => u.retreat && u.mode === 'move' && u.tx !== null), toast: !document.getElementById('toast').hidden }; });
  ok(rt.sel === 0 && rt.all && rt.toast, '↩ Çekil düğmesi: birimler savaşmadan çekiliyor, seçim bırakılıyor, mesaj çıkıyor');
  await p.waitForFunction(() => window.__game().game.units.filter(u => u.team === 0).every(u => !u.retreat && u.hold && u.tx === null), null, { timeout: 15000 });
  ok(true, 'çekilen birimler varınca mevzi tutuyor');
  await freeze(); await wait(150);
  await p.evaluate(() => { const { game } = window.__game(); const b6 = game.points.find(x => x.base && x.team === 0); game.units.filter(u => u.team === 0).forEach((u, k) => { u.x = b6.x + 2.3 + (k - 1) * 0.6; u.y = b6.y - 2.3 + (k - 1) * 0.6; }); });
  await wait(100);
  const au = await unitXY(0);
  await p.touchscreen.tap(au.x, au.y); await wait(450);
  await p.touchscreen.tap(bxy3.x, bxy3.y); await wait(150);
  const rt2 = await p.evaluate(() => { const { game, ui } = window.__game(); const u = game.units.filter(x => x.team === 0)[0]; return { sel: ui.selected.size, retreat: u.retreat, mode: u.mode }; });
  ok(rt2.sel === 0 && rt2.retreat && rt2.mode === 'move', 'seçiliyken üsse dokunmak da geri çekilmeyi başlatıyor');

  // seçili askerler yuvarlağı: yeteneklerin üstünde görünür, dokununca seçim bırakılır
  await freeze(); await wait(100);
  const w = await unitXY(0);
  ok(!(await p.isVisible('#selclear')), 'seçim yokken yuvarlak görünmüyor');
  await p.touchscreen.tap(w.x, w.y); await wait(450);
  { const bb = await p.locator('#selclear').boundingBox(), sb = await p.locator('#skills [data-skill]').first().boundingBox();
    ok((await st()).sel === 1 && bb && bb.y + bb.height <= sb.y + 1, 'seçilenleri gösteren yuvarlak yeteneklerin üstünde');
    ok(await p.evaluate(() => { const c = document.querySelector('#selclear canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n > 500; }), 'yuvarlakta seçilen asker çiziliyor'); }
  await p.tap('#selclear'); await wait(150);
  ok((await st()).sel === 0 && !(await p.isVisible('#selclear')), 'yuvarlağa dokununca seçim bırakılıyor');
  // tür yuvarlakları: karışık seçimde kaçar tane olduğu yazar, dokununca yalnızca o tür kalır
  await p.evaluate(() => { const { game, ui } = window.__game(); const m = game.units.find(u => u.team === 0); ['piyon', 'piyon', 'piyon', 'okcu', 'okcu', 'zirh', 'dev'].forEach((type, k) => { game.units.push({ ...m, id: 98000 + k, type, tx: null, ty: null, hold: true }); ui.selected.add(98000 + k); }); }); await wait(200);
  { const g = await p.evaluate(() => [...document.querySelectorAll('[data-group]')].filter(b => b.offsetParent).map(b => { const r = b.getBoundingClientRect(); return { k: b.dataset.group, n: b.textContent, x: r.x, right: r.right }; }));
    const right = await p.evaluate(() => Math.min(...[...document.querySelectorAll('#skills button')].filter(b => b.offsetParent).map(b => b.getBoundingClientRect().x)));
    ok(g.map(x => x.k + x.n).join() === 'piyon3,okcu2,zirh1,dev1' && g.every((x, i) => !i || x.x > g[i - 1].x), `tür yuvarlakları soldan sağa kılıçlı, okçu, kalkanlı, dev; sayılar doğru (${g.map(x => x.k + x.n)})`);
    ok(g[3].right <= right, 'tür yuvarlakları yeteneklerle çakışmıyor'); }
  await p.tap('[data-group="piyon"]'); await wait(150);
  ok(await p.evaluate(() => { const { game, ui } = window.__game(); return ui.selected.size === 3 && game.units.filter(u => ui.selected.has(u.id)).every(u => u.type === 'piyon'); }), 'kılıçlı yuvarlağına dokununca yalnızca 3 kılıçlı seçili kalıyor');
  await p.evaluate(() => { const { game, ui } = window.__game(); ui.selected.clear(); game.units = game.units.filter(u => u.id < 98000); }); await wait(100);
  // seçili askerin üstünde kırmızı üçgen
  { const red = () => p.evaluate(() => { const { game, ui, cam } = window.__game(), m = game.units.find(u => u.team === 0), { x, y } = ui.project(m.x, m.y), r = document.getElementById('c').width / document.getElementById('c').clientWidth, h = 75 * cam.zoom, d = document.getElementById('c').getContext('2d').getImageData((x - 8) * r, (y - h - 20) * r, 16 * r, 22 * r).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] === 255 && d[i + 1] === 42 && d[i + 2] === 42) n++; return n; });
    const off = await red(), q = await unitXY(0); await p.touchscreen.tap(q.x, q.y); await wait(450); const on = await red(); await p.tap('#selclear'); await wait(100);
    ok(off === 0 && on > 25, `seçili askerin üstünde kırmızı üçgen çıkıyor (${off} -> ${on})`); }
  // çift dokunma artık emri iptal etmez
  { const w2 = await unitXY(0); await p.touchscreen.tap(w2.x, w2.y); await wait(450); }
  await p.touchscreen.tap(empty.x, empty.y); await wait(120); await p.touchscreen.tap(empty.x + 8, empty.y + 5); await wait(250);
  ok(await p.evaluate(() => window.__game().game.units.some(u => u.team === 0 && u.tx !== null)), 'boşa çift dokunmak emri iptal etmiyor');
  { const kip = () => p.evaluate(() => window.__game().game.units.filter(u => u.team === 0 && u.tx !== null).map(u => u.mode).join()), sec = async () => { await freeze(); await wait(500); const w = await unitXY(0); await p.touchscreen.tap(w.x, w.y); await wait(450); };
    await sec(); await p.touchscreen.tap(empty.x, empty.y); await wait(120); const tek = await kip(); await p.touchscreen.tap(empty.x + 6, empty.y - 5); await wait(120); const cift = await kip(); ok(tek === 'attack' && cift === 'move', `tek dokunuş yolda savaşır, çift dokunuş dümdüz gider (${tek} -> ${cift})`);
    await sec(); await p.touchscreen.tap(empty.x, empty.y); await wait(700); await p.touchscreen.tap(empty.x, empty.y); await wait(120); ok((await kip()) === 'attack', 'geç gelen ikinci dokunuş çift dokunuş sayılmıyor'); await freeze(); }

  // ana üs uyarısı
  await freeze(); await wait(100);
  ok(!(await p.isVisible('#alarm')), 'düşman yokken üs uyarısı yok');
  await p.evaluate(() => { const { game } = window.__game(); const b = game.points.find(q => q.base && q.team === 0), m = game.units.find(u => u.team === 0); game.teams.forEach(t => { if (t.id) for (const k in t.skills) t.skills[k] = 1e9; }); /* rakip yetenek efekti ölçülen piksellere karışmasın */ game.units.push({ ...m, id: 99001, team: 1, x: b.x - 2.5, y: b.y, tx: null, ty: null, hold: true, cd: 9 }); }); await wait(300);
  ok(await p.isVisible('#alarm'), 'düşman üsse yaklaşınca uyarı çıkıyor');
  await p.evaluate(() => { window.__game().cam.x = 0; }); await p.tap('#alarm'); await wait(150);
  ok(await p.evaluate(() => { const { game, cam } = window.__game(); const b = game.points.find(q => q.base && q.team === 0); return Math.abs(cam.x - (b.x - b.y) * 32) < 40; }), 'uyarıya dokununca kamera üsse gidiyor');
  await p.evaluate(() => { const { game } = window.__game(); game.units = game.units.filter(u => u.id !== 99001); });

  // çift dokunma: ne kamera ne sayfa kayar (iPhone'da sayfa yukarı gidiyordu). Tarayıcının kendi hareketi her yerde kapalı olmalı.
  { const cam0 = await p.evaluate(() => { const { cam } = window.__game(); return [cam.x, cam.y, cam.zoom].join(); }); for (const [x, y] of [[60, 330], [200, 420], [330, 200]]) { await p.touchscreen.tap(x, y); await p.touchscreen.tap(x, y); await wait(60); }
    ok(await p.evaluate(c => { const { cam } = window.__game(); return [cam.x, cam.y, cam.zoom].join() === c; }, cam0), 'çift dokununca kamera kaymıyor');
    ok(await p.evaluate(() => [...document.querySelectorAll('body, body *')].every(e => getComputedStyle(e).touchAction !== 'auto')), 'hiçbir öğede tarayıcının çift dokunma hareketi açık değil');
    ok(await p.evaluate(() => { const e = new TouchEvent('touchstart', { cancelable: true, bubbles: true }); document.getElementById('c').dispatchEvent(e); return e.defaultPrevented; }), 'haritada dokunuşun varsayılan işi kapalı');
    ok(await p.evaluate(async () => { const d = document.createElement('div'); d.style.cssText = 'height:3000px'; document.documentElement.append(d); window.scrollTo(0, 180); const ilk = window.scrollY; await new Promise(r => setTimeout(r, 200)); const son = window.scrollY; d.remove(); return ilk > 0 && son === 0; }), 'sayfa kayarsa kendiliğinden yerine dönüyor'); await p.evaluate(() => window.__game().ui.selected.clear()); }

  // nokta renkleri: tarafsız silik gri, ele geçirilince takımın rengi (çizilen piksellerden ölçülür)
  await freeze(); await wait(100);
  // sahneyi kur: kalelere en uzak tarafsız ekonomi noktasını seç (arkasında kalenin kırmızı halısı kalırsa bayrak sanılır), birimleri ondan 3 kare uzağa (görüş içinde, ele geçirmeden uzak) koy
  const pid = await p.evaluate(() => { const { game, cam } = window.__game(); const far = m => Math.min(...game.points.filter(x => x.base).map(b => Math.hypot(m.x - b.x, m.y - b.y))); const q = game.points.filter(x => !x.base && x.kind === 'eko' && x.owner === -1).sort((m, n) => far(n) - far(m))[0]; game.teams.forEach(t => { t.spawnT = -1e9; }); game.units.filter(u => u.team === 0).forEach((u, k) => { u.tx = u.ty = null; u.hold = true; u.x = q.x + (q.x > 12 ? -1 : 1) * (3 + k * 0.4); u.y = q.y; }); /* ölçülen pikselin önünde kimse durmasın */ game.units = game.units.filter(u => u.team === 0 || Math.hypot(u.x - q.x, u.y - q.y) > 5); q.prog = 0; q.capTeam = -1; cam.zoom = 0.7; cam.x = (q.x - q.y) * 32; cam.y = (q.x + q.y) * 16; return q.id; });
  await wait(150);
  const px = () => p.evaluate(id => { const { game, ui } = window.__game(); const pt = game.points[id]; const s = ui.project(pt.x, pt.y); const dpr = document.getElementById('c').width / document.getElementById('c').clientWidth; const d = document.getElementById('c').getContext('2d').getImageData(Math.round((s.x + 16) * dpr), Math.round(s.y * dpr), 1, 1).data; return { id, rgb: [d[0], d[1], d[2]], owner: pt.owner }; }, pid);
  // nokta sisten yeni çıktı, yavaş yavaş aydınlanır: renk oturana kadar bekle (en çok 5 sn)
  const settle = async () => { let a = await px(); for (let k = 0; k < 20; k++) { await wait(250); const b = await px(); if (a.rgb.every((v, i) => Math.abs(v - b.rgb[i]) < 2)) return b; a = b; } return a; };
  const neutral = await settle();
  await p.evaluate(id => { window.__game().game.points[id].owner = 0; }, neutral.id); await wait(300);
  const owned = await px();
  const spread = c => Math.max(...c) - Math.min(...c);
  ok(neutral.owner === -1 && spread(neutral.rgb) < 15 && neutral.rgb[0] > 150, `tarafsız nokta silik gri çiziliyor (rgb ${neutral.rgb})`);
  ok(owned.owner === 0 && owned.rgb[0] > 130 && owned.rgb[1] < 60 && owned.rgb[2] < 90, `ele geçirilen nokta takımın (kırmızı) rengini alıyor (rgb ${owned.rgb})`);

  // sancak: ele geçirilen noktanın direğinde takım renginde bayrak dalgalanır, tarafsızda direk boştur
  const flag = () => p.evaluate(async id => { const { game, ui, cam } = window.__game(), { kindOf, poleOf } = await import('./src/buildings.js'), pt = game.points[id], q = poleOf(kindOf(pt)), s = ui.project(pt.x, pt.y), c = document.getElementById('c'), k = c.width / c.clientWidth, z = cam.zoom;
    const d = c.getContext('2d').getImageData((s.x + (q.x + 3) * z) * k, (s.y + (q.y - q.len + 2) * z) * k, 22 * z * k, 19 * z * k).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 120 && d[i + 1] < 70 && d[i + 2] < 90) n++; return n / (d.length / 4); }, pid);
  const f1 = await flag(); await p.evaluate(id => { window.__game().game.points[id].owner = -1; }, pid); await wait(300); const f0 = await flag();
  ok(f1 > 0.3 && f0 < 0.05, `ele geçirilen noktada takım sancağı dalgalanıyor, tarafsızda yok (${f1.toFixed(2)} / ${f0.toFixed(2)})`);

  // iki parmak: kaydır + yakınlaştır
  const before = await p.evaluate(() => { const { cam } = window.__game(); return { x: cam.x, y: cam.y, z: cam.zoom }; });
  await touch('touchStart', [{ x: 150, y: 400 }, { x: 250, y: 400 }]);
  for (let k = 1; k <= 6; k++) await touch('touchMove', [{ x: 150 + k * 8, y: 400 + k * 6 }, { x: 250 + k * 12, y: 400 + k * 6 }]);
  await touch('touchEnd', []); await wait(600);
  const after = await p.evaluate(() => { const { cam, ui } = window.__game(); return { x: cam.x, y: cam.y, z: cam.zoom, moved: ui.camMoved }; });
  ok(after.moved && (Math.hypot(after.x - before.x, after.y - before.y) > 20) && after.z > before.z, 'iki parmak haritayı kaydırıyor ve yakınlaştırıyor');

  // --- Duraklatma menüsü (☰) ---
  ok(await p.isVisible('#menubtn') && !(await p.isVisible('#mute')), 'sağ üstte menü düğmesi var, ses düğmesi yok');
  await p.tap('#menubtn'); await wait(200);
  const pt0 = await p.evaluate(() => window.__game().game.t); await wait(700);
  const pt1 = await p.evaluate(() => window.__game().game.t);
  ok(await p.isVisible('#pause') && Math.abs(pt1 - pt0) < 0.001, 'menü açılınca oyun duruyor');
  const sesli = () => p.getAttribute('#p-vol [data-vol="ses"] button', 'aria-label');
  await p.tap('#p-vol [data-vol="ses"] button'); await wait(100);
  ok((await sesli()).includes('Kapalı') && (await p.evaluate(() => localStorage.getItem('sw-mute'))) === '1', 'ses kapatıldı ve tercih saklandı');
  await p.tap('#p-vol [data-vol="ses"] button'); ok((await sesli()).includes('Açık'), 'ses yeniden açıldı');
  await p.tap('#p-resume'); await wait(500);
  ok(!(await p.isVisible('#pause')) && (await p.evaluate(() => window.__game().game.t)) > pt1 + 0.2, '▶ Devam ile oyun kaldığı yerden sürüyor');
  await p.tap('#menubtn'); await p.tap('#p-restart'); await wait(500);
  ok((await p.evaluate(() => window.__game().game.t)) < 1.5 && !(await p.isVisible('#pause')), '🔄 Yeniden başla yeni oyun başlatıyor');
  await p.tap('#menubtn'); await p.tap('#p-menu'); await wait(300);
  ok(await p.isVisible('#menu') && !(await p.isVisible('#pause')), '🏠 Ana menü giriş ekranına dönüyor');

  // --- Ordular: 4 takım x 3 tür ayrı görünmeli; yürüme ve vuruş kareleri duruştan farklı olmalı ---
  const art = await p.evaluate(async () => {
    const { drawSoldier } = await import('./src/soldiers.js');
    const c = document.createElement('canvas'); c.width = c.height = 260; const x = c.getContext('2d', { willReadFrequently: true });
    const shot = o => { x.clearRect(0, 0, 260, 260); drawSoldier(x, { x: 110, y: 230, z: 1.4, id: 0, dir: 1, back: false, moving: false, cd: 0, t: 0, ...o }); return c.toDataURL(); };
    const looks = [], still = [];
    for (let team = 0; team < 4; team++) for (const type of ['piyon', 'okcu', 'zirh', 'dev']) {
      const idle = shot({ army: team, type }); looks.push(idle);
      if (shot({ army: team, type, moving: true, t: 0.12 }) === idle || shot({ army: team, type, cd: type === 'dev' ? 1.7 : 0.75 }) === idle || shot({ army: team, type, fall: 0.4 }) === idle) still.push(team + type);
    }
    return { n: new Set(looks).size, still };
  });
  ok(art.n === 16 && art.still.length === 0, '4 ordu x 4 tür (dev dahil) = 16 farklı asker; yürüme, vuruş ve ölüm hareketi var' + art.still.join());

  // --- Canlandırmalı hâl: yukarıdaki sınamalar "hareketi azalt" ile koşar; burada açılış turu, savurma, vuruş tepkisi ve zafer sevinci denenir ---
  { const c2 = await browser.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, serviceWorkers: 'block' }), q = await c2.newPage(); q.on('pageerror', e => errs.push(e.message)); q.on('console', m => m.type() === 'error' && errs.push(m.text()));
    await q.goto(url); await q.waitForSelector('.level'); await q.tap('[data-tab="quick"]'); await q.tap('[data-ayar="en"]'); await q.waitForTimeout(400); await q.tap('#secim [data-en="1"]'); await q.tap('#play');
    const at = () => q.evaluate(() => { const { game, cam, rig } = window.__game(), b = game.points.find(k => k.base && k.team === 0); return { d: Math.hypot(cam.x - (b.x - b.y) * 32, cam.y - (b.x + b.y) * 16), z: cam.zoom, x: cam.x, left: (b.x - b.y) * 32 < cam.x - 40, busy: rig.busy }; });
    const tour = await at(); await q.waitForFunction(() => !window.__game().rig.busy, null, { timeout: 8000 }); const home = await at();
    ok(tour.d > 100 && tour.z < 0.5 && home.d > 40 && home.d < 130 && home.left && Math.abs(home.z - 0.7) < 0.01, 'açılışta kamera haritanın tepesinden üsse süzülüyor, kale ekranın solunda');
    const cdp2 = await c2.newCDPSession(q), tp = (type, pts) => cdp2.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map((t, id) => ({ ...t, id })) });
    await tp('touchStart', [{ x: 230, y: 300 }, { x: 330, y: 300 }]); for (let k = 1; k <= 5; k++) await tp('touchMove', [{ x: 230 - k * 22, y: 300 }, { x: 330 - k * 22, y: 300 }]); await tp('touchEnd', []);
    const x1 = (await at()).x; await wait(400); const x2 = (await at()).x; ok(Math.abs(x2 - x1) > 5, `parmak kalkınca harita kayarak duruyor (${Math.abs(x2 - x1).toFixed(0)})`);
    ok(await q.evaluate(async () => { const { game, ui } = window.__game(), m = game.units.find(u => u.team === 0); const see = new Set(); game.units.push({ ...m, id: 88001, team: 2, x: m.x + 0.6, y: m.y, hp: 1e4, maxHp: 1e4, tx: null });
      for (let k = 0; k < 60; k++) { await new Promise(r => requestAnimationFrame(r)); if (ui.fx.react(88001)) see.add('tepki'); for (const f of ui.fx.list) see.add(f.k); } game.units = game.units.filter(u => u.id !== 88001); return see.has('tepki') && see.has('num') && see.has('spark'); }), 'vurulan asker geri yaylanıyor, hasar sayısı ve kıvılcım çıkıyor');
    await q.evaluate(() => { const { game } = window.__game(); game.units = game.units.filter(u => u.team === 0); game.teams.forEach(t => { if (t.id) t.alive = false; }); game.winner = 0; }); await wait(900);
    ok(await q.evaluate(() => window.__game().ui.cheer) && !(await q.isVisible('#msg')), 'zaferde önce askerler seviniyor'); await q.waitForSelector('#msg:not([hidden])', { timeout: 8000 }); ok(await q.isVisible('#msg.win'), 'ardından zafer ekranı geliyor');
    await c2.close(); }

  ok(errs.length === 0, 'konsol hatası yok' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await browser.close(); server.close();
  console.log('e2e tamam');
})().catch(e => { console.error(e.message); process.exit(1); });
