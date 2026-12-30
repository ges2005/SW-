// Noktaların üstündeki yapılar: her ordunun mimarisi ayrıdır, sahipsiz nokta bakımsız ve gridir.
// Her yapı bir kez küçük bir tuvale çizilir; oyunda yalnızca o resim kopyalanır. Tamamen görüntüdür.
// Yerel ölçü: a ve b harita eksenleri (kare), h yükseklik (piksel). Işık soldan gelir: sol yüz açık, sağ yüz koyu.
const INK = '#1c1522', GOLD = '#f0bd4e', S = 2.5, W = 200, H = 210, OX = 100, OY = 160; // tuval ve yerel başlangıç noktası
const P = (a, b, h = 0) => [(a - b) * 32, (a + b) * 16 - h];
const shade = (c, m) => '#' + [1, 3, 5].map(i => Math.max(0, Math.min(255, Math.round(parseInt(c.slice(i, i + 2), 16) * m))).toString(16).padStart(2, '0')).join('');

// ordu -> malzeme renkleri (duvar, taş, çatı, ahşap, vurgu)
const MAT = {
  '-1': { duvar: '#a9a69c', tas: '#918e86', cati: '#7d7a73', ahsap: '#7a7267', vurgu: '#8d8a82' },
  0: { duvar: '#f3e6cb', tas: '#d2bf9c', cati: '#c9533b', ahsap: '#8a5a2b', vurgu: '#c8102e', kubbe: '#7d9fb8' },
  1: { duvar: '#efe9da', tas: '#b4bac2', cati: '#59677a', ahsap: '#6d4a30', vurgu: '#c81e2b' },
  2: { duvar: '#ebca8c', tas: '#d6ab66', cati: '#cf9a4a', ahsap: '#7a4a22', vurgu: '#b3372b', kubbe: '#2fa9c4' },
  3: { duvar: '#a5713f', tas: '#8f98a3', cati: '#5f4632', ahsap: '#7b5230', vurgu: '#2a9d3a' },
};

