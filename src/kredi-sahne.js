// Credits: BIYIK GECESİ. Dev ekranda dans, önünde ordular; topla yüzlere bıyık atılır, biri ağdaya, ikisi devir teslime denk gelir.
// ciz(c, t) saf bir işlevdir: t. saniyenin karesini W×H'lik yere çizer. ses: efektlerin zamanları (scripts/kredi.py filmin sesine işler).
import { drawSoldier, BIYIK } from './soldiers.js';
export const W = 390, H = 844, L = 19.55, SON = 50; // L: dans videosunun boyu; filmde arka arkaya döner
const INK = '#1c1522', ALTIN = '#ffd24a', TAU = Math.PI * 2, VURUS = 60 / 97.25; // VURUS: müziğin bir vuruşu
const kis = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ara = (t, a, b) => kis((t - a) / (b - a));
const mix = (a, b, p) => a + (b - a) * p;
const yum = v => v * v * (3 - 2 * v);
const cik = v => 1 - (1 - v) ** 3;
const gir = v => v ** 3;
const geri = v => 1 + 2.9 * (v - 1) ** 3 + 1.9 * (v - 1) ** 2;       // hedefi biraz aşıp oturur
const yay = v => (v <= 0 ? 0 : v >= 1 ? 1 : 1 - Math.pow(2, -9 * v) * Math.cos(v * 17)); // zıp zıp oturur
const ic = (t, a, b) => t >= a && t < b;
const rnd = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// Fotoğraflar (kredi/): g genel, y yakın bakış [ortası x, y, görünen genişlik]; b, b2 bıyık yeri [x, y, genişlik, açı°]
const FOTO = {
  kubbe: { g: [385, 430, 770], y: [380, 480, 560], b: [399, 594, 190, -10] },
  gozluk: { g: [500, 557, 1000], y: [505, 508, 752], b: [505, 636, 240, 5] },
  silah: { g: [590, 664, 1190], y: [587, 814, 330], b: [590, 837, 70, -1] },
  araba: { g: [524, 558, 1000], y: [493, 478, 607], b: [504, 594, 205, 4] },
  cay: { g: [480, 535, 960], y: [480, 379, 620], b: [480, 467, 262, 1] },
  cubbe: { g: [490, 394, 980], y: [560, 270, 560], b: [653, 256, 78, -6], b2: [472, 220, 74, 9] },
  divan: { g: [500, 404, 1000], y: [500, 240, 567], b: [608, 219, 69, 2], b2: [338, 244, 69, 2], h1: [128, 206, 90, 14], h2: [822, 281, 97, -1] },
};
const KUTU = [355, 453, 250, 93], YAMA = [339, 429, 276, 155]; // çaylı fotoğraftaki gerçek bıyık ve tıraşlı dudak üstü
const CAM = [[[309, 347], [426, 359], [530, 399], [517, 436], [475, 493], [436, 524], [376, 528], [334, 501], [315, 460]], [[586, 419], [663, 414], [785, 436], [778, 475], [743, 546], [698, 569], [641, 566], [601, 531], [586, 478]]]; // güneş gözlüğünün camları
let A_ = null;
const yol = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
function yazi(c, s, x, y, b, o = {}) {
  c.save(); c.translate(x, y); if (o.don) c.rotate(o.don); if (o.olc !== undefined) c.scale(o.olc, o.olc); if (o.sil !== undefined) c.globalAlpha *= o.sil;
  c.font = `800 ${b}px 'Baloo 2', sans-serif`; c.textAlign = o.yer || 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  const en = c.measureText(s).width; if (o.en && en > o.en) c.scale(o.en / en, o.en / en);
  if (o.kenar !== 0) { c.strokeStyle = o.kenarRenk || INK; c.lineWidth = o.kenar || Math.max(3, b * 0.2); c.strokeText(s, 0, 0); }
  c.fillStyle = o.renk || '#fff'; c.fillText(s, 0, 0); c.restore();
}
function bakis(k, w, h, u = 0, kay = [0, 0]) {
  const f = FOTO[k], a = f.g, b = f.y, vw = Math.exp(mix(Math.log(a[2]), Math.log(b[2]), u)), q = a[2] === b[2] ? u : (vw - a[2]) / (b[2] - a[2]), im = A_.foto[k], s = w / vw, vh = h / s;
  return { s, cx: kis(mix(a[0], b[0], q) + kay[0], vw / 2, im.width - vw / 2), cy: kis(mix(a[1], b[1], q) + kay[1], vh / 2, im.height - vh / 2) };
}
function foto(c, k, w, h, u, ust, o = {}) {
  const v = bakis(k, w, h, u, o.kay); c.save(); yol(c, -w / 2, -h / 2, w, h, o.r ?? 14); c.clip(); c.scale(v.s, v.s); c.translate(-v.cx, -v.cy); c.drawImage(A_.foto[k], 0, 0);
  if (ust) ust(c); c.restore(); return (px, py) => [(px - v.cx) * v.s, (py - v.cy) * v.s];
}
function cerceve(c, w, h, r = 18, ic1 = ALTIN, ic2 = '#b7791f') {
  c.save(); c.shadowColor = '#0008'; c.shadowBlur = 24; c.shadowOffsetY = 10; yol(c, -w / 2 - 11, -h / 2 - 11, w + 22, h + 22, r + 8); c.fillStyle = INK; c.fill(); c.restore();
  const g = c.createLinearGradient(0, -h / 2, 0, h / 2); g.addColorStop(0, '#ffe9a0'); g.addColorStop(0.5, ic1); g.addColorStop(1, ic2); yol(c, -w / 2 - 8, -h / 2 - 8, w + 16, h + 16, r + 6); c.fillStyle = g; c.fill(); yol(c, -w / 2 - 2.5, -h / 2 - 2.5, w + 5, h + 5, r); c.fillStyle = INK; c.fill();
}
const YARI = [0, 14, 13, 9, 10, 8.4, 14.4];
function biyik(c, i, w, o = {}) {
  const s = w / (2 * YARI[i]), p = o.p ?? 1, y = new Path2D(BIYIK[i].d); if (p <= 0) return; c.save(); c.scale(s, s);
  if (p < 1) { c.beginPath(); c.rect(-YARI[i] - 2, -12, (2 * YARI[i] + 4) * p, 30); c.clip(); }
  c.lineJoin = 'round'; if (o.kenar) { c.strokeStyle = '#fff'; c.lineWidth = o.kenar; c.stroke(y); }
  c.fillStyle = o.renk || '#140d0c'; c.fill(y); if (!o.duz) { c.strokeStyle = '#050304'; c.lineWidth = 0.5; c.stroke(y); }
  c.clip(y); c.strokeStyle = o.tel || '#5b4238'; c.lineWidth = 0.28; c.beginPath(); for (let k = 1; k < 12; k++) for (const d of [-1, 1]) { const x = d * k * 1.15; c.moveTo(x, -4 + k * 0.12); c.quadraticCurveTo(x + d * 1.4, 0.5, x + d * 1.1, 5); } c.stroke(); c.restore();
}
const yuzde = (c, b, f) => { c.save(); c.translate(b[0], b[1]); c.rotate(b[3] * Math.PI / 180); f(b[2]); c.restore(); };
const yama = (c, sil = 1) => { c.save(); c.globalAlpha *= sil; c.drawImage(A_.yama, ...YAMA); c.restore(); };
const hakiki = (c, w) => c.drawImage(A_.biyik, -w / 2, -w * KUTU[3] / KUTU[2] / 2, w, w * KUTU[3] / KUTU[2]);
const HK = [KUTU[0] + KUTU[2] / 2, KUTU[1] + KUTU[3] / 2, KUTU[2], 0];
function asker(c, a, x, y, z, t, o = {}) {
  c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(x, y, 14 * z, 5 * z, 0, 0, TAU); c.fill();
  drawSoldier(c, { x, y: y - (o.zip || 0), z, army: a, type: o.type || 'piyon', lvl: o.lvl || 1, id: o.id || a + 1, dir: o.dir || 1, back: false, moving: !!o.kos, cd: 0, t, look: o.look || null, cheer: o.cheer || 0 });
}
function balon(c, x, y, s, o = {}) {
  const p = yay(kis((o.t ?? 1) / 0.45)); if (p <= 0) return; const b = o.b || 19, A = o.alt ? 1 : 0, l = s.split('\n'); c.save(); c.translate(x, y); c.scale(p, p); c.font = `800 ${b}px 'Baloo 2', sans-serif`;
  const w = Math.max(...l.map(q => c.measureText(q).width)) + 26, h = l.length * b * 1.12 + 16, d = o.dx || 0, sx = o.sol ? -w * 0.2 : o.sag ? -w * 0.8 : -w / 2; // kuyruk (0,0)'da
  const Y = A ? 16 : -h - 16, K = A ? 18 : -18; c.beginPath(); c.roundRect(sx, Y, w, h, 15); c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 5; c.stroke(); c.beginPath(); c.moveTo(-9 + d, K); c.lineTo(0, 0); c.lineTo(10 + d, K); c.closePath(); c.stroke(); c.fill(); c.beginPath(); c.roundRect(sx, Y, w, h, 15); c.fill();
  l.forEach((q, i) => yazi(c, q, sx + w / 2, Y + 8 + b * 0.6 + i * b * 1.12, b, { renk: INK, kenar: 0 })); c.restore();
}
function patla(c, x, y, s, t, o = {}) { // çizgi roman patlaması
  const sure = o.sure || 0.75; if (t < 0 || t > sure) return; const p = yay(kis(t / 0.3)), b = o.b || 40, son = 1 - ara(t, sure - 0.15, sure); c.save(); c.translate(x, y); c.rotate(o.don ?? -0.12); c.scale(p * (0.7 + 0.3 * son), p * (0.7 + 0.3 * son)); c.globalAlpha = son;
  c.font = `800 ${b}px 'Baloo 2', sans-serif`; const w = c.measureText(s).width / 2 + b * 0.75, h = b * 1.15; c.beginPath(); for (let i = 0; i < 28; i++) { const a = i / 28 * TAU, r = i % 2 ? 0.74 : 1 + 0.16 * rnd(i); c.lineTo(Math.cos(a) * w * r, Math.sin(a) * h * r); } c.closePath(); c.fillStyle = o.renk || ALTIN; c.strokeStyle = INK; c.lineWidth = 5; c.lineJoin = 'round'; c.stroke(); c.fill();
  yazi(c, s, 0, 2, b, { renk: o.yazi || '#fff' }); c.restore();
}
function toz(c, x, y, t, o = {}) { if (t < 0 || t > 0.6) return; const p = t / 0.6; c.save(); c.globalAlpha *= 1 - p; c.fillStyle = o.renk || '#fff'; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.4, r = (o.r || 46) * cik(p) * (0.7 + 0.5 * rnd(i)); c.beginPath(); c.arc(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.7, (o.r || 46) * 0.26 * (1 - p * 0.5), 0, TAU); c.fill(); } c.restore(); }
function pirilti(c, x, y, r, t, n = 5) { for (let i = 0; i < n; i++) { const q = (t * 1.3 + rnd(i + 3)) % 1, a = rnd(i) * TAU, s = Math.sin(q * Math.PI) * r * 0.24; c.save(); c.translate(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.55); c.rotate(q); c.fillStyle = '#fff6c4'; c.strokeStyle = '#c98a10'; c.lineWidth = 1; c.beginPath(); for (let k = 0; k < 8; k++) { const e = k * TAU / 8, m = k % 2 ? 0.3 : 1; c.lineTo(Math.cos(e) * s * m, Math.sin(e) * s * m); } c.closePath(); c.fill(); c.stroke(); c.restore(); } }
function logo(c, x, y, b, o = {}) { c.save(); c.translate(x, y); c.scale(o.olc ?? 1, o.olc ?? 1); c.font = `800 ${b}px 'Baloo 2', sans-serif`; const a = c.measureText('BIYIK').width, d = c.measureText('LORD').width, g = b * 0.2, w = a + d + g; yazi(c, 'BIYIK', -w / 2, 0, b, { yer: 'left' }); yazi(c, 'LORD', -w / 2 + a + g, 0, b, { yer: 'left', renk: ALTIN }); c.restore(); }
const video = (c, x, y, w, h, r = 6) => { c.save(); yol(c, x, y, w, h, r); c.clip(); c.fillStyle = '#0c0418'; c.fillRect(x, y, w, h); const s = Math.max(w / 848, h / 480), v = A_.video; if (v) c.drawImage(v, x + w / 2 - 424 * s, y + h / 2 - 240 * s, 848 * s, 480 * s); c.restore(); };

