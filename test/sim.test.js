import assert from 'node:assert/strict';
import { createGame, step, commandMove, commandStop, commandRetreat, commandAttack, prodBlock, unitCount, spawnProgress, castSkill, ownedCount, capacity, spawnUnit } from '../src/sim.js';
import { createAI, stepAI, DIFFICULTY } from '../src/ai.js';
import { CFG } from '../src/config.js';
import { createVision, updateVision, isVisible, isSeen } from '../src/vision.js';

const g = createGame();
assert.equal(g.points.filter(p => p.base).length, 4);
assert.equal(g.units.length, 8, 'herkes 2 askerle başlar');
assert.equal(ownedCount(g, 0), 1);

// Nokta ele geçirme + kapasite artışı
const target = g.points.find(p => p.owner === -1 && Math.hypot(p.x - g.points[0].x, p.y - g.points[0].y) < 4);
const mine = g.units.filter(u => u.team === 0).map(u => u.id);
commandMove(g, mine, target.x, target.y);
const cap0 = capacity(g, 0);
for (let i = 0; i < 400 && target.owner !== 0; i++) step(g, 0.05);
assert.equal(target.owner, 0, 'nokta ele geçirilmeli');
assert.ok(capacity(g, 0) > cap0, 'kapasite artmalı');

// Tür karşıtlığı: 1'e 1 düello (taş-kağıt-makas)
function duel(a, b) {
  const d = createGame(); d.units = []; d.teams.forEach(t => { t.spawnT = -1e9; }); d.points.forEach(p => { if (!p.base) p.owner = -1; });
  spawnUnit(d, 0, a, 8, 12); spawnUnit(d, 1, b, 12, 12);
  for (let i = 0; i < 20 * 60 && d.units.length > 1; i++) step(d, 0.05);
  return d.units.length === 1 ? d.units[0].type : 'berabere';
}
assert.equal(duel('piyon', 'okcu'), 'piyon');
assert.equal(duel('okcu', 'zirh'), 'okcu');
assert.equal(duel('zirh', 'piyon'), 'zirh');

// Komutlar: 'move' savaşmaz (geri çekilme), 'attack' vurur, 'Dur' kovalamaz
function arena() { const d = createGame(); d.units = []; d.teams.forEach(t => { t.spawnT = -1e9; }); return d; }
{
  const d = arena(); const a = spawnUnit(d, 0, 'piyon', 5, 12), e = spawnUnit(d, 1, 'piyon', 5.8, 12);
  commandMove(d, [a.id], 15, 12, 'move');
  for (let i = 0; i < 10; i++) step(d, 0.05);
  assert.equal(e.hp, e.maxHp, 'koşan birim vurmamalı'); assert.ok(a.x > 5.5, 'koşan birim ilerlemeli');
}
{
  const d = arena(); const a = spawnUnit(d, 0, 'piyon', 5, 12), e = spawnUnit(d, 1, 'piyon', 5.8, 12);
  commandMove(d, [a.id], 15, 12, 'attack');
  for (let i = 0; i < 10; i++) step(d, 0.05);
  assert.ok(e.hp < e.maxHp, 'saldır kipinde birim vurmalı');
}
{
  const d = arena(); const a = spawnUnit(d, 0, 'piyon', 5, 12); const e = spawnUnit(d, 1, 'piyon', 8, 12);
  commandStop(d, [a.id]); const x0 = a.x;
  for (let i = 0; i < 10; i++) { step(d, 0.05); e.x = 8; } // düşmanı menzil dışında sabit tut
  assert.equal(a.x, x0, 'dur komutundaki birim kovalamamalı');
  const b = spawnUnit(d, 0, 'piyon', 5, 14); const x1 = b.x, y1 = b.y;
  spawnUnit(d, 1, 'piyon', 8, 14);
  for (let i = 0; i < 10; i++) step(d, 0.05);
  assert.ok(Math.hypot(b.x - x1, b.y - y1) > 0.5, 'boştaki birim yakındaki düşmanı kovalar');
}

// Kule: yakındaki düşmana ateş eder
const gt = createGame(); gt.units = []; gt.teams.forEach(t => { t.spawnT = -1e9; });
const tw = gt.points.find(p => p.kind === 'kule'); tw.owner = 0;
const victim = spawnUnit(gt, 1, 'piyon', tw.x + 2, tw.y);
for (let i = 0; i < 20 * 5; i++) step(gt, 0.05);
assert.ok(!gt.units.includes(victim) || victim.hp < victim.maxHp, 'kule hasar vermeli');

// Sis: kendi üssü görünür, rakip üssü görünmez; birim gidince görülmüş (seen) olur
const gv = createGame(), vv = createVision(); updateVision(vv, gv, 0);
const myBase = gv.points.find(p => p.base && p.team === 0), foeBase = gv.points.find(p => p.base && p.team === 2);
assert.ok(isVisible(vv, myBase.x, myBase.y), 'kendi üssü görünmeli');
assert.ok(!isVisible(vv, foeBase.x, foeBase.y) && !isSeen(vv, foeBase.x, foeBase.y), 'rakip üssü sis altında');
assert.equal(vv.known[foeBase.id], undefined);
const scout = gv.units.find(u => u.team === 0); scout.x = foeBase.x + 1; scout.y = foeBase.y + 1;
updateVision(vv, gv, 0);
assert.ok(isVisible(vv, foeBase.x, foeBase.y) && vv.known[foeBase.id] === 2, 'keşif yapınca görünür ve bilinir');
scout.x = myBase.x; scout.y = myBase.y; updateVision(vv, gv, 0);
assert.ok(!isVisible(vv, foeBase.x, foeBase.y) && isSeen(vv, foeBase.x, foeBase.y), 'uzaklaşınca görülmüş ama görünmez');

// Yapay zeka: sisle sınırlı (omniscient değil) ve her zorlukta çalışır
{
  const ga = createGame(), ai = createAI(1, 'zor');
  stepAI(ga, ai, 0.05);
  const fb = ga.points.find(p => p.base && p.team === 3);
  assert.ok(!isVisible(ai.vision, fb.x, fb.y) && !isSeen(ai.vision, fb.x, fb.y), 'yapay zeka tüm haritayı görmemeli');
  for (const d of Object.keys(DIFFICULTY)) {
    const gb = createGame(), a = [0, 1, 2, 3].map(t => createAI(t, d));
    for (let i = 0; i < 20 * 120; i++) { a.forEach(x => stepAI(gb, x, 0.05)); step(gb, 0.05); gb.events.length = 0; }
    assert.ok(gb.units.length > 0, d + ' çökmemeli');
  }
}

// Yapay zeka ile uzun koşu: çökmemeli, kapasite aşılmamalı
const g2 = createGame();
const ais = [0, 1, 2, 3].map(t => createAI(t));
for (let i = 0; i < 20 * 600; i++) { ais.forEach(a => stepAI(g2, a, 0.05)); step(g2, 0.05); if (g2.events.length > 400) g2.events.splice(0, 200); }
for (const t of g2.teams) assert.ok(unitCount(g2, t.id) <= CFG.economy.capMax, 'hiçbir takım asker sınırını aşamaz');
console.log('ok; kazanan:', g2.winner, 'sahip olunan:', [0, 1, 2, 3].map(t => ownedCount(g2, t)));

