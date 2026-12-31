// Harita üretimi. Bir oyuncunun payı (sektör) üretilir ve oyuncu sayısı kadar döndürülür: harita herkes için birebir aynıdır.
// seed 0 = klasik (sabit) harita; diğer seed'ler tekrarlanabilir rastgele haritadır. Alanın biçimi oyuncu sayısına bağlıdır (alan.js).
import { fieldOf, ekran } from './alan.js';

export function mulberry32(a) {
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Her sektörde aynı binalar vardır, yalnızca yerleri değişir; ilki iki komşunun arasındaki kışladır, ikincisi kaleye yakın köy.
// Tam ortada her haritada saray durur. Teke tek haritada kişi başına yer daha geniş olduğundan bir köy fazladır.
const kindsOf = k => ['kisla', 'eko', 'eko', 'demirci', 'kule', ...(k === 2 ? ['eko'] : [])];
const CLASSIC = {
  4: { local: [[0, 4.8], [-6, 9], [-9, 6], [-5, 5], [0, 8.6]], kinds: ['kisla', 'eko', 'eko', 'demirci', 'kule'] },
  3: { local: [ekran(-2.5, 4.33), ekran(-10, 3.4), ekran(-10, -3.4), ekran(-6, 3.2), ekran(-6, -3.2)], kinds: ['kisla', 'eko', 'eko', 'demirci', 'kule'] },
  2: { local: [[5.2, 0], [-4.2, 11.5], [4.2, 11.5], [4.4, 7.2], [0, 6.2], [-4.4, 7.2]], kinds: ['kisla', 'eko', 'eko', 'demirci', 'kule', 'eko'] },
};
const GAP = 2.8; // iki bina arasındaki en az uzaklık

function randomSector(rng, F) {
  const k = F.k, kinds = kindsOf(k), L = Math.hypot(...F.kale), axis = F.kale.map(v => v / L), spin = ([x, y], a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
  const lines = [1, -1].map(s => spin(axis, s * Math.PI / k)); // iki komşuyla sınır çizgileri
  for (let attempt = 0; attempt < 500; attempt++) {
    const far = 4.4 + rng() * Math.min(1.4, F.en - 1.5 - 4.4), side = (rng() - 0.5) * 2, b = lines[1], local = [[b[0] * far - b[1] * side, b[1] * far + b[0] * side]];
    const ok = p => {
      if (F.depth(F.c.x + p[0], F.c.y + p[1]) < 1.5 || Math.hypot(...p) < 3.8 || lines.some(q => Math.abs(p[0] * q[1] - p[1] * q[0]) < 1.5) || p[0] * axis[0] + p[1] * axis[1] < Math.hypot(...p) * Math.cos(Math.PI / k)) return false; // kendi payında, kenardan ve saraydan uzak
      const all = [F.kale, ...local, p], copies = []; // bütün dönüşlerdeki binalar birbirinden uzak dursun
      for (let r = 0; r < k; r++) copies.push(...all.map(q => F.turn(q, r)));
      for (let i = 0; i < copies.length; i++) for (let j = i + 1; j < copies.length; j++) if (Math.hypot(copies[i][0] - copies[j][0], copies[i][1] - copies[j][1]) < GAP) return false;
      return true;
    };
    const place = make => { for (let t = 0; t < 160; t++) { const p = make(); if (ok(p)) { local.push(p); return true; } } return false; };
    // ilk köy: kaleye 3-4.5 uzaklıkta
    if (!place(() => { const a = rng() * Math.PI * 2, d = 3 + rng() * 1.5; return [F.kale[0] + Math.cos(a) * d, F.kale[1] + Math.sin(a) * d]; })) continue;
    const R = L + 4; while (local.length < kinds.length && place(() => [(rng() * 2 - 1) * R, (rng() * 2 - 1) * R])); // gerisi serbest
    if (local.length < kinds.length) continue;
    const rest = kinds.slice(2); for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
    return { local: local.map(p => [+p[0].toFixed(2), +p[1].toFixed(2)]), kinds: [...kinds.slice(0, 2), ...rest] };
  }
  return CLASSIC[k]; // üretilemezse klasik haritaya dön
}

// seats: oyunda yer alan takımlar. yer: takımların köşeleri (çevrimiçi oyunda karışık); verilmezse ilk takım soldadır.
export function buildPoints(seed = 0, seats = [0, 1, 2, 3], yer = null) {
  const k = Math.max(2, Math.min(4, seats.length)), F = fieldOf(k), sec = seed === 0 ? CLASSIC[k] : randomSector(mulberry32(seed), F), pts = [], at = ([x, y]) => ({ x: F.c.x + x, y: F.c.y + y });
  const corner = Array.isArray(yer) && yer.length === k && new Set(yer).size === k && yer.every(v => Number.isInteger(v) && v >= 0 && v < k) ? yer : seats.map((_, i) => i);
  for (let r = 0; r < k; r++) {
    const t = seats[corner.indexOf(r)];
    pts.push(t === undefined ? { ...at(F.turn(F.kale, r)), owner: -1, kind: 'eko' } : { ...at(F.turn(F.kale, r)), owner: t, base: true, team: t, kind: 'ana' });
    sec.local.forEach((p, n) => pts.push({ ...at(F.turn(p, r)), owner: -1, kind: sec.kinds[n] }));
  }
  pts.push({ ...at([0, 0]), owner: -1, kind: 'saray' });
  return pts.map((p, i) => ({ id: i, prog: 0, capTeam: -1, cd: 0, ...p }));
}
