// Saf oyun mantığı: çizim ve girdiden bağımsız. Tarayıcıda da Node'da da çalışır.
import { CFG } from './config.js';
import { buildPoints } from './mapgen.js';
import { fieldOf } from './alan.js';

// opts: { seed: 0 = klasik harita, seats: oyundaki takımlar (sayısı alanın biçimini belirler), yer: takımların köşeleri (yoksa ilk takım solda), armies: köşe -> ordu no, startUnits: başlangıç birimi, goal: bölüm hedefi (levels.js), humans: insan oyuncuların köşeleri, taraf: 2'ye 2'de köşelerin tarafı, ör. IKIYE_IKI }
export const IKIYE_IKI = [0, 0, 1, 1]; // yan yana köşeler ortaktır
export function createGame(opts = {}) {
  const { seed = 0, seats = [0, 1, 2, 3], armies = [0, 1, 2, 3], startUnits = CFG.economy.start, humans = [], goal = null, yer = null, taraf = null } = opts;
  const g = {
    t: 0, nextId: 1, units: [], points: buildPoints(seed, seats, yer), field: fieldOf(Math.max(2, Math.min(4, seats.length))), seed, seats,
    teams: armies.map((army, i) => ({ id: i, army, taraf: taraf ? taraf[i] : i, human: humans.includes(i), alive: seats.includes(i), spawnT: 0, prod: 'piyon', lastProd: 'piyon', onDev: false, devT: 0, skills: Object.fromEntries(['sifa', 'yagmur', CFG.armies[army].guc].map(k => [k, CFG.skillStartCd])) })),
    goal: goal && { ...goal }, winner: -1, zones: [], events: [], // çizim/ses katmanının tükettiği olaylar
  };
  for (const t of seats) for (let k = 0; k < startUnits; k++) spawn(g, t, k, 'piyon');
  if (g.goal && g.goal.tip === 'reis') { // düşman komutanı: kalesinin önünde bekleyen dayanıklı bir dev
    const b = basePoint(g, goal.team), c = g.field.c, L = Math.hypot(c.x - b.x, c.y - b.y), u = spawnUnit(g, goal.team, 'dev', b.x + (c.x - b.x) / L * 2.2, b.y + (c.y - b.y) / L * 2.2);
    u.lvl = 4; u.hp = u.maxHp = u.base * goal.can; u.reis = u.hold = true; g.goal.id = u.id;
  }
  return g;
}

// Aynı taraftalar mı (kendisi ya da ortağı)? Ortaklar birbirine vurmaz, görüşleri ve yetenekleri ortaktır; bina, üretim ve emirler ayrıdır.
export const friend = (g, a, b) => a === b || (a >= 0 && b >= 0 && g.teams[a].taraf === g.teams[b].taraf);
export const mateOf = (g, t) => g.teams.find(x => x.id !== t && g.seats.includes(x.id) && friend(g, x.id, t)) || null;
export const won = (g, t = 0) => g.winner >= 0 && friend(g, g.winner, t);

export const ownedCount = (g, t) => g.points.filter(p => p.owner === t).length;
// Kapasitede kaplanan yer (dev 2 sayılır)
export const unitCount = (g, t) => g.units.reduce((n, u) => n + (u.team === t ? CFG.types[u.type].slots : 0), 0);
// Takımın binalarının toplam katkısı: 'yer' | 'hiz' | 'guc' (CFG.buildings)
export const gains = (g, t, what) => g.points.reduce((n, p) => n + (p.owner === t ? CFG.buildings[p.kind][what] || 0 : 0), 0);
export const spawnInterval = (g, t) => Math.max(CFG.economy.spawnMin, CFG.economy.spawnBase / (1 + gains(g, t, 'hiz')));
export const capacity = (g, t) => Math.min(CFG.economy.capMax, gains(g, t, 'yer'));
// Bu tür şu an üretilebilir mi: null = evet, yoksa neden ('dolu' | 'nokta' | 'var')
export function prodBlock(g, t, type) {
  const U = CFG.types[type];
  if (U.minPoints && ownedCount(g, t) < U.minPoints) return 'nokta';
  if (U.max && g.units.filter(u => u.team === t && u.type === type).length >= U.max) return 'var';
  return unitCount(g, t) + U.slots > capacity(g, t) ? 'dolu' : null;
}
export const buff = (g, t) => 1 + gains(g, t, 'guc');
const mult = (a, d) => (a === d ? 1 : CFG.types[a].beats === d ? CFG.counter.advantage : CFG.types[d].beats === a ? CFG.counter.disadvantage : 1);