// Harita üretimi: tekrarlanabilir, adil (herkesin payı birebir aynı), geçerli. Alan 2 kişide dikdörtgen, 3 kişide üçgen, 4 kişide kare.
import { buildPoints } from '../src/mapgen.js';
import { fieldOf } from '../src/alan.js';
for (const k of [2, 3, 4]) for (const seed of [0, 11, 23, 37, 42, 77, 123, 999, 31337]) {
  const F = fieldOf(k), seats = [0, 1, 2, 3].slice(0, k), a = buildPoints(seed, seats), b = buildPoints(seed, seats), at = `${k} kişi, seed ${seed}`;
  assert.deepEqual(a.map(p => [p.x, p.y, p.kind]), b.map(p => [p.x, p.y, p.kind]), 'aynı seed aynı harita');
  const profile = t => {
    const base = a.find(p => p.base && p.team === t);
    return a.filter(p => p !== base).map(p => [Math.round(Math.hypot(p.x - base.x, p.y - base.y) * 1000), p.kind]).sort((x, y) => x[0] - y[0] || (x[1] < y[1] ? -1 : 1));
  };
  for (let t = 1; t < k; t++) profile(t).forEach((q, i) => { const w = profile(0)[i]; assert.ok(Math.abs(q[0] - w[0]) <= 2, `${at}: takım ${t} adil değil`); });
  for (const p of a) assert.ok(F.depth(p.x, p.y) >= 1.49, `${at}: bina kenarda`);
  for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) assert.ok(Math.hypot(a[i].x - a[j].x, a[i].y - a[j].y) >= 2.7, `${at}: noktalar çok yakın`);
  const kinds = a.map(p => p.kind);
  for (const [q, n] of Object.entries({ ana: k, eko: k === 2 ? 6 : 2 * k, demirci: k, kule: k, kisla: k, saray: 1 })) assert.equal(kinds.filter(x => x === q).length, n, `${at}: ${q} sayısı`);
  // ortası boş kalmaz: saray tam merkezde, her kışla iki komşu kalenin arasında (hiçbirinin yanı başında değil) ve kaleden çok ortaya yakın
  const palace = a.find(p => p.kind === 'saray'), bases = a.filter(p => p.base), to = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
  assert.ok(palace.x === F.c.x && palace.y === F.c.y);
  for (const p of a) if (p.kind === 'kisla') { const d = bases.map(b => to(p, b)).sort((x, y) => x - y); assert.ok(d[1] - d[0] < 2.2 && d[0] > 7 && to(p, palace) < d[0], `${at}: kışla çekişmeli yerde değil ${d}`); }
  // ilk takım ekranın en solunda (ekranda sağ = i - j), rakipler ondan uzakta ve birbirine eşit uzaklıkta
  const sx = p => p.x - p.y, me = bases.find(p => p.team === 0); assert.ok(bases.every(p => p === me || sx(p) > sx(me) + 5), `${at}: oyuncu solda değil`);
  if (k === 3) { const d = [0, 1, 2].map(i => to(bases[i], bases[(i + 1) % 3])); assert.ok(Math.max(...d) - Math.min(...d) < 1e-6, 'üçgende kaleler eşit uzaklıkta'); }
  // çevrimiçi: köşeler karışabilir, harita aynı kalır
  const yer = seats.map((_, i) => (i + 1) % k), c = buildPoints(seed, seats, yer), own = c.find(p => p.base && p.team === 0), other = a.find(p => p.base && p.team === 1); assert.ok(own.x === other.x && own.y === other.y);
  assert.deepEqual(c.map(p => [p.x, p.y, p.kind]), a.map(p => [p.x, p.y, p.kind])); assert.deepEqual(c.filter(p => p.base).map(p => p.team).sort(), seats);
  for (const bad of [[0], [0, 0, 1, 1], ['x'], 5, seats.map(() => 9)]) assert.deepEqual(buildPoints(seed, seats, bad), a, 'bozuk köşe sırası yok sayılır');
}
{ // alanın dışına gönderilen kenarda durur; asker hiçbir biçimde dışarı taşmaz
  const { commandGo } = await import('../src/sim.js');
  for (const seats of [[0, 2], [0, 1, 3], [0, 1, 2, 3]]) {
    const f = createGame({ seats }), F = f.field; f.units = []; f.teams.forEach(t => { t.spawnT = -1e9; }); f.points = f.points.filter(p => p.base);
    for (let i = 0; i < 9; i++) spawnUnit(f, 0, ['piyon', 'okcu', 'zirh'][i % 3], F.c.x + i * 0.3, F.c.y);
    for (const [x, y] of [[-20, 5], [60, 60], [F.c.x, -30], [F.n, F.n], [0, F.n]]) {
      commandGo(f, f.units.map(u => u.id), x, y); assert.ok(f.units.every(u => F.depth(u.tx, u.ty) > 0.35), 'hedef alanın içinde');
      for (let i = 0; i < 20 * 5; i++) step(f, 0.05); assert.ok(f.units.every(u => F.depth(u.x, u.y) > -1e-9), 'asker alanın içinde');
    }
  }
}
assert.notDeepEqual(buildPoints(11).map(p => [p.x, p.y]), buildPoints(23).map(p => [p.x, p.y]), 'farklı seed farklı harita');

// Takım sayısı: 1'e 1'de rakip elenince oyuncu kazanır
{
  const g1 = createGame({ seed: 11, seats: [0, 2] });
  assert.equal(g1.points.filter(p => p.base).length, 2);
  assert.equal(g1.units.length, 4);
  assert.equal(g1.teams.filter(t => t.alive).length, 2);
  const foe = g1.points.find(p => p.base && p.team === 2);
  g1.units = []; for (let k = 0; k < 3; k++) spawnUnit(g1, 0, 'piyon', foe.x + 0.3 * k, foe.y);
  for (let i = 0; i < 20 * 20 && g1.winner === -1; i++) step(g1, 0.05);
  assert.equal(g1.winner, 0, 'rakibin ana noktası alınınca oyuncu kazanır');
}
console.log('harita ve takım testleri tamam');

// Yapay zeka rastgele haritalarda ve eksik takımlarla çalışır
for (const [seed, seats] of [[11, [0, 2]], [23, [0, 1, 3]], [42, [0, 1, 2, 3]]]) {
  const g = createGame({ seed, seats }), ais = seats.map(t => createAI(t, 'normal'));
  for (let i = 0; i < 20 * 240; i++) { ais.forEach(a => stepAI(g, a, 0.05)); step(g, 0.05); g.events.length = 0; }
  assert.ok(g.points.some(p => p.owner >= 0 && !p.base) || g.winner !== -1, `seed ${seed}: yapay zeka hiç nokta almadı`);
}
console.log('rastgele harita yapay zeka testi tamam');

// Ana nokta kule gibi ateş eder (geri dönüş mekaniği)
{
  const g = createGame(); g.units = []; g.teams.forEach(t => { t.spawnT = -1e9; });
  const base = g.points.find(p => p.base && p.team === 1);
  const v = spawnUnit(g, 0, 'zirh', base.x + 3, base.y);
  for (let i = 0; i < 20 * 4; i++) { step(g, 0.05); v.x = base.x + 3; v.y = base.y; }
  assert.ok(v.hp < v.maxHp, 'ana nokta yakındaki düşmana ateş etmeli');
}
console.log('ana nokta kulesi testi tamam');

