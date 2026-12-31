// Sisin görüntüsü: karelerin ışığı zamanla değişir (0 karanlık, 0.5 hatırlanan, 1 görünen) ve kenarlar yumuşak geçer. Kurala etkisi yoktur.
import { CFG } from './config.js';
import { toScreen } from './iso.js';
const K = 3; let N = 0, G = 0, M = 0, near = null; // N: haritanın kareleri, G: çevresinde ikişer kare payla, M: üçer alt noktayla
// kübik B-spline ağırlıkları: her kareyi 3 alt noktaya yumuşatır
const WT = [0, 1, 2].map(p => { const c = (p + 0.5) / K - 0.5, f = c - Math.floor(c); return { o: Math.floor(c) - 1, w: [(1 - f) ** 3 / 6, (3 * f ** 3 - 6 * f * f + 4) / 6, (-3 * f ** 3 + 3 * f * f + 3 * f + 1) / 6, f ** 3 / 6] }; });
const cloud = new Float32Array(64 * 64); { let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, g = q => Array.from({ length: q * q }, r); for (const [q, a] of [[4, 0.55], [8, 0.3], [16, 0.15]]) { const v = g(q); for (let i = 0; i < 64; i++) for (let j = 0; j < 64; j++) { const x = i / 64 * q, y = j / 64 * q, x0 = Math.floor(x), y0 = Math.floor(y), e = t => t * t * (3 - 2 * t), u = e(x - x0), w = e(y - y0), at = (m, n) => v[(m % q) * q + n % q]; cloud[i * 64 + j] += a * ((at(x0, y0) * (1 - u) + at(x0 + 1, y0) * u) * (1 - w) + (at(x0, y0 + 1) * (1 - u) + at(x0 + 1, y0 + 1) * u) * w); } } }
let cv = null, cx = null, img = null, src = null, mid = null, made = null;
// Alan değişince: her sis karesinin ışığını aldığı en yakın kara karesi (kıyıdan bir kareden uzaksa -1: sis orada biter)
function fit(F) {
  made = F; N = F.n; G = N + 4; M = G * K; src = new Float32Array(G * G); mid = new Float32Array(G * M); near = new Int32Array(G * G); const cl = v => Math.max(0, Math.min(N - 1, Math.floor(v)));
  for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) { const x = i - 1.5, y = j - 1.5, d = F.depth(x, y), p = d >= 0 ? { x, y } : F.clamp(x, y, 0.3); near[i * G + j] = d < -1 ? -1 : cl(p.x) * N + cl(p.y); }
  cv = document.createElement('canvas'); cv.width = cv.height = M; cx = cv.getContext('2d'); img = cx.createImageData(M, M);
}

export function updateLight(V, t) {
  const n2 = V.n * V.n, first = !V.light; if (first) { V.light = new Float32Array(n2); V.lightT = t; V.drawn = -1; }
  const k = first ? 1 : 1 - Math.exp(-Math.max(0, Math.min(0.2, t - V.lightT)) * 5); V.lightT = t; const on = CFG.fog.enabled;
  for (let q = 0; q < n2; q++) { const to = !on || V.vis[q] ? 1 : V.seen[q] ? 0.5 : 0, d = to - V.light[q]; if (d) V.light[q] = Math.abs(d) < 0.004 ? to : V.light[q] + d * k; }
  return V.light;
}
export const lightAt = (V, x, y) => V.light[Math.max(0, Math.min(V.n - 1, Math.floor(x))) * V.n + Math.max(0, Math.min(V.n - 1, Math.floor(y)))];
export function drawFog(ctx, cam, V, t, F) {
  if (!CFG.fog.enabled) return;
  if (made !== F) { fit(F); V.drawn = -1; }
  if (V.drawn < 0 || t - V.drawn > 0.045 || t < V.drawn) {
    V.drawn = t;
    for (let q = 0; q < G * G; q++) { const L = near[q] < 0 ? 1 : V.light[near[q]]; src[q] = L <= 0.5 ? 0.97 - 0.94 * L : 1 - L; }
    for (let i = 0; i < G; i++) for (let v = 0; v < M; v++) { const q = WT[v % K], b = Math.floor(v / K) + q.o; let s = 0; for (let n = 0; n < 4; n++) { const j = b + n; if (j >= 0 && j < G) s += q.w[n] * src[i * G + j]; } mid[i * M + v] = s; }
    const d = img.data, dx = t * 0.9, fx = dx % 1, bx = Math.floor(dx);
    for (let u = 0; u < M; u++) { const q = WT[u % K], a = Math.floor(u / K) + q.o; for (let v = 0; v < M; v++) { let s = 0; for (let n = 0; n < 4; n++) { const i = a + n; if (i >= 0 && i < G) s += q.w[n] * mid[i * M + v]; }
      const c = cloud[((u + bx) & 63) * 64 + (v & 63)] * (1 - fx) + cloud[((u + bx + 1) & 63) * 64 + (v & 63)] * fx, n = Math.max(0, c - 0.36) * 1.5, p = (v * M + u) * 4; d[p] = 8 + 26 * n; d[p + 1] = 20 + 44 * n; d[p + 2] = 44 + 74 * n; d[p + 3] = Math.min(255, s * 262); } }
    cx.putImageData(img, 0, 0);
  }
  const o = toScreen(cam, -2, -2), k = cam.zoom / K; ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'low'; ctx.transform(32 * k, 16 * k, -32 * k, 16 * k, o.x, o.y); ctx.drawImage(cv, 0, 0); ctx.restore();
}
