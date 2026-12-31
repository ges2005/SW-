// Bir binaya dokununca çıkan küçük kart: ne olduğu, kimin olduğu, sahibine ne kattığı. Sayılar CFG.buildings'ten gelir.
import { CFG } from './config.js';
import { capacity, captureTime, friend } from './sim.js';
import { drawBuilding, kindOf, wide } from './buildings.js';
import { armyOf, teamColor } from './iso.js';
import { svg } from './icons.js';

const NE = {
  ana: 'Askerlerin buradan çıkar. Düşerse oyun biter!',
  eko: 'Ekmeği bol: askerlerin daha çabuk gelir.',
  demirci: 'Kılıçlar burada bilenir: bütün ordun güçlenir.',
  kule: 'Yaklaşan düşmana kendiliğinden ok atar.',
  kisla: 'Koğuş dolusu yatak: çok daha fazla askerin olur.',
  saray: 'Haritanın kalbi! Çok asker besler, çabuk toplar.',
};
export const kazanc = (kind, yalnizYer) => { // [simge, yazı] listesi
  const B = CFG.buildings[kind], l = [['asker', `+${B.yer} asker`]]; if (yalnizYer) return l;
  if (B.hiz) l.push(['sure', `%${Math.round(B.hiz * 100)} hız`]); if (B.guc) l.push(['guc', `+%${Math.round(B.guc * 100)} güç`]); if (kind === 'kule' || kind === 'ana') l.push(['yagmur', 'Ok atar']);
  return l;
};
// owner: oyuncunun bildiği sahip (sis altında son gördüğü)
export function binaBilgi(g, p, owner) {
  const benim = owner === 0, ortak = !benim && friend(g, owner, 0), ad = CFG.buildings[p.kind].ad, ordu = owner > 0 ? CFG.armies[g.teams[owner].army].ad : '', sn = captureTime({ ...p, owner });
  return {
    ad, sahip: owner < 0 ? 'Boş' : benim ? 'Senin' : ortak ? 'Ortağının' : ordu, benim,
    ne: p.kind === 'ana' && ortak ? 'Ortağının evi. Düşerse yalnız kalırsın, gözün üstünde olsun!' : p.kind === 'ana' && !benim ? `Yaklaşanı vurur. Alırsan ${ordu} ordusu elenir!` : NE[p.kind],
    kazanc: kazanc(p.kind),
    not: benim ? (p.kind === 'ana' ? `Bütün binalarınla ${capacity(g, 0)} asker yerin var.` : '') : ortak ? 'Askerlerin burada da iyileşir.' : `Asker gönder, ${sn} saniyede senin.`,
  };
}

export function createCard(root, cam, ui) {
  root.innerHTML = '<canvas width="168" height="176"></canvas><div><h3></h3><p></p><div class="kz"></div><small></small></div>';
  const [cv, box] = root.children, [h3, ne, kz, not] = box.children, x = cv.getContext('2d'); let key = '';
  return {
    update(g, on, ownerOf, now) {
      const q = ui.info && g.points[ui.info.id]; if (ui.info && (!on || !q || now - ui.info.t > 7000 || ui.selected.size && !ui.info.hepsi || ui.aimSkill)) ui.info = null;
      root.hidden = !ui.info; if (root.hidden) { key = ''; return; }
      const owner = ownerOf(q), b = binaBilgi(g, q, owner), k = [ui.info.id, ui.info.t, owner, b.not].join();
      if (k !== key) { // yazılar yalnızca değişince yenilenir
        key = k; h3.textContent = b.ad; const s = document.createElement('em'); s.textContent = b.sahip; s.style.background = owner < 0 ? '#7b7f86' : teamColor(owner); h3.append(s); ne.textContent = b.ne; not.textContent = b.not; not.hidden = !b.not;
        kz.innerHTML = b.kazanc.map(([i, t]) => `<span>${svg(i)}${t}</span>`).join('');
        x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 168, 176); const big = wide(q); drawBuilding(x, kindOf(q), owner < 0 ? -1 : armyOf(owner), 84, big ? 148 : 142, big ? 1.02 : 1.3);
      }
      // binanın üstünde durur, ekrandan taşmaz; yukarıda yer yoksa altına geçer
      const s = ui.project(q.x, q.y), w = root.offsetWidth, h = root.offsetHeight, up = s.y - (wide(q) ? 128 : 96) * cam.zoom - h, y = up > 112 ? up : Math.min(cam.h - h - 120, s.y + 34 * cam.zoom);
      root.style.transform = `translate(${Math.round(Math.max(8, Math.min(cam.w - w - 8, s.x - w / 2)))}px,${Math.round(Math.max(60, y))}px)`;
    },
  };
}
