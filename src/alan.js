// Savaş alanının biçimi: 2 kişide dikdörtgen, 3 kişide üçgen, 4 kişide kare. Her alan, merkezinin çevresinde
// oyuncu sayısı kadar döndürülünce kendine oturur; kaleler ve binalar da böyle döndüğü için herkesin payı eşittir.
// 0. köşe her zaman ekranın solundadır. Koordinatlar kare (i, j) cinsindendir; ekranda sağ = i - j, aşağı = i + j.
const Q = Math.SQRT1_2, COS = { 2: -1, 3: -0.5, 4: 0 }, SIN = { 2: 0, 3: 0.8660254037844386, 4: 1 };
const TW = 64, TH = 32;
export const ekran = (u, v) => [(u + v) * Q, (v - u) * Q]; // ekranda u kare sağa, v kare aşağıya -> (i, j)

// Biçimler merkeze göre verilir. kose: bir kenarın iki ucu, k kez döndürülünce bütün alan çıkar. kale: 0. kalenin yeri. en: merkezden kenara en kısa yol
const BICIM = {
  4: { kose: [[-12, 12]], kale: [-9, 9], en: 12, c: [12, 12], n: 24 },
  3: { kose: [ekran(-16, 2.02), ekran(-16, -2.02)], kale: ekran(-12.5, 0), en: 9.75, c: [13, 16], n: 29 }, // uçları küt üçgen: kalenin çevresinde yer kalır
  2: { kose: [[-7, 14], [7, 14]], kale: [0, 10.5], en: 7, c: [7, 14], n: 28 },
};

const cache = {};
export function fieldOf(k) {
  if (cache[k]) return cache[k];
  const B = BICIM[k], [ci, cj] = B.c;
  // bir komşuya doğru dönüş (merkeze göre)
  const turn = ([x, y], times = 1) => { for (let t = 0; t < times; t++) [x, y] = [x * COS[k] - y * SIN[k], x * SIN[k] + y * COS[k]]; return [x + 0, y + 0]; };
  const poly = []; for (let t = 0; t < k; t++) for (const p of B.kose) { const [x, y] = turn(p, t); poly.push([ci + x, cj + y]); }
  { // köşeler hep aynı yönde sıralansın: kenarların dışı hep aynı yanda kalır
    const a = poly.map(([x, y]) => Math.atan2(y - cj, x - ci)), order = poly.map((_, i) => i).sort((p, q) => a[p] - a[q]), copy = poly.slice(); order.forEach((from, to) => { poly[to] = copy[from]; });
  }
  const edges = poly.map((a, i) => { const b = poly[(i + 1) % poly.length], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), nx = dy / L, ny = -dx / L; return { a, b, nx, ny, d: nx * a[0] + ny * a[1] }; });
  // kenara uzaklık: içeride artı, dışarıda eksi
  const depth = (x, y) => { let m = Infinity; for (const e of edges) { const q = e.d - e.nx * x - e.ny * y; if (q < m) m = q; } return m; };
  const inset = {}; // kenarlardan m kare içerideki alanın köşeleri
  const inner = m => inset[m] || (inset[m] = edges.map((e, i) => { const f = edges[(i + 1) % edges.length], p = e.d - m, q = f.d - m, D = e.nx * f.ny - e.ny * f.nx; return [(p * f.ny - q * e.ny) / D, (e.nx * q - f.nx * p) / D]; }));
  // Alanın dışındaki noktayı, kenardan en az m kare içerideki en yakın yere çeker
  const clamp = (x, y, m = 0) => {
    if (depth(x, y) >= m) return { x, y };
    const P = inner(m); let best = null, bd = Infinity;
    for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy))), px = a[0] + dx * t, py = a[1] + dy * t, d = Math.hypot(px - x, py - y); if (d < bd) { bd = d; best = { x: px, y: py }; } }
    return best;
  };
  const wx = poly.map(([i, j]) => (i - j) * TW / 2), wy = poly.map(([i, j]) => (i + j) * TH / 2), x0 = Math.min(...wx), y0 = Math.min(...wy);
  const land = { x: x0, y: y0, w: Math.max(...wx) - x0, h: Math.max(...wy) - y0 }; // dünyadaki (izometrik) çerçevesi
  return cache[k] = { k, n: B.n, c: { x: ci, y: cj }, kale: B.kale, en: B.en, poly, edges, land, turn, depth, clamp };
}
