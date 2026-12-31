// 1. örnek: KAÇAK BIYIK. Bıyık kesilince bacaklanıp kaçar, uğradığı herkeste bir bıyık bırakır, sonunda evine döner.
import * as O from './ortak.js';
const { W, H, L, TAU, INK, ALTIN, ara, kis, mix, yum, cik, gir, geri, yay, ic, yazi, balon, patla, asker, kacak, foto, FOTO, biyik, yuzde } = O;
const TV = [W / 2, 172, 352, 199], KY = 556, YER = 806; // televizyon, kartın ortası, çimen çizgisi
export const ad = 'Kaçak Bıyık';
const S = [ // başlangıç, bitiş, fotoğraf, unvan, alt yazı, kart boyu, bıyık, konma anı
  { a: 3.1, b: 9.9, k: 'cay', u: 'ÇAY NAZIRI', s: 'Savaştan önce iki bardak şart', w: 302, h: 340 },
  { a: 9.9, b: 14.6, k: 'ok', u: 'HAVA KUVVETLERİ KOMUTANI', s: 'Ok nereyi gösteriyorsa bıyık oraya', w: 302, h: 340, m: 1, kon: 11.7 },
  { a: 14.6, b: 19.2, k: 'araba', u: 'ULAŞTIRMA PAŞASI', s: 'Önce kemer, sonra bıyık', w: 302, h: 340, m: 2, kon: 16.6 },
  { a: 19.2, b: 24, k: 'silah', u: 'SİLAHTAR AĞA', s: 'İki elle tutar, tek bıyıkla yönetir', w: 302, h: 340, m: 3, kon: 21.2 },
  { a: 24, b: 28.6, k: 'kubbe', u: 'SELFİ NAZIRI', s: 'Fotoğraf bulanık, bıyık net', w: 302, h: 340, m: 4, kon: 26 },
  { a: 28.6, b: 33.8, k: 'divan', u: 'BIYIK DİVANI', s: 'Kadro tam, bıyıklar tamam', w: 336, h: 270, kon: 30.4 },
  { a: 33.8, b: 39.3, k: 'cay', u: 'MUTLU SON', s: 'Bıyık evine döndü', w: 250, h: 262, don: 1 },
];
export const ses = [[2.2, 'pat', 1], [L + 2.2, 'pat', 1], [5.75, 'sak', 0.7], [6.35, 'sak', 1], [7.0, 'boing', 0.7], [8.35, 'boing', 0.8], ...S.filter(s => s.kon).flatMap(s => [[s.kon, 'pop', 1], [s.kon + 0.7, 'boing', 0.7]]), [30.9, 'pop', 1], [31.35, 'pop', 0.8], [31.7, 'pop', 0.8], [35.3, 'pop', 1], [35.6, 'cin', 0.8], [15.5, 'dut', 0.6]];
const yolda = (t, t0, t1, a, b, h) => { const p = ara(t, t0, t1); return [mix(a[0], b[0], p), mix(a[1], b[1], p) - Math.sin(p * Math.PI) * h, p]; };