// Özel yetenekler: şifa %30, ok yağmuru 90 hasar; alan, bekleme ve takım kuralları
{
  const arena = () => { const d = createGame(); d.units = []; d.teams.forEach(t => { t.spawnT = -1e9; }); return d; };
  const warm = d => { for (let i = 0; i < 20 * 31; i++) { d.teams.forEach(t => { t.spawnT = -1e9; }); step(d, 0.05); } };
  const g = arena();
  assert.equal(castSkill(g, 0, 'sifa', 12, 12), false, 'başlangıç beklemesi: hemen kullanılamaz');
  warm(g);
  const near = spawnUnit(g, 0, 'piyon', 12, 12), far = spawnUnit(g, 0, 'piyon', 20, 20), foe = spawnUnit(g, 1, 'piyon', 12.5, 12);
  for (const u of [near, far, foe]) { u.maxHp = 100; u.hp = 40; }
  assert.equal(castSkill(g, 0, 'sifa', 12, 12), true, 'şifa kullanılabilir');
  const over = () => { for (let i = 0; i < 101; i++) { for (const u of g.units) { u.cd = 9; u.calm = 0; u.hold = true; u.tx = null; } g.points.forEach(p => { p.cd = 9; }); step(g, 0.05); } };
  const v0 = near.hp; assert.equal(v0, 40, 'şifa anında basmaz'); for (let i = 0; i < 50; i++) { near.cd = foe.cd = 9; near.calm = foe.calm = far.calm = 0; g.points.forEach(p => { p.cd = 9; }); step(g, 0.05); } assert.ok(Math.abs(near.hp - 55) < 1, `2,5 sn sonra yarısı (${near.hp})`); over();
  assert.equal(Math.round(near.hp), 70, 'şifa 5 sn sonunda en yüksek canın %30\'unu basar (40 -> 70)');
  assert.equal(far.hp, 40, 'alan dışındaki birlik iyileşmez'); assert.equal(foe.hp, 40, 'düşman iyileşmez');
  assert.equal(castSkill(g, 0, 'sifa', 12, 12), false, 'şifa bekleme süresinde');
  near.hp = 90; g.teams[0].skills.sifa = 0; castSkill(g, 0, 'sifa', 12, 12); over();
  assert.equal(near.hp, 100, 'şifa en yüksek canı aşmaz');
  // ok yağmuru: yalnızca düşman ve alan içi
  const friend = spawnUnit(g, 0, 'piyon', 12, 12.5); const farFoe = spawnUnit(g, 1, 'piyon', 22, 22); for (const u of [farFoe, friend, foe]) u.hp = u.maxHp = 100; const giant = spawnUnit(g, 1, 'dev', 12, 13.5), runner = spawnUnit(g, 1, 'okcu', 13, 12.5);
  assert.equal(castSkill(g, 0, 'yagmur', 12, 12), true);
  assert.ok(Math.abs(foe.hp - 90) < 0.01, 'ilk anda %10'); runner.x = runner.y = 20; over();
  assert.ok(Math.abs(foe.hp - 75) < 0.01, 'ok yağmuru alanda kalana 5 sn\'de %25'); assert.ok(Math.abs(giant.hp / giant.maxHp - 0.85) < 0.001, 'deve %15'); assert.ok(Math.abs(runner.hp / runner.maxHp - 0.9) < 0.001, 'alandan çıkan yalnızca ilk vuruşu alır'); assert.equal(g.zones.length, 0); assert.equal(friend.hp, 100, 'dostlara zarar vermez'); assert.equal(farFoe.hp, 100, 'alan dışına etkisi yok');
  // başka ordunun gücü kullanılamaz
  assert.equal(castSkill(g, 0, 'kum', 3, 3), false, 'takım yalnızca kendi ordusunun gücünü kullanır');
  // elenen takım kullanamaz
  g.teams[2].alive = false; assert.equal(castSkill(g, 2, 'sifa', 5, 5), false, 'elenen takım yetenek kullanamaz');
  // olaylar
  assert.ok(g.events.some(e => e.type === 'skill' && e.skill === 'sifa'), 'yetenek olayı üretilir');
}
console.log('yetenek testleri tamam');

// Yapay zeka yetenekleri: normal/zor kullanır, kolay kullanmaz
{
  const count = diff => { let n = 0; for (let k = 0; k < 6; k++) { const g = createGame({ seed: 1 + k * 7 }), ais = [0, 1, 2, 3].map(t => createAI(t, diff)); for (let i = 0; i < 20 * 300; i++) { ais.forEach(a => stepAI(g, a, 0.05)); step(g, 0.05); n += g.events.filter(e => e.type === 'skill').length; g.events.length = 0; } } return n; };
  const kolay = count('kolay'), normal = count('normal'), zor = count('zor');
  assert.equal(kolay, 0, 'kolay yapay zeka yetenek kullanmaz');
  assert.ok(normal > 0 && zor > 0, `normal (${normal}) ve zor (${zor}) yetenek kullanır`);
  console.log('yapay zeka yetenek kullanımı (6 oyun, 5 dk): kolay', kolay, 'normal', normal, 'zor', zor);
}

// Geri çekil: savaştaki birim savaşı bırakıp en yakın kendi noktasına koşar ve mevzi tutar
{
  const arena = () => { const d = createGame(); d.units = []; d.teams.forEach(t => { t.spawnT = -1e9; }); return d; };
  // karşılaştırma: saldır-hareket emri alan savaştaki birim yerinde dövüşmeye devam eder
  {
    const g = arena(); const a = spawnUnit(g, 0, 'piyon', 12, 12), e = spawnUnit(g, 1, 'zirh', 12.8, 12); e.hp = e.maxHp = 1400;
    commandMove(g, [a.id], 20, 3, 'attack');
    for (let i = 0; i < 20 * 2; i++) step(g, 0.05);
    assert.ok(e.hp < 1400, 'saldır-hareket emri alsa da savaştaki birim dövüşmeye devam eder (bilinçli)');
  }
  const g = arena(); const a = spawnUnit(g, 0, 'piyon', 12, 12), e = spawnUnit(g, 1, 'zirh', 12.8, 12); e.hp = e.maxHp = 1400;
  const base = g.points.find(p => p.base && p.team === 0);
  assert.equal(commandRetreat(g, [a.id]), true);
  const d0 = Math.hypot(a.x - e.x, a.y - e.y);
  for (let i = 0; i < 20 * 3; i++) step(g, 0.05);
  assert.equal(e.hp, 1400, 'çekilen birim savaşmaz (rakibe hasar vermez)');
  assert.ok(Math.hypot(a.x - e.x, a.y - e.y) > d0 + 1, 'çekilen birim rakipten uzaklaşır');
  assert.ok(a.hp > 0, 'zırhsız piyon birkaç vuruştan sonra kaçıp kurtulur');
  for (let i = 0; i < 20 * 15 && a.hp > 0 && !(a.hold && !a.retreat); i++) { step(g, 0.05); e.tx = e.ty = null; }
  assert.ok(Math.hypot(a.x - base.x, a.y - base.y) < 2.5 && a.hold && !a.retreat && a.tx === null, 'çekilen birim ana üsse varır ve mevzi tutar');
  // yeni emir bekleme durumunu bozar
  commandMove(g, [a.id], 15, 10, 'attack'); assert.ok(!a.hold && !a.retreat, 'yeni emir mevzi tutmayı ve çekilmeyi iptal eder');
  // en yakın kendi noktası: ele geçirilmiş bir nokta ana üsten daha yakınsa oraya gider
  const g2 = arena(); const tower = g2.points.find(p => p.kind === 'kule' && Math.hypot(p.x - 12, p.y - 12) < 9); tower.owner = 0;
  const b = spawnUnit(g2, 0, 'piyon', tower.x + 4, tower.y + 4);
  commandRetreat(g2, [b.id]); assert.ok(Math.abs(b.tx - tower.x) < 1.5 && Math.abs(b.ty - tower.y) < 1.5, 'en yakın kendi noktasına çekilir');
  // sahibi olmayan takım / boş liste
  assert.equal(commandRetreat(g2, []), false);
}
// üretim ilerlemesi
{
  const g = createGame(); g.units = []; const t0 = spawnProgress(g, 0);
  assert.ok(t0.total > 0 && t0.left <= t0.total && !t0.full);
  g.teams[0].spawnT = 2; const t1 = spawnProgress(g, 0);
  assert.ok(Math.abs((t0.total - 2) - t1.left) < 1e-9, 'kalan süre geçen süreyle azalır');
  for (let i = 0; i < 20; i++) g.units.push({ id: 900 + i, team: 0, type: 'piyon', x: 1, y: 1, hp: 1, maxHp: 1 });
  assert.equal(spawnProgress(g, 0).full, true, 'kapasite dolunca full');
}
console.log('geri çekilme ve üretim ilerlemesi testleri tamam');

