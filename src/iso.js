import { CFG } from './config.js';
import { isVisible, isSeen } from './vision.js';
import { drawSoldier } from './soldiers.js';
import { ground, GROUND } from './ground.js';

const N = CFG.mapSize;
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
  const c = toWorld(N / 2, N / 2);
  const hx = N * TW / 2, hy = N * TH / 2;
  cam.x = Math.max(c.x - hx, Math.min(c.x + hx, cam.x));
  cam.y = Math.max(c.y - hy, Math.min(c.y + hy, cam.y));
  cam.zoom = Math.max(0.5, Math.min(2.5, cam.zoom));
}

export function minimapRect(cam) {
  const w = Math.min(190, cam.w * 0.32), h = w / 2;
  return { x: cam.w - w - 10, y: cam.h - h - 10, w, h };
}

const poly = (ctx, pts, fill, stroke) => {
  ctx.beginPath(); pts.forEach((p, k) => k ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); }
};
const diamond = (cam, i, j, r) => [[i - r, j - r], [i + r, j - r], [i + r, j + r], [i - r, j + r]].map(([a, b]) => toScreen(cam, a, b));
// Nokta amblemleri işlevine göre; metin karakteri değil vektör yol olarak çizilir (bazı cihazlar, özellikle iPhone,
// ♥ gibi karakterleri renkli emoji gibi çizip fillStyle'ı yok sayar; yol her yerde aynı ve istenen renkte görünür).
//   koy   = ekonomi noktası (üretim hızı, kapasite, güç)     orsu = demirci (ek güç)
//   hedef = kule (yakın düşmana ateş eder)                    kale = ana üs
// Delikler (kapı gibi) ters yönlü alt yol olarak çizilir.
function rectPath(ctx, x0, y0, x1, y1, hole) {
  if (hole) { ctx.moveTo(x0, y0); ctx.lineTo(x0, y1); ctx.lineTo(x1, y1); ctx.lineTo(x1, y0); }
  else { ctx.moveTo(x0, y0); ctx.lineTo(x1, y0); ctx.lineTo(x1, y1); ctx.lineTo(x0, y1); }
  ctx.closePath();
}
function emblemPath(ctx, name, u) {
  ctx.beginPath();
  if (name === 'koy') { // ev: çatı + gövde + kapı deliği
    ctx.moveTo(-1.25 * u, -0.05 * u); ctx.lineTo(0, -1.15 * u); ctx.lineTo(1.25 * u, -0.05 * u); ctx.closePath();
    rectPath(ctx, -0.85 * u, -0.05 * u, 0.85 * u, 1.0 * u, false);
    rectPath(ctx, -0.26 * u, 0.4 * u, 0.26 * u, 1.0 * u, true);
  } else if (name === 'orsu') { // örs: yüz + boynuz + gövde + taban
    ctx.moveTo(-1.0 * u, -0.85 * u); ctx.lineTo(1.1 * u, -0.85 * u); ctx.lineTo(1.1 * u, -0.25 * u); ctx.lineTo(-1.0 * u, -0.25 * u); ctx.closePath();
    ctx.moveTo(-1.0 * u, -0.85 * u); ctx.lineTo(-1.55 * u, -0.3 * u); ctx.lineTo(-1.0 * u, -0.25 * u); ctx.closePath();
    ctx.moveTo(-0.45 * u, -0.25 * u); ctx.lineTo(0.55 * u, -0.25 * u); ctx.lineTo(0.8 * u, 0.55 * u); ctx.lineTo(-0.7 * u, 0.55 * u); ctx.closePath();
    rectPath(ctx, -1.05 * u, 0.55 * u, 1.15 * u, 1.0 * u, false);
  } else if (name === 'hedef') { // nişangâh: halka + artı
    ctx.arc(0, 0, 0.95 * u, 0, Math.PI * 2); ctx.moveTo(0.58 * u, 0); ctx.arc(0, 0, 0.58 * u, 0, Math.PI * 2, true);
    rectPath(ctx, -0.13 * u, -1.35 * u, 0.13 * u, 1.35 * u, false); rectPath(ctx, -1.35 * u, -0.13 * u, 1.35 * u, 0.13 * u, false);
  } else { // kale: başlıklı iki kule + siperlikli duvar + kapı deliği
    rectPath(ctx, -1.1 * u, -0.6 * u, -0.5 * u, 1.0 * u, false); rectPath(ctx, 0.5 * u, -0.6 * u, 1.1 * u, 1.0 * u, false);
    rectPath(ctx, -1.3 * u, -1.0 * u, -0.3 * u, -0.6 * u, false); rectPath(ctx, 0.3 * u, -1.0 * u, 1.3 * u, -0.6 * u, false);
    rectPath(ctx, -0.5 * u, -0.1 * u, 0.5 * u, 1.0 * u, false);
    rectPath(ctx, -0.38 * u, -0.38 * u, -0.1 * u, -0.1 * u, false); rectPath(ctx, 0.1 * u, -0.38 * u, 0.38 * u, -0.1 * u, false);
    rectPath(ctx, -0.27 * u, 0.35 * u, 0.27 * u, 1.0 * u, true);
  }
}
function drawEmblem(ctx, name, x, y, u, fill, stroke) {
  ctx.save(); ctx.translate(x, y); emblemPath(ctx, name, u);
  ctx.fillStyle = fill; ctx.fill('nonzero');
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = Math.max(1.5, u * 0.13); ctx.lineJoin = 'round'; ctx.stroke(); }
  ctx.restore();
}
const mixHex = (a, b, t) => {
  const pa = [1, 3, 5].map(i => parseInt(a.slice(i, i + 2), 16)), pb = [1, 3, 5].map(i => parseInt(b.slice(i, i + 2), 16));
  return '#' + pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, '0')).join('');
};
// Köşe -> ordu eşlemesi: oyun başında main.js bildirir (oyuncu hızlı oyunda ordusunu seçebilir)
let seatArmy = [0, 1, 2, 3];
export const setArmies = a => { seatArmy = a; };
export const armyOf = t => seatArmy[t];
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
const facing = new WeakMap(); // birim -> son baktığı yön (yalnızca çizim)

