// Savaş alanının zemini: her ordunun köşesi kendi iklimindedir, ortada toprak ve çimen karışır.
// Bir kez ayrı bir tuvale çizilir, her karede yalnızca kopyalanır. Tamamen görüntüdür; oynanışa etkisi yoktur.
import { mulberry32 } from './mapgen.js';
import { treeType } from './trees.js';

const S = 2, TW = 64, TH = 32, EDGE = 26, TOP = 80; // S: çözünürlük, TOP: kenardaki ağaçların taşma payı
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
  const bases = g.points.filter(p => p.base), F = g.field, key = F.k + ':' + g.points.map(p => `${p.x},${p.y}`).join() + bases.map(b => `${b.x},${b.y}:${armyOf(b.team)}`).join('|');
  if (made.key !== key) made = { key, ...build(F, g.points, bases.map(b => ({ x: b.x, y: b.y, b: armyOf(b.team) }))) };
  return made;
}
function build(F, points, bases) {
  // rect: dünya koordinatında tuvalin sol üst köşesi ve boyu
  const N = F.n, GROUND = { x: F.land.x, y: F.land.y - TOP, w: F.land.w, h: F.land.h + TOP + EDGE }, c = document.createElement('canvas'); c.width = GROUND.w * S; c.height = GROUND.h * S;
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

  // toprak kesiti: ekranda aşağıya bakan kenarlar, birer karelik dilimler hâlinde
  for (const E of F.edges) if (E.nx + E.ny > 0.01) for (let k = 0, L = Math.ceil(Math.hypot(E.b[0] - E.a[0], E.b[1] - E.a[1])); k < L; k++) {
    const P = f => [E.a[0] + (E.b[0] - E.a[0]) * f, E.a[1] + (E.b[1] - E.a[1]) * f], a = W(...P(k / L)), b = W(...P((k + 1) / L)), m0 = P((k + 0.5) / L), side = E.nx > E.ny, col = colour(m0[0] - E.nx / 2, m0[1] - E.ny / 2);
    for (const [y0, y1, m] of [[0, 9, 0.72], [9, EDGE, 0.45]]) { x.fillStyle = rgb(col, m * (side ? 0.9 : 1)); x.beginPath(); x.moveTo(a[0], a[1] + y0); x.lineTo(b[0], b[1] + y0); x.lineTo(b[0], b[1] + y1); x.lineTo(a[0], a[1] + y1); x.fill(); }
  }
  // renk dokusu (çeyrek kareler, dikiş kalmasın diye biraz taşar)
  const q = 0.25, e = 0.03, tiles = [];
  x.save(); x.beginPath(); F.poly.forEach(p => x.lineTo(...W(...p))); x.clip();
  for (let i = 0; i < N; i += q) for (let j = 0; j < N; j += q) if (F.depth(i + q / 2, j + q / 2) > -q) quad(i, j, q + e, rgb(colour(i + q / 2, j + q / 2)));
  x.restore();
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) tiles.push(F.depth(i + 0.5, j + 0.5) > -0.8 ? rgb(colour(i + 0.5, j + 0.5), 0.62) : null);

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
  for (let k = 0; k < 2.6 * N * N; k++) {
    const i = 0.25 + R() * (N - 0.5), j = 0.25 + R() * (N - 0.5), rimAt = F.depth(i, j); if (rimAt < 0.25) continue;
    const near = Math.min(...points.map(p => Math.hypot(p.x - i, p.y - j)));
    const w = weights(i, j); let r = R(), b = 0; while (b < 4 && (r -= w[b]) > 0) b++;
    const rim = rimAt < 1, kind = R();
    if (near < (kind < 0.09 ? 2.1 : 1.5)) continue;
    if (kind < (rim ? 0.5 : 0.085) && points.some(p => { const f = i + j - p.x - p.y; return f > -0.6 && f < 4.4 && Math.abs(i - j - p.x + p.y) < 2.1; })) continue; // ağaç, noktanın önünü kapatmasın
    const s = 0.8 + R() * 0.45, pick = R(), thin = (k * 0.618) % 1; // sade harita: her on ağaç ve süsten dördü ayıklanır (göller kalır)
    if ((rim || kind >= 0.05) && thin < 0.4) continue;
    list.push({ i, j, b, rim, kind, s, r: pick });
  }
  list.sort((a, b) => a.i + a.j - b.i - b.j);
  const flat = d => !d.rim && d.kind < 0.05; // su, buz, kum dalgası gibi yere yapışık olanlar önce
  const big = d => (d.rim ? d.kind < 0.5 : d.kind < 0.085) && !flat(d) && !(d.b === 4 && d.r >= 0.5); // ağaçlar ayrı çizilir (trees.js), yere yalnızca gölgesi düşer
  for (const d of list.filter(big)) { const [px, py] = W(d.i, d.j); x.fillStyle = 'rgba(0,0,0,.2)'; x.beginPath(); x.ellipse(px + 4, py + 1, 15 * d.s, 5.6 * d.s, 0, 0, 7); x.fill(); }
  for (const d of [...list.filter(flat), ...list.filter(d => !flat(d) && !big(d))]) { x.save(); x.translate(...W(d.i, d.j)); x.scale(d.s, d.s); deco(x, d, flat(d)); x.restore(); }
  const biome = new Uint8Array(N * N); for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const w = weights(i + 0.5, j + 0.5); biome[i * N + j] = w.indexOf(Math.max(...w)); }
  const trees = list.filter(big).map(d => ({ i: d.i, j: d.j, s: d.s * 0.95, type: treeType(d.b, d.r) })), ponds = list.filter(d => flat(d) && (d.b === 0 || d.b === 3)).map(d => ({ i: d.i, j: d.j, s: d.s, b: d.b }));
  return { canvas: c, rect: GROUND, tiles, biome, trees, ponds };
}