const LV = CFG.levels, S = CFG.skills;
// Tecrübe kazandırır; eşik geçildiyse seviye atlatır (can artar, bir kısmı da iyileşir)
function learn(g, u, xp) {
  u.xp += xp;
  while (u.lvl < LV.xp.length && u.xp >= LV.xp[u.lvl]) {
    u.lvl++;
    const hp = u.base * LV.mult[u.lvl - 1];
    u.hp = Math.min(hp, u.hp + (hp - u.maxHp) + LV.heal * hp); u.maxHp = hp;
    g.events.push({ type: 'level', x: u.x, y: u.y, team: u.team, lvl: u.lvl, id: u.id });
  }
}
// Hasar tek yerden geçer: ordu güçleri ve tecrübe burada işlenir. src: vuran birim (kule/yetenekte null)
function hurt(g, foe, dmg, src) {
  if (foe.hp <= 0) return 0;
  if (foe.kalkan > 0) dmg *= S.kalkan.takenMult;
  const dealt = Math.min(foe.hp, dmg), worth = dealt / foe.maxHp * CFG.types[foe.type].slots;
  foe.hp -= dmg; foe.calm = 0;
  if (foe.lvl >= 3 && foe.hp > 0 && foe.hp < 0.3 * foe.maxHp && !foe.warned) { foe.warned = true; g.events.push({ type: 'vet', x: foe.x, y: foe.y, team: foe.team, id: foe.id }); }
  if (foe.hp > 0) learn(g, foe, dealt / foe.maxHp * LV.wound); // yara alan da biraz öğrenir
  if (!src) return dealt;
  src.calm = 0; foe.by = src.team;
  if (src.ofke > 0) src.hp = Math.min(src.maxHp, src.hp + dealt * S.ofke.leech);
  learn(g, src, worth + (foe.hp <= 0 ? (foe.type === 'dev' ? 3 : 1) : 0)); // her vuruş kazandırır, öldürmek en çok
  return dealt;
}

// Bu noktayı almak kaç saniye sürer (şimdiki sahibine göre)
export const captureTime = p => (p.base ? CFG.capture.base : p.kind === 'saray' ? CFG.capture.saray[p.owner >= 0 ? 1 : 0] : p.owner >= 0 ? CFG.capture.owned : CFG.capture.neutral);

function basePoint(g, t) { return g.points.find(p => p.base && p.team === t); }

export function spawnUnit(g, t, type, x, y) {
  const hp = CFG.types[type].hp * buff(g, t);
  const u = { id: g.nextId++, team: t, type, x, y, hp, maxHp: hp, tx: null, ty: null, mode: 'attack', hold: false, stance: g.teams[t].human ? 'sal' : '', post: null, away: false, retreat: false, focus: 0, lvl: 1, xp: 0, base: hp, calm: 0, warned: false, mehter: 0, kalkan: 0, kum: 0, ofke: 0, cd: 0, atk: 0, moving: false, fx: 0, fy: 0 };
  g.units.push(u);
  return u;
}

function spawn(g, t, k = 0, type = g.teams[t].prod) {
  const b = basePoint(g, t);
  const a = k * 2.1;
  spawnUnit(g, t, type, b.x + Math.cos(a) * 1.2, b.y + Math.sin(a) * 1.2);
  g.events.push({ type: 'spawn', x: b.x, y: b.y, team: t, unit: type });
}

