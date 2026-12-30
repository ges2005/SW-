import { toScreen, teamColor, armyOf, lookOf, star, ringRx, ringRy } from './iso.js';
import { CFG } from './config.js';
import { drawSoldier, drawMissile } from './soldiers.js';

// Görsel efektler: sim olaylarından üretilir, mantığa geri etki etmez.
// 'alt' katman yerdedir (ölenler, izler, alanlar), birimlerin altında çizilir; 'ust' katman havadadır.
export const FONT = "'Baloo 2', system-ui, sans-serif";
// Telefonda "hareketi azalt" açıksa ekran titremesi, kamera turu ve süslü geçişler kapanır
export const calm = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const R = (a = 1, b = 0) => b + Math.random() * (a - b), TAU = Math.PI * 2, LOW = new Set(['ghost', 'ring', 'puff', 'ping', 'stuck', 'skill', 'dust', 'crack']);
const ease = v => 1 - (1 - v) ** 3;
const MAX = 420;

export function createFx() {
  const list = [], hits = new Map(), sums = new Map(); let shake = 0, st = 0;
  const add = (k, x, y, life, o) => { if (list.length < MAX) list.push({ k, x, y, t: 0, life, ...o }); };
  const dust = (x, y, n = 3, v = 0.5, c = '#d9c9a4') => { for (let i = 0; i < n; i++) add('dust', x + R(0.25, -0.25), y + R(0.25, -0.25), R(0.6, 0.35), { a: R(TAU), v: R(v, v * 0.3), c, s: R(7, 4) }); };
  const fx = {
    list,
    add(e) {
      if (e.type === 'hit') {
        const big = e.unit === 'dev', from = e.from;
        if (from) add('shot', e.x, e.y, 0.24, { fx: from.x, fy: from.y, axe: armyOf(e.team) === 3 && from.unit, high: !from.unit });
        const wait = from ? 0.2 : 0.02; // ok varınca tepki verir
        for (let i = 0; i < (big ? 9 : 4); i++) add('spark', e.x, e.y, R(0.38, 0.2), { wait, a: R(TAU), v: R(big ? 34 : 24, 10), c: i % 2 ? '#fff' : '#ffd76a' });
        if (e.k || big) add('pow', e.x, e.y, 0.26, { wait, s: big ? 1.7 : 1, r: R(TAU) });
        if (big) { dust(e.x, e.y, 7, 1.1); add('crack', e.x, e.y, 1.6, { r: R(TAU) }); fx.quake(5); }
        if (e.id) hits.set(e.id, { t: -wait, big });
        const mine = e.ft === 0;
        if (e.id && e.d && (e.team === 0 || mine)) { // hasar sayısı: aynı askere art arda gelenler birleşir
          const s = sums.get(e.id); if (s && s.t < 0.3 && s.mine === mine) { s.n += e.d; s.t = Math.min(s.t, 0.05); s.big = s.big || !!e.k || big; }
          else { const n = { k: 'num', x: e.x, y: e.y, t: -wait, life: 0.85, n: e.d, mine, big: !!e.k || big, j: R(9, -9) }; if (list.length < MAX) list.push(n); sums.set(e.id, n); }
        }
      }
      if (e.type === 'death') { add('ghost', e.x, e.y, 2.1, { army: armyOf(e.team), unit: e.unit, lvl: e.lvl, dir: e.dir, look: lookOf(e.team) }); add('soul', e.x, e.y, 1.5, { wait: 0.35, army: armyOf(e.team), s: e.unit === 'dev' ? 1.7 : 1 }); dust(e.x, e.y, e.unit === 'dev' ? 12 : 4, e.unit === 'dev' ? 1.3 : 0.6); if (e.unit === 'dev') fx.quake(7); }
      if (e.type === 'capture') {
        const c = teamColor(e.team), B = CFG.buildings[e.kind]; if (e.team === 0 && B) add('yazi', e.x, e.y, 2, { text: `+${B.yer} asker`, h: e.big ? 118 : 84 }); // ne kazandığı binanın üstünde yükselir
        add('ring', e.x, e.y, 0.9, { c }); dust(e.x, e.y, 10, 1.5); if (e.big) { fx.quake(10); add('ring', e.x, e.y, 1.3, { c: '#fff', wait: 0.15 }); }
        for (let i = 0; i < (e.big ? 44 : e.team === 0 ? 22 : 10); i++) add('conf', e.x - 0.3, e.y - 0.3, R(1.7, 0.9), { a: R(TAU), v: R(52, 14), up: R(150, 80), c: [c, '#fff', '#ffd24a'][i % 3], r: R(TAU), w: R(12, -12) });
      }
      if (e.type === 'skill') { add('skill', e.x, e.y, { mehter: 3.6, kum: 2.8, kalkan: 1.9, ofke: 1.9 }[e.skill] || e.over || 1.1, { id: e.skill, r: e.r, over: !!e.over, c: CFG.skills[e.skill].renk, em: 0, army: armyOf(e.team) }); if (e.skill === 'yagmur') { for (let i = 0; i < 24; i++) this.arrow(e, R(0.35)); fx.quake(2); } if (e.skill === 'ofke') fx.quake(4); }
      if (e.type === 'level') { add('level', e.x, e.y, 1.5, { n: e.lvl }); for (let i = 0; i < 14; i++) add('conf', e.x, e.y, R(1, 0.6), { a: R(TAU), v: R(34, 12), up: R(110, 60), c: i % 2 ? '#ffd24a' : '#fff6c8', r: R(TAU), w: R(10, -10) }); }
      if (e.type === 'ping') add('ping', e.x, e.y, 0.6, { c: e.mode === 'move' ? '#6cf' : '#fd5' });
      if (e.type === 'spawn') { add('puff', e.x, e.y, 0.4, { c: teamColor(e.team) }); dust(e.x, e.y, 5, 0.7); }
      if (e.type === 'zafer') for (let i = 0; i < 130; i++) { const a = R(TAU), d = R(6); add('conf', e.x + Math.cos(a) * d, e.y + Math.sin(a) * d, R(2, 1.2), { wait: R(3), a: R(TAU), v: R(46, 10), up: R(190, 120), c: ['#ffd24a', '#fff', teamColor(0), '#7fd6ff', '#8df04a'][i % 5], r: R(TAU), w: R(12, -12) }); }
      if (e.type === 'dust') dust(e.x, e.y, 1, 0.25);
    },
    arrow(f, wait = 0) { const a = R(TAU), d = Math.sqrt(R(1)) * f.r; add('rain', f.x + Math.cos(a) * d, f.y + Math.sin(a) * d, 0.34, { wait }); },
    quake(px) { if (!calm()) shake = Math.max(shake, px); },
    clear() { list.length = 0; hits.clear(); sums.clear(); shake = 0; },
    // birimin o anki darbe tepkisi: flash (beyaz parlama), hurt 0..1 (geri yaylanma)
    react(id) { const h = hits.get(id); if (!h || h.t < 0) return null; return { flash: h.t < 0.075, hurt: Math.max(0, 1 - h.t / 0.24) }; },
    offset() { return shake < 0.2 ? null : { x: Math.sin(st * 71) * shake, y: Math.cos(st * 57) * shake * 0.7 }; },
    update(dt) {
      st += dt; shake *= Math.exp(-dt * 7);
      for (const [id, h] of hits) { h.t += dt; if (h.t > 0.26) hits.delete(id); }
      for (let i = list.length - 1; i >= 0; i--) {
        const f = list[i]; if (f.wait > 0) { f.wait -= dt; continue; } f.t += dt;
        if (f.k === 'skill' && f.id === 'yagmur' && f.t < f.life - 0.5) { f.em += dt * 26; while (f.em > 1) { f.em--; this.arrow(f); } }
        if (f.t < f.life) continue;
        list.splice(i, 1);
        if (f.k === 'rain') { add('stuck', f.x, f.y, R(3.6, 2.2), { s: R(1.1, 0.85) }); if (Math.random() < 0.5) dust(f.x, f.y, 1, 0.3); }
      }
      for (const [id, s] of sums) if (s.t >= s.life) sums.delete(id);
    },
    draw(ctx, cam, layer = 'ust') {
      const z = cam.zoom; ctx.lineCap = 'round';
      for (const f of list) {
        if (f.wait > 0 || f.t < 0) continue;
        if (LOW.has(f.k) !== (layer === 'alt')) { if (f.k !== 'skill' || layer === 'alt') continue; }
        const r = f.t / f.life, s = toScreen(cam, f.x, f.y);
        if (f.k !== 'shot' && f.k !== 'skill' && (s.x < -90 || s.y < -20 || s.x > cam.w + 90 || s.y > cam.h + 180)) continue;
        ctx.globalAlpha = 1; DRAW[f.k](ctx, f, r, s, z, cam, layer);
      }
      ctx.globalAlpha = 1; ctx.lineCap = 'butt';
    },
  };
  return fx;
}

