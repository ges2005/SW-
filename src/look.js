// Görünüm seçimi: bıyık, bıyık rengi, sancak ve zafer sevinci. Hepsi baştan serbesttir, oynayarak açılan bir şey yoktur.
import { drawSoldier, BIYIK, KIL } from './soldiers.js';
import { SANCAK, drawFlag, drawMark, markOf } from './banner.js';
import { CFG } from './config.js';

export const SEVINC = ['Zıplama', 'Fırıldak', 'Halay', 'Bıyık burma'];
const LIMIT = { biyik: BIYIK.length, kil: KIL.length, sancak: SANCAK.length, sevinc: SEVINC.length };
// kayıttan ya da ağdan gelen seçimi güvenli hâle getirir (tanınmayan değer = 0)
export const cleanLook = l => Object.fromEntries(Object.entries(LIMIT).map(([k, n]) => [k, l && Number.isInteger(l[k]) && l[k] >= 0 && l[k] < n ? l[k] : 0]));
export function loadLook() { try { return cleanLook(JSON.parse(localStorage.getItem('sw-gorunum'))); } catch { return cleanLook(null); } }
const save = l => { try { localStorage.setItem('sw-gorunum', JSON.stringify(l)); } catch { /* sessiz */ } };

// $: id ile öğe bulur; get(): { army }; change(look): seçim değişince
export function createLookTab($, get, change) {
  const look = loadLook(); let since = 0; const rows = {};
  const row = (key, list, paint) => {
    const el = $('lk-' + key); el.textContent = ''; rows[key] = [];
    list.forEach((it, i) => { const b = document.createElement('button'), c = paint ? document.createElement('canvas') : null; if (c) { c.width = 192; c.height = 120; b.append(c); } b.append(it.ad || it); b.dataset.look = key; b.dataset.i = i; b.onclick = () => { look[key] = i; save(look); if (key === 'sevinc') since = performance.now(); mark(); change(look, key); }; el.append(b); rows[key].push({ b, c, paint, i }); });
  };
  const face = (c, i) => { const x = c.getContext('2d'); x.clearRect(0, 0, 192, 120); drawSoldier(x, { x: 84, y: 322, z: 6.6, army: get().army, type: 'piyon', lvl: 1, id: 0, dir: 1, back: false, moving: false, cd: 0, t: 0.5, look: { ...look, biyik: i } }); };
  const flag = (c, i) => { const x = c.getContext('2d'), a = get().army; x.clearRect(0, 0, 192, 120); x.fillStyle = CFG.armies[a].color; x.strokeStyle = '#1c1522'; x.lineWidth = 5; x.beginPath(); x.roundRect(18, 10, 156, 100, 14); x.fill(); x.stroke(); x.save(); x.translate(96, 60); x.scale(6, 6); drawMark(x, markOf(a, { sancak: i }), '#fff', CFG.armies[a].color); x.restore(); };
  const joy = (c, i) => { const x = c.getContext('2d'); x.clearRect(0, 0, 192, 120); [58, 130].forEach((sx, k) => drawSoldier(x, { x: sx, y: 114, z: 1.62, army: get().army, type: 'piyon', lvl: 1, id: 0, dir: k && i !== 2 ? -1 : 1, back: false, moving: false, cd: 0, t: [0.3, 0.16, 0.26, 0.4][i], look, cheer: i + 1 })); };
  row('biyik', BIYIK, face); row('sancak', SANCAK, flag); row('sevinc', SEVINC, joy);
  row('kil', KIL, null); rows.kil.forEach(r => { const d = document.createElement('i'); d.className = 'top'; d.style.background = KIL[r.i].c; r.b.prepend(d); });
  const mark = () => { for (const [k, l] of Object.entries(rows)) for (const r of l) { r.b.classList.toggle('on', look[k] === r.i); } for (const r of rows.kil) r.b.disabled = !look.biyik; for (const r of rows.biyik) face(r.c, r.i); for (const r of rows.sancak) flag(r.c, r.i); for (const r of rows.sevinc) joy(r.c, r.i); };
  // önizleme: seçilen ordunun üç askeri ve sancağı; sevinç seçilince bir süre sevinirler
  const draw = now => {
    const c = $('lk-once'), x = c.getContext('2d'), t = now / 1000, a = get().army, cheer = now - since < 3200 ? 1 + look.sevinc : 0; x.clearRect(0, 0, c.width, c.height);
    drawFlag(x, 96, 330, 74, 3.2, t, CFG.armies[a].color, markOf(a, look), 1, 1);
    [['okcu', 480, 300, 2.7, -1], ['piyon', 300, 340, 4.1, 1]].forEach(([type, sx, sy, z, dir], i) => { x.fillStyle = 'rgba(0,0,0,.22)'; x.beginPath(); x.ellipse(sx, sy, 15 * z, 6 * z, 0, 0, 7); x.fill(); drawSoldier(x, { x: sx, y: sy, z, army: a, type, lvl: 1, id: i + 1, dir, back: false, moving: false, cd: 0, t, look, cheer }); });
  };
  mark(); return { look, mark, draw };
}

// Giriş ekranının tepesindeki geçit: dört ordudan birer asker
export function drawParade(c, t, army, look) {
  const x = c.getContext('2d'), W = c.width, H = c.height; x.clearRect(0, 0, W, H);
  x.fillStyle = '#6db944'; x.strokeStyle = '#1c1522'; x.lineWidth = 5; x.beginPath(); x.ellipse(W / 2, H + 70, W * 0.62, 132, 0, 0, 7); x.fill(); x.stroke(); x.fillStyle = '#86cf55'; x.beginPath(); x.ellipse(W / 2, H + 78, W * 0.56, 118, 0, 0, 7); x.fill();
  const order = [0, 1, 2, 3].filter(a => a !== army), spot = [[order[0], 190, H - 34, 3, 1, 'zirh'], [order[1], 725, H - 34, 3, -1, 'piyon'], [order[2], 585, H - 26, 3.1, -1, 'okcu'], [army, 400, H - 16, 3.9, 1, 'piyon']];
  drawFlag(x, 300, H - 30, 72, 2.6, t, CFG.armies[army].color, markOf(army, look));
  for (const [a, sx, sy, z, dir, type] of spot) { x.fillStyle = 'rgba(0,0,0,.22)'; x.beginPath(); x.ellipse(sx, sy, 15 * z, 5.5 * z, 0, 0, 7); x.fill(); drawSoldier(x, { x: sx, y: sy, z, army: a, type, lvl: 1, id: a + 1, dir, back: false, moving: false, cd: 0, t, look: a === army ? look : null }); }
}