// Asker modu (yalnızca insan oyuncuların askerlerinde; yapay zekanınki '' kalır, kararı kendisi verir):
//   'sal' saldırı: dururken görüşüne giren düşmanın peşine düşer, görüşünden çıkana dek bırakmaz
//   'sav' savunma: durduğu yeri (post) bekler; oranın görüş alanına giren düşmana gider, iş bitince geri döner
export function commandStance(g, ids, stance) {
  if (stance !== 'sal' && stance !== 'sav') return false;
  for (const u of g.units) if (ids.includes(u.id)) { u.stance = stance; u.post = null; u.away = false; if (!u.retreat) u.hold = false; }
  return true;
}
const guardRadius = u => Math.max(CFG.sight, CFG.types[u.type].vision);

// Komut kipleri:
//   'attack' (varsayılan): yolda gördüğü düşmana saldırır, bitince yoluna devam eder
//   'move': düşmanı yok sayıp gider; varınca mevzi tutar (menzildekine vurur, kovalayıp geri dönmez)
export function commandMove(g, ids, x, y, mode = 'attack') {
  const set = new Set(ids);
  const us = g.units.filter(u => set.has(u.id));
  us.forEach((u, i) => { // hedef çevresinde dağıt
    u.mode = mode; u.hold = false; u.retreat = false; u.focus = 0; u.form = 0; u.post = null; u.away = false; u.flee = null;
    const a = i * 2.4, r = Math.sqrt(i) * 0.45;
    const p = g.field.clamp(x + Math.cos(a) * r, y + Math.sin(a) * r, 0.5); u.tx = p.x; u.ty = p.y;
  });
}

// Oyuncunun "oraya git" emri. Dövüşen asker savaşı hemen bırakıp gider; yakında düşman varken ondan uzağa gönderilen de öyle.
// Ötekiler yolda düşman görürse savaşır; savaştan ayrılanlar da peşlerindeki düşmandan kurtulunca yeniden öyle olur.
export function commandGo(g, ids, x, y) {
  const set = new Set(ids), direct = new Set();
  for (const u of g.units) {
    if (!set.has(u.id)) continue;
    let foe = null, fd = CFG.sight + 0.5;
    for (const v of g.units) if (!friend(g, v.team, u.team)) { const d = Math.hypot(v.x - u.x, v.y - u.y); if (d < fd) { fd = d; foe = v; } }
    if (!foe) continue;
    const L = Math.hypot(x - u.x, y - u.y) || 1, toward = ((x - u.x) * (foe.x - u.x) + (y - u.y) * (foe.y - u.y)) / (L * (fd || 1));
    if (fd <= CFG.types[u.type].range + 0.6 || toward < 0.3) direct.add(u.id);
  }
  commandMove(g, ids, x, y, 'attack');
  lineUp(g, g.units.filter(u => set.has(u.id)), x, y);
  for (const u of g.units) if (direct.has(u.id)) { u.mode = 'move'; u.flee = g.units.filter(v => !friend(g, v.team, u.team) && Math.hypot(v.x - u.x, v.y - u.y) < CFG.sight + 1.5).map(v => v.id); }
}