const EK = [W / 2, 168, 362, 204], KY = 540, KW = 262, KH = 292;
// a, b: bölümün başı ve sonu, k: fotoğraf, u: unvan, s: altyazı, m: topla atılan bıyık
const S = [
  { a: 3.1, b: 7.3, k: 'kubbe', u: 'SELFİ NAZIRI', s: 'Fotoğraf bulanık, bıyık net', m: 1 },
  { a: 7.3, b: 13.3, k: 'gozluk', u: 'GÜNEŞ PAŞASI', s: 'Onun olduğu yerde güneş batmaz' },
  { a: 13.3, b: 17.5, k: 'silah', u: 'SİLAHTAR AĞA', s: 'Bu atışa o bile hazırlıksızdı', m: 2 },
  { a: 17.5, b: 21.7, k: 'araba', u: 'ULAŞTIRMA PAŞASI', s: 'Bıyığa yol verdi', m: 3 },
  { a: 21.7, b: 29.8, k: 'cay', u: 'ÇAY NAZIRI', s: 'Ağda gününe denk geldi' },
  { a: 29.8, b: 38.9, k: 'cubbe', u: 'BIYIK AVUKATLARI', s: 'Bıyık devir teslim töreni' },
  { a: 38.9, b: 43.7, k: 'divan', u: 'BIYIK DİVANI', s: 'Halay ekibi, soldan sağa' },
];
const AT = s => s.a + 1.75, UC = 0.42, bas = k => S.find(s => s.k === k).a;
const G = { at: bas('gozluk') + 1.3, gor: bas('gozluk') + 1.72, tak: bas('gozluk') + 3.05, atla: bas('gozluk') + 3.95, kon: bas('gozluk') + 4.3 }; // güneş gözlüklü bıyık
const BANT = bas('cay') + 2, SAY = [0.7, 1.2, 1.7].map(v => BANT + v), SOK = BANT + 2.2, DEV = BANT + 4.3;
const D = { ciz: bas('cubbe') + 1.1, tok: [bas('cubbe') + 2.35, bas('cubbe') + 2.75], kop: bas('cubbe') + 3.3, yuru: bas('cubbe') + 3.95, var: bas('cubbe') + 5.5, atla: bas('cubbe') + 5.75, kon: bas('cubbe') + 6.15, muhur: bas('cubbe') + 7.05 }; // devir teslim
const IKI = [[bas('divan') + 1.9, 'b2', 6], [bas('divan') + 2.9, 'b', 1]], F = S.at(-1).b, ATIS = [...S.filter(s => s.m).map(AT), G.at, DEV, ...IKI.map(q => q[0])];
export const ses = [[0.2, 'cin', 0.7], ...S.filter(s => s.m).flatMap(s => [[AT(s), 'gum', 0.9], [AT(s) + UC, 'sap', 1]]),
  [G.at, 'gum', 0.9], [G.gor, 'boing', 0.6], [G.tak + 0.2, 'cin', 0.9], [G.atla, 'pop', 0.8], [G.kon, 'sap', 1],
  [BANT, 'sap', 0.8], ...SAY.map(t => [t, 'tik', 0.8]), [SOK, 'cirt', 1], [DEV, 'gum', 1], [DEV + UC, 'sap', 1],
  [D.ciz, 'firca', 0.6], ...D.tok.map(t => [t, 'gum', 1]), [D.kop, 'pop', 1], [D.yuru, 'dut', 0.8], [D.yuru + 0.62, 'dut', 0.8], [D.yuru + 1.23, 'dut', 0.8], [D.atla, 'pop', 0.8], [D.kon, 'sap', 1], [D.muhur, 'gum', 1],
  ...IKI.flatMap(q => [[q[0], 'gum', 0.9], [q[0] + UC, 'sap', 1]]), [F + 0.6, 'cin', 0.8]].sort((a, b) => a[0] - b[0]);
