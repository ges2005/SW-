// Haritadaki boş şeylere dokununca çıkan şakalar: ağaçtan uyuyan asker düşer ya da kuş çıkar, gölden bıyıklı balık çıkar, koyun laf atar.
// Tamamen görüntüdür: simülasyona dokunmaz, çevrimiçi oyunda yalnızca dokunanın ekranında olur. Seçili asker varken dokunuş emirdir, buraya gelmez.
import { TEPKI } from './sakalar.js';
import { mulberry32 } from './mapgen.js';
import { drawSoldier } from './soldiers.js';
import { drawKoyun, drawKus, drawBalik } from './hayvanlar.js';
import { FONT } from './fx.js';

const INK = '#1c1522', TAU = Math.PI * 2, kis = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), yum = q => q * q * (3 - 2 * q);
const SURE = { asker: 5.4, kaktus: 4.4, kus: 3.9, balik: 3.1, buz: 3.6 }, SOZ = { asker: 1.55, kaktus: 0.75, kus: 0.45, balik: 0.35, buz: 0.45 }; // toplam süre ve sözün başladığı an (sn)
const zar = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const DON = 9; // koyunun bir gez-otla turu (sn)

// Koyunların yeri haritadan çıkar: her oyuncuda aynı. Noktalardan, göllerden ve ağaçlardan uzak, kum dışında
export function koyunYerleri(F, points, land) {
  const R = mulberry32(Math.round(points.reduce((s, p) => s + p.x * 53 + p.y * 97, 11))), out = [], n = F.n > 20 ? 5 : F.n > 15 ? 4 : 3, uzak = (l, i, j, r) => l.every(q => Math.hypot((q.i ?? q.x) - i, (q.j ?? q.y) - j) > r);
  for (let k = 0; k < 500 && out.length < n; k++) {
    const i = 1 + R() * (F.n - 2), j = 1 + R() * (F.n - 2); if (F.depth(i, j) < 1.6 || land.biome[Math.floor(i) * F.n + Math.floor(j)] === 2) continue;
    if (points.some(p => { const f = p.x + p.y - i - j; return f > -1 && f < 7 && Math.abs(i - j - p.x + p.y) < 3.4; })) continue; // yapının arkasında görünmez kalmasın
    if (uzak(points, i, j, 2.6) && uzak(land.ponds, i, j, 1.9) && uzak(land.trees, i, j, 1.3) && uzak(out, i, j, 3)) out.push({ i, j, no: out.length, vur: 0, zip: -9, kac: -1, yon: 1 });
  }
  return out;
}
export function koyunNerede(k, T) { // gezip otlar: konum yalnızca zamana bağlıdır
  if (k.kac >= 0) { const q = T - k.kac; if (q < 40) return { i: k.ki + k.yon * q * 1.7, j: k.kj - k.yon * q * 1.7, yuru: true, ot: 0, yon: k.yon, a: q < 40 ? 1 - kis((q - 1.6) / 0.8) : 1 }; k.kac = -1; k.vur = 0; k.don = T; }
  const t = T + k.no * 3.1, n = Math.floor(t / DON), q = t - n * DON, yer = m => [k.i + (zar(m, k.no + 1) - 0.5) * 1.5, k.j + (zar(m, k.no + 40) - 0.5) * 1.5], [a, b] = yer(n - 1), [c, d] = yer(n), y = kis(q / 2.6), e = yum(y);
  return { i: a + (c - a) * e, j: b + (d - b) * e, yuru: y < 1, ot: q > 3.4 && q < 8.6 ? kis((q - 3.4) * 3) * kis((8.6 - q) * 3) : 0, yon: (c - a) - (d - b) >= 0 ? 1 : -1, a: k.don ? kis((T - k.don) / 1.5) : 1 };
}