// Sıra düzeni: gidiş yönüne göre önde kalkanlılar, sonra devler, kılıçlılar, en arkada okçular. Düzenin ortası hedefe oturur.
function lineUp(g, us, x, y) {
  if (us.length < 2) return;
  const F = CFG.formation, cx = us.reduce((s, u) => s + u.x, 0) / us.length, cy = us.reduce((s, u) => s + u.y, 0) / us.length;
  let dx = x - cx, dy = y - cy; const L = Math.hypot(dx, dy); if (L < 0.01) { dx = 1; dy = 0; } else { dx /= L; dy /= L; }
  const side = u => (u.x - cx) * -dy + (u.y - cy) * dx, rows = []; // herkes bulunduğu yana yakın yere geçer, yollar çaprazlaşmaz
  for (const type of F.order) { const t = us.filter(u => u.type === type); while (t.length) rows.push(t.splice(0, F.row)); }
  const depth = rows.map((r, i) => (i ? F.depth + (r[0].type === 'dev' || rows[i - 1][0].type === 'dev' ? 0.3 : 0) : 0));
  let back = -depth.reduce((a, b) => a + b, 0) / 2; const slots = [];
  rows.forEach((r, i) => {
    back += depth[i]; const gap = r[0].type === 'dev' ? F.devGap : F.gap;
    r.sort((a, b) => side(a) - side(b)).forEach((u, k) => { const s = (k - (r.length - 1) / 2) * gap; slots.push([u, x - dx * back - dy * s, y - dy * back + dx * s]); });
  });
  // harita kenarında düzen bozulmasın: bütünüyle içeri kaydırılır
  let sx = 0, sy = 0; for (let k = 0; k < 4; k++) for (const e of g.field.edges) { const over = Math.max(...slots.map(s => e.nx * (s[1] + sx) + e.ny * (s[2] + sy))) - e.d + 0.5; if (over > 1e-9) { sx -= e.nx * over; sy -= e.ny * over; } }
  g.forms = (g.forms || 0) + 1;
  for (const [u, tx, ty] of slots) { const p = g.field.clamp(tx + sx, ty + sy, 0.4); u.tx = p.x; u.ty = p.y; u.form = g.forms; }
}

// Hedef seç: birimler o düşman ölene (ya da çok uzaklaşana) kadar yalnızca ona saldırır
export function commandAttack(g, ids, targetId) {
  const foe = g.units.find(v => v.id === targetId);
  if (!foe) return false;
  const posts = new Map(g.units.filter(u => u.stance === 'sav' && u.post && u.tx === null && ids.includes(u.id) && Math.hypot(u.x - foe.x, u.y - foe.y) < 9).map(u => [u, u.post]));
  commandMove(g, ids, foe.x, foe.y, 'attack');
  for (const [u, post] of posts) { u.tx = u.ty = null; u.post = post; u.away = true; } // nöbetçi hedefini vurup yerine döner
  for (const u of g.units) if (ids.includes(u.id) && !friend(g, u.team, foe.team)) u.focus = targetId;
  return true;
}

// Alan yeteneğinin toplam etkisinin `share` kadarı (şifa ya da canın yüzdesi kadar hasar)
function zoneHit(g, u, K, share) {
  if (!share || u.hp <= 0) return;
  if (K.heal) u.hp = Math.min(u.maxHp, u.hp + K.heal * share * u.maxHp);
  else hurt(g, u, (u.type === 'dev' ? K.dmgDev : K.dmg) * share * u.maxHp, null);
}

// Özel yetenek: alana etki eder. Başarılıysa true (bekleme yoksa ve takım hayattaysa).
export function castSkill(g, team, id, x, y) {
  const K = CFG.skills[id], tm = g.teams[team];
  if (!K || !tm || !tm.alive || !(id in tm.skills) || tm.skills[id] > 0 || g.winner !== -1) return false;
  ({ x, y } = g.field.clamp(x, y));
  const inArea = u => Math.hypot(u.x - x, u.y - y) <= K.radius;
  for (const u of g.units) {
    if (!inArea(u) || friend(g, u.team, team) === !!(K.foe || K.dmg)) continue; // dost gücü dostlara, düşman gücü düşmanlara
    if (K.over) zoneHit(g, u, K, K.burst || 0); else u[id] = K.dur; // ordu gücü: birimin üstünde süreli etki
  }
  if (K.over) g.zones.push({ id, x, y, team, left: K.over });
  tm.skills[id] = K.cd;
  g.events.push({ type: 'skill', skill: id, x, y, team, r: K.radius, over: K.over || 0 });
  return true;
}

