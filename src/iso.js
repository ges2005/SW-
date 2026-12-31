import { CFG } from './config.js';
import { friend } from './sim.js';
import { isVisible, isSeen } from './vision.js';
import { drawSoldier } from './soldiers.js';
import { ground } from './ground.js';
import { drawBuilding, kindOf, wide, poleOf, smokeOf, HEIGHT } from './buildings.js';
import { drawFlag, markOf } from './banner.js';
import { drawIcon } from './icons.js';
import { drawTree } from './trees.js';
import { updateLight, lightAt, drawFog } from './fogview.js';
import { drawSky, drawWater, drawShadows, drawAir } from './ambient.js';

export const TW = 64, TH = 32;

// Harita (i,j) <-> dünya (izometrik) <-> ekran dönüşümleri. Tıklama ve çizim aynı fonksiyonları kullanır.
// Yer düzleminde r kare yarıçaplı çemberin izometrik elips yarıçapları
export const ringRx = (r, z) => r * 45.25 * z, ringRy = (r, z) => r * 22.6 * z;
export const toWorld = (i, j) => ({ x: (i - j) * TW / 2, y: (i + j) * TH / 2 });
export const fromWorld = (x, y) => { const a = x / (TW / 2), b = y / (TH / 2); return { i: (a + b) / 2, j: (b - a) / 2 }; };

export function toScreen(cam, i, j) {
  const w = toWorld(i, j);
  return { x: (w.x - cam.x) * cam.zoom + cam.w / 2, y: (w.y - cam.y) * cam.zoom + cam.h / 2 };
}
export function toTile(cam, sx, sy) {
  return fromWorld((sx - cam.w / 2) / cam.zoom + cam.x, (sy - cam.h / 2) / cam.zoom + cam.y);
}

export function clampCam(cam) {
  const L = cam.field && cam.field.land; // oyunun alanı (main.js oyuna girerken verir)
  if (L) { cam.x = Math.max(L.x, Math.min(L.x + L.w, cam.x)); cam.y = Math.max(L.y, Math.min(L.y + L.h, cam.y)); }
  cam.zoom = Math.max(0.5, Math.min(2.5, cam.zoom));
}

export function minimapRect(cam) {
  const w = Math.min(190, cam.w * 0.32), h = w / 2;
  return { x: cam.w - w - 10, y: cam.h - h - 10, w, h };
}
// Mini harita: alan çerçeveye oranı bozulmadan sığdırılır. to: (i, j) -> ekran, from: ekran -> dünya
export function minimap(cam, F) {
  const m = minimapRect(cam), L = F.land, k = Math.min(m.w * 0.92 / L.w, m.h * 0.92 / L.h), x0 = m.x + m.w / 2 - (L.x + L.w / 2) * k, y0 = m.y + m.h / 2 - (L.y + L.h / 2) * k;
  return { ...m, k, to: (i, j) => { const w = toWorld(i, j); return { x: x0 + w.x * k, y: y0 + w.y * k }; }, from: (x, y) => ({ x: (x - x0) / k, y: (y - y0) / k }) };
}

const poly = (ctx, pts, fill, stroke) => {
  ctx.beginPath(); pts.forEach((p, k) => k ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); }
};
const diamond = (cam, i, j, r) => [[i - r, j - r], [i + r, j - r], [i + r, j + r], [i - r, j + r]].map(([a, b]) => toScreen(cam, a, b));
const mixHex = (a, b, t) => {
  const pa = [1, 3, 5].map(i => parseInt(a.slice(i, i + 2), 16)), pb = [1, 3, 5].map(i => parseInt(b.slice(i, i + 2), 16));
  return '#' + pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, '0')).join('');
};
// Köşe -> ordu eşlemesi: oyun başında main.js bildirir (oyuncu hızlı oyunda ordusunu seçebilir)
let seatArmy = [0, 1, 2, 3];
export const setArmies = a => { seatArmy = a; };
export const armyOf = t => seatArmy[t];
// Oyuncuların görünüm seçimi (bıyık, renk, sancak, sevinç); boşsa ordunun kendi hâli
let seatLook = [];
export const setLooks = l => { seatLook = l || []; };
export const lookOf = t => seatLook[t] || null;
export const teamColor = t => (t < 0 ? '#d9dcde' : CFG.armies[seatArmy[t]].color);

