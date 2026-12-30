// Maç özeti: bitiş ekranında süre, yenilen düşman, kayıp, alınan nokta ve savaşın yıldızı
import { CFG } from './config.js';
import { drawSoldier } from './soldiers.js';
import { svg } from './icons.js';
const LAF = ['Bıyığının teli bile bozulmadı.', 'Terini silmeden bıyığını taradı.', 'Düşman onu görünce bıyığını kesti.', 'Akşama çorba ondan!', 'Annesi görse gurur duyardı.', 'Bıyığı kılıcından keskin.'];
export const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export function createStats() {
  const s = { yendi: 0, kayip: 0, aldi: 0 };
  return {
    s, event(e) { if (e.type === 'death') { if (e.team === 0) s.kayip++; else if (e.by === 0) s.yendi++; } else if (e.type === 'capture' && e.team === 0) s.aldi++; },
    show(el, game, look) {
      el.innerHTML = [['sure', clock(game.t), 'süre'], ['kafa', s.yendi, 'yenilen'], ['mezar', s.kayip, 'kayıp'], ['nokta', s.aldi, 'nokta']].map(([k, v, n], i) => `<div style="--i:${i}">${svg(k)}<b>${v}</b><small>${n}</small></div>`).join('');
      const best = game.units.filter(u => u.team === 0).sort((a, b) => b.lvl - a.lvl || (b.xp || 0) - (a.xp || 0))[0]; if (!best) return;
      const A = CFG.armies[game.teams[0].army], d = document.createElement('div'), c = document.createElement('canvas'); d.className = 'yildiz'; d.style.setProperty('--i', 4); c.width = c.height = 234;
      drawSoldier(c.getContext('2d'), { x: 104, y: 222, z: best.type === 'dev' ? 1.75 : 2.9, army: game.teams[0].army, type: best.type, lvl: best.lvl, id: 0, dir: 1, back: false, moving: false, cd: 0, t: 0.5, look });
      d.append(c); d.insertAdjacentHTML('beforeend', `<span><small>Savaşın yıldızı</small><b>${best.type === 'dev' ? A.dev : A.adlar[best.type]} ${'★'.repeat(best.lvl - 1)}</b><small>${LAF[Math.floor(Math.random() * LAF.length)]}</small></span>`); el.append(d);
    },
  };
}