function painter(x) {
  const poly = (pts, fill, w = 1.1) => { x.beginPath(); pts.forEach((p, k) => (k ? x.lineTo(...p) : x.moveTo(...p))); x.closePath(); x.fillStyle = fill; x.fill(); if (w) { x.strokeStyle = INK; x.lineWidth = w; x.stroke(); } };
  const line = (pts, c, w) => { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); pts.forEach((p, k) => (k ? x.lineTo(...p) : x.moveTo(...p))); x.stroke(); };
  const L = (b, a0, a1, h0, h1, c, w) => poly([P(a0, b, h0), P(a1, b, h0), P(a1, b, h1), P(a0, b, h1)], c, w);   // sol yüze dörtgen
  const R = (a, b0, b1, h0, h1, c, w) => poly([P(a, b0, h0), P(a, b1, h0), P(a, b1, h1), P(a, b0, h1)], c, w);   // sağ yüze dörtgen
  const box = (a0, b0, a1, b1, h0, h1, c, top = shade(c, 1.12)) => { L(b1, a0, a1, h0, h1, c); R(a1, b0, b1, h0, h1, shade(c, 0.78)); poly([P(a0, b0, h1), P(a1, b0, h1), P(a1, b1, h1), P(a0, b1, h1)], top); };
  const courses = (a0, b0, a1, b1, h0, h1, step, c) => { for (let h = h0 + step; h < h1 - 1; h += step) { line([P(a0, b1, h), P(a1, b1, h)], c, 0.8); line([P(a1, b1, h), P(a1, b0, h)], c, 0.8); } }; // taş sıraları
  const gable = (a0, b0, a1, b1, h0, h1, c, o = 0.1) => { // mahya a ekseni boyunca; saçak payı o
    const m = (b0 + b1) / 2; poly([P(a1, b0, h0), P(a1, b1, h0), P(a1, m, h1 - 3)], shade(MAT[style].duvar, 0.8));
    poly([P(a0 - o, b0 - o, h0 - 4), P(a1 + o, b0 - o, h0 - 4), P(a1 + o, m, h1), P(a0 - o, m, h1)], shade(c, 0.8)); poly([P(a0 - o, b1 + o, h0 - 4), P(a1 + o, b1 + o, h0 - 4), P(a1 + o, m, h1), P(a0 - o, m, h1)], c);
    for (let k = 1; k < 4; k++) { const f = k / 4, y = b1 + o + (m - b1 - o) * f, h = h0 - 4 + (h1 - h0 + 4) * f; line([P(a0 - o, y, h), P(a1 + o, y, h)], shade(c, 0.82), 0.9); }
  };
  const hip = (a0, b0, a1, b1, h0, h1, c, o = 0.1) => { // dört yana eğimli çatı
    const t = P((a0 + a1) / 2, (b0 + b1) / 2, h1), A = P(a0 - o, b1 + o, h0), B = P(a1 + o, b1 + o, h0), C = P(a1 + o, b0 - o, h0);
    poly([A, B, t], c); poly([B, C, t], shade(c, 0.76));
    for (const f of [0.3, 0.6]) { const g = (p) => [p[0] + (t[0] - p[0]) * f, p[1] + (t[1] - p[1]) * f]; line([g(A), g(B), g(C)], shade(c, 0.68), 0.9); }
  };
  const el = (a, b, r, h, c, w = 1.1) => { const [cx, cy] = P(a, b, h); x.beginPath(); x.ellipse(cx, cy, r * 45.25, r * 22.6, 0, 0, 7); x.fillStyle = c; x.fill(); if (w) { x.strokeStyle = INK; x.lineWidth = w; x.stroke(); } };
  const grad = (cx, rx, c) => { const g = x.createLinearGradient(cx - rx, 0, cx + rx, 0); g.addColorStop(0, shade(c, 1.02)); g.addColorStop(0.35, shade(c, 1.14)); g.addColorStop(1, shade(c, 0.68)); return g; };
  const cyl = (a, b, r, h0, h1, c, r1 = r) => { const [cx, y0] = P(a, b, h0), y1 = P(a, b, h1)[1], q = r * 45.25, e = r * 22.6, q1 = r1 * 45.25, e1 = r1 * 22.6; x.beginPath(); x.moveTo(cx - q1, y1); x.lineTo(cx - q, y0); x.ellipse(cx, y0, q, e, 0, Math.PI, 0, true); x.lineTo(cx + q1, y1); x.ellipse(cx, y1, q1, e1, 0, 0, Math.PI); x.fillStyle = grad(cx, q, c); x.fill(); x.strokeStyle = INK; x.lineWidth = 1.1; x.stroke(); el(a, b, r1, h1, shade(c, 1.1)); };
  const cone = (a, b, r, h0, h1, c) => { const [cx, y0] = P(a, b, h0), y1 = P(a, b, h1)[1], q = r * 45.25; x.beginPath(); x.moveTo(cx, y1); x.lineTo(cx - q, y0); x.ellipse(cx, y0, q, r * 22.6, 0, Math.PI, 0, true); x.closePath(); x.fillStyle = grad(cx, q, c); x.fill(); x.strokeStyle = INK; x.lineWidth = 1.1; x.stroke(); };
  const dome = (a, b, r, h0, hh, c, onion) => { const [cx, y] = P(a, b, h0), q = r * 45.25; x.beginPath(); x.moveTo(cx - q, y);
    if (onion) { x.bezierCurveTo(cx - q * 1.35, y - hh * 0.55, cx - q * 0.35, y - hh * 0.75, cx, y - hh); x.bezierCurveTo(cx + q * 0.35, y - hh * 0.75, cx + q * 1.35, y - hh * 0.55, cx + q, y); }
    else { x.bezierCurveTo(cx - q, y - hh * 0.9, cx - q * 0.45, y - hh, cx, y - hh); x.bezierCurveTo(cx + q * 0.45, y - hh, cx + q, y - hh * 0.9, cx + q, y); }
    x.ellipse(cx, y, q, r * 22.6, 0, 0, Math.PI); x.fillStyle = grad(cx, q, c); x.fill(); x.strokeStyle = INK; x.lineWidth = 1.1; x.stroke();
    x.strokeStyle = '#ffffff70'; x.lineWidth = 1.6; x.beginPath(); x.arc(cx - q * 0.3, y - hh * 0.45, q * 0.35, 3.3, 4.6); x.stroke(); line([[cx, y - hh], [cx, y - hh - 6]], INK, 2.4); line([[cx, y - hh], [cx, y - hh - 6]], GOLD, 1.3); x.beginPath(); x.arc(cx, y - hh - 7, 2, 0, 7); x.fillStyle = GOLD; x.fill(); x.strokeStyle = INK; x.lineWidth = 0.7; x.stroke(); };
  const teeth = (a0, b0, a1, b1, h, c, n = 4, t = 6) => { // siperlikler: arka kenarlar önce
    const d = (a1 - a0) / (n * 2 - 1), e = (b1 - b0) / (n * 2 - 1), k = 0.09;
    for (let i = 0; i < n; i++) box(a0 + d * 2 * i, b0, a0 + d * (2 * i + 1), b0 + k, h, h + t, c); for (let i = 0; i < n; i++) box(a0, b0 + e * 2 * i, a0 + k, b0 + e * (2 * i + 1), h, h + t, c);
    for (let i = 0; i < n; i++) box(a1 - k, b0 + e * 2 * i, a1, b0 + e * (2 * i + 1), h, h + t, c); for (let i = 0; i < n; i++) box(a0 + d * 2 * i, b1 - k, a0 + d * (2 * i + 1), b1, h, h + t, c); };
  const arch = (side, at, w, h0, h1, c, rim) => { // kapı / kemer: side 'L' sol yüz (b sabit), 'R' sağ yüz (a sabit)
    const f = (u, h) => (side === 'L' ? P(at[0] + u, at[1], h) : P(at[0], at[1] + u, h)), draw = (g, col, lw) => { const p = []; p.push(f(-w / 2 - g, h0)); for (let k = 0; k <= 8; k++) { const t = Math.PI * (1 - k / 8); p.push(f(Math.cos(t) * (w / 2 + g), h1 - w * 26 + Math.sin(t) * (w * 26 + g * 30))); } p.push(f(w / 2 + g, h0)); poly(p, col, lw); };
    if (rim) draw(0.05, rim, 1); draw(0, c, 0.9); };
  const win = (side, at, w, h0, h1, c = '#2c3a52') => { const f = (u, h) => (side === 'L' ? P(at[0] + u, at[1], h) : P(at[0], at[1] + u, h)); poly([f(-w / 2, h0), f(w / 2, h0), f(w / 2, h1), f(-w / 2, h1)], c, 1); };
  let style = -1;
  return { x, poly, line, L, R, box, courses, gable, hip, el, cyl, cone, dome, teeth, arch, win, set style(s) { style = s; } };
}

const FIRE = '#ff8a2a';
const anvil = d => { const [cx, cy] = P(0.42, 0.42); d.poly([[cx - 9, cy - 11], [cx + 8, cy - 11], [cx + 8, cy - 7], [cx + 3, cy - 6], [cx + 4, cy - 1], [cx + 7, cy + 1], [cx - 6, cy + 1], [cx - 3, cy - 1], [cx - 3, cy - 6], [cx - 14, cy - 9]], '#5a6472', 1.1); d.line([[cx - 8, cy - 10], [cx + 7, cy - 10]], '#aebccb', 1.2); };

