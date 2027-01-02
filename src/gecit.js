// Ana ekranın tepesindeki geçit: dört ordudan birer asker. Dokununca gıdıklanırlar, bıyıkları zıplar; çok dokununca sinirlenip ekranın dibine gelirler (kizgin.js).
// Ayarlar'daki "Bıyık gürlüğü" bu askerlerin bıyığını büyütür. Hiçbirinin oyuna etkisi yoktur.
import { drawSoldier, drawBiyik } from './soldiers.js';
import { drawFlag, markOf } from './banner.js';
import { CFG } from './config.js';
import { TEPKI } from './sakalar.js';
import { calm } from './fx.js';
import { createKizgin, SOZLER } from './kizgin.js';

const GID = 0.95, SABIR = [6, 3], UNUT = 25; // gıdıklanma süresi (sn), sinirlenene kadarki dokunuş (ilk, sonrakiler), siniri geçene kadarki süre (sn)
export const NORMAL = 20; // bıyık gürlüğünün olağan hâli
export const gurAdi = v => (v < 5 ? 'Köse' : v < NORMAL ? 'Yeni terlemiş' : v === NORMAL ? 'Normal' : v <= 40 ? 'Gür' : v <= 60 ? 'Heybetli' : v <= 80 ? 'Kapıdan sığmaz' : v < 100 ? 'Tehlikeli' : 'İmdat!');
// büyütme katı: 0 köse, NORMAL'de 1; tam açıkken bıyık enBuyuk katına çıkar
const kat = (v, enBuyuk) => (v <= NORMAL ? v / NORMAL : enBuyuk ** ((v - NORMAL) / (100 - NORMAL)));

const spots = (army, H) => { const o = [0, 1, 2, 3].filter(a => a !== army); return [[o[0], 190, H - 34, 3, 1, 'zirh'], [o[1], 725, H - 34, 3, -1, 'piyon'], [o[2], 585, H - 26, 3.1, -1, 'okcu'], [army, 400, H - 16, 3.9, 1, 'piyon']]; };