// Asker değeri: asker sınırı, dev kuralları, tecrübe, dinlenme, hedef seçme, ordu güçleri
{
  const arena = (armies) => { const d = createGame({ armies }); d.units = []; d.teams.forEach(t => { t.spawnT = -1e9; for (const k in t.skills) t.skills[k] = 0; }); d.points.forEach(p => { p.cd = 1e9; }); return d; };
  const run = (d, sec) => { for (let i = 0; i < 20 * sec; i++) step(d, 0.05); };
  // kapasite üst sınırı: bütün noktalar alınsa da capMax
  const c = arena(); c.points.forEach(p => { if (!p.base) p.owner = 0; });
  assert.equal(capacity(c, 0), CFG.economy.capMax);
  // dev: en az 3 nokta, tek tane, 2 yer; üretilince eski türe döner
  const d = arena(); assert.equal(prodBlock(d, 0, 'dev'), 'nokta');
  d.points.filter(p => !p.base).slice(0, 3).forEach(p => { p.owner = 0; });
  assert.equal(prodBlock(d, 0, 'dev'), null);
  d.teams[0].prod = 'dev'; d.teams[0].spawnT = 1e4; step(d, 0.05);
  const giant = d.units.find(u => u.type === 'dev'); assert.ok(giant, 'dev üretildi'); assert.equal(unitCount(d, 0), 2, 'dev 2 asker sayılır');
  assert.equal(d.teams[0].prod, 'piyon'); assert.equal(prodBlock(d, 0, 'dev'), 'var', 'aynı anda tek dev');
  const T = CFG.types; for (const k of ['piyon', 'okcu', 'zirh']) assert.ok(T.dev.hp > T[k].hp && T.dev.dmg > T[k].dmg && T.dev.speed < T[k].speed && T.dev.cost > T[k].cost, 'dev en güçlü, en dayanıklı, en yavaş, en zor çıkan');
  // devden vazgeçip dönünce ilerleme korunur
  const w = arena(); w.points.filter(p => !p.base).slice(0, 3).forEach(p => { p.owner = 0; }); const wt = w.teams[0];
  wt.spawnT = 0; wt.prod = 'dev'; run(w, 20); wt.prod = 'zirh'; run(w, 2); assert.ok(wt.spawnT < 3 && !w.units.length, 'dev ilerlemesi başka türe aktarılmaz');
  wt.prod = 'dev'; run(w, 1); assert.ok(wt.spawnT > 20, 'dev kaldığı yerden sürer');
  // sıçrama hasarı
  const sp = arena(), dv = spawnUnit(sp, 0, 'dev', 12, 12), v1 = spawnUnit(sp, 1, 'zirh', 13, 12), v2 = spawnUnit(sp, 1, 'zirh', 13, 12.7); void dv;
  step(sp, 0.05); assert.ok(v1.hp < v1.maxHp && v2.hp < v2.maxHp && v2.hp > v1.hp, 'dev vuruşu çevreye de sıçrar');
  // tecrübe: öldürünce seviye atlar, güçlenir, en fazla 4 (üç yıldız)
  const x = arena(), hero = spawnUnit(x, 0, 'piyon', 12, 12);
  for (let k = 0; k < 8; k++) { hero.hp = hero.maxHp; const e = spawnUnit(x, 1, 'okcu', hero.x + 1, hero.y); run(x, 14); assert.ok(e.hp <= 0); }
  assert.equal(hero.lvl, 4, 'savaşan asker üç yıldıza ulaşır'); assert.ok(hero.maxHp > 1.54 * hero.base, 'seviye canı artırır');
  assert.deepEqual(x.events.filter(e => e.type === 'level').map(e => e.lvl), [2, 3, 4]); assert.equal((await import('../src/voices.js')).VOICES[0].seviye.length, 3, 'her yıldızın kendi sözü var');
  hero.hp = 0.31 * hero.maxHp; const killer = spawnUnit(x, 1, 'zirh', hero.x + 1, hero.y); run(x, 3); void killer;
  assert.equal(x.events.filter(e => e.type === 'vet').length, 1, 'kıdemli uyarısı bir kez gelir');
  // dinlenme: kendi noktasında iyileşir, uzakta iyileşmez
  const r = arena(), b = r.points.find(p => p.base && p.team === 0), near = spawnUnit(r, 0, 'piyon', b.x + 1, b.y), away = spawnUnit(r, 0, 'piyon', 9.5, 9.5); near.hp = away.hp = 50; run(r, 10);
  assert.ok(near.hp > 80 && away.hp === 50, 'yalnızca kendi noktasında dinlenen iyileşir');
  // kalabalık birimi harita dışına itemez, harita dışı hedefe takılmaz
  const o1 = arena(); for (let i = 0; i < 12; i++) spawnUnit(o1, 0, i ? 'piyon' : 'dev', 12 + i * 0.01, 0.1 + i * 0.01);
  commandMove(o1, o1.units.map(u => u.id), 12, 0); run(o1, 5);
  assert.ok(o1.units.every(u => u.y >= 0 && u.x >= 0 && u.tx === null), 'birimler harita içinde kalır ve hedefe varır');
  // hedef seçme: daha yakındaki düşman yerine seçilene vurur
  const f = arena(), a = spawnUnit(f, 0, 'piyon', 12, 12), close = spawnUnit(f, 1, 'zirh', 12.9, 12), aim = spawnUnit(f, 1, 'zirh', 14, 13); commandStop(f, [close.id, aim.id]);
  assert.equal(commandAttack(f, [a.id], aim.id), true); run(f, 3);
  assert.ok(aim.hp < aim.maxHp && close.hp === close.maxHp, 'seçilen hedefe saldırır');
  // ordu güçleri
  const hit = (army, id, onFoe) => { const g = arena([army, ...[0, 1, 2, 3].filter(i => i !== army)]), u = spawnUnit(g, 0, 'piyon', 12, 12), e = spawnUnit(g, 1, 'piyon', 12.9, 12); u.hp = 100; if (id) assert.equal(castSkill(g, 0, id, 12, 12), true); if (id) assert.ok((onFoe ? e : u)[id] > 0 && !((onFoe ? u : e)[id] > 0), id + ' doğru tarafa uygulanır'); run(g, 3); return { u, e, dealt: e.maxHp - e.hp, taken: 100 - u.hp }; };
  const base = hit(0, null), m = hit(0, 'mehter'), k = hit(1, 'kalkan'), q = hit(2, 'kum', true), o = hit(3, 'ofke');
  assert.ok(m.dealt > base.dealt * 1.25, 'mehter hasarı artırır'); assert.ok(k.taken < base.taken * 0.55, 'kalkan alınan hasarı yarılar');
  assert.ok(q.taken < base.taken, 'kum fırtınası düşmanı yavaşlatır'); assert.ok(o.taken < base.taken * 0.7, 'öfke vurdukça iyileştirir');
}
  // vuran da yara alan da öğrenir: öldürmek en çok, vurmak orta, yara almak en az kazandırır; ölen ve uzaktan yanan boşa öğrenmez
  { const y = arena(), a = spawnUnit(y, 0, 'piyon', 6, 6), b = spawnUnit(y, 1, 'piyon', 6.8, 6); while (a.hp > 125 && b.hp > 125) step(y, 0.05);
    const verilen = 1 - b.hp / b.maxHp, alinan = 1 - a.hp / a.maxHp;
    assert.ok(Math.abs(a.xp - verilen - alinan * CFG.levels.wound) < 0.02, `vuruş ve yara tecrübesi ${a.xp}`); assert.ok(b.xp > 0 && CFG.levels.wound < 0.5);
    b.hp = 1; const once = a.xp; a.cd = 0; step(y, 0.05); assert.ok(a.xp > once + 1, 'öldürmek en çok kazandırır'); }
  { const y = arena(), a = spawnUnit(y, 0, 'piyon', 6, 6), t = y.points.find(p => p.kind === 'kule'); t.owner = 1; t.cd = 0; a.x = t.x + 3; a.y = t.y; a.hold = true; for (let i = 0; i < 20 * 4; i++) step(y, 0.05); assert.ok(a.hp < a.maxHp && a.xp > 0, 'kulenin yaraladığı asker de öğrenir'); }
  // binaların katkısı: ortadaki saray ve kışlalar köyden çok asker verir; her alan asker sayısını artırır
  { const y = arena(), al = k => { const q = y.points.find(p => p.kind === k && p.owner < 0), c = capacity(y, 0), h = spawnProgress(y, 0).total; q.owner = 0; return [capacity(y, 0) - c, h - spawnProgress(y, 0).total]; };
    const koy = al('eko'), dem = al('demirci'), kule = al('kule'), kis = al('kisla'), sar = al('saray');
    assert.deepEqual([koy[0], dem[0], kule[0], kis[0], sar[0]], [1, 1, 1, 3, 4], 'asker yerleri'); assert.ok(koy[1] > 0 && sar[1] > koy[1] && kis[1] === 0, 'köy ve saray üretimi hızlandırır'); assert.equal(capacity(y, 0), 14);
    y.points.forEach(p => { if (!p.base) p.owner = 1; }); assert.equal(capacity(y, 0), 4, 'kaybedince asker yeri de gider'); }
  // saray geç alınır; sancağı ve ortadaki binaların yeri sisin altından bilinir, içindeki asker bilinmez
  { const y = arena(), q = y.points.find(p => p.kind === 'saray'), v = createVision(); updateVision(v, y, 0); assert.ok(isSeen(v, 12, 12) && !isVisible(v, 12, 12) && y.points.filter(p => p.kind === 'kisla').every(p => isSeen(v, p.x, p.y)));
    const u = spawnUnit(y, 2, 'piyon', 12, 12); u.hold = true; let t = 0; while (q.owner < 0 && t < 60) { step(y, 0.05); t += 0.05; } assert.ok(Math.abs(t - CFG.capture.saray[0]) < 0.2, 'saray süresi ' + t);
    assert.ok(y.events.some(e => e.type === 'capture' && e.kind === 'saray')); updateVision(v, y, 0); assert.equal(v.known[q.id], 2); assert.ok(!isVisible(v, 12, 12)); }