// ekran(i, j): ekran konumu; isik(i, j): 0..1 aydınlık; ordu(): { army, look }; soyle(kayıt, ordu); ses(ad, güç); toz(i, j)
export function createSurpriz({ ekran, isik, ordu, soyle, ses, toz }) {
  let land = { trees: [], ponds: [] }, derin = () => 9, koyunlar = [], T = 0, sayac = {}; const olay = []; // olay: süren şakalar { tur, x (ağaç, göl), t0, ad }
  const sirada = (ad, n) => { const k = sayac[ad] = (sayac[ad] ?? -1) + 1; return `${ad}-${k % n}`; };
  const mesgul = x => olay.some(o => o.x === x);
  const basla = (tur, x, ad, yon = 1) => { olay.push({ tur, x, t0: T, ad, yon, dedi: false, ani: 0 }); };
  function dokun(p, cam) {
    const z = cam.zoom, pay = Math.max(1, 0.8 / z); let en = null; // küçük görünen şeylere dokunmak da kolay olsun
    const aday = (d, f) => { if (!en || d > en.d) en = { d, f }; };
    for (const k of koyunlar) { const q = koyunNerede(k, T), s = ekran(q.i, q.j); if (k.kac < 0 && isik(q.i, q.j) > 0.5 && Math.abs(p.x - s.x) < 24 * z * pay && p.y > s.y - 36 * z * pay && p.y < s.y + 9 * z * pay) aday(1e3 + q.i + q.j, () => durt(k, q)); }
    if (!en) for (const g of land.ponds) { const s = ekran(g.i, g.j); if (isik(g.i, g.j) > 0.5 && Math.hypot((p.x - s.x) / (30 * g.s * z * pay), (p.y - s.y) / (17 * g.s * z * pay)) < 1) aday(g.i + g.j, () => { if (mesgul(g)) return; const buz = g.b === 3; basla(buz ? 'buz' : 'balik', g, buz ? sirada('buz', 2) : sirada('balik', 3)); ses(buz ? 'celik' : 'su', buz ? 0.3 : 0.6); }); }
    if (!en) for (const a of land.trees) { const s = ekran(a.i, a.j), k = z * a.s * pay; if (isik(a.i, a.j) > 0.5 && Math.abs(p.x - s.x) < 17 * k && p.y > s.y - 50 * k && p.y < s.y + 6 * k) aday(a.i + a.j, () => agac(a)); }
    if (en) en.f(); return !!en;
  }
  function agac(a) { // her üçüncü ağaçtan asker yerine kuş çıkar
    if (mesgul(a)) return; const dolu = y => land.trees.filter(t => t !== a && Math.hypot(t.i - a.i - y * 0.6, t.j - a.j + y * 0.6) < 1.1).length, puan = y => Math.min(1.5, derin(a.i + y * 1.4, a.j - y * 1.4)) * 2 - dolu(y), yon = puan(1) >= puan(-1) ? 1 : -1; if (a.type === 'kaktus') { basla('kaktus', a, sirada('kaktus', 2), yon); return; }
    ses('hisir', 0.6); const n = sayac.agac = (sayac.agac ?? 0) + 1; if (n % 3 === 0) basla('kus', a, sirada('yuva', 2), yon); else basla('asker', a, sirada('uyku', 4), yon);
  }
  function durt(k, q) {
    if (T - k.zip < 0.5) return; k.zip = T; if (++k.vur >= 5) { k.kac = T; k.ki = q.i; k.kj = q.j; k.yon = derin(q.i + 2.5, q.j - 2.5) >= derin(q.i - 2.5, q.j + 2.5) ? 1 : -1; de(k, 'koyun-son'); return; }
    de(k, sirada('koyun', 4));
  }
  const de = (x, ad) => { for (let n = olay.length; n--;) if (olay[n].tur === 'soz' && olay[n].x === x) olay.splice(n, 1); olay.push({ tur: 'soz', x, t0: T, ad, dedi: true }); soyle(`k-${ad}`, null); };

  // her karede: harita değiştiyse yeniden kur, süresi dolanı sil, sözleri zamanında söylet
  function adim(g, l, t) {
    if (land !== l || t < T - 1) { land = l; derin = g.field.depth; olay.length = 0; sayac = {}; koyunlar = koyunYerleri(g.field, g.points, l); } T = t;
    for (let n = olay.length; n--;) { const o = olay[n], q = T - o.t0; if (q > (o.tur === 'soz' ? 1.3 + TEPKI[o.ad][1].length * 0.045 : SURE[o.tur])) { olay.splice(n, 1); continue; }
      if (!o.dedi && q > SOZ[o.tur]) { o.dedi = true; soyle(`k-${o.ad}`, o.tur === 'asker' || o.tur === 'kaktus' ? ordu().army : null); }
      if (o.tur === 'asker' && !o.ani && q > 0.62) { o.ani = 1; ses('dus', 0.35); for (let k = 0; k < 4; k++) toz(o.x.i + 0.2 + o.yon * 0.25, o.x.j + 0.2 - o.yon * 0.25); }
      if (o.tur === 'balik' && !o.ani && q > SURE.balik - 0.4) { o.ani = 1; ses('su', 0.35); } }
  }
  // sallanan ağacın eğimi
  const salla = a => { const o = olay.find(q => q.x === a); if (!o || o.tur === 'kaktus') return 0; const q = T - o.t0; return q < 0.7 ? Math.sin(q * 34) * 0.16 * (1 - q / 0.7) : 0; };

  // derinliğe göre sıralanacak çizimler: { d, ciz(ctx, z) }
  function seyler() {
    const out = [];
    for (const k of koyunlar) { const q = koyunNerede(k, T), L = isik(q.i, q.j), s = ekran(q.i, q.j), a = kis((L - 0.5) * 3) * q.a * kis(derin(q.i, q.j) * 3); if (a <= 0.02) continue; const h = T - k.zip, zip = h < 0.45 ? Math.sin(h / 0.45 * Math.PI) : 0;
      out.push({ d: q.i + q.j, ciz(c, z) { c.globalAlpha = a; drawKoyun(c, s.x, s.y, z * 0.95, q.yon, T + k.no, { yuru: q.yuru, ot: h < 2 ? 0 : q.ot, zip, saskin: h < 1.6 }); c.globalAlpha = 1; } }); }
    for (const o of olay) { if (o.tur === 'soz') continue; const x = o.x, q = T - o.t0, s = ekran(x.i, x.j), son = SURE[o.tur];
      if (o.tur === 'balik' || o.tur === 'buz') out.push({ d: x.i + x.j, ciz: (c, z) => balik(c, s, z * x.s, q, son, o.tur === 'buz') });
      else if (o.tur === 'kus') out.push({ d: x.i + x.j + 0.4, ciz(c, z) { const p = kusYeri(o, z); if (p) drawKus(c, p.x, p.y, z * 0.95, o.yon, Math.sin(q * 26), p.dur && Math.sin(q * 20) > 0); } });
      else out.push({ d: x.i + x.j + 0.4, ciz: (c, z) => asker(c, o, s, z, q, son) }); }
    return out;
  }
  function balik(c, s, z, q, son, buz) {
    const cik = q < 0.35 ? Math.sin(kis(q / 0.35) * Math.PI / 2) * 1.12 : q < 0.5 ? 1.12 - (q - 0.35) * 0.8 : q > son - 0.4 ? kis((son - q) / 0.4) : 1;
    if (buz) { const r = kis(q * 7) * kis((son - q) * 4); c.beginPath(); for (let k = 0; k < 11; k++) { const a = k / 11 * TAU, m = (k % 2 ? 0.82 : 1.08) * r; c.lineTo(s.x + Math.cos(a) * 21 * z * m, s.y + Math.sin(a) * 9.5 * z * m); } c.closePath(); c.fillStyle = '#1f5f96'; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2.4 * z; c.stroke(); }
    else for (const g of [0, 0.35, son - 0.4]) { const a = (q - g) / 0.9; if (a > 0 && a < 1) { c.strokeStyle = `rgba(255,255,255,${0.85 * (1 - a)})`; c.lineWidth = 2 * z; c.beginPath(); c.ellipse(s.x, s.y, (8 + a * 20) * z, (3.6 + a * 9) * z, 0, 0, TAU); c.stroke(); } }
    drawBalik(c, s.x, s.y, z * 0.92, kis(cik, 0, 1.12), T, buz);
    for (const g of [0, son - 0.4]) for (let k = 0; k < 9; k++) { const a = (q - g) / 0.6; if (a <= 0 || a >= 1) continue; const v = zar(k, g + 2), x = s.x + (k - 4) * 6.5 * z * a * (0.7 + v), y = s.y - (Math.sin(a * Math.PI) * (20 + v * 26) - a * 2) * z; c.fillStyle = buz ? '#fff' : '#9fe0ff'; c.strokeStyle = '#ffffff'; c.lineWidth = z; c.beginPath(); c.arc(x, y, (1.6 + v * 1.8) * z, 0, TAU); c.fill(); c.stroke(); }
  }
  const kusYeri = (o, z) => { const q = T - o.t0, s = ekran(o.x.i, o.x.j), y0 = s.y - 34 * o.x.s * z; if (q < 0.25) return null; const k = yum(kis((q - 0.25) / 0.45)), u = Math.max(0, q - 2.7); return { x: s.x + o.yon * (k * 20 + u * u * 190) * z, y: y0 - (k * 30 + Math.sin(q * 5) * 3 + u * 95) * z, dur: q < 2.7 }; };
  // ağaçtan düşen (tepeden bırakılır, yerde uyur, uyanır, koşup gider) ve kaktüse oturan asker (zıplar, seke seke gider)
  function askerYeri(o, z) {
    const q = T - o.t0, s = ekran(o.x.i, o.x.j), git = Math.max(0, q - (SURE[o.tur] - 1.5)), kos = git * 62 * z, yan = o.yon * 17 * z;
    if (o.tur === 'asker') { const d = kis((q - 0.22) / 0.4); return { x: s.x + yan * yum(d) + o.yon * kos, y: s.y + 7 * z + kos * 0.28 - (1 - d * d) * 44 * o.x.s * z, git, d }; }
    const a = kis(q / 0.7), h = q > 0.7 && !git ? Math.abs(Math.sin((q - 0.7) * 9)) * 5 * kis(2.4 - q) : 0; return { x: s.x + yan * 1.3 * a + o.yon * kos, y: s.y + 7 * z * a + kos * 0.28 - (Math.sin(a * Math.PI) * 38 + (1 - a) * 30 * o.x.s + h) * z, git, d: a };
  }
  function asker(c, o, s, z, q, son) {
    if (o.tur === 'asker' && q < 0.22) return; const p = askerYeri(o, z), { army, look } = ordu(), uyuyor = o.tur === 'asker' && q < 1.5, kalk = o.tur === 'asker' ? kis((q - 1.5) / 0.3) : 1, yer = s.y + 7 * z + (p.git ? p.git * 62 * 0.28 * z : 0);
    c.globalAlpha = kis((son - q) / 0.5); c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(p.x, yer, 13 * z, 5 * z, 0, 0, TAU); c.fill();
    c.save(); c.translate(p.x, p.y); if (uyuyor || kalk < 1) { const r = (p.d < 1 ? 0.5 + p.d * 0.95 : 1.45) * (1 - yum(kalk)); c.translate(0, -5 * z * (1 - kalk)); c.rotate(-o.yon * r); c.translate(0, 20 * z * (1 - kalk) * p.d); }
    drawSoldier(c, { x: 0, y: 0, z, army, type: 'piyon', lvl: 1, id: 0, dir: o.yon, back: false, moving: p.git > 0, cd: 0, t: T, look, hurt: uyuyor || o.tur === 'kaktus' && q < 0.8 ? 0.6 : 0 }); c.restore();
    if (o.tur === 'kaktus' && q < 2.9) { c.strokeStyle = '#2f7a2f'; c.lineWidth = 1.3 * z; for (let k = 0; k < 4; k++) { const y = p.y - (13 + k * 3) * z, x = p.x - o.yon * 8 * z; c.beginPath(); c.moveTo(x, y); c.lineTo(x - o.yon * 7 * z, y - (k - 1.5) * 1.6 * z); c.stroke(); } } // arkasındaki dikenler
    if (uyuyor && p.d === 1) for (let k = 0; k < 3; k++) { const a = (q * 0.9 + k / 3) % 1; c.globalAlpha = Math.sin(a * Math.PI); c.font = `800 ${(9 + a * 9) * z}px ${FONT}`; c.textAlign = 'center'; c.lineWidth = 3 * z; c.strokeStyle = INK; c.lineJoin = 'round'; const x = p.x - o.yon * (18 - a * 12) * z, y = p.y - (14 + a * 30) * z; c.strokeText('Z', x, y); c.fillStyle = '#fff'; c.fillText('Z', x, y); }
    c.globalAlpha = 1;
  }

  // konuşma balonları her şeyin üstünde; ekrandan taşmaz
  function balonlar(c, cam) {
    const z = cam.zoom;
    for (const o of olay) {
      const q = T - o.t0 - (SOZ[o.tur] || 0), soz = TEPKI[o.ad][1], sure = 1.3 + soz.length * 0.045, kal = Math.min(sure, SURE[o.tur] ? SURE[o.tur] - SOZ[o.tur] : 9); if (q < 0 || q > kal) continue; let p;
      if (o.tur === 'soz') { const k = koyunNerede(o.x, T), s = ekran(k.i, k.j); p = { x: s.x, y: s.y - 40 * z }; } else if (o.tur === 'kus') { const k = kusYeri(o, z); p = { x: k.x, y: k.y - 22 * z }; } else if (o.tur === 'balik' || o.tur === 'buz') { const s = ekran(o.x.i, o.x.j); p = { x: s.x, y: s.y - 44 * z * o.x.s }; } else { const k = askerYeri(o, z); p = { x: k.x, y: k.y - 66 * z }; }
      if (p.x < -40 || p.x > cam.w + 40 || p.y < -20 || p.y > cam.h + 60) continue;
      c.font = `700 15px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; const satir = [soz]; if (c.measureText(soz).width > 190) { const k = soz.split(' '); let en = 1e9; for (let n = 1; n < k.length; n++) { const a = k.slice(0, n).join(' '), b = k.slice(n).join(' '), g = Math.max(c.measureText(a).width, c.measureText(b).width) - (/[.!?,]$/.test(a) ? 45 : 0); if (g < en) { en = g; satir.splice(0, 2, a, b); } } }
      const w = Math.max(...satir.map(v => c.measureText(v).width)) + 26, h = satir.length * 18 + 12, x = kis(p.x, w / 2 + 8, cam.w - w / 2 - 8), y = Math.max(p.y - 12, 84 + h), uc = kis(p.x, x - w / 2 + 16, x + w / 2 - 16), m = q < 0.2 ? 0.5 + 0.5 * Math.sin(q / 0.2 * Math.PI / 2) : 1;
      c.save(); c.globalAlpha = kis((kal - q) * 5); c.translate(uc, y + 10); c.scale(m, m); c.translate(-uc, -y - 10); c.lineJoin = 'round';
      const yol = () => { c.beginPath(); c.roundRect(x - w / 2, y - h, w, h, 14); }, kuyruk = () => { c.beginPath(); c.moveTo(uc - 8, y - 1.5); c.lineTo(uc, y + 10); c.lineTo(uc + 8, y - 1.5); };
      c.fillStyle = INK; c.strokeStyle = INK; c.lineWidth = 5; yol(); c.stroke(); kuyruk(); c.stroke(); c.fillStyle = '#fff'; yol(); c.fill(); kuyruk(); c.fill(); c.fillStyle = INK; satir.forEach((v, n) => c.fillText(v, x, y - h + 16 + n * 18)); c.restore(); c.textBaseline = 'alphabetic';
    }
  }
  // önündeki ağaç ve yapı saydamlaşsın diye: süren şakaların yeri
  const yerler = () => olay.map(o => { const k = o.tur === 'soz' ? koyunNerede(o.x, T) : o.x; return { x: k.i, y: k.j, s: ekran(k.i, k.j) }; });
  return { yerler, dokun, adim, seyler, salla, balonlar, olay, get koyunlar() { return koyunlar; }, get zaman() { return T; } };
}
