// Haritadaki ve şakalardaki hayvanlar: koyun, kuş, balık. Hepsi bıyıklıdır.
import { BIYIK } from './soldiers.js';
const INK = '#1c1522', TAU = Math.PI * 2;
const boya = (c, f, w = 1.4) => { c.fillStyle = f; c.fill(); if (w) { c.strokeStyle = INK; c.lineWidth = w; c.lineJoin = c.lineCap = 'round'; c.stroke(); } };
const el = (c, x, y, rx, ry, f, w, r = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, r, 0, TAU); boya(c, f, w); };
const biyik = (c, i, x, y, s, renk = '#0d0b10', kenar = '#ffffff90') => { const d = new Path2D(BIYIK[i].d); c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = renk; c.fill(d); c.strokeStyle = kenar; c.lineWidth = 0.7; c.stroke(d); c.restore(); };

// x, y: ayakların yeri; ot: 0..1 başını otlamak için eğme; zip: 0..1 sıçrama; saskin: gözleri büyür
export function drawKoyun(c, x, y, z, dir, t, { yuru = false, ot = 0, zip = 0, saskin = false } = {}) {
  c.save(); c.translate(x, y); c.fillStyle = `rgba(0,0,0,${0.22 - zip * 0.08})`; c.beginPath(); c.ellipse(1, 0, 15 * z, 5.6 * z, 0, 0, TAU); c.fill(); c.scale(z * dir, z); c.translate(0, -zip * 22); c.rotate(-zip * 0.14); c.lineCap = 'round';
  [-8, -3, 5, 9].forEach((k, n) => { const a = yuru ? Math.sin(t * 13 + n * 1.7) * 3 : zip ? (n < 2 ? -3 : 3) : 0; for (const [w, r] of [[4.4, INK], [2.6, '#4a3a33']]) { c.strokeStyle = r; c.lineWidth = w; c.beginPath(); c.moveTo(k, -8); c.lineTo(k + a, -0.8); c.stroke(); } });
  const b = yuru ? Math.abs(Math.sin(t * 13)) * 1.2 : 0, yun = [[-9, -14, 6.4], [-4, -18.5, 6.8], [3, -19, 6.6], [8, -15, 6.2], [4, -10.5, 6], [-5, -10.5, 6], [0, -14.5, 8]]; c.translate(0, -b);
  c.fillStyle = INK; for (const [a, d, r] of yun) { c.beginPath(); c.arc(a, d, r + 1.5, 0, TAU); c.fill(); } c.fillStyle = '#d9d2c4'; for (const [a, d, r] of yun) { c.beginPath(); c.arc(a, d, r, 0, TAU); c.fill(); } c.fillStyle = '#fffdf6'; for (const [a, d, r] of yun) { c.beginPath(); c.arc(a - 0.3, d - 1.6, r * 0.86, 0, TAU); c.fill(); }
  el(c, -15, -14, 3, 2.4, '#fffdf6', 1.2, 0.5); c.translate(12.5, -18 + ot * 9); c.rotate(ot * 0.55); // kuyruk; baş
  el(c, -4.5, -1, 4, 2, '#4a3a33', 1.2, 0.5); el(c, 1.6, 1, 5.4, 6.4, '#4a3a33', 1.4, -0.35); el(c, -0.6, -4.6, 4.4, 3, '#fffdf6', 1.2); // kulak, yüz, perçem
  const k = saskin ? 2.5 : 1.9, kirp = !saskin && (t * 0.6 + x) % 3 < 0.1; if (!kirp) { el(c, 2.6, -0.6, k, k, '#fff', 0.8); c.fillStyle = INK; c.beginPath(); c.arc(3.1, -0.4, 0.95, 0, TAU); c.fill(); } biyik(c, 2, 4, 3.4, 0.42); c.restore();
}
// x, y: gövdenin ortası; kanat: -1..1
export function drawKus(c, x, y, s, dir, kanat, bagir = false) {
  c.save(); c.translate(x, y); c.scale(s * dir, s); c.beginPath(); c.moveTo(-11, 0); c.lineTo(-21, -5); c.lineTo(-19, 4); c.closePath(); boya(c, '#ffb52e', 1.8); el(c, 0, 0, 14, 11, '#ffd24a', 2.4); el(c, 11, -9, 8, 8, '#ffd24a', 2.4);
  c.beginPath(); c.moveTo(18, -10 - (bagir ? 2 : 0)); c.lineTo(27, -7); c.lineTo(18, -4 + (bagir ? 2 : 0)); c.closePath(); boya(c, '#ff8a2a', 1.8); c.fillStyle = INK; c.beginPath(); c.arc(13, -11, 2, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(4, -2); c.quadraticCurveTo(-8, -4 - kanat * 20, -14, 2 - kanat * 14); c.quadraticCurveTo(-8, 6, 4, 3); c.closePath(); boya(c, '#ffb52e', 1.8); biyik(c, 1, 20, -2, 0.62); c.restore();
}
// sudan dik çıkan balık. y: su yüzeyi; cik: 0..1 ne kadarı dışarıda; buz: soğuktan morarmış
export function drawBalik(c, x, y, z, cik, t, buz = false) {
  c.save(); c.translate(x, y); c.scale(z, z); c.beginPath(); c.rect(-40, -90, 80, 92); c.clip(); c.translate(0, 44 - cik * 48); c.rotate(Math.sin(t * 5) * 0.07); const [a, k, kn] = buz ? ['#9fc4ea', '#e4f1fb', '#6f9fd0'] : ['#3fb6a8', '#d6f4e4', '#ff8a3a'];
  c.beginPath(); c.moveTo(-3, -34); c.quadraticCurveTo(-1, -47, 9, -45); c.quadraticCurveTo(6, -38, 8, -32); c.closePath(); boya(c, kn, 1.6);
  for (const d of [-1, 1]) { c.save(); c.scale(d, 1); c.translate(12, -10); c.rotate(0.5 + Math.sin(t * 9) * 0.25); c.beginPath(); c.moveTo(-2, -4); c.quadraticCurveTo(10, -7, 13, 3); c.quadraticCurveTo(5, 5, -2, 4); c.closePath(); boya(c, kn, 1.6); c.restore(); }
  el(c, 0, -14, 14.5, 24, a, 2); c.save(); c.beginPath(); c.ellipse(0, -14, 13.4, 23, 0, 0, TAU); c.clip(); el(c, 0, 0, 10, 20, k, 0); c.restore();
  for (const d of [-1, 1]) { el(c, d * 6, -25, 5, 5.6, '#fff', 1.6); c.fillStyle = INK; c.beginPath(); c.arc(d * 6 + Math.sin(t * 1.7) * 1.4, -24.500, 2.3, 0, TAU); c.fill(); }
  c.beginPath(); c.ellipse(0, -11, 4.4, 1.6 + Math.abs(Math.sin(t * 11)) * 2, 0, 0, TAU); boya(c, '#7a2036', 1.4); biyik(c, 6, 0, -17, 1.15, '#1b1410'); if (buz) { c.fillStyle = '#ffffffd0'; for (const [q, w] of [[-9, 5], [-4, 7], [4, 6], [9, 4]]) { c.beginPath(); c.moveTo(q - 1.6, -13); c.lineTo(q + 1.6, -13); c.lineTo(q, -13 + w); c.fill(); } }
  c.restore();
}
