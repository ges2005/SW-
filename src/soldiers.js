import { CFG } from './config.js';

// Asker çizimi: 0 Yeniçeri, 1 Haçlı, 2 Sahrani, 3 Viking. Her ordunun üç türü ve devi ayrı kıyafet ve silah taşır.
// Seviye 2 gümüş, seviye 3 ve üstü altın omuzluk ve pelerin takar.
// Hepsi vektör: yerel koordinatta sağa bakan küçük bir iskelet (ayak hizası y=0, yukarısı eksi), sola dönünce aynalanır.
// Yalnızca görüntü; menzil, hasar gibi değerler config.js'te ve bütün ordularda aynıdır.
const SCALE = 1.15, INK = '#1c1522', STEEL = '#cfd8e2', STEEL2 = '#93a0b0', GOLD = '#f0bd4e', WOOD = '#8a5a2b';

const ARMY = [
  { // Yeniçeri: ak börk, kırmızı dolama, mavi şalvar, sarı çizme, burma pala bıyık
    skin: '#dfa77c', coat: '#c8102e', dark: '#8a0b1f', trim: GOLD, pants: '#27458f', boot: '#e8b02e',
    piyon: { head: 'bork', arm: 'kilic' }, okcu: { head: 'kavuk', arm: 'yay' }, zirh: { head: 'cicak', arm: 'topuz', shield: 'hilal', plate: true },
  },
  { // Haçlı: beyaz üstlük, kırmızı haç, zincir zırh
    skin: '#efc6a2', coat: '#f3f1ea', dark: '#8b939c', trim: '#c81e2b', pants: '#6d757e', boot: '#4a4038',
    piyon: { head: 'zincir', arm: 'duz' }, okcu: { head: 'genis', arm: 'arbalet' }, zirh: { head: 'kova', arm: 'duz', shield: 'damla', cape: '#555b61' },
  },
  { // Çöl savaşçısı: sarık, peçe, uçuşan entari
    skin: '#b97a4b', coat: '#e2b13a', dark: '#a87400', trim: '#fff3d6', pants: '#f0e2c4', boot: '#7a4a22', robe: true,
    piyon: { head: 'sarik', arm: 'pala' }, okcu: { head: 'kefiye', arm: 'yay' }, zirh: { head: 'sivri', arm: 'mizrak', shield: 'yuvarlak', plate: true },
  },
  { // Viking: sakal, kürk, balta
    skin: '#f3cdaa', coat: '#2a9d3a', dark: '#1a6a28', trim: '#c9a877', pants: '#6a5138', boot: '#4b3524', fur: '#8b6b4a',
    piyon: { head: 'gozluklu', arm: 'balta' }, okcu: { head: 'orgu', arm: 'firlatma' }, zirh: { head: 'boynuz', arm: 'balta', shield: 'tahta', cape: '#6b4c30' },
  },
];

// Seçilebilir bıyıklar: burun dibine göre (0,0) çizilir, bütün ordularda takılabilir. 0 = ordunun kendi hâli
export const BIYIK = [
  { ad: 'Orduya özgü' },
  { ad: 'Burma', d: 'M0 -1 Q-4 -2.4 -7.4 1 Q-10.4 2 -10.4 -3.6 Q-14 3 -8 4.8 Q-2.4 5.4 0 2 Q3 5.2 7.6 4.4 Q12.6 2.6 10 -4 Q9.6 1 6 .8 Q3.6 -2.2 0 -1 Z' },
  { ad: 'Pala', d: 'M0 -1.6 Q-4 -4 -9 0 Q-13 3 -12.4 6 Q-6 6.4 0 2.6 Q6 6.4 12.4 6 Q13 3 9 0 Q4 -4 0 -1.6 Z' },
  { ad: 'Posbıyık', d: 'M0 -2 Q-5 -3.6 -8 1 Q-9 7.4 -3.4 7 Q-1 6.6 0 4.6 Q1 6.6 3.4 7 Q9 7.4 8 1 Q5 -3.6 0 -2 Z' },
  { ad: 'Kaytan', d: 'M0 -.4 Q-5 -.8 -10 -2.6 Q-6 2.2 0 1.4 Q6 2.2 10 -2.6 Q5 -.8 0 -.4 Z' },
  { ad: 'Sarkık', d: 'M0 -1.4 Q-6 -2.6 -7 3 L-8.4 12 L-5.6 12.4 L-4.4 4.6 Q-2 1.6 0 1.6 Q2 1.6 4.4 4.6 L5.6 12.4 L8.4 12 L7 3 Q6 -2.6 0 -1.4 Z' },
  { ad: 'Koçboynuzu', d: 'M0 -1.4 Q-5 -3 -9 .4 Q-14 4 -14.4 -1.4 Q-14 -5.6 -10.6 -4.6 Q-8.6 -3.4 -10 -1.8 Q-11.8 -2.4 -11.6 -.6 Q-10.4 1 -8 -1 Q-12 6.6 -5 5.4 Q-1.6 4.6 0 2 Q1.6 4.6 5 5.4 Q12 6.6 8 -1 Q10.4 1 11.6 -.6 Q11.8 -2.4 10 -1.8 Q8.6 -3.4 10.6 -4.6 Q14 -5.6 14.4 -1.4 Q14 4 9 .4 Q5 -3 0 -1.4 Z' },
];
export const KIL = [{ ad: 'Siyah', c: '#0d0b10' }, { ad: 'Kestane', c: '#5a3216' }, { ad: 'Kızıl', c: '#c65a1e' }, { ad: 'Sarı', c: '#e6b23c' }, { ad: 'Ak', c: '#eef1f4' }];

// Askerin yüzünden ayrı çizilen bıyık (burun dibi 0,0): seçilen bıyık ya da ordunun kendininki. kat: ne kadar büyütüldüğü (çizgi kalınlaşmasın)
const PALA = 'M3.4 -35 Q-.6 -36.4 -4 -33 Q-7 -32 -7 -37.6 Q-10.6 -31 -4.6 -29.2 Q1 -28.6 3.4 -32 Q6.4 -28.8 11 -29.6 Q16 -31.4 13.4 -38 Q13 -33 9.4 -33.2 Q7 -36.2 3.4 -35 Z';
export function drawBiyik(ctx, army, look, kat = 1) {
  const L = look && BIYIK[look.biyik] && look.biyik ? look : null, c = L ? (KIL[L.kil] || KIL[0]).c : ['#0d0b10', '#5a3216', '#20160f', '#d9822b'][army];
  ctx.save(); if (!L && army === 0) ctx.translate(-3.4, 34); const d = path(L ? BIYIK[L.biyik].d : army === 0 ? PALA : BIYIK[[0, 3, 1, 2][army]].d);
  ctx.lineJoin = 'round'; if (kat > 1.2) { ctx.strokeStyle = '#ffffffd0'; ctx.lineWidth = 2.4 / kat ** 0.6; ctx.stroke(d); } ctx.fillStyle = c; ctx.fill(d); ctx.strokeStyle = c === '#0d0b10' || c === '#20160f' ? '#ffffff55' : INK; ctx.lineWidth = 0.6 / kat ** 0.5; ctx.stroke(d); ctx.restore();
}

