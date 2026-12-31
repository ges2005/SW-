// Credits sahnelerinin ortak araçları. Her sahne saf bir işlevdir: ciz(c, t, A) → t saniyesindeki kare.
import { drawSoldier, BIYIK } from '/src/soldiers.js';
import { drawFlag, markOf } from '/src/banner.js';
import { CFG } from '/src/config.js';
export const W = 390, H = 844, L = 19.55, SON = 39.1, INK = '#1c1522', ALTIN = '#ffd24a', TAU = Math.PI * 2;
export const kis = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const ara = (t, a, b) => kis((t - a) / (b - a));
export const mix = (a, b, p) => a + (b - a) * p;
export const yum = v => v * v * (3 - 2 * v);
export const cik = v => 1 - (1 - v) ** 3;
export const gir = v => v ** 3;
export const geri = v => 1 + 2.9 * (v - 1) ** 3 + 1.9 * (v - 1) ** 2;       // hedefi biraz aşıp oturur
export const yay = v => (v <= 0 ? 0 : v >= 1 ? 1 : 1 - Math.pow(2, -9 * v) * Math.cos(v * 17)); // zıp zıp oturur
export const ic = (t, a, b) => t >= a && t < b;
const rnd = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export { rnd };

// b: bıyık yeri [x, y, genişlik, açı°]; g: genel bakış, y: yakın bakış [cx, cy, görünen genişlik]
export const FOTO = {
  cay: { g: [1165, 576, 960], y: [1165, 420, 620], b: [1165, 508, 262, 1] },
  ok: { g: [556, 1080, 1130], y: [548, 1010, 900], b: [550, 1222, 390, 1] },
  araba: { g: [620, 1090, 1120], y: [585, 1000, 680], b: [597, 1130, 230, 4] },
  silah: { g: [590, 700, 1190], y: [587, 850, 330], b: [590, 873, 70, -1] },
  kubbe: { g: [905, 450, 770], y: [900, 500, 560], b: [919, 614, 190, -10] },
  divan: { g: [1010, 1000, 1340], y: [1010, 780, 760], b: [1155, 753, 92, 2], b2: [793, 786, 92, 2], h1: [512, 735, 120, 14], h2: [1441, 836, 130, -1] },
};
const KUTU = [1040, 494, 250, 93], YAMA = [1024, 470, 276, 155];

