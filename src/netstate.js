// Çevrimiçi oyunun saf kısmı: kurucunun durumunu bir misafirin göreceği kadarıyla paketler, misafirde açar.
// Misafir kendini hep 0 numaralı takım olarak görür (arayüz değişmez): yerel no = (köşe - benim köşem + 4) % 4.
import { CFG } from './config.js';
import { createGame } from './sim.js';
import { isVisible } from './vision.js';

const TYPES = Object.keys(CFG.types), BUFFS = ['mehter', 'kalkan', 'kum', 'ofke'];
const r2 = v => Math.round(v * 100) / 100;
export const toLocal = (seat, me) => (seat < 0 ? seat : (seat - me + 4) % 4);

export function seeAll(v, g) { v.vis.fill(1); v.seen.fill(1); for (const p of g.points) v.known[p.id] = p.owner; } // elenen oyuncu izler

export function encode(g, seat, vision, events) {
  const see = (x, y) => isVisible(vision, x, y), tm = g.teams[seat];
  return {
    t: r2(g.t), w: g.winner, a: g.teams.map(t => (t.alive ? 1 : 0)),
    me: [tm.prod, r2(tm.spawnT), r2(tm.devT), Object.fromEntries(Object.entries(tm.skills).map(([k, v]) => [k, r2(v)]))],
    p: g.points.map(p => { const s = see(p.x, p.y); return [s ? p.owner : vision.known[p.id] ?? -1, s ? r2(p.prog) : 0, s ? p.capTeam : -1]; }),
    u: g.units.filter(u => u.team === seat || see(u.x, u.y)).map(u => {
      const own = u.team === seat;
      return [u.id, u.team, TYPES.indexOf(u.type), r2(u.x), r2(u.y), Math.ceil(u.hp), Math.round(u.maxHp), u.lvl, r2(u.cd), r2(u.fx), r2(u.fy),
        (u.moving ? 1 : 0) | (u.hold ? 2 : 0) | (u.retreat ? 4 : 0) | (u.resting ? 8 : 0) | (u.mode === 'move' ? 16 : 0) | (own && u.stance === 'sav' ? 32 : 0),
        BUFFS.map(k => r2(u[k])), own && u.tx !== null ? [r2(u.tx), r2(u.ty)] : 0, own ? u.focus : 0];
    }),
    e: events.filter(e => e.team === seat || (e.type !== 'vet' && see(e.x, e.y))).map(e => ({ ...e, x: r2(e.x), y: r2(e.y) })),
  };
}

export function createRemote(start, me) {
  const seats = start.seats.map(s => toLocal(s, me)), g = createGame({ seed: start.seed, seats: start.seats, armies: start.armies, yer: start.yer, taraf: start.taraf });
  g.multi = true; g.units = []; g.seats = seats; g.events = [];
  g.teams = [0, 1, 2, 3].map(i => ({ ...g.teams[(i + me) % 4], id: i }));
  for (const p of g.points) { p.owner = toLocal(p.owner, me); if (p.base) p.team = toLocal(p.team, me); }
  return g;
}

export function apply(g, s, me) {
  g.t = s.t; g.winner = s.w < 0 ? s.w : toLocal(s.w, me);
  g.teams.forEach((t, i) => { t.alive = !!s.a[(i + me) % 4]; });
  const tm = g.teams[0]; [tm.prod, tm.spawnT, tm.devT] = s.me; Object.assign(tm.skills, s.me[3]);
  s.p.forEach(([o, prog, cap], i) => { const p = g.points[i]; p.owner = toLocal(o, me); p.prog = prog; p.capTeam = toLocal(cap, me); });
  const old = new Map(g.units.map(u => [u.id, u]));
  g.units = s.u.map(([id, team, type, x, y, hp, maxHp, lvl, cd, fx, fy, f, buffs, to, focus]) => {
    const u = old.get(id) || { id, x, y, atk: 0 }; // nesne korunur: seçim, yüz yönü ve yumuşatma sürsün
    if (Math.hypot(u.x - x, u.y - y) > 3) { u.x = x; u.y = y; }
    Object.assign(u, { team: toLocal(team, me), type: TYPES[type], nx: x, ny: y, hp, maxHp, lvl, cd, fx, fy, moving: !!(f & 1), hold: !!(f & 2), retreat: !!(f & 4), resting: !!(f & 8), mode: f & 16 ? 'move' : 'attack', stance: f & 32 ? 'sav' : 'sal', tx: to ? to[0] : null, ty: to ? to[1] : null, focus });
    BUFFS.forEach((k, i) => { u[k] = buffs[i]; });
    return u;
  });
  for (const e of s.e) g.events.push({ ...e, team: toLocal(e.team, me), ...(e.by === undefined ? {} : { by: toLocal(e.by, me) }), ...(e.ft === undefined ? {} : { ft: toLocal(e.ft, me) }) });
}

// İki paket arası: konumlar yumuşak kayar, sayaçlar yerelde akar
export function smooth(g, dt) {
  if (g.winner !== -1) return;
  const k = 1 - Math.exp(-dt * 11);
  for (const u of g.units) { u.x += (u.nx - u.x) * k; u.y += (u.ny - u.y) * k; u.cd = Math.max(0, u.cd - dt); }
  const tm = g.teams[0]; tm.spawnT += dt; for (const id in tm.skills) tm.skills[id] = Math.max(0, tm.skills[id] - dt);
}
