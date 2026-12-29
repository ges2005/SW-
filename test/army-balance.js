// Ordu dengesi: aynı zorlukta dört yapay zeka, ordular köşeler arasında döndürülerek oynar (birim testi değildir).
// Kullanım: node test/army-balance.js [harita sayısı] [zorluk]. Çekirdek sayısı kadar iş parçacığı kullanır.
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { createGame, step, ownedCount } from '../src/sim.js';
import { createAI, stepAI } from '../src/ai.js';
import { CFG } from '../src/config.js';

const [, , maps = 40, diff = 'zor'] = process.argv;
// TUNE="skills.mehter.dmgMult=1.2;types.dev.hp=900" ile deneme değerleri
const tune = t => { for (const kv of (t || '').split(';').filter(Boolean)) { const [k, v] = kv.split('='), p = k.split('.'), f = p.pop(); p.reduce((o, x) => o[x], CFG)[f] = +v; } };
if (isMainThread) {
  const n = availableParallelism(), jobs = [];
  for (let w = 0; w < n; w++) jobs.push(new Promise((ok, no) => new Worker(new URL(import.meta.url), { workerData: { w, n, maps: +maps, diff, tune: process.env.TUNE } }).on('message', ok).on('error', no)));
  const all = (await Promise.all(jobs)).flat(), N = all.length;
  const avg = f => (all.reduce((s, r) => s + f(r), 0) / N).toFixed(1);
  console.log(`${N} oyun (${diff}); biten ${all.filter(r => r.done).length}; ortalama süre ${avg(r => r.t)} sn`);
  CFG.armies.forEach((a, i) => console.log(a.ad.padEnd(9), 'kazanma', (all.filter(r => r.win === i).length / N * 100).toFixed(0).padStart(3) + '%', ' güç kullanımı', avg(r => r.cast[i])));
  console.log('oyun başına: ölen', avg(r => r.dead), ' 2.seviye', avg(r => r.l2), ' 3.seviye', avg(r => r.l3), ' 4.seviye', avg(r => r.l4), ' dev', avg(r => r.dev), ' ort. asker', avg(r => r.army));
} else {
  tune(workerData.tune); const out = [];
  for (let k = workerData.w; k < workerData.maps * 4; k += workerData.n) {
    const rot = k % 4, armies = [0, 1, 2, 3].map(i => (i + rot) % 4), g = createGame({ seed: (k >> 2) * 13, armies });
    if ((k >> 2) % 2) g.teams.forEach((t, i) => { t.army = armies[3 - i]; }); // komşuluk sırası da değişsin
    g.teams.forEach(t => { t.skills = Object.fromEntries(['sifa', 'yagmur', CFG.armies[t.army].guc].map(x => [x, CFG.skillStartCd])); });
    const ais = [0, 1, 2, 3].map(t => createAI(t, workerData.diff)), r = { dead: 0, l2: 0, l3: 0, l4: 0, dev: 0, army: 0, cast: [0, 0, 0, 0] };
    let i = 0;
    for (; i < 20 * 1200 && g.teams.filter(t => t.alive).length > 1; i++) {
      ais.forEach(a => stepAI(g, a, 0.05)); step(g, 0.05); if (g.winner === -2) g.winner = -1;
      for (const e of g.events) { if (e.type === 'death') r.dead++; else if (e.type === 'spawn') r.dev += e.unit === 'dev'; else if (e.type === 'level') r['l' + e.lvl]++; else if (e.type === 'skill' && e.skill !== 'sifa' && e.skill !== 'yagmur') r.cast[g.teams[e.team].army]++; }
      g.events.length = 0; r.army += g.units.length;
    }
    const alive = g.teams.filter(t => t.alive); r.t = i / 20; r.army /= i; r.done = alive.length === 1;
    r.win = alive.sort((a, b) => ownedCount(g, b.id) - ownedCount(g, a.id))[0].army; out.push(r);
  }
  parentPort.postMessage(out);
}
