// Savaş alanının zemini: her ordunun köşesi kendi iklimindedir, ortada toprak ve çimen karışır.
// Bir kez ayrı bir tuvale çizilir, her karede yalnızca kopyalanır. Tamamen görüntüdür; oynanışa etkisi yoktur.
import { CFG } from './config.js';
import { mulberry32 } from './mapgen.js';

const N = CFG.mapSize, S = 2, TW = 64, TH = 32, EDGE = 26, TOP = 80; // S: çözünürlük, TOP: kenardaki ağaçların taşma payı
// 0 Yeniçeri: yemyeşil çayır, 1 Haçlı: taşlı güz kırı, 2 Sahrani: kum, 3 Viking: karlı ve buzlu kuzey, 4 orta alan
const COL = [[[104, 168, 62], [138, 194, 84]], [[166, 150, 82], [190, 170, 102]], [[222, 184, 112], [238, 206, 140]], [[158, 192, 210], [198, 222, 232]], [[142, 146, 82], [168, 158, 100]]];

const hash = (x, y, s) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function noise(x, y, s) { // yumuşak gürültü 0..1
  const i = Math.floor(x), j = Math.floor(y), f = x - i, h = y - j, u = f * f * (3 - 2 * f), v = h * h * (3 - 2 * h);
  const a = hash(i, j, s), b = hash(i + 1, j, s), c = hash(i, j + 1, s), d = hash(i + 1, j + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

let made = { key: '' };
export function ground(g, armyOf) {
  const bases = g.points.filter(p => p.base), key = g.points.map(p => `${p.x},${p.y}`).join() + bases.map(b => `${b.x},${b.y}:${armyOf(b.team)}`).join('|');
  if (made.key !== key) made = { key, ...build(g.points, bases.map(b => ({ x: b.x, y: b.y, b: armyOf(b.team) }))) };
  return made;
}
// Dünya koordinatındaki tuvalin sol üst köşesi ve boyu
export const GROUND = { x: -N * TW / 2, y: -TOP, w: N * TW, h: N * TH + TOP + EDGE };

function build(points, bases) {
  const c = document.createElement('canvas'); c.width = GROUND.w * S; c.height = GROUND.h * S;
  const x = c.getContext('2d'); x.scale(S, S); x.translate(-GROUND.x, -GROUND.y); x.lineCap = x.lineJoin = 'round';
  const W = (i, j) => [(i - j) * TW / 2, (i + j) * TH / 2];
  const weights = (i, j) => {
    const w = [0, 0, 0, 0, 1 / 10.2 ** 7], k = (noise(i * 0.35, j * 0.35, 7) - 0.5) * 5;
    for (const b of bases) w[b.b] += 1 / Math.max(1, Math.hypot(b.x - i, b.y - j) + k) ** 7;
    const t = w.reduce((a, b) => a + b); return w.map(v => v / t);
  };
  const colour = (i, j) => {
    const w = weights(i, j), n = noise(i * 0.8, j * 0.8, 3) * 0.75 + hash(i * 8, j * 8, 5) * 0.25;
    return [0, 1, 2].map(k => w.reduce((s, v, b) => s + v * (COL[b][0][k] + (COL[b][1][k] - COL[b][0][k]) * n), 0));
  };
  const rgb = (v, m = 1) => `rgb(${v.map(q => Math.round(q * m)).join()})`;
  const quad = (i, j, r, f) => { x.fillStyle = f; x.beginPath(); [[i, j], [i + r, j], [i + r, j + r], [i, j + r]].forEach(p => x.lineTo(...W(...p))); x.fill(); };

  // toprak kesiti: alt iki kenar
  for (let k = 0; k < N; k++) for (const side of [0, 1]) {
    const a = side ? W(N, k) : W(k, N), b = side ? W(N, k + 1) : W(k + 1, N), col = colour(side ? N - 0.5 : k + 0.5, side ? k + 0.5 : N - 0.5);
    for (const [y0, y1, m] of [[0, 9, 0.72], [9, EDGE, 0.45]]) { x.fillStyle = rgb(col, m * (side ? 0.9 : 1)); x.beginPath(); x.moveTo(a[0], a[1] + y0); x.lineTo(b[0], b[1] + y0); x.lineTo(b[0], b[1] + y1); x.lineTo(a[0], a[1] + y1); x.fill(); }
  }
  // renk dokusu (çeyrek kareler, dikiş kalmasın diye biraz taşar)
  const q = 0.25, e = 0.03, tiles = [];
  for (let i = 0; i < N; i += q) for (let j = 0; j < N; j += q) quad(i, j, Math.min(q + e, N - Math.max(i, j)), rgb(colour(i + q / 2, j + q / 2)));
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) tiles.push(rgb(colour(i + 0.5, j + 0.5), 0.62));

  // patikalar: noktaları en kısa ağla birbirine bağlar
  const inn = [points[0]], out = points.slice(1);
  while (out.length) {
    let m = [1e9]; for (const a of inn) for (const b of out) { const d = Math.hypot(a.x - b.x, a.y - b.y); if (d < m[0]) m = [d, a, b]; }
    const [, a, b] = m; inn.push(b); out.splice(out.indexOf(b), 1);
    const h = (hash(a.x * 9, b.y * 9, 1) - 0.5) * 2.4, p0 = W(a.x, a.y), p1 = W(b.x, b.y), pm = W((a.x + b.x) / 2 + h, (a.y + b.y) / 2 + h);
    for (const [w, s] of [[23, 'rgba(110,78,42,.16)'], [15, 'rgba(150,112,66,.30)'], [7, 'rgba(196,158,104,.28)']]) { x.strokeStyle = s; x.lineWidth = w; x.beginPath(); x.moveTo(...p0); x.quadraticCurveTo(...pm, ...p1); x.stroke(); }
  }

  // süsler: arkadan öne; büyükler yalnızca harita kenarında, noktaların dibi boş kalır
  const R = mulberry32(Math.round(points.reduce((s, p) => s + p.x * 31 + p.y * 17, 0))), list = [];
  for (let k = 0; k < 1500; k++) {
    const i = 0.25 + R() * (N - 0.5), j = 0.25 + R() * (N - 0.5), near = Math.min(...points.map(p => Math.hypot(p.x - i, p.y - j)));
    const w = weights(i, j); let r = R(), b = 0; while (b < 4 && (r -= w[b]) > 0) b++;
    const rim = Math.min(i, j, N - i, N - j) < 1, kind = R();
    if (near < (kind < 0.09 ? 2.1 : 1.5)) continue;
    list.push({ i, j, b, rim, kind, s: 0.8 + R() * 0.45, r: R() });
  }
  list.sort((a, b) => a.i + a.j - b.i - b.j);
  const flat = d => !d.rim && d.kind < 0.05; // su, buz, kum dalgası gibi yere yapışık olanlar önce
  for (const d of [...list.filter(flat), ...list.filter(d => !flat(d))]) { x.save(); x.translate(...W(d.i, d.j)); x.scale(d.s, d.s); deco(x, d, flat(d)); x.restore(); }
  return { canvas: c, tiles };
}

function deco(x, { b, rim, kind, r }, flat) {
  const el = (cx, cy, rx, ry, f) => { x.fillStyle = f; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 7); x.fill(); };
  const poly = (f, ...p) => { x.fillStyle = f; x.beginPath(); for (let k = 0; k < p.length; k += 2) x.lineTo(p[k], p[k + 1]); x.fill(); };
  const line = (s, w, ...p) => { x.strokeStyle = s; x.lineWidth = w; x.beginPath(); for (let k = 0; k < p.length; k += 2) k ? x.lineTo(p[k], p[k + 1]) : x.moveTo(p[k], p[k + 1]); x.stroke(); };
  const rock = (a, c) => { el(1, 1, 9, 3.6, 'rgba(0,0,0,.18)'); poly(c, -8, 0, -6, -6, 0, -9, 7, -5, 8, 1, 0, 3); poly(a, -6, -6, 0, -9, 7, -5, 1, -4); };
  const tuft = (...cs) => cs.forEach((c, k) => { const o = (k - 1) * 4; line(c, 1.5, o, 0, o - 2.5, -6); line(c, 1.5, o, 0, o + 0.5, -8); line(c, 1.5, o, 0, o + 3, -5.5); });
  const tree = (a, c, h) => { el(0, 0, 13, 5, 'rgba(0,0,0,.22)'); line('#6b4426', 4.5, 0, 0, 0, -16); el(0, -25, 14, 13, c); el(-3, -29, 9, 8, a); el(4, -22, 5, 4, h); };
  if (flat) {
    if (b === 2 || b === 4 || b === 1) { const c = b === 2 ? 'rgba(176,132,66,.45)' : 'rgba(120,96,56,.28)'; for (const k of [-1, 0, 1]) { x.strokeStyle = c; x.lineWidth = 1.8; x.beginPath(); x.moveTo(-22 + k * 5, k * 7); x.quadraticCurveTo(-8 + k * 5, k * 7 - 6, 4 + k * 5, k * 7); x.quadraticCurveTo(14 + k * 5, k * 7 + 4, 24 + k * 5, k * 7 - 1); x.stroke(); } return; }
    const [a, c, h] = b === 3 ? ['#e9f5fa', '#86bfdc', '#c4e4f1'] : ['#5f8f3a', '#4a9fce', '#9ad4ee']; // buz tutmuş göl / gölcük
    el(0, 0, 34, 15, a); el(0, 0, 30, 12.5, c); el(-6, -3, 14, 3.4, h);
    if (b === 3) line('#f4fbff', 1.2, 2, -8, 7, -1, 3, 4, 12, 8); else { el(12, 4, 4.5, 2.2, '#4c8f35'); el(16, 1, 3.2, 1.6, '#5fa843'); }
    return;
  }
  if (rim ? kind < 0.5 : kind < 0.085) { // büyükler
    if (b === 2) { // palmiye ya da kaktüs
      if (r < 0.5) { el(0, 0, 12, 4.5, 'rgba(0,0,0,.2)'); x.strokeStyle = '#8c6239'; x.lineWidth = 4.5; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(3, -18, -2, -34); x.stroke(); for (const [px, py] of [[-20, -30], [-15, -44], [2, -50], [16, -42], [17, -28]]) { x.strokeStyle = '#4e8f3a'; x.lineWidth = 4; x.beginPath(); x.moveTo(-2, -34); x.quadraticCurveTo((px - 2) / 2, py - 5, px, py); x.stroke(); } el(-2, -33, 3, 3, '#7a4a22'); }
      else { el(0, 0, 9, 3.6, 'rgba(0,0,0,.2)'); line('#3f7d3c', 7, 0, -1, 0, -24); line('#3f7d3c', 4.5, 0, -10, -8, -11, -8, -19); line('#3f7d3c', 4.5, 0, -14, 8, -15, 8, -22); line('#6fae5c', 1.4, -1, -3, -1, -23); }
    } else if (b === 3) { // karlı çam
      el(0, 0, 13, 5, 'rgba(30,60,90,.25)'); line('#5a4030', 4, 0, 0, 0, -8);
      for (const [y, w] of [[-6, 14], [-17, 11], [-28, 8]]) { poly('#2f6a5e', -w, y, 0, y - 18, w, y); poly('#eef7fb', -w * 0.55, y - 8, 0, y - 18, w * 0.55, y - 8, w * 0.2, y - 6, -w * 0.1, y - 9); }
    } else if (b === 1) tree('#e09a3c', '#b8652a', '#f0bd5a'); // güz ağacı
    else if (b === 0) tree('#6fb545', '#3f8431', '#9ad05f');
    else if (r < 0.5) tree('#8fae4a', '#64863a', '#b4c866'); else rock('#b7ad98', '#857c6a');
    return;
  }
  if (kind < 0.2) { if (b === 2) rock('#d9a767', '#a8743c'); else if (b === 3) { rock('#a9bac8', '#6f8496'); poly('#f4fafd', -6, -6, 0, -9.4, 7, -5, 3, -6, 0, -4.6, -3, -6.4); } else rock('#b9b7ae', '#85847c'); return; }
  if (b === 0) { tuft('#4c8c30', '#5fa23b', '#4c8c30'); if (r < 0.45) { const c = ['#ff5d5d', '#ffd84a', '#ffffff', '#c58bff'][Math.floor(r * 8.8)]; for (const [px, py] of [[-7, -4], [6, -7], [1, -1]]) { el(px, py, 2.3, 2, c); el(px, py, 0.9, 0.8, '#7a5a12'); } } }
  else if (b === 1) { if (r < 0.7) tuft('#8f7a34', '#a98f42', '#8f7a34'); else for (const k of [0, 1, 2, 3]) el(-8 + k * 5, (k % 2) * 4, 2.4, 1.3, ['#c8622a', '#e0a03a'][k % 2]); }
  else if (b === 2) { if (r < 0.4) tuft('#a98a45', '#bfa055', '#a98a45'); else for (const k of [0, 1, 2]) el(-6 + k * 6, (k % 2) * 3, 1.8, 1.1, '#b98d4e'); }
  else if (b === 3) { if (r < 0.6) { el(0, 1, 12, 4, 'rgba(90,130,160,.28)'); el(0, -1, 11, 4.4, '#eaf4f9'); el(-3, -2.4, 5, 2, '#ffffff'); } else tuft('#7d9aa8', '#8fabb8', '#7d9aa8'); }
  else tuft('#76823a', '#8c9446', '#76823a');
}
