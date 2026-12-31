// Sis: görüş hesabı saf mantıktır (çizimden bağımsız, test edilebilir).
// vis = şu an görünen kareler, seen = bir zamanlar görülmüş kareler,
// known = noktaların en son görülen sahibi (sis altında eski bilgi gösterilir).
import { CFG } from './config.js';
import { friend } from './sim.js';

// n: haritanın kenarındaki kare sayısı; ilk güncellemede oyunun alanına göre kurulur
export function createVision() {
  return { n: 0, vis: new Uint8Array(0), seen: new Uint8Array(0), known: {} };
}

function reveal(v, cx, cy, r) {
  const N = v.n;
  const i0 = Math.max(0, Math.floor(cx - r)), i1 = Math.min(N - 1, Math.ceil(cx + r));
  const j0 = Math.max(0, Math.floor(cy - r)), j1 = Math.min(N - 1, Math.ceil(cy + r));
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
    if (Math.hypot(i + 0.5 - cx, j + 0.5 - cy) <= r) { v.vis[i * N + j] = 1; v.seen[i * N + j] = 1; }
  }
}

// Takımın gördükleri; ortakların görüşü birdir
export function updateVision(v, g, team) {
  if (v.n !== g.field.n) { v.n = g.field.n; v.vis = new Uint8Array(v.n * v.n); v.seen = new Uint8Array(v.n * v.n); v.light = null; }
  v.vis.fill(0);
  if (!v.map) { v.map = true; for (const p of g.points) if (p.kind === 'saray' || p.kind === 'kisla') { reveal(v, p.x, p.y, 2); v.vis.fill(0); } } // ortadaki saray ve kışlaların yeri baştan bilinir
  for (const u of g.units) if (friend(g, u.team, team)) reveal(v, u.x, u.y, CFG.types[u.type].vision);
  for (const p of g.points) if (friend(g, p.owner, team)) reveal(v, p.x, p.y, p.base ? CFG.fog.base : CFG.fog.point);
  for (const p of g.points) if (p.kind === 'saray' || isVisible(v, p.x, p.y)) v.known[p.id] = p.owner; // sarayın sancağı her yerden görünür
}

export function isVisible(v, x, y) {
  if (!CFG.fog.enabled) return true;
  const i = Math.floor(x), j = Math.floor(y);
  return i >= 0 && j >= 0 && i < v.n && j < v.n && v.vis[i * v.n + j] === 1;
}
export function isSeen(v, x, y) {
  if (!CFG.fog.enabled) return true;
  const i = Math.floor(x), j = Math.floor(y);
  return i >= 0 && j >= 0 && i < v.n && j < v.n && v.seen[i * v.n + j] === 1;
}