const ell = (ctx, x, y, rx, ry) => { ctx.beginPath(); ctx.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), 0, 0, 7); };
const glow = (ctx, s, r, z, stops) => { ctx.save(); ctx.translate(s.x, s.y); ctx.scale(1, 0.5); const q = ringRx(r, z), g = ctx.createRadialGradient(0, 0, 0, 0, 0, q); stops.forEach(([a, c]) => g.addColorStop(a, c)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, q, 0, 7); ctx.fill(); ctx.restore(); };

const DRAW = {
  shot(ctx, f, r, s, z, cam) {
    const a = toScreen(cam, f.fx, f.fy), dx = s.x - a.x, dy = s.y - a.y, y0 = (f.high ? 86 : 27) * z, arc = (f.high ? 6 : 13) * z;
    const at = q => [a.x + dx * q, a.y - y0 + (dy + y0 - 26 * z) * q - Math.sin(q * Math.PI) * arc], [x, y] = at(r), [px, py] = at(Math.max(0, r - 0.22));
    if (!f.axe) { ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 2 * z; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(x, y); ctx.stroke(); }
    drawMissile(ctx, x, y, Math.atan2(y - py, x - px), z, f.axe, r * 14);
  },
  spark(ctx, f, r, s, z) { const d = f.v * ease(r) * z, x = s.x + Math.cos(f.a) * d, y = s.y - 28 * z + Math.sin(f.a) * d * 0.8 + r * r * 14 * z; ctx.strokeStyle = f.c; ctx.lineWidth = 2.6 * z * (1 - r); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - Math.cos(f.a) * 7 * z * (1 - r), y - Math.sin(f.a) * 6 * z * (1 - r)); ctx.stroke(); },
  pow(ctx, f, r, s, z) { const q = (8 + 12 * ease(r)) * z * f.s; ctx.globalAlpha = 1 - r * r; ctx.save(); ctx.translate(s.x, s.y - 30 * z); ctx.rotate(f.r); ctx.beginPath(); for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, d = k % 2 ? q * 0.45 : q; ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d); } ctx.closePath(); ctx.fillStyle = '#fff3b0'; ctx.fill(); ctx.strokeStyle = '#ff9d2e'; ctx.lineWidth = 2 * z; ctx.stroke(); ctx.restore(); },
  num(ctx, f, r, s, z) {
    const k = Math.max(0.8, z), pop = r < 0.16 ? 0.6 + r / 0.16 * 0.65 : 1.25 - Math.min(0.25, (r - 0.16) * 1.6), size = (f.big ? 21 : 15) * k * pop;
    ctx.globalAlpha = r > 0.65 ? (1 - r) / 0.35 : 1; ctx.font = `800 ${size}px ${FONT}`; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
    const x = s.x + f.j * k, y = s.y - 74 * z - ease(r) * 26 * k; ctx.strokeStyle = 'rgba(20,12,24,.9)'; ctx.lineWidth = size * 0.24; ctx.strokeText(f.n, x, y); ctx.fillStyle = f.mine ? '#ff6a5c' : f.big ? '#ffd24a' : '#fff'; ctx.fillText(f.n, x, y); ctx.lineJoin = 'miter'; ctx.textAlign = 'start';
  },
  yazi(ctx, f, r, s, z) {
    const k = Math.max(0.8, z), size = 23 * k * (r < 0.1 ? 0.5 + r * 6 : 1.1 - Math.min(0.1, (r - 0.1) * 0.5)), y = s.y - f.h * z - ease(r) * 30 * k;
    ctx.globalAlpha = r > 0.75 ? (1 - r) / 0.25 : 1; ctx.font = `800 ${size}px ${FONT}`; ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(12,30,14,.92)'; ctx.lineWidth = size * 0.24; ctx.strokeText(f.text, s.x, y); ctx.fillStyle = '#9dff6b'; ctx.fillText(f.text, s.x, y); ctx.lineJoin = 'miter'; ctx.textAlign = 'start';
  },
  dust(ctx, f, r, s, z) { const d = f.v * ease(r); ctx.globalAlpha = 0.5 * (1 - r); ctx.fillStyle = f.c; ell(ctx, s.x + Math.cos(f.a) * d * 32 * z, s.y + Math.sin(f.a) * d * 16 * z - r * 7 * z, f.s * z * (0.6 + r), f.s * 0.7 * z * (0.6 + r)); ctx.fill(); },
  crack(ctx, f, r, s, z) { ctx.globalAlpha = 0.5 * (1 - r); ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 2 * z; for (let k = 0; k < 6; k++) { const a = f.r + k * 1.05, q = (11 + (k * 7) % 9) * z; ctx.beginPath(); ctx.moveTo(s.x + Math.cos(a) * 4 * z, s.y + Math.sin(a) * 2 * z); ctx.lineTo(s.x + Math.cos(a + 0.2) * q * 0.6, s.y + Math.sin(a + 0.2) * q * 0.3); ctx.lineTo(s.x + Math.cos(a) * q, s.y + Math.sin(a) * q * 0.5); ctx.stroke(); } },
  conf(ctx, f, r, s, z) { const t = f.t, x = s.x + Math.cos(f.a) * f.v * Math.min(1, t * 1.6) * z, y = s.y + Math.sin(f.a) * f.v * 0.5 * Math.min(1, t * 1.6) * z - (f.up * t - 95 * t * t) * z - 20 * z; ctx.globalAlpha = Math.min(1, (1 - r) * 3); ctx.save(); ctx.translate(x, y); ctx.rotate(f.r + f.w * t); ctx.scale(1, Math.cos(t * 9 + f.r)); ctx.fillStyle = f.c; ctx.fillRect(-3.4 * z, -2.2 * z, 6.8 * z, 4.4 * z); ctx.restore(); },
  ghost(ctx, f, r, s, z) { ctx.globalAlpha = Math.min(1, (1 - r) * 3.5); ctx.fillStyle = `rgba(0,0,0,${0.22 * ctx.globalAlpha})`; ell(ctx, s.x - f.dir * 26 * z, s.y, 30 * z, 9 * z); ctx.fill(); drawSoldier(ctx, { x: s.x, y: s.y, z, army: f.army, type: f.unit, lvl: f.lvl, id: 0, dir: f.dir, back: false, moving: false, cd: 0, t: 0, fall: f.t / 1.1 + 0.001, flash: f.t < 0.06, look: f.look }); },
  soul(ctx, f, r, s, z) { // giden askerin bıyığı kanatlanıp uçar
    const k = z * f.s, y = s.y - (34 + 62 * ease(r)) * z, x = s.x + Math.sin(f.t * 4) * 6 * z, fl = Math.sin(f.t * 17) * 0.5; ctx.globalAlpha = 0.9 * Math.min(1, (1 - r) * 2.2, r * 8); ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
    for (const d of [-1, 1]) { ctx.save(); ctx.scale(d, 1); ctx.rotate(-0.35 - fl); ctx.fillStyle = '#fff'; ctx.strokeStyle = '#8fa3bd'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(6, 0); ctx.quadraticCurveTo(12, -11, 22, -9); ctx.quadraticCurveTo(21, -4, 17, -3); ctx.quadraticCurveTo(16, 1, 11, 1); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); }
    ctx.fillStyle = ['#0d0b10', '#6b4426', '#20160f', '#d9822b'][f.army]; ctx.beginPath(); ctx.moveTo(0, -1); ctx.quadraticCurveTo(-4, -2.4, -7.4, 1); ctx.quadraticCurveTo(-10.4, 2, -10.4, -3.6); ctx.quadraticCurveTo(-14, 3, -8, 4.8); ctx.quadraticCurveTo(-2.4, 5.4, 0, 2); ctx.quadraticCurveTo(2.4, 5.4, 8, 4.8); ctx.quadraticCurveTo(14, 3, 10.4, -3.6); ctx.quadraticCurveTo(10.4, 2, 7.4, 1); ctx.quadraticCurveTo(4, -2.4, 0, -1); ctx.fill();
    ctx.strokeStyle = '#ffd24a'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(0, -9, 6, 2, 0, 0, 7); ctx.stroke(); ctx.restore();
  },
  level(ctx, f, r, s, z) { // seviye atlama: ışık sütunu, altın halka ve yükselen yıldızlar
    ctx.globalAlpha = (1 - r) * 0.55; const g = ctx.createLinearGradient(0, s.y - 120 * z, 0, s.y); g.addColorStop(0, 'rgba(255,220,90,0)'); g.addColorStop(1, 'rgba(255,226,120,.95)'); ctx.fillStyle = g; const w = 20 * z * (1 - r * 0.5); ctx.fillRect(s.x - w, s.y - 120 * z, w * 2, 120 * z);
    ctx.globalAlpha = 1 - r; ctx.strokeStyle = '#ffce3a'; ctx.lineWidth = 3; ell(ctx, s.x, s.y, (12 + 26 * r) * z, (6 + 13 * r) * z); ctx.stroke();
    for (let k = 1; k < f.n; k++) star(ctx, s.x + (k - f.n / 2) * 22 * z, s.y - (80 + 34 * ease(r)) * z, 11 * z * (1 + Math.max(0, 0.3 - r)));
  },
  ping(ctx, f, r, s, z) { ctx.globalAlpha = 1 - r; ctx.strokeStyle = f.c; ctx.lineWidth = 3; ell(ctx, s.x, s.y, (46 - 30 * r) * z, (23 - 15 * r) * z); ctx.stroke(); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4, q = (44 - 26 * ease(r)) * z; ctx.fillStyle = f.c; ctx.beginPath(); ctx.moveTo(s.x + Math.cos(a) * q, s.y + Math.sin(a) * q * 0.5); ctx.lineTo(s.x + Math.cos(a + 0.14) * (q + 13 * z), s.y + Math.sin(a + 0.14) * (q + 13 * z) * 0.5); ctx.lineTo(s.x + Math.cos(a - 0.14) * (q + 13 * z), s.y + Math.sin(a - 0.14) * (q + 13 * z) * 0.5); ctx.fill(); } },
  ring(ctx, f, r, s, z) { ctx.globalAlpha = 1 - r; ctx.strokeStyle = f.c; ctx.lineWidth = (7 * (1 - r) + 1) * z; ell(ctx, s.x, s.y, (20 + 110 * ease(r)) * z, (10 + 55 * ease(r)) * z); ctx.stroke(); },
  puff(ctx, f, r, s, z) { ctx.globalAlpha = 1 - r; ctx.strokeStyle = f.c; ctx.lineWidth = 2; ell(ctx, s.x, s.y, (10 + 24 * r) * z, (5 + 12 * r) * z); ctx.stroke(); },
  rain(ctx, f, r, s, z) { const h = (1 - r) * 330 * z, x = s.x - h * 0.28, y = s.y - h; ctx.strokeStyle = 'rgba(255,240,210,.55)'; ctx.lineWidth = 1.6 * z; ctx.beginPath(); ctx.moveTo(x - 12 * z, y - 42 * z); ctx.lineTo(x, y); ctx.stroke(); drawMissile(ctx, x, y - 9 * z, 1.3, z * 1.05, false, 0); },
  stuck(ctx, f, r, s, z) { ctx.globalAlpha = Math.min(1, (1 - r) * 4); const k = z * f.s; ctx.fillStyle = 'rgba(0,0,0,.25)'; ell(ctx, s.x, s.y, 4 * k, 2 * k); ctx.fill(); ctx.strokeStyle = '#4a2f18'; ctx.lineWidth = 2 * k; ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - 5 * k, s.y - 17 * k); ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6 * k; ctx.beginPath(); for (const q of [13, 16]) { ctx.moveTo(s.x - q * 0.29 * k, s.y - q * k); ctx.lineTo(s.x - q * 0.29 * k - 4.4 * k, s.y - q * k - 2.4 * k); ctx.moveTo(s.x - q * 0.29 * k, s.y - q * k); ctx.lineTo(s.x - q * 0.29 * k + 2 * k, s.y - q * k - 4.6 * k); } ctx.stroke(); },
  skill(ctx, f, r, s, z, cam, layer) { const fade = Math.min(1, (f.life - f.t) * 2), grow = ease(Math.min(1, f.t * 3.2)); (SKILL[f.id] || SKILL.ofke)(ctx, f, r, s, z, cam, layer === 'alt', fade, grow); },
};

