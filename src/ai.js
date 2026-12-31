import { commandMove, commandAttack, commandRetreat, castSkill, prodBlock, friend } from './sim.js';
import { CFG } from './config.js';
import { createVision, updateVision, isVisible, isSeen } from './vision.js';

// Zorluk seviyeleri. Yapay zeka da sisle sınırlıdır: yalnızca kendi görüşündeki düşmanı bilir.
// Nokta konumlarını bilir ama sahibini ancak gördüğünde öğrenir (görmediği yeri tarafsız sayar).
export const DIFFICULTY = {
  kolay:  { label: 'Kolay',  think: 3.0, wave: 5, baseArmy: 7, defend: false, counter: false, scout: false, expand: 1, save: 0, flee: 0, squad: 2, smart: false, focus: false, dev: 0.02, sloppy: 0.5, lazy: 0.3, skills: {} },
  normal: { label: 'Normal', think: 1.5, wave: 4, baseArmy: 6, defend: true,  counter: true,  scout: true,  expand: 2, save: 0.2, flee: 0, squad: 2, smart: false, focus: false, dev: 0.1, sloppy: 0.15, lazy: 0.1, skills: { sifa: 2, yagmur: 2, guc: 3 } },
  zor:    { label: 'Zor',    think: 1.0, wave: 3, baseArmy: 5, defend: true,  counter: true,  scout: true,  expand: 3, save: 0.3, flee: 1.8, squad: 1, smart: true, focus: true, dev: 0.05, sloppy: 0, lazy: 0, skills: { sifa: 2, yagmur: 2, guc: 2 } },
};

export function createAI(teamId, diff = 'normal', delay = 0) {
  return { teamId, delay, D: DIFFICULTY[diff] || DIFFICULTY.normal, t: Math.random(), vision: createVision(), claimed: {}, scoutT: 20, prodT: 0 };
}

const WORTH = { saray: 7, kisla: 4 }, worth = p => WORTH[p.kind] || 0; // ortadaki değerli binalar için göze alınan fazladan yol (kare)
const power = u => u.hp * CFG.types[u.type].dmg / CFG.types[u.type].cooldown;
const sum = us => us.reduce((s, u) => s + power(u), 0);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const centroid = us => ({ x: us.reduce((s, u) => s + u.x, 0) / us.length, y: us.reduce((s, u) => s + u.y, 0) / us.length });

export function stepAI(g, ai, dt) {
  const T = ai.teamId;
  if (!g.teams[T].alive || g.t < ai.delay) return; // öğreticide yapay zeka bir süre bekler
  updateVision(ai.vision, g, T);
  ai.t -= dt;
  if (ai.t > 0) return;
  ai.t = ai.D.think;
  think(g, ai);
}