export function render(ctx, cam, g, ui) {
  const z = cam.zoom, V = ui.vision;
  const ownerOf = p => (isVisible(V, p.x, p.y) ? p.owner : (V.known[p.id] ?? -1));
  ctx.clearRect(0, 0, cam.w, cam.h);
  const bg = ctx.createLinearGradient(0, 0, 0, cam.h);
  bg.addColorStop(0, '#1f7ae0'); bg.addColorStop(1, '#06264d');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, cam.w, cam.h);

  // zemin
  const land = ground(g, armyOf);
  ctx.drawImage(land.canvas, (GROUND.x - cam.x) * z + cam.w / 2, (GROUND.y - cam.y) * z + cam.h / 2, GROUND.w * z, GROUND.h * z);

  // noktalar: tarafsız = silik gri; ele geçirilince takımın rengi. Ele geçirme sürerken renk yavaşça geçiş yapar (bar yok).
  const NEUTRAL = '#cdd2d6';
  for (const p of g.points) {
    if (!isSeen(V, p.x, p.y)) continue;
    const own = ownerOf(p), live = isVisible(V, p.x, p.y);
    const capturing = live && p.capTeam >= 0 && p.prog > 0;
    const baseCol = own < 0 ? NEUTRAL : teamColor(own);
    const tile = capturing ? mixHex(baseCol, teamColor(p.capTeam), p.prog) : baseCol;
    const r = p.base ? 1.1 : 0.8;
    poly(ctx, diamond(cam, p.x, p.y, r + 0.2).map(q => ({ x: q.x, y: q.y + 5 * z })), '#5d5648', null); // taş kaide
    poly(ctx, diamond(cam, p.x, p.y, r + 0.2), '#a39a86', null);
    poly(ctx, diamond(cam, p.x, p.y, r), tile, null);
    const s = toScreen(cam, p.x, p.y);
    if (capturing) { // ele geçirme halkası: dolan kısım ele geçirenin rengi; içeride iki taraf da varsa yanıp söner
      const R = CFG.capture.radius, inside = new Set(g.units.filter(u => Math.hypot(u.x - p.x, u.y - p.y) <= R).map(u => u.team)).size > 1;
      ctx.lineCap = 'butt'; ctx.globalAlpha = inside ? 0.55 + 0.45 * Math.sin(ui.time * 10) : 1;
      for (const [w, c, f] of [[8, 'rgba(20,14,8,.55)', 1], [5, '#fff', p.prog], [3.4, teamColor(p.capTeam), p.prog]]) { ctx.lineWidth = w * z; ctx.strokeStyle = c; ctx.beginPath(); ctx.ellipse(s.x, s.y, ringRx(R, z), ringRy(R, z), 0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * f); ctx.stroke(); }
      ctx.globalAlpha = 1;
    }
    if (p.kind === 'kule') { // kule gövdesi (sahibinin rengi)
      ctx.fillStyle = tile === NEUTRAL ? '#9aa2a8' : tile; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect(s.x - 8 * z, s.y - 40 * z, 16 * z, 38 * z, 3 * z); ctx.fill(); ctx.stroke();
      ctx.fillRect(s.x - 11 * z, s.y - 46 * z, 22 * z, 7 * z);
    }
    { // amblem: işlevine göre; ele geçirilmişse açık (beyaz) ve koyu kenarlıklı, tarafsızda silik
      const coloured = own >= 0 || (capturing && p.prog > 0.5);
      const name = p.base ? 'kale' : p.kind === 'demirci' ? 'orsu' : p.kind === 'kule' ? 'hedef' : 'koy';
      const u = (p.base ? 13 : 11) * z, dy = p.kind === 'kule' ? 4 * z : 0;
      drawEmblem(ctx, name, s.x, s.y + dy, u, coloured ? '#ffffff' : '#aab1b6', coloured ? 'rgba(15,10,40,.55)' : null);
    }
  }

  // sis: tek bir yol olarak doldurulur (kareler arası çizgi kalmaz)
  if (CFG.fog.enabled) {
    const dark = new Path2D(), dim = new Path2D();
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      if (V.vis[i * N + j]) continue;
      const a = toScreen(cam, i - 0.02, j - 0.02), b = toScreen(cam, i + 1.02, j - 0.02), c = toScreen(cam, i + 1.02, j + 1.02), d = toScreen(cam, i - 0.02, j + 1.02);
      const path = V.seen[i * N + j] ? dim : dark;
      path.moveTo(a.x, a.y); path.lineTo(b.x, b.y); path.lineTo(c.x, c.y); path.lineTo(d.x, d.y); path.closePath();
    }
    ctx.fillStyle = 'rgba(6,18,38,.97)'; ctx.fill(dark);
    ctx.fillStyle = 'rgba(6,18,38,.5)'; ctx.fill(dim);
  }

  // hedef işaretleri
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 6]);
  for (const u of g.units) {
    if (u.team !== 0 || u.tx === null) continue;
    const a = toScreen(cam, u.x, u.y), b = toScreen(cam, u.tx, u.ty), run = u.mode === 'move';
    for (const [w, c] of [[4.5, 'rgba(30,20,10,.45)'], [2.2, run ? '#8fe4ff' : '#ffe678']]) { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
  }
  ctx.setLineDash([]);
  for (const u of g.units) if (u.team === 0 && u.tx !== null) poly(ctx, diamond(cam, u.tx, u.ty, 0.35), null, u.mode === 'move' ? '#6cf' : '#fd5');

  // birimler (arkadan öne sıralı)
  const focus = new Set(g.units.filter(u => u.team === 0 && u.focus).map(u => u.focus)); // oyuncunun seçtiği hedefler
  const us = g.units.filter(u => u.team === 0 || isVisible(V, u.x, u.y)).sort((a, b) => a.x + a.y - (b.x + b.y));
  for (const u of us) {
    const s0 = toScreen(cam, u.x, u.y), col = teamColor(u.team);
    const lunge = u.atk > 0 ? Math.sin(u.atk / 0.25 * Math.PI) * 7 * z : 0; // vuruş atılması
    const ldx = (u.fx - u.fy), ldy = (u.fx + u.fy) / 2, ll = Math.hypot(ldx, ldy) || 1;
    const s = { x: s0.x + ldx / ll * lunge, y: s0.y + ldy / ll * lunge };
    // yön: neredeyse dikey yürürken sağa sola titremesin diye önceki yön korunur (başta harita ortasına bakar)
    const dir = Math.abs(ldx) > 0.2 ? Math.sign(ldx) : facing.get(u) || (u.x > u.y ? -1 : 1); facing.set(u, dir);
    ctx.fillStyle = 'rgba(0,0,0,.25)';
    ctx.beginPath(); ctx.ellipse(s0.x, s0.y, 13 * z, 6 * z, 0, 0, 7); ctx.fill();
    ctx.lineWidth = 2.2 * z; ctx.strokeStyle = col; ctx.beginPath(); ctx.ellipse(s0.x, s0.y, 13 * z, 6 * z, 0, 0, 7); ctx.stroke(); // takım rengi halkası
    if (ui.selected.has(u.id)) { ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.ellipse(s0.x, s0.y, 17 * z, 8 * z, 0, 0, 7); ctx.stroke(); }
    aura(ctx, u, s0, z, ui.time);
    drawSoldier(ctx, { x: s.x, y: s.y, z, army: armyOf(u.team), type: u.type, lvl: u.lvl, id: u.id, dir, back: ldy < -0.3, moving: u.moving, cd: u.cd, t: ui.time });
    const f = Math.max(0, u.hp / u.maxHp);
    const top = s.y - (u.type === 'dev' ? 122 : 71) * z, hw = (u.type === 'dev' ? 24 : 12) * z;
    ctx.fillStyle = '#0006'; ctx.fillRect(s.x - hw, top, hw * 2, 4 * z);
    ctx.fillStyle = f > 0.4 ? '#5bd400' : '#e11'; ctx.fillRect(s.x - hw, top, hw * 2 * f, 4 * z);
    for (let k = 1; k < u.lvl; k++) star(ctx, s.x + (k - u.lvl / 2) * 10 * z, top - 6 * z, 5.2 * z); // seviye yıldızları
    if (u.team === 0 && u.stance === 'sav') sheathBadge(ctx, s.x - hw - 7 * z, top + 1 * z, z);
    if (u.resting) { const k = (ui.time * 0.8 + u.id * 0.3) % 1; ctx.globalAlpha = 1 - k; ctx.fillStyle = '#35c759'; const y = s.y - (40 + k * 22) * z, x = s.x + 14 * z; ctx.fillRect(x - 4 * z, y - 1.3 * z, 8 * z, 2.6 * z); ctx.fillRect(x - 1.3 * z, y - 4 * z, 2.6 * z, 8 * z); ctx.globalAlpha = 1; }
    if (focus.has(u.id)) { ctx.strokeStyle = '#ff3b30'; ctx.lineWidth = 2.5; for (const a of [0, 1, 2, 3]) { ctx.beginPath(); ctx.ellipse(s0.x, s0.y, 21 * z, 10.5 * z, 0, a * 1.571 + ui.time * 2, a * 1.571 + ui.time * 2 + 0.9); ctx.stroke(); } }
  }

  // seçili askerlerin üstünde kırmızı ters üçgen: bütün askerlerden sonra çizilir, kalabalıkta kaybolmaz
  ctx.lineJoin = 'round';
  for (const u of us) if (ui.selected.has(u.id)) {
    const s = toScreen(cam, u.x, u.y), k = Math.max(0.75, z), y = s.y - ((u.type === 'dev' ? 122 : 71) + (u.lvl > 1 ? 15 : 4)) * z - (2 + 1.5 * Math.sin(ui.time * 5)) * k;
    ctx.beginPath(); ctx.moveTo(s.x - 8 * k, y - 12 * k); ctx.lineTo(s.x + 8 * k, y - 12 * k); ctx.lineTo(s.x, y); ctx.closePath();
    ctx.lineWidth = 5 * k; ctx.strokeStyle = '#000'; ctx.stroke(); ctx.fillStyle = '#ff2a2a'; ctx.fill();
  }
  ctx.lineJoin = 'miter';

  if (ui.fx) ui.fx.draw(ctx, cam);

  // yetenek hedefleme önizlemesi: seçilen alan (elips) ve simge
  if (ui.aimSkill && ui.aim) {
    const S = CFG.skills[ui.aimSkill], c = toScreen(cam, ui.aim.x, ui.aim.y);
    ctx.fillStyle = S.renk + '33'; ctx.strokeStyle = S.renk; ctx.lineWidth = 3; ctx.setLineDash([10, 6]);
    ctx.beginPath(); ctx.ellipse(c.x, c.y, ringRx(S.radius, z), ringRy(S.radius, z), 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.setLineDash([]);
    ctx.font = `${26 * z}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.fillText(S.ikon, c.x, c.y);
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
  const m = minimapRect(cam);
  ctx.fillStyle = 'rgba(0,0,0,.7)'; ctx.beginPath(); ctx.roundRect(m.x, m.y, m.w, m.h, 6); ctx.fill();
  const mp = (i, j) => ({ x: m.x + m.w / 2 + (i - j) / N * m.w / 2 * 0.92, y: m.y + m.h / 2 + (i + j - N) / N * m.h / 2 * 0.92 });
  poly(ctx, [mp(0, 0), mp(N, 0), mp(N, N), mp(0, N)], CFG.fog.enabled ? '#181818' : '#444', null);
  if (CFG.fog.enabled) {
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (V.seen[i * N + j]) { const q = mp(i + 0.5, j + 0.5); ctx.fillStyle = land.tiles[i * N + j]; ctx.fillRect(q.x - m.w / N / 2 * 0.92 - 0.3, q.y - m.h / N / 2 * 0.92 - 0.3, m.w / N * 0.92 + 0.6, m.h / N * 0.92 + 0.6); }
  }
  for (const p of g.points) { if (!isSeen(V, p.x, p.y)) continue; const q = mp(p.x, p.y); ctx.fillStyle = teamColor(ownerOf(p)); ctx.fillRect(q.x - 2, q.y - 2, 4, 4); }
  if (ui.alarm) { const b = g.points.find(p => p.base && p.team === 0), q = mp(b.x, b.y), k = (performance.now() / 700) % 1; ctx.strokeStyle = `rgba(255,60,50,${1 - k})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(q.x, q.y, 4 + 14 * k, 0, 7); ctx.stroke(); } // üs saldırı altında
  for (const u of g.units) { if (u.team !== 0 && !isVisible(V, u.x, u.y)) continue; const q = mp(u.x, u.y); ctx.fillStyle = u.team === 0 ? '#ff8a8a' : teamColor(u.team); ctx.fillRect(q.x - 1, q.y - 1, 2.5, 2.5); }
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