function zemin(c, t) {
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1d4fa8'); g.addColorStop(0.55, '#123a80'); g.addColorStop(1, '#0a2350'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.save(); c.translate(W / 2, KY); c.rotate(t * 0.12); c.fillStyle = '#ffffff0d'; for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * 900, Math.sin(a) * 900); c.lineTo(Math.cos(a + 0.22) * 900, Math.sin(a + 0.22) * 900); c.fill(); } c.restore();
  c.save(); c.globalAlpha = 0.09; for (let i = 0; i < 15; i++) { const x = (i * 97 + t * 14) % (W + 80) - 40, y = (i * 173 + 60) % 760; c.save(); c.translate(x, y); c.rotate(Math.sin(t + i) * 0.2); biyik(c, 1 + i % 6, 46, { renk: '#fff', duz: 1, tel: '#fff' }); c.restore(); } c.restore();
}
function cimen(c, t) {
  c.fillStyle = INK; c.beginPath(); c.moveTo(0, YER - 17); for (let x = 0; x <= W; x += 10) c.lineTo(x, YER - 20 + Math.sin(x * 0.021) * 4); c.lineTo(W, H); c.lineTo(0, H); c.fill();
  c.fillStyle = '#6db944'; c.beginPath(); c.moveTo(0, YER - 12); for (let x = 0; x <= W; x += 10) c.lineTo(x, YER - 15 + Math.sin(x * 0.021) * 4); c.lineTo(W, H); c.lineTo(0, H); c.fill(); c.strokeStyle = '#4c9130'; c.lineWidth = 2.5; c.lineCap = 'round'; for (let i = 0; i < 26; i++) { const x = O.rnd(i) * W, y = YER + 2 + O.rnd(i + 40) * 30; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 2, y - 6); c.moveTo(x + 4, y); c.lineTo(x + 6, y - 5); c.stroke(); }
}
function televizyon(c, t) {
  const v = t % L, vur = v - 2.2, sal = vur > 0 && vur < 0.6 ? Math.sin(vur * 42) * 0.05 * (1 - vur / 0.6) : v < 2.2 ? Math.sin(t * 3) * 0.008 - 0.03 : 0; c.save(); c.translate(TV[0], TV[1]); c.rotate(sal);
  c.strokeStyle = INK; c.lineWidth = 7; c.beginPath(); c.moveTo(-120, -90); c.lineTo(-104, -260); c.moveTo(120, -90); c.lineTo(104, -260); c.stroke(); c.strokeStyle = '#d9a441'; c.lineWidth = 3.5; c.stroke();
  O.cerceve(c, TV[2], TV[3], 14); video(c, -TV[2] / 2, -TV[3] / 2, TV[2], TV[3]);
  for (let i = 0; i < 30; i++) { const P = 2 * (TV[2] + TV[3] + 11), d = i / 30 * P, w = TV[2] + 11, h = TV[3] + 11; let x, y; if (d < w) [x, y] = [d, 0]; else if (d < w + h) [x, y] = [w, d - w]; else if (d < 2 * w + h) [x, y] = [w - (d - w - h), h]; else [x, y] = [0, h - (d - 2 * w - h)]; const on = (i + Math.floor(t * 4)) % 3 === 0; c.fillStyle = on ? '#fffbe0' : '#d2452f'; c.strokeStyle = INK; c.lineWidth = 1.5; c.beginPath(); c.arc(x - w / 2, y - h / 2, 3.6, 0, TAU); c.fill(); c.stroke(); }
  c.restore();
  if (ic(v, 1.35, 2.2)) { const p = ara(v, 1.35, 2.2); O.terlik(c, mix(W + 60, 262, p), mix(640, 176, p) - Math.sin(p * Math.PI) * 60, 1.15, p * 9); }
  if (ic(v, 2.2, 3.2)) { const p = ara(v, 2.2, 3.2); O.terlik(c, 262 + p * 40, 176 + gir(p) * 760, 1.15, 9 + p * 5); } patla(c, 250, 150, 'PAT!', vur, { b: 44 });
}
const video = O.video;
function unvan(c, s, t) { const p = geri(ara(t, s.a + 0.25, s.a + 0.7)), q = cik(ara(t, s.a + 0.5, s.a + 0.95)), y = ara(t, s.b - 0.3, s.b); c.save(); c.globalAlpha = 1 - y; yazi(c, s.u, W / 2, 317, 31, { renk: ALTIN, olc: Math.max(0, p), en: 366 }); yazi(c, s.s, W / 2, 349, 18.5, { sil: q, kenar: 4, en: 366 }); c.restore(); }
function kart(c, s, t, ust, u, o) { // düşerek girer, savrularak çıkar; kartın yerel sistemindeki dönüştürücüyü verir
  const g = ara(t, s.a, s.a + 0.7), q = gir(ara(t, s.b - 0.45, s.b)), y = s.don ? 508 : KY, d = (1 - yay(g)) * -0.25 + q * -0.5 + Math.sin(t * 1.3) * 0.012; c.save(); c.translate(W / 2 - q * 480, mix(-260, y, yay(g)) - q * 60); c.rotate(d); O.cerceve(c, s.w, s.h); const m = foto(c, s.k, s.w, s.h, u, ust, o); return m;
}
const EN = 74; // bıyığın yerdeki boyu
export function ciz(c, t) {
  zemin(c, t); const s = S.find(q => ic(t, q.a, q.b));
  if (t < 3.3) { const p = yay(ara(t, 0.15, 0.8)), y = gir(ara(t, 2.85, 3.25)); c.save(); c.globalAlpha = 1 - y; O.logo(c, W / 2, 470 - y * 60, 56, { olc: p }); yazi(c, 'EMEĞİ GEÇENLER', W / 2, 530 - y * 60, 27, { olc: yay(ara(t, 0.6, 1.2)) }); c.save(); c.translate(W / 2, 585 - y * 60); c.scale(yay(ara(t, 0.9, 1.5)) || 0.001, yay(ara(t, 0.9, 1.5)) || 0.001); biyik(c, 1, 150, { kenar: 1.4 }); c.restore(); yazi(c, 'Televizyon yine yan yatmış…', W / 2, 660, 17, { sil: ara(t, 0.9, 1.3) * (1 - ara(t, 2.2, 2.4)), kenar: 4 }); c.restore(); }
  cimen(c, t); televizyon(c, t); if (s) unvan(c, s, t);
  const son = s && s.don, ks = [];
  if (s && s.k === 'cay' && !son) {
    const u = yum(ara(t, 4.5, 5.3)) * (1 - yum(ara(t, 8.5, 9.1))), kop = 6.35, m = kart(c, s, t, x => { if (t >= kop) O.yama(x); }, u), [bx, by] = m(O.HK[0], O.HK[1]), bw = O.HK[2] * (m(1, 0)[0] - m(0, 0)[0]);
    if (ic(t, 5.1, 6.9)) { const g = cik(ara(t, 5.1, 5.6)), y = gir(ara(t, 6.5, 6.9)), sn = v => Math.max(0, 1 - Math.abs(v) / 0.16), ac = 0.42 * (1 - Math.max(sn(t - 5.75), sn(t - 6.35))); O.makas(c, mix(330, bx + 62, g) + y * 260, mix(260, by + 8, g), 1.55, ac, -1.45); }
    if (t >= kop) { const p = ara(t, kop, 6.75), z = Math.sin(ara(t, 7, 7.35) * Math.PI) * 16; if (t < 8.35) { kacak(c, bx + Math.sin(t * 60) * 2 * (1 - p), by - geri(p) * 34 - z, mix(bw, bw * 1.02, p), t, { goz: yay(ara(t, 6.6, 7)), bacak: yay(ara(t, 6.95, 7.35)), sok: t < 7.5, bak: t < 7.1 ? 0 : t < 7.7 ? -0.04 : 0.05 }); } }
    if (ic(t, 7.35, 8.3)) balon(c, bx + 18, by - 78, 'Ben kaçtım!', { t: t - 7.35, b: 21 }); if (ic(t, 8.6, 9.7)) balon(c, bx + 8, by + 34, 'Bıyığım?!', { t: t - 8.6, b: 23, alt: 1 });
    patla(c, bx - 60, by - 92, 'ŞAK!', t - kop, { b: 40 }); O.toz(c, bx, by, t - kop, { r: 60 }); c.restore();
    if (t >= 8.35) { const [x, y, p] = yolda(t, 8.35, 8.85, [W / 2 + bx, KY + by - 34], [250, YER - 26], 70); if (p < 1) kacak(c, x, y, mix(bw, EN, p), t, { don: p * TAU }); else { const q = (t - 8.85) * 260; kacak(c, 250 + q, YER - 26, EN, t, { kos: 1, bak: -0.05, sok: 1 }); } }
    if (t > 9) kovala(c, t, (t - 9) * 270 - 50);
  } else if (s && s.kon && s.k !== 'divan') {
    const b = FOTO[s.k].b, git = s.kon + 0.7, yak = yum(ara(t, s.a + 0.8, s.a + 1.5)), son1 = s.b - 0.3; let m;
    m = kart(c, s, t, x => {
      if (s.k === 'ok' && ic(t, s.a + 0.8, s.kon + 0.1)) { x.save(); x.globalAlpha = 0.5 + 0.5 * Math.sin(t * 16); x.strokeStyle = '#7dffd8'; x.lineWidth = 16; x.lineJoin = 'round'; x.beginPath(); for (const [px, py] of [[494, 421], [613, 425], [618, 607], [755, 626], [545, 768], [340, 612], [480, 600]]) x.lineTo(px, py); x.closePath(); x.stroke(); x.restore(); for (let i = 0; i < 3; i++) { const q = (t * 1.6 + i / 3) % 1; x.save(); x.globalAlpha = Math.sin(q * Math.PI); x.fillStyle = '#7dffd8'; x.strokeStyle = INK; x.lineWidth = 6; x.beginPath(); const y = 800 + q * 340; x.moveTo(505, y); x.lineTo(595, y); x.lineTo(550, y + 50); x.closePath(); x.stroke(); x.fill(); x.restore(); } }
      const p = yay(ara(t, git - 0.1, git + 0.45)); if (t > git - 0.1) yuzde(x, b, w => { x.scale(p, p); biyik(x, s.m, w); });
    }, yak);
    const [bx, by] = m(b[0], b[1]), bw = b[2] * (m(1, 0)[0] - m(0, 0)[0]);
    if (s.k === 'kubbe' && ic(t, s.a + 0.7, s.b - 0.4)) { const q = ara(t, s.a + 0.7, s.kon + 0.9), zx = q < 1 ? Math.sin(t * 7) * 60 * (1 - q) : 0, zy = q < 1 ? Math.cos(t * 5) * 70 * (1 - q) : 0, R = q < 1 ? 58 : 50, on = q >= 1; c.strokeStyle = on ? '#6dff7a' : '#ffe14a'; c.lineWidth = 3.5; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { c.beginPath(); c.moveTo(bx + zx + i * R * 1.25, by + zy + j * R * 0.5); c.lineTo(bx + zx + i * R * 1.25, by + zy + j * R * 0.8); c.lineTo(bx + zx + i * R * 0.95, by + zy + j * R * 0.8); c.stroke(); } if (on) yazi(c, 'ODAK: BIYIK', bx, by + 62, 17, { renk: '#6dff7a', kenar: 4 }); }
    if (ic(t, s.kon, git)) kacak(c, bx + Math.sin(t * 55) * 2.5, by, bw * 0.95, t, { goz: 1, bacak: 0.55, bak: Math.sin(t * 9) * 0.05 });
    patla(c, bx + (s.k === 'araba' ? 70 : -70), by - 100, { ok: 'HOP!', araba: 'KLİK!', silah: 'HAZIR OL!', kubbe: 'ÇEK!' }[s.k], t - s.kon, { b: s.k === 'silah' ? 30 : 38, sure: 0.7 }); O.toz(c, bx, by, t - git + 0.05, { r: Math.max(40, bw * 0.45) }); if (ic(t, git + 0.4, son1)) O.pirilti(c, bx, by, bw * 0.62, t);
    c.restore(); const gel = s.kon - 0.5;
    if (ic(t, gel - 0.85, gel)) { const x = -50 + (t - gel + 0.85) * 210; if (s.k === 'araba') oto(c, x, YER - 12, t); else kacak(c, x, YER - 26, EN, t, { kos: 1, bak: 0.05 }); if (s.k === 'araba') balon(c, x + 20, YER - 72, 'Düt düt!', { t: t - gel + 0.6, b: 17, sol: 1 }); }
    if (ic(t, gel, s.kon)) { const [x, y, p] = yolda(t, gel, s.kon, [128, YER - 26], [W / 2 + bx, KY + by], 70); if (s.k === 'araba') oto(c, 128 + p * 300, YER - 12, t, 1); kacak(c, x, y, mix(EN, bw * 0.95, p), t, { don: p * TAU }); }
    if (t >= git) { const [x, y, p] = yolda(t, git, git + 0.45, [W / 2 + bx, KY + by], [250, YER - 26], 60); if (p < 1) kacak(c, x, y, mix(bw * 0.95, EN, p), t, { don: p * TAU }); else kacak(c, 250 + (t - git - 0.45) * 230, YER - 26, EN, t, { kos: 1, bak: -0.05, sok: 1 }); }
    if (t > git + 0.25) kovala(c, t, (t - git - 0.25) * 250 - 60);
  } else if (s && s.k === 'divan') {
    const f = FOTO.divan, u = yum(ara(t, s.a + 0.7, s.a + 1.5)) * (1 - yum(ara(t, 32.15, 32.7))), dur = [[30.4, f.h1], [30.9, f.b2], [31.35, f.b], [31.8, f.h2]], m = kart(c, s, t, x => { for (const [z, b, i] of [[30.95, f.b2, 6], [31.4, f.b, 1]]) if (t > z) yuzde(x, b, w => { const p = yay(ara(t, z, z + 0.5)); x.scale(p, p); biyik(x, i, w); }); }, u, { kay: gezin(t, dur) }), sc = m(1, 0)[0] - m(0, 0)[0];
    for (const [z, b] of [dur[0], dur[3]]) if (t > z + 0.15) { const [x, y0] = m(b[0], b[1]), y = Math.min(y0, 40), p = 1 + 1.6 * (1 - cik(ara(t, z + 0.15, z + 0.4))); c.save(); c.translate(kis(x, -110, 110), y + 74); c.rotate(-0.16); c.scale(p, p); c.globalAlpha = ara(t, z + 0.15, z + 0.3); O.yol(c, -41, -14, 82, 28, 7); c.fillStyle = '#c8202fee'; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2.5; O.yol(c, -37.5, -10.5, 75, 21, 5); c.stroke(); yazi(c, 'HAKİKİ', 0, 1.5, 17, { kenar: 0 }); c.restore(); }
    for (const [z, b] of dur) { const [x, y] = m(b[0], b[1]); O.toz(c, x, y, t - z, { r: 34 }); }
    if (t < 32.2 && t >= 30.4) { let i = dur.findLastIndex(q => t >= q[0]); const a = m(dur[i][1][0], dur[i][1][1]), n = dur[i + 1], p = n ? ara(t, n[0] - 0.28, n[0]) : 0, b = n ? m(n[1][0], n[1][1]) : a; kacak(c, mix(a[0], b[0], p), mix(a[1], b[1], p) - Math.sin(p * Math.PI) * 60 - 2, 70, t, { bacak: 0.6, don: p * TAU }); } c.restore();
    const P0 = q => { const [x, y] = m(q[0], q[1]); return [W / 2 + x, KY + y]; };
    if (ic(t, 29.1, 29.9)) kacak(c, -50 + (t - 29.1) * 190, YER - 26, EN, t, { kos: 1 }); if (ic(t, 29.9, 30.4)) { const [x, y, p] = yolda(t, 29.9, 30.4, [102, YER - 26], P0(f.h1), 60); kacak(c, x, y, mix(EN, 54, p), t, { don: p * TAU }); } if (t >= 32.2) { const [x, y, p] = yolda(t, 32.2, 32.7, P0(f.h2), [260, YER - 26], 60); if (p < 1) kacak(c, x, y, mix(54, EN, p), t, { don: p * TAU }); else kacak(c, 260 + (t - 32.7) * 200, YER - 26, EN, t, { kos: 1, sok: 1, bak: -0.05 }); } if (t > 32.5) kovala(c, t, (t - 32.5) * 240 - 60); void sc;
  } else if (son) {
    const kon = 35.3, u = 0.55 + 0.45 * yum(ara(t, 34.4, 35)), m = kart(c, { ...s, b: 99 }, t, x => { O.yama(x); if (t >= kon) { const p = 1.28 + 0.25 * (1 - yay(ara(t, kon, kon + 0.6))); yuzde(x, O.HK, w => O.hakiki(x, w * p)); } }, u), [bx, by] = m(O.HK[0], O.HK[1]), bw = O.HK[2] * (m(1, 0)[0] - m(0, 0)[0]);
    patla(c, 0, by - 92, 'EVİM!', t - kon, { b: 36, sure: 0.9 }); if (t > kon + 0.3) O.pirilti(c, bx, by, bw * 0.8, t, 7); c.restore();
    if (ic(t, 34, 34.8)) kacak(c, -50 + (t - 34) * 230, YER - 26, EN, t, { kos: 1 }); if (ic(t, 34.8, kon)) { const [x, y, p] = yolda(t, 34.8, kon, [134, YER - 26], [W / 2 + bx, 508 + by], 90); kacak(c, x, y, mix(EN, bw, p), t, { don: p * TAU }); }
    [[1, 30], [0, 86], [3, 316], [2, 364]].forEach(([a, x], i) => { const g = cik(ara(t, 35.4 + i * 0.12, 36.1 + i * 0.12)); if (g > 0) asker(c, a, x, YER + 4, 1.5, t + i * 0.13, { cheer: 1 + i % 3, dir: x < W / 2 ? 1 : -1, zip: (1 - g) * -70 }); });
    const q = yay(ara(t, 36.2, 36.8)); if (q > 0) { yazi(c, 'Bu oyunda hiçbir bıyığa zarar verilmemiştir.', W / 2, 682, 17.5, { olc: q, kenar: 4, en: 368 }); yazi(c, '(Biri hariç.)', W / 2, 706, 16, { sil: ara(t, 37.1, 37.4), renk: '#ffb3a6', kenar: 4 }); yazi(c, 'TONTON GAMES', W / 2, 746, 22, { olc: yay(ara(t, 36.7, 37.2)), renk: ALTIN }); }
  }
}
// grup fotoğrafında kamera sıradaki yüze kayar
function gezin(t, dur) { let x = dur[0][1][0]; for (let i = 1; i < dur.length; i++) x = mix(x, dur[i][1][0], yum(ara(t, dur[i][0] - 0.3, dur[i][0] + 0.05))); return [x - 1010, 0]; }
function kovala(c, t, x) { [[0, 0], [1, -62], [3, -124]].forEach(([a, d], i) => { const q = x + d; if (q > -60 && q < W + 60) { asker(c, a, q, YER + 3, 1.7, t + i * 0.17, { kos: 1 }); if (!i) O.makas(c, q + 26, YER - 42, 0.5, 0.25 + 0.2 * Math.sin(t * 18), 1.1); } }); }
function oto(c, x, y, t, bos) { c.save(); c.translate(x, y + Math.sin(t * 40) * 0.8); c.strokeStyle = INK; c.lineWidth = 3.5; c.lineJoin = 'round'; if (!bos) kacak(c, 0, -34, 54, t, { bacak: 0, bak: 0.05 }); c.fillStyle = '#e2392f'; c.beginPath(); c.moveTo(-46, 0); c.lineTo(-48, -20); c.quadraticCurveTo(-46, -30, -30, -28); c.lineTo(22, -28); c.quadraticCurveTo(46, -26, 48, -8); c.lineTo(46, 2); c.closePath(); c.fill(); c.stroke(); c.fillStyle = ALTIN; c.beginPath(); c.arc(42, -12, 5, 0, TAU); c.fill(); c.stroke(); for (const d of [-28, 28]) { c.fillStyle = '#2b2530'; c.beginPath(); c.arc(d, 2, 11, 0, TAU); c.fill(); c.stroke(); c.fillStyle = '#cfd8e2'; c.beginPath(); c.arc(d, 2, 4.5, 0, TAU); c.fill(); } c.restore(); }
