import { CFG } from './config.js';

// Asker çizimi: her takım bir ordu (0 Yeniçeri, 1 Haçlı, 2 Çöl, 3 Viking), her ordunun üç türü ayrı kıyafet ve silah taşır.
// Hepsi vektör: yerel koordinatta sağa bakan küçük bir iskelet (ayak hizası y=0, yukarısı eksi), sola dönünce aynalanır.
// Yalnızca görüntü; menzil, hasar gibi değerler config.js'te ve bütün ordularda aynıdır.
const SCALE = 1.15, INK = '#1c1522', STEEL = '#cfd8e2', STEEL2 = '#93a0b0', GOLD = '#f0bd4e', WOOD = '#8a5a2b';

const ARMY = [
  { // Yeniçeri: börk, kaftan, pala bıyık
    skin: '#e6b48c', coat: '#b400b4', dark: '#7d0a86', trim: GOLD, pants: '#c9302c', boot: '#e0a52e',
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

const D = Math.PI / 180, clamp = v => Math.max(0, Math.min(1, v)), ease = v => v * v * (3 - 2 * v);
const q = (v, s) => Math.round(v / s) * s; // hareketi küçük adımlara yuvarlar: aynı yollar bellekten tekrar kullanılır
const mix = (a, b, f) => a.map((v, i) => v + (b[i] - v) * f);
// Silah eli duruşları: [x, y, açı]. dinlenme / geriye alma / vuruş
const POSE = { savur: [[8, -20, -62], [-1, -34, -128], [14, -20, 28]], durt: [[7, -21, -78], [-2, -22, -8], [13, -23, -3]] };

export function drawSoldier(ctx, o) {
  const A = ARMY[o.team], K = A[o.type], cool = CFG.types[o.type].cooldown;
  const shape = (d, fill, w = 1.1) => { const p = typeof d === 'string' ? path(d) : d; ctx.fillStyle = fill; ctx.fill(p); if (w) { ctx.strokeStyle = INK; ctx.lineWidth = w; ctx.stroke(p); } };
  const limb = (x0, y0, x1, y1, w, c) => { for (const [lw, s] of [[w + 1.9, INK], [w, c]]) { ctx.strokeStyle = s; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); } };
  const line = (d, c, w) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.stroke(path(d)); };
  const disc = (x, y, r, c, w = 1.1) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = c; ctx.fill(); if (w) { ctx.strokeStyle = INK; ctx.lineWidth = w; ctx.stroke(); } };

  const el = o.cd > 0 ? cool - o.cd : 9;                // son vuruştan beri geçen süre
  const ph = o.t * 11 + o.id, sw = o.moving ? q(Math.sin(ph), 0.25) : 0;
  const bob = o.moving ? Math.abs(Math.cos(ph)) * 1.7 : Math.sin(o.t * 2.4 + o.id) * 0.45;
  const wave = q(Math.sin(o.t * (o.moving ? 9 : 2.6) + o.id) * (o.moving ? 2.4 : 0.9), 0.3);  // kumaş dalgası

  ctx.save();
  ctx.translate(o.x, o.y); ctx.scale(o.z * SCALE * o.dir, o.z * SCALE); ctx.lineCap = ctx.lineJoin = 'round';
  if (o.fall) { ctx.rotate(-ease(clamp(o.fall * 1.8)) * 88 * D); }

  // bacaklar
  if (o.moving || !A.robe) for (const k of [-1, 1]) {
    const x = k * 3 + sw * k * 5, lift = o.moving ? q(Math.max(0, Math.cos(ph) * k) * 3.4, 0.4) : 0;
    limb(k * 2.4, -13, x, -3 - lift, 4.4, A.pants); shape(`M${x - 2.8} ${-lift} v-3.6 h3.6 q3.4 .6 3.4 3.6 z`, A.boot);
  } else for (const k of [-3, 3]) shape(`M${k - 2.6} 0 v-3 h3.4 q3 .6 3 3 z`, A.boot);

  ctx.translate(0, -bob); if (o.moving) ctx.rotate(5 * D);

  if (K.cape) shape(`M-4 -29 Q-11 -20 ${-11 - wave * 1.5} ${-5 + wave * 0.4} L-2 -6 L3 -28 Z`, K.cape);
  if (o.type === 'okcu' && K.arm !== 'firlatma') { shape('M-9 -30 l4 -2 l4 13 l-4 1.5 z', WOOD); line('M-8 -31 l-1.5 -4 M-6 -32 l-.8 -4', '#fff', 1.3); }

  // gövde ve etek
  const hem = A.robe ? -4 : -9;
  shape(`M-6 -28 Q0 -31 6 -28 L6.6 -17 L${8.5 + sw * 1.4} ${hem} Q${wave * 0.6} ${hem + 2.6} ${-8.5 - wave * 0.7 + sw} ${hem} L-6.6 -17 Z`, A.coat);
  if (K.plate) { shape('M-6 -28 Q0 -31 6 -28 L6.4 -18 Q0 -15 -6.4 -18 Z', STEEL); line('M-5.8 -25 H5.8 M-6 -21.5 H6', STEEL2, 1); }
  if (o.team === 0) { line(`M0 ${K.plate ? -16 : -28} V${hem + 1}`, A.trim, 1.5); line('M-6.3 -17 H6.3', A.trim, 2.6); if (!K.plate) line('M-3 -25 H3 M-3 -22 H3', A.trim, 1); }
  if (o.team === 1) { line('M0 -27 V-11 M-4.2 -21.5 H4.2', A.trim, 2.8); line('M-6.3 -16.2 H-3 M3 -16.2 H6.3', '#5b4632', 1.8); }
  if (o.team === 2) { line(`M-5 -28 L4 -17 L5 ${hem + 1}`, A.trim, 1.4); line('M-6.3 -17 H6.3', '#b3372b', 3); if (o.type !== 'zirh') line(`M-5 -16 L${-8 - wave} -8`, '#b3372b', 2); }
  if (o.team === 3) { line('M-6.3 -16.5 H6.3', '#4b3524', 2.6); disc(0, -16.5, 1.7, GOLD, 0.8); shape('M-7.5 -27 Q-6 -32 0 -31 Q6 -32 7.5 -27 Q5 -24.5 3 -26 Q0 -23.5 -3 -26 Q-5 -24.5 -7.5 -27 Z', A.fur); }

  // baş
  if (K.head === 'kefiye') shape(`M-6 -40 Q-9 -32 ${-10 - wave} -23 L-1 -26 L2 -33 Z`, A.trim);
  if (K.head === 'orgu') limb(-5, -36, -9 - wave * 0.6, -25, 2.8, '#d9822b');
  if (K.head === 'zincir') shape('M-7.4 -29 Q-8 -45 0 -45 Q8 -45 7.4 -29 Q0 -26 -7.4 -29 Z', STEEL2);
  disc(0.6, -36, K.head === 'zincir' ? 4.9 : 6.4, o.back ? (o.team === 1 ? STEEL2 : '#2a1c16') : A.skin); // arkadan: saç / zincir başlık
  if (!o.back) { ctx.fillStyle = INK; ctx.fillRect(1.6, -37.6, 1.5, 2.1); ctx.fillRect(4.6, -37.6, 1.4, 2.1); face(); }
  else if (o.team === 3) shape('M-5.6 -38 Q-7 -29 0 -28 Q7 -29 6.6 -38 Z', '#d9822b');
  headgear();

  if (K.shield) shield();
  weapon();
  ctx.restore();

  function face() {
    if (o.team === 0) { // pala bıyık: uçları yukarı kıvrık
      ctx.fillStyle = '#0d0b10'; ctx.fill(path('M3.4 -34.6 Q0 -35.6 -3.2 -32.6 Q-5.4 -32 -5 -35.4 Q-7.6 -31 -3.4 -30.2 Q1 -30 3.4 -32.6 Q6 -30.2 9 -31 Q12 -32.4 10.2 -36 Q9.8 -33 7.8 -33.2 Q5.8 -35.2 3.4 -34.6 Z'));
    } else if (o.team === 3) shape(o.type === 'zirh' ? 'M-4.6 -35 Q-3 -23 3 -21.5 Q8 -24 7 -35 Q3 -31.5 -4.6 -35 Z' : 'M-4.4 -34.6 Q-2 -25.5 3 -25.5 Q7.6 -27 6.9 -34.6 Q3 -31.8 -4.4 -34.6 Z', '#d9822b');
    else if (o.team === 2) {
      if (o.type === 'piyon') shape('M-5.4 -35.4 L7 -35.4 Q7 -29 2 -28.4 Q-5 -29 -5.4 -35.4 Z', A.trim);
      else { ctx.fillStyle = '#20160f'; ctx.fill(path('M-4 -34 Q3 -33.6 6.8 -34 Q6 -29 2.6 -28 Q-2.6 -29 -4 -34 Z')); }
    }
  }
  function headgear() {
    const h = K.head;
    if (h === 'bork') { // arkaya devrilen uzun keçe börk, önünde altın kaşıklık
      shape('M-3 -57 Q-14 -58 -12.5 -33 L-6.5 -34 Q-7 -46 -1 -50 Z', '#e6e0d0');
      shape('M-6.6 -39 L-5.4 -52 Q-3 -58.5 3 -56.5 Q6.4 -50 7.4 -39 Z', '#fbf7ec');
      line('M-6.3 -40.2 L7 -40.2', A.coat, 3.2); line('M4 -42 L3 -51', GOLD, 2.2); disc(2.8, -52, 1.6, '#e02a3c', 0.8);
    } else if (h === 'kavuk') { // sarılı kavuk
      shape('M-4 -44 Q0 -53 5 -44 Z', A.coat); shape('M-7.6 -39 Q-9 -46 0 -46.5 Q9.6 -46 8.4 -39 Q0 -42 -7.6 -39 Z', '#fbf7ec');
      line('M-6 -41 Q0 -46 6 -44.6 M-2 -40.6 Q3 -43.6 7.8 -41.6', '#c9c1ad', 1); disc(5, -44, 1.5, '#e02a3c', 0.8);
    } else if (h === 'cicak') { // çiçak miğfer: sivri tepe, sorguç, ense
      shape('M-6 -38 L-8 -29 L-3 -30 Z', STEEL2); shape('M-6.6 -38.6 Q-6 -47 1 -54 Q8 -47 8 -38.6 Z', STEEL); line('M-6.4 -39.6 H7.8', GOLD, 2.6); line('M4 -40 L5.4 -34', GOLD, 1.8);
      shape(`M1 -54 Q-3 -61 ${-9 - wave} -58 Q-6 -52 1 -53 Z`, '#e02a3c'); line('M1 -46 L1 -53', '#fff', 1.2);
    } else if (h === 'zincir') { shape('M-6.4 -40.5 Q0 -49 7.6 -40.5 Q0 -43 -6.4 -40.5 Z', STEEL); line('M-6 -33 Q0 -29.5 6.6 -33', '#6f7b89', 1); }
    else if (h === 'genis') { shape('M-5.6 -40 Q-5 -48 0.6 -48 Q6.4 -48 7 -40 Z', STEEL); shape('M-10 -39 Q0.6 -43 11.4 -39 Q0.6 -36.4 -10 -39 Z', STEEL2); }
    else if (h === 'kova') { // büyük kova miğfer: haç biçimli göz yarığı
      shape('M-6.6 -47 Q0.6 -49 7.8 -47 L8.4 -31 Q3 -27.6 -5.8 -30 Z', STEEL);
      if (!o.back) { line('M-2 -39 H8', INK, 2); line('M4 -46 V-30', GOLD, 1.5); ctx.fillStyle = INK; for (const y of [-35, -33]) ctx.fillRect(0, y, 1.1, 1.1); }
    } else if (h === 'sarik') { // iri sarık, arkada sallanan uç
      shape(`M-6 -42 Q-12 -38 ${-12 - wave} -28 L${-8 - wave} -28 Q-7 -36 -3 -38 Z`, A.coat);
      shape('M-7.4 -39 Q-10.6 -48 0.6 -49.6 Q11 -48 8.4 -39 Q0 -41.6 -7.4 -39 Z', A.trim); line('M-7 -42 Q0 -49 8 -45.6 M-3 -40.4 Q4 -44 9 -42', A.dark, 1.2); disc(4.6, -45.6, 1.7, '#2aa7c9', 0.8);
    } else if (h === 'kefiye') { shape('M-6.6 -37 Q-8 -46.4 0.6 -46.4 Q9 -46 7.4 -38 Q0 -42 -6.6 -37 Z', A.trim); line('M-6.6 -41.4 Q0.6 -45 7.8 -41.4', INK, 2); }
    else if (h === 'sivri') { shape('M-6.4 -38 L-7.6 -28.4 L-1.6 -29.4 L-2.6 -38 Z', STEEL2); shape('M-6.6 -38.6 Q-6 -46 0.8 -56 Q8 -46 8 -38.6 Z', GOLD); line('M-6.4 -39.6 H7.8', '#fff3d6', 2.4); line('M0.8 -56 V-59', INK, 1.4); }
    else if (h === 'gozluklu') { shape('M-6.4 -38 Q-6.4 -46.6 0.8 -46.8 Q8 -46.6 7.8 -38 Z', STEEL); line('M0.8 -46.6 V-39 M-6.2 -39 H7.6', STEEL2, 1.8); if (!o.back) line('M3.8 -39 V-34', STEEL2, 1.8); }
    else if (h === 'orgu') { shape('M-6.4 -35 Q-8 -44.4 0.6 -44 Q8.6 -44 7.2 -38.6 Q1 -41.6 -3 -38 Z', '#d9822b'); line('M-6 -39.6 Q1 -43 7.4 -40', A.coat, 2.2); }
    else if (h === 'boynuz') {
      shape('M-5 -42 Q-14 -42 -13 -53 Q-9.6 -46.6 -4 -46.4 Z', '#f4ead2'); shape('M6 -42 Q15 -42 14 -53 Q10.6 -46.6 5 -46.4 Z', '#f4ead2');
      shape('M-6.6 -38 Q-6.6 -47.6 0.8 -47.8 Q8.2 -47.6 8 -38 Z', STEEL2); line('M-6.4 -39 H7.8', GOLD, 2.2); if (!o.back) line('M3.8 -39 V-34', GOLD, 1.8);
    }
  }
  function shield() {
    const x = 8.5 + (el < 0.3 ? -2 : 0), y = -18 + sw * 0.8;
    if (K.shield === 'damla') { shape(`M${x - 6.5} ${y - 8} Q${x} ${y - 11} ${x + 6.5} ${y - 8} Q${x + 7} ${y + 4} ${x} ${y + 13} Q${x - 7} ${y + 4} ${x - 6.5} ${y - 8} Z`, A.coat); line(`M${x} ${y - 9} V${y + 10} M${x - 5.6} ${y - 3} H${x + 5.6}`, A.trim, 3); return; }
    disc(x, y, 8, K.shield === 'tahta' ? '#f0e6d0' : K.shield === 'hilal' ? A.coat : GOLD);
    if (K.shield === 'tahta') { ctx.fillStyle = A.coat; for (const a of [0, 2]) { ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, 7.4, a * Math.PI / 2, (a + 1) * Math.PI / 2); ctx.fill(); } disc(x, y, 2.6, STEEL); }
    else if (K.shield === 'hilal') { ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(x - 0.6, y, 4.8, 0, 7); ctx.fill(); ctx.fillStyle = A.coat; ctx.beginPath(); ctx.arc(x + 1.4, y, 3.9, 0, 7); ctx.fill(); }
    else { ctx.strokeStyle = A.dark; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(x, y, 4.8, 0, 7); ctx.stroke(); disc(x, y, 2.2, '#b3372b'); }
  }
  function weapon() {
    const sleeve = K.plate || o.team === 1 ? STEEL2 : A.coat, sx = -2.5, sy = -25.5;
    if (K.arm === 'yay') { // gergin yay: bekleme süresi boyunca kiriş çekilir, dolunca bırakılır
      const pull = o.cd > 0 ? q(ease(clamp((el - 0.3) / (cool - 0.4))), 0.125) : 0.125, low = o.cd > 0 ? 0 : 1;
      const bx = 11 - low * 2, by = -24.5 + low * 4, px = bx - 2 - pull * 9;
      limb(3, sy, bx, by, 3.2, sleeve); limb(sx, sy, px, by, 3.2, sleeve);
      const bend = pull * 1.6, B = `M${bx - 2} ${by - 12 + bend} q2 -2.6 3.6 -1.4 M${bx - 2} ${by - 12 + bend} Q${bx + 5} ${by - 6} ${bx + 1.5} ${by} Q${bx + 5} ${by + 6} ${bx - 2} ${by + 12 - bend} q2 2.6 3.6 1.4`;
      line(B, INK, 3.6); line(B, o.team === 0 ? '#c0392b' : WOOD, 2.1);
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
