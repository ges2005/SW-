// Fazla gıdıklanan asker: sinirlenir, yerinden çıkıp ekranın dibine kadar yürür, bize bakıp parmağını sallaya sallaya söylenir, sonra yerine döner.
// Üstüne gidildikçe sıradaki sözü söyler (TEPKI, sinir-0…). Son sözde pes eder, bıyığını çıkarıp cama yapıştırır. Oyuna etkisi yoktur.
import { drawSoldier, drawBiyik, boyu } from './soldiers.js';
import { TEPKI } from './sakalar.js';
import { calm } from './fx.js';

export const SOZLER = Object.keys(TEPKI).filter(k => k.startsWith('sinir-'));
const YOL = 1.05, DONUS = 0.75, BEK = 0.2, BOY = 66, BEL = 13; // geliş, dönüş, söze başlama (sn); askerin boyu ve ekranın altında kalan kısmı
const kis = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), yum = q => q * q * (3 - 2 * q), sure = k => 1.5 + TEPKI[k][1].length * 0.055;

// kok: #kizgin; soyle(kayıt, ordu); ses(ad, güç)
export function createKizgin(kok, { soyle, ses }) {
  const cv = kok.querySelector('canvas'), balon = kok.querySelector('#kbalon'), c = cv.getContext('2d'); let o = null, biyik = null, T = 0;
  // yer(): askerin geçitteki yeri (ekran pikseli) { x, y, kx, ky }; no: sıradaki söz
  function gel(a, no, { yer, type, look, dir, gur }) { o = { a, no, yer, type, look, dir, gur, t0: T, soz: -1, git: 0, durt: -9, adim: 0 }; kok.hidden = false; balon.hidden = true; kok.style.pointerEvents = 'auto'; }
  function de(no) {
    o.no = no; o.soz = T; const k = SOZLER[no]; balon.textContent = TEPKI[k][1].replace('! ', '!\n'); balon.hidden = false; balon.classList.remove('gel'); void balon.offsetWidth; balon.classList.add('gel'); soyle(`k-${k}`, o.a);
  }
  const don = () => { if (o && !o.git) { o.git = T; balon.hidden = true; kok.style.pointerEvents = 'none'; } };
  function bitir() { const q = o; o = null; balon.hidden = true; kok.style.pointerEvents = 'none'; if (!biyik) kok.hidden = true; return q; }
  const olcu = () => { const w = innerWidth, h = innerHeight, z = Math.min(w * 0.92 / 39, h * 0.71 / ((BOY - BEL) * 1.15)); return { w, h, z, tepe: h - (BOY - BEL) * 1.15 * z }; };
  kok.addEventListener('click', e => { // burnunun dibindekini dürtmek sıradaki sözü söyletir, boşluğa dokunmak onu yollar
    if (!o || o.git || o.soz < 0) return; const { w, z, tepe } = olcu(); if (Math.abs(e.clientX - w / 2) > 20 * 1.15 * z || e.clientY < tepe) { don(); return; }
    o.durt = T; ses('tok', 0.3); if (o.no < SOZLER.length - 1 && T - o.soz > sure(SOZLER[o.no]) * 0.6) de(o.no + 1);
  });

  function ciz(t) {
    const ara = t - T; T = t; if (!o && !biyik) return; if (ara > 1) { if (o) bitir(); biyik = null; kok.hidden = true; return; } // menüden çıkılmış
    const { w, h, z: z1 } = olcu(), D = Math.min(2, devicePixelRatio || 1), en = Math.round(w * D), boy = Math.round(h * D), sakin = calm(); if (cv.width !== en || cv.height !== boy) { cv.width = en; cv.height = boy; }
    c.setTransform(D, 0, 0, D, 0, 0); c.clearRect(0, 0, w, h);
    if (o) asker(t, w, h, z1, sakin);
    if (biyik) camdaki(t, w, h);
  }
  function asker(t, w, h, z1, sakin) {
    const q = t - o.t0, k = o.git ? 1 - kis((t - o.git) / DONUS) : kis(q / YOL); if (o.git && k <= 0) { bitir(); return; }
    const son = o.no === SOZLER.length - 1, y = o.yer(), z = y.ky * (z1 / y.ky) ** yum(k), m = (z - y.ky) / (z1 - y.ky), yuru = k < 1, px = y.x + (w / 2 - 1.7 * z1 - y.x) * m, py = y.y + (h + BEL * 1.15 * z1 - y.y) * m;
    if (!o.git) { const a = Math.floor(k * 4); if (a > o.adim) { o.adim = a; ses('gum', 0.12 + a * 0.06); } if (k >= 1 && o.soz < 0 && q > YOL + BEK) de(o.no); }
    const g = o.soz < 0 ? 9 : t - o.soz, konusur = g < sure(SOZLER[o.no]) - 0.7, d = t - o.durt, sars = sakin ? 0 : Math.max(0, 1 - (q - YOL) / 0.3) * (k >= 1 ? 1 : 0) * 7;
    c.fillStyle = `rgba(4,14,38,${0.42 * yum(k)})`; c.fillRect(0, 0, w, h);
    if (son && !o.cikti && g > 1.15 && g < 9) { o.cikti = true; biyik = { t0: t, a: o.a, look: o.look, z: z1 * 1.15, x: w / 2, y: h - (33 * 1.28 - 8 - BEL) * 1.15 * z1, tx: w * 0.5, ty: h - (50 - BEL) * 1.15 * z1, don: 0.16 }; ses('savur', 0.4); }
    if (o.soz >= 0 && !o.git && g > sure(SOZLER[o.no])) don();
    c.save(); c.translate(px + Math.sin(t * 90) * sars, py + Math.cos(t * 77) * sars - (yuru ? Math.abs(Math.sin(k * 4 * Math.PI)) * 4 * z : 0)); if (yuru && !sakin) c.rotate(Math.sin(k * 4 * Math.PI) * 0.05);
    if (k >= 1) { const v = kis(1 - d / 0.35), e = konusur && !sakin ? Math.sin(t * 15) * 0.006 : 0; c.translate(0, -20 * z); c.rotate(sakin ? 0 : Math.sin(d * 40) * 0.04 * v); c.scale(1 + 0.05 * v + e, 1 - 0.05 * v - e); c.translate(0, 20 * z); }
    const daralt = y.kx / y.ky + (1 - y.kx / y.ky) * m; c.scale(daralt, 1);
    drawSoldier(c, { x: 0, y: 0, z, army: o.a, type: o.type, lvl: 1, id: 0, dir: o.git ? o.dir : 1, back: !!o.git, moving: yuru, cd: 0, t, look: o.look, on: !o.git, ince: 1 - 0.55 * m, kel: o.cikti || o.gur < 5 ? 1 : 0, konus: konusur ? Math.abs(Math.sin(t * 13) * Math.sin(t * 5.3 + 1)) : 0, parmak: konusur && !son ? Math.sin(t * 11) * 0.28 : 0, buhar: k >= 1 && !son });
    c.restore(); if (o && o.soz >= 0 && !o.git) { balon.style.bottom = Math.min(h - 8 - balon.offsetHeight, (boyu(o.a, o.type) - BEL) * 1.15 * z1 + 20) + 'px'; }
  }
  function camdaki(t, w, h) { // cama yapışan bıyık: bir an durur, kaya kaya iner
    const b = biyik, q = t - b.t0, u = yum(kis(q / 0.22)), kay = Math.max(0, q - 1.5), y = b.y + (b.ty - b.y) * u + kay * 18 + kay ** 3 * 55; if (u >= 1 && !b.yapis) { b.yapis = true; ses('tok', 0.5); } if (y > h + 60) { biyik = null; if (!o) kok.hidden = true; return; }
    const s = b.z * (1 + u * 0.35), e = q > 0.22 && q < 0.6 ? Math.sin((q - 0.22) * 34) * 0.12 * (1 - (q - 0.22) / 0.38) : 0; c.save(); c.translate(b.x + (b.tx - b.x) * u + Math.sin(kay * 3) * 5, y); c.rotate(b.don * u + Math.sin(kay * 2.2) * 0.07); c.scale(s * (1 + e), s * (1 - e + Math.min(0.25, kay * 0.1))); drawBiyik(c, b.a, b.look, 2); c.restore();
  }
  return { gel, ciz, don, get kim() { return o; }, get biyik() { return biyik; }, get mesgul() { return !!(o || biyik); } };
}
