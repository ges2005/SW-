// Öğretici baştan sona gerçek dokunuşlarla oynanır: her adımda gösterilen hareket yapılınca ilerlemeli. Kullanım: node test/ogretici.cjs [ekran görüntüsü klasörü]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' };
const server = http.createServer((q, r) => { const f = path.join(root, q.url === '/' ? 'index.html' : q.url.split('?')[0]); if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'text/plain' }); fs.createReadStream(f).pipe(r); });
const ok = (c, m) => { if (!c) throw new Error('BAŞARISIZ: ' + m); console.log('  ✓', m); }, dir = process.argv[2];
(async () => {
  await new Promise(r => server.listen(0, r)); const browser = await chromium.launch(), errs = [];
  const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, serviceWorkers: 'block', reducedMotion: 'reduce' }), p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  const cdp = await ctx.newCDPSession(p), T = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map((t, id) => ({ ...t, id })) }), wait = ms => p.waitForTimeout(ms);
  const drag = async (a, b) => { await T('touchStart', [a]); for (let k = 1; k <= 6; k++) await T('touchMove', [{ x: a.x + (b.x - a.x) * k / 6, y: a.y + (b.y - a.y) * k / 6 }]); await T('touchEnd', []); };
  await p.goto(`http://localhost:${server.address().port}/`); await p.waitForSelector('.level'); await p.tap('.level:nth-child(1)'); await wait(500);
  const hint = () => p.evaluate(() => { const t = window.__game().tut; if (!t || t.finished()) return null; const s = t.step, h = s.el && s.el(s.spot && s.spot()); return { i: t.index, n: t.total, ad: s.ad, praised: t.praised, last: !s.done, h: h && { k: h.k, a: { x: h.a.x, y: h.a.y }, b: h.b && { x: h.b.x, y: h.b.y } }, bubble: (r => ({ y: r.bottom }))(document.querySelector('#tut .balon').getBoundingClientRect()) }; });
  const seen = new Set(), t0 = Date.now(); let s;
  while ((s = await hint()) && Date.now() - t0 < 75000) {
    if (!seen.has(s.i)) { seen.add(s.i); if (dir) { await wait(1100); await p.screenshot({ path: path.join(dir, `o-${s.i}.png`) }); } if (s.h) ok(s.h.a.y > s.bubble.y - 4 && s.h.a.x > 0 && s.h.a.x < 393 && s.h.a.y < 852, `${s.i + 1}/${s.n} "${s.ad}": gösterilen yer ekranda ve balonun altında`); }
    if (s.last) { await p.tap('#tut-skip'); await wait(300); break; }
    if (!s.praised && s.h) { if (s.h.k === 'tap') await p.touchscreen.tap(s.h.a.x, s.h.a.y); else if (s.h.k === 'cift') { await p.touchscreen.tap(s.h.a.x, s.h.a.y); await p.touchscreen.tap(s.h.a.x, s.h.a.y); } else if (s.h.k === 'drag') await drag(s.h.a, s.h.b); else { await T('touchStart', [{ x: 130, y: 500 }, { x: 250, y: 500 }]); for (let k = 1; k < 6; k++) await T('touchMove', [{ x: 130 + k * 9, y: 500 }, { x: 250 + k * 9, y: 500 }]); await T('touchEnd', []); } }
    await wait(450);
  }
  ok(seen.size === (s ? s.n : 0) && !(await p.isVisible('#tut')), `öğretici gösterilen hareketlerle baştan sona bitti (${((Date.now() - t0) / 1000).toFixed(0)} sn)`);
  ok(await p.evaluate(() => { const g = window.__game().game; return g.winner === -1 && g.units.some(u => u.team === 0); }), 'ardından savaş sürüyor'); ok(errs.length === 0, 'konsol hatası yok ' + errs.join(' | '));
  await browser.close(); server.close(); console.log('öğretici testi tamam');
})().catch(e => { console.error(e.message); process.exit(1); });