const DRAW = {
  // ---- ev: üretim, asker yeri ve güç veren ekonomi noktası ----
  koy: {
    '-1': (d, m) => { d.box(-0.85, -0.75, 0.15, 0.1, 0, 22, m.duvar); d.courses(-0.85, -0.75, 0.15, 0.1, 0, 22, 7, '#8a877e'); d.gable(-0.85, -0.75, 0.15, 0.1, 22, 48, m.cati); d.poly([P(-0.6, 0.16, 24), P(-0.35, 0.16, 26), P(-0.4, -0.02, 34), P(-0.62, -0.04, 33)], '#3a3733', 1); d.arch('L', [-0.2, 0.1], 0.26, 0, 17, '#3d3934'); d.line([P(-0.34, 0.1, 5), P(-0.06, 0.1, 12)], '#6b6358', 2.4); d.win('R', [0.15, -0.35], 0.22, 9, 17, '#3d3934'); },
    0: (d, m) => { d.box(-0.8, -0.7, 0.1, 0.1, 0, 9, m.tas); d.box(-0.78, -0.68, 0.08, 0.08, 9, 26, m.duvar); d.arch('L', [-0.2, 0.08], 0.24, 0, 19, '#6b3d20', '#fff6df'); d.win('L', [-0.55, 0.08], 0.2, 12, 21); d.win('R', [0.08, -0.3], 0.24, 12, 21);
      d.box(-0.92, -0.82, 0.22, 0.22, 26, 45, m.duvar); for (const a of [-0.72, -0.35, 0.02]) d.win('L', [a, 0.22], 0.2, 30, 41); for (const b of [-0.58, -0.2]) d.win('R', [0.22, b], 0.22, 30, 41); d.line([P(-0.92, 0.22, 27.5), P(0.22, 0.22, 27.5), P(0.22, -0.82, 27.5)], m.ahsap, 2.6); d.line([P(-0.92, 0.22, 43.6), P(0.22, 0.22, 43.6), P(0.22, -0.82, 43.6)], m.ahsap, 2); d.hip(-0.92, -0.82, 0.22, 0.22, 45, 72, m.cati, 0.14); },
    1: (d, m) => { d.box(0.0, -0.75, 0.14, -0.6, 40, 76, m.tas); d.box(-0.85, -0.75, 0.15, 0.1, 0, 20, m.tas); d.courses(-0.85, -0.75, 0.15, 0.1, 0, 20, 6.5, '#8f979f'); d.arch('L', [-0.2, 0.1], 0.26, 0, 17, '#5b3a22', '#dfe3e8'); d.win('L', [-0.6, 0.1], 0.16, 7, 14);
      d.box(-0.9, -0.8, 0.2, 0.15, 20, 38, m.duvar); const w = (p, q) => d.line([p, q], m.ahsap, 2.2); for (const a of [-0.88, -0.35, 0.18]) w(P(a, 0.15, 20), P(a, 0.15, 38)); w(P(-0.88, 0.15, 20), P(-0.35, 0.15, 38)); w(P(-0.35, 0.15, 38), P(0.18, 0.15, 20)); w(P(0.2, 0.13, 20), P(0.2, -0.33, 38)); w(P(0.2, -0.33, 38), P(0.2, -0.78, 20)); d.line([P(-0.9, 0.15, 21), P(0.2, 0.15, 21), P(0.2, -0.8, 21)], m.ahsap, 2.4); d.gable(-0.9, -0.8, 0.2, 0.15, 38, 74, m.cati); d.win('R', [0.2, -0.32], 0.16, 44, 53, '#ffd98a'); },
    2: (d, m) => { d.box(-0.85, -0.75, 0.15, 0.1, 0, 34, m.duvar); for (let k = 0; k < 5; k++) { const [px, py] = P(-0.75 + k * 0.2, 0.1, 28); d.x.fillStyle = m.ahsap; d.x.fillRect(px - 1.6, py - 1.5, 4, 3); } d.arch('L', [-0.12, 0.1], 0.26, 0, 20, '#5a3518', '#fff3d6'); d.win('R', [0.15, -0.5], 0.18, 13, 23); d.win('R', [0.15, -0.18], 0.18, 13, 23);
      for (let k = 0; k < 5; k++) d.poly([P(-0.84 + k * 0.1, 0.1, 25), P(-0.74 + k * 0.1, 0.1, 25), P(-0.74 + k * 0.1, 0.36, 15), P(-0.84 + k * 0.1, 0.36, 15)], k % 2 ? '#fff3d6' : m.vurgu, 0.8); d.line([P(-0.84, 0.36, 15), P(-0.84, 0.36, 0)], m.ahsap, 1.8); d.line([P(-0.34, 0.36, 15), P(-0.34, 0.36, 0)], m.ahsap, 1.8);
      d.teeth(-0.85, -0.75, 0.15, 0.1, 34, m.duvar, 4, 5); d.box(-0.75, -0.65, -0.15, -0.1, 34, 50, m.duvar); d.arch('L', [-0.45, -0.1], 0.2, 34, 47, '#5a3518'); d.dome(-0.45, -0.38, 0.32, 50, 20, m.kubbe); },
    3: (d, m) => { d.box(-0.95, -0.7, 0.2, 0.1, 0, 17, m.duvar); for (let a = -0.85; a < 0.2; a += 0.12) d.line([P(a, 0.1, 0), P(a, 0.1, 17)], shade(m.duvar, 0.7), 1); d.arch('R', [0.2, -0.3], 0.3, 0, 19, '#3f2a1a', '#c9a877'); d.gable(-0.95, -0.7, 0.2, 0.1, 17, 62, m.cati, 0.14);
      d.poly([P(-1.09, -0.3, 62), P(0.34, -0.3, 62), P(0.34, -0.12, 44), P(0.16, -0.14, 47), P(0, -0.05, 38), P(-0.2, -0.14, 47), P(-0.45, -0.06, 39), P(-0.7, -0.15, 48), P(-0.9, -0.08, 41), P(-1.09, -0.13, 45)], '#f1f8fc', 1); // kar
      for (const s of [1, -1]) { const [px, py] = P(0.34, -0.3, 60); d.line([[px, py + 3], [px + s * 7, py - 9], [px + s * 12, py - 9]], INK, 4.4); d.line([[px, py + 3], [px + s * 7, py - 9], [px + s * 12, py - 9]], '#c08a4a', 2.4); } const c = P(0.21, 0.02, 12); d.x.beginPath(); d.x.arc(c[0] - 1, c[1] + 2, 5.4, 0, 7); d.x.fillStyle = m.vurgu; d.x.fill(); d.x.strokeStyle = INK; d.x.lineWidth = 1; d.x.stroke(); d.x.beginPath(); d.x.arc(c[0] - 1, c[1] + 2, 1.8, 0, 7); d.x.fillStyle = '#cfd8e2'; d.x.fill(); },
  },
  // ---- demirci: ek güç ----
  demirci: {
    '-1': (d, m) => { d.box(-0.75, -0.8, -0.5, -0.55, 0, 52, m.tas); forge(d, m, m.cati, '#4a4640'); d.poly([P(-0.5, 0.18, 26), P(-0.2, 0.18, 26), P(-0.26, -0.05, 35), P(-0.5, -0.08, 36)], '#3a3733', 1); anvil(d); },
    0: (d, m) => { d.cyl(-0.62, -0.68, 0.13, 0, 66, m.tas); d.cone(-0.62, -0.68, 0.16, 66, 78, m.kubbe); forge(d, m, m.cati, FIRE); anvil(d); },
    1: (d, m) => { d.box(-0.78, -0.82, -0.48, -0.52, 0, 68, m.tas); d.courses(-0.78, -0.82, -0.48, -0.52, 30, 68, 6, '#8f979f'); forge(d, m, m.cati, FIRE); anvil(d); },
    2: (d, m) => { d.cyl(-0.62, -0.68, 0.16, 0, 62, m.duvar, 0.11); forge(d, m, null, FIRE); d.dome(-0.35, -0.35, 0.36, 28, 22, m.kubbe); anvil(d); },
    3: (d, m) => { d.box(-0.78, -0.82, -0.48, -0.52, 0, 60, m.tas); d.courses(-0.78, -0.82, -0.48, -0.52, 24, 60, 6, '#6d7680'); forge(d, m, m.cati, FIRE); d.poly([P(-0.97, -0.35, 54), P(0.27, -0.35, 54), P(0.27, -0.14, 42), P(0, -0.18, 44), P(-0.3, -0.12, 41), P(-0.6, -0.2, 46), P(-0.97, -0.16, 43)], '#f1f8fc', 1); anvil(d); },
  },
  // ---- kule: yakındaki düşmana ateş eder ----
  kule: {
    '-1': (d, m) => { d.cyl(-0.3, -0.3, 0.34, 0, 8, m.tas); d.cyl(-0.3, -0.3, 0.27, 8, 58, m.duvar, 0.25); const [cx, cy] = P(-0.3, -0.3, 58); d.poly([[cx - 11.4, cy + 2], [cx - 11, cy - 9], [cx - 6, cy - 3], [cx - 1, cy - 12], [cx + 4, cy - 2], [cx + 11.4, cy - 6], [cx + 11.4, cy + 2], [cx, cy + 6]], m.duvar); d.win('L', [-0.3, -0.02], 0.1, 26, 38, '#3d3934'); d.line([[cx - 7, cy + 14], [cx - 3, cy + 22], [cx - 6, cy + 30]], '#6d6a62', 1.2); },
    0: (d, m) => { d.cyl(-0.3, -0.3, 0.36, 0, 9, m.tas); d.cyl(-0.3, -0.3, 0.28, 9, 60, m.duvar, 0.26); d.cyl(-0.3, -0.3, 0.27, 24, 28, m.vurgu); d.win('L', [-0.3, 0], 0.09, 34, 46); d.cyl(-0.3, -0.3, 0.3, 60, 64, m.tas, 0.38); d.cyl(-0.3, -0.3, 0.38, 64, 70, m.duvar); d.cyl(-0.3, -0.3, 0.25, 70, 80, m.duvar); d.win('L', [-0.34, -0.04], 0.12, 68, 75); d.cone(-0.3, -0.3, 0.36, 80, 112, m.kubbe); },
    1: (d, m) => { d.box(-0.68, -0.68, 0.08, 0.08, 0, 10, m.tas); d.box(-0.6, -0.6, 0, 0, 10, 66, m.tas); d.courses(-0.6, -0.6, 0, 0, 10, 66, 8, '#8f979f'); d.win('L', [-0.3, 0], 0.09, 46, 58); d.win('R', [0, -0.3], 0.09, 46, 58); d.poly([P(-0.48, 0.005, 42), P(-0.12, 0.005, 42), P(-0.12, 0.005, 20), P(-0.3, 0.005, 14), P(-0.48, 0.005, 20)], '#f5f2ea'); d.line([P(-0.3, 0.01, 39), P(-0.3, 0.01, 20)], m.vurgu, 3); d.line([P(-0.42, 0.01, 33), P(-0.18, 0.01, 33)], m.vurgu, 3); d.box(-0.7, -0.7, 0.1, 0.1, 66, 76, m.tas); d.teeth(-0.7, -0.7, 0.1, 0.1, 76, m.tas, 3, 8); },
    2: (d, m) => { const t = (a, b, c, h0, h1, k) => { const q = 0.045 * k; d.poly([P(a, c, h0), P(c, c, h0), P(c - q, c - q, h1), P(a + q, c - q, h1)], m.duvar); d.poly([P(c, a, h0), P(c, c, h0), P(c - q, c - q, h1), P(c - q, a + q, h1)], shade(m.duvar, 0.78)); }; t(-0.66, 0, 0.08, 0, 64, 2.4); for (const h of [22, 42]) for (let k = 0; k < 3; k++) { const [px, py] = P(-0.48 + k * 0.17, 0.02 - h * 0.0014, h); d.x.fillStyle = m.ahsap; d.x.fillRect(px - 2, py - 1.5, 5, 3); } d.win('L', [-0.29, 0], 0.1, 48, 58); d.box(-0.6, -0.6, 0.02, 0.02, 64, 71, m.tas); d.teeth(-0.6, -0.6, 0.02, 0.02, 71, m.duvar, 3, 7); d.box(-0.46, -0.46, -0.12, -0.12, 71, 84, m.duvar); d.dome(-0.29, -0.29, 0.2, 84, 19, m.kubbe, true); },
    3: (d, m) => { const post = (a, b, h0, h1) => { d.line([P(a, b, h0), P(a, b, h1)], INK, 5); d.line([P(a, b, h0), P(a, b, h1)], m.ahsap, 3); }; post(-0.6, -0.6, 0, 52); post(0, -0.6, 0, 52); post(-0.6, 0, 0, 52); for (const [p, q] of [[P(-0.6, 0, 4), P(0, 0, 40)], [P(0, 0, 4), P(-0.6, 0, 40)], [P(0, 0, 4), P(0, -0.6, 40)], [P(0, -0.6, 4), P(0, 0, 40)]]) { d.line([p, q], INK, 3.6); d.line([p, q], shade(m.ahsap, 0.9), 2); } post(0, 0, 0, 52); d.box(-0.72, -0.72, 0.12, 0.12, 50, 55, m.ahsap); d.box(-0.68, -0.68, 0.08, 0.08, 55, 66, m.duvar); for (let a = -0.6; a < 0.05; a += 0.13) d.line([P(a, 0.08, 55), P(a, 0.08, 66)], shade(m.duvar, 0.7), 1); for (const [a, b] of [[0.06, 0.06], [-0.64, 0.06], [0.06, -0.64]]) post(a, b, 66, 80); d.hip(-0.72, -0.72, 0.12, 0.12, 78, 108, m.cati, 0.12); const T = P(-0.3, -0.3, 108); d.poly([T, [T[0] - 13, T[1] + 13], [T[0] - 7, T[1] + 12], [T[0] - 2, T[1] + 19], [T[0] + 4, T[1] + 13], [T[0] + 11, T[1] + 12]], '#f1f8fc', 1); },
  },
  // ---- kışla: çok asker yeri veren uzun koğuş; cephesinde kocaman kılıç kalkan arması ----
  kisla: Object.fromEntries([-1, 0, 1, 2, 3].map(k => [k, (d, m) => {
    const a0 = -1.02, b0 = -0.72, a1 = 0.26, b1 = 0.08, H = k === 2 ? 30 : 22, bos = k < 0; d.box(a0, b0, a1, b1, 0, H, m.duvar); d.box(a0 - 0.03, b0 - 0.03, a1 + 0.03, b1 + 0.03, 0, 5, m.tas); d.courses(a0, b0, a1, b1, 5, H, 8, shade(m.duvar, 0.84));
    for (const a of [-0.8, 0.04]) d.arch('L', [a, b1 + 0.03], 0.24, 0, 18, bos ? '#3d3934' : k === 3 ? '#3f2a1a' : '#5b3a22', bos ? null : m.vurgu); for (const b of [-0.55, -0.32, -0.09]) d.win('R', [a1, b], 0.13, 9, H - 5, bos ? '#3d3934' : '#2c3a52');
    if (k === 2) { d.teeth(a0, b0, a1, b1, H, m.duvar, 6, 6); for (const a of [-0.8, -0.38, 0.04]) d.dome(a, -0.32, 0.17, H, 15, m.kubbe); }
    else if (k === 0) { d.hip(a0, b0, a1, b1, H, 50, m.cati, 0.13); for (const a of [-0.72, -0.04]) d.dome(a, -0.32, 0.08, 40, 8, GOLD); }
    else { d.gable(a0, b0, a1, b1, H, k === 3 ? 58 : 52, m.cati, 0.12); if (bos) d.poly([P(-0.75, 0.04, 31), P(-0.5, 0.04, 32), P(-0.55, -0.1, 40), P(-0.74, -0.12, 41)], '#3a3733', 1); }
    if (k === 1) for (const a of [-0.9, -0.38, 0.14]) { d.box(a - 0.07, -0.34, a + 0.07, -0.2, 44, 60, m.tas); d.teeth(a - 0.09, -0.36, a + 0.09, -0.18, 60, m.tas, 2, 4); }
    if (k === 3) d.poly([P(a0 - 0.12, -0.32, 58), P(a1 + 0.12, -0.32, 58), P(a1 + 0.12, -0.16, 43), P(0.1, -0.2, 47), P(-0.2, -0.12, 40), P(-0.5, -0.2, 47), P(-0.8, -0.13, 41), P(a0 - 0.12, -0.17, 44)], '#f1f8fc', 1);
    const [cx, cy] = P(-0.38, b1 + 0.02, k === 2 ? 19 : 17), x = d.x; x.save(); x.translate(cx, cy); x.scale(1.3, 1.3); x.translate(-cx, -cy); for (const q of [-1, 1]) { d.line([[cx - q * 13, cy + 11], [cx + q * 13, cy - 13]], INK, 4.6); d.line([[cx - q * 13, cy + 11], [cx + q * 13, cy - 13]], bos ? '#b9bcc0' : '#eef3f8', 2.4); d.line([[cx - q * 12, cy + 5], [cx - q * 6, cy + 10]], bos ? '#7a7267' : GOLD, 2.4); }
    x.beginPath(); x.moveTo(cx - 9, cy - 9); x.quadraticCurveTo(cx, cy - 12, cx + 9, cy - 9); x.quadraticCurveTo(cx + 9, cy + 5, cx, cy + 11); x.quadraticCurveTo(cx - 9, cy + 5, cx - 9, cy - 9); x.fillStyle = bos ? '#8d8a82' : m.vurgu; x.fill(); x.strokeStyle = INK; x.lineWidth = 1.4; x.stroke(); x.strokeStyle = bos ? '#c9c6be' : GOLD; x.lineWidth = 1.6; x.beginPath(); x.moveTo(cx, cy - 9); x.lineTo(cx, cy + 8); x.moveTo(cx - 7, cy - 3); x.lineTo(cx + 7, cy - 3); x.stroke(); x.restore();
  }])),
  // ---- saray: haritanın ortasındaki altın kubbeli yapı; boşken de altını parlar ----
  saray: Object.fromEntries([-1, 0, 1, 2, 3].map(k => [k, (d, m) => {
    const G = k < 0 ? '#d9b867' : '#ffc83d', bos = k < 0, dark = bos ? '#4a453d' : '#2c3a52', rim = bos ? '#c4bfb2' : '#fff6df';
    d.box(-1.12, -1.12, 0.42, 0.42, 0, 8, m.tas); for (let i = 0; i < 3; i++) d.box(-0.68 + i * 0.03, 0.42, -0.04 - i * 0.03, 0.66 - i * 0.08, 0, 2.7 * (i + 1), shade(m.tas, 1.08)); // merdiven
    d.box(-0.98, -0.98, 0.26, 0.26, 8, 36, m.duvar); for (const u of [-0.78, 0.06]) d.arch('L', [u, 0.26], 0.2, 13, 30, dark, rim); d.arch('L', [-0.36, 0.26], 0.36, 8, 32, bos ? '#3d3934' : '#6b3d20', G); for (const u of [-0.78, -0.36, 0.06]) d.arch('R', [0.26, u], 0.22, 13, 30, dark, rim);
    const band1 = (r, h) => { d.line([P(-0.36 - r, -0.36 + r, h), P(-0.36 + r, -0.36 + r, h), P(-0.36 + r, -0.36 - r, h)], INK, 4.6); d.line([P(-0.36 - r, -0.36 + r, h), P(-0.36 + r, -0.36 + r, h), P(-0.36 + r, -0.36 - r, h)], G, 3); }; band1(0.63, 35);
    const cap = (a, b, r, h, hh) => (k === 1 ? d.cone(a, b, r, h, h + hh * 1.5, G) : k === 3 ? (d.box(a - r, b - r, a + r, b + r, h, h + 7, m.duvar), d.hip(a - r, b - r, a + r, b + r, h + 7, h + hh * 1.5 + 4, G, 0.05)) : d.dome(a, b, r, h, hh, G, k === 2));
    cap(-0.86, -0.86, 0.12, 36, 14); d.box(-0.74, -0.74, 0.02, 0.02, 36, 54, m.duvar); for (const u of [-0.58, -0.36, -0.14]) { d.win('L', [u, 0.02], 0.1, 41, 50, bos ? '#4a453d' : '#ffd98a'); d.win('R', [0.02, u], 0.1, 41, 50, bos ? '#4a453d' : '#ffd98a'); } band1(0.38, 53);
    if (k === 3) { d.gable(-0.8, -0.74, 0.08, 0.02, 54, 92, G, 0.14); for (const q of [1, -1]) { const [px, py] = P(0.22, -0.36, 90); d.line([[px, py + 3], [px + q * 8, py - 10], [px + q * 14, py - 9]], INK, 4.8); d.line([[px, py + 3], [px + q * 8, py - 10], [px + q * 14, py - 9]], '#fff1b8', 2.7); } }
    else if (k === 1) { d.gable(-0.76, -0.7, 0.04, -0.02, 54, 82, m.cati, 0.08); d.box(-0.52, -0.52, -0.2, -0.2, 62, 86, m.tas); d.win('L', [-0.36, -0.2], 0.1, 70, 82, '#ffd98a'); d.win('R', [-0.2, -0.36], 0.1, 70, 82, '#ffd98a'); d.cone(-0.36, -0.36, 0.25, 86, 122, G); }
    else { d.cyl(-0.36, -0.36, 0.37, 54, 62, m.duvar); d.dome(-0.36, -0.36, 0.37, 62, k === 2 ? 42 : 36, G, k === 2); }
    cap(0.14, -0.86, 0.12, 36, 14); cap(-0.86, 0.14, 0.12, 36, 14); cap(0.14, 0.14, 0.12, 36, 14);
  }])),
  // ---- kale: ana üs ----
  kale: {
    '-1': (d, m) => { d.box(-1.1, -1.1, 0.4, 0.4, 0, 30, m.duvar); d.courses(-1.1, -1.1, 0.4, 0.4, 0, 30, 8, '#8a877e'); d.teeth(-1.1, -1.1, 0.4, 0.4, 30, m.duvar, 4, 7); d.box(-0.8, -0.8, 0.0, 0.0, 30, 56, m.duvar); d.arch('L', [-0.35, 0.4], 0.44, 0, 25, '#3d3934'); },
    0: (d, m) => { const tower = (a, b) => { d.cyl(a, b, 0.21, 0, 52, m.tas); d.cyl(a, b, 0.25, 52, 58, m.duvar); d.cone(a, b, 0.27, 58, 86, m.kubbe); }; tower(-1.05, -1.05); d.box(-1.1, -1.1, 0.35, 0.35, 0, 30, m.tas); d.courses(-1.1, -1.1, 0.35, 0.35, 0, 30, 8, '#b7a37f'); d.teeth(-1.1, -1.1, 0.35, 0.35, 30, m.tas, 5, 6);
      d.box(-0.92, -0.92, 0.12, 0.12, 30, 54, m.duvar); for (const u of [-0.72, -0.4, -0.08]) { d.arch('L', [u, 0.12], 0.18, 34, 48, '#2c3a52', '#fff6df'); d.arch('R', [0.12, u], 0.18, 34, 48, '#2c3a52', '#fff6df'); } d.line([P(-0.92, 0.12, 52), P(0.12, 0.12, 52), P(0.12, -0.92, 52)], m.vurgu, 3); d.cyl(-0.4, -0.4, 0.47, 54, 61, m.duvar); d.dome(-0.4, -0.4, 0.46, 61, 34, m.kubbe);
      tower(0.33, -1.05); tower(-1.05, 0.33); d.arch('L', [-0.36, 0.35], 0.42, 0, 27, '#6b3d20', m.vurgu); d.line([P(-0.36, 0.36, 0), P(-0.36, 0.36, 26)], '#3f2412', 1.4); d.win('R', [0.35, -0.36], 0.34, 9, 20, m.vurgu); d.poly([P(0.36, -0.26, 14.5), P(0.36, -0.36, 18), P(0.36, -0.46, 14.5), P(0.36, -0.36, 11)], GOLD, 0.7); tower(0.33, 0.33); },
    1: (d, m) => { const tower = (a, b) => { d.box(a - 0.2, b - 0.2, a + 0.2, b + 0.2, 0, 54, m.tas); d.courses(a - 0.2, b - 0.2, a + 0.2, b + 0.2, 0, 54, 9, '#8f979f'); d.box(a - 0.25, b - 0.25, a + 0.25, b + 0.25, 54, 61, m.tas); d.teeth(a - 0.25, b - 0.25, a + 0.25, b + 0.25, 61, m.tas, 2, 7); }; tower(-1.0, -1.0); d.box(-1.05, -1.05, 0.3, 0.3, 0, 30, m.tas); d.courses(-1.05, -1.05, 0.3, 0.3, 0, 30, 8, '#8f979f'); d.teeth(-1.05, -1.05, 0.3, 0.3, 30, m.tas, 5, 6);
      d.box(-0.8, -0.8, 0.02, 0.02, 30, 80, shade(m.tas, 1.06)); d.courses(-0.8, -0.8, 0.02, 0.02, 34, 80, 9, '#8f979f'); d.win('L', [-0.62, 0.02], 0.1, 58, 70); d.win('L', [-0.16, 0.02], 0.1, 58, 70); d.win('R', [0.02, -0.39], 0.12, 58, 70); d.poly([P(-0.53, 0.03, 73), P(-0.25, 0.03, 73), P(-0.25, 0.03, 46), P(-0.39, 0.03, 40), P(-0.53, 0.03, 46)], '#f5f2ea'); d.line([P(-0.39, 0.04, 70), P(-0.39, 0.04, 46)], m.vurgu, 3.4); d.line([P(-0.49, 0.04, 62), P(-0.29, 0.04, 62)], m.vurgu, 3.4); d.box(-0.88, -0.88, 0.1, 0.1, 80, 87, m.tas); d.teeth(-0.88, -0.88, 0.1, 0.1, 87, m.tas, 4, 7);
      tower(0.26, -1.0); tower(-1.0, 0.26); d.arch('L', [-0.36, 0.3], 0.42, 0, 26, '#3d2a1c', '#e3e7ec'); for (const k of [-0.46, -0.36, -0.26]) d.line([P(k, 0.31, 0), P(k, 0.31, 23)], '#8b939c', 1.3); d.line([P(-0.55, 0.31, 9), P(-0.17, 0.31, 9)], '#8b939c', 1.3); tower(0.26, 0.26); },
    2: (d, m) => { const tower = (a, b) => { d.cyl(a, b, 0.24, 0, 54, m.duvar, 0.19); d.cyl(a, b, 0.24, 54, 59, m.tas); d.dome(a, b, 0.19, 59, 22, m.kubbe, true); }; tower(-1.02, -1.02); d.box(-1.1, -1.1, 0.35, 0.35, 0, 32, m.duvar); d.teeth(-1.1, -1.1, 0.35, 0.35, 32, m.duvar, 6, 7); for (let k = 0; k < 6; k++) { const [px, py] = P(-0.95 + k * 0.2, 0.35, 27); d.x.fillStyle = m.ahsap; if (k < 1 || k > 4) d.x.fillRect(px, py, 5, 3); }
      d.box(-0.9, -0.9, 0.1, 0.1, 32, 56, m.duvar); for (const u of [-0.66, -0.14]) d.arch('L', [u, 0.1], 0.2, 36, 51, '#5a3518', '#fff3d6'); for (const u of [-0.66, -0.14]) d.arch('R', [0.1, u], 0.2, 36, 51, '#5a3518', '#fff3d6'); d.cyl(-0.4, -0.4, 0.44, 56, 63, m.tas); d.dome(-0.4, -0.4, 0.43, 63, 40, '#e2b13a', true);
      tower(0.3, -1.02); tower(-1.02, 0.3); d.L(0.37, -0.68, -0.04, 0, 42, m.tas); d.arch('L', [-0.36, 0.38], 0.42, 0, 32, '#4a2c14', '#2fa9c4'); d.win('R', [0.35, -0.36], 0.4, 7, 22, m.vurgu); d.line([P(0.36, -0.17, 14.5), P(0.36, -0.55, 14.5)], '#fff3d6', 2); tower(0.3, 0.3); },
    3: (d, m) => { const stakes = (side, from, to, at) => { for (let u = from; u <= to; u += 0.115) { const f = h => (side === 'L' ? P(u, at, h) : P(at, u, h)), [px, py] = f(0), hh = 27 + ((u * 97) % 3); d.poly([[px - 4, py], [px + 4, py + 0.5], [px + 4, py - hh], [px, py - hh - 7], [px - 4, py - hh]], side === 'L' ? m.duvar : shade(m.duvar, 0.76), 1); } }; stakes('L', -1.1, 0.35, -1.1); stakes('R', -1.1, 0.35, -1.1);
      d.box(-0.85, -0.8, 0.12, 0.05, 0, 34, m.duvar); d.gable(-0.85, -0.8, 0.12, 0.05, 34, 72, m.cati, 0.2); d.box(-0.6, -0.56, -0.12, -0.2, 58, 72, m.duvar); d.gable(-0.6, -0.56, -0.12, -0.2, 72, 100, m.cati, 0.16);
      d.poly([P(-0.76, -0.38, 100), P(0.04, -0.38, 100), P(0.04, -0.27, 87), P(-0.12, -0.29, 89), P(-0.3, -0.24, 84), P(-0.5, -0.29, 90), P(-0.76, -0.26, 86)], '#f1f8fc', 1); d.poly([P(-1.05, -0.05, 46), P(-0.7, -0.02, 43), P(-0.4, -0.07, 49), P(-0.1, 0, 42), P(0.32, -0.06, 47), P(0.32, 0.25, 30), P(-1.05, 0.25, 30)], '#f1f8fc', 1);
      for (const s of [1, -1]) { const [px, py] = P(0.04, -0.38, 98); d.line([[px, py + 3], [px + s * 8, py - 10], [px + s * 14, py - 9]], INK, 4.8); d.line([[px, py + 3], [px + s * 8, py - 10], [px + s * 14, py - 9]], '#c08a4a', 2.7); }
      stakes('R', -1.1, 0.35, 0.38); stakes('L', -1.1, 0.35, 0.38); d.arch('L', [-0.36, 0.42], 0.44, 0, 30, '#3f2a1a', '#c9a877'); d.line([P(-0.36, 0.43, 0), P(-0.36, 0.43, 28)], '#24160c', 1.4);
      for (const [q, c] of [[P(-0.86, 0.42, 16), m.vurgu], [P(0.14, 0.42, 16), '#e9dcc0'], [P(0.42, 0.02, 16), m.vurgu], [P(0.42, -0.5, 16), '#e9dcc0']]) { d.x.beginPath(); d.x.arc(q[0], q[1], 7, 0, 7); d.x.fillStyle = c; d.x.fill(); d.x.strokeStyle = INK; d.x.lineWidth = 1.2; d.x.stroke(); d.x.beginPath(); d.x.arc(q[0], q[1], 2.3, 0, 7); d.x.fillStyle = '#cfd8e2'; d.x.fill(); d.x.stroke(); } },
  },
};
function forge(d, m, roof, glow) { // önü açık atölye: içeride ocak yanar
  d.box(-0.85, -0.75, 0.15, 0.05, 0, 28, m.tas); d.courses(-0.85, -0.75, 0.15, 0.05, 0, 28, 7, shade(m.tas, 0.8)); d.arch('L', [-0.28, 0.05], 0.52, 0, 25, '#241a18', m.duvar);
  if (glow === FIRE) { const [x, y] = P(-0.3, 0.05, 6), g = d.x.createRadialGradient(x, y, 1, x, y, 15); g.addColorStop(0, '#fff2b0'); g.addColorStop(0.35, '#ffb02e'); g.addColorStop(1, '#ff6a0000'); d.x.fillStyle = g; d.x.beginPath(); d.x.ellipse(x, y, 13, 10, 0.46, 0, 7); d.x.fill(); }
  d.win('R', [0.15, -0.35], 0.24, 9, 18, glow === FIRE ? '#ffb84d' : '#3d3934'); if (roof) d.gable(-0.85, -0.75, 0.15, 0.05, 28, 54, roof, 0.12); else d.teeth(-0.85, -0.75, 0.15, 0.05, 28, m.duvar, 4, 5);
}