const RENK = ['#ff4fa0', '#4fd8ff', '#ffd24a', '#7dff8a', '#b58cff'];

function sahne(c, t) {
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1a0b3a'); g.addColorStop(0.6, '#37136b'); g.addColorStop(1, '#160726'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 6; i++) { const x = (i + 0.5) * W / 6, a = Math.sin(t * 1.1 + i * 1.7) * 0.5; c.save(); c.translate(x, -6); c.rotate(-a); c.beginPath(); c.moveTo(-5, 0); c.lineTo(5, 0); c.lineTo(76, 800); c.lineTo(-76, 800); c.closePath(); const q = c.createLinearGradient(0, 0, 0, 780); q.addColorStop(0, RENK[(i + Math.floor(t / VURUS / 4)) % 5] + '70'); q.addColorStop(1, '#00000000'); c.fillStyle = q; c.fill(); c.restore(); }
  for (let i = 0; i < 34; i++) { const a = t * 0.35 + rnd(i) * TAU, r = 120 + rnd(i + 9) * 420, x = W / 2 + Math.cos(a) * r, y = 380 + Math.sin(a) * r * 0.9; c.fillStyle = RENK[i % 5] + '55'; c.beginPath(); c.ellipse(x, y, 9, 6, a, 0, TAU); c.fill(); } c.restore();
  const y0 = 744, n = 7, v = Math.floor(t / VURUS); for (let r = 0; r < 4; r++) for (let i = -3; i < n + 3; i++) { const f = q => 1 + q * 0.42, X = (q, rr) => W / 2 + (q - n / 2) * (W / n) * f(rr), Y = rr => y0 + rr * 25 + rr * rr * 2.4; c.beginPath(); c.moveTo(X(i, r), Y(r)); c.lineTo(X(i + 1, r), Y(r)); c.lineTo(X(i + 1, r + 1), Y(r + 1)); c.lineTo(X(i, r + 1), Y(r + 1)); c.closePath(); const k = Math.floor(rnd(i * 7 + r * 13 + v * 3) * 8); c.fillStyle = k < 5 ? RENK[k] : '#3a1a66'; c.globalAlpha = k < 5 ? 0.75 : 1; c.fill(); c.globalAlpha = 1; c.strokeStyle = '#160726'; c.lineWidth = 2.5; c.stroke(); }
}
const AC = [[0, 90], [2.15, 90], [2.4, 45], [2.6, 14], [2.85, 0], [99, 0]]; // çekim yan başlıyor: ekran da yan durur, görüntü hep dik kalır
const ekranAci = v => { for (let i = 1; i < AC.length; i++) if (v < AC[i][0]) return mix(AC[i - 1][1], AC[i][1], ara(v, AC[i - 1][0], AC[i][0])); return 0; };
function ekran(c, t) {
  const v = t % L, donus = t > L - 0.001 && v < 0.5 ? mix(0, 90, yum(ara(v, 0, 0.35))) : ekranAci(v), a = donus * Math.PI / 180, yn = Math.abs(Math.sin(a)), z = 1 - 0.33 * yn, b = Math.exp(-((t / VURUS) % 1) * 5) * 0.018; c.save(); c.translate(EK[0], EK[1] - 14 * yn);
  c.strokeStyle = INK; c.lineWidth = 6; for (const d of [-1, 1]) { c.beginPath(); c.moveTo(d * mix(120, 60, yn), -mix(90, 120, yn)); c.lineTo(d * mix(120, 60, yn), -240); c.stroke(); } c.rotate(a); c.scale(z + b, z + b);
  c.save(); c.shadowColor = RENK[Math.floor(t / VURUS) % 5]; c.shadowBlur = 34; yol(c, -EK[2] / 2 - 9, -EK[3] / 2 - 9, EK[2] + 18, EK[3] + 18, 14); c.fillStyle = INK; c.fill(); c.restore(); yol(c, -EK[2] / 2 - 5, -EK[3] / 2 - 5, EK[2] + 10, EK[3] + 10, 11); c.fillStyle = RENK[Math.floor(t / VURUS) % 5]; c.fill(); video(c, -EK[2] / 2, -EK[3] / 2, EK[2], EK[3], 7); c.restore();
}
function top(c, x, y, r, t) { c.save(); c.strokeStyle = '#cfd8e2'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, -5); c.lineTo(x, y - r); c.stroke(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = '#9fb2c6'; c.fill(); c.save(); c.clip(); for (let i = -4; i < 5; i++) for (let k = -4; k < 5; k++) { const q = (k + (t * 1.4) % 1) / 4; if (Math.abs(q) > 1.1) continue; const X = x + Math.sin(q * 1.5) * r * Math.cos(i / 4 * 1.2), Y = y + i * r / 4; c.fillStyle = ['#fff', '#dfe9f3', '#8fa3b8', '#ffd9ef', '#c9f3ff'][Math.floor(rnd(i * 5 + k * 11 + Math.floor(t * 5)) * 5)]; c.fillRect(X - r / 9, Y - r / 10, r / 5, r / 5.6); } c.restore(); c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); c.restore(); }
function topcu(c, t) { // sol alttaki top
  let gv = 0; for (const a of ATIS) if (t > a) gv = Math.max(gv, 1 - ara(t, a, a + 0.35)); c.save(); c.translate(46, 786); c.strokeStyle = INK; c.lineWidth = 4; c.save(); c.rotate(-0.98); c.translate(-gv * 14, 0); yol(c, -22, -17, 78, 34, 13); c.fillStyle = '#4a5568'; c.fill(); c.stroke(); yol(c, 46, -20, 14, 40, 5); c.fillStyle = ALTIN; c.fill(); c.stroke(); c.restore(); c.beginPath(); c.arc(0, 14, 21, 0, TAU); c.fillStyle = '#8a5a2b'; c.fill(); c.stroke(); c.lineWidth = 3; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(Math.cos(i * 0.785) * 19, 14 + Math.sin(i * 0.785) * 19); c.lineTo(-Math.cos(i * 0.785) * 19, 14 - Math.sin(i * 0.785) * 19); c.stroke(); } c.beginPath(); c.arc(0, 14, 5, 0, TAU); c.fillStyle = ALTIN; c.fill(); c.stroke(); c.restore();
  for (const a of ATIS) { toz(c, 84, 726, t - a, { r: 44, renk: '#e8e2ff' }); patla(c, 112, 690, 'GÜM!', t - a, { b: 30, sure: 0.45, renk: '#ff7a3c' }); }
}
function ucan(c, t, a, hx, hy, i, w, z = 1) { if (!ic(t, a, a + UC)) return; const p = ara(t, a, a + UC); for (let k = 3; k >= 0; k--) { const q = Math.max(0, p - k * 0.07); c.save(); c.globalAlpha = k ? 0.18 : 1; c.translate(mix(84, hx, q), mix(728, hy, q) - Math.sin(q * Math.PI) * 60); c.rotate(q * TAU * 2); const s = mix(0.45, 1.25, q); c.scale(s, s); biyik(c, i, w * z, { kenar: 1.6 }); c.restore(); } }
function pankart(c, s, t, u, ust, o = {}) { // askerlerin kaldırdığı kart: dönerek yükselir
  const g = ara(t, s.a, s.a + 0.75), y = gir(ara(t, s.b - 0.4, s.b)), zp = Math.abs(Math.sin(t / VURUS * Math.PI)) * 5, w = o.w || KW, h = o.h || KH, cy = mix(1160, KY - zp, 1 + 1.9 * (g - 1) ** 3 + 0.9 * (g - 1) ** 2) + y * 640, f = Math.cos((1 - cik(g)) * TAU); c.save(); c.translate(W / 2 + (o.sars || 0), cy); c.fillStyle = '#8a5a2b'; c.strokeStyle = INK; c.lineWidth = 4; for (const x of [-52, 52]) { yol(c, x - 5, h / 2, 10, 190, 3); c.fill(); c.stroke(); } c.rotate(Math.sin(t / VURUS * Math.PI) * 0.022 + (o.don || 0)); c.scale(Math.abs(f) < 0.03 ? 0.03 : f, 1); cerceve(c, w, h, 16, '#ff9ad0', '#8a2be2'); const m = foto(c, s.k, w, h, u, ust, { kay: o.kay }); if (o.yerel) o.yerel(m); c.restore(); return p => { const [x, yy] = m(p[0], p[1]); return [W / 2 + x, cy + yy]; };
}
const kalabalik = (c, t, arka) => { const Q = arka ? [[1, 30, 772, 1.5, 1], [3, 143, 776, 1.6, 2], [0, 247, 776, 1.6, 3], [2, 360, 772, 1.5, 4]] : [[0, 124, 828, 1.85, 3], [2, 196, 834, 1.95, 1], [1, 268, 828, 1.85, 2], [3, 346, 832, 1.9, 3]]; Q.forEach(([a, x, y, z, s], i) => asker(c, a, x, y, z, t * 1.05 + i * 0.21 + (arka ? 0.4 : 0), { cheer: s, dir: i % 2 ? -1 : 1, id: i + (arka ? 5 : 1), type: arka && i % 2 ? 'okcu' : 'piyon' })); };