// Ordu güçlerinin birim üstündeki işareti
function aura(ctx, u, s, z, t) {
  const big = u.type === 'dev' ? 1.6 : 1;
  for (const id of ['mehter', 'ofke', 'kum', 'kalkan']) {
    if (!(u[id] > 0)) continue;
    const c = CFG.skills[id].renk;
    ctx.globalAlpha = 0.3 + 0.12 * Math.sin(t * 8 + u.id); ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(s.x, s.y, 17 * z * big, 8.5 * z * big, 0, 0, 7); ctx.fill();
    ctx.globalAlpha = 0.8; ctx.strokeStyle = c; ctx.lineWidth = 2;
    if (id === 'kalkan') { ctx.beginPath(); ctx.ellipse(s.x, s.y - 28 * z * big, 20 * z * big, 36 * z * big, 0, 0, 7); ctx.globalAlpha = 0.22; ctx.fill(); ctx.globalAlpha = 0.8; ctx.stroke(); }
    else if (id === 'kum') for (let k = 0; k < 3; k++) { const a = t * 6 + k * 2.1; ctx.beginPath(); ctx.ellipse(s.x, s.y - (8 + k * 15) * z * big, (10 + k * 4) * z * big, (4 + k) * z * big, 0, a, a + 3.6); ctx.stroke(); }
    else for (let k = 0; k < 3; k++) { const r = (t * 1.5 + k / 3) % 1, x = s.x + (k - 1) * 11 * z * big; ctx.globalAlpha = 1 - r; ctx.beginPath(); ctx.moveTo(x - 3.5 * z, s.y - (12 + r * 40) * z); ctx.lineTo(x, s.y - (17 + r * 40) * z); ctx.lineTo(x + 3.5 * z, s.y - (12 + r * 40) * z); ctx.stroke(); }
    ctx.globalAlpha = 1;
  }
}
export function star(ctx, x, y, r) {
  ctx.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 - Math.PI / 2, q = k % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } ctx.closePath();
  ctx.fillStyle = '#ffce3a'; ctx.strokeStyle = '#5a3600'; ctx.lineWidth = 1; ctx.fill(); ctx.stroke();
}
const views = new WeakMap(), points = new WeakMap(); // birim ve nokta -> yalnızca çizimde tutulan bilgiler (yön, can çubuğu gecikmesi, yapının yükselişi)
// Can çubuğu: bizimki yeşil, ortağınki mavi, ikisi de azalınca kırmızı. Düşmanınki hep gridir; yani kırmızı her zaman "yetiş" demektir.
export const CAN = { ben: ['#8df04a', '#3fae17'], ortak: ['#7fd4ff', '#1f86dc'], az: ['#ff6a4a', '#d9140f'], dusman: ['#f1f3f6', '#a3abb5'] }, AZ = 0.4;
export const canRengi = (g, team, f) => (!friend(g, team, 0) ? CAN.dusman : f <= AZ ? CAN.az : team === 0 ? CAN.ben : CAN.ortak);

