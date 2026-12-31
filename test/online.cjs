// Çevrimiçi oyun testi: 4 ayrı telefon (tarayıcı bağlamı), sahte aktarma sunucusu (gerçek MQTT paketleriyle), kurucu + 3 misafir.
// `node test/online.cjs tek` herkesin tek oynadığı, `takim` 2'ye 2 bölümünü koşar; parametresiz ikisi arka arkaya (rövanşla) koşar.
// GERCEK=1 ile sahte sunucu yerine gerçek ortak sunucular kullanılır.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const root = path.join(__dirname, '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => { const f = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(root) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
const parca = process.argv[2]; // tek | takim | (ikisi)
const ok = (c, m) => { if (!c) throw new Error('BAŞARISIZ: ' + m); console.log('  ✓', m); };

(async () => {
  await new Promise(r => server.listen(0, r)); const url = `http://localhost:${server.address().port}/`;
  const { packet, unpack } = await import('../src/relay.js');
  const subs = [], traffic = { n: 0, bytes: 0, texts: [] }; // [url, konu, ws]
  const broker = ws => {
    let rest = Buffer.alloc(0);
    ws.onMessage(d => {
      const r = unpack(new Uint8Array(Buffer.concat([rest, Buffer.from(d)]))); rest = Buffer.from(r.rest);
      for (const [t, b] of r.packets) {
        if (t >> 4 === 1) ws.send(Buffer.from(packet(0x20, [0, 0])));
        else if (t >> 4 === 8) { const n = b[2] * 256 + b[3]; subs.push([ws.url(), Buffer.from(b.slice(4, 4 + n)).toString(), ws]); ws.send(Buffer.from(packet(0x90, [b[0], b[1], 0]))); }
        else if (t >> 4 === 3) { const n = b[0] * 256 + b[1], topic = Buffer.from(b.slice(2, 2 + n)).toString(); traffic.n++; traffic.bytes += b.length; if (traffic.texts.length < 300) traffic.texts.push(Buffer.from(b).toString('latin1')); for (const s of subs) if (s[0] === ws.url() && s[1] === topic) try { s[2].send(Buffer.from(packet(0x30, [...b]))); } catch { /* kapalı */ } }
      }
    });
  };
  const browser = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] }), errs = [];
  // rtc: doğrudan bağlantı açık mı (kapalıysa yalnızca aktarma sunucusu)
  const phone = async (rtc, q = '') => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce', serviceWorkers: 'block' });
    if (!process.env.GERCEK) await ctx.routeWebSocket(/^wss:/, broker);
    if (!rtc) await ctx.addInitScript(() => { delete window.RTCPeerConnection; });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept()); await p.goto(url + q); return p;
  };
  const until = (p, f, m, arg, t = 15000) => p.waitForFunction(f, arg, { timeout: t }).then(() => ok(true, m), () => ok(false, m));

  const host = await phone(true); await host.tap('[data-tab="look"]'); await host.tap('[data-look="biyik"][data-i="3"]'); await host.tap('[data-tab="net"]'); await host.fill('#net-name', 'Ali'); await host.tap('#net-host');
  await host.waitForSelector('#net-room:not([hidden])'); const code = (await host.textContent('#net-code-big')).trim();
  ok(/^[A-Z2-9]{6}$/.test(code), `oda kuruldu, kod: ${code}`);
  if (process.env.GERCEK) { await host.waitForTimeout(6000); console.log('  · açık gerçek sunucular (0 emqx, 1 hivemq, 2 eclipse):', await host.evaluate(() => window.__game().online.room.relays())); }
  const q = '?oda=' + code, guests = [await phone(true, q), await phone(true, q), await phone(false, q)], names = ['Ayşe', 'Can', 'Ece'];
  for (const [i, g] of guests.entries()) { ok(await g.isVisible('#tab-net') && (await g.inputValue('#net-code')) === code, `${names[i]}: davet linki kodu doldurup sekmeyi açıyor`); await g.tap('[data-tab="look"]'); await g.tap(`[data-look="biyik"][data-i="${i}"]`); await g.tap('[data-tab="net"]'); await g.fill('#net-name', names[i]); await g.tap('#net-go'); await g.waitForSelector('#net-room:not([hidden])', { timeout: 15000 }); }
  for (const p of [host, ...guests]) await until(p, () => document.querySelectorAll('#net-players li:not(.bos)').length === 4, 'odada 4 oyuncu görünüyor');
  const arm = await host.evaluate(() => [...document.querySelectorAll('#net-players small')].map(e => e.textContent.split(' ')[0])); ok(new Set(arm).size === 4, 'herkes ayrı orduda: ' + arm.join(', '));
  await until(host, () => { const r = window.__game().online.room; return [...document.querySelectorAll('#net-players li')].length === 4 && r; }, 'oda hazır');
  await until(guests[0], () => window.__game().online.room.direct('kurucu'), 'Ayşe doğrudan bağlandı (WebRTC)');
  ok(await guests[2].evaluate(() => !window.__game().online.room.direct('kurucu')), 'Ece yalnızca aktarma sunucusuyla bağlı');
  if (process.env.SS) { await host.screenshot({ path: process.env.SS + '/oda.png' }); }
  const late = await phone(false, q); await late.fill('#net-name', 'Geç'); await late.tap('#net-go'); await until(late, () => /dolu/.test(document.getElementById('net-note').textContent), '5. kişi odaya giremiyor');

  const all = [host, ...guests];
  if (parca !== 'takim') {
  await host.tap('#net-start');
  for (const [i, p] of all.entries()) await until(p, () => window.__game().online.playing && document.getElementById('menu').hidden && window.__game().game.units.some(u => u.team === 0), `${['Ali', ...names][i]} oyunda ve kendi askerini görüyor`);
  await host.waitForTimeout(800);
  const maps = await Promise.all(all.map(p => p.evaluate(() => { const { game: g, online } = window.__game(); return { seed: g.seed, base: g.points.find(q => q.base && q.team === 0).id, own: g.units.filter(u => u.team === 0).length, foes: g.units.filter(u => u.team !== 0).length, army: g.teams[0].army, name: online.names[0] }; })));
  ok(new Set(maps.map(m => m.seed)).size === 1 && new Set(maps.map(m => m.base)).size === 4, 'aynı harita, dört ayrı köşe');
  { const land = await Promise.all(all.map(p => p.evaluate(() => window.__game().game.points.filter(q => q.base).map(q => q.id).sort().join()))); ok(new Set(land).size === 1, 'karışık köşelerde herkes aynı haritayı görüyor'); }
  ok(maps.slice(1).every(m => m.own === 2 && m.foes === 0), 'misafire sisteki düşmanlar gönderilmiyor');
  { const look = await Promise.all(all.map(p => p.evaluate(async () => { const { lookOf } = await import('./src/iso.js'), { online } = window.__game(); return Object.fromEntries([0, 1, 2, 3].map(t => [online.names[t], lookOf(t).biyik])); }))); ok(look.every(l => l.Ali === 3 && l['Ayşe'] === 0 && l.Can === 1 && l.Ece === 2), 'herkes ötekilerin seçtiği bıyığı görüyor'); }
  ok(maps.map(m => m.name).join() === ['Ali', ...names].join(), 'herkes kendi adıyla');

  // dokunarak emir: hem doğrudan hem aktarmalı misafirde kurucuya ulaşır
  for (const i of [0, 2]) {
    const g = guests[i], at = await g.evaluate(() => { const { game, ui, cam } = window.__game(), u = game.units.find(v => v.team === 0), b = game.points.find(q => q.base && q.team === 0), t = game.points.filter(q => !q.base).sort((m, n) => Math.hypot(m.x - b.x, m.y - b.y) - Math.hypot(n.x - b.x, n.y - b.y))[0]; cam.x = (u.x + t.x - u.y - t.y) * 16; cam.y = (u.x + t.x + u.y + t.y) * 8; /* ikisinin ortasına bak: hedef, seçince beliren yuvarlağın altında kalmasın */ const s = ui.project(u.x, u.y), e = ui.project(t.x, t.y); return { u: { x: s.x, y: s.y - 18 * cam.zoom }, t: { x: e.x, y: e.y }, id: u.id, pid: t.id }; });
    await g.touchscreen.tap(at.u.x, at.u.y); await g.waitForTimeout(80); await g.touchscreen.tap(at.t.x, at.t.y);
    await until(host, id => { const u = window.__game().game.units.find(v => v.id === id); return u && u.tx !== null; }, `${names[i]}: dokunarak verilen emir kurucuya ulaştı`, at.id, 4000);
    await until(g, pid => window.__game().game.points[pid].owner === 0, `${names[i]}: noktayı ele geçirdi ve kendi ekranında gördü`, at.pid, 20000);
  }
  await guests[1].tap('[data-prod="zirh"]'); await until(host, () => window.__game().game.teams.filter(t => t.prod === 'zirh').length === 1, 'üretim seçimi kurucuya ulaştı');
  const gap = async p => p.evaluate(() => new Promise(r => { const g = window.__game().game, seen = []; let last = g.t; const t0 = performance.now(); const f = () => { if (g.t !== last) { seen.push(performance.now()); last = g.t; } if (performance.now() - t0 < 3000) requestAnimationFrame(f); else r(seen.length / 3); }; f(); }));
  const hz = await Promise.all([gap(guests[0]), gap(guests[2])]); console.log(`  · güncelleme: doğrudan ${hz[0].toFixed(1)}/sn, aktarma ${hz[1].toFixed(1)}/sn`); ok(hz.every(h => h > 2.5), 'durum düzenli geliyor');
  if (process.env.SS) await guests[0].screenshot({ path: process.env.SS + '/misafir.png' });

  // asker modu: misafirin seçimi kurucuya ulaşır, misafirin ekranında da kalır
  const mid = await guests[2].evaluate(() => { const { game, ui } = window.__game(), u = game.units.find(v => v.team === 0); ui.selected.clear(); ui.selected.add(u.id); return u.id; }); await guests[2].waitForTimeout(150);
  await guests[2].tap('[data-stance="sav"]'); await until(host, id => window.__game().game.units.find(u => u.id === id)?.stance === 'sav', 'savunma modu kurucuya ulaştı', mid, 4000);
  await guests[2].waitForTimeout(700); ok(await guests[2].evaluate(id => { const { game, ui } = window.__game(); ui.selected.clear(); return game.units.find(u => u.id === id)?.stance === 'sav'; }, mid), 'savunma modu misafirin ekranında kalıyor');

  // geçersiz/hileli emir: başkasının askerine komut verilemez
  const foe = await host.evaluate(() => window.__game().game.units.find(u => u.team === 0).id);
  await guests[0].evaluate(id => window.__game().online.order(['git', [id], 20, 20, 'attack']), foe); await host.waitForTimeout(500);
  ok(await host.evaluate(id => window.__game().game.units.find(u => u.id === id).tx === null, foe), 'misafir başkasının askerine emir veremiyor');

  // kopma: yapay zeka devralır; sayfa yenilenip dönülünce oyuncu geri alır
  await guests[1].goto('about:blank');
  await until(host, () => /koptu/.test(document.getElementById('toast').textContent), 'kopan oyuncunun yerine yapay zeka geçiyor', null, 15000);
  await guests[1].goto(url + q); await guests[1].fill('#net-name', 'Can'); await guests[1].tap('#net-go');
  await until(guests[1], () => window.__game().online && window.__game().online.playing && window.__game().game.units.some(u => u.team === 0), 'geri dönen oyuncu aynı köşeden sürdürüyor');

  // eleme ve bitiş
  await host.evaluate(() => { const g = window.__game().game; window.__kill = s => { const b = g.points.find(p => p.base && p.team === s); g.units = g.units.filter(u => u.team !== s && Math.hypot(u.x - b.x, u.y - b.y) > 3); g.teams[s].spawnT = -1e9; g.points.forEach(p => { p.cd = 1e9; }); const u = g.units.find(v => v.team !== s && v.team !== 0) || g.units[0]; u.x = b.x; u.y = b.y; u.hp = 1e6; u.tx = u.ty = null; u.hold = true; b.capTeam = u.team; b.prog = 0.95; }; window.__kill(0); });
  await until(host, () => !window.__game().game.teams[0].alive && window.__game().game.winner === -1 && document.getElementById('msg').hidden, 'kurucu elenince oyun ötekiler için sürüyor');
  // kalan iki rakibi sırayla düşür: kazananın tek askeri rakip üsse konur
  for (let k = 0; k < 2; k++) {
    await host.evaluate(() => { const g = window.__game().game, live = g.teams.filter(t => t.alive).map(t => t.id), w = live[0], b = g.points.find(p => p.base && p.team === live[1]), u = g.units.find(v => v.team === w); g.units = [u]; g.points.forEach(p => { p.cd = 1e9; }); g.teams.forEach(t => { t.spawnT = -1e9; }); /* kalede yeni asker doğup ele geçirmeyi durdurmasın */ u.hp = 1e6; u.x = b.x; u.y = b.y; u.tx = u.ty = null; u.hold = true; b.owner = live[1]; b.capTeam = w; b.prog = 0.99; });
    await host.waitForTimeout(500);
  }
  for (const [i, p] of all.entries()) await until(p, () => !document.getElementById('msg').hidden && /[Kk]azand/.test(document.querySelector('#msg span').textContent), `${['Ali', ...names][i]}: bitiş ekranı geldi`);
  ok((await Promise.all(all.map(p => p.textContent('#msg span')))).filter(t => t === 'Kazandın!').length === 1, 'yalnızca bir kişi "Kazandın!" görüyor');
  await host.tap('#retry'); for (const g of guests) await until(g, () => !document.getElementById('menu').hidden && !document.getElementById('net-room').hidden, 'rövanş için odaya dönüldü');
  }
  if (parca !== 'tek') {
  // 2'ye 2: kurucu takım oyununa çevirir, ortağını dokunarak seçer
  const ekip = p => p.evaluate(() => { const o = []; let k = -1; for (const li of document.querySelectorAll('#net-players li')) { if (li.classList.contains('baslik')) { o[++k] = []; continue; } const b = li.querySelector('b'); o[k].push(b ? b.textContent.replace(/ \(sen\)$/, '') : li.textContent); } return o.map(t => t.sort().join()).join(' | '); });
  await host.tap('[data-takim="1"]'); await until(guests[2], () => document.querySelectorAll('#net-players .baslik').length === 2, 'takım listesi misafirde de görünüyor'); console.log('  · ilk takımlar:', await ekip(host));
  await host.locator('#net-players li', { hasText: 'Ece' }).tap(); await until(guests[2], () => { const l = [...document.querySelectorAll('#net-players li')], i = l.findIndex(e => e.classList.contains('rakip')); return l.slice(0, i).some(e => /Ali/.test(e.textContent)) && l.slice(0, i).some(e => /Ece/.test(e.textContent)); }, 'kurucu ortağını seçti: Ali ve Ece');
  if (process.env.SS) { await host.screenshot({ path: process.env.SS + '/takim.png' }); await guests[0].screenshot({ path: process.env.SS + '/takim2.png' }); }
  await guests[0].evaluate(() => window.scrollTo(0, 0)); await guests[0].tap('#m-menu'); await guests[0].tap('#am-kredi'); await until(guests[0], () => window.__game().kredi.acik(), 'Ayşe beklerken credits izliyor');
  await host.tap('#net-start'); for (const [i, p] of all.entries()) await until(p, () => window.__game().online.playing && window.__game().game.t < 20 && window.__game().game.winner === -1, `${['Ali', ...names][i]}: takım oyunu başladı`);
  ok(await guests[0].evaluate(() => !window.__game().kredi.acik() && document.getElementById('kredi').hidden && document.getElementById('anamenu').hidden && window.__game().music.want !== 'menu'), 'oyun başlayınca credits kapanıyor');
  await host.waitForTimeout(700);
  { const e = await Promise.all(all.map(p => p.evaluate(async () => { const { mateOf } = await import('./src/sim.js'), { game: g, online: o, ui } = window.__game(), { isVisible } = await import('./src/vision.js'), m = mateOf(g, 0), us = t => g.points.find(q => q.base && q.team === t), d = t => Math.hypot(us(0).x - us(t).x, us(0).y - us(t).y); return { ad: o.names[m.id], gorur: isVisible(ui.vision, us(m.id).x, us(m.id).y), askeri: g.units.some(u => u.team === m.id), yakin: g.teams.filter(t => t.id && t !== m).some(t => d(t.id) > d(m.id) + 1), dusman: g.units.some(u => u.team && u.team !== m.id) }; })));
    ok(e.map(x => x.ad).join() === 'Ece,Can,Ayşe,Ali', 'ortaklar her telefonda doğru: ' + e.map(x => x.ad).join()); ok(e.every((x, i) => x.gorur && x.askeri && x.yakin && (!i || !x.dusman)), 'ortağın kalesi yanda, askeri ve gördükleri görünüyor, misafire sisteki düşman gönderilmiyor ' + JSON.stringify(e.map(x => [x.gorur, x.askeri, x.yakin, x.dusman].map(Number).join('')))); }
  // sataşma: herkese giden laf, yalnızca ortağa giden laf, art arda basma sınırı, geçersiz laf
  const laf = p => p.evaluate(() => [...document.querySelectorAll('#sozler>div')].map(d => d.querySelector('small').textContent + ': ' + d.querySelector('b').textContent));
  await guests[0].tap('#lafbtn'); if (process.env.SS) await guests[0].screenshot({ path: process.env.SS + '/laf.png' }); await guests[0].tap('#laflar button >> nth=0');
  for (const i of [0, 2, 3]) await until(all[i], () => /Ayşe.*Bıyıklarını uçurtmaya geliyorum!/.test(document.getElementById('sozler').textContent), `${['Ali', ...names][i]}: Ayşe'nin lafını gördü`, null, 4000);
  ok((await laf(guests[0])).join() === 'Sen: Bıyıklarını uçurtmaya geliyorum!', 'söyleyen kendi lafını bir kez görüyor'); ok(await host.evaluate(() => { const e = document.querySelector('#sozler>div'); return +getComputedStyle(e).opacity === 1 && e.getBoundingClientRect().width > 120; }), 'balon gerçekten görünüyor');
  if (process.env.SS) await host.screenshot({ path: process.env.SS + '/balon.png' });
  await host.waitForTimeout(3700); await guests[2].tap('#lafbtn'); await guests[2].tap('#laflar .ortak'); await until(host, () => /Ece.*Kanki, koş!/.test(document.getElementById('sozler').textContent), 'yardım çağrısı ortağa ulaştı', null, 4000); await host.waitForTimeout(500);
  ok((await laf(guests[0])).length === 0 && (await laf(guests[1])).length === 0, 'yardım çağrısını rakipler görmüyor');
  await host.waitForTimeout(3700); await guests[1].evaluate(() => { const o = window.__game().online; for (const i of [0, 1, 99, -1, 'x', 2]) o.laf(i); }); await host.waitForTimeout(900); ok((await laf(host)).join() === 'Can: Bıyıklarını uçurtmaya geliyorum!', 'art arda ve geçersiz laflar kurucuda eleniyor');
  // ortağı düşen taraf sürer; rakiplerin ikisi de düşünce iki ortak birden kazanır
  const dusur = (t, kim) => host.evaluate(([t, kim]) => { const g = window.__game().game, b = g.points.find(p => p.base && p.team === t); let u = g.units.find(v => v.team === kim); g.units = [u]; g.points.forEach(p => { p.cd = 1e9; }); g.teams.forEach(x => { x.spawnT = -1e9; }); u.x = b.x; u.y = b.y; u.tx = u.ty = null; u.hold = true; b.capTeam = kim; b.prog = 0.99; }, [t, kim]);
  await dusur(1, 2); await until(guests[2], () => !window.__game().game.teams[0].alive && document.getElementById('msg').hidden && !document.getElementById('toast').hidden && window.__game().ui.vision.vis.some(v => !v), 'elenen ortak oyunu ortağının gözünden izliyor');
  await host.evaluate(async () => { const { spawnUnit } = await import('./src/sim.js'), g = window.__game().game; spawnUnit(g, 0, 'piyon', 12, 12); }); await dusur(2, 0); await host.waitForTimeout(400); await dusur(3, 0);
  for (const [i, k] of [[0, 1], [3, 1], [1, 0], [2, 0]]) await until(all[i], k => !document.getElementById('msg').hidden && document.querySelector('#msg span').textContent === (k ? 'Kazandın!' : 'Kaybettiniz'), `${['Ali', ...names][i]}: ${k ? 'takımca kazandı' : 'takımca kaybetti'}`, k);
  await host.tap('#retry'); for (const g of guests) await until(g, () => !document.getElementById('net-room').hidden && !document.getElementById('menu').hidden, 'takım oyunundan sonra odaya dönüldü');
  }
  await host.tap('#net-start'); await until(guests[2], () => window.__game().online.playing && window.__game().game.t < 20 && window.__game().game.winner === -1, 'yeni oyun başladı');
  await host.tap('#menubtn'); await host.tap('#p-menu'); for (const g of guests) await until(g, () => /odadan çıktı/.test(document.getElementById('net-note').textContent), 'kurucu çıkınca misafire haber veriliyor');
  if (!process.env.GERCEK) ok(!traffic.texts.some(t => /Ali|kurucu.*oda|candidate|"k":/.test(t)) && !traffic.texts.some(t => t.includes(code)), `sunucudan geçen her şey şifreli (${traffic.n} mesaj, ${(traffic.bytes / 1024).toFixed(0)} KB)`);
  ok(errs.length === 0, 'sayfa hatası yok' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await browser.close(); server.close(); console.log('çevrimiçi testi tamam');
})().catch(e => { console.error(e.message); process.exit(1); });