// Geri çekil: her birim savaşı bırakıp en yakın kendi noktasına (home: yalnızca ana üsse) savaşmadan, 1,25 hızla koşar,
// varınca mevzi tutar (kovalamaz). Yeni bir emir verilene kadar orada bekler.
export function commandRetreat(g, ids, home = false) {
  const set = new Set(ids), mine = g.units.filter(u => set.has(u.id));
  if (!mine.length) return false;
  const team = mine[0].team;
  const homes = g.points.filter(p => p.owner === team && (!home || (p.base && p.team === team)));
  if (!homes.length) return false;
  const groups = new Map(); // aynı eve gidenler birlikte dağıtılsın
  for (const u of mine) {
    let best = homes[0], bd = Infinity;
    for (const h of homes) { const d = Math.hypot(h.x - u.x, h.y - u.y); if (d < bd) { bd = d; best = h; } }
    (groups.get(best.id) || groups.set(best.id, []).get(best.id)).push(u.id);
  }
  for (const [pid, uids] of groups) {
    const h = g.points[pid];
    commandMove(g, uids, h.x, h.y, 'move');
    for (const u of g.units) if (uids.includes(u.id)) u.retreat = true;
  }
  return true;
}

// Üretimde sıradaki birime kalan süre: { left (sn), total (sn), full (kapasite dolu) }
export function spawnProgress(g, t) {
  const tm = g.teams[t], total = spawnInterval(g, t) * CFG.types[tm.prod].cost;
  return { left: Math.max(0, total - Math.max(0, tm.spawnT)), total, full: !!prodBlock(g, t, tm.prod), block: prodBlock(g, t, tm.prod) };
}

// Dur: hedefi iptal eder ve mevzi tutar (yalnızca menzildeki düşmana vurur, kovalamaz)
export function commandStop(g, ids) {
  const set = new Set(ids);
  for (const u of g.units) if (set.has(u.id)) { u.tx = u.ty = null; u.hold = true; u.retreat = false; u.focus = 0; u.form = 0; }
}

// Akın dalgaları: her rakip kaleden belirli aralıkla, giderek kalabalıklaşan bir birlik oyuncunun kalesine yürür (yapay zeka bunları yönetmez)
function raid(g, G) {
  const A = G.akin, k = G.dalga || 0; if (g.t < A.ilk + k * A.ara) return; G.dalga = k + 1;
  const b = basePoint(g, 0), sides = [1, 2, 3].filter(t => g.teams[t].alive); if (!sides.length) return;
  for (const t of sides) for (let n = 0; n < Math.floor(A.n + k * A.artis); n++) { const s = basePoint(g, t), u = spawnUnit(g, t, ['piyon', 'zirh', 'okcu'][(n + k) % 3], s.x + Math.cos(n * 2.1) * 1.3, s.y + Math.sin(n * 2.1) * 1.3); u.akin = true; u.tx = b.x; u.ty = b.y; }
  g.events.push({ type: 'akin', x: b.x, y: b.y, team: 0, n: k + 1 });
}