export const yol = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
export function yazi(c, s, x, y, b, o = {}) {
  c.save(); c.translate(x, y); if (o.don) c.rotate(o.don); if (o.olc !== undefined) c.scale(o.olc, o.olc); if (o.sil !== undefined) c.globalAlpha *= o.sil;
  c.font = `800 ${b}px 'Baloo 2', sans-serif`; c.textAlign = o.yer || 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  const en = c.measureText(s).width; if (o.en && en > o.en) c.scale(o.en / en, o.en / en);
  if (o.kenar !== 0) { c.strokeStyle = o.kenarRenk || INK; c.lineWidth = o.kenar || Math.max(3, b * 0.2); c.strokeText(s, 0, 0); }
  c.fillStyle = o.renk || '#fff'; c.fillText(s, 0, 0); c.restore();
}
// Fotoğraf: (x, y) ortalı w×h pencere. u: 0 genel … 1 yakın bakış. ust(): fotoğraf koordinatında üst çizimler
export function bakis(k, w, h, u = 0, kay = [0, 0]) {
  const f = FOTO[k], a = f.g, b = f.y, vw = Math.exp(mix(Math.log(a[2]), Math.log(b[2]), u)), q = a[2] === b[2] ? u : (vw - a[2]) / (b[2] - a[2]), im = A_.foto[k], s = w / vw, vh = h / s;
  return { s, cx: kis(mix(a[0], b[0], q) + kay[0], vw / 2, im.width - vw / 2), cy: kis(mix(a[1], b[1], q) + kay[1], vh / 2, im.height - vh / 2) };
}
let A_ = null; export const kur = A => { A_ = A; };
export function foto(c, k, w, h, u, ust, o = {}) {
  const v = bakis(k, w, h, u, o.kay); c.save(); yol(c, -w / 2, -h / 2, w, h, o.r ?? 14); c.clip(); c.scale(v.s, v.s); c.translate(-v.cx, -v.cy); c.drawImage(A_.foto[k], 0, 0);
  if (ust) ust(c); c.restore(); return (px, py) => [(px - v.cx) * v.s, (py - v.cy) * v.s];
}
// Altın çerçeveli kart
export function cerceve(c, w, h, r = 18, ic1 = ALTIN, ic2 = '#b7791f') {
  c.save(); c.shadowColor = '#0008'; c.shadowBlur = 24; c.shadowOffsetY = 10; yol(c, -w / 2 - 11, -h / 2 - 11, w + 22, h + 22, r + 8); c.fillStyle = INK; c.fill(); c.restore();
  const g = c.createLinearGradient(0, -h / 2, 0, h / 2); g.addColorStop(0, '#ffe9a0'); g.addColorStop(0.5, ic1); g.addColorStop(1, ic2); yol(c, -w / 2 - 8, -h / 2 - 8, w + 16, h + 16, r + 6); c.fillStyle = g; c.fill(); yol(c, -w / 2 - 2.5, -h / 2 - 2.5, w + 5, h + 5, r); c.fillStyle = INK; c.fill();
}
const YARI = [0, 14, 13, 9, 10, 8.4, 14.4];
// Oyundaki bıyık biçimleri (Görünüm sekmesi). w: genişlik, p: ne kadarı çizildi, kenar: çıkartma kenarı
export function biyik(c, i, w, o = {}) {
  const s = w / (2 * YARI[i]), p = o.p ?? 1, y = new Path2D(BIYIK[i].d); if (p <= 0) return; c.save(); c.scale(s, s);
  if (p < 1) { c.beginPath(); c.rect(-YARI[i] - 2, -12, (2 * YARI[i] + 4) * p, 30); c.clip(); }
  c.lineJoin = 'round'; if (o.kenar) { c.strokeStyle = '#fff'; c.lineWidth = o.kenar; c.stroke(y); }
  c.fillStyle = o.renk || '#140d0c'; c.fill(y); if (!o.duz) { c.strokeStyle = '#050304'; c.lineWidth = 0.5; c.stroke(y); }
  c.clip(y); c.strokeStyle = o.tel || '#5b4238'; c.lineWidth = 0.28; c.beginPath(); for (let k = 1; k < 12; k++) for (const d of [-1, 1]) { const x = d * k * 1.15; c.moveTo(x, -4 + k * 0.12); c.quadraticCurveTo(x + d * 1.4, 0.5, x + d * 1.1, 5); } c.stroke(); c.restore();
}
export const yuzde = (c, b, f) => { c.save(); c.translate(b[0], b[1]); c.rotate(b[3] * Math.PI / 180); f(b[2]); c.restore(); };
export const yama = (c, sil = 1) => { c.save(); c.globalAlpha *= sil; c.drawImage(A_.yama, ...YAMA); c.restore(); };
// Gerçek bıyık (çaylı fotoğraftan): genişliği w olacak biçimde ortalı
export const hakiki = (c, w) => c.drawImage(A_.biyik, -w / 2, -w * KUTU[3] / KUTU[2] / 2, w, w * KUTU[3] / KUTU[2]);
export const HK = [KUTU[0] + KUTU[2] / 2, KUTU[1] + KUTU[3] / 2, KUTU[2], 0];

