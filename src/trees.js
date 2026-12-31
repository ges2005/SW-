// Ağaç ve kaktüsler: zeminden ayrı çizilir ki rüzgârda sallansın, asker arkasından geçebilsin. Her tür bir kez tuvale çizilir.
const INK = '#1c1522', S = 2.5, W = 64, H = 84, OX = 32, OY = 74;
const crown = (a, c, h, line) => x => { // yuvarlak taçlı ağaç: koyu dip, orta ton, ışık alan üst
  x.strokeStyle = INK; x.lineWidth = 7; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -20); x.moveTo(0, -14); x.lineTo(7, -22); x.stroke(); x.strokeStyle = '#7a4d28'; x.lineWidth = 4.6; x.stroke();
  const blobs = [[-9, -27, 11], [9, -26, 10.5], [0, -36, 12.5], [0, -24, 10]], all = (d, f) => { x.fillStyle = f; for (const [bx, by, r] of blobs) { x.beginPath(); x.arc(bx, by, r + d, 0, 7); x.fill(); } };
  all(1.5, line); all(0, c); x.fillStyle = a; for (const [bx, by, r] of [[-10, -30, 7.4], [-1, -40, 9], [8, -30, 6.4]]) { x.beginPath(); x.arc(bx, by, r, 0, 7); x.fill(); }
  x.fillStyle = h; for (const [bx, by, r] of [[-5, -43, 3.6], [-12, -33, 2.6], [6, -33, 2.4], [2, -38, 1.8]]) { x.beginPath(); x.ellipse(bx, by, r * 1.3, r * 0.8, -0.4, 0, 7); x.fill(); }
};
const ART = {
  cayir: crown('#78c04a', '#4f9a37', '#b4e36d', '#23501d'), guz: crown('#eda944', '#c9702b', '#ffd878', '#6b3312'), orta: crown('#9dbb52', '#6f9140', '#cbdc7c', '#3a4d1c'),
  palmiye(x) {
    for (const [w, c] of [[6.6, INK], [4.4, '#a87643']]) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(5, -22, -1, -42); x.stroke(); } x.strokeStyle = '#7d5228'; x.lineWidth = 1; for (const y of [-8, -15, -22, -29, -35]) { x.beginPath(); x.moveTo(-0.4, y); x.lineTo(4.6, y - 1.4); x.stroke(); }
    for (const [px, py, k] of [[-24, -34, 0], [22, -31, 0], [-20, -51, 1], [18, -51, 1], [0, -62, 1], [-11, -30, 0], [11, -28, 0]]) { x.beginPath(); x.moveTo(-1, -42); x.quadraticCurveTo(px * 0.55 - 1, py - 8, px, py); x.quadraticCurveTo(px * 0.5, py + 3, -1, -40); x.closePath(); x.fillStyle = k ? '#6cb84b' : '#4b9438'; x.fill(); x.strokeStyle = INK; x.lineWidth = 1.1; x.stroke(); }
    for (const [cx, cy] of [[-4, -39], [2, -38]]) { x.beginPath(); x.arc(cx, cy, 2.8, 0, 7); x.fillStyle = '#7a4a22'; x.fill(); x.stroke(); }
  },
  kaktus(x) { const d = 'M0 -1 V-34 M0 -13 H-10 V-24 M0 -18 H10 V-28', p = new Path2D(d); x.lineCap = 'round'; for (const [w, c] of [[11, INK], [8.6, '#4c9a48']]) { x.strokeStyle = c; x.lineWidth = w; x.stroke(p); } x.strokeStyle = '#86cc74'; x.lineWidth = 1.6; x.stroke(new Path2D('M-1.6 -3 V-34 M-11.4 -16 V-24 M8.6 -20 V-28')); x.fillStyle = '#ff6f91'; x.beginPath(); x.arc(0, -39, 3, 0, 7); x.fill(); },
  cam(x) { x.strokeStyle = INK; x.lineWidth = 6.4; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -10); x.stroke(); x.strokeStyle = '#6b4a34'; x.lineWidth = 4; x.stroke();
    for (const [y, w, h] of [[-7, 17, 22], [-20, 13.5, 20], [-33, 10, 21]]) { const t = (f, ...p) => { x.beginPath(); for (let k = 0; k < p.length; k += 2) x.lineTo(p[k], p[k + 1]); x.closePath(); x.fillStyle = f; x.fill(); }; x.lineJoin = 'round'; t('#2f7566', -w, y, 0, y - h, w, y, 0, y + 4); x.strokeStyle = INK; x.lineWidth = 1.2; x.stroke(); t('#235a50', w * 0.1, y - h * 0.8, w, y, 0, y + 4); t('#f3fafd', -w * 0.62, y - h * 0.38, 0, y - h, w * 0.62, y - h * 0.38, w * 0.28, y - h * 0.24, 0, y - h * 0.42, -w * 0.3, y - h * 0.2); } },
};
const TYPES = [r => 'cayir', () => 'guz', r => (r < 0.55 ? 'palmiye' : 'kaktus'), () => 'cam', () => 'orta'];
export const treeType = (b, r) => TYPES[b](r);
const made = new Map();
function sprite(type, dim) {
  const key = type + dim; let c = made.get(key); if (c) return c;
  c = document.createElement('canvas'); c.width = W * S; c.height = H * S; const x = c.getContext('2d'); x.scale(S, S); x.translate(OX, OY); x.lineCap = 'round'; ART[type](x);
  if (dim) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(8,22,46,.55)'; x.fillRect(0, 0, c.width, c.height); }
  made.set(key, c); return c;
}
// light: 0 keşfedilmemiş, 0.5 hatırlanan, 1 görünen
export function drawTree(ctx, t, x, y, z, time, light, alpha, egim = 0) {
  const k = z * t.s, sway = t.type === 'kaktus' ? 0 : Math.sin(time * 1.25 + t.i * 0.9 + t.j * 0.6) * 0.035 + Math.sin(time * 2.9 + t.i * 2.1) * 0.012 + egim;
  ctx.save(); ctx.translate(x, y); ctx.transform(k, 0, -sway * k, k, 0, 0);
  if (light < 0.98) { ctx.globalAlpha = Math.min(1, light * 2) * alpha; ctx.drawImage(sprite(t.type, true), -OX, -OY, W, H); }
  if (light > 0.52) { ctx.globalAlpha = (light - 0.5) * 2 * alpha; ctx.drawImage(sprite(t.type, false), -OX, -OY, W, H); }
  ctx.restore();
}