const border = (ctx, f, s, z, grow, fade, c, w = 3) => { ctx.globalAlpha = fade; ctx.strokeStyle = 'rgba(20,12,24,.4)'; ctx.lineWidth = (w + 2.4) * z; ell(ctx, s.x, s.y, ringRx(f.r, z) * grow, ringRy(f.r, z) * grow); ctx.stroke(); ctx.strokeStyle = c; ctx.lineWidth = w * z; ell(ctx, s.x, s.y, ringRx(f.r, z) * grow, ringRy(f.r, z) * grow); ctx.stroke(); };
// Alan etkili yetenekler: her biri yerde (low) ve havada ayrı çizilir
const SKILL = {
  sifa(ctx, f, r, s, z, cam, low, fade, grow) {
    const X = ringRx(f.r, z), Y = ringRy(f.r, z);
    if (low) {
      ctx.globalAlpha = fade * (0.75 + 0.15 * Math.sin(f.t * 5)); glow(ctx, s, f.r * grow, z, [[0, 'rgba(220,255,190,.65)'], [0.6, 'rgba(90,220,110,.38)'], [1, 'rgba(60,200,90,.12)']]); border(ctx, f, s, z, grow, fade, '#7df08c');
      for (let k = 0; k < 10; k++) { const a = k / 10 * TAU + f.t * 0.7, x = s.x + Math.cos(a) * X * 0.82 * grow, y = s.y + Math.sin(a) * Y * 0.82 * grow; ctx.fillStyle = '#d9ffcf'; ctx.beginPath(); ctx.ellipse(x, y, 8 * z, 3.4 * z, a, 0, 7); ctx.fill(); }
      return;
    }
    for (let n = 0; n < 18; n++) { const w = f.t * 0.75 + n * 0.29, q = w % 1, a = n * 2.399 + Math.floor(w) * 1.7, d = (0.2 + ((n * 37) % 75) / 100) * f.r, p = toScreen(cam, f.x + Math.cos(a) * d, f.y + Math.sin(a) * d), u = (n % 3 ? 4.6 : 7) * z * Math.sin(Math.min(1, q * 3) * Math.PI / 2), y = p.y - 6 * z - q * 74 * z, x = p.x + Math.sin(q * 7 + n) * 5 * z;
      ctx.globalAlpha = fade * (1 - q * q); ctx.fillStyle = 'rgba(16,90,40,.75)'; ctx.fillRect(x - u * 0.55, y - u * 1.25, u * 1.1, u * 2.5); ctx.fillRect(x - u * 1.25, y - u * 0.55, u * 2.5, u * 1.1); ctx.fillStyle = n % 2 ? '#fff' : '#a8ff9e'; ctx.fillRect(x - u * 0.33, y - u, u * 0.66, u * 2); ctx.fillRect(x - u, y - u * 0.33, u * 2, u * 0.66); }
  },
  yagmur(ctx, f, r, s, z, cam, low, fade, grow) { // oklar ayrı parçacıktır (rain, stuck)
    if (!low) return; ctx.globalAlpha = fade * 0.8; glow(ctx, s, f.r * grow, z, [[0, 'rgba(120,40,10,.42)'], [0.7, 'rgba(230,100,40,.26)'], [1, 'rgba(255,120,60,.1)']]); border(ctx, f, s, z, grow, fade, '#ff8a4a');
    ctx.globalAlpha = fade * 0.7; ctx.strokeStyle = '#ffc79a'; ctx.lineWidth = 2.4 * z; for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + f.t * 0.5; ctx.beginPath(); ctx.ellipse(s.x, s.y, ringRx(f.r * 0.62, z) * grow, ringRy(f.r * 0.62, z) * grow, 0, a, a + 0.8); ctx.stroke(); }
  },
  mehter(ctx, f, r, s, z, cam, low, fade, grow) {
    const b = f.t * 5.7 / Math.PI; // davul vuruşuyla aynı ritim
    if (low) { ctx.globalAlpha = fade * 0.8; glow(ctx, s, f.r * grow, z, [[0, 'rgba(255,210,90,.4)'], [0.65, 'rgba(232,50,60,.26)'], [1, 'rgba(232,50,60,.08)']]); border(ctx, f, s, z, grow, fade, '#ffd24a'); for (const o of [0, 0.5]) { const q = (b + o) % 1; ctx.globalAlpha = fade * (1 - q); ctx.strokeStyle = '#fff0b8'; ctx.lineWidth = 4 * z * (1 - q); ell(ctx, s.x, s.y, ringRx(f.r, z) * q, ringRy(f.r, z) * q); ctx.stroke(); } return; }
    for (const [dx, dy, d] of [[-1.5, 0.7, 1], [0.7, -1.5, -1], [0.75, 0.75, 1]]) { const p = toScreen(cam, f.x + dx, f.y + dy), up = ease(Math.min(1, f.t * 4)); ctx.globalAlpha = fade * up; ctx.fillStyle = `rgba(0,0,0,${0.25 * fade})`; ell(ctx, p.x, p.y, 13 * z, 6 * z); ctx.fill(); drawSoldier(ctx, { x: p.x, y: p.y - (1 - up) * 30 * z, z: z * 1.1, army: 0, type: 'okcu', prop: 'davul', lvl: 1, id: 0, dir: d, back: false, moving: false, cd: 0, t: f.t }); }
    for (let n = 0; n < 8; n++) { const w = f.t * 0.8 + n * 0.31, q = w % 1, p = toScreen(cam, f.x + Math.cos(n * 2.4) * f.r * 0.6, f.y + Math.sin(n * 2.4) * f.r * 0.6), x = p.x + Math.sin(q * 6 + n) * 8 * z, y = p.y - 40 * z - q * 60 * z, k = z * 1.2; ctx.globalAlpha = fade * (1 - q); ctx.strokeStyle = '#1c1522'; ctx.fillStyle = '#ffe28a'; ctx.lineWidth = 2 * k; ctx.beginPath(); ctx.moveTo(x + 3 * k, y); ctx.lineTo(x + 3 * k, y - 12 * k); ctx.quadraticCurveTo(x + 9 * k, y - 10 * k, x + 8 * k, y - 5 * k); ctx.stroke(); ctx.beginPath(); ctx.ellipse(x, y, 4 * k, 3 * k, -0.4, 0, 7); ctx.lineWidth = 1 * k; ctx.fill(); ctx.stroke(); }
  },
  kalkan(ctx, f, r, s, z, cam, low, fade, grow) {
    const X = ringRx(f.r, z) * grow, Y = ringRy(f.r, z) * grow;
    if (low) { ctx.globalAlpha = fade; glow(ctx, s, f.r * grow, z, [[0, 'rgba(255,250,220,.7)'], [0.6, 'rgba(190,215,255,.35)'], [1, 'rgba(160,195,255,.1)']]); border(ctx, f, s, z, grow, fade, '#eef5ff'); ctx.globalAlpha = fade * 0.75; ctx.fillStyle = '#fffbe6'; ctx.beginPath(); ctx.ellipse(s.x, s.y, X * 0.09, Y * 0.72, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(s.x, s.y - Y * 0.12, X * 0.52, Y * 0.13, 0, 0, 7); ctx.fill(); return; }
    const g = ctx.createLinearGradient(0, s.y - 300 * z, 0, s.y); g.addColorStop(0, 'rgba(255,250,210,0)'); g.addColorStop(1, 'rgba(255,250,215,.75)'); ctx.globalAlpha = fade * 0.75 * (1 - r * 0.5); ctx.fillStyle = g; for (const [o, w] of [[-0.45, 0.16], [0, 0.34], [0.45, 0.16]]) { ctx.beginPath(); ctx.moveTo(s.x + X * o * 0.5 - X * w * 0.4, s.y - 300 * z); ctx.lineTo(s.x + X * o * 0.5 + X * w * 0.4, s.y - 300 * z); ctx.lineTo(s.x + X * (o + w), s.y); ctx.lineTo(s.x + X * (o - w), s.y); ctx.fill(); }
    ctx.globalAlpha = fade * 0.8; const h = X * 0.8, d = ctx.createRadialGradient(s.x - X * 0.3, s.y - h * 0.7, 2, s.x, s.y - h * 0.2, X); d.addColorStop(0, 'rgba(255,255,255,.5)'); d.addColorStop(0.5, 'rgba(180,210,255,.12)'); d.addColorStop(1, 'rgba(200,225,255,.42)'); ctx.fillStyle = d; ctx.beginPath(); ctx.ellipse(s.x, s.y, X, h, 0, Math.PI, 0); ctx.ellipse(s.x, s.y, X, Y, 0, 0, Math.PI); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2 * z; ctx.beginPath(); ctx.ellipse(s.x, s.y, X, h, 0, Math.PI, 0); ctx.stroke();
  },
  kum(ctx, f, r, s, z, cam, low, fade, grow) {
    const X = ringRx(f.r, z) * grow, Y = ringRy(f.r, z) * grow; if (low) { ctx.globalAlpha = fade; glow(ctx, s, f.r * grow, z, [[0, 'rgba(240,205,130,.7)'], [0.7, 'rgba(225,180,95,.42)'], [1, 'rgba(225,180,95,.12)']]); border(ctx, f, s, z, grow, fade, '#ffe2a0'); return; }
    ctx.globalAlpha = fade * 0.16; ctx.fillStyle = '#e6b655'; ctx.fillRect(0, 0, cam.w, cam.h); ctx.strokeStyle = '#fff0c8'; for (let k = 0; k < 26; k++) { const v = 500 + (k * 97) % 500, x = ((k * 173 + f.t * v) % (cam.w + 200)) - 100, y = (k * 211) % cam.h + Math.sin(f.t * 3 + k) * 8; ctx.globalAlpha = fade * 0.4; ctx.lineWidth = 1 + k % 3; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 40 - (k * 31) % 60, y + 5); ctx.stroke(); } // ekranı saran kum
    for (let k = 0; k < 11; k++) { const h = k / 10, w = X * (0.16 + 0.42 * h * h + 0.08), x = s.x + Math.sin(f.t * 5 + h * 3) * 12 * z * h, y = s.y - h * 150 * z * grow, a = f.t * (13 - h * 5) + k * 1.3; ctx.globalAlpha = fade * (0.6 - h * 0.25); ctx.strokeStyle = k % 2 ? '#f6dca2' : '#c99544'; ctx.lineWidth = (9 - h * 3) * z; ctx.beginPath(); ctx.ellipse(x, y, w, w * 0.34, 0, a, a + 4.2); ctx.stroke(); }
    for (let n = 0; n < 16; n++) { const a = f.t * (4 + n % 3) + n * 0.9, q = 0.35 + ((n * 41) % 60) / 100, h = ((n * 29) % 100) / 100 * 70 * z; ctx.globalAlpha = fade * 0.9; ctx.fillStyle = n % 2 ? '#8a5f2a' : '#fff0c8'; ctx.fillRect(s.x + Math.cos(a) * X * q, s.y + Math.sin(a) * Y * q - h, 3.4 * z, 2.6 * z); }
  },
  ofke(ctx, f, r, s, z, cam, low, fade, grow) {
    const X = ringRx(f.r, z) * grow, Y = ringRy(f.r, z) * grow; if (low) { ctx.globalAlpha = fade; glow(ctx, s, f.r * grow, z, [[0, 'rgba(255,190,70,.5)'], [0.6, 'rgba(220,50,30,.36)'], [1, 'rgba(200,30,20,.12)']]); border(ctx, f, s, z, grow, fade, '#ff6a3c'); ctx.strokeStyle = '#ffd08a'; ctx.lineWidth = 2.4 * z; for (let k = 0; k < 8; k++) { const a = k / 8 * TAU - f.t * 0.6, x = s.x + Math.cos(a) * X * 0.8, y = s.y + Math.sin(a) * Y * 0.8, u = 7 * z; ctx.beginPath(); ctx.moveTo(x, y - u); ctx.lineTo(x, y + u); if (k % 2) { ctx.moveTo(x, y - u); ctx.lineTo(x + u * 0.8, y - u * 0.2); ctx.lineTo(x, y + u * 0.3); } else { ctx.moveTo(x - u * 0.7, y - u * 0.5); ctx.lineTo(x, y); ctx.lineTo(x + u * 0.7, y - u * 0.5); } ctx.stroke(); } return; }
    for (let k = 0; k < 22; k++) { const a = k / 22 * TAU, x = s.x + Math.cos(a) * X, y = s.y + Math.sin(a) * Y, h = (26 + 16 * Math.sin(f.t * 13 + k * 2.1)) * z * grow, w = 9 * z; ctx.globalAlpha = fade * 0.85; for (const [q, c] of [[1, '#ff5a2a'], [0.55, '#ffd24a']]) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x - w * q, y); ctx.quadraticCurveTo(x - w * q, y - h * q * 0.6, x + Math.sin(f.t * 9 + k) * 4 * z, y - h * q); ctx.quadraticCurveTo(x + w * q, y - h * q * 0.6, x + w * q, y); ctx.fill(); } }
  },
};
