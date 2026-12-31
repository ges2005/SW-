import { ownedCount, spawnUnit } from './sim.js';
import { CFG } from './config.js';
import { drawIcon } from './icons.js';
import { drawSoldier } from './soldiers.js';

// Yaparak öğreten rehber: komutan kısa bir cümle söyler, hedef aydınlanır, el işareti hareketi gösterir; yapınca aferin deyip geçer.
// Her adım: ad, text, spot() -> aydınlanan yer, el() -> gösterilecek parmak hareketi, done() -> yapıldı mı, enter() -> hazırlık.
const AFERIN = ['Aferin!', 'Helal olsun!', 'İşte bu!', 'Bıyığına sağlık!', 'Maşallah!'];
export function createTutorial(game, cam, ui, $) {
  const mine = () => game.units.filter(u => u.team === 0), base = game.points.find(p => p.base && p.team === 0), orta = game.field.c, uzak = Math.hypot(orta.x - base.x, orta.y - base.y), en = { x: (orta.x - base.x) / uzak, y: (orta.y - base.y) / uzak }; // en: kaleden haritanın ortasına doğru
  const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), near = (list, o) => [...list].sort((a, b) => d(a, o) - d(b, o))[0];
  const goal = near(game.points.filter(p => !p.base && p.owner === -1), base); // ilk alınacak nokta
  const at = (o, r = 30, up = 18) => { const s = ui.project(o.x, o.y); return { x: s.x, y: s.y - up * cam.zoom, r: r * Math.max(0.8, cam.zoom), w: o }; };
  const el = (id, pad = 6) => { const b = $(id).getBoundingClientRect(), c = document.getElementById('c').getBoundingClientRect(); return { x: b.left - c.left + b.width / 2, y: b.top - c.top + b.height / 2, bw: b.width / 2 + pad, bh: b.height / 2 + pad }; };
  const btn = sel => { const e = document.querySelector(sel); e.id = e.id || 'x' + sel.replace(/\W/g, ''); return e.id; };
  const tap = s => ({ k: 'tap', a: s }), picked = () => ui.selected.size > 0;
  const pick = o => { const u = near(mine(), o || base); return u ? at(u) : at(base); }; // seçim yoksa önce askeri göster
  let foe = null; const ad = CFG.armies[game.teams[0].army].adlar;
  const steps = [
    { ad: 'Selam reis!', text: 'Ben komutanın. Hadi, bir askerine dokun.', spot: () => pick(), el: tap, done: picked },
    { ad: 'Yürüt onu', text: 'Şimdi şu boş noktaya dokun, asker oraya gitsin.', spot: () => (picked() ? at(goal, 44, 0) : pick(goal)), el: tap, done: () => mine().some(u => u.tx !== null && d({ x: u.tx, y: u.ty }, goal) < 2.2) },
    { ad: 'Sancağı dik', text: 'Halka dolunca nokta senin olur. Çok nokta, çok asker demek!', spot: () => at(goal, 62, 4), done: () => ownedCount(game, 0) >= 2 },
    { ad: 'Bu ne işe yarar?', text: 'Merak ettiğin binaya dokun, sana ne kattığını anlatır.', enter() { ui.selected.clear(); ui.info = null; this.b = near(game.points.filter(p => p !== goal && !p.base && !game.units.some(u => d(u, p) < 2)), base) || goal; }, spot() { return at(this.b || goal, 46, 44); }, el: tap, done: () => !!ui.info },
    { ad: 'Topluca seç', text: 'Boş yerden parmağını sürükle, çerçeveye giren herkes seçilir.', enter() { ui.info = null; ui.selected.clear(); ui.usedBox = 0; }, spot() { const b = box(); return { x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2, bw: (b.x1 - b.x0) / 2, bh: (b.y1 - b.y0) / 2, w: near(mine(), base) || base }; }, el() { const b = box(); return { k: 'drag', a: { x: b.x0, y: b.y0 }, b: { x: b.x1, y: b.y1 }, box: true }; }, done: () => ui.usedBox > 0 },
    { ad: 'Etrafına bak', text: 'İki parmağınla kaydır; parmaklarını açıp kapatarak yakınlaştır.', enter() { ui.camMoved = false; ui.selected.clear(); }, spot: () => null, el: () => ({ k: 'pinch', a: { x: cam.w / 2, y: cam.h * 0.52 } }), done: () => ui.camMoved },
    { ad: 'Sırada kim var?', text: `Sıradaki askeri buradan seç. Kim kimi yener: ${ad.piyon} › ${ad.okcu} › ${ad.zirh} › ${ad.piyon}`, enter() { this.was = game.teams[0].prod; }, spot: () => el('prod'), el: () => tap(el(btn('[data-prod="okcu"]'))), done() { return game.teams[0].prod !== this.was; } },
    { ad: 'Düşman geldi!', text: 'Askerini seç, sonra düşmana dokun. Hepsi ona saldırır.', enter() { ui.selected.clear(); foe = spawnUnit(game, 2, 'piyon', base.x + en.x * 6.2 + en.y * 1.6, base.y + en.y * 6.2 - en.x * 1.6); foe.hp = 70; foe.hold = true; ui.rig.toTile(base.x + en.x * 3.7, base.y + en.y * 3.7, cam.zoom, 0.8); }, spot: () => (picked() ? at(foe) : pick(foe)), el: tap, done: () => !game.units.includes(foe) },
    { ad: 'Dümdüz koş', text: 'Askeri seç, gideceği yere çift dokun. Kimseye takılmadan koşar!', enter() { ui.usedRun = false; ui.selected.clear(); this.y = { x: base.x + en.x * 3 + en.y * 1.4, y: base.y + en.y * 3 - en.x * 1.4 }; }, spot() { return picked() ? at(this.y || base, 40, 0) : pick(this.y); }, el: q => (picked() ? { k: 'cift', a: q } : tap(q)), done: () => ui.usedRun },
    { ad: 'Yaraları sar', text: 'Kalbi basılı tut, askerlerinin üstüne sürükle ve bırak.', enter() { ui.usedSkill = false; ui.selected.clear(); game.teams[0].skills.sifa = 0; for (const u of mine()) u.hp = Math.min(u.hp, u.maxHp * 0.5); }, spot: () => { const e = el(btn('[data-skill="sifa"]')); return { x: e.x, y: e.y, r: e.bw + 4, w: near(mine(), base) }; }, el: () => ({ k: 'drag', a: el(btn('[data-skill="sifa"]')), b: pick() }), done: () => ui.usedSkill },
    { ad: 'Nöbet tut', text: 'Bir asker seç, Savun\'a bas. Yerini bekler, uzaklara koşmaz.', enter() { ui.usedStance = false; ui.selected.clear(); }, spot: () => (picked() ? el(btn('[data-stance="sav"]')) : pick()), el: tap, done: () => ui.usedStance },
    { ad: 'Kaçmak da yiğitlik', text: 'Sıkışınca askeri seç, Çekil\'e bas. Savaşmadan eve koşar.', enter() { ui.usedRetreat = ui.usedRun = false; }, spot: () => (picked() ? el('retreat') : pick()), el: tap, done: () => ui.usedRetreat || ui.usedRun },
    { ad: 'Hazırsın reis!', text: 'Ortadaki kışlaları ve sarayı kap, ordun büyüsün. Sonra düşman kalesini al!', spot: () => null, done: null },
  ];
  function box() { const l = mine().map(u => ui.project(u.x, u.y)).filter(s => s.x > 20 && s.x < cam.w - 20 && s.y > 150 && s.y < cam.h - 120), m = l.length ? l : [ui.project(base.x, base.y)], k = 40; return { x0: Math.max(10, Math.min(...m.map(s => s.x)) - k), y0: Math.min(...m.map(s => s.y)) - 85 * cam.zoom, x1: Math.min(cam.w - 10, Math.max(...m.map(s => s.x)) + k), y1: Math.max(...m.map(s => s.y)) + 24 }; }

  let i = 0, doneAt = 0, inAt = performance.now(), shown = -1; const praise = () => AFERIN[i % AFERIN.length];
  const T = {
    get index() { return i; }, get total() { return steps.length; }, get step() { return steps[i]; }, get praised() { return doneAt > 0; },
    get ad() { return doneAt ? praise() : steps[i].ad; },
    finished() { return i >= steps.length; }, skip() { i = steps.length; },
    update(now) {
      const s = steps[i]; if (!s) return null;
      if (shown !== i) { // adıma giriş: hazırlık yapılır, hedef ekranda değilse kamera ona süzülür
        shown = i; inAt = now; if (s.enter) s.enter(); const q = s.spot && s.spot(), w = q && q.w; if (w && !ui.rig.busy && (q.x < 50 || q.x > cam.w - 50 || q.y < 190 || q.y > cam.h - 150)) ui.rig.toTile(w.x, w.y, cam.zoom, 0.7);
      }
      if (!s.done) return null;
      if (doneAt) { if (now - doneAt > 950) { i++; doneAt = 0; } } else if (now - inAt > 150 && s.done()) { doneAt = now; return 'aferin'; }
      return null;
    },
    // karartma, aydınlık halka ve el işareti
    draw(c, now) {
      const x = c.getContext('2d'), k = Math.min(2, window.devicePixelRatio || 1), W = Math.round(cam.w * k), H = Math.round(cam.h * k); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, cam.w, cam.h);
      const s = steps[i]; if (!s || doneAt) return; const t = (now - inAt) / 1000, a = Math.min(1, t * 2.5), q = s.spot && s.spot();
      if (q) {
        x.fillStyle = `rgba(6,14,32,${0.42 * a})`; x.fillRect(0, 0, cam.w, cam.h); const p = 1 + 0.05 * Math.sin(now / 170), path = g => { x.beginPath(); if (q.r) x.arc(q.x, q.y, q.r * p + g, 0, 7); else x.roundRect(q.x - q.bw - g, q.y - q.bh - g, q.bw * 2 + g * 2, q.bh * 2 + g * 2, 20); };
        x.globalCompositeOperation = 'destination-out'; x.fillStyle = 'rgba(0,0,0,.5)'; path(9); x.fill(); x.fillStyle = '#000'; path(0); x.fill(); x.globalCompositeOperation = 'source-over';
        const r = (now / 900) % 1; x.globalAlpha = a; x.lineWidth = 3.5; x.strokeStyle = '#ffd24a'; path(0); x.stroke(); x.globalAlpha = a * (1 - r); x.lineWidth = 3; path(4 + r * 16); x.stroke(); x.globalAlpha = 1;
      }
      const h = s.el && s.el(q); if (!h || t < 0.5) return; const u = (t * 0.62) % 1, B = 58, ease = v => v * v * (3 - 2 * v);
      const hand = (px, py, down, al = 1) => { if (down) { x.globalAlpha = al * 0.75; x.fillStyle = '#fff'; x.beginPath(); x.arc(px, py, 13, 0, 7); x.fill(); } x.globalAlpha = al; const z = B * (down ? 0.94 : 1.05), dy = down ? 0 : -9; drawIcon(x, 'el', px + z * 0.047, py + dy + z * 0.36, z); x.globalAlpha = 1; };
      if (h.k === 'tap') { const v = (t * 1.1) % 1, dn = v > 0.45 && v < 0.75; if (v > 0.5) { x.globalAlpha = 1 - (v - 0.5) * 2; x.strokeStyle = '#fff'; x.lineWidth = 3; x.beginPath(); x.arc(h.a.x, h.a.y, 10 + (v - 0.5) * 60, 0, 7); x.stroke(); x.globalAlpha = 1; } hand(h.a.x, h.a.y, dn); }
      else if (h.k === 'cift') { const v = (t * 0.8) % 1, dn = (v > 0.3 && v < 0.42) || (v > 0.54 && v < 0.66); for (const o of [0.34, 0.58]) { const r = (v - o) / 0.32; if (r > 0 && r < 1) { x.globalAlpha = 1 - r; x.strokeStyle = '#fff'; x.lineWidth = 3; x.beginPath(); x.arc(h.a.x, h.a.y, 10 + r * 34, 0, 7); x.stroke(); x.globalAlpha = 1; } } hand(h.a.x, h.a.y, dn); }
      else if (h.k === 'drag') { const m = ease(Math.min(1, Math.max(0, (u - 0.2) / 0.55))), px = h.a.x + (h.b.x - h.a.x) * m, py = h.a.y + (h.b.y - h.a.y) * m, dn = u > 0.12 && u < 0.85, al = u > 0.9 ? (1 - u) * 10 : 1;
        if (dn && m > 0) { x.globalAlpha = al; x.strokeStyle = '#fff'; x.lineWidth = 3; x.setLineDash([9, 7]); x.beginPath(); if (h.box) x.rect(h.a.x, h.a.y, px - h.a.x, py - h.a.y); else { x.moveTo(h.a.x, h.a.y); x.lineTo(px, py); } x.stroke(); x.setLineDash([]); if (h.box) { x.fillStyle = 'rgba(255,255,255,.14)'; x.fill(); } x.globalAlpha = 1; } hand(px, py, dn, al); }
      else { const m = Math.sin(u * Math.PI * 2), o = 34 + 26 * (0.5 + 0.5 * Math.sin(t * 2.2)), cx = h.a.x + m * 34; for (const g of [-1, 1]) hand(cx + g * o, h.a.y - g * o * 0.5, true); }
    },
    // konuşan komutan
    face(c, now, army, look) {
      const x = c.getContext('2d'), t = now / 1000, talk = now - inAt < 2200 || doneAt; x.clearRect(0, 0, 168, 168); x.save(); x.beginPath(); x.arc(84, 84, 80, 0, 7); x.clip(); const g = x.createLinearGradient(0, 0, 0, 168); g.addColorStop(0, '#8fd0ff'); g.addColorStop(1, '#3a7fc4'); x.fillStyle = g; x.fillRect(0, 0, 168, 168);
      drawSoldier(x, { x: 72 + (talk ? Math.sin(t * 9) * 1.6 : 0), y: 236 + (talk ? Math.abs(Math.sin(t * 11)) * -5 : 0), z: 4.4, army, type: 'piyon', lvl: 1, id: 0, dir: 1, back: false, moving: false, cd: 0, t, look }); x.restore(); x.strokeStyle = '#1c1522'; x.lineWidth = 9; x.beginPath(); x.arc(84, 84, 78, 0, 7); x.stroke(); x.strokeStyle = '#ffd24a'; x.lineWidth = 5; x.stroke();
    },
  };
  return T;
}
