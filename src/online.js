// Çevrimiçi oyun yönetimi: oda, oyuncu listesi, başlatma, durum/emir trafiği. Arayüz çizmez; ui(...) ile haber verir.
// Kurucu oyunu kendi telefonunda çalıştırır. Boş ya da kopan köşeyi yapay zeka yönetir, oyuncu dönünce geri alır.
import { openRoom, PROTO, newCode } from './room.js';
import { createGame, step } from './sim.js';
import { createAI, stepAI } from './ai.js';
import { createVision, updateVision, isVisible } from './vision.js';
import { encode, createRemote, apply, smooth, seeAll } from './netstate.js';
import { applyOrder } from './orders.js';
import { CFG } from './config.js';
import { cleanLook } from './look.js';

const GONE = 8000, RATE = { direct: 0.1, relay: 0.17 };
const clean = s => String(s || '').replace(/[<>\u0000-\u001f]/g, '').trim().slice(0, 12) || 'Oyuncu';
const ARMY = a => (Number.isInteger(a) && CFG.armies[a] ? a : 0);
const session = { get: k => { try { return sessionStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch { /* sessiz */ } } };

// cb: { lobby(durum), start(game, isimler), toast(metin), closed(sebep) }
export async function hostRoom({ name, army, look, ai = true, diff = 'normal' }, cb) {
  const me = { id: 'kurucu', name: clean(name), army: ARMY(army), look: cleanLook(look) }, guests = []; // { id, name, army, off }
  const o = { role: 'host', code: newCode(), ai, diff, playing: false, game: null, names: [] };
  let ais = [], vis = {}, seatOf = new Map(), acc = {}, evs = {}, match = 0, start = null;
  const all = () => [me, ...guests];
  const freeArmy = (want, who) => { const used = all().filter(p => p !== who).map(p => p.army); return used.includes(want) ? [0, 1, 2, 3].find(a => !used.includes(a)) : want; };
  const lobby = () => ({ k: 'oda', v: PROTO, ai: o.ai, diff: o.diff, playing: o.playing, players: all().map(p => ({ id: p.id, name: p.name, army: p.army, off: !!p.off })) });
  const share = () => { const l = lobby(); for (const g of guests) room.send(g.id, { ...l, you: g.id }); cb.lobby({ ...l, you: 'kurucu', code: o.code, host: true, online: room.online(), direct: Object.fromEntries(guests.map(g => [g.id, room.direct(g.id)])) }); };
  const room = await openRoom(o.code, { host: true, onState: () => share(), on(from, m) {
    let g = guests.find(x => x.id === from);
    if (m.k === 'katil') {
      if (m.v !== PROTO) { room.send(from, { k: 'red', why: 'surum' }); return; }
      if (!g) {
        if (o.playing || guests.length >= 3) { room.send(from, { k: 'red', why: o.playing ? 'basladi' : 'dolu' }); return; }
        g = { id: from, name: clean(m.name), look: cleanLook(m.look) }; g.army = freeArmy(ARMY(m.army), g); guests.push(g); cb.toast(`${g.name} katıldı`);
      }
      g.left = false; share(); if (o.playing) room.send(from, begin(g)); return;
    }
    if (!g) return;
    if (m.k === 'ordu' && !o.playing) { g.army = freeArmy(ARMY(m.army), g); share(); }
    else if (m.k === 'cik') leave(g);
    else if (m.k === 'emir' && o.playing && !g.off) { const s = seatOf.get(from); if (s) applyOrder(o.game, s, m.o, (x, y) => isVisible(vis[s], x, y)); }
  } });

  function leave(g) {
    cb.toast(`${g.name} ayrıldı`); g.off = true; g.left = true;
    if (!o.playing) { guests.splice(guests.indexOf(g), 1); room.drop(g.id); }
    share();
  }
  const begin = g => ({ k: 'basla', n: match, ...start, seat: seatOf.get(g.id) });
  const beat = setInterval(() => {
    for (const g of [...guests]) {
      const off = !!g.left || room.heard(g.id) > GONE;
      if (off && !g.off) { cb.toast(o.playing ? `${g.name} koptu, yerine yapay zeka geçti` : `${g.name} koptu`); g.off = true; if (!o.playing) { guests.splice(guests.indexOf(g), 1); room.drop(g.id); } }
      else if (!off && g.off) { g.off = false; cb.toast(`${g.name} geri döndü`); }
    }
    share();
  }, 1500);

  Object.assign(o, {
    room,
    set(p) { if (p.army !== undefined) { me.army = freeArmy(ARMY(p.army), me); } if (p.ai !== undefined) o.ai = p.ai; if (p.diff) o.diff = p.diff; share(); },
    start() {
      for (const g of [...guests]) if (g.left) guests.splice(guests.indexOf(g), 1);
      if (!guests.length && !o.ai) return false;
      const spots = o.ai || guests.length === 3 ? [1, 2, 3] : guests.length === 1 ? [2] : [1, 3]; // 2 kişi karşılıklı köşelerde
      const order = guests.length === 1 ? [2] : guests.length === 2 ? [1, 3] : [1, 2, 3], armies = [me.army, -1, -1, -1], names = [me.name, 'Yapay zeka', 'Yapay zeka', 'Yapay zeka'], looks = [me.look, null, null, null];
      seatOf = new Map(guests.map((g, i) => [g.id, order[i]]));
      guests.forEach((g, i) => { armies[order[i]] = g.army; names[order[i]] = g.name; looks[order[i]] = g.look; });
      const left = [0, 1, 2, 3].filter(a => !armies.includes(a)); armies.forEach((a, i) => { if (a < 0) armies[i] = left.shift(); });
      const yer = [0, ...spots].map((_, i) => i); for (let i = yer.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [yer[i], yer[j]] = [yer[j], yer[i]]; } // herkes rastgele bir köşede başlar
      start = { seed: 1 + Math.floor(Math.random() * 999999), seats: [0, ...spots], yer, armies, names, looks };
      o.game = createGame({ ...start, humans: [0, ...seatOf.values()] }); o.game.multi = true; o.names = names; o.playing = true; match++;
      ais = spots.map(s => ({ seat: s, ai: createAI(s, o.diff) }));
      vis = Object.fromEntries(spots.map(s => [s, createVision()])); evs = Object.fromEntries(spots.map(s => [s, []])); acc = {};
      for (const g of guests) { updateVision(vis[seatOf.get(g.id)], o.game, seatOf.get(g.id)); room.send(g.id, begin(g)); }
      share(); cb.start(o.game, names, start, looks); return true;
    },
    // her simülasyon adımında çağrılır
    tick(dt) {
      if (!o.playing) return;
      const g = o.game, human = s => guests.some(p => !p.off && seatOf.get(p.id) === s);
      for (const a of ais) if (!human(a.seat)) stepAI(g, a.ai, dt);
      const n0 = g.events.length; step(g, dt);
      for (const p of guests) {
        const s = seatOf.get(p.id); evs[s].push(...g.events.slice(n0)); if (evs[s].length > 80) evs[s].splice(0, evs[s].length - 80);
        acc[s] = (acc[s] || 0) + dt; const every = room.direct(p.id) ? RATE.direct : RATE.relay;
        if (acc[s] + 1e-9 < every || p.off) continue;
        acc[s] = 0; if (g.teams[s].alive) updateVision(vis[s], g, s); else seeAll(vis[s], g);
        room.send(p.id, { k: 'd', n: match, i: ++o.snap, s: encode(g, s, vis[s], evs[s].splice(0)) }, { bulk: true });
      }
    },
    over() { // oyun bitti: son durum herkese ulaşsın
      const g = o.game; for (const p of guests) { const s = seatOf.get(p.id); if (!p.off) room.send(p.id, { k: 'd', n: match, i: ++o.snap, s: encode(g, s, vis[s], []) }); }
    },
    toLobby() { o.playing = false; o.game = null; for (const g of [...guests]) if (g.off) guests.splice(guests.indexOf(g), 1); share(); },
    waiting: hidden => { for (const g of guests) room.send(g.id, { k: 'bekle', on: hidden }); },
    async leave() { clearInterval(beat); for (const g of guests) room.send(g.id, { k: 'bitti' }); o.playing = false; await room.close(); },
    snap: 0,
  });
  share(); return o;
}

export async function joinRoom({ code, name, army, look }, cb) {
  const known = session.get('sw-oda-' + code); // sayfa yenilenirse aynı oyuncu olarak döner
  const o = { role: 'guest', code, playing: false, game: null, names: [], silent: 0, hold: false };
  let me = 0, match = 0, last = 0, inRoom = false, t0 = performance.now(), warned = false, ended = false;
  const hello = () => room.send('kurucu', { k: 'katil', v: PROTO, name: clean(name), army: ARMY(army), look: cleanLook(look) });
  const quit = why => { if (ended) return; ended = true; clearInterval(beat); o.playing = false; room.close(); cb.closed(why); };
  const room = await openRoom(code, { id: known || undefined, on(from, m) {
    if (ended) return;
    if (m.k === 'red') quit(m.why);
    else if (m.k === 'bitti') quit('kurucu');
    else if (m.k === 'bekle') o.hold = !!m.on;
    else if (m.k === 'oda' && Array.isArray(m.players)) {
      if (!inRoom) { inRoom = true; room.offer(); }
      if (o.playing && !m.playing) { o.playing = false; o.game = null; }
      o.names2 = m.players; cb.lobby({ ...m, code, host: false, online: true, direct: { kurucu: room.direct('kurucu') } });
    } else if (m.k === 'basla') {
      if (m.n === match && o.playing) return;
      match = m.n; last = 0; me = m.seat; o.game = createRemote(m, me); o.names = [0, 1, 2, 3].map(i => clean(m.names[(i + me) % 4])); o.playing = true; o.hold = false;
      cb.start(o.game, o.names, m, [0, 1, 2, 3].map(i => { const l = Array.isArray(m.looks) && m.looks[(i + me) % 4]; return l ? cleanLook(l) : null; })); // eski kurucu göndermezse ordunun kendi görünümü
    } else if (m.k === 'd') {
      if (!o.playing || m.n !== match) { if (m.n > match) hello(); return; }
      if (m.i <= last) return; last = m.i; o.hold = false; apply(o.game, m.s, me);
    }
  }, onState: () => {} });
  session.set('sw-oda-' + code, room.id);
  const beat = setInterval(() => {
    const quiet = room.heard('kurucu'); o.silent = inRoom ? quiet : 0;
    if (!inRoom) {
      hello(); const s = performance.now() - t0;
      if (s > 25000) quit(room.online() ? 'yok' : 'ag'); else if (s > 7000 && !warned && !room.online()) { warned = true; cb.toast('Sunucuya bağlanılıyor, bekle…'); }
    } else if (quiet > 6000) hello(); else room.send('kurucu', { k: 'p' });
    if (inRoom && quiet > 90000) quit('kurucu');
  }, 1500);
  Object.assign(o, {
    room,
    set(p) { if (p.army !== undefined) { army = p.army; room.send('kurucu', { k: 'ordu', army: ARMY(p.army) }); } },
    order: x => room.send('kurucu', { k: 'emir', o: x }),
    tick(dt) { if (o.playing && o.game && o.silent < 2500 && !o.hold) smooth(o.game, dt); },
    async leave() { if (ended) return; ended = true; clearInterval(beat); room.send('kurucu', { k: 'cik' }); o.playing = false; await room.close(); },
  });
  hello(); return o;
}
