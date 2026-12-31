// Menünün işe yaramayan tuşları: resmi çizer, sözü söyletir, şıkları dizer. Metinler sakalar.js'te.
import { drawSoldier, BIYIK, KIL } from './soldiers.js';
import { SAKALAR, adimlar } from './sakalar.js';
import { svg } from './icons.js';
import { calm, FONT } from './fx.js';

const W = 340, H = 196, INK = '#1c1522', ALTIN = '#ffd24a', TAU = Math.PI * 2, YARI = [0, 14, 13, 9, 10, 8.4, 14.4];
const kis = v => Math.max(0, Math.min(1, v)), yum = v => v * v * (3 - 2 * v), zip = v => (v <= 0 ? 0 : v >= 1 ? 1 : 1 - Math.pow(2, -8 * v) * Math.cos(v * 14));
const boya = (c, f, w = 2.4) => { c.fillStyle = f; c.fill(); if (w) { c.strokeStyle = INK; c.lineWidth = w; c.lineJoin = c.lineCap = 'round'; c.stroke(); } };
const kutu = (c, x, y, w, h, r, f, k) => { c.beginPath(); c.roundRect(x, y, w, h, r); boya(c, f, k); };
const yuvar = (c, x, y, rx, ry, f, k) => { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); boya(c, f, k); };
function yazi(c, s, x, y, b, renk = '#fff', kenar = INK, en = 0) {
  c.save(); c.translate(x, y); c.font = `800 ${b}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; const w = c.measureText(s).width; if (en && w > en) c.scale(en / w, en / w);
  if (kenar) { c.strokeStyle = kenar; c.lineWidth = b * 0.24; c.strokeText(s, 0, 0); } c.fillStyle = renk; c.fillText(s, 0, 0); c.restore();
}
function biyik(c, i, x, y, w, renk = '#140d0c', don = 0) {
  const s = w / (2 * YARI[i]), p = new Path2D(BIYIK[i].d); c.save(); c.translate(x, y); c.rotate(don); c.scale(s, s); c.lineJoin = 'round'; c.strokeStyle = '#fff'; c.lineWidth = 1.6; c.stroke(p); c.fillStyle = renk; c.fill(p); c.strokeStyle = INK; c.lineWidth = 0.4; c.stroke(p); c.restore();
}
const asker = (c, army, x, y, z, t, o = {}) => drawSoldier(c, { x, y, z, army, type: 'piyon', lvl: 1, id: 0, dir: 1, back: false, moving: false, cd: 0, t, ...o });
function bardak(c, x, y, s, t) { // ince belli çay
  c.save(); c.translate(x, y); c.scale(s, s); yuvar(c, 0, 0, 15, 4.5, '#f4f1ea', 1.6);
  const d = new Path2D('M-8 -27 Q-9 -18 -5 -13.5 Q-9 -8 -7 -2 Q0 .5 7 -2 Q9 -8 5 -13.5 Q9 -18 8 -27 Z'); c.fillStyle = '#ffffffb0'; c.fill(d); c.save(); c.clip(d); c.fillStyle = '#b8341a'; c.fillRect(-10, -22, 20, 24); c.fillStyle = '#e2662f'; c.fillRect(-10, -22, 20, 3); c.restore(); c.strokeStyle = INK; c.lineWidth = 1.6; c.stroke(d);
  c.strokeStyle = '#ffffffa0'; c.lineWidth = 2; c.lineCap = 'round'; for (const k of [-3.5, 3.5]) { c.beginPath(); for (let i = 0; i <= 6; i++) c.lineTo(k + Math.sin(i * 1.2 + t * 3 + k) * 2.4, -31 - i * 3.2); c.stroke(); } c.restore();
}
function zemin(c, ust, alt, yer) { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, ust); g.addColorStop(1, alt); c.fillStyle = g; c.fillRect(0, 0, W, H); if (yer) { c.fillStyle = yer; c.fillRect(0, 156, W, 40); c.fillStyle = '#0002'; c.fillRect(0, 156, W, 3); } }
const isin = (c, x, y, t, renk) => { c.save(); c.translate(x, y); c.rotate(t * 0.25); c.fillStyle = renk; for (let i = 0; i < 10; i++) { c.rotate(TAU / 10); c.beginPath(); c.moveTo(0, 0); c.lineTo(-22, -260); c.lineTo(22, -260); c.fill(); } c.restore(); };
function balon(c, x, y, s, t, b = 22) { const w = Math.max(54, s.length * b * 0.62 + 24), z = zip(t / 0.5); c.save(); c.translate(x, y); c.scale(z, z); c.beginPath(); c.roundRect(-w / 2, -22, w, 40, 18); c.moveTo(-w / 2 + 16, 16); c.lineTo(-w / 2 - 6, 32); c.lineTo(-w / 2 + 34, 16); boya(c, '#fff'); c.beginPath(); c.roundRect(-w / 2 + 2, -20, w - 4, 36, 16); c.fillStyle = '#fff'; c.fill(); yazi(c, s, 0, -1, b, INK, null); c.restore(); }
function sandik(c, x, y, s, t, acik = 0) { // acik: 0 kapalı, 1 kapağı arkada
  c.save(); c.translate(x, y); c.scale(s, s); if (!acik) { const v = (t % 1.6) < 0.5 ? Math.sin(t * 44) * 0.035 : 0; c.rotate(v); }
  if (acik) { c.beginPath(); c.moveTo(-62, -52); c.lineTo(-54, -84); c.lineTo(54, -84); c.lineTo(62, -52); c.closePath(); boya(c, '#6e431f', 3); yuvar(c, 0, -52, 60, 8, '#2b1608', 3); }
  kutu(c, -64, -52, 128, 52, 6, '#a8672e', 3); for (const k of [-34, -17]) { c.fillStyle = '#0002'; c.fillRect(-62, k, 124, 2); }
  for (const k of [-54, 42]) kutu(c, k, -52, 12, 52, 2, ALTIN, 2.4);
  if (!acik) { c.beginPath(); c.moveTo(-68, -50); c.quadraticCurveTo(-66, -92, -40, -92); c.lineTo(40, -92); c.quadraticCurveTo(66, -92, 68, -50); c.closePath(); boya(c, '#c07a38', 3); for (const k of [-54, 42]) kutu(c, k, -90, 12, 40, 2, ALTIN, 2.4); biyik(c, 2, 0, -70, 46, '#5a2f12'); }
  yuvar(c, 0, -44, 12, 13, ALTIN, 2.6); c.fillStyle = INK; c.beginPath(); c.arc(0, -47, 3.4, 0, TAU); c.fill(); c.fillRect(-1.6, -46, 3.2, 8); c.restore();
}

// Resimler: (tuval, bu adımda geçen saniye, ayar, sürekli saat)
const RESIM = {
  dert(c, t, o, T) { // masada oturan memur; müdür de, müdürün müdürü de odur, yalnızca bıyığı değişir
    zemin(c, '#3f6bb0', '#1d3a70'); kutu(c, 18, 14, 92, 46, 6, '#8a5a2b'); yazi(c, 'DERT', 64, 29, 17, ALTIN); yazi(c, 'MASASI', 64, 47, 15, '#fff'); kutu(c, 262, 18, 58, 74, 4, '#f3e2bd'); biyik(c, 1, 291, 48, 42); yazi(c, 'KAYIP', 291, 78, 12, '#c8102e', null);
    const y = o.isim ? 268 - 18 * zip(t / 0.5) : 250; asker(c, 0, 166, y, 3.05, T, { look: { biyik: o.biyik || 6, kil: 0 } });
    if (o.kagit) { const p = yum(kis((t - 0.5) / 0.9)); if (p < 1) { c.save(); c.translate(86 + 92 * p, 150 - 22 * p - Math.sin(p * Math.PI) * 60); c.rotate(p * 7); c.scale(1 - p * 0.75, 1 - p * 0.75); kutu(c, -17, -22, 34, 44, 3, '#fff'); c.fillStyle = '#9fb0c8'; for (const k of [-12, -4, 4, 12]) c.fillRect(-11, k, 22, 2.4); c.restore(); } }
    kutu(c, 26, 152, 288, 60, 8, '#a06a35', 3); c.fillStyle = '#fff3'; c.fillRect(30, 155, 280, 4); const s = o.isim || 'DERT MEMURU'; kutu(c, 166 - 74, 162, 148, 27, 5, ALTIN); yazi(c, s, 166, 177, 17, INK, null, 134);
    bardak(c, 290, 152, 1.15, T); kutu(c, 40, 140, 40, 12, 2, '#fff'); kutu(c, 43, 129, 40, 12, 2, '#ffeebf');
  },
  dukkan(c, t, o, T) {
    zemin(c, '#ffe3a1', '#f2b15a', '#c98a45'); asker(c, 2, 164, 236, 2.75, T);
    kutu(c, 22, 22, 9, 160, 2, '#7a4a22'); kutu(c, 309, 22, 9, 160, 2, '#7a4a22');
    for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(12 + i * 35.2, 6); c.lineTo(47.2 + i * 35.2, 6); c.lineTo(47.2 + i * 35.2, 34); c.arc(29.6 + i * 35.2, 34, 17.6, 0, Math.PI); c.closePath(); boya(c, i % 2 ? '#fff' : '#d42a36', 2.2); }
    [[1, 62, '2 çay'], [3, 106, '3 çay'], [6, 232, '5 çay'], [4, 278, '1 çay']].forEach(([i, x, s], k) => { const a = Math.sin(T * 1.7 + k) * 0.1; c.save(); c.translate(x, 50); c.rotate(a); c.strokeStyle = INK; c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 24); c.stroke(); biyik(c, i, 0, 28, 40, KIL[k].c); kutu(c, -15, 40, 30, 15, 3, '#fff', 1.5); yazi(c, s, 0, 48.500, 10.5, INK, null); c.restore(); });
    kutu(c, 14, 148, 312, 50, 6, '#a8672e', 3); c.fillStyle = '#fff3'; c.fillRect(18, 151, 304, 4); bardak(c, 292, 148, 1, T);
    if (o.eski) { biyik(c, 2, 84, 136, 62, '#6a5a50', 0.12); c.save(); c.translate(98, 134); c.rotate(-0.4); kutu(c, -11, -4, 22, 8, 3, '#f0c9a0', 1.4); c.restore(); yazi(c, 'AZ KULLANILMIŞ', 164, 176, 18, ALTIN); } else yazi(c, 'BIYIKÇI SEYFİ', 164, 176, 20, ALTIN);
  },
  kac(c, t, o, T) { // satılan bıyık ayaklanıp kaçar
    zemin(c, '#9fdcff', '#d8f3ff', '#8fce5a'); for (let i = 0; i < 4; i++) { const x = ((i * 120 - T * 90) % 480 + 480) % 480 - 60; yuvar(c, x, 154, 26, 16, '#5fae3a', 2.2); }
    const x = 226 + Math.sin(T * 2.2) * 26, z = Math.abs(Math.sin(T * 13)) * 9; for (const d of [-1, 1]) { const a = Math.sin(T * 13 + (d > 0 ? Math.PI : 0)); c.strokeStyle = INK; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + d * 11, 146 - z); c.lineTo(x + d * 11 + a * 12, 168 - Math.max(0, -a) * 10); c.lineTo(x + d * 11 + a * 12 + 8, 168 - Math.max(0, -a) * 10); c.stroke(); }
    biyik(c, 2, x, 128 - z, 96); for (const d of [-9, 9]) { yuvar(c, x + d, 114 - z, 8, 9, '#fff', 2); c.fillStyle = INK; c.beginPath(); c.arc(x + d - 2.5, 115 - z, 3.6, 0, TAU); c.fill(); }
    asker(c, 2, 84 + Math.sin(T * 1.6) * 14, 182, 1.75, T, { moving: true }); if (t < 3) balon(c, 128, 44, 'Tutuuun!', t);
    c.fillStyle = '#fffb'; for (let i = 0; i < 4; i++) { const p = (T * 1.8 + i / 4) % 1; c.beginPath(); c.arc(x - 34 - p * 46, 168 - p * 12, 9 * (1 - p), 0, TAU); c.fill(); }
  },
  sandik(c, t, o, T) { zemin(c, '#5b2f8f', '#2a1250', '#4a2a78'); isin(c, 170, 110, T, '#ffd24a22'); const z = zip(t / 0.6), a = (o.boy - 1) * -120; yuvar(c, 170, 174, 74 * o.boy + 8, 9, '#0005', 0); sandik(c, 170, 174, 1.34 * o.boy * z, T); if (a > 0) yazi(c, o.boy < 0.5 ? '3. sandık' : '2. sandık', 170, 28, 20, ALTIN); else yazi(c, 'GÜNLÜK ÖDÜL', 170, 26, 22, ALTIN); },
  odul(c, t, o, T) {
    zemin(c, '#5b2f8f', '#2a1250', '#4a2a78'); isin(c, 170, 96, T, '#ffd24a30'); yuvar(c, 170, 178, 60, 8, '#0005', 0); sandik(c, 170, 178, 0.62, T, 1); const y = 168 - 78 * zip(t / 0.9), s = zip(t / 0.9);
    c.save(); c.translate(170, y + Math.sin(T * 2.4) * 3); c.scale(s, s);
    if (o.ne === 'kil') { c.save(); c.rotate(Math.sin(T * 1.3) * 0.3); c.strokeStyle = '#fff'; c.lineWidth = 7; c.lineCap = 'round'; const e = () => { c.beginPath(); c.moveTo(-26, 12); c.quadraticCurveTo(0, -18, 28, -6); c.stroke(); }; e(); c.strokeStyle = INK; c.lineWidth = 3.4; e(); c.restore(); }
    else if (o.ne === 'buhar') { const k = 1 - kis((t - 2.6) / 1.6); c.globalAlpha = k; c.strokeStyle = '#fff'; c.lineWidth = 8; c.lineCap = 'round'; for (const d of [-20, 0, 20]) { c.beginPath(); for (let i = 0; i <= 10; i++) c.lineTo(d + Math.sin(i * 0.8 + T * 3 + d) * 7, 28 - i * 6 - (1 - k) * 40); c.stroke(); } }
    else { c.rotate(Math.sin(T * 1.6) * 0.12); c.beginPath(); c.moveTo(-12, -34); c.lineTo(14, -34); c.lineTo(14, 6); c.quadraticCurveTo(16, 14, 34, 16); c.quadraticCurveTo(44, 32, 26, 34); c.lineTo(2, 34); c.quadraticCurveTo(-14, 30, -12, 6); c.closePath(); boya(c, '#2a9d3a', 3); c.save(); c.clip(); c.fillStyle = '#fff'; for (const k of [-24, -10, 4]) c.fillRect(-16, k, 34, 6); c.restore(); yuvar(c, 26, 26, 5, 4, '#f3cdaa', 2); }
    c.restore(); if (o.ne === 'buhar' && t > 3.8) yazi(c, 'Kaçtı.', 170, 84, 22, '#fff');
    if (o.ne !== 'buhar') for (let i = 0; i < 6; i++) { const a = i * 1.05 + T * 0.6, r = 58 + Math.sin(T * 3 + i) * 5, q = 3 + 2 * Math.sin(T * 5 + i * 2); c.fillStyle = '#fff6c8'; c.beginPath(); for (let k = 0; k < 8; k++) c.lineTo(170 + Math.cos(a) * r + Math.cos(k * TAU / 8) * (k % 2 ? q * 0.35 : q * 1.6), y + Math.sin(a) * r * 0.8 + Math.sin(k * TAU / 8) * (k % 2 ? q * 0.35 : q * 1.6)); c.fill(); }
  },
  kursu(c, t, o, T) {
    zemin(c, '#4fa3ff', '#bfe3ff', '#7cc043'); isin(c, 170, 90, T, '#ffffff26');
    for (const [a, x, h, s, r, l] of [[1, 84, 34, '2', '#cfd8e2', { biyik: 6, kil: 3 }], [3, 256, 22, '3', '#d59a5b', { biyik: 5, kil: 2 }], [0, 170, 54, '1', ALTIN, { biyik: 6, kil: 0 }]]) { const p = zip((t - (s === '1' ? 0.5 : s === '2' ? 0.25 : 0)) / 0.5), y = 190 - h * p; kutu(c, x - 42, y, 84, h + 12, 5, r, 3); yazi(c, s, x, y + 19, 24, '#fff'); asker(c, a, x - 4, y + 1, 1.6, T, { look: l, id: a, cheer: a === 0 ? 4 : 0 }); }
    if (t > 1) { const p = yum(kis((t - 1) / 0.8)); biyik(c, 6, 170, 92, 20 + 190 * p); } // birincinin bıyığı kürsüye sığmaz
  },
  cetvel(c, t, o, T) {
    zemin(c, '#ffe9b8', '#f5c97a'); asker(c, 0, 262, 196, 2.2, T, { dir: -1, look: { biyik: 6, kil: 0 } }); kutu(c, 18, 112, 304, 58, 6, '#ffd24a', 3); c.fillStyle = INK; for (let i = 0; i <= 28; i++) { const u = i % 5 ? (i % 5 === 0 ? 20 : 11) : 22; c.fillRect(29 + i * 10, 114, i % 5 ? 1.6 : 2.6, u); if (i % 5 === 0) yazi(c, String(i / 5), 30 + i * 10, 148, 15, INK, null); }
    if (!o.yok) { c.strokeStyle = INK; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(30, 104); c.quadraticCurveTo(36, 96, 44, 101); c.stroke(); }
    const x = 44 + 70 * (1 - yum(kis(t / 0.8))) + Math.sin(T * 1.4) * 5, y = 86 + Math.cos(T * 1.1) * 3; c.strokeStyle = INK; c.lineWidth = 15; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + 26, y + 26); c.lineTo(x + 62, y + 62); c.stroke(); c.strokeStyle = '#8a5a2b'; c.lineWidth = 9; c.stroke();
    c.save(); c.beginPath(); c.arc(x, y, 35, 0, TAU); boya(c, '#eaf7ff', 9); c.strokeStyle = '#cfd8e2'; c.lineWidth = 4; c.stroke(); c.beginPath(); c.arc(x, y, 32, 0, TAU); c.clip(); if (o.yok) yazi(c, '?', x, y + 2, 44, '#c8102e'); else { c.strokeStyle = INK; c.lineWidth = 8; c.beginPath(); c.moveTo(x - 20, y + 9); c.quadraticCurveTo(x, y - 18, x + 22, y - 2); c.stroke(); } c.restore();
    yazi(c, o.yok ? '0 cm' : '3 mm', 156, 60, 32, o.yok ? '#ff7a5c' : '#fff');
  },
  rica(c, t, o, T) {
    zemin(c, '#ff9dc0', '#ffd9a8', '#e88a9a'); isin(c, 170, 120, T, '#ffffff22'); asker(c, 0, 164, 244, 2.95, T, { look: { biyik: 1, kil: 0 }, cheer: 0 });
    if (o.cay) bardak(c, 262, 178, 1.9, T);
    if (o.aglar) for (let i = 0; i < 8; i++) { const p = (T * 1.1 + i / 8) % 1, d = i % 2 ? 1 : -1; c.save(); c.translate(172 + d * (12 + p * 46), 92 + p * p * 96 - p * 14); c.globalAlpha = 1 - p * p; c.beginPath(); c.moveTo(0, -9); c.quadraticCurveTo(7, 2, 0, 6); c.quadraticCurveTo(-7, 2, 0, -9); boya(c, '#7fd0ff', 1.6); c.restore(); }
    else for (let i = 0; i < 5; i++) { const p = (T * 0.4 + i / 5) % 1, x = [34, 78, 262, 306, 100][i] + Math.sin(T * 2 + i) * 8, y = 180 - p * 170, q = 7 + (i % 3) * 2; c.save(); c.globalAlpha = Math.sin(p * Math.PI) * 0.9; c.translate(x, y); c.beginPath(); c.moveTo(0, q); c.bezierCurveTo(-q * 2, -q * 0.4, -q * 0.7, -q * 1.6, 0, -q * 0.5); c.bezierCurveTo(q * 0.7, -q * 1.6, q * 2, -q * 0.4, 0, q); boya(c, '#ff4a6a', 1.6); c.restore(); }
  },
  dil(c, t, o, T) {
    zemin(c, '#1f9d8b', '#0d5a63', '#0f6f6a'); const a = o.ordu || 0, y = 238; asker(c, a, 118, y, 2.75, T, a ? {} : { look: { biyik: 2, kil: 0 } });
    if (o.kus) { const z = Math.abs(Math.sin(T * 5)) * 3; c.save(); c.translate(104, 40 - z); yuvar(c, 0, 0, 14, 11, '#ffd24a', 2.4); yuvar(c, 11, -9, 8, 8, '#ffd24a', 2.4); c.beginPath(); c.moveTo(18, -10); c.lineTo(27, -7); c.lineTo(18, -4); c.closePath(); boya(c, '#ff8a2a', 1.8); c.fillStyle = INK; c.beginPath(); c.arc(13, -11, 2, 0, TAU); c.fill(); c.beginPath(); c.moveTo(-3, -2); c.quadraticCurveTo(-18, -10 - z * 3, -16, 4); c.closePath(); boya(c, '#ffb52e', 1.8); biyik(c, 1, 20, -2, 15); c.restore(); }
    balon(c, 246, 64, o.laf || 'Merhaba!', t, 24);
  },
  reklam(c, t, o, T) {
    zemin(c, '#fff', '#ffe9b8'); isin(c, 170, 100, T, '#ff5a5222'); c.save(); c.beginPath(); c.roundRect(20, 46, 30, 120, 12); boya(c, '#fff', 3); c.clip(); for (let i = -2; i < 9; i++) { c.fillStyle = i % 2 ? '#d42a36' : '#2a62c8'; c.beginPath(); const y = 40 + i * 22 + (T * 24) % 44; c.moveTo(16, y + 14); c.lineTo(54, y - 6); c.lineTo(54, y + 5); c.lineTo(16, y + 25); c.fill(); } c.restore(); kutu(c, 16, 38, 38, 12, 5, ALTIN); kutu(c, 16, 162, 38, 12, 5, ALTIN);
    yazi(c, 'BERBER NURİ', 170, 30, 29, '#d42a36', '#fff'); const z = 1 + Math.sin(T * 6) * 0.03; yazi(c, 'Bıyık iki çay', 150, 74, 21 * z, INK, null); yazi(c, 'Sakal üç çay', 150, 98, 21 * z, INK, null); yazi(c, 'Kulak bizden ikram!', 148, 124, 18, '#d42a36', null, 168); c.save(); c.translate(150, 158); c.scale(z, z); kutu(c, -78, -16, 156, 32, 16, '#2a9d3a'); yazi(c, 'HEMEN TIRAŞ OL', 0, 1, 16); c.restore();
    asker(c, 3, 290, 192, 1.8, T, { dir: -1, look: { biyik: 5, kil: 2 } });
  },
  sevinc(c, t, o, T) { zemin(c, '#4fa3ff', '#bfe3ff', '#7cc043'); isin(c, 170, 100, T, '#ffffff33'); [[1, 66, 1], [2, 274, 3], [3, 118, 2]].forEach(([a, x, s]) => asker(c, a, x, 172, 1.5, T, { cheer: s, id: a })); asker(c, 0, 196, 184, 2, T, { cheer: 1, id: 4, look: { biyik: 6, kil: 0 } }); for (let i = 0; i < 26; i++) { const p = (T * 0.35 + i * 0.137) % 1; c.fillStyle = ['#ffd24a', '#ff5a52', '#5fa8ff', '#2a9d3a'][i % 4]; c.save(); c.translate((i * 53) % W + Math.sin(T * 2 + i) * 8, p * H); c.rotate(T * 3 + i); c.fillRect(-4, -2.5, 8, 5); c.restore(); } },
  cali(c, t, o, T) {
    zemin(c, '#223a6b', '#4a6fa8', '#3f7d3a'); yuvar(c, 286, 36, 17, 17, '#fff6c8', 0); yuvar(c, 279, 32, 15, 15, '#2a4478', 0); for (const [x, y] of [[40, 28], [96, 50], [210, 22], [150, 34], [318, 80], [24, 84]]) { c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, 1.6 + Math.sin(T * 3 + x) * 0.6, 0, TAU); c.fill(); }
    const s = o.sus ? 0 : Math.sin(T * 9) * (T % 2.4 < 0.6 ? 3 : 0.4); c.save(); c.translate(s, 0); asker(c, 0, 176, 206, 2.35, T, { look: { biyik: 1, kil: 0 } });
    c.beginPath(); for (const [x, y, r] of [[84, 156, 34], [112, 130, 34], [152, 116, 33], [200, 118, 34], [238, 136, 32], [258, 160, 30], [170, 160, 60]]) { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); } c.strokeStyle = INK; c.lineWidth = 7; c.stroke(); c.fillStyle = '#4fae35'; c.fill(); c.fillStyle = '#7fd24a'; for (const [x, y] of [[104, 122], [148, 104], [196, 106], [234, 126], [128, 150], [216, 154], [78, 150]]) { c.beginPath(); c.ellipse(x, y, 13, 6, -0.4, 0, TAU); c.fill(); }
    const g = (T % 3.1) < 0.12; for (const d of [-13, 13]) { yuvar(c, 172 + d, 134, 10, g ? 1.5 : 11, '#fff', 2.4); if (!g) { c.fillStyle = INK; c.beginPath(); c.arc(172 + d + Math.sin(T * 1.3) * 4, 135, 4.6, 0, TAU); c.fill(); } }
    c.restore();
    if (o.tirtil) { const x = 172 + Math.min(70, t * 22) * (o.sus ? 1 : 1), y = 160; c.save(); c.translate(x, y); for (let i = -3; i <= 3; i++) { const z = Math.abs(Math.sin(T * 4 + i * 0.7)) * 7; yuvar(c, i * 13, -z, 10, 10, i % 2 ? '#1d1614' : '#3a2a24', 2); } yuvar(c, 50, -4, 12, 12, '#3a2a24', 2.2); for (const d of [46, 55]) { yuvar(c, d, -7, 4, 4.6, '#fff', 1.4); c.fillStyle = INK; c.beginPath(); c.arc(d + 1, -6, 1.9, 0, TAU); c.fill(); } c.restore(); if (o.sus) yazi(c, '...', x + 50, 132, 26, '#fff'); }
    else biyik(c, 1, 172 + s, 158, 104);
  },
};

const BIYIKCA = ['bıyık', 'bıyıcık', 'bıyıık', 'bıbıyık'];
const biyikca = s => { let n = 0; return s.replace(/[\p{L}\p{N}']+/gu, w => { const b = BIYIKCA[(w.length + n++) % 4]; return w[0] === w[0].toLocaleUpperCase('tr') && w[0] !== w[0].toLocaleLowerCase('tr') ? 'B' + b.slice(1) : b; }); };

// soyle(id | null): kaydı çalar (null = sus); ses(ad, güç): kısa ses. menu: bıyıkçaya çevrilecek pencere
export function createSaka(root, menu, { soyle, ses }) {
  const kart = root.firstElementChild, q = s => kart.querySelector(s), cv = q('canvas'), c = cv.getContext('2d'), sahne = q('.sahne'), soz = q('p'), alt = q('.siklar'), arac = q('.arac');
  let S = null, ad = '', N = null, giris = 0, no = 0, eski = [], saatler = []; const sayac = {};
  const sonra = (f, ms) => { const k = no; saatler.push(setTimeout(() => { if (k === no && !root.hidden) f(); }, ms)); };
  cv.width = W * 2; cv.height = H * 2;

  function kare(simdi) {
    if (root.hidden) return; requestAnimationFrame(kare); const T = simdi / 1000, t = calm() ? 9 : (simdi - giris) / 1000;
    c.setTransform(2, 0, 0, 2, 0, 0); c.clearRect(0, 0, W, H); RESIM[N.r](c, t, N.o || {}, calm() ? 1 : T);
  }
  const turkce = () => { for (const [n, s] of eski) n.textContent = s; eski = []; };
  function cevir() { for (const e of [menu, kart]) { const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); while (w.nextNode()) if (w.currentNode.textContent.trim()) eski.push([w.currentNode, w.currentNode.textContent]); } for (const [n, s] of eski) n.textContent = biyikca(s); }

  const ARAC = {
    puan(n, dolu) { // beşten az veren düzeltilir
      for (let i = 1; i <= 5; i++) { const b = document.createElement(dolu ? 'span' : 'button'); b.className = 'by'; b.classList.toggle('on', i <= n); if (!dolu) { b.setAttribute('aria-label', `${i} bıyık`); b.onclick = () => { verilen = i; git(i < 5 ? 'az' : 'bes'); }; } b.innerHTML = `<svg viewBox="-14 -7 28 15" aria-hidden="true"><path d="${BIYIK[2].d}"/></svg>`; arac.append(b); }
    },
    dolu() { ARAC.puan(5, true); },
    duzelt() { ARAC.puan(verilen, true); [...arac.children].forEach((b, i) => { if (i >= verilen) sonra(() => { b.classList.add('on'); ses('tik', 0.5); }, 900 + (i - verilen) * 380); }); },
    carpi() { // çarpı dört kez kaçar, sonra yorulur
      const x = document.createElement('button'), Y = [[90, 8], [6, 74], [60, 78], [34, 34], [88, 60]]; let k = 0, son = 0; x.className = 'carpi'; x.textContent = '✕'; x.setAttribute('aria-label', 'Reklamı kapat');
      const yer = () => { x.style.left = Y[k][0] + '%'; x.style.top = Y[k][1] + '%'; }; yer(); sahne.append(x);
      x.onclick = () => { if (performance.now() - son < 120) return; son = performance.now(); if (k === 4) { git('c'); return; } k++; yer(); ses('savur', 0.5); if (k === 4) x.classList.add('yorgun'); };
    },
  };
  let verilen = 5;

  function git(h) {
    if (Array.isArray(h)) { const k = ad + h[0]; h = h[(sayac[k] = (sayac[k] ?? -1) + 1) % h.length]; }
    if (h === null) { kapat(); return; }
    turkce(); no++; saatler.forEach(clearTimeout); saatler = []; N = S[h]; giris = performance.now(); sahne.querySelectorAll('.carpi').forEach(x => x.remove());
    kart.dataset.adim = h; soz.textContent = N.soz; arac.textContent = ''; alt.textContent = ''; q('.x').hidden = N.arac === 'carpi';
    if (N.satir) { const l = document.createElement('ol'); for (const [n, a, b] of N.satir) { const li = document.createElement('li'); for (const [e, s] of [['i', n], ['b', a], ['small', b]]) { const y = document.createElement(e); y.textContent = s; li.append(y); } l.append(li); } arac.append(l); }
    if (N.arac) ARAC[N.arac](0);
    if (h === 'kil') { let k = 0; try { k = +localStorage.getItem('sw-kil') || 0; localStorage.setItem('sw-kil', ++k); } catch { k++; } const s = document.createElement('small'); s.textContent = `Bıyık kılların: ${k} / 10.000`; arac.append(s); }
    for (const [s, sonraki] of N.d) { const b = document.createElement('button'); b.textContent = s; b.onclick = () => git(sonraki); alt.append(b); }
    kart.classList.remove('gel'); void kart.offsetWidth; kart.classList.add('gel'); soyle(`k-${ad}-${h}`);
    if (N.etki === 'biyikca') { cevir(); sonra(() => git('don'), 7000); }
  }
  function ac(k) {
    S = SAKALAR[k]; ad = k; root.setAttribute('aria-label', S.ad); q('h3').textContent = S.ad; q('.kim').textContent = S.kim; root.hidden = false; sayac[k] = (sayac[k] ?? -1) + 1; git(S.bas[sayac[k] % S.bas.length]); requestAnimationFrame(kare);
  }
  function kapat() { if (root.hidden) return; turkce(); no++; saatler.forEach(clearTimeout); saatler = []; root.hidden = true; soyle(null); }
  root.addEventListener('click', e => { if (e.target === root || e.target.closest('.x')) kapat(); });
  window.addEventListener('keydown', e => { if (e.key === 'Escape') kapat(); });

  const izgara = menu.querySelector('.sakalar');
  for (const [k, s] of Object.entries(SAKALAR)) { const b = document.createElement('button'); b.dataset.saka = k; b.innerHTML = svg(s.ic); const y = document.createElement('span'); y.textContent = s.ad; b.append(y); if (k === 'odul') { const n = document.createElement('em'); n.textContent = '1'; b.append(n); } b.onclick = () => { const n = b.querySelector('em'); if (n) n.remove(); ac(k); }; izgara.append(b); }
  return { ac, kapat, acik: () => !root.hidden, kayitlar: Object.entries(SAKALAR).flatMap(([k, s]) => adimlar(s).map(([a]) => `k-${k}-${a}`)), ciz: (cx, r, t, o) => RESIM[r](cx, t, o || {}, t) };
}
