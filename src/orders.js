// Oyuncu emirleri tek kapıdan geçer: yerelde hemen uygulanır, çevrimiçi misafirde ayrıca kurucuya gönderilir (sink).
import { commandMove, commandGo, commandAttack, commandRetreat, commandStop, commandStance, castSkill, prodBlock } from './sim.js';
import { CFG } from './config.js';

let sink = null;
export const setOrderSink = fn => { sink = fn; };
const send = o => { if (sink) sink(o); };

// mode: 'attack' = oraya git (dövüşen savaşı bırakır), 'move' = kimseyle savaşmadan koş
const go = (g, ids, x, y, mode) => (mode === 'move' ? commandMove(g, ids, x, y, 'move') : commandGo(g, ids, x, y));
export const orderMove = (g, ids, x, y, mode) => { go(g, ids, x, y, mode); send(['git', ids, x, y, mode]); };
export const orderAttack = (g, ids, foe) => { const ok = commandAttack(g, ids, foe); send(['vur', ids, foe]); return ok; };
export const orderRetreat = (g, ids) => { const ok = commandRetreat(g, ids, true); if (ok) send(['cekil', ids]); return ok; };
export const orderStop = (g, ids) => { commandStop(g, ids); send(['dur', ids]); };
export const orderStance = (g, ids, s) => { commandStance(g, ids, s); send(['mod', ids, s]); };
export const orderProd = (g, type) => { g.teams[0].prod = type; send(['uret', type]); };
export function orderSkill(g, id, x, y) {
  if (!sink) return castSkill(g, 0, id, x, y);
  if (g.teams[0].skills[id] > 0 || !g.teams[0].alive || g.winner !== -1) return false;
  g.teams[0].skills[id] = CFG.skills[id].cd; send(['guc', id, x, y]); return true; // etkiyi kurucu hesaplar
}
// Geri alma: birimlerin önceki emirleri [id, tx, ty, mode, hold, retreat, focus]
export const orderRestore = list => send(['geri', list]);

// Kurucu tarafı: misafirden gelen emir. Hiçbir alana güvenilmez; birim sahipliği ve değerler denetlenir. sees(x, y): o köşe görüyor mu
const num = v => typeof v === 'number' && Number.isFinite(v);
export function applyOrder(g, seat, o, sees = () => true) {
  if (!Array.isArray(o) || !g.teams[seat] || !g.teams[seat].alive) return false;
  const own = l => { const s = new Set(Array.isArray(l) ? l.slice(0, 40) : []); return g.units.filter(u => u.team === seat && s.has(u.id)).map(u => u.id); };
  const [k, a, b, c, d] = o;
  if (k === 'uret') {
    if (!Object.hasOwn(CFG.types, a)) return false;
    const w = prodBlock(g, seat, a); if (w === 'nokta' || w === 'var') return false;
    g.teams[seat].prod = a; return true;
  }
  if (k === 'guc') return typeof a === 'string' && Object.hasOwn(CFG.skills, a) && num(b) && num(c) && castSkill(g, seat, a, b, c);
  if (k === 'geri') {
    if (!Array.isArray(a)) return false;
    for (const r of a.slice(0, 40)) {
      if (!Array.isArray(r)) continue;
      const u = g.units.find(v => v.id === r[0] && v.team === seat); if (!u) continue;
      const go = num(r[1]) && num(r[2]), at = v => Math.max(0, Math.min(CFG.mapSize, v));
      u.tx = go ? at(r[1]) : null; u.ty = go ? at(r[2]) : null; u.mode = r[3] === 'move' ? 'move' : 'attack'; u.hold = !!r[4]; u.retreat = false; u.focus = 0; u.post = null; u.away = false; u.flee = null;
    }
    return true;
  }
  const ids = own(a); if (!ids.length) return false;
  if (k === 'git' && num(b) && num(c)) { go(g, ids, b, c, d); return true; }
  if (k === 'vur') { const e = g.units.find(u => u.id === b && u.team !== seat); return !!e && sees(e.x, e.y) && commandAttack(g, ids, e.id); }
  if (k === 'cekil') return commandRetreat(g, ids, true);
  if (k === 'mod') return commandStance(g, ids, b);
  if (k === 'dur') { commandStop(g, ids); return true; }
  return false;
}