console.log('asker değeri, dev, tecrübe ve ordu gücü testleri tamam');

// Sesler: her ordunun her durum için sözü ve kaydı var, internetsiz listesi güncel
{
  const { VOICES, CRIES, LAFLAR } = await import('../src/voices.js'), { existsSync, readFileSync } = await import('node:fs'), root = new URL('../', import.meta.url);
  const files = VOICES.flatMap((v, a) => Object.entries(v).flatMap(([k, l]) => l.map((_, i) => `ses/${a}-${k}-${i}.mp3`))).concat(Object.entries(CRIES).flatMap(([k, n]) => Array.from({ length: n }, (_, i) => `ses/c-${k}-${i}.mp3`)), LAFLAR.flatMap((_, i) => ['', '-1', '-2', '-3'].map(a => `ses/l-${i}${a}.mp3`)));
  // menü şakaları: her şık var olan bir adıma gider, her sözün kaydı vardır
  { const { SAKALAR, KAYITLAR, ORDULU, TEPKI, adimlar } = await import('../src/sakalar.js'), { SOZLER } = await import('../src/kizgin.js'); for (const k of SOZLER) assert.ok(ORDULU.test(k), k + ': sinirlenen asker kendi sesiyle konuşmuyor'); for (const [k, s] of Object.entries(SAKALAR)) { const A = new Map(adimlar(s)); for (const a of s.bas) assert.ok(A.has(a)); for (const [a, v] of A) { assert.ok(v.d.length > 0 && v.d.length <= 3, `${k}/${a}: 1-3 şık`); for (const [yazi, h] of v.d) { assert.ok(yazi.length <= 26, yazi); for (const x of [].concat(h)) assert.ok(x === null || A.has(x), `${k}/${a} → ${x}`); } } }
    files.push(...KAYITLAR.map(([ad]) => `ses/${ad}.mp3`)); assert.equal(new Set(KAYITLAR.map(k => k[0])).size, KAYITLAR.length); for (const [k, [, soz]] of Object.entries(TEPKI)) assert.ok(soz.length <= 60, k + ' balona sığmaz'); }
  for (const v of VOICES) assert.deepEqual(Object.keys(v), ['sec', 'git', 'saldir', 'cekil', 'olum', 'seviye', 'kidemli', 'guc', 'dev', 'zafer', 'devsec', 'devgit', 'devsaldir', 'devcekil', 'devolum', 'us']);
  const { SFX, LOOP } = await import('../src/sounds.js'); // savaş sesleri ve müzikler (scripts/sfx.py)
  files.push(...Object.entries(SFX).flatMap(([k, n]) => Array.from({ length: n }, (_, i) => `ses/s-${k}-${i}.mp3`)), ...Object.keys(LOOP).flatMap(a => (a === 'menu' ? ['sakin'] : ['sakin', 'savas']).map(k => `ses/m-${a}-${k}.mp3`)));
  assert.equal(Object.keys(LOOP).length, CFG.armies.length + 1); for (const S of Object.keys(CFG.skills)) assert.ok(SFX[S], S + ' yeteneğinin sesi yok');
  for (const f of files) assert.ok(existsSync(new URL(f, root)), f + ' kaydı yok: scripts/voices.py çalıştır');
  assert.deepEqual(JSON.parse(readFileSync(new URL('ses/liste.json', root), 'utf8')).sort(), files.sort());
}
console.log('ses testleri tamam');