function think(g, ai) {
  const T = ai.teamId, D = ai.D, V = ai.vision;
  if (Math.random() < (D.lazy || 0)) return; // düşük zorlukta bazen hiçbir şey yapmaz
  const mine = g.units.filter(u => u.team === T && !u.reis && !u.akin); // komutan ve akın birlikleri kendi emrinde
  const myBase = g.points.find(p => p.base && p.team === T);
  const believedOwner = p => (isVisible(V, p.x, p.y) ? p.owner : (V.known[p.id] ?? -1));
  const owned = g.points.filter(p => friend(g, believedOwner(p), T)); // ortağınınkiler de savunulur
  const enemies = g.units.filter(u => !friend(g, u.team, T) && isVisible(V, u.x, u.y));

  // 1) üretim: gördüğü düşmanı yenen türü seç (görmüyorsa dönüşümlü)
  if (g.t >= ai.prodT && g.teams[T].prod !== 'dev') {
    ai.prodT = g.t + 12;
    const cnt = { piyon: 0, okcu: 0, zirh: 0 };
    for (const u of enemies) if (u.type in cnt) cnt[u.type]++;
    const top = Object.keys(cnt).filter(k => CFG.types[k].beats).sort((a, b) => cnt[b] - cnt[a])[0];
    if (D.counter && cnt[top] >= 2) g.teams[T].prod = Object.keys(CFG.types).find(k => CFG.types[k].beats === top);
    else { const bag = ['piyon', 'piyon', 'okcu', 'zirh']; g.teams[T].prod = bag[Math.floor(Math.random() * bag.length)]; }
  }
  if (!prodBlock(g, T, 'dev') && mine.length >= 4 && Math.random() < D.dev) g.teams[T].prod = 'dev';
  if (!mine.length) return;
  useSkills(g, ai, mine, enemies);
  // yaralı ve tecrübeli askerleri kurtar: yakında düşman varken canı azalan geri çekilir, noktada iyileşir
  for (const u of mine) {
    if (u.retreat || u.type === 'dev' || u.hp > D.save * (0.6 + 0.2 * u.lvl) * u.maxHp) continue;
    if (enemies.some(e => dist(e, u) < 4)) commandRetreat(g, [u.id]);
  }
  // sayıca ezilen grup boşa ölmesin: yakındaki düşman çok daha güçlüyse geri çekil
  if (D.flee) for (const u of mine) {
    if (u.retreat || u.type === 'dev' || dist(u, myBase) < 4) continue;
    const foes = enemies.filter(e => dist(e, u) < 5);
    if (foes.length && sum(foes) > D.flee * sum(mine.filter(v => dist(v, u) < 5))) commandRetreat(g, [u.id]);
  }
  for (const u of mine) if (u.hold && !u.retreat && (u.hp > 0.85 * u.maxHp || !u.resting && u.calm > 8)) u.hold = false; // iyileşen göreve döner
  const free = mine.filter(u => !u.hold && !u.retreat);
  // odaklanma: menzildeki en zayıf düşmana birlikte vur
  if (D.focus) for (const u of free) {
    const near = enemies.filter(e => dist(e, u) <= CFG.types[u.type].range + 0.6);
    if (near.length > 1) commandAttack(g, [u.id], near.sort((a, b) => a.hp - b.hp)[0].id);
  }

  // 2) savunma: noktalarımıza yaklaşan düşmanı karşıla (yeterince güçlüysek)
  if (D.defend) {
    for (const q of owned.sort((a, b) => (b.base ? 1 : 0) + (b.team === T ? 1 : 0) - (a.base ? 1 : 0) - (a.team === T ? 1 : 0))) {
      const threats = enemies.filter(e => dist(e, q) < 5.5);
      if (!threats.length) continue;
      const defenders = free.filter(u => dist(u, q) < 16);
      if (defenders.length && sum(defenders) >= 0.7 * sum(threats)) {
        commandMove(g, defenders.map(u => u.id), threats[0].x, threats[0].y, 'attack');
        break;
      }
    }
  }

  // nokta ele geçirirken bekleyen birimleri başka işe çekme (ele geçirme birkaç saniye sürer)
  const capturing = u => g.points.some(p => !friend(g, p.owner, T) && dist(p, u) <= CFG.capture.radius + 0.3);
  const idle = free.filter(u => u.tx === null && !u.hold && !capturing(u));

  // 3) genişleme: yakındaki tarafsız noktaya küçük bir ekip gönder
  let expanding = 0;
  for (const id in ai.claimed) if (ai.claimed[id] > g.t) expanding++;
  if (idle.length && expanding < D.expand) {
    let best = null, bs = Infinity;
    for (const p of g.points) {
      if (p.base || believedOwner(p) !== -1 || (ai.claimed[p.id] ?? 0) > g.t) continue;
      const d = dist(p, myBase) - worth(p) + Math.random() * (2 + (D.sloppy || 0) * 20);
      if (d < bs && d < 14) { bs = d; best = p; }
    }
    if (best) {
      const squad = idle.sort((a, b) => dist(a, best) - dist(b, best)).splice(0, mine.length > 4 ? D.squad : 1);
      commandMove(g, squad.map(u => u.id), best.x, best.y, 'attack');
      ai.claimed[best.id] = g.t + 30;
    }
  }

  // 4) keşif: görmediği bir noktaya tek birim gönder
  if (D.scout && g.t >= ai.scoutT && idle.length > 2) {
    ai.scoutT = g.t + 25;
    const unseen = g.points.filter(p => !isSeen(V, p.x, p.y)).sort((a, b) => dist(a, myBase) - dist(b, myBase));
    if (unseen.length) { const s = idle.pop(); commandMove(g, [s.id], unseen[0].x, unseen[0].y, 'attack'); }
  }

  // 5) saldırı dalgası: yeterince birim toplanınca en uygun hedefe birlikte git
  if (idle.length >= D.wave) {
    const c = centroid(idle);
    let best = null, bs = Infinity;
    for (const p of g.points) {
      const o = believedOwner(p);
      if (friend(g, o, T)) continue;
      if (p.base && idle.length < D.baseArmy) continue;
      const d = dist(p, c) - worth(p) + (p.base ? 6 : 0) + (o >= 0 ? 2 : 0) + Math.random() * (2 + (D.sloppy || 0) * 20);
      const guard = D.smart ? sum(enemies.filter(e => dist(e, p) < 5)) / sum(idle) : 0; // gördüğü savunma bizimkine göre ne kadar güçlü
      if (guard > 1.1) continue;
      if (d + guard * 8 < bs) { bs = d + guard * 8; best = p; }
    }
    if (best) commandMove(g, idle.map(u => u.id), best.x, best.y, 'attack');
  }
}

// Özel yetenekler: sayı eşikleri zorluğa göre (D.skills[yetenek] = gereken en az birlik sayısı).
function useSkills(g, ai, mine, enemies) {
  const T = ai.teamId, sk = ai.D.skills, tm = g.teams[T];
  const ready = k => sk[k] && tm.skills[k] <= 0;
  const pick = (pool, near, r, need) => { // alanda en çok birlik toplayan birliğin konumu
    let best = null, bc = 0;
    for (const c of pool) { const n = near.filter(u => dist(u, c) <= r).length; if (n > bc) { bc = n; best = c; } }
    return bc >= need ? best : null;
  };
  if (ready('sifa')) {
    const hurt = mine.filter(u => u.hp < 0.65 * u.maxHp), c = pick(hurt, hurt, CFG.skills.sifa.radius, sk.sifa);
    if (c) { castSkill(g, T, 'sifa', c.x, c.y); return; }
  }
  if (ready('yagmur')) {
    const c = pick(enemies, enemies, CFG.skills.yagmur.radius, sk.yagmur);
    if (c) { castSkill(g, T, 'yagmur', c.x, c.y); return; }
  }
  const guc = CFG.armies[tm.army].guc, G = CFG.skills[guc];
  if (sk.guc && tm.skills[guc] <= 0) { // ordu gücü: çatışma başlamışken, en kalabalık yere
    const pool = (G.foe ? enemies : mine).filter(u => u.calm < 1.5), c = pick(pool, pool, G.radius, sk.guc);
    if (c) castSkill(g, T, guc, c.x, c.y);
  }
}