function deco(x, { b, rim, kind, r }, flat) {
  const el = (cx, cy, rx, ry, f) => { x.fillStyle = f; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 7); x.fill(); };
  const poly = (f, ...p) => { x.fillStyle = f; x.beginPath(); for (let k = 0; k < p.length; k += 2) x.lineTo(p[k], p[k + 1]); x.fill(); };
  const line = (s, w, ...p) => { x.strokeStyle = s; x.lineWidth = w; x.beginPath(); for (let k = 0; k < p.length; k += 2) k ? x.lineTo(p[k], p[k + 1]) : x.moveTo(p[k], p[k + 1]); x.stroke(); };
  const rock = (a, c) => { el(1, 1, 9, 3.6, 'rgba(0,0,0,.18)'); poly(c, -8, 0, -6, -6, 0, -9, 7, -5, 8, 1, 0, 3); poly(a, -6, -6, 0, -9, 7, -5, 1, -4); };
  const tuft = (...cs) => cs.forEach((c, k) => { const o = (k - 1) * 4; line(c, 1.5, o, 0, o - 2.5, -6); line(c, 1.5, o, 0, o + 0.5, -8); line(c, 1.5, o, 0, o + 3, -5.5); });
  if (flat) {
    if (b === 2 || b === 4 || b === 1) { const c = b === 2 ? 'rgba(176,132,66,.45)' : 'rgba(120,96,56,.28)'; for (const k of [-1, 0, 1]) { x.strokeStyle = c; x.lineWidth = 1.8; x.beginPath(); x.moveTo(-22 + k * 5, k * 7); x.quadraticCurveTo(-8 + k * 5, k * 7 - 6, 4 + k * 5, k * 7); x.quadraticCurveTo(14 + k * 5, k * 7 + 4, 24 + k * 5, k * 7 - 1); x.stroke(); } return; }
    const [a, c, h] = b === 3 ? ['#e9f5fa', '#86bfdc', '#c4e4f1'] : ['#5f8f3a', '#4a9fce', '#9ad4ee']; // buz tutmuş göl / gölcük
    el(0, 0, 34, 15, a); el(0, 0, 30, 12.5, c); el(-6, -3, 14, 3.4, h);
    if (b === 3) line('#f4fbff', 1.2, 2, -8, 7, -1, 3, 4, 12, 8); else { el(12, 4, 4.5, 2.2, '#4c8f35'); el(16, 1, 3.2, 1.6, '#5fa843'); }
    return;
  }
  if (rim ? kind < 0.5 : kind < 0.085) { // büyükler
    rock('#b7ad98', '#857c6a'); // buraya yalnızca orta alanın kayaları düşer
    return;
  }
  if (kind < 0.2) { if (b === 2) rock('#d9a767', '#a8743c'); else if (b === 3) { rock('#a9bac8', '#6f8496'); poly('#f4fafd', -6, -6, 0, -9.4, 7, -5, 3, -6, 0, -4.6, -3, -6.4); } else rock('#b9b7ae', '#85847c'); return; }
  if (b === 0) { tuft('#4c8c30', '#5fa23b', '#4c8c30'); if (r < 0.45) { const c = ['#ff5d5d', '#ffd84a', '#ffffff', '#c58bff'][Math.floor(r * 8.8)]; for (const [px, py] of [[-7, -4], [6, -7], [1, -1]]) { el(px, py, 2.3, 2, c); el(px, py, 0.9, 0.8, '#7a5a12'); } } }
  else if (b === 1) { if (r < 0.7) tuft('#8f7a34', '#a98f42', '#8f7a34'); else for (const k of [0, 1, 2, 3]) el(-8 + k * 5, (k % 2) * 4, 2.4, 1.3, ['#c8622a', '#e0a03a'][k % 2]); }
  else if (b === 2) { if (r < 0.4) tuft('#a98a45', '#bfa055', '#a98a45'); else for (const k of [0, 1, 2]) el(-6 + k * 6, (k % 2) * 3, 1.8, 1.1, '#b98d4e'); }
  else if (b === 3) { if (r < 0.6) { el(0, 1, 12, 4, 'rgba(90,130,160,.28)'); el(0, -1, 11, 4.4, '#eaf4f9'); el(-3, -2.4, 5, 2, '#ffffff'); } else tuft('#7d9aa8', '#8fabb8', '#7d9aa8'); }
  else tuft('#76823a', '#8c9446', '#76823a');
}