// Bölüm hedefleri: dayan süresi dolunca kazanılır, düşman komutanı ölünce kazanılır; yapay zeka komutanı yerinden oynatmaz
{
  const { LEVELS } = await import('../src/levels.js'), { createAI, stepAI } = await import('../src/ai.js');
  const a = createGame({ seed: 58, seats: [0, 1, 3], humans: [0], goal: { tip: 'dayan', sure: 5 } }); for (let k = 0; k < 90; k++) step(a, 0.05); assert.equal(a.winner, -1); for (let k = 0; k < 20; k++) step(a, 0.05); assert.equal(a.winner, 0);
  const c = createGame({ seed: 58, seats: [0, 1, 3], humans: [0], goal: { tip: 'dayan', sure: 60, akin: { ilk: 1, ara: 4, n: 1, artis: 1 } } }), q = c.points.find(p => p.base && p.team === 0); for (let k = 0; k < 24; k++) step(c, 0.05);
  const A = c.units.filter(u => u.akin); assert.ok(A.length === 2 && A.every(u => u.team !== 0 && Math.hypot(u.tx - q.x, u.ty - q.y) < 0.1) && c.events.some(e => e.type === 'akin' && e.n === 1), 'ilk akın her rakipten bir askerle kaleye yürür'); for (let k = 0; k < 80; k++) step(c, 0.05); assert.equal(c.goal.dalga, 2);
  const b = createGame({ seed: 64, seats: [0, 2], humans: [0], goal: LEVELS.find(l => l.id === 'k2').goal }), r = b.units.find(u => u.reis), ai = createAI(2, 'normal'), x = r.x, y = r.y;
  assert.ok(r.team === 2 && r.type === 'dev' && r.hp > 2000); for (let k = 0; k < 1200; k++) { stepAI(b, ai, 0.05); step(b, 0.05); } assert.ok(Math.hypot(r.x - x, r.y - y) < 4, 'komutan kalesinde bekler'); assert.equal(b.winner, -1);
  r.hp = 0; step(b, 0.05); assert.equal(b.winner, 0); assert.equal(createGame().goal, null); assert.equal(new Set(LEVELS.map(l => l.id)).size, LEVELS.length);
}
console.log('bölüm hedefi testleri tamam');

// Asker modları: saldırı peşini bırakmaz, savunma karşılayıp yerine döner
{
  const { commandStance } = await import('../src/sim.js');
  const mk = stance => { const g = createGame({ humans: [0] }); assert.ok(g.units.every(u => u.stance === (u.team === 0 ? 'sal' : ''))); g.units = []; g.teams.forEach(t => { t.spawnT = -1e9; }); g.points = g.points.filter(p => p.base); g.points.forEach(p => { p.cd = 1e9; });
    const u = spawnUnit(g, 0, 'piyon', 12, 12), e = spawnUnit(g, 1, 'piyon', 16.5, 12); if (stance) commandStance(g, [u.id], stance); e.hold = true; e.cd = 1e9; return { g, u, e }; };
  const run = (g, n, f) => { for (let i = 0; i < n * 20; i++) { if (f) f(i); step(g, 0.05); } };
  { const { g, u, e } = mk(); run(g, 14, () => { if (e.x < 21.5) e.x += 0.07; e.cd = 9; }); assert.ok(u.x > 19, 'saldırı modu kaçanı uzağa kadar kovalar: ' + u.x); }
  { const { g, u, e } = mk(); run(g, 1); e.x = u.x + 8; const x = u.x; run(g, 3, () => { e.cd = 9; }); assert.ok(Math.abs(u.x - x) < 0.3, 'görüşten çıkanı bırakır'); }
  { const { g, u, e } = mk('sav'); let far = 0; run(g, 14, () => { if (e.x < 22) e.x += 0.07; e.cd = 9; far = Math.max(far, u.x - 12); }); assert.ok(far > 0.5 && far < 6 && Math.hypot(u.x - 12, u.y - 12) < 0.4, `savunma yaklaşanı karşılar, uzağa gitmez, döner: ${far} ${u.x}`); }
  { const { g, u, e } = mk('sav'); e.hp = 15; run(g, 10); assert.ok(e.hp <= 0 && Math.hypot(u.x - 12, u.y - 12) < 0.4 && !u.moving, 'düşmanı öldürüp yerine döner'); }
  { const { g, u, e } = mk('sav'); e.x = 22; commandMove(g, [u.id], 9, 12); run(g, 4); assert.equal(u.stance, 'sav'); e.x = 13; e.hp = 15; run(g, 8); assert.ok(e.hp <= 0 && Math.hypot(u.x - 9, u.y - 12) < 0.4, 'yeni emirden sonra nöbet yeri vardığı yerdir'); }
  { const { g, e } = mk('sav'); const us = [0, 1, 2, 3, 4].map(k => spawnUnit(g, 0, 'piyon', 12 + (k % 2) * 0.6, 13 + k * 0.6)); commandStance(g, us.map(u => u.id), 'sav'); e.hp = 40; run(g, 15); assert.ok(e.hp <= 0 && g.units.filter(u => u.team === 0).every(u => !u.moving && Math.hypot(u.x - 12.2, u.y - 13.5) < 2.6), 'kalabalık nöbetçiler de yerleşir, itişip durmaz'); }
}
console.log('asker modu testleri tamam');

