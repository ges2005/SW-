// Sancak: rüzgârda dalgalanan bayrak ve üstündeki işaret. İşaretler menüden seçilebilir (0 = ordunun kendi işareti).
const INK = '#1c1522';
export const SANCAK = [
  { ad: 'Orduya özgü' }, { ad: 'Hilal', k: 'hilal' }, { ad: 'Haç', k: 'hac' }, { ad: 'Güneş', k: 'gunes' }, { ad: 'Balta', k: 'balta' }, { ad: 'Bıyık', k: 'biyik' }, { ad: 'Yıldız', k: 'yildiz' }, { ad: 'Kurt', k: 'kurt' }, { ad: 'Kılıç', k: 'kilic' },
];
const OWN = ['hilal', 'hac', 'gunes', 'balta'];
export const markOf = (army, look) => (look && SANCAK[look.sancak] && SANCAK[look.sancak].k) || OWN[army] || 'biyik';
// işaret: merkez (0,0), yarıçap yaklaşık 6
export function drawMark(x, k, c, hole) {
  x.fillStyle = c; x.strokeStyle = c; x.lineCap = x.lineJoin = 'round';
  if (k === 'hilal') { x.beginPath(); x.arc(-1, 0, 5, 0, 7); x.fill(); x.fillStyle = hole; x.beginPath(); x.arc(0.9, 0, 4.1, 0, 7); x.fill(); x.fillStyle = c; star(x, 3.4, 0, 2.3); }
  else if (k === 'hac') { x.fillRect(-1.4, -6, 2.8, 12); x.fillRect(-5, -2.6, 10, 2.8); }
  else if (k === 'gunes') { x.beginPath(); x.arc(0, 0, 2.7, 0, 7); x.fill(); x.lineWidth = 1.4; x.beginPath(); for (let a = 0; a < 8; a++) { x.moveTo(Math.cos(a * 0.785) * 4.1, Math.sin(a * 0.785) * 4.1); x.lineTo(Math.cos(a * 0.785) * 6.2, Math.sin(a * 0.785) * 6.2); } x.stroke(); }
  else if (k === 'balta') { x.lineWidth = 1.5; x.beginPath(); x.moveTo(0, -5.6); x.lineTo(0, 6); x.stroke(); for (const d of [-1, 1]) { x.beginPath(); x.moveTo(0, -4.6); x.quadraticCurveTo(d * 3, -4, d * 5.6, -6); x.quadraticCurveTo(d * 6.8, -2, d * 5.6, 1.6); x.quadraticCurveTo(d * 3, -0.6, 0, -0.6); x.fill(); } }
  else if (k === 'yildiz') star(x, 0, 0, 6);
  else if (k === 'kurt') { x.beginPath(); for (const [a, b] of [[-5.4, -6], [-2.4, -3], [2.4, -3], [5.4, -6], [5.2, 0], [2.4, 2.6], [0, 6.2], [-2.4, 2.6], [-5.2, 0]]) x.lineTo(a, b); x.fill(); x.fillStyle = hole; for (const d of [-1, 1]) { x.beginPath(); x.moveTo(d * 1, 0.4); x.lineTo(d * 3.4, -1.2); x.lineTo(d * 2.8, 0.8); x.fill(); } }
  else if (k === 'kilic') { for (const d of [-1, 1]) { x.save(); x.scale(d, 1); x.rotate(0.75); x.fillRect(-0.9, -6.6, 1.8, 9.4); x.fillRect(-2.8, 2.4, 5.6, 1.5); x.fillRect(-0.8, 3.6, 1.6, 2.8); x.restore(); } }
  else { x.beginPath(); x.moveTo(0, -1); x.quadraticCurveTo(-3, -3, -5.6, 0); x.quadraticCurveTo(-7.4, 1, -7.4, -3); x.quadraticCurveTo(-9.4, 3, -5.6, 3.6); x.quadraticCurveTo(-1.6, 4, 0, 1.4); x.quadraticCurveTo(1.6, 4, 5.6, 3.6); x.quadraticCurveTo(9.4, 3, 7.4, -3); x.quadraticCurveTo(7.4, 1, 5.6, 0); x.quadraticCurveTo(3, -3, 0, -1); x.fill(); }
}
function star(x, cx, cy, r) { x.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 - Math.PI / 2, q = k % 2 ? r * 0.42 : r; x.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } x.fill(); }

// x, y: direğin dibi; len: direk boyu; lift 0..1: bayrağın direkteki yüksekliği; color null ise yalnızca direk
export function drawFlag(ctx, x, y, len, z, t, color, mark, lift = 1, size = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(z, z); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const [w, c] of [[4, INK], [2.2, '#c79a5b']]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -len); ctx.stroke(); }
  ctx.fillStyle = '#ffd24a'; ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(0, -len - 2, 2.8, 0, 7); ctx.fill(); ctx.stroke();
  if (color) {
    const w = 30 * size, h = 19 * size, y0 = -len + 2 + (1 - lift) * (len - h - 6), n = 7, up = [], dn = [];
    for (let k = 0; k <= n; k++) { const q = k / n, s = Math.sin(t * 5.2 - q * 5) * 2.6 * q; up.push([q * w, y0 + s]); dn.push([q * w - (k === n ? 4 : 0), y0 + h + s + q]); }
    ctx.beginPath(); up.forEach(p => ctx.lineTo(...p)); ctx.lineTo(w - 6, y0 + h / 2 + Math.sin(t * 5.2 - 5) * 2.6); dn.reverse().forEach(p => ctx.lineTo(...p)); ctx.closePath(); ctx.fillStyle = color; ctx.fill();
    ctx.save(); ctx.clip(); for (let k = 0; k < n; k++) { const q = (k + 0.5) / n, l = Math.cos(t * 5.2 - q * 5); ctx.fillStyle = l > 0 ? `rgba(255,255,255,${l * 0.2})` : `rgba(0,0,0,${-l * 0.2})`; ctx.fillRect(k / n * w, y0 - 5, w / n + 0.3, h + 10); } ctx.restore();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.stroke(); ctx.save(); ctx.translate(w * 0.44, y0 + h / 2 + Math.sin(t * 5.2 - 2.2) * 1.3); ctx.scale(size, size); drawMark(ctx, mark, '#fff', color); ctx.restore();
  }
  ctx.restore();
}