export function render(ctx, cam, g, ui) {
  const F = g.field, z = cam.zoom, V = ui.vision, T = ui.time, A = ui.alpha ?? 1, fx = ui.fx;
  const ownerOf = p => (isVisible(V, p.x, p.y) ? p.owner : (V.known[p.id] ?? -1));
  const bg = ctx.createLinearGradient(0, 0, 0, cam.h);
  bg.addColorStop(0, '#3d9bf0'); bg.addColorStop(0.55, '#1b5fb8'); bg.addColorStop(1, '#0a2c5c');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, cam.w, cam.h);
  const rich = ui.quality !== 0; if (rich) drawSky(ctx, cam, T);
  const off = fx && fx.offset ? fx.offset() : null; ctx.save(); if (off) ctx.translate(off.x, off.y); // güçlü darbede titreme

  // zemin, su, bulut gölgeleri
  const land = ground(g, armyOf), light = updateLight(V, T);
  { const R = land.rect; ctx.drawImage(land.canvas, (R.x - cam.x) * z + cam.w / 2, (R.y - cam.y) * z + cam.h / 2, R.w * z, R.h * z); }
  drawWater(ctx, cam, land.ponds, T); if (rich) drawShadows(ctx, cam, T, F);

  // iki sim adımı arasındaki ara konum: hareket ekran hızında akar
  const us = []; for (const u of g.units) {
    if (u.team !== 0 && !isVisible(V, u.x, u.y)) continue;
    let v = views.get(u); if (!v) views.set(u, v = { lag: u.hp }); const ox = u.ox ?? u.x, oy = u.oy ?? u.y, far = Math.hypot(u.x - ox, u.y - oy) > 1.2;
    v.x = far ? u.x : ox + (u.x - ox) * A; v.y = far ? u.y : oy + (u.y - oy) * A; v.s = toScreen(cam, v.x, v.y); v.u = u; us.push(v);
  }

  // noktaların taş kaidesi: tarafsız gri, ele geçirilince takımın rengi; sürerken renk yavaşça geçer
  const NEUTRAL = '#cdd2d6', seen = g.points.filter(p => isSeen(V, p.x, p.y));
  for (const p of seen) {
    const own = ownerOf(p), live = isVisible(V, p.x, p.y), capturing = live && p.capTeam >= 0 && p.prog > 0;
    const baseCol = own < 0 ? NEUTRAL : teamColor(own), tile = capturing ? mixHex(baseCol, teamColor(p.capTeam), p.prog) : baseCol, r = wide(p) ? 1.1 : 0.8, s = toScreen(cam, p.x, p.y);
    ctx.lineJoin = 'round'; ctx.lineWidth = 1.4 * z;
    poly(ctx, diamond(cam, p.x, p.y, r + 0.22).map(q => ({ x: q.x, y: q.y + 6 * z })), '#5d5648', '#1c152288'); poly(ctx, diamond(cam, p.x, p.y, r + 0.22), '#b9b09a', '#1c152288');
    poly(ctx, diamond(cam, p.x, p.y, r), tile, null); poly(ctx, diamond(cam, p.x, p.y, r - 0.12), null, 'rgba(255,255,255,.55)'); ctx.lineJoin = 'miter';
    if (capturing) { // ele geçirme halkası: dolan kısım ele geçirenin rengi; içeride iki taraf da varsa yanıp söner
      const Q = CFG.capture.radius, inside = new Set(g.units.filter(u => Math.hypot(u.x - p.x, u.y - p.y) <= Q).map(u => g.teams[u.team].taraf)).size > 1;
      ctx.lineCap = 'butt'; ctx.globalAlpha = inside ? 0.55 + 0.45 * Math.sin(T * 10) : 1;
      for (const [w, c, f] of [[8, 'rgba(20,14,8,.55)', 1], [5, '#fff', p.prog], [3.4, teamColor(p.capTeam), p.prog]]) { ctx.lineWidth = w * z; ctx.strokeStyle = c; ctx.beginPath(); ctx.ellipse(s.x, s.y, ringRx(Q, z), ringRy(Q, z), 0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * f); ctx.stroke(); }
      ctx.globalAlpha = 1;
    }
  }
  drawFog(ctx, cam, V, T, F);

  // hedef işaretleri: akan kesikli çizgi
  ctx.setLineDash([7, 7]); ctx.lineDashOffset = -T * 26;
  for (const { u, s: a } of us) {
    if (u.team !== 0 || u.tx === null) continue;
    const b = toScreen(cam, u.tx, u.ty), run = u.mode === 'move';
    for (const [w, c] of [[4.5, 'rgba(30,20,10,.45)'], [2.2, run ? '#8fe4ff' : '#ffe678']]) { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
  }
  ctx.setLineDash([]); ctx.lineDashOffset = 0; ctx.lineWidth = 2;
  for (const u of g.units) if (u.team === 0 && u.tx !== null) poly(ctx, diamond(cam, u.tx, u.ty, 0.35), null, u.mode === 'move' ? '#6cf' : '#fd5');
  if (fx) fx.draw(ctx, cam, 'alt');

  // arkadan öne: ağaçlar, yapılar, askerler. Arkasında asker kalan ağaç ve yapı saydamlaşır.
  const sur = ui.surpriz; if (sur) sur.adim(g, land, T); const arkada = sur && sur.olay.length ? [...us, ...sur.yerler()] : us;
  const hides = (d, x, y, w, h) => arkada.some(v => v.x + v.y < d && Math.abs(v.s.x - x) < w * z && y - v.s.y < h * z && y - v.s.y > -2);
  const things = []; if (sur) for (const o of sur.seyler()) things.push({ d: o.d, k: 3, o });
  for (const t of land.trees) { const s = toScreen(cam, t.i, t.j); if (s.x < -50 * z || s.x > cam.w + 50 * z || s.y < -10 || s.y > cam.h + 90 * z) continue; const L = lightAt(V, t.i, t.j); if (L > 0.03) things.push({ d: t.i + t.j, k: 0, t, s, L }); }
  for (const p of seen) things.push({ d: p.x + p.y - 0.68, k: 1, p });
  for (const v of us) things.push({ d: v.x + v.y, k: 2, v });
  things.sort((a, b) => a.d - b.d);
  const focus = new Set(g.units.filter(u => u.team === 0 && u.focus).map(u => u.focus)); // oyuncunun seçtiği hedefler
  for (const o of things) {
    if (o.k === 0) { const f = o.t.f = (o.t.f ?? 1) + ((hides(o.d, o.s.x, o.s.y, 17, 46) ? 0.42 : 1) - (o.t.f ?? 1)) * 0.15; drawTree(ctx, o.t, o.s.x, o.s.y, z, T, o.L, f, sur ? sur.salla(o.t) : 0); }
    else if (o.k === 3) o.o.ciz(ctx, z);
    else if (o.k === 1) pointHouse(o.p);
    else soldier(o.v);
  }
  // can çubukları ve işaretler bütün askerlerin üstünde
  for (const v of us) bars(v);

  // seçili askerlerin üstünde kırmızı ters üçgen: bütün askerlerden sonra çizilir, kalabalıkta kaybolmaz
  ctx.lineJoin = 'round';
  for (const { u, s } of us) if (ui.selected.has(u.id)) {
    const k = Math.max(0.75, z), y = s.y - ((u.type === 'dev' ? 122 : 71) + (u.lvl > 1 ? 15 : 4)) * z - (2 + 1.5 * Math.sin(T * 5)) * k;
    ctx.beginPath(); ctx.moveTo(s.x - 8 * k, y - 12 * k); ctx.lineTo(s.x + 8 * k, y - 12 * k); ctx.lineTo(s.x, y); ctx.closePath();
    ctx.lineWidth = 5 * k; ctx.strokeStyle = '#000'; ctx.stroke(); ctx.fillStyle = '#ff2a2a'; ctx.fill();
  }
  ctx.lineJoin = 'miter';
  if (fx) fx.draw(ctx, cam, 'ust');
  if (rich) drawAir(ctx, cam, T, land.biome, (i, j) => light[i * F.n + j] > 0.8, F);
  if (sur) sur.balonlar(ctx, cam);
  ctx.restore();

  function pointHouse(p) {
    const s = toScreen(cam, p.x, p.y), kind = kindOf(p), H = HEIGHT[kind]; if (s.x < -110 * z || s.x > cam.w + 110 * z || s.y < -30 || s.y > cam.h + 200 * z) return;
    const own = ownerOf(p), live = isVisible(V, p.x, p.y), L = lightAt(V, p.x, p.y), army = own < 0 ? -1 : armyOf(own), capturing = live && p.capTeam >= 0 && p.prog > 0;
    let st = points.get(p); if (!st) points.set(p, st = { own, t: -9, f: 1 }); if (st.own !== own) { st.own = own; st.t = live ? T : -9; }
    const e = T - st.t, pop = e < 0.9 ? 1 - Math.exp(-e * 6) * Math.cos(e * 17) * 0.55 : 1; // yeni yapı yaylanarak yükselir
    const by = s.y - 20 * z; st.f += ((hides(p.x + p.y - 0.68, s.x, by, wide(p) ? 56 : 34, H - 26) ? 0.5 : 1) - st.f) * 0.15; const dim = L < 0.75;
    drawBuilding(ctx, kind, army, s.x, s.y, z, { dim, pop, alpha: st.f });
    const q = poleOf(kind), light1 = dim ? 0.55 : 1; let col = own < 0 ? null : teamColor(own), who = own, lift = 1;
    if (capturing) { if (own < 0) { who = p.capTeam; lift = p.prog; } else if (p.prog < 0.5) lift = 1 - p.prog * 2; else { who = p.capTeam; lift = p.prog * 2 - 1; } col = teamColor(who); }
    if (dim && col) col = mixHex(col, '#0a1a33', 0.5); ctx.globalAlpha = light1;
    drawFlag(ctx, s.x + q.x * z, s.y + q.y * z * pop, q.len, z, T + p.id, col, col ? markOf(armyOf(who), lookOf(who)) : null, lift, wide(p) ? 1.25 : 1); ctx.globalAlpha = 1;
    const sm = !dim && smokeOf(kind, army); if (sm) for (let k = 0; k < 4; k++) { const r = (T * 0.32 + k / 4 + p.id * 0.13) % 1; ctx.globalAlpha = 0.42 * (1 - r) * Math.min(1, r * 6); ctx.fillStyle = kind === 'demirci' ? '#5b5a63' : '#d5d9de'; ctx.beginPath(); ctx.arc(s.x + (sm.x + Math.sin(r * 5 + k) * 4 + r * 13) * z, s.y + (sm.y - r * 42) * z, (3 + r * 8) * z, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1;
  }

  function soldier(v) {
    const u = v.u, s0 = v.s, col = teamColor(u.team), dev = u.type === 'dev', cool = CFG.types[u.type].cooldown, h = fx && fx.react ? fx.react(u.id) : null;
    const cd = u.cd > 0 ? Math.min(cool, u.cd + (1 - A) * 0.05) : 0, el = cd > 0 ? cool - cd : 9; // bekleme de ara karelerde akar
    const lunge = el < 0.26 && u.type !== 'okcu' ? Math.sin(el / 0.26 * Math.PI) * (dev ? 9 : 8) * z : 0, back = h ? h.hurt * (dev ? 1.5 : 5) * z : 0; // atılma ve darbeyle geri itilme
    const ldx = (u.fx - u.fy), ldy = (u.fx + u.fy) / 2, ll = Math.hypot(ldx, ldy) || 1;
    // yön: neredeyse dikey yürürken sağa sola titremesin diye önceki yön korunur (başta harita ortasına bakar)
    const dir = v.dir = Math.abs(ldx) > 0.2 ? Math.sign(ldx) : v.dir || (u.x > u.y ? -1 : 1);
    const s = v.p = { x: s0.x + ldx / ll * lunge - dir * back, y: s0.y + ldy / ll * lunge }; if (s.x < -80 * z || s.x > cam.w + 80 * z || s.y < -10 || s.y > cam.h + 150 * z) return;
    const q = dev ? 1.7 : 1; ctx.fillStyle = 'rgba(0,0,0,.26)'; ctx.beginPath(); ctx.ellipse(s0.x + 2 * z, s0.y + z, 14 * z * q, 6.4 * z * q, 0, 0, 7); ctx.fill();
    ctx.lineWidth = 2.4 * z; ctx.strokeStyle = col; ctx.beginPath(); ctx.ellipse(s0.x, s0.y, 13 * z * q, 6 * z * q, 0, 0, 7); ctx.stroke(); // takım rengi halkası
    if (ui.selected.has(u.id)) { const w = 1 + 0.05 * Math.sin(T * 6); ctx.lineWidth = 2.2; ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.ellipse(s0.x, s0.y, 17 * z * q * w, 8 * z * q * w, 0, 0, 7); ctx.stroke(); }
    aura(ctx, u, s0, z, T);
    drawSoldier(ctx, { x: s.x, y: s.y, z, army: armyOf(u.team), type: u.type, lvl: u.lvl, id: u.id, dir, back: ldy < -0.3 && !(ui.cheer && friend(g, u.team, 0)), moving: u.moving, cd, t: T, flash: h && h.flash, hurt: h ? h.hurt : 0, look: lookOf(u.team), cheer: ui.cheer && friend(g, u.team, 0) ? 1 + ((lookOf(u.team) || {}).sevinc || 0) : 0 });
    if (focus.has(u.id)) { ctx.strokeStyle = '#ff3b30'; ctx.lineWidth = 2.5; for (const a of [0, 1, 2, 3]) { ctx.beginPath(); ctx.ellipse(s0.x, s0.y, 21 * z, 10.5 * z, 0, a * 1.571 + T * 2, a * 1.571 + T * 2 + 0.9); ctx.stroke(); } }
  }

  function bars(v) {
    const u = v.u, s = v.p, dev = u.type === 'dev'; if (!s) return;
    const f = Math.max(0, u.hp / u.maxHp), top = s.y - (dev ? 124 : 73) * z, hw = (dev ? 26 : 14) * z, h = (dev ? 6 : 4.6) * z;
    v.lag = v.lag === undefined || v.lag < u.hp ? u.hp : v.lag + (u.hp - v.lag) * 0.07; const lag = Math.min(1, v.lag / u.maxHp);
    if (f < 0.999 || ui.selected.has(u.id) || u.team !== 0) { // canı tam olan ve seçilmemiş askerin çubuğu gizlenir, ekran sadeleşir
      ctx.fillStyle = 'rgba(16,10,20,.85)'; ctx.beginPath(); ctx.roundRect(s.x - hw - 1.3 * z, top - 1.3 * z, hw * 2 + 2.6 * z, h + 2.6 * z, 3 * z); ctx.fill();
      if (lag > f + 0.005) { ctx.fillStyle = friend(g, u.team, 0) ? '#fff' : '#ff9d1f'; ctx.fillRect(s.x - hw, top, hw * 2 * lag, h); } // yeni kaybedilen can beyaz (düşmanda turuncu) kalıp erir
      const c = canRengi(g, u.team, f); ctx.fillStyle = c[1]; ctx.fillRect(s.x - hw, top, hw * 2 * f, h); ctx.fillStyle = c[0]; ctx.fillRect(s.x - hw, top, hw * 2 * f, h * 0.5);
    }
    for (let k = 1; k < u.lvl; k++) star(ctx, s.x + (k - u.lvl / 2) * 10 * z, top - 6 * z, 5.2 * z); // seviye yıldızları
    if (u.reis) { drawIcon(ctx, 'tac', s.x, top - 22 * z, 26 * z); } // düşman komutanı
    if (u.team === 0 && u.stance === 'sav') sheathBadge(ctx, s.x - hw - 9 * z, top + 1 * z, z);
    if (u.resting) { const k = (T * 0.8 + u.id * 0.3) % 1; ctx.globalAlpha = 1 - k; ctx.fillStyle = '#35c759'; const y = s.y - (40 + k * 22) * z, x = s.x + 14 * z; ctx.fillRect(x - 4 * z, y - 1.3 * z, 8 * z, 2.6 * z); ctx.fillRect(x - 1.3 * z, y - 4 * z, 2.6 * z, 8 * z); ctx.globalAlpha = 1; }
  }

  // yetenek hedefleme önizlemesi: seçilen alan (elips) ve simge
  if (ui.aimSkill && ui.aim) {
    const S = CFG.skills[ui.aimSkill], c = toScreen(cam, ui.aim.x, ui.aim.y);
    ctx.fillStyle = S.renk + '33'; ctx.strokeStyle = S.renk; ctx.lineWidth = 3; ctx.setLineDash([10, 6]);
    ctx.beginPath(); ctx.ellipse(c.x, c.y, ringRx(S.radius, z), ringRy(S.radius, z), 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.setLineDash([]);
    drawIcon(ctx, ui.aimSkill, c.x, c.y, 46 * z);
  }

  // sürükleyerek gönderme oku
  if (ui.arrow) {
    const a = ui.arrow, ang = Math.atan2(a.y1 - a.y0, a.x1 - a.x0);
    ctx.strokeStyle = '#ffd24a'; ctx.fillStyle = '#ffd24a'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(a.x0, a.y0); ctx.lineTo(a.x1, a.y1); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(a.x1, a.y1); ctx.lineTo(a.x1 - 16 * Math.cos(ang - 0.45), a.y1 - 16 * Math.sin(ang - 0.45)); ctx.lineTo(a.x1 - 16 * Math.cos(ang + 0.45), a.y1 - 16 * Math.sin(ang + 0.45)); ctx.closePath(); ctx.fill();
    ctx.lineCap = 'butt';
  }

  // kutu seçimi
  if (ui.box) {
    ctx.fillStyle = 'rgba(255,255,255,.15)'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5;
    const b = ui.box; ctx.fillRect(b.x, b.y, b.w, b.h); ctx.strokeRect(b.x, b.y, b.w, b.h);
  }

  // mini harita
  const m = minimap(cam, F), mp = m.to, N = F.n;
  ctx.fillStyle = 'rgba(10,26,51,.82)'; ctx.beginPath(); ctx.roundRect(m.x, m.y, m.w, m.h, 12); ctx.fill(); ctx.strokeStyle = 'rgba(255,210,74,.75)'; ctx.lineWidth = 1.5; ctx.stroke();
  const shape = F.poly.map(p => mp(...p)); poly(ctx, shape, CFG.fog.enabled ? '#181818' : '#444', null);
  if (CFG.fog.enabled) {
    const w = TW * m.k + 0.6, h = TH * m.k + 0.6; ctx.save(); ctx.beginPath(); shape.forEach(p => ctx.lineTo(p.x, p.y)); ctx.clip();
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (V.seen[i * N + j] && land.tiles[i * N + j]) { const q = mp(i + 0.5, j + 0.5); ctx.fillStyle = land.tiles[i * N + j]; ctx.fillRect(q.x - w / 2, q.y - h / 2, w, h); }
    ctx.restore();
  }
  for (const p of g.points) { if (!isSeen(V, p.x, p.y)) continue; const q = mp(p.x, p.y); const r = p.kind === 'saray' ? 4 : p.base || p.kind === 'kisla' ? 2.8 : 2; if (r > 2) { ctx.fillStyle = p.kind === 'saray' ? '#ffd24a' : '#0a1730'; ctx.fillRect(q.x - r - 1, q.y - r - 1, r * 2 + 2, r * 2 + 2); } ctx.fillStyle = teamColor(ownerOf(p)); ctx.fillRect(q.x - r, q.y - r, r * 2, r * 2); }
  if (ui.alarm) { const b = g.points.find(p => p.base && p.team === ui.alarm.team), q = mp(b.x, b.y), k = (performance.now() / 700) % 1; ctx.strokeStyle = `rgba(255,60,50,${1 - k})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(q.x, q.y, 4 + 14 * k, 0, 7); ctx.stroke(); } // üs saldırı altında
  for (const u of g.units) { if (u.team !== 0 && !isVisible(V, u.x, u.y)) continue; const q = mp(u.x, u.y); ctx.fillStyle = u.team === 0 ? '#8df04a' : friend(g, u.team, 0) ? '#7fd4ff' : teamColor(u.team); ctx.fillRect(q.x - 1, q.y - 1, 2.5, 2.5); }
  const vc = fromWorld(cam.x, cam.y), q = mp(vc.i, vc.j);
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.strokeRect(q.x - 18, q.y - 10, 36, 20);
}

// Savunma modundaki askerin can çubuğu yanında küçük kınlı kılıç
function sheathBadge(ctx, x, y, z) {
  ctx.save(); ctx.translate(x, y); ctx.scale(z, z); ctx.lineCap = 'round';
  ctx.fillStyle = '#12325c'; ctx.strokeStyle = '#8fc6ff'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(0, 0, 6.5, 0, 7); ctx.fill(); ctx.stroke();
  ctx.rotate(0.7); ctx.lineWidth = 2.8; ctx.strokeStyle = '#c98a4b'; ctx.beginPath(); ctx.moveTo(0, -0.5); ctx.lineTo(0, 4); ctx.stroke();
  ctx.lineWidth = 1.5; ctx.strokeStyle = '#ffd24a'; ctx.beginPath(); ctx.moveTo(-2.4, -1.6); ctx.lineTo(2.4, -1.6); ctx.moveTo(0, -1.6); ctx.lineTo(0, -4.4); ctx.stroke(); ctx.restore();
}
