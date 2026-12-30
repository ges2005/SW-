// Haritanın canlılığı: su parıltısı, bulut gölgeleri, gökyüzü bulutları, kuşlar ve bölgeye göre kar, yaprak, kum, kelebek. Yalnızca görüntüdür.
import { toScreen, toWorld, fromWorld, TW, TH } from './iso.js';
import { CFG } from './config.js';
const N = CFG.mapSize;
let puff = null;
const cloud = () => { if (puff) return puff; puff = document.createElement('canvas'); puff.width = 256; puff.height = 128; const x = puff.getContext('2d'); for (const [a, b, r] of [[70, 74, 44], [118, 54, 52], [168, 68, 46], [204, 82, 30], [40, 84, 26], [130, 84, 40]]) { const g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, 'rgba(255,255,255,.85)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); } return puff; };
let shade = null;
const shadow = () => { if (shade) return shade; shade = document.createElement('canvas'); shade.width = 256; shade.height = 128; const x = shade.getContext('2d'); x.drawImage(cloud(), 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#04122e'; x.fillRect(0, 0, 256, 128); return shade; };

// gökyüzü: adanın arkasında ağır ağır süzülen bulutlar
export function drawSky(ctx, cam, t) {
  for (let k = 0; k < 7; k++) { const w = (260 + (k * 73) % 180) * (0.6 + cam.zoom * 0.4), W = cam.w + w * 2, x = ((k * 317 + t * (5 + k % 3 * 3) - cam.x * cam.zoom * 0.25) % W + W) % W - w, y = ((k * 191 - cam.y * cam.zoom * 0.22) % (cam.h + 200) + cam.h + 200) % (cam.h + 200) - 100; ctx.globalAlpha = 0.16; ctx.drawImage(cloud(), x, y, w, w * 0.5); }
  ctx.globalAlpha = 1;
}
export function drawWater(ctx, cam, ponds, t) {
  const z = cam.zoom;
  for (const p of ponds) {
    const s = toScreen(cam, p.i, p.j), k = z * p.s; if (s.x < -60 || s.y < -40 || s.x > cam.w + 60 || s.y > cam.h + 40) continue;
    ctx.save(); ctx.translate(s.x, s.y); ctx.scale(k, k); ctx.lineCap = 'round';
    if (p.b === 3) { const q = (t * 0.5 + p.i) % 3; if (q < 0.6) { const a = Math.sin(q / 0.6 * Math.PI), u = 5 * a; ctx.translate(-8 + (p.i * 7) % 16, -3); ctx.fillStyle = `rgba(255,255,255,${a})`; ctx.beginPath(); ctx.moveTo(0, -u); ctx.lineTo(u * 0.2, 0); ctx.lineTo(0, u); ctx.lineTo(-u * 0.2, 0); ctx.fill(); ctx.beginPath(); ctx.moveTo(-u, 0); ctx.lineTo(0, -u * 0.2); ctx.lineTo(u, 0); ctx.lineTo(0, u * 0.2); ctx.fill(); } }
    else { ctx.lineWidth = 1.5; for (let n = 0; n < 4; n++) { const q = (t * 0.22 + n * 0.25 + p.i * 0.37) % 1, y = -8 + n * 5, w = 6 + (n * 5) % 7; ctx.strokeStyle = `rgba(255,255,255,${0.65 * Math.sin(q * Math.PI)})`; const x = -16 + q * 22 + (n % 2) * 8; ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.quadraticCurveTo(x, y - 2, x + w / 2, y); ctx.stroke(); } const q = (t * 0.35 + p.j * 0.3) % 1; ctx.strokeStyle = `rgba(255,255,255,${0.4 * (1 - q)})`; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(6, 1, 4 + q * 16, 1.8 + q * 6.6, 0, 0, 7); ctx.stroke(); }
    ctx.restore();
  }
}
export function drawShadows(ctx, cam, t) { // ada üstünde gezen bulut gölgeleri
  const z = cam.zoom, c = [[0, 0], [N, 0], [N, N], [0, N]].map(p => toScreen(cam, ...p)); ctx.save(); ctx.beginPath(); c.forEach(p => ctx.lineTo(p.x, p.y)); ctx.clip(); ctx.globalAlpha = 0.17;
  for (let k = 0; k < 4; k++) { const span = N * TW + 700, wx = ((k * 547 + t * 17) % span) - span / 2, wy = (k * 263) % (N * TH), w = (420 + k * 60) * z; ctx.drawImage(shadow(), (wx - cam.x) * z + cam.w / 2 - w / 2, (wy - cam.y) * z + cam.h / 2 - w / 4, w, w * 0.5); }
  ctx.restore();
}
// ekrandaki bölgenin havasına göre tanecikler ve kuş sürüsü. see(i, j): kare şu an görünüyor mu
const bits = []; let lastT = 0;
export function drawAir(ctx, cam, t, biome, see) {
  const z = cam.zoom, dt = Math.min(0.1, Math.max(0, t - lastT)); lastT = t;
  for (let n = 0; n < 3 && bits.length < 26; n++) { const w = fromWorld((Math.random() * cam.w - cam.w / 2) / z + cam.x, (Math.random() * cam.h - cam.h / 2) / z + cam.y), i = Math.floor(w.i), j = Math.floor(w.j); if (i < 0 || j < 0 || i >= N || j >= N || !see(i, j)) continue; const b = biome[i * N + j]; if (b === 4 || (b === 0 && Math.random() < 0.94)) continue; bits.push({ x: w.i, y: w.j, b, t: 0, life: b === 0 ? 6 : 3.4, h: b === 0 ? 14 : b === 2 ? 10 : 90, s: Math.random() * 7 }); }
  for (let k = bits.length - 1; k >= 0; k--) {
    const q = bits[k]; q.t += dt; if (q.t > q.life) { bits.splice(k, 1); continue; } const r = q.t / q.life, s = toScreen(cam, q.x, q.y); ctx.globalAlpha = Math.min(1, r * 6, (1 - r) * 4);
    if (q.b === 3) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(s.x + Math.sin(q.t * 2 + q.s) * 9 * z, s.y - q.h * (1 - r) * z, 1.9 * z, 0, 7); ctx.fill(); }
    else if (q.b === 1) { ctx.save(); ctx.translate(s.x + Math.sin(q.t * 2 + q.s) * 16 * z, s.y - q.h * (1 - r) * z); ctx.rotate(q.t * 2.4 + q.s); ctx.scale(z, z * Math.cos(q.t * 3)); ctx.fillStyle = q.s > 3.5 ? '#e07a2a' : '#f0b63e'; ctx.beginPath(); ctx.ellipse(0, 0, 4, 2.2, 0, 0, 7); ctx.fill(); ctx.restore(); }
    else if (q.b === 2) { ctx.strokeStyle = 'rgba(255,240,205,.8)'; ctx.lineWidth = 1.5 * z; const x = s.x + r * 70 * z; ctx.beginPath(); ctx.moveTo(x, s.y - 6 * z); ctx.quadraticCurveTo(x + 14 * z, s.y - 12 * z, x + 30 * z, s.y - 5 * z); ctx.stroke(); }
    else { const x = s.x + Math.sin(q.t * 0.9 + q.s) * 34 * z, y = s.y - (q.h + Math.sin(q.t * 3.1) * 7) * z, f = Math.abs(Math.sin(q.t * 13)); ctx.fillStyle = ['#ff8ab8', '#ffd84a', '#9ad8ff'][Math.floor(q.s) % 3]; for (const d of [-1, 1]) { ctx.beginPath(); ctx.ellipse(x + d * 2.6 * f * z, y, 2.8 * f * z + 0.4, 3.2 * z, d * 0.5, 0, 7); ctx.fill(); } ctx.fillStyle = '#2a1c16'; ctx.fillRect(x - 0.6 * z, y - 3 * z, 1.2 * z, 6 * z); }
  }
  ctx.globalAlpha = 1;
  const cyc = t % 22; if (cyc < 11) { // kuş sürüsü
    const r = cyc / 11, a = toWorld(N * 0.1, N * 0.9), b = toWorld(N * 0.95, N * 0.25), wx = a.x - 250 + (b.x - a.x + 500) * r, wy = a.y + (b.y - a.y) * r - 60;
    for (let k = 0; k < 6; k++) { const x = (wx - Math.abs(k - 2.5) * 22 - cam.x) * z + cam.w / 2, y = (wy + (k - 2.5) * 17 - cam.y) * z + cam.h / 2; if (x < -30 || x > cam.w + 30) continue; const f = Math.sin(t * 9 + k * 1.1) * 5; ctx.fillStyle = 'rgba(4,18,46,.16)'; ctx.beginPath(); ctx.ellipse(x, y + 110 * z, 7 * z, 2.4 * z, 0, 0, 7); ctx.fill(); for (const [w, c] of [[4, '#1c1522'], [2.2, '#fff']]) { ctx.strokeStyle = c; ctx.lineWidth = w * z; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - 9 * z, y - f * z); ctx.quadraticCurveTo(x - 4 * z, y - 3 * z, x, y); ctx.quadraticCurveTo(x + 4 * z, y - 3 * z, x + 9 * z, y - f * z); ctx.stroke(); } }
    ctx.lineCap = 'butt';
  }
}