export function ciz(c, t) {
  const sars = ic(t, SOK, SOK + 0.45) ? 1 - ara(t, SOK, SOK + 0.45) : 0; c.save(); if (sars) c.translate(Math.sin(t * 80) * 7 * sars, Math.cos(t * 95) * 5 * sars);
  sahne(c, t); top(c, 36, 34, 19, t); top(c, W - 36, 34, 19, t + 0.4); const s = S.find(q => ic(t, q.a, q.b)); ekran(c, t); kalabalik(c, t, 1);
  if (t < 3.3) { const y = gir(ara(t, 2.85, 3.25)); c.save(); c.globalAlpha = 1 - y; logo(c, W / 2, 400 - y * 40, 56, { olc: yay(ara(t, 0.1, 0.7)) }); yazi(c, 'BIYIK GECESİ', W / 2, 462, 34, { olc: yay(ara(t, 0.5, 1.1)), renk: '#ff8ac6' }); yazi(c, 'Emeği geçenler sahnede!', W / 2, 508, 21, { sil: ara(t, 0.9, 1.3), kenar: 4 }); c.save(); c.translate(W / 2, 580); const z = yay(ara(t, 1, 1.6)) * (1 + 0.06 * Math.sin(t / VURUS * TAU)); c.scale(z || 0.001, z || 0.001); biyik(c, 6, 190, { kenar: 1.6 }); c.restore(); c.restore(); }
  if (s) {
    if (s.m) { const b = FOTO[s.k].b, kon = AT(s) + UC, u = yum(ara(t, s.a + 0.7, s.a + 1.4)), d = t > kon ? Math.sin((t - kon) * 30) * 0.09 * Math.exp(-(t - kon) * 6) : 0;
      const yer = pankart(c, s, t, u, x => { if (t > kon) yuzde(x, b, w => { const q = 1 + 0.7 * Math.exp(-(t - kon) * 9) * Math.cos((t - kon) * 26); x.scale(q, 2 - q > 0.5 ? 2 - q : 0.5); biyik(x, s.m, w * 1.12, { kenar: 1.5 }); }); }, { don: d }), h = yer(b);
      kalabalik(c, t); topcu(c, t); ucan(c, t, AT(s), h[0], h[1], s.m, 92); patla(c, h[0] + 74, h[1] - 84, 'ŞAP!', t - kon, { b: 38, renk: '#ff8ac6' }); if (t > kon + 0.4 && t < s.b - 0.4) pirilti(c, h[0], h[1], 80, t, 6);
    } else ({ gozluk, cay: agda, cubbe, divan })[s.k](c, s, t);
    const p = geri(ara(t, s.a + 0.2, s.a + 0.65)), y = 1 - ara(t, s.b - 0.3, s.b); c.save(); c.globalAlpha = y; yazi(c, s.u, W / 2, 316, 30, { renk: ALTIN, olc: Math.max(0, p), en: 366 }); yazi(c, s.k === 'cay' && t > DEV + 0.6 ? 'Telafisi büyük oldu' : s.k === 'gozluk' && t > G.kon + 0.3 ? 'Bıyığı da ondan gördü' : s.s, W / 2, 347, 18.5, { sil: ara(t, s.a + 0.45, s.a + 0.85), kenar: 4, en: 366 }); c.restore();
  } else { if (t > F) final(c, t); kalabalik(c, t); topcu(c, t); }
  c.restore();
}
function agda(c, s, t) {
  const u = yum(ara(t, s.a + 0.8, s.a + 1.5)), kon = DEV + UC, d = t > kon ? Math.sin((t - kon) * 30) * 0.12 * Math.exp(-(t - kon) * 5) : ic(t, SOK, SOK + 0.8) ? Math.sin(t * 60) * 0.03 : 0; let bw = 100;
  const yer = pankart(c, s, t, u, x => {
    if (t > SOK) { yama(x); const k = 0.34 * (1 - ara(t, SOK + 0.6, DEV)) * (0.7 + 0.3 * Math.sin(t * 12)); if (k > 0) { const g = x.createRadialGradient(HK[0], HK[1], 10, HK[0], HK[1], 150); g.addColorStop(0, `rgba(255,70,70,${k})`); g.addColorStop(1, 'rgba(255,70,70,0)'); x.fillStyle = g; x.fillRect(HK[0] - 160, HK[1] - 110, 320, 220); } }
    if (t > kon) yuzde(x, HK, w => { const q = 1 + 0.7 * Math.exp(-(t - kon) * 8) * Math.cos((t - kon) * 24); x.scale(q, Math.max(0.5, 2 - q)); biyik(x, 6, w * 1.95, { kenar: 1.5 }); });
  }, { don: d, yerel: m => { bw = HK[2] * (m(1, 0)[0] - m(0, 0)[0]); } }), h = yer(HK);
  if (ic(t, SOK, DEV)) for (let i = 0; i < 5; i++) { const a = t * 3.2 + i * TAU / 5; c.save(); c.translate(h[0] + Math.cos(a) * 96, h[1] - 150 + Math.sin(a) * 20); c.fillStyle = ALTIN; c.strokeStyle = INK; c.lineWidth = 2.5; c.beginPath(); for (let k = 0; k < 10; k++) { const e = k * TAU / 10 - TAU / 4, r = k % 2 ? 5 : 12; c.lineTo(Math.cos(e) * r, Math.sin(e) * r); } c.closePath(); c.stroke(); c.fill(); c.restore(); }
  kalabalik(c, t); topcu(c, t);
  if (t > BANT - 0.4 && t < SOK + 0.9) { // ağda bandı
    const g = cik(ara(t, BANT - 0.4, BANT)), q = ara(t, SOK, SOK + 0.9), bas = 1 + 0.25 * Math.sin(ara(t, BANT, BANT + 0.25) * Math.PI), ger = ic(t, SAY[0], SOK) ? Math.sin(t * 34) * 2.4 * ara(t, SAY[0], SOK) : 0; c.save(); c.translate(mix(420, h[0], g) + q * 190 + ger, mix(300, h[1] + 2, g) - Math.sin(q * 2.2) * 260); c.rotate((1 - g) * 1.4 + q * 7); c.scale(bas, bas); const w = bw * 1.18; yol(c, -w / 2, -25, w, 50, 7); c.fillStyle = '#f2dfae'; c.fill(); c.strokeStyle = INK; c.lineWidth = 3.5; c.stroke(); c.fillStyle = '#e0b04a'; yol(c, -w / 2 + 6, -19, w - 12, 38, 5); c.fill(); if (t > SOK) hakiki(c, bw); else yazi(c, 'AĞDA', 0, 1, 20, { kenar: 0, renk: '#8a5a1b' }); c.fillStyle = '#fff7df'; yol(c, w / 2 - 4, -17, 24, 34, 5); c.fill(); c.stroke(); c.restore(); }
  SAY.forEach((a, i) => { const n = 3 - i; if (ic(t, a, a + 0.48)) yazi(c, n, W / 2, 470, 110, { olc: 1.5 - 0.6 * cik(ara(t, a, a + 0.2)), sil: 1 - ara(t, a + 0.33, a + 0.48), renk: ALTIN }); });
  patla(c, 262, 478, 'CIRRRT!', t - SOK, { b: 46, sure: 0.95, renk: '#ff5a5a' }); if (ic(t, SOK + 0.75, SOK + 1.85)) balon(c, h[0] + 6, h[1] + 34, t < SOK + 1.25 ? 'Acımadı ki!' : 'Acıdı.', { t: t < SOK + 1.25 ? t - SOK - 0.75 : t - SOK - 1.25, b: 24, alt: 1 });
  ucan(c, t, DEV, h[0], h[1], 6, 150); patla(c, h[0] + 60, h[1] - 104, 'ŞAAAP!', t - kon, { b: 42, renk: '#ff8ac6' }); if (t > kon + 0.4 && t < s.b - 0.4) pirilti(c, h[0], h[1], 110, t, 8);
}
function divan(c, s, t) {
  const f = FOTO.divan, u = yum(ara(t, s.a + 0.8, s.a + 1.4)) * (1 - yum(ara(t, s.a + 3.6, s.a + 4.1))), kx = (mix(f.b2[0], f.b[0], yum(ara(t, s.a + 2.45, s.a + 2.85))) - f.y[0]) * u, son = IKI.findLast(q => t > q[0] + UC), d = son ? Math.sin((t - son[0] - UC) * 30) * 0.08 * Math.exp(-(t - son[0] - UC) * 6) : 0;
  const yer = pankart(c, s, t, u, x => { for (const [a, b, i] of IKI) if (t > a + UC) yuzde(x, f[b], w => { const e = t - a - UC, q = 1 + 0.7 * Math.exp(-e * 9) * Math.cos(e * 26); x.scale(q, Math.max(0.5, 2 - q)); biyik(x, i, w * 1.15, { kenar: 1.5 }); }); }, { w: 326, h: 262, kay: [kx, 0], don: d });
  if (t > s.a + 3.7) for (const b of [f.h1, f.b2, f.b, f.h2]) { const [x, y] = yer(b); pirilti(c, x, y, 28, t + b[0], 4); } kalabalik(c, t); topcu(c, t); for (const [a, b, i] of IKI) { const h = yer(f[b]); ucan(c, t, a, h[0], h[1], i, 60); patla(c, h[0] + 60, h[1] - 64, 'ŞAP!', t - a - UC, { b: 34, renk: '#ff8ac6' }); }
}
// Gözlüklü bıyık: g gözlüğün takılma payı (0 yukarıda, 1 yerinde), goz: şaşkın gözler
function havali(c, i, w, t, o = {}) {
  biyik(c, i, w, { kenar: 1.5 }); const g = o.g ?? 1, y = -w * 0.2;
  if (g < 1) for (const d of [-1, 1]) { c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = w * 0.022; c.beginPath(); c.ellipse(d * w * 0.105, y, w * 0.095, w * 0.13, 0, 0, TAU); c.fill(); c.stroke(); c.fillStyle = INK; c.beginPath(); c.arc(d * w * 0.105 + (o.bak || 0) * w * 0.045, y + w * 0.01, w * 0.042, 0, TAU); c.fill(); }
  if (g > 0) { c.save(); c.translate(0, y - (1 - cik(g)) * w * 1.1); c.rotate((1 - g) * 0.7); c.fillStyle = '#0d0f16'; c.strokeStyle = '#fff'; c.lineWidth = w * 0.02; for (const d of [-1, 1]) { c.beginPath(); c.moveTo(d * w * 0.015, -w * 0.075); c.lineTo(d * w * 0.24, -w * 0.09); c.quadraticCurveTo(d * w * 0.245, w * 0.07, d * w * 0.14, w * 0.085); c.quadraticCurveTo(d * w * 0.03, w * 0.08, d * w * 0.015, -w * 0.075); c.closePath(); c.stroke(); c.fill(); } c.fillRect(-w * 0.03, -w * 0.075, w * 0.06, w * 0.035);
    c.strokeStyle = '#8fd8ff'; c.lineWidth = w * 0.018; for (const d of [-1, 1]) { const q = (t * 0.8) % 1; c.globalAlpha = 0.9 * Math.sin(q * Math.PI); c.beginPath(); c.moveTo(d * w * 0.13 - w * 0.06 + q * w * 0.09, -w * 0.05); c.lineTo(d * w * 0.13 - w * 0.09 + q * w * 0.09, w * 0.04); c.stroke(); } c.restore(); }
}
function isilti(c, x, y, r, p) { if (p <= 0 || p >= 1) return; const s = Math.sin(p * Math.PI) * r; c.save(); c.translate(x, y); c.rotate(p * 1.2); c.fillStyle = '#fff'; c.shadowColor = '#fff'; c.shadowBlur = 14; c.beginPath(); for (let k = 0; k < 8; k++) { const e = k * TAU / 8, m = k % 2 ? 0.13 : 1; c.lineTo(Math.cos(e) * s * m, Math.sin(e) * s * m); } c.closePath(); c.fill(); c.restore(); }
function gozluk(c, s, t) { // topla atılan bıyık yüzün önünde fren yapar, özenip kendi gözlüğünü takar, öyle konar
  const b = FOTO.gozluk.b, u = yum(ara(t, s.a + 0.6, s.a + 1.25)), e = t - G.kon, d = e > 0 ? Math.sin(e * 30) * 0.1 * Math.exp(-e * 6) : 0;
  const yer = pankart(c, s, t, u, x => {
    x.save(); x.beginPath(); for (const p of CAM) { p.forEach(([X, Y], i) => (i ? x.lineTo(X, Y) : x.moveTo(X, Y))); x.closePath(); } x.clip(); x.globalAlpha = 0.85 * ara(t, s.a + 0.5, s.a + 0.9); // camlarda gecenin yansıması
    for (const [i, X, Y] of [[0, 415, 540], [1, 690, 590]]) { const g = x.createLinearGradient(X - 120, Y - 180, X + 120, Y); g.addColorStop(0, RENK[(Math.floor(t / VURUS) + i) % 5] + 'cc'); g.addColorStop(0.55, '#2a0f55'); g.addColorStop(1, '#0c0418'); x.fillStyle = g; x.fillRect(X - 130, Y - 220, 260, 240); drawSoldier(x, { x: X - 38, y: Y - 8, z: 1.75, army: i * 2, type: 'piyon', lvl: 1, id: 1, dir: 1, back: false, moving: false, cd: 0, t, look: null, cheer: 1 }); drawSoldier(x, { x: X + 40, y: Y - 2, z: 1.75, army: 1 + i * 2, type: 'piyon', lvl: 1, id: 2, dir: -1, back: false, moving: false, cd: 0, t: t + 0.3, look: null, cheer: 3 }); }
    x.globalAlpha = 0.5; x.fillStyle = '#fff'; const k = ((t - s.a) * 0.55 % 1.6) * 640 + 200; x.beginPath(); x.moveTo(k, 320); x.lineTo(k + 34, 320); x.lineTo(k - 66, 600); x.lineTo(k - 100, 600); x.closePath(); x.fill(); x.restore();
    if (e > 0) yuzde(x, b, w => { const q = 1 + 0.7 * Math.exp(-e * 9) * Math.cos(e * 26); x.scale(q, Math.max(0.5, 2 - q)); havali(x, 6, w * 1.3, t); });
  }, { don: d }), h = yer(b), dur = [h[0] + 62, h[1] - 176], cam = yer([785, 440]);
  isilti(c, cam[0], cam[1], 46, ara(t, s.a + 1.25, s.a + 1.75)); isilti(c, cam[0], cam[1], 60, ara(t, G.kon + 0.5, G.kon + 1.1)); kalabalik(c, t); topcu(c, t);
  ucan(c, t, G.at, dur[0], dur[1], 6, 88);
  if (ic(t, G.gor, G.kon)) { const p = ara(t, G.atla, G.kon), f = t - G.gor, hav = Math.sin(t * 5) * 4, g = ara(t, G.tak, G.tak + 0.22), en = mix(110, 86, p); c.save(); c.translate(mix(dur[0], h[0], p) + 26 * Math.exp(-f * 7) * Math.cos(f * 24), mix(dur[1] + hav, h[1], p) - Math.sin(p * Math.PI) * 46); c.rotate(-0.12 * Math.exp(-f * 5) * Math.cos(f * 20) + p * TAU); const q = 1 + 0.12 * Math.exp(-Math.max(0, t - G.tak - 0.22) * 9) * (g >= 1 ? 1 : 0); c.scale(q, q); havali(c, 6, en, t, { g: t < G.tak ? 0 : g, bak: -1 }); c.restore(); }
  if (ic(t, G.gor + 0.35, G.tak - 0.05)) balon(c, dur[0] - 26, dur[1] + 34, 'Gözlüğe bak be!', { t: t - G.gor - 0.35, b: 20, alt: 1 }); isilti(c, dur[0] + 26, dur[1] - 26, 40, ara(t, G.tak + 0.2, G.tak + 0.75));
  patla(c, h[0] + 66, h[1] - 96, 'HAVALI!', e, { b: 34, sure: 1.05, renk: '#4fb8ff' }); if (e > 0.5 && t < s.b - 0.4) pirilti(c, h[0], h[1], 92, t, 7);
}
function minder(c, x, y, w) { // püsküllü kadife minder
  c.save(); c.translate(x, y); c.strokeStyle = INK; c.lineWidth = 3; c.lineJoin = 'round'; for (const d of [-1, 1]) { c.fillStyle = ALTIN; c.beginPath(); c.moveTo(d * w * 0.5, 4); c.lineTo(d * w * 0.5 + 6, 22); c.lineTo(d * w * 0.5 - 6, 22); c.closePath(); c.fill(); c.stroke(); }
  const g = c.createLinearGradient(0, -12, 0, 16); g.addColorStop(0, '#f0485a'); g.addColorStop(1, '#8a0f22'); c.fillStyle = g; c.beginPath(); c.moveTo(-w * 0.52, 6); c.quadraticCurveTo(-w * 0.46, -13, 0, -9); c.quadraticCurveTo(w * 0.46, -13, w * 0.52, 6); c.quadraticCurveTo(w * 0.4, 18, 0, 16); c.quadraticCurveTo(-w * 0.4, 18, -w * 0.52, 6); c.closePath(); c.fill(); c.stroke(); c.strokeStyle = ALTIN; c.lineWidth = 2; c.beginPath(); c.moveTo(-w * 0.45, 4); c.quadraticCurveTo(0, 12, w * 0.45, 4); c.stroke(); c.restore();
}
function tokmak(c, t) { // hâkim tokmağı: iki kez vurur
  const [a, b] = D.tok; if (!ic(t, a - 0.55, b + 0.5)) return; const g = cik(ara(t, a - 0.55, a - 0.25)) * (1 - gir(ara(t, b + 0.2, b + 0.5))), v = k => (t < k ? 1 - gir(ara(t, k - 0.18, k)) : ara(t, k + 0.05, k + 0.2)), al = t < (a + b) / 2 ? v(a) : v(b);
  c.save(); c.translate(mix(470, 316, g), 640); c.strokeStyle = INK; c.lineWidth = 4; c.lineJoin = 'round'; yol(c, -44, 14, 80, 16, 6); c.fillStyle = '#5b3417'; c.fill(); c.stroke(); c.translate(44, -2); c.rotate(al * 0.95); yol(c, -58, -5, 74, 10, 5); c.fillStyle = '#b9793a'; c.fill(); c.stroke(); yol(c, -66, -24, 30, 40, 6); c.fillStyle = '#8a4f22'; c.fill(); c.stroke(); c.fillStyle = ALTIN; c.fillRect(-66, -14, 30, 5); c.fillRect(-66, 2, 30, 5); c.restore();
  for (const k of D.tok) patla(c, 236, 604, 'TAK!', t - k, { b: 34, sure: 0.36, renk: '#ff9a3c' });
}
function cubbe(c, s, t) { // soldaki bıyığını törenle sağdakine devreder
  const f = FOTO.cubbe, u = yum(ara(t, s.a + 0.7, s.a + 1.3)), e = t - D.kon, no = 1, d = e > 0 ? Math.sin(e * 30) * 0.08 * Math.exp(-e * 6) : ic(t, D.muhur, D.muhur + 0.6) ? Math.sin((t - D.muhur) * 40) * 0.05 : 0;
  const yer = pankart(c, s, t, u, x => {
    if (t < D.kop && t > D.ciz) yuzde(x, f.b2, w => biyik(x, no, w * 1.45, { kenar: 1.5, p: ara(t, D.ciz, D.ciz + 0.95) }));
    if (e > 0) yuzde(x, f.b, w => { const q = 1 + 0.7 * Math.exp(-e * 9) * Math.cos(e * 26); x.scale(q, Math.max(0.5, 2 - q)); biyik(x, no, w * 1.5, { kenar: 1.5 }); });
  }, { w: 326, h: 262, don: d }), L1 = yer(f.b2), R1 = yer(f.b), yM = Math.max(L1[1], R1[1]) + 118, p = yum(ara(t, D.yuru, D.var)), mx = mix(L1[0] + 4, R1[0], p), my = yM - Math.abs(Math.sin(ara(t, D.yuru, D.var) * Math.PI * 5)) * 7;
  kalabalik(c, t); const gir1 = cik(ara(t, D.kop - 0.75, D.kop - 0.3)), git = gir(ara(t, D.kon + 0.15, D.kon + 0.5));
  if (t > D.kop - 0.75 && git < 1) minder(c, mx, my + (1 - gir1) * 330 + git * 330, 96); topcu(c, t); tokmak(c, t);
  if (ic(t, D.kop, D.kon)) { const w0 = 60; let x, y, a = 0; if (t < D.yuru) { const q = ara(t, D.kop, D.yuru - 0.15); x = mix(L1[0], mx, q); y = mix(L1[1], my - 12, q) - Math.sin(q * Math.PI) * 58; a = q * TAU; } else if (t < D.atla) { x = mx; y = my - 12; } else { const q = ara(t, D.atla, D.kon); x = mix(mx, R1[0], q); y = mix(my - 12, R1[1], q) - Math.sin(q * Math.PI) * 50; a = -q * TAU; } c.save(); c.translate(x, y); c.rotate(a); biyik(c, no, w0, { kenar: 1.7 }); c.restore(); if (t > D.yuru - 0.1 && t < D.atla) pirilti(c, x, y - 6, 52, t, 7); }
  if (ic(t, D.kop + 0.5, D.var - 0.1)) balon(c, L1[0] - 4, L1[1] - 62, 'Emanet sana!', { t: t - D.kop - 0.5, b: 20 }); if (ic(t, D.kon + 0.5, s.b - 0.35)) balon(c, R1[0] + 8, R1[1] - 66, 'Gözüm gibi bakarım!', { t: t - D.kon - 0.5, b: 18, sag: 1 });
  patla(c, R1[0] + 30, R1[1] - 60, 'ŞAP!', e, { b: 36, renk: '#ff8ac6', sure: 0.48 });
  if (t > D.muhur) { const q = ara(t, D.muhur, D.muhur + 0.16), y = 1 - ara(t, s.b - 0.4, s.b); c.save(); c.translate(120, 634); c.rotate(-0.16); const z = mix(2.4, 1, cik(q)); c.scale(z, z); c.globalAlpha = q * y; yol(c, -84, -25, 168, 50, 9); c.fillStyle = '#fff6eaf2'; c.fill(); c.strokeStyle = '#d21f2e'; c.lineWidth = 4; c.stroke(); yazi(c, 'DEVREDİLDİ', 0, 2, 25, { kenar: 0, renk: '#d21f2e' }); c.restore(); toz(c, 120, 634, t - D.muhur - 0.1, { r: 70, renk: '#ffe9c9' }); }
}
const SONLAR = { kubbe: 1, gozluk: 6, silah: 2, araba: 3, cay: 6, cubbe: 1, divan: 0 };
function final(c, t) {
  Object.entries(SONLAR).forEach(([k, i], n) => { const a = F + 0.1 + n * 0.12, p = yay(ara(t, a, a + 0.7)), ust = n < 4, x = ust ? 54 + n * 94 : 87 + (n - 4) * 108, y = ust ? 408 : 527; if (p <= 0) return; c.save(); c.translate(mix(W / 2, x, p), mix(1000, y, p) - Math.abs(Math.sin(t / VURUS * Math.PI + n)) * 4); c.rotate((n % 2 ? 1 : -1) * 0.04 + Math.sin(t * 2 + n) * 0.02); const z = ust ? 0.47 : 0.55; c.scale(z, z); cerceve(c, 158, 196, 16, '#ff9ad0', '#8a2be2'); const f = FOTO[k];
    foto(c, k, 158, 196, k === 'divan' ? 0.85 : k === 'cubbe' ? 0.9 : 1, q => { const tak = (b, no, w) => yuzde(q, b, g => biyik(q, no, g * w, { kenar: 1.5 })); if (k === 'cay') { yama(q); tak(HK, 6, 1.95); } else if (k === 'divan') { tak(f.b2, 6, 1.15); tak(f.b, 1, 1.15); } else if (k === 'cubbe') tak(f.b, i, 1.5); else if (k === 'gozluk') yuzde(q, f.b, w => havali(q, 6, w * 1.3, t)); else tak(f.b, i, 1.12); }, k === 'divan' ? { kay: [-30, 0] } : {}); c.restore(); });
  for (let i = 0; i < 22; i++) { const h = 70 + rnd(i) * 60, y = 270 + ((t - F - 0.6) * h + rnd(i + 20) * 580) % 600; if (t < F + 0.6 || (t - F - 0.6) * h + 270 < y) continue; c.save(); c.translate(rnd(i + 50) * W + Math.sin(t * 2 + i) * 14, y); c.rotate(t * (rnd(i) - 0.5) * 6); biyik(c, 1 + i % 6, 26, { renk: RENK[i % 5], tel: '#fff8', duz: 1, kenar: 1.2 }); c.restore(); }
  logo(c, W / 2, 318, 46, { olc: yay(ara(t, F + 0.6, F + 1.2)) }); yazi(c, 'Kesilen bıyık geri uzar. Genelde.', W / 2, 622, 20, { olc: yay(ara(t, F + 1.8, F + 2.3)), en: 360, kenar: 4 }); yazi(c, 'TONTON GAMES', W / 2, 658, 28, { olc: yay(ara(t, F + 2.4, F + 2.9)), renk: ALTIN });
}

// url: fotoğrafların klasörü. video: her karede çizilecek <video> ya da resim
export const kaynak = v => { A_.video = v; };
export async function yukle(url) {
  const im = i => new Promise((r, x) => { const q = new Image(); q.onload = () => r(q); q.onerror = x; q.src = url + i; }), A = { foto: {}, video: null };
  await Promise.all([...Object.keys(FOTO).map(async k => { A.foto[k] = await im(k + '.jpg'); }), im('yama.png').then(i => { A.yama = i; }), im('biyik.png').then(i => { A.biyik = i; }), document.fonts.load('800 40px "Baloo 2"', 'BIYIKğşİıöü')]); A_ = A;
}