// Bayrak direğinin dibi (yerel piksel) ve duman çıkan baca
const POLE = { kisla: [0.45, -0.62, 0, 76], saray: [0.62, -0.5, 0, 104], koy: [0.45, -0.6, 0, 74], demirci: [0.45, -0.6, 0, 74], kule: [0.42, -0.5, 0, 78], kale: [-0.4, -0.4, 94, 46] };
const SMOKE = { demirci: [-0.62, -0.68, 74], koy: [0.07, -0.68, 78] };
export function poleOf(kind) { const [a, b, h, len] = POLE[kind], [x, y] = P(a, b, h); return { x, y, len }; }
export const smokeOf = (kind, army) => { if (kind === 'demirci' ? army < 0 : kind !== 'koy' || army !== 1) return null; const [a, b, h] = SMOKE[kind], q = P(a, b, h); return { x: q[0], y: q[1] }; };
export const kindOf = p => (p.base ? 'kale' : DRAW[p.kind] ? p.kind : 'koy');
export const wide = p => p.base || p.kind === 'saray'; // geniş kaideli büyük yapılar
export const HEIGHT = { koy: 74, demirci: 74, kisla: 62, saray: 112, kule: 112, kale: 104 };

const made = new Map();
// dim: keşfedilmiş ama şu an görünmeyen yerdeki koyu hâli
export function building(kind, army, dim = false) {
  const key = `${kind}${army}${dim}`; let s = made.get(key); if (s) return s;
  const c = document.createElement('canvas'); c.width = W * S; c.height = H * S; const x = c.getContext('2d'); x.scale(S, S); x.translate(OX, OY); x.lineCap = x.lineJoin = 'round';
  const d = painter(x); d.style = army; const q = kind === 'kale' || kind === 'saray' ? 1.15 : 0.95; x.fillStyle = 'rgba(0,0,0,.22)'; x.beginPath(); [[-q, -q + 0.1], [0.55, -q + 0.1], [0.75, 0.2], [0.3, 0.5], [-q, 0.5]].forEach(p => x.lineTo(...P(...p))); x.fill();
  DRAW[kind][army](d, MAT[army]);
  if (dim) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = kind === 'saray' ? 'rgba(8,22,46,.36)' : 'rgba(8,22,46,.55)'; x.fillRect(0, 0, c.width, c.height); }
  s = { canvas: c }; made.set(key, s); return s;
}
export function drawBuilding(ctx, kind, army, sx, sy, z, o = {}) {
  const w = W * z, h = H * z, up = o.pop ?? 1; // pop: yeni yapı yaylanarak yükselir
  ctx.globalAlpha = o.alpha ?? 1; ctx.drawImage(building(kind, army, o.dim).canvas, sx - OX * z * (2 - up), sy - OY * z * up, w * (2 - up), h * up); ctx.globalAlpha = 1;
}