// Çevrimiçi: durum paketi yalnızca görüleni taşır, misafir kendini 0 numara görür, hileli emirler reddedilir
{
  const { encode, createRemote, apply } = await import('../src/netstate.js'), { applyOrder } = await import('../src/orders.js');
  const start = { seed: 11, seats: [0, 1, 2, 3], armies: [2, 0, 3, 1] }, h = createGame(start); h.multi = true;
  const v = createVision(); updateVision(v, h, 2);
  const r = createRemote(start, 2); apply(r, JSON.parse(JSON.stringify(encode(h, 2, v, []))), 2);
  assert.equal(r.units.length, 2); assert.equal(r.units[0].team, 0); assert.equal(r.teams[0].army, 3);
  const b = r.points.find(p => p.base && p.team === 0), hb = h.points.find(p => p.base && p.team === 2); assert.ok(b.x === hb.x && b.y === hb.y && b.owner === 0, 'misafirin üssü kendi köşesinde');
  const mine = h.units.find(u => u.team === 2), other = h.units.find(u => u.team === 1);
  assert.equal(applyOrder(h, 2, ['git', [other.id], 5, 5]), false); assert.equal(other.tx, null);
  for (const bad of [null, {}, ['git'], ['git', [mine.id], NaN, 3], ['git', [mine.id], '5', 3], ['uret', 'constructor'], ['guc', '__proto__', 1, 1], ['uret', 'dev'], ['vur', [mine.id], 999], ['geri', [null, 5]], ['x', [mine.id]]]) assert.ok(applyOrder(h, 2, bad) !== undefined);
  assert.equal(mine.tx, null, 'geçersiz emir askeri oynatmaz'); assert.equal(h.teams[2].prod, 'piyon');
  assert.equal(applyOrder(h, 2, ['git', [mine.id], 99, 5]), true); assert.ok(mine.tx <= 24);
  assert.equal(applyOrder(h, 2, ['vur', [mine.id], other.id], () => false), false, 'görmediği düşmanı hedef alamaz');
  h.teams[0].alive = true; h.teams.forEach(t => { t.spawnT = -1e9; }); const t0 = h.points.find(p => p.base && p.team === 0); h.units = [mine]; mine.x = t0.x; mine.y = t0.y; mine.tx = null; mine.hold = true; h.points.forEach(p => { p.cd = 1e9; });
  for (let i = 0; i < 400; i++) step(h, 0.05);
  assert.ok(!h.teams[0].alive && h.winner === -1, 'çevrimiçi oyunda kurucu elenince oyun bitmez');
}
console.log('çevrimiçi durum ve emir testleri tamam');

// Emirler: dövüşen asker geri gönderilince savaşı bırakıp gider; Çekil ana üsse 1,25 hızla ve kimseye vurmadan koşar
{
  const { orderMove, orderRetreat } = await import('../src/orders.js');
  const mk = (id, team, x, y) => ({ ...createGame({}).units[0], id, team, x, y, tx: null, ty: null, cd: 0 });
  const fight = () => { const f = createGame({}); f.points = f.points.filter(p => p.base); f.teams.forEach(t => { t.spawnT = -1e9; }); f.units = [mk(1, 0, 12, 12), mk(2, 1, 12.9, 12)]; for (let i = 0; i < 20; i++) step(f, 0.05); return f; };
  const a = fight(); orderMove(a, [1], 6, 12, 'attack'); for (let i = 0; i < 40; i++) step(a, 0.05);
  assert.ok(a.units.find(u => u.id === 1).x < 9, 'savaştan çıkıp geri gider');
  const b = fight(), h = b.points.find(p => p.base && p.team === 0), u = b.units.find(v => v.id === 1), x0 = u.x, y0 = u.y, foe = b.units.find(v => v.id === 2);
  orderRetreat(b, [1]); foe.speed = 0; const hp = foe.hp; for (let i = 0; i < 40; i++) step(b, 0.05);
  const gone = Math.hypot(u.x - x0, u.y - y0) / 2 / CFG.types.piyon.speed;
  assert.ok(gone > 1.15 && gone < 1.3, `1,25 hızla koşar (${gone.toFixed(2)})`); assert.equal(foe.hp, hp, 'çekilirken vurmaz');
  assert.ok(Math.hypot(u.tx - h.x, u.ty - h.y) < 2.5, 'ana üsse koşar');
  // tek dokunuş ('attack'): yolda düşman görünce ona saldırır; çift dokunuş ('move'): yanından geçer, varana kadar durmaz ve vurmaz
  const yol = mode => { const f = createGame({}); f.points = f.points.filter(p => p.base); f.teams.forEach(t => { t.spawnT = -1e9; }); f.units = [mk(1, 0, 6, 12), mk(2, 1, 11, 12.8)]; const e = f.units[1]; e.hold = true; const can = e.hp; orderMove(f, [1], 17, 12, mode); let durdu = 0; for (let i = 0; i < 20 * 5.2; i++) { step(f, 0.05); const m = f.units.find(q => q.id === 1); if (m && m.tx !== null && !m.moving) durdu++; } const m = f.units.find(q => q.id === 1); return { x: m && m.x, vurdu: e.hp < can, durdu }; };
  const tek = yol('attack'), cift = yol('move'); assert.ok(tek.vurdu && tek.x < 12, 'tek dokunuşta yoldaki düşmana saldırır'); assert.ok(!cift.vurdu && cift.x > 16.5 && cift.durdu === 0, 'çift dokunuşta dümdüz gider ' + JSON.stringify(cift));
  // savaştan geri gönderilen asker peşindekinden kurtulunca yolda gördüğü yeni düşmana yine saldırır
  const c = fight(); c.units[1].hold = true; c.units.push(mk(3, 2, 4.5, 12)); c.units[2].hold = true; const yeni = c.units[2], can = yeni.hp; orderMove(c, [1], 2, 12, 'attack'); assert.equal(c.units[0].mode, 'move'); for (let i = 0; i < 20 * 5; i++) step(c, 0.05); assert.ok(yeni.hp < can, 'kurtulunca yine savaşır');
}
// Ele geçirme: boş nokta 6 sn, rakibin noktası 12 sn; içeride rakip varken durur, kimse kalmayınca söner
{
  const mk = (id, team, p, dx) => ({ ...createGame({}).units[0], id, team, x: p.x + dx, y: p.y, tx: null, ty: null, hold: true });
  const run2 = (g, s) => { for (let i = 0; i < s * 20; i++) { for (const u of g.units) u.hp = u.maxHp; step(g, 0.05); } };
  const mkg = () => { const c = createGame({}); c.teams.forEach(t => { t.spawnT = -1e9; }); const p = c.points.find(q => q.kind === 'eko' && !q.base); c.units = [mk(1, 0, p, 0)]; return [c, p]; };
  let [c, p] = mkg(); run2(c, 5); assert.equal(p.owner, -1); run2(c, 1.5); assert.equal(p.owner, 0, 'boş nokta 6 sn');
  [c, p] = mkg(); p.owner = 1; run2(c, 11); assert.equal(p.owner, 1); run2(c, 1.5); assert.equal(p.owner, 0, 'rakibin noktası 12 sn');
  [c, p] = mkg(); run2(c, 3); const k = p.prog; c.units.push(mk(2, 1, p, 1)); run2(c, 3); assert.ok(Math.abs(p.prog - k) < 0.02, 'çekişmede durur');
  c.units = []; run2(c, 3); assert.ok(p.prog < k && p.prog > 0, 'boş kalınca yavaşça söner');
}
console.log('Emir ve ele geçirme testleri geçti');