export function asker(c, a, x, y, z, t, o = {}) {
  c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(x, y, 14 * z, 5 * z, 0, 0, TAU); c.fill();
  drawSoldier(c, { x, y: y - (o.zip || 0), z, army: a, type: o.type || 'piyon', lvl: o.lvl || 1, id: o.id || a + 1, dir: o.dir || 1, back: false, moving: !!o.kos, cd: 0, t, look: o.look || null, cheer: o.cheer || 0 });
}
export const sancak = (c, x, y, l, z, t, a) => drawFlag(c, x, y, l, z, t, CFG.armies[a].color, markOf(a, null));
export function balon(c, x, y, s, o = {}) {
  const p = yay(kis((o.t ?? 1) / 0.45)); if (p <= 0) return; const b = o.b || 19, A = o.alt ? 1 : 0, l = s.split('\n'); c.save(); c.translate(x, y); c.scale(p, p); c.font = `800 ${b}px 'Baloo 2', sans-serif`;
  const w = Math.max(...l.map(q => c.measureText(q).width)) + 26, h = l.length * b * 1.12 + 16, d = o.dx || 0, sx = o.sol ? -w * 0.2 : o.sag ? -w * 0.8 : -w / 2; // kuyruk (0,0)'da
  const Y = A ? 16 : -h - 16, K = A ? 18 : -18; c.beginPath(); c.roundRect(sx, Y, w, h, 15); c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 5; c.stroke(); c.beginPath(); c.moveTo(-9 + d, K); c.lineTo(0, 0); c.lineTo(10 + d, K); c.closePath(); c.stroke(); c.fill(); c.beginPath(); c.roundRect(sx, Y, w, h, 15); c.fill();
  l.forEach((q, i) => yazi(c, q, sx + w / 2, Y + 8 + b * 0.6 + i * b * 1.12, b, { renk: INK, kenar: 0 })); c.restore();
}
export function patla(c, x, y, s, t, o = {}) { // çizgi roman patlaması
  const sure = o.sure || 0.75; if (t < 0 || t > sure) return; const p = yay(kis(t / 0.3)), b = o.b || 40, son = 1 - ara(t, sure - 0.15, sure); c.save(); c.translate(x, y); c.rotate(o.don ?? -0.12); c.scale(p * (0.7 + 0.3 * son), p * (0.7 + 0.3 * son)); c.globalAlpha = son;
  c.font = `800 ${b}px 'Baloo 2', sans-serif`; const w = c.measureText(s).width / 2 + b * 0.75, h = b * 1.15; c.beginPath(); for (let i = 0; i < 28; i++) { const a = i / 28 * TAU, r = i % 2 ? 0.74 : 1 + 0.16 * rnd(i); c.lineTo(Math.cos(a) * w * r, Math.sin(a) * h * r); } c.closePath(); c.fillStyle = o.renk || ALTIN; c.strokeStyle = INK; c.lineWidth = 5; c.lineJoin = 'round'; c.stroke(); c.fill();
  yazi(c, s, 0, 2, b, { renk: o.yazi || '#fff' }); c.restore();
}
export function toz(c, x, y, t, o = {}) { if (t < 0 || t > 0.6) return; const p = t / 0.6; c.save(); c.globalAlpha *= 1 - p; c.fillStyle = o.renk || '#fff'; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.4, r = (o.r || 46) * cik(p) * (0.7 + 0.5 * rnd(i)); c.beginPath(); c.arc(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.7, (o.r || 46) * 0.26 * (1 - p * 0.5), 0, TAU); c.fill(); } c.restore(); }
export function pirilti(c, x, y, r, t, n = 5) { for (let i = 0; i < n; i++) { const q = (t * 1.3 + rnd(i + 3)) % 1, a = rnd(i) * TAU, s = Math.sin(q * Math.PI) * r * 0.24; c.save(); c.translate(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.55); c.rotate(q); c.fillStyle = '#fff6c4'; c.strokeStyle = '#c98a10'; c.lineWidth = 1; c.beginPath(); for (let k = 0; k < 8; k++) { const e = k * TAU / 8, m = k % 2 ? 0.3 : 1; c.lineTo(Math.cos(e) * s * m, Math.sin(e) * s * m); } c.closePath(); c.fill(); c.stroke(); c.restore(); } }
// Bacaklı gözlü bıyık
export function kacak(c, x, y, w, t, o = {}) {
  c.save(); c.translate(x, y); if (o.dir === -1) c.scale(-1, 1); if (o.don) c.rotate(o.don); const l = o.bacak ?? 1, f = o.kos ? t * 21 : 0, zip = o.kos ? Math.abs(Math.sin(f)) * w * 0.07 : Math.sin(t * 5) * w * 0.012; c.lineCap = 'round';
  if (l > 0) for (const d of [-1, 1]) { const a = o.kos ? Math.sin(f + (d > 0 ? Math.PI : 0)) : d * 0.14, y0 = w * 0.02 - zip, by = w * 0.4 * l, kx = d * w * 0.13 + a * w * 0.17, ky = y0 + by - (o.kos ? Math.max(0, Math.cos(f + (d > 0 ? Math.PI : 0))) * w * 0.12 : 0); c.strokeStyle = INK; c.lineWidth = w * 0.045; c.beginPath(); c.moveTo(d * w * 0.13, y0); c.quadraticCurveTo(d * w * 0.13 + a * w * 0.04 + w * 0.05, (y0 + ky) / 2, kx, ky); c.stroke(); c.fillStyle = '#c8202f'; c.lineWidth = w * 0.02; c.beginPath(); c.ellipse(kx + w * 0.045, ky, w * 0.095, w * 0.05, 0, 0, TAU); c.fill(); c.stroke(); }
  c.translate(0, -zip); c.save(); if (o.kos) c.rotate(Math.sin(f) * 0.05); hakiki(c, w); c.restore();
  const g = o.goz ?? 1; if (g > 0) for (const d of [-1, 1]) { const ex = d * w * 0.115 + w * 0.02, ey = -w * 0.25; c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = w * 0.025; c.beginPath(); c.ellipse(ex, ey, w * 0.1, w * 0.13 * g, 0, 0, TAU); c.fill(); c.stroke(); c.save(); c.clip(); c.fillStyle = INK; c.beginPath(); c.arc(ex + w * (o.bak ?? 0.03), ey + w * (o.bakY ?? 0.01), w * (o.sok ? 0.03 : 0.048), 0, TAU); c.fill(); c.restore(); if (o.kizgin) { c.lineWidth = w * 0.03; c.beginPath(); c.moveTo(ex - w * 0.09, ey - w * (d > 0 ? 0.12 : 0.19)); c.lineTo(ex + w * 0.09, ey - w * (d > 0 ? 0.19 : 0.12)); c.stroke(); } }
  c.restore();
}
export function makas(c, x, y, s, ac, don) { // ac: ağız açıklığı (radyan)
  c.save(); c.translate(x, y); c.rotate(don); c.scale(s, s); c.lineJoin = 'round'; c.strokeStyle = INK;
  for (const d of [-1, 1]) { c.save(); c.rotate(d * ac); c.fillStyle = d > 0 ? '#dfe7ef' : '#b9c4d0'; c.lineWidth = 3; c.beginPath(); c.moveTo(-3, 8); c.lineTo(-5 * d - 2, -8); c.quadraticCurveTo(-5 * d, -46, 0, -66); c.quadraticCurveTo(5 * d + 1, -40, 5, 8); c.closePath(); c.fill(); c.stroke(); c.strokeStyle = INK; c.lineWidth = 13; c.beginPath(); c.moveTo(0, 6); c.lineTo(-d * 7, 26); c.stroke(); c.lineWidth = 14; c.beginPath(); c.ellipse(-d * 13, 42, 11, 15, d * 0.3, 0, TAU); c.stroke(); c.strokeStyle = '#d8322f'; c.lineWidth = 8; c.beginPath(); c.moveTo(0, 6); c.lineTo(-d * 7, 26); c.stroke(); c.beginPath(); c.ellipse(-d * 13, 42, 11, 15, d * 0.3, 0, TAU); c.stroke(); c.strokeStyle = INK; c.restore(); }
  c.fillStyle = ALTIN; c.lineWidth = 2.5; c.beginPath(); c.arc(0, 2, 5, 0, TAU); c.fill(); c.stroke(); c.restore();
}
export function terlik(c, x, y, s, don) { c.save(); c.translate(x, y); c.rotate(don); c.scale(s, s); c.strokeStyle = INK; c.lineWidth = 4; c.lineJoin = 'round'; c.beginPath(); c.moveTo(-14, -44); c.bezierCurveTo(-26, -20, -16, 4, -17, 26); c.bezierCurveTo(-16, 52, 16, 52, 17, 26); c.bezierCurveTo(16, 4, 26, -20, 16, -44); c.bezierCurveTo(10, -58, -8, -58, -14, -44); c.closePath(); c.fillStyle = '#e8c48a'; c.fill(); c.stroke(); c.fillStyle = '#2f6fd6'; c.beginPath(); c.moveTo(-24, -26); c.quadraticCurveTo(0, -58, 24, -26); c.lineTo(20, -2); c.quadraticCurveTo(0, -26, -20, -2); c.closePath(); c.fill(); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.moveTo(-19, -18); c.quadraticCurveTo(0, -44, 19, -18); c.stroke(); c.restore(); }
export function logo(c, x, y, b, o = {}) { c.save(); c.translate(x, y); c.scale(o.olc ?? 1, o.olc ?? 1); c.font = `800 ${b}px 'Baloo 2', sans-serif`; const a = c.measureText('BIYIK').width, d = c.measureText('LORD').width, g = b * 0.2, w = a + d + g; yazi(c, 'BIYIK', -w / 2, 0, b, { yer: 'left' }); yazi(c, 'LORD', -w / 2 + a + g, 0, b, { yer: 'left', renk: ALTIN }); c.restore(); }
export const video = (c, x, y, w, h, r = 6) => { c.save(); yol(c, x, y, w, h, r); c.clip(); const s = Math.max(w / 848, h / 480); c.drawImage(A_.video, x + w / 2 - 424 * s, y + h / 2 - 240 * s, 848 * s, 480 * s); c.restore(); };
export async function yukle(url) { const im = i => new Promise((r, x) => { const q = new Image(); q.onload = () => r(q); q.onerror = x; q.src = url + i; }), A = { foto: {} }; await Promise.all([...Object.keys(FOTO).map(async k => { A.foto[k] = await im(k + '.jpg'); }), im('yama.png').then(i => { A.yama = i; }), im('biyik.png').then(i => { A.biyik = i; })]); await Promise.all(['800 40px "Baloo 2"'].map(f => document.fonts.load(f, 'BIYIKğşİıöü'))); kur(A); return A; }