// kutu: .brand; get(): { army, look, gur }; soyle(kayıt adı, ordu): sözü okur; ses(ad, güç)
export function createGecit(kutu, { get, soyle, ses }) {
  const cv = kutu.querySelector('#sahne'), ust = kutu.querySelector('#biyiklar'), balon = kutu.querySelector('#balon'), x = cv.getContext('2d'), u = ust.getContext('2d'), W = cv.width, H = cv.height;
  const hal = [0, 1, 2, 3].map(() => ({ n: 0, son: -1e9, gid: -1e9, sira: 0, ofke: 0, ofkeT: -1e9, cik: -9 })); let simdi = 0, kapat = 0, temiz = true;
  const kizgin = createKizgin(document.getElementById('kizgin'), { soyle, ses }); let gelen = -1;
  const de = (ad, a) => { // askerin üstünde konuşma balonu, sesi de okunur
    const s = spots(get().army, H).find(q => q[0] === a), r = cv.getBoundingClientRect(), k = kutu.getBoundingClientRect(), px = r.left - k.left + s[1] / W * r.width;
    balon.textContent = TEPKI[ad][1]; balon.hidden = false; const w = balon.offsetWidth, sol = Math.max(0, Math.min(k.width - w, px - w / 2)); balon.style.left = sol + 'px'; balon.style.setProperty('--uc', Math.max(18, Math.min(w - 18, px - sol)) + 'px');
    balon.classList.remove('gel'); void balon.offsetWidth; balon.classList.add('gel'); kapat = performance.now() + 1400 + TEPKI[ad][1].length * 45; soyle(`k-${ad}`);
  };
  function dokun(a) {
    const h = hal[a], t = performance.now() / 1000; ses('tik', 0.4);
    if (kizgin.mesgul) return; if (t - h.ofkeT > UNUT) h.ofke = 0;
    if (t - h.son > 4) h.n = 0; h.son = t; h.gid = t;
    if (++h.n >= SABIR[h.ofke ? 1 : 0]) { h.n = 0; h.gid = -1e9; balon.hidden = true; soyle(null); sinirlen(a); return; }
    if (h.n % 2 === 1) de(`gid-${a}-${h.sira++ % 3}`, a); // her dokunuşta konuşmaz, yalnızca güler
  }
  function sinirlen(a) {
    const g = get(), [, , , z, dir, type] = spots(g.army, H).find(q => q[0] === a); gelen = a; hal[a].ofkeT = simdi;
    kizgin.gel(a, hal[a].ofke, { type, dir, gur: g.gur, look: a === g.army ? g.look : null, yer: () => { const r = cv.getBoundingClientRect(), s = spots(get().army, H).find(q => q[0] === a); return { x: r.left + s[1] / W * r.width, y: r.top + s[2] / H * r.height, kx: z * r.width / W, ky: z * r.height / H }; } });
  }
  cv.addEventListener('click', e => {
    const r = cv.getBoundingClientRect(), px = (e.clientX - r.left) / r.width * W, py = (e.clientY - r.top) / r.height * H; let en = null, d = 1;
    for (const [a, sx, sy, z] of spots(get().army, H)) { const q = Math.max(Math.abs(px - sx) / (24 * z), Math.abs(py - (sy - 34 * z)) / (44 * z)); if (q < d) { d = q; en = a; } }
    if (en !== null) dokun(en);
  });

  function ciz(now) {
    const t = simdi = now / 1000, { army, look, gur } = get(), sakin = calm(); if (!balon.hidden && now > kapat) balon.hidden = true;
    kizgin.ciz(t); if (gelen >= 0) { const h = hal[gelen]; if (kizgin.kim) { h.ofke = kizgin.kim.no + 1; h.ofkeT = t; } else if (!kizgin.biyik) { if (h.ofke >= SOZLER.length) { h.ofke = 0; h.cik = t; } gelen = -1; } } // son sözden sonra bıyığı yeniden çıkar
    x.clearRect(0, 0, W, H);
    x.fillStyle = '#6db944'; x.strokeStyle = '#1c1522'; x.lineWidth = 5; x.beginPath(); x.ellipse(W / 2, H + 70, W * 0.62, 132, 0, 0, 7); x.fill(); x.stroke(); x.fillStyle = '#86cf55'; x.beginPath(); x.ellipse(W / 2, H + 78, W * 0.56, 118, 0, 0, 7); x.fill();
    drawFlag(x, 300, H - 30, 72, 2.6, t, CFG.armies[army].color, markOf(army, look));
    const biyiklar = [];
    for (const [a, sx, sy, z, dir, type] of spots(army, H)) {
      const h = hal[a], g = t - h.gid, gul = g < GID, l = a === army ? look : null; if (kizgin.kim && kizgin.kim.a === a) continue; // ekranın dibinde
      const kopuk = gelen === a, cik = t - h.cik, ayri = !kopuk && (gul || gur !== NORMAL || cik < 0.6); // bıyık askerden ayrı çizilecek mi
      x.fillStyle = 'rgba(0,0,0,.22)'; x.beginPath(); x.ellipse(sx, sy, 15 * z, 5.5 * z, 0, 0, 7); x.fill();
      x.save(); x.translate(sx, sy);
      if (gul && !sakin) { const q = 1 - g / GID; x.rotate(Math.sin(g * 38) * 0.075 * q); x.scale(1 + Math.sin(g * 30) * 0.05 * q, 1 - Math.sin(g * 30) * 0.05 * q); } // gülmekten sarsılır
      drawSoldier(x, { x: 0, y: 0, z, army: a, type, lvl: 1, id: a + 1, dir, back: false, moving: false, cd: 0, t, look: l, gul, kel: kopuk ? 1 : ayri && (gur < 5 ? 2 : 1) }); x.restore();
      if (ayri) { const b = Math.sin(t * 2.4 + a + 1) * 0.45, zip = gul && !sakin ? Math.abs(Math.sin(g / GID * Math.PI * 2)) * (1 - g / GID * 0.6) * 25 : 0; biyiklar.push([a, l, sx + dir * 3.4 * 1.15 * z, sy - (34 + b + zip) * 1.15 * z, z * 1.15, dir, gul && !sakin ? Math.sin(g * 24) * 0.3 * (1 - g / GID) : 0, cik < 0.6 ? 1 + 0.5 * Math.sin(cik / 0.6 * Math.PI) - (1 - Math.min(1, cik / 0.25)) : 1]); }
    }
    if (!biyiklar.length) { if (!temiz) { u.clearRect(0, 0, ust.width, ust.height); temiz = true; } return; }
    // bıyık katmanı: ekranın enince, başlığın arkasında, askerlerin önünde
    const r = cv.getBoundingClientRect(), o = ust.getBoundingClientRect(), D = Math.min(2, window.devicePixelRatio || 1), en = Math.round(o.width * D), boy = Math.round(o.height * D); if (ust.width !== en || ust.height !== boy) { ust.width = en; ust.height = boy; }
    u.setTransform(1, 0, 0, 1, 0, 0); u.clearRect(0, 0, en, boy); temiz = false; const kx = r.width / W * D, ky = r.height / H * D;
    for (const [a, l, bx, by, z, dir, don, buyu] of biyiklar) {
      const ben = a === army, buyuk = Math.max(3, Math.min(o.width, 640) * D * (ben ? 1.3 : 0.62) / (28 * z * ky)); // en gür hâlinde ekrandan taşar
      const m = kat(gur, buyuk) * buyu; if (m < 0.05) continue; const f = Math.min(1, (m - 1) / 4), nefes = m > 1.5 && !sakin ? 1 + Math.sin(t * 2.2 + a) * 0.02 : 1;
      u.save(); u.translate((r.left - o.left) * D + bx * kx, (r.top - o.top) * D + by * ky); u.rotate(don); u.scale(dir * z * (kx + (ky - kx) * f) * m * nefes, z * ky * m * nefes); drawBiyik(u, a, l, m); u.restore();
    }
  }
  return { ciz, dokun, hal, de, kizgin, get mesgul() { return kizgin.mesgul; }, kapat() { balon.hidden = true; } };
}
