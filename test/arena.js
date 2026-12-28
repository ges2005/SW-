// Komutan arenası: dört komutan (insan ya da ajan) sırayla emir vererek birbirine karşı oynar (denge gözlemi, birim testi değildir).
// Sunucu:   node test/arena.js sunucu [seed] [ordu sırası, ör. 0,1,2,3]
// Komutan:  node test/arena.js <köşe 0-3> "emir; emir; ..."   -> herkes emrini verince TURN sn oynanır, yeni durum yazılır
import http from 'node:http';
import { createGame, step, ownedCount, capacity, unitCount, spawnProgress, commandMove, commandAttack, commandRetreat, commandStop, castSkill, prodBlock } from '../src/sim.js';
import { createVision, updateVision, isVisible } from '../src/vision.js';
import { CFG } from '../src/config.js';

const PORT = 8791, TURN = 10, MAX = 45, WAIT = 100e3;
const [, , who, ...rest] = process.argv;
if (who !== 'sunucu') {
  const req = http.request({ port: PORT, method: 'POST', path: '/' + who }, r => { r.pipe(process.stdout); });
  req.on('error', e => console.log('SUNUCU YOK / OYUN BİTTİ', e.code)); req.end(rest.join(' '));
} else {
  const armies = (rest[1] || '0,1,2,3').split(',').map(Number), g = createGame({ seed: +rest[0] || 0, armies });
  const vis = [0, 1, 2, 3].map(createVision), log = [[], [], [], []], orders = {}, waiting = {}; let turn = 0, timer = null;
  const name = t => CFG.armies[g.teams[t].army].ad, f = n => n.toFixed(1), over = () => turn >= MAX || g.teams.filter(t => t.alive).length <= 1;
  vis.forEach((v, t) => updateVision(v, g, t));

  function run(t, text) {
    const err = [], own = s => (s === 'hepsi' || !s ? g.units.filter(u => u.team === t) : g.units.filter(u => u.team === t && s.split(',').includes('u' + u.id))).map(u => u.id);
    for (const o of text.split(';').map(s => s.trim()).filter(Boolean)) {
      const [c, a, b, d] = o.split(/\s+/), p = g.points.find(q => 'p' + q.id === a); let ok = false;
      if (c === 'git' && p) { ok = own(b).length > 0; commandMove(g, own(b), p.x, p.y, 'attack'); }
      else if (c === 'vur') { const e = g.units.find(u => 'e' + u.id === a && u.team !== t && isVisible(vis[t], u.x, u.y)); ok = !!e && commandAttack(g, own(b), e.id); }
      else if (c === 'cekil') ok = commandRetreat(g, own(a));
      else if (c === 'dur') { commandStop(g, own(a)); ok = true; }
      else if (c === 'uret' && CFG.types[a]) { const w = prodBlock(g, t, a); ok = !w || w === 'dolu'; if (ok) g.teams[t].prod = a; }
      else if (c === 'guc') { ok = castSkill(g, t, a, +b, +d); if (!ok) err.push(`(${a}: kalan ${(g.teams[t].skills[a] ?? NaN).toFixed(1)} sn, konum ${+b} ${+d})`); }
      if (!ok) err.push(o);
    }
    if (err.length) log[t].push('UYGULANAMADI: ' + err.join(' | '));
  }
  function state(t) {
    const tm = g.teams[t], pr = spawnProgress(g, t), L = [`TUR ${turn}/${MAX}  süre ${g.t.toFixed(0)} sn  SEN: ${name(t)}${tm.alive ? '' : ' (ELENDİN)'}  nokta ${ownedCount(g, t)}  asker yeri ${unitCount(g, t)}/${capacity(g, t)}  üretim ${tm.prod} ${f(pr.left)} sn`];
    L.push('Yetenek: ' + Object.entries(tm.skills).map(([k, v]) => `${k} ${v > 0 ? Math.ceil(v) + ' sn' : 'HAZIR'}`).join(', '));
    L.push('Askerlerin: ' + g.units.filter(u => u.team === t).map(u => `u${u.id} ${u.type} sv${u.lvl} can${Math.round(100 * u.hp / u.maxHp)}% (${f(u.x)},${f(u.y)})${u.tx !== null ? '→(' + f(u.tx) + ',' + f(u.ty) + ')' : ''}`).join(' | '));
    L.push('Görünen düşman: ' + (g.units.filter(u => u.team !== t && isVisible(vis[t], u.x, u.y)).map(u => `e${u.id} ${name(u.team)} ${u.type} sv${u.lvl} can${Math.round(100 * u.hp / u.maxHp)}% (${f(u.x)},${f(u.y)})`).join(' | ') || 'yok'));
    L.push('Noktalar: ' + g.points.map(p => { const o = isVisible(vis[t], p.x, p.y) ? p.owner : vis[t].known[p.id]; return `p${p.id}${p.base ? '[ANA]' : p.kind === 'eko' ? '' : '[' + p.kind + ']'}(${f(p.x)},${f(p.y)})=${o === undefined ? '?' : o < 0 ? 'boş' : o === t ? 'SENİN' : name(o)}`; }).join(' '));
    L.push('Olaylar: ' + (log[t].splice(0).slice(-12).join(' / ') || '-'));
    if (over()) L.push('OYUN BİTTİ. ' + result());
    return L.join('\n') + '\n';
  }
  const result = () => g.teams.map(t => `${name(t.id)}: ${t.alive ? ownedCount(g, t.id) + ' nokta, ' + unitCount(g, t.id) + ' asker' : 'elendi ' + (t.diedAt || '')}`).join('; ');
  function advance() {
    clearTimeout(timer); timer = null; if (over()) return flush();
    for (const t of [0, 1, 2, 3]) { if (orders[t]) run(t, orders[t]); delete orders[t]; }
    for (let i = 0; i < TURN * 20; i++) {
      step(g, 0.05); vis.forEach((v, t) => { if (i % 4 === 0) updateVision(v, g, t); }); if (g.winner === -2) g.winner = -1;
      for (const e of g.events) {
        if (e.type === 'death') { log[e.team].push(`senin ${e.unit} öldü`); }
        else if (e.type === 'level') log[e.team].push(`u${e.id} ${e.lvl}. seviye`);
        else if (e.type === 'capture') for (const t of [0, 1, 2, 3]) if (t === e.team || isVisible(vis[t], e.x, e.y)) log[t].push(`${name(e.team)} (${f(e.x)},${f(e.y)}) noktasını aldı`);
        if (e.type === 'skill') for (const t of [0, 1, 2, 3]) if (t === e.team || isVisible(vis[t], e.x, e.y)) log[t].push(`${name(e.team)} ${e.skill} kullandı`);
      }
      g.events.length = 0;
    }
    for (const t of g.teams) if (!t.alive && !t.diedAt) t.diedAt = g.t.toFixed(0) + '. sn';
    turn++; console.log(`tur ${turn}: ${result()} | sv2+ ${g.teams.map(t => g.units.filter(u => u.team === t.id && u.lvl > 1).length)}`); flush();
    if (over()) { console.log('SONUÇ ' + result()); setTimeout(() => process.exit(0), 20e3); }
  }
  function flush() { for (const t in waiting) { waiting[t].end(state(+t)); delete waiting[t]; } }
  http.createServer((req, res) => {
    const t = +req.url.slice(1); let body = ''; req.on('data', c => { body += c; });
    req.on('end', () => {
      if (!(t in g.teams)) return res.end('köşe 0-3\n');
      if (over() || body.trim() === 'durum') return res.end(state(t));
      orders[t] = body.trim() || ' '; waiting[t] = res;
      if (g.teams.every(x => !x.alive || orders[x.id])) advance();
      else timer ||= setTimeout(advance, WAIT); // geciken komutan o tur emir vermemiş sayılır
    });
  }).listen(PORT, '127.0.0.1', () => console.log('arena hazır', armies.map(a => CFG.armies[a].ad).join(', ')));
}