export function step(g, dt) {
  if (g.winner !== -1) return;
  g.t += dt;
  if (g.goal && g.goal.tip === 'dayan' && g.t >= g.goal.sure) { g.winner = 0; return; }
  if (g.goal && g.goal.akin) raid(g, g.goal);
  if (g.goal && g.goal.tip === 'reis' && !g.units.some(u => u.id === g.goal.id && u.hp > 0)) { g.winner = 0; return; }
  for (const tm of g.teams) if (tm.alive) for (const k in tm.skills) tm.skills[k] = Math.max(0, tm.skills[k] - dt);

  // üretim
  for (const tm of g.teams) {
    if (!tm.alive) continue;
    if ((tm.prod === 'dev') !== tm.onDev) { // devden vazgeçince ilerlemesi silinmez, dönünce kaldığı yerden sürer
      tm.onDev = tm.prod === 'dev';
      if (tm.onDev) tm.spawnT = Math.max(tm.spawnT, tm.devT); else { tm.devT = tm.spawnT; tm.spawnT = Math.min(tm.spawnT, 0); }
    }
    const block = prodBlock(g, tm.id, tm.prod);
    if (block) { // yer yoksa sayaç bekler; dev şartı sağlanmıyorsa önceki türe dönülür
      if (block !== 'dolu') tm.prod = tm.lastProd; else tm.spawnT = Math.min(tm.spawnT, spawnInterval(g, tm.id) * 0.5);
      continue;
    }
    if (tm.prod !== 'dev') tm.lastProd = tm.prod;
    tm.spawnT += dt;
    if (tm.spawnT >= spawnInterval(g, tm.id) * CFG.types[tm.prod].cost) {
      tm.spawnT = 0; spawn(g, tm.id, g.nextId);
      if (tm.prod === 'dev') { tm.prod = tm.lastProd; tm.onDev = false; tm.devT = 0; }
    }
  }

  // yerde süren şifa ve ok yağmuru
  for (const z of g.zones) {
    const K = S[z.id], s = Math.min(dt, z.left) / K.over * (1 - (K.burst || 0)); z.left -= dt;
    for (const u of g.units) if (friend(g, u.team, z.team) === !!K.heal && Math.hypot(u.x - z.x, u.y - z.y) <= K.radius) zoneHit(g, u, K, s);
  }
  g.zones = g.zones.filter(z => z.left > 1e-6);

  // birlikte yürüyenler: öndekiler geridekini bekler. Dövüşen, savaştan kaçan ve çok geride kalan beklenmez.
  const left = new Map();
  for (const u of g.units) if (u.form && u.tx !== null && u.mode === 'attack' && !u.busy) (left.get(u.form) || left.set(u.form, []).get(u.form)).push(Math.hypot(u.tx - u.x, u.ty - u.y));
  for (const [f, d] of left) { const near = Math.min(...d) + CFG.formation.far; left.set(f, Math.max(...d.filter(v => v <= near))); }

  // savaş ve hareket
  for (const u of g.units) {
    if (u.hp <= 0) continue; // bu adımda öldü
    const slowed = u.kum > 0; for (const k of ['mehter', 'kalkan', 'kum', 'ofke']) if (u[k] > 0) u[k] = Math.max(0, u[k] - dt);
    u.cd = Math.max(0, u.cd - dt * (slowed ? S.kum.atkMult : 1)); u.calm += dt;
    u.atk = Math.max(0, u.atk - dt);
    u.moving = false;
    const idle = u.stance && u.tx === null, reach = idle ? guardRadius(u) : CFG.sight; // boşta duran askerin modu geçerlidir
    const guard = idle && u.stance === 'sav'; if (guard && !u.post) u.post = { x: u.x, y: u.y };
    let foe = null, fd = Infinity;
    for (const v of g.units) {
      if (v.hp <= 0 || friend(g, v.team, u.team)) continue;
      const d = Math.hypot(v.x - u.x, v.y - u.y);
      if (v.id === u.focus && d < 9) { fd = d; foe = v; break; } // seçilmiş hedef
      if (guard && d > CFG.types[u.type].range && Math.hypot(v.x - u.post.x, v.y - u.post.y) > reach) continue; // nöbet yerinden uzaktakini kovalamaz
      if (d < fd) { fd = d; foe = v; }
    }
    if (u.focus && (!foe || foe.id !== u.focus)) u.focus = 0;
    const U = CFG.types[u.type], range = slowed && U.range > 2 ? U.range * S.kum.rangeMult : U.range;
    if (u.flee && !g.units.some(v => u.flee.includes(v.id) && v.hp > 0 && Math.hypot(v.x - u.x, v.y - u.y) <= CFG.sight + 0.5)) { u.flee = null; if (u.mode === 'move') u.mode = 'attack'; } // bıraktığı savaş geride kaldı: önüne çıkanla yine savaşır
    const marching = u.tx !== null && u.mode === 'move'; // koşarken savaşmaz
    u.busy = !marching && !!foe && (fd <= range || fd <= reach);
    if (!marching && foe && fd <= range) {
      u.fx = (foe.x - u.x) / (fd || 1); u.fy = (foe.y - u.y) / (fd || 1);
      if (u.cd === 0) {
        const dmg = U.dmg * buff(g, u.team) * LV.mult[u.lvl - 1] * (u.mehter > 0 ? S.mehter.dmgMult : 1);
        if (U.splash) for (const v of g.units) if (v !== foe && v.hp > 0 && !friend(g, v.team, u.team) && Math.hypot(v.x - foe.x, v.y - foe.y) <= U.splash) hurt(g, v, dmg * U.splashMult, u);
        const k = mult(u.type, foe.type), d = hurt(g, foe, dmg * k, u); u.cd = U.cooldown; u.atk = 0.25;
        g.events.push({ type: 'hit', x: foe.x, y: foe.y, team: u.team, unit: u.type, id: foe.id, ft: foe.team, d: Math.round(d), k: k > 1 ? 1 : 0, from: U.range > 2 ? { x: u.x, y: u.y, unit: true } : null });
      }
      continue; // dövüşürken yerinde durur
    }
    let gx = null, gy = null, chase = false;
    if (!marching && foe && (fd <= reach || guard || u.focus) && !(u.hold && u.tx === null && !guard)) { gx = foe.x; gy = foe.y; chase = true; if (guard) u.away = true; } // yakındaki düşmanı kovala
    else if (u.tx !== null) { gx = u.tx; gy = u.ty; }
    else if (guard) {
      const d = Math.hypot(u.post.x - u.x, u.post.y - u.y);
      // yerine vardı ya da yerinde başka bir arkadaşı duruyor: nöbet yeri artık burası
      if (!u.away || d < 0.25 || (d < 1 && g.units.some(v => v !== u && v.team === u.team && !v.moving && Math.hypot(v.x - u.post.x, v.y - u.post.y) < 0.55))) { u.away = false; u.post = { x: u.x, y: u.y }; }
      else { gx = u.post.x; gy = u.post.y; chase = true; }
    }
    if (gx !== null) {
      const dx = gx - u.x, dy = gy - u.y, d = Math.hypot(dx, dy);
      if (d < 0.1) { if (!chase) { u.tx = u.ty = null; if (u.mode === 'move' && (!u.stance || u.retreat)) u.hold = true; u.mode = 'attack'; u.retreat = false; u.form = 0; } }
      else {
        const pace = !chase && u.form && u.mode === 'attack' && left.has(u.form) ? Math.min(1, Math.max(0.05, 1 - (left.get(u.form) - d) * 1.6)) : 1;
        const s = Math.min(d, U.speed * (slowed ? S.kum.speedMult : 1) * (u.retreat ? CFG.retreatSpeed : 1) * pace * dt); u.x += dx / d * s; u.y += dy / d * s; u.moving = true; u.fx = dx / d; u.fy = dy / d; }
    }
  }
  // ayrışma (üst üste binmesinler)
  for (let i = 0; i < g.units.length; i++) for (let j = i + 1; j < g.units.length; j++) {
    const a = g.units[i], b = g.units[j];
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    const near = (a.type === 'dev' || b.type === 'dev' ? 0.8 : 0.5) * (a.form && a.form === b.form && a.moving && b.moving ? 0.35 : 1); // sıraya girerken aradan geçebilirler
    if (d > 0 && d < near) { const p = (near - d) / 2 / d; a.x -= dx * p; a.y -= dy * p; b.x += dx * p; b.y += dy * p; }
  }
  for (const u of g.units) { let p = g.field.clamp(u.x, u.y); u.x = p.x; u.y = p.y; if (u.tx !== null) { p = g.field.clamp(u.tx, u.ty); u.tx = p.x; u.ty = p.y; } } // harita dışına itilmesin
  // kuleler: sahibi olan takımın birimi dışındaki en yakın düşmana ateş eder
  for (const p of g.points) {
    if (!(p.kind === 'kule' || (p.kind === 'ana' && CFG.baseTower)) || p.owner < 0) continue;
    p.cd = Math.max(0, p.cd - dt);
    if (p.cd > 0) continue;
    let foe = null, fd = CFG.tower.range;
    for (const v of g.units) { if (v.hp <= 0 || friend(g, v.team, p.owner)) continue; const d = Math.hypot(v.x - p.x, v.y - p.y); if (d < fd) { fd = d; foe = v; } }
    if (foe) { const d = hurt(g, foe, CFG.tower.dmg * buff(g, p.owner), null); p.cd = CFG.tower.cooldown; g.events.push({ type: 'hit', x: foe.x, y: foe.y, team: p.owner, id: foe.id, ft: foe.team, d: Math.round(d), from: { x: p.x, y: p.y } }); }
  }
  for (const u of g.units) if (u.hp <= 0) g.events.push({ type: 'death', x: u.x, y: u.y, team: u.team, unit: u.type, lvl: u.lvl, dir: u.fx < u.fy ? -1 : 1, by: u.by ?? -1 });
  g.units = g.units.filter(u => u.hp > 0);
  // dinlenme: çatışmadan uzak kalan yaralılar kendi noktalarında iyileşir
  for (const u of g.units) {
    u.resting = u.hp < u.maxHp && u.calm > CFG.rest.calm && !u.moving && g.points.some(p => friend(g, p.owner, u.team) && Math.hypot(p.x - u.x, p.y - u.y) <= CFG.rest.radius);
    if (u.resting) u.hp = Math.min(u.maxHp, u.hp + u.maxHp * CFG.rest.rate * dt);
    if (u.warned && u.hp > 0.6 * u.maxHp) u.warned = false;
  }

  // nokta ele geçirme: tek taraf bekliyorsa ilerler, çekişme varsa durur; sahibi ya da kimse yoksa geri söner
  for (const p of g.points) {
    const n = new Map(); // başında kimden kaç asker var
    for (const u of g.units) if (Math.hypot(u.x - p.x, u.y - p.y) <= CFG.capture.radius) n.set(u.team, (n.get(u.team) || 0) + 1);
    const ts = [...n.keys()]; if (ts.some(t => !friend(g, t, ts[0]))) continue;
    const t = !ts.length ? -1 : n.has(p.capTeam) ? p.capTeam : ts.sort((a, b) => n.get(b) - n.get(a))[0]; // ortaklar birlikte bekliyorsa bina, almaya başlayanın olur
    if (t < 0 || friend(g, t, p.owner)) { p.prog = Math.max(0, p.prog - dt / (t < 0 ? CFG.capture.decay : CFG.capture.rescue)); if (!p.prog) p.capTeam = -1; continue; }
    if (p.capTeam !== t) { if (!friend(g, p.capTeam, t)) p.prog = 0; p.capTeam = t; } // ortağının başladığı işi sürdürür
    p.prog += dt / captureTime(p);
    if (p.prog >= 1) {
      const prev = p.owner;
      p.owner = t; p.prog = 0; p.capTeam = -1;
      g.events.push({ type: 'capture', x: p.x, y: p.y, team: t, kind: p.kind, big: p.base || p.kind === 'saray' ? 1 : 0 });
      if (p.base && prev >= 0) eliminate(g, prev);
    }
  }
}

// Geçici kural: ana noktası düşen takım elenir. Ayakta kalanların hepsi aynı taraftaysa o taraf kazanır.
function eliminate(g, t) {
  g.teams[t].alive = false;
  g.units = g.units.filter(u => u.team !== t);
  for (const p of g.points) if (p.owner === t) p.owner = -1;
  const alive = g.teams.filter(x => x.alive);
  if (alive.length && alive.every(x => friend(g, x.id, alive[0].id))) g.winner = alive[0].id;
  if (t === 0 && !g.multi) g.winner = -2; // oyuncu elendi (kayıp); çevrimiçi oyunda kalanlar sürdürür
}