// Sıra düzeni: önde kalkanlı, sonra dev, kılıçlı, en arkada okçu; yolda da vardıklarında da; kenarda harita dışına taşmaz
{
  const { orderMove } = await import('../src/orders.js');
  const f = createGame({}); f.points = f.points.filter(p => p.base); f.teams.forEach(t => { t.spawnT = -1e9; }); f.units = [];
  const types = ['okcu', 'zirh', 'piyon', 'dev', 'okcu', 'piyon', 'zirh', 'piyon']; const us = types.map((t, i) => spawnUnit(f, 0, t, 5 + (i % 3) * 0.7, 10 + Math.floor(i / 3) * 0.7));
  const order = () => { const m = k => { const l = us.filter(u => u.type === k); return l.reduce((s, u) => s + u.x, 0) / l.length; }; return m('zirh') > m('dev') + 0.4 && m('dev') > m('piyon') + 0.4 && m('piyon') > m('okcu') + 0.4; };
  orderMove(f, us.map(u => u.id), 17, 10.7, 'attack');
  for (let i = 0; i < 20 * 6; i++) step(f, 0.05); assert.ok(order() && us.some(u => u.tx !== null), 'yürürken sıradalar');
  for (let i = 0; i < 20 * 14; i++) step(f, 0.05); assert.ok(order() && us.every(u => u.tx === null), 'varınca sıradalar');
  assert.ok(us.every(u => Math.hypot(u.x - 17, u.y - 10.7) < 2.6), 'hedefin çevresinde dururlar');
  orderMove(f, us.map(u => u.id), 23.9, 23.9, 'attack'); assert.ok(us.every(u => u.tx <= 23.5 && u.ty <= 23.5)); assert.ok(new Set(us.map(u => u.tx.toFixed(1) + u.ty.toFixed(1))).size === 8, 'kenarda üst üste binmezler');
}
console.log('Sıra düzeni testleri geçti');

// 2'ye 2: ortaklar vuruşmaz, görüş ve yetenekler ortaktır, bina almada birbirine takılmazlar; taraf son kalesine kadar oyundadır
{
  const { friend, mateOf, won, IKIYE_IKI } = await import('../src/sim.js'), { applyOrder } = await import('../src/orders.js'), { encode, createRemote, apply } = await import('../src/netstate.js');
  const kur = o => { const h = createGame({ humans: [0, 1], taraf: IKIYE_IKI, ...o }); h.multi = true; h.units = []; h.teams.forEach(t => { t.spawnT = -1e9; }); return h; }, yap = (h, s) => { for (let i = 0; i < s * 20; i++) step(h, 0.05); };
  let h = kur(); assert.ok(friend(h, 0, 1) && friend(h, 2, 3) && !friend(h, 1, 2) && !friend(h, 0, -1)); assert.equal(mateOf(h, 3).id, 2); assert.equal(mateOf(createGame({}), 0), null);
  { const [a, b, c] = [0, 1, 2].map(t => h.points.find(p => p.base && p.team === t)), d = (p, q) => Math.hypot(p.x - q.x, p.y - q.y); assert.ok(d(a, b) < d(a, c) - 1, 'ortağın kalesi yan köşede, karşıda rakip var'); }
  const a = spawnUnit(h, 0, 'piyon', 12, 8), b = spawnUnit(h, 1, 'piyon', 12.7, 8); yap(h, 3); assert.ok(a.hp === a.maxHp && b.hp === b.maxHp, 'ortaklar vuruşmaz');
  assert.equal(commandAttack(h, [a.id], b.id) && a.focus, 0, 'ortak hedef seçilemez'); assert.equal(applyOrder(h, 0, ['vur', [a.id], b.id]), false);
  a.hp = b.hp = 50; for (const t of h.teams) for (const k in t.skills) t.skills[k] = 0;
  castSkill(h, 0, 'sifa', b.x, b.y); yap(h, 1); assert.ok(b.hp > 60, 'şifa ortağa da işler'); const can = b.hp; h.zones = []; castSkill(h, 0, 'yagmur', b.x, b.y); yap(h, 1); assert.ok(b.hp >= can, 'yağmur ortağa değmez'); h.zones = [];
  castSkill(h, 2, 'yagmur', b.x, b.y); yap(h, 0.2); assert.ok(b.hp < can, 'rakibin yağmuru değer');
  // görüş
  h = kur(); const uzak = spawnUnit(h, 1, 'okcu', 12, 5), v = createVision(); updateVision(v, h, 0); assert.ok(isVisible(v, uzak.x, uzak.y), 'ortağın gördüğü görünür'); const v2 = createVision(); updateVision(v2, h, 2); assert.ok(!isVisible(v2, uzak.x, uzak.y));
  // ele geçirme
  const tut = (h, t, p, dx = 0) => { const u = spawnUnit(h, t, 'piyon', p.x + dx, p.y); u.hold = true; return u; }; h = kur(); const p = h.points.find(q => q.kind === 'eko' && !q.base);
  const ilk = tut(h, 1, p); yap(h, 3); tut(h, 0, p, 0.7); tut(h, 0, p, -0.7); yap(h, 1); assert.equal(p.capTeam, 1, 'işe başlayan sürdürür'); h.units = h.units.filter(u => u !== ilk); const once = p.prog; yap(h, 0.5); assert.ok(p.capTeam === 0 && p.prog > once, 'ortağı kaldığı yerden sürdürür'); yap(h, 4); assert.equal(p.owner, 0);
  h.units = []; tut(h, 1, p); yap(h, 14); assert.equal(p.owner, 0, 'ortağın binası alınamaz'); h.units = []; tut(h, 1, p); tut(h, 2, p, 0.8).hp = 1e6; yap(h, 1); assert.equal(p.owner, 0);
  // eleme ve zafer: ortağı ayakta olan taraf sürer, iki rakip de düşünce iki ortak birden kazanır
  h = kur(); const dus = (t, kim) => { const q = h.points.find(x => x.base && x.team === t); h.units = []; h.points.forEach(x => { x.cd = 1e9; }); tut(h, kim, q); q.capTeam = kim; q.prog = 0.99; yap(h, 1); assert.ok(!h.teams[t].alive); };
  dus(0, 2); assert.equal(h.winner, -1, 'ortağı ayakta, oyun sürer'); dus(2, 1); assert.equal(h.winner, -1); dus(3, 1); assert.ok(h.winner === 1 && won(h, 0) && won(h, 1) && !won(h, 2), 'elenen ortak da kazanır');
  // misafirin ekranı: taraflar köşeyle birlikte döner
  { const st = { seed: 0, seats: [0, 1, 2, 3], armies: [0, 1, 2, 3], yer: [1, 2, 3, 0], taraf: IKIYE_IKI }; for (const [me, ort] of [[0, 1], [1, 3], [2, 1], [3, 3]]) { const r = createRemote(st, me); assert.equal(mateOf(r, 0).id, ort); } h.winner = 1; const vz = createVision(); updateVision(vz, h, 2); const r = createRemote({ ...st, yer: null }, 2); apply(r, JSON.parse(JSON.stringify(encode(h, 2, vz, []))), 2); assert.ok(!won(r), 'kaybeden kazandım sanmaz'); }
  // yapay zeka: ortaklar bütün oyun boyunca birbirine vurmaz ve oyun bir tarafın zaferiyle biter
  h = createGame({ seed: 5, taraf: IKIYE_IKI }); h.multi = true; const ais = [0, 1, 2, 3].map(t => createAI(t, 'zor')); let vurus = 0;
  while (h.winner === -1 && h.t < 2400) { for (const x of ais) stepAI(h, x, 0.1); step(h, 0.1); for (const e of h.events) if (e.type === 'hit') { vurus++; assert.ok(!friend(h, e.team, e.ft), 'dost ateşi yok'); } h.events.length = 0; }
  assert.ok(vurus > 100, 'taraflar çarpışır');
}
console.log("2'ye 2 testleri geçti");