const D = Math.PI / 180, clamp = v => Math.max(0, Math.min(1, v)), ease = v => v * v * (3 - 2 * v);
const q = (v, s) => Math.round(v / s) * s; // hareketi küçük adımlara yuvarlar: aynı yollar bellekten tekrar kullanılır
const mix = (a, b, f) => a.map((v, i) => v + (b[i] - v) * f);
// Silah eli duruşları: [x, y, açı]. dinlenme / geriye alma / vuruş
const POSE = { savur: [[8, -20, -62], [-1, -34, -128], [14, -20, 28]], durt: [[7, -21, -78], [-2, -22, -8], [13, -23, -3]] };

// Karşıdan çizilen askerin ayaktan tepeye boyu (konuşma balonu başının hemen üstünde dursun)
export const boyu = (army, type) => ({ bork: 66, kavuk: 61, cicak: 68, zincir: 52, genis: 55, kova: 56, sarik: 57, kefiye: 53, sivri: 69, gozluklu: 54, orgu: 50, boynuz: 61 }[ARMY[army][type].head]);

export function drawSoldier(ctx, o) {
  const A = ARMY[o.army], K = A[o.type], cool = CFG.types[o.type].cooldown, ince = o.ince || 1; // ince: dev gibi büyütülünce dış çizgiler kalınlaşmasın
  const F = o.flash ? () => '#fff' : c => c; // vurulunca kısa beyaz parlama
  const shape = (d, fill, w = 1.1) => { const p = typeof d === 'string' ? path(d) : d; ctx.fillStyle = F(fill); ctx.fill(p); if (w) { ctx.strokeStyle = INK; ctx.lineWidth = w * ince; ctx.stroke(p); } };
  const limb = (x0, y0, x1, y1, w, c) => { for (const [lw, s] of [[w + 1.9 * ince, INK], [w, F(c)]]) { ctx.strokeStyle = s; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); } };
  const line = (d, c, w) => { ctx.strokeStyle = c === INK ? c : F(c); ctx.lineWidth = w; ctx.stroke(path(d)); };
  const disc = (x, y, r, c, w = 1.1) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = F(c); ctx.fill(); if (w) { ctx.strokeStyle = INK; ctx.lineWidth = w * ince; ctx.stroke(); } };

  const el = o.cd > 0 ? Math.max(0, cool - o.cd) : 9;    // son vuruştan beri geçen süre
  // boştayken arada bir: bıyık burma, silah çevirme, gerinme (her askerin sırası farklı)
  const beat = (o.t + o.id * 3.7) / 6.5, spare = !o.moving && o.cd <= 0 && !o.cheer && !o.fall && o.id > 0, gk = Math.floor(beat), gt = spare ? (beat - gk) * 6.5 : 9;
  const act = o.cheer === 4 ? 'bur' : gt < 1.6 ? ['bur', 'cevir', 'gerin', 'bur'][(gk * 7 + o.id) % 4] : null, au = o.cheer === 4 ? 1 : act ? Math.sin(clamp(gt / 1.6) * Math.PI) : 0;
  const hop = o.cheer ? Math.abs(Math.sin(o.t * 5.2 + o.id * 0.9)) : 0; // zafer sevinci
  const ph = o.t * 11 + o.id, sw = o.moving ? q(Math.sin(ph), 0.25) : 0;
  const bob = o.moving ? Math.abs(Math.cos(ph)) * 2.3 : Math.sin(o.t * 2.4 + o.id) * 0.45;
  const strike = o.cd > 0 && (o.type !== 'okcu'), lean = strike ? (el < 0.13 ? ease(el / 0.13) * 13 : el < 0.42 ? 13 * (1 - ease((el - 0.13) / 0.29)) : o.cd < 0.22 ? -9 * ease(1 - o.cd / 0.22) : 0) : 0; // vuruşa gövdeyle yüklenir
  const wave = q(Math.sin(o.t * (o.moving ? 9 : 2.6) + o.id) * (o.moving ? 2.4 : 0.9), 0.3);  // kumaş dalgası

  ctx.save();
  ctx.translate(o.x, o.y); ctx.scale(o.z * SCALE * o.dir, o.z * SCALE); ctx.lineCap = ctx.lineJoin = 'round';
  if (o.fall) { // geriye devrilir, yere çarpınca bir kez seker
    const f = o.fall, k = f < 0.3 ? (f / 0.3) ** 2 : f < 0.45 ? 1 - Math.sin((f - 0.3) / 0.15 * Math.PI) * 0.1 : 1;
    ctx.translate(-6 * clamp(f * 3), -Math.sin(clamp(f / 0.3) * Math.PI) * 7); ctx.rotate(-k * 90 * D);
  } else {
    if (hop) { // zafer sevinci: 1 zıplama, 2 fırıldak, 3 halay, 4 bıyık burma
      const big = o.type === 'dev' ? 0.6 : 1, q = o.cheer; if (q === 2) { ctx.translate(0, -hop * 6 * big); ctx.scale(Math.cos(o.t * 7 + o.id * 0.4) || 0.01, 1); }
      else if (q === 3) { const s = Math.sin(o.t * 5.2); ctx.translate(s * 9 * big, -Math.abs(Math.cos(o.t * 5.2)) * 4); ctx.rotate(s * 9 * D); }
      else { ctx.translate(0, -hop * (q === 4 ? 3 : 11) * big); ctx.scale(1 - hop * 0.03, 1 + hop * 0.05); }
    }
    if (o.hurt) ctx.rotate(-o.hurt * (o.type === 'dev' ? 4 : 13) * D); // darbeyle geri yaylanır
    if (strike && el < 0.2) { const k = Math.sin(el / 0.2 * Math.PI) * 0.05; ctx.scale(1 + k, 1 - k); }
  }

  if (o.type === 'dev') { giant(); ctx.restore(); return; }

  // bacaklar
  if (o.moving || !A.robe) for (const k of [-1, 1]) {
    const x = k * (3 + Math.max(0, lean) * 0.22) + sw * k * 5.6, lift = o.moving ? q(Math.max(0, Math.cos(ph) * k) * 3.4, 0.4) : 0;
    limb(k * 2.4, -13, x, -3 - lift, 4.4, A.pants); shape(`M${x - 2.8} ${-lift} v-3.6 h3.6 q3.4 .6 3.4 3.6 z`, A.boot);
  } else for (const k of [-3, 3]) shape(`M${k - 2.6} 0 v-3 h3.4 q3 .6 3 3 z`, A.boot);

  ctx.translate(0, -bob); ctx.rotate(((o.moving ? 6 + Math.sin(ph) * 2.2 : 0) + lean + (act === 'gerin' ? -7 * au : 0)) * D); if (!o.moving) ctx.scale(1, 1 + Math.sin(o.t * 2.4 + o.id) * 0.012);

  const cape = K.cape || (o.lvl >= 3 ? A.dark : null);
  if (cape) shape(`M-4 -29 Q-11 -20 ${-11 - wave * 1.5} ${-5 + wave * 0.4} L-2 -6 L3 -28 Z`, cape);
  if (o.type === 'okcu' && K.arm !== 'firlatma') { shape('M-9 -30 l4 -2 l4 13 l-4 1.5 z', WOOD); line('M-8 -31 l-1.5 -4 M-6 -32 l-.8 -4', '#fff', 1.3); }

  // gövde ve etek
  const hem = A.robe ? -4 : -9;
  shape(`M-6 -28 Q0 -31 6 -28 L6.6 -17 L${8.5 + sw * 1.4} ${hem} Q${wave * 0.6} ${hem + 2.6} ${-8.5 - wave * 0.7 + sw} ${hem} L-6.6 -17 Z`, A.coat);
  if (K.plate) { shape('M-6 -28 Q0 -31 6 -28 L6.4 -18 Q0 -15 -6.4 -18 Z', STEEL); line('M-5.8 -25 H5.8 M-6 -21.5 H6', STEEL2, 1); }
  if (o.army === 0) { line(`M0 ${K.plate ? -16 : -28} V${hem + 1}`, A.trim, 1.5); line('M-6.3 -17 H6.3', A.trim, 3.4); line(`M-4.6 -16 L-5.6 ${hem + 1 + wave * 0.4}`, '#fff3d6', 1.8); if (!K.plate) line('M-3 -25 H3 M-3 -22 H3', A.trim, 1); }
  if (o.army === 1) { line('M0 -27 V-11 M-4.2 -21.5 H4.2', A.trim, 2.8); line('M-6.3 -16.2 H-3 M3 -16.2 H6.3', '#5b4632', 1.8); }
  if (o.army === 2) { line(`M-5 -28 L4 -17 L5 ${hem + 1}`, A.trim, 1.4); line('M-6.3 -17 H6.3', '#b3372b', 3); if (o.type !== 'zirh') line(`M-5 -16 L${-8 - wave} -8`, '#b3372b', 2); }
  if (o.army === 3) { line('M-6.3 -16.5 H6.3', '#4b3524', 2.6); disc(0, -16.5, 1.7, GOLD, 0.8); shape('M-7.5 -27 Q-6 -32 0 -31 Q6 -32 7.5 -27 Q5 -24.5 3 -26 Q0 -23.5 -3 -26 Q-5 -24.5 -7.5 -27 Z', A.fur); }

  if (o.on) { onden(); ctx.restore(); return; }
  // baş
  if (K.head === 'kefiye') shape(`M-6 -40 Q-9 -32 ${-10 - wave} -23 L-1 -26 L2 -33 Z`, A.trim);
  if (K.head === 'orgu') limb(-5, -36, -9 - wave * 0.6, -25, 2.8, '#d9822b');
  if (K.head === 'zincir') shape('M-7.4 -29 Q-8 -45 0 -45 Q8 -45 7.4 -29 Q0 -26 -7.4 -29 Z', STEEL2);
  disc(0.6, -36, K.head === 'zincir' ? 4.9 : 6.4, o.back ? (o.army === 1 ? STEEL2 : '#2a1c16') : A.skin); // arkadan: saç / zincir başlık
  if (!o.back) { eyes2(); face(); }
  else if (o.army === 3) shape('M-5.6 -38 Q-7 -29 0 -28 Q7 -29 6.6 -38 Z', '#d9822b');
  headgear(); if (!o.back) whisker(3.4, -34, 1);
  if (o.lvl > 1) for (const x of [-6, 5.6]) { shape(`M${x - 3.4} -25.5 Q${x} -31.5 ${x + 3.4} -25.5 Z`, o.lvl >= 3 ? GOLD : '#e8eef5'); }

  if (o.prop === 'davul') { drum(); ctx.restore(); return; }
  weapon();
  if (K.shield) shield(); // kalkan silahın ve kolun önünde
  if (act === 'bur' && !K.shield && !o.back && K.arm !== 'yay') { const k = Math.sin(o.t * 13) * 1.2 * au; limb(3, -25, 3 + 7 * au, -25 - 7 * au, 3, K.plate || o.army === 1 ? STEEL2 : A.coat); disc(3 + 8 * au + k, -25 - 8 * au, 1.9, A.skin, 0.9); } // bıyık burar
  ctx.restore();

  function eyes2() { // göz kırpma; darbe alınca gözler kısılır; gülerken ^ ^
    ctx.fillStyle = INK; if (o.gul) { line('M.6 -35.6 L2.4 -37.8 L4 -35.6 M4.6 -35.6 L6 -37.6 L7 -35.8', INK, 1.1); return; } const shut = o.hurt > 0.3 || o.fall || (o.t * 0.9 + o.id * 1.3) % 3.4 < 0.12;
    if (shut) { ctx.fillRect(1.2, -36.8, 2.2, 0.9); ctx.fillRect(4.3, -36.8, 2.1, 0.9); } else { ctx.fillRect(1.6, -37.6, 1.5, 2.1); ctx.fillRect(4.6, -37.6, 1.4, 2.1); }
  }
  // Karşıdan, kızgın (kizgin.js): bir eli belinde, öteki parmağını sallar. konus: ağız 0..1, parmak: açı, buhar: kulaklarından tüter
  function onden() {
    const kol = K.plate || o.army === 1 ? STEEL2 : A.coat, M = 0.6, kil = [INK, '#5a3216', '#20160f', '#b5651d'][o.army], kova = K.head === 'kova', ag = o.konus || 0;
    limb(-6, -26, -13, -20.5, 3.8, kol); limb(-13, -20.5, -7.4, -15.6, 3.6, kol); disc(-7, -15.4, 2.3, A.skin, 0.9);
    ctx.save(); ctx.translate(0, -28); ctx.scale(1.28, 1.28); ctx.translate(0, 28);
    if (o.buhar) for (const s of [-1, 1]) for (let n = 0; n < 3; n++) { const a = (o.t * 1.1 + n / 3) % 1; ctx.globalAlpha = (1 - a) * 0.85; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(M + s * (7.5 + a * 9), -36.5 - a * 5, 0.9 + a * 2.5, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
    if (K.head === 'kefiye') shape(`M-6 -40 Q-10 -32 ${-9 - wave} -24 L${10 + wave} -24 Q11 -32 7.2 -40 Z`, A.trim); if (K.head === 'orgu') for (const s of [-1, 1]) limb(M + s * 5.8, -35, M + s * (7.4 + wave * 0.4), -25, 2.6, '#d9822b');
    if (K.head === 'zincir') shape('M-7.4 -29 Q-8 -45 .6 -45 Q9.2 -45 8.6 -29 Q.6 -25.6 -7.4 -29 Z', STEEL2); else if (!kova) for (const s of [-1, 1]) disc(M + s * 6.3, -35.4, 1.5, A.skin, 0.9);
    disc(M, -36, K.head === 'zincir' ? 5.6 : 6.4, A.skin); if (kova) headgear();
    if (!kova) { ctx.fillStyle = 'rgba(224,52,36,.34)'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(M + s * 3.9, -33.9, 1.7, 1.2, 0, 0, 7); ctx.fill(); } }
    if (o.army === 3) shape('M-5.9 -35.4 Q-5.4 -24.6 .6 -22.6 Q6.6 -24.6 7.1 -35.4 Q4.4 -32.2 .6 -32.8 Q-3.2 -32.2 -5.9 -35.4 Z', '#d9822b'); else if (o.army === 2 && o.type !== 'piyon') shape('M-5.4 -34.6 Q-4.4 -28.4 .6 -27.6 Q5.6 -28.4 6.6 -34.6 Q.6 -31.6 -5.4 -34.6 Z', '#20160f', 0.7);
    const pece = o.army === 2 && o.type === 'piyon'; if (!kova && !pece) { ctx.fillStyle = '#5a1420'; ctx.strokeStyle = INK; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.ellipse(M, -30.7 + ag * 0.5, 2.3, 0.45 + ag * 1.35, 0, 0, 7); ctx.fill(); ctx.stroke(); if (ag > 0.3) { ctx.fillStyle = '#fff'; ctx.fillRect(M - 1.5, -31.5, 3, 0.7); } }
    for (const s of [-1, 1]) { // kaşın altından dik dik bakar
      const x = M + s * 2.6, y = kova ? -38.9 : -36.5, r = kova ? 1.05 : 1.95, i = y - r * 0.28, d = y - r * 1.15; ctx.save(); ctx.beginPath(); ctx.moveTo(M, i); ctx.lineTo(M + s * 6, d); ctx.lineTo(M + s * 6, y + 3); ctx.lineTo(M, y + 3); ctx.closePath(); ctx.clip();
      ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.95, 0, 0, 7); ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 0.5; ctx.stroke(); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x - s * 0.35, y + r * 0.14, r * 0.46, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x - s * 0.35 + 0.3, y - r * 0.05, r * 0.14, 0, 7); ctx.fill(); ctx.restore();
      if (!kova) line(`M${M + s * 0.5} ${i - 0.1} L${M + s * 5} ${d - 0.3}`, kil, 1.35);
    }
    if (!kova) { shape('M-.5 -35.4 Q-1.5 -32.9 .6 -32.8 Q2.7 -32.9 1.7 -35.4', A.skin, 0); line('M-.9 -34.2 Q-1 -32.9 .6 -32.8 Q2.2 -32.9 2.1 -34.2', '#8a4f33', 0.55); }
    if (pece) shape(`M-6 -34.2 Q.6 -35.6 7.2 -34.2 Q7.2 -28 ${M} ${-26.2 + ag} Q-6 -28 -6 -34.2 Z`, A.trim);
    if (!kova) headgear(); if (!o.kel) { ctx.save(); ctx.translate(M, -32.6 - ag * 0.5); ctx.scale(0.86, 0.86); drawBiyik(ctx, o.army, o.look); ctx.restore(); }
    ctx.restore(); // sallanan parmak en önde
    limb(6, -26, 13.6, -20.5, 3.8, kol); ctx.save(); ctx.translate(13.6, -20.5); ctx.rotate((o.parmak || 0) * 0.6); limb(0, 0, 1, -9, 3.6, kol); ctx.translate(1.2, -10.6); ctx.rotate(o.parmak || 0); limb(0.2, -1, 0.2, -6.6, 1.7, A.skin); disc(0, 0, 2.6, A.skin, 0.9); line('M-1.9 -.5 H1.3 M-1.8 .9 H1.2', '#8a4f33', 0.5); limb(-1.8, 0.6, 0.9, 1.4, 1.1, A.skin); ctx.restore();
  }
  function whisker(x, y, k) { // oyuncunun seçtiği bıyık
    const L = o.look; if (o.kel || !L || !L.biyik || !BIYIK[L.biyik]) return;
    const c = KIL[L.kil] ? KIL[L.kil].c : KIL[0].c, u = act === 'bur' ? 1 + 0.05 * Math.sin(o.t * 13) : 1;
    ctx.save(); ctx.translate(x, y); ctx.scale(k * u, k); ctx.fillStyle = F(c); const d = path(BIYIK[L.biyik].d); ctx.fill(d); ctx.strokeStyle = L.kil === 4 || L.kil === 3 ? INK : '#ffffff55'; ctx.lineWidth = 0.55; ctx.stroke(d); ctx.restore();
  }
  function drum() { // mehter davulcusu: tokmak ritimle iner
    const k = Math.abs(Math.sin(o.t * 5.7)), dn = k < 0.35 ? 1 - k / 0.35 : 0;
    line('M-6 -28 L10 -14', '#5b3a1c', 1.6); ctx.save(); ctx.translate(8, -15); ctx.scale(1 + dn * 0.05, 1 - dn * 0.03);
    shape('M-9 -8 Q0 -12 9 -8 L9 8 Q0 12 -9 8 Z', A.coat); line('M-9 -6 L-3 8 L3 -8 L9 6', GOLD, 1.3); ctx.beginPath(); ctx.ellipse(9, 0, 4, 9.4, 0, 0, 7); ctx.fillStyle = '#fbf0d6'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.1; ctx.stroke(); ctx.restore();
    const hx = 21 - dn * 4, hy = -30 + dn * 12; limb(3, -25, 14, -26 + dn * 6, 3.2, A.coat); limb(14, -26 + dn * 6, hx, hy, 1.8, WOOD); disc(hx, hy, 3, '#fbf0d6'); disc(13.4, -26 + dn * 6, 2, A.skin, 0.9);
  }

  // Dev: iri gövde, ağır adım, yukarıdan aşağı ezici vuruş
  function giant() {
    ctx.scale(1.6, 1.6);
    const skin = ['#dba077', STEEL, '#a9683c', '#a9cfdf'][o.army], slow = o.t * 6 + o.id, st = o.moving ? q(Math.sin(slow), 0.25) : 0, fl = q(Math.sin(o.t * 8 + o.id) * 1.5, 0.3);
    for (const k of [-1, 1]) {
      const x = k * 4.4 + st * k * 4, lift = o.moving ? q(Math.max(0, Math.cos(slow) * k) * 2.6, 0.4) : 0;
      limb(k * 4, -13, x, -4 - lift, 6.4, o.army === 0 ? '#231a18' : o.army === 1 ? STEEL2 : o.army === 2 ? A.pants : '#6a5138'); shape(`M${x - 4.2} ${-lift} v-4.4 h5.4 q4.6 .8 4.6 4.4 z`, o.army === 1 ? '#6d7886' : A.boot);
    }
    ctx.translate(0, -(o.moving ? Math.abs(Math.cos(slow)) * 1.8 : Math.sin(o.t * 1.8 + o.id) * 0.4)); ctx.rotate(((o.moving ? Math.sin(slow) * 2.4 : 0) + (o.cd > 0 ? (el < 0.16 ? ease(el / 0.16) * 12 : el < 0.6 ? 12 * (1 - ease((el - 0.16) / 0.44)) : o.cd < 0.4 ? -10 * ease(1 - o.cd / 0.4) : 0) : 0)) * D);
    if (o.army === 1) shape(`M-8 -31 Q-15 -20 ${-14 - fl} -4 L-2 -6 L4 -30 Z`, A.trim);
    if (o.army === 3) shape(`M-9 -31 Q-15 -22 ${-13 - fl * 0.5} -10 L-4 -10 L2 -30 Z`, '#5c4a38');
    limb(8, -27, 14, -15 + st, 5.6, skin); disc(14, -15 + st, 3.4, skin);
    shape('M-10.5 -29 Q0 -36 10.5 -29 L10.4 -17 L8.6 -9 H-8.6 L-10.4 -17 Z', skin, 1.3);
    const smash = [[12, -18, -66], [-4, -41, -128], [17, -13, 42]], w = o.cd <= 0 ? [12, -18 + st, -66 + st * 6]
      : el < 0.16 ? mix(smash[1], smash[2], ease(el / 0.16)) : el < 0.6 ? mix(smash[2], smash[0], ease((el - 0.16) / 0.44)) : o.cd < 0.4 ? mix(smash[1], smash[0], ease(o.cd / 0.4)) : smash[0];
    if (o.army === 0) { // pehlivan: çıplak göğüs, kispet, altın kuşak
      line('M-6 -24 Q-3 -21 0 -24 Q3 -21 6 -24 M0 -23 V-18', '#a86f4a', 1.3); shape('M-10 -16.5 L-8.8 -8 Q0 -5 8.8 -8 L10 -16.5 Z', '#231a18'); line('M-9.8 -16.5 H9.8', GOLD, 3); shape('M-10 -29 L5 -17 L8.4 -17 L-6 -31 Z', A.coat);
    } else if (o.army === 1) { line('M0 -31 V-11 M-7 -23 H7', A.trim, 3.4); line('M-10 -16 H10', GOLD, 2.4); for (const x of [-10, 10]) shape(`M${x - 5} -25 Q${x} -35 ${x + 5} -25 Z`, STEEL2); }
    else if (o.army === 2) { // kum devi: açık yelek, kırmızı kuşak, şalvar
      line('M-4 -23 Q0 -20.5 4 -23 M0 -22 V-17', '#7d4926', 1.3); shape('M-10.4 -29.4 L-3.6 -31.4 L-4.6 -14 L-10 -14 Z', A.coat); shape('M10.4 -29.4 L3.6 -31.4 L4.8 -14 L10 -14 Z', A.coat);
      shape('M-9.6 -14 L-10 -5 Q0 -1.4 10 -5 L9.6 -14 Z', A.pants); line('M-9.8 -14.4 H9.8', '#b3372b', 3.4); line(`M-6 -13 L${-8 - fl} -4`, '#b3372b', 2.4); }
    else { shape('M-11 -28 Q-6 -34 0 -32 Q6 -34 11 -28 L7 -24 L4 -27 L0 -23 L-4 -27 L-7 -24 Z', '#7a644c'); shape('M-9.6 -15 L-9 -7 L-4 -9 L0 -6 L4 -9 L9 -7 L9.6 -15 Z', '#7a644c'); }
    // baş
    const eyes = (c, s) => { if (!o.back) { ctx.fillStyle = c; ctx.fillRect(1.4, -41, s, s); ctx.fillRect(5.2, -41, s, s); } };
    if (o.army === 0) {
      disc(1, -39, 7, o.back ? '#2a1c16' : skin); eyes(INK, 1.8);
      if (!o.back) { line('M.2 -43 L3 -41.8 M5 -41.8 L7.6 -43', INK, 1.7); if (!o.look || !o.look.biyik) shape('M4 -38 Q-1 -40 -5 -35.6 Q-9 -34.6 -9.4 -42 Q-14 -33 -6 -30.6 Q1 -29.8 4 -34 Q7.4 -30 13 -31 Q19.6 -33 16.4 -42 Q16 -35.4 11 -35.8 Q8 -39.4 4 -38 Z', '#0d0b10', 0.6); }
      shape('M-3 -61 Q-15 -62 -13.4 -36 L-7 -37 Q-7.4 -49 -1 -54 Z', '#e6e0d0'); shape('M-6.4 -43 L-5.4 -56 Q-3 -62.5 3.4 -60.5 Q7.2 -54 8.2 -43 Z', '#fbf7ec'); line('M-6.2 -44 H8', A.coat, 3); line('M4.6 -46 L3.6 -55', GOLD, 2.4);
    } else if (o.army === 1) {
      shape('M-6.4 -48 Q1 -51 8.6 -48 L9 -33 Q3 -29 -5.6 -32 Z', STEEL, 1.3); if (!o.back) { line('M-3 -41 H9', INK, 2.6); line('M4.6 -48 V-31', GOLD, 1.8); }
      shape('M-6.6 -47.4 L-8 -55 L-3 -51 L1 -57 L5 -51 L10 -55 L8.6 -47.4 Z', GOLD);
    } else if (o.army === 2) {
      shape(`M-6 -46 Q-13 -42 ${-13 - fl} -30 L${-8 - fl} -30 Q-7 -39 -3 -42 Z`, A.coat);
      disc(1, -39, 7, o.back ? '#2a1c16' : skin); eyes(INK, 1.8);
      if (!o.back) { line('M.2 -42.6 L3 -41.8 M5 -41.8 L7.6 -42.6', INK, 1.5); shape('M-5.6 -38 Q-6 -27 2.6 -25 Q9.6 -28 8 -38 Q5.4 -35 3.4 -35.6 Q-1 -36.6 -5.6 -38 Z', '#20160f', 0.8); line('M1.6 -32.6 Q3.8 -31.4 6 -32.6', '#d98a72', 1.4); }
      shape('M-7.8 -43 Q-11.4 -53 1 -55 Q12.6 -53 9.6 -43 Q1 -46 -7.8 -43 Z', '#fff3d6'); line('M-7.4 -46 Q1 -54 9.4 -49.6 M-3 -44.6 Q5 -48.6 10 -46', A.dark, 1.3); disc(5, -49.6, 2, '#2aa7c9', 0.8);
    } else {
      shape(`M-7 -38 Q-10 -50 1 -50 Q10 -50 9 -38 Z`, '#dff3fb'); disc(1.4, -38.4, 6.8, o.back ? '#dff3fb' : skin); eyes(INK, 1.8);
      if (!o.back) { line('M.4 -42.8 L3.2 -42 M5.4 -42 L8 -42.8', '#dff3fb', 1.8); shape('M-5.4 -37.6 Q-6 -24 3 -21 Q10.6 -25 8.6 -37.6 Q6 -34.6 4 -35.4 Q-1 -36 -5.4 -37.6 Z', '#dff3fb', 0.9); line('M2 -32.2 Q4 -31 6 -32.2 M0 -28 L1 -24.6 M5 -28 L4.4 -25', '#7fb0c4', 1.2); } // buz devi: ak sakal
    }
    if (!o.back) whisker(4, -36.6, 1.15);
    if (o.lvl > 1) line('M-10.6 -28 Q-8 -32 -4 -32.6 M10.6 -28 Q8 -32 4 -32.6', o.lvl >= 3 ? GOLD : '#fff', 2.4);
    if (el < 0.2) { ctx.strokeStyle = `rgba(255,255,255,${0.8 * (1 - el / 0.2)})`; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(3, -26, 30, -115 * D, w[2] * D); ctx.stroke(); }
    ctx.save(); ctx.translate(w[0], w[1]); ctx.rotate(w[2] * D);
    if (o.army === 0) { limb(-6, 0, 17, 0, 2.4, WOOD); shape('M16 -3 L18 -8 L20.6 -5.6 L25 -8 L25 -3 L30 0 L25 3 L25 8 L20.6 5.6 L18 8 L16 3 Z', STEEL2); disc(21.5, 0, 5, STEEL); }
    else if (o.army === 1) { limb(-7, 0, 20, 0, 2.4, WOOD); shape('M15 -9 H25 L27 -5 V5 L25 9 H15 Z', STEEL); line('M20 -8 V8', GOLD, 2.2); }
    else if (o.army === 2) { limb(-6, 0, 1, 0, 2.2, WOOD); shape('M1 -2.6 Q13 -1 22 -7 L29 -13 Q30 6 14 8 Q6 7 1 2.8 Z', STEEL); line('M5 4.4 Q18 6 26 -5', '#fff', 1.2); line('M1 -5 V5', GOLD, 2.8); }
    else { shape('M-6 -1.6 L14 -4.6 Q24 -7 25 0 Q24 7 14 4.6 L-6 1.6 Z', WOOD); for (const [x, y] of [[15, -5], [21, -5.6], [15, 5], [21, 5.6]]) line(`M${x} ${y} l1 ${y < 0 ? -4 : 4}`, '#e9f6ff', 2); }
    ctx.restore();
    limb(-7, -27, w[0], w[1], 5.8, skin); disc(w[0], w[1], 3.6, skin);
  }
  function face() { // kel: 1 bıyıksız, 2 sakalsız da (bıyık ayrı çizilir, bkz. gecit.js)
    if (o.kel === 2 && o.army !== 0) return;
    if (o.look && o.look.biyik && o.army !== 2) { if (o.army === 0) line('M.4 -39 L3 -38.2 M4.4 -38.2 L6.8 -39', INK, 1.4); return; }
    if (o.army === 0) { // pala bıyık: uçları yukarı kıvrık
      if (!o.kel) { ctx.fillStyle = '#0d0b10'; ctx.fill(path(PALA)); }
      line('M.4 -39 L3 -38.2 M4.4 -38.2 L6.8 -39', INK, 1.4); // çatık kaş
    } else if (o.army === 3) shape(o.type === 'zirh' ? 'M-4.6 -35 Q-3 -23 3 -21.5 Q8 -24 7 -35 Q3 -31.5 -4.6 -35 Z' : 'M-4.4 -34.6 Q-2 -25.5 3 -25.5 Q7.6 -27 6.9 -34.6 Q3 -31.8 -4.4 -34.6 Z', '#d9822b');
    else if (o.army === 2) {
      if (o.type === 'piyon') shape('M-5.4 -35.4 L7 -35.4 Q7 -29 2 -28.4 Q-5 -29 -5.4 -35.4 Z', A.trim);
      else { ctx.fillStyle = '#20160f'; ctx.fill(path('M-4 -34 Q3 -33.6 6.8 -34 Q6 -29 2.6 -28 Q-2.6 -29 -4 -34 Z')); }
    }
  }
  function headgear() {
    const h = K.head, B = o.on ? 0.6 : 3.8; // B: burunluk, karşıdan bakınca ortada
    if (h === 'bork') { // arkaya devrilen uzun keçe börk, önünde altın kaşıklık
      shape('M-3 -57 Q-14 -58 -12.5 -33 L-6.5 -34 Q-7 -46 -1 -50 Z', '#e6e0d0');
      shape('M-6.6 -39 L-5.4 -52 Q-3 -58.5 3 -56.5 Q6.4 -50 7.4 -39 Z', '#fbf7ec');
      line('M-6.3 -40.2 L7 -40.2', A.coat, 3.2); if (o.on) { line('M.6 -42 V-51', GOLD, 2.2); disc(0.6, -52, 1.6, '#e02a3c', 0.8); } else { line('M4 -42 L3 -51', GOLD, 2.2); disc(2.8, -52, 1.6, '#e02a3c', 0.8); }
    } else if (h === 'kavuk') { // sarılı kavuk
      shape('M-4 -44 Q0 -53 5 -44 Z', A.coat); shape('M-7.6 -39 Q-9 -46 0 -46.5 Q9.6 -46 8.4 -39 Q0 -42 -7.6 -39 Z', '#fbf7ec');
      line('M-6 -41 Q0 -46 6 -44.6 M-2 -40.6 Q3 -43.6 7.8 -41.6', '#c9c1ad', 1); disc(5, -44, 1.5, '#e02a3c', 0.8);
    } else if (h === 'cicak') { // çiçak miğfer: sivri tepe, sorguç, ense
      shape('M-6 -38 L-8 -29 L-3 -30 Z', STEEL2); shape('M-6.6 -38.6 Q-6 -47 1 -54 Q8 -47 8 -38.6 Z', STEEL); line('M-6.4 -39.6 H7.8', GOLD, 2.6); line(o.on ? 'M.6 -40 V-34.4' : 'M4 -40 L5.4 -34', GOLD, 1.8);
      shape(`M1 -54 Q-3 -61 ${-9 - wave} -58 Q-6 -52 1 -53 Z`, '#fff'); line('M1 -46 L1 -53', '#fff', 1.2);
    } else if (h === 'zincir') { shape('M-6.4 -40.5 Q0 -49 7.6 -40.5 Q0 -43 -6.4 -40.5 Z', STEEL); line('M-6 -33 Q0 -29.5 6.6 -33', '#6f7b89', 1); }
    else if (h === 'genis') { shape('M-5.6 -40 Q-5 -48 0.6 -48 Q6.4 -48 7 -40 Z', STEEL); shape('M-10 -39 Q0.6 -43 11.4 -39 Q0.6 -36.4 -10 -39 Z', STEEL2); }
    else if (h === 'kova') { // büyük kova miğfer: haç biçimli göz yarığı
      shape('M-6.6 -47 Q0.6 -49 7.8 -47 L8.4 -31 Q3 -27.6 -5.8 -30 Z', STEEL);
      if (o.on) { line('M.6 -47 V-30', GOLD, 1.5); line('M-4.8 -39 H6', INK, 2.9); ctx.fillStyle = INK; for (const y of [-34.5, -32.6]) for (const x of [-3.4, -1.4, 2, 4]) ctx.fillRect(x, y, 0.9, 0.9); }
      else if (!o.back) { line('M-2 -39 H8', INK, 2); line('M4 -46 V-30', GOLD, 1.5); ctx.fillStyle = INK; for (const y of [-35, -33]) ctx.fillRect(0, y, 1.1, 1.1); }
    } else if (h === 'sarik') { // iri sarık, arkada sallanan uç
      shape(`M-6 -42 Q-12 -38 ${-12 - wave} -28 L${-8 - wave} -28 Q-7 -36 -3 -38 Z`, A.coat);
      shape('M-7.4 -39 Q-10.6 -48 0.6 -49.6 Q11 -48 8.4 -39 Q0 -41.6 -7.4 -39 Z', A.trim); line('M-7 -42 Q0 -49 8 -45.6 M-3 -40.4 Q4 -44 9 -42', A.dark, 1.2); disc(4.6, -45.6, 1.7, '#2aa7c9', 0.8);
    } else if (h === 'kefiye') { shape('M-6.6 -37 Q-8 -46.4 0.6 -46.4 Q9 -46 7.4 -38 Q0 -42 -6.6 -37 Z', A.trim); line('M-6.6 -41.4 Q0.6 -45 7.8 -41.4', INK, 2); }
    else if (h === 'sivri') { shape('M-6.4 -38 L-7.6 -28.4 L-1.6 -29.4 L-2.6 -38 Z', STEEL2); shape('M-6.6 -38.6 Q-6 -46 0.8 -56 Q8 -46 8 -38.6 Z', GOLD); line('M-6.4 -39.6 H7.8', '#fff3d6', 2.4); line('M0.8 -56 V-59', INK, 1.4); }
    else if (h === 'gozluklu') { shape('M-6.4 -38 Q-6.4 -46.6 0.8 -46.8 Q8 -46.6 7.8 -38 Z', STEEL); line('M0.8 -46.6 V-39 M-6.2 -39 H7.6', STEEL2, 1.8); if (!o.back) line(`M${B} -39 V-34`, STEEL2, 1.8); }
    else if (h === 'orgu') { shape('M-6.4 -35 Q-8 -44.4 0.6 -44 Q8.6 -44 7.2 -38.6 Q1 -41.6 -3 -38 Z', '#d9822b'); line('M-6 -39.6 Q1 -43 7.4 -40', A.coat, 2.2); }
    else if (h === 'boynuz') {
      shape('M-5 -42 Q-14 -42 -13 -53 Q-9.6 -46.6 -4 -46.4 Z', '#f4ead2'); shape('M6 -42 Q15 -42 14 -53 Q10.6 -46.6 5 -46.4 Z', '#f4ead2');
      shape('M-6.6 -38 Q-6.6 -47.6 0.8 -47.8 Q8.2 -47.6 8 -38 Z', STEEL2); line('M-6.4 -39 H7.8', GOLD, 2.2); if (!o.back) line(`M${B} -39 V-34`, GOLD, 1.8);
    }
  }
  function shield() {
    const x = 7.5 + (el < 0.3 ? -3 : 0), y = -16 + sw * 0.8;
    ctx.save(); ctx.translate(x, y); ctx.scale(1.35, 1.35); ctx.translate(-x, -y);
    if (K.shield === 'damla') { shape(`M${x - 6.5} ${y - 8} Q${x} ${y - 11} ${x + 6.5} ${y - 8} Q${x + 7} ${y + 4} ${x} ${y + 13} Q${x - 7} ${y + 4} ${x - 6.5} ${y - 8} Z`, A.coat); line(`M${x} ${y - 9} V${y + 10} M${x - 5.6} ${y - 3} H${x + 5.6}`, A.trim, 3); ctx.restore(); return; }
    disc(x, y, 8, K.shield === 'tahta' ? '#f0e6d0' : K.shield === 'hilal' ? A.coat : GOLD);
    if (K.shield === 'tahta') { ctx.fillStyle = A.coat; for (const a of [0, 2]) { ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, 7.4, a * Math.PI / 2, (a + 1) * Math.PI / 2); ctx.fill(); } disc(x, y, 2.6, STEEL); }
    else if (K.shield === 'hilal') { ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(x - 0.6, y, 4.8, 0, 7); ctx.fill(); ctx.fillStyle = A.coat; ctx.beginPath(); ctx.arc(x + 1.4, y, 3.9, 0, 7); ctx.fill(); }
    else { ctx.strokeStyle = A.dark; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(x, y, 4.8, 0, 7); ctx.stroke(); disc(x, y, 2.2, '#b3372b'); }
    ctx.restore();
  }
  function weapon() {
    const sleeve = K.plate || o.army === 1 ? STEEL2 : A.coat, sx = -2.5, sy = -25.5;
    if (K.arm === 'yay') { // gergin yay: bekleme süresi boyunca kiriş çekilir, dolunca bırakılır
      const pull = o.cd > 0 ? q(ease(clamp((el - 0.3) / (cool - 0.4))), 0.125) : 0.125, low = o.cd > 0 ? 0 : 1;
      const bx = 11 - low * 2, by = -24.5 + low * 4, px = bx - 2 - pull * 9;
      limb(3, sy, bx, by, 3.2, sleeve); limb(sx, sy, px, by, 3.2, sleeve);
      const bend = pull * 1.6, B = `M${bx - 2} ${by - 12 + bend} q2 -2.6 3.6 -1.4 M${bx - 2} ${by - 12 + bend} Q${bx + 5} ${by - 6} ${bx + 1.5} ${by} Q${bx + 5} ${by + 6} ${bx - 2} ${by + 12 - bend} q2 2.6 3.6 1.4`;
      line(B, INK, 3.6); line(B, o.army === 0 ? '#7a4a1e' : WOOD, 2.1);
      line(`M${bx - 2} ${by - 12 + bend} L${px} ${by} L${bx - 2} ${by + 12 - bend}`, '#fff', 0.9);
      if (o.cd > 0 && pull > 0.12) { line(`M${px} ${by} H${bx + 7}`, '#5b3a1c', 1.5); shape(`M${bx + 6} ${by - 1.8} L${bx + 10} ${by} L${bx + 6} ${by + 1.8} Z`, STEEL, 0.7); }
      disc(px, by, 1.9, A.skin, 0.9); disc(bx, by, 1.9, A.skin, 0.9); return;
    }
    if (K.arm === 'arbalet') { // atınca geri teper, sonra aşağı indirip kurar
      const kick = el < 0.18 ? 1 - el / 0.18 : 0, load = o.cd > 0 ? Math.sin(clamp((el - 0.2) / 0.6) * Math.PI) : 0.45;
      ctx.save(); ctx.translate(3 - kick * 4, -23.5); ctx.rotate(load * 32 * D);
      limb(-5.5, -2, 4, 1.5, 3.2, sleeve); limb(-4, 1.4, 13, 0, 2.4, WOOD);
      line('M12 -8.5 Q15.5 0 12 8.5', INK, 3.6); line('M12 -8.5 Q15.5 0 12 8.5', STEEL, 2);
      const s = o.cd > 0 && el < 0.55 ? 12 : 4.5; line(`M12 -8.5 L${s} 0 L12 8.5`, '#fff', 0.9); if (s < 12) line('M5 -.4 H16.5', '#3a2a1a', 1.5);
      disc(4, 1.5, 1.9, A.skin, 0.9); ctx.restore(); return;
    }
    const P = POSE[K.arm === 'mizrak' ? 'durt' : 'savur'];
    const w = o.cd <= 0 ? [P[0][0], P[0][1] + sw * 1.4, P[0][2] + sw * 7]
      : el < 0.13 ? mix(P[1], P[2], ease(el / 0.13)) : el < 0.4 ? mix(P[2], P[0], ease((el - 0.13) / 0.27))
      : o.cd < 0.22 ? mix(P[1], P[0], ease(o.cd / 0.22)) : P[0];
    if (act === 'cevir') w[2] += 360 * ease(clamp(gt / 0.9)); if (o.cheer && o.cheer < 4) { w[0] = 15; w[1] = -34 - hop * 5; w[2] = 42 + Math.sin(o.t * 9 + o.id) * 16; } // silahını havada sallar
    const thrown = K.arm === 'firlatma' && el >= 0.06 && el < 0.45; // fırlattıktan sonra eli kısa süre boş
    if (el < 0.16 && K.arm !== 'mizrak' && K.arm !== 'firlatma') { // savurma izi
      ctx.strokeStyle = `rgba(255,255,255,${0.75 * (1 - el / 0.16)})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(4, -24, 25, -110 * D, w[2] * D); ctx.stroke();
    }
    ctx.save(); ctx.translate(w[0], w[1]); ctx.rotate(w[2] * D); if (!thrown) blade(); ctx.restore();
    limb(sx, sy, w[0], w[1], 3.4, sleeve); disc(w[0], w[1], 2.1, A.skin, 0.9);
  }
  function blade() {
    const a = K.arm;
    if (a === 'kilic' || a === 'pala') {
      shape(a === 'kilic' ? 'M1 -1.5 Q12 .6 21 -6.5 Q14 5 1 1.7 Z' : 'M1 -1.5 Q9 -.6 15 -4 L21 -8 Q20 5.4 1 1.9 Z', STEEL); line('M1 -3.6 V3.6', INK, 3.4); line('M1 -3.4 V3.4', GOLD, 2); line('M-4 0 H0', INK, 2.6);
    } else if (a === 'duz') { shape('M1 -1.6 H18.5 L22 0 L18.5 1.6 H1 Z', STEEL); line('M4 0 H17', STEEL2, 0.9); line('M1.4 -4.4 V4.4', INK, 3.4); line('M1.4 -4.2 V4.2', GOLD, 1.9); line('M-4 0 H0', INK, 2.6); disc(-4.6, 0, 1.5, GOLD, 0.8); }
    else if (a === 'topuz') { limb(-4, 0, 14, 0, 1.9, WOOD); disc(16.5, 0, 4.4, STEEL); line('M16.5 -4.4 V4.4 M12.4 0 H20.6', STEEL2, 1.5); }
    else if (a === 'mizrak') { limb(-13, 0, 19, 0, 1.8, WOOD); shape('M18 -2.6 L27 0 L18 2.6 Q20 0 18 -2.6 Z', STEEL); line(`M17 0 q-2 4 -6 ${3 + wave}`, '#b3372b', 2.2); }
    else { const s = a === 'firlatma' ? 0.72 : 1; ctx.scale(s, s); limb(-6, 0, 18, 0, 2, WOOD); shape('M11 -2 L17.6 -2 L20.5 8.4 Q14 11.4 7.6 8.4 Z', STEEL); line('M8.6 7.8 Q14 10.2 19.6 7.8', '#fff', 1.2); }
  }
}

// Sabit yollar her karede yeniden ayrıştırılmasın; hareketli (sayısı değişen) yollar için bellek sınırı var
const cache = new Map();
function path(d) {
  let p = cache.get(d);
  if (!p) { p = new Path2D(d); if (cache.size > 4000) cache.clear(); cache.set(d, p); }
  return p;
}

// Havada giden mermi: ok, arbalet oku ya da Viking'in dönen baltası (kuleler hep ok atar)
export function drawMissile(ctx, x, y, ang, z, axe, spin) {
  ctx.save(); ctx.translate(x, y); ctx.scale(z * SCALE, z * SCALE); ctx.rotate(axe ? spin : ang); ctx.lineCap = 'round';
  if (axe) { ctx.strokeStyle = WOOD; ctx.lineWidth = 2.4; ctx.stroke(path('M-8 0 H7')); ctx.fillStyle = STEEL; ctx.strokeStyle = INK; ctx.lineWidth = 1; const h = path('M3 -1.5 L8 -1.5 L10 6 Q5 8 1 6 Z'); ctx.fill(h); ctx.stroke(h); }
  else { ctx.strokeStyle = '#4a2f18'; ctx.lineWidth = 1.8; ctx.stroke(path('M-9 0 H6')); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.4; ctx.stroke(path('M-9 0 l-3 -2.4 M-9 0 l-3 2.4 M-6.5 0 l-3 -2.4 M-6.5 0 l-3 2.4')); ctx.fillStyle = STEEL; ctx.fill(path('M5 -2.4 L11 0 L5 2.4 Z')); }
  ctx.restore();
}
