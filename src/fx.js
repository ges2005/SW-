import { toScreen, teamColor, armyOf, star, ringRx, ringRy } from './iso.js';
import { CFG } from './config.js';
import { drawSoldier, drawMissile } from './soldiers.js';

// Görsel efektler: sim olaylarından üretilir, mantığa geri etki etmez.
export function createFx() {
  const list = [];
  return {
    add(e) {
      if (e.type === 'hit' && e.from) list.push({ k: 'shot', x: e.x, y: e.y, fx: e.from.x, fy: e.from.y, axe: armyOf(e.team) === 3 && e.from.unit, t: 0, life: 0.22, c: teamColor(e.team) });
      if (e.type === 'hit') for (let k = 0; k < 5; k++) list.push({ k: 'spark', x: e.x, y: e.y, a: Math.random() * 6.28, v: 1 + Math.random() * 2, t: 0, life: 0.35, c: teamColor(e.team) });
      if (e.type === 'death') list.push({ k: 'ghost', x: e.x, y: e.y, army: armyOf(e.team), unit: e.unit, lvl: e.lvl, dir: e.dir, t: 0, life: 0.9 });
      if (e.type === 'capture') list.push({ k: 'ring', x: e.x, y: e.y, t: 0, life: 0.9, c: teamColor(e.team) });
      if (e.type === 'skill') list.push({ k: 'skill', id: e.skill, x: e.x, y: e.y, r: e.r, over: !!e.over, t: 0, life: e.over || 1.1, c: CFG.skills[e.skill].renk });
      if (e.type === 'level') list.push({ k: 'level', x: e.x, y: e.y, n: e.lvl, t: 0, life: 1.3 });
      if (e.type === 'ping') list.push({ k: 'ping', x: e.x, y: e.y, t: 0, life: 0.6, c: e.mode === 'move' ? '#6cf' : '#fd5' });
      if (e.type === 'spawn') list.push({ k: 'puff', x: e.x, y: e.y, t: 0, life: 0.4, c: teamColor(e.team) });
    },
    update(dt) { for (let i = list.length - 1; i >= 0; i--) { list[i].t += dt; if (list[i].t >= list[i].life) list.splice(i, 1); } },
    draw(ctx, cam) {
      const z = cam.zoom;
      for (const f of list) {
        const r = f.t / f.life, s = toScreen(cam, f.x, f.y);
        ctx.globalAlpha = 1 - r;
        if (f.k === 'shot') {
          const a = toScreen(cam, f.fx, f.fy), q = toScreen(cam, f.x, f.y);
          const dx = q.x - a.x, dy = q.y - a.y; ctx.globalAlpha = 1;
          drawMissile(ctx, a.x + dx * r, a.y + dy * r - 27 * z - Math.sin(r * Math.PI) * 8 * z, Math.atan2(dy, dx), z, f.axe, r * 14);
        } else if (f.k === 'spark') {
          const d = f.v * r * 0.6;
          const q = toScreen(cam, f.x + Math.cos(f.a) * d, f.y + Math.sin(f.a) * d);
          ctx.fillStyle = '#fff'; ctx.fillRect(q.x - 2, q.y - 22 * z - r * 8, 4, 4);
        } else if (f.k === 'ghost') { // ölen asker geriye devrilip silinir
          ctx.globalAlpha = Math.min(1, (1 - r) * 2);
          drawSoldier(ctx, { x: s.x, y: s.y, z, army: f.army, type: f.unit, lvl: f.lvl, id: 0, dir: f.dir, back: false, moving: false, cd: 0, t: 0, fall: r });
        } else if (f.k === 'skill') { // alan etkili yetenek: yayılan dolgulu elips + türe özel parçacıklar
          // süren alan (şifa, yağmur): bitene kadar yerinde durur, parçacıklar tekrar tekrar iner/yükselir
          const grow = Math.min(1, f.over ? f.t * 4 : r * 3.5), fade = f.over ? Math.min(1, (f.life - f.t) * 2) : 1 - r;
          ctx.globalAlpha = fade * 0.24; ctx.fillStyle = f.c;
          ctx.beginPath(); ctx.ellipse(s.x, s.y, ringRx(f.r, z) * grow, ringRy(f.r, z) * grow, 0, 0, 7); ctx.fill();
          ctx.globalAlpha = fade; ctx.strokeStyle = f.c; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.ellipse(s.x, s.y, ringRx(f.r, z) * grow, ringRy(f.r, z) * grow, 0, 0, 7); ctx.stroke();
          for (let n = 0; n < 14; n++) { // parçacıklar (sabit rastgele konumlar)
            const wave = f.t * 1.1 + n * 0.31, r = f.over ? wave % 1 : f.t / f.life; // her parçacığın kendi turu, her turda yeni yer
            const a = n * 2.399 + (f.over ? Math.floor(wave) * 1.7 : 0), d = (0.25 + ((n * 37) % 70) / 100) * f.r; if (f.over) ctx.globalAlpha = fade * (1 - r * r);
            const q = toScreen(cam, f.x + Math.cos(a) * d, f.y + Math.sin(a) * d);
            if (f.id === 'sifa') { ctx.fillStyle = '#fff'; ctx.font = `${16 * z}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText('✚', q.x, q.y - 10 * z - r * 46 * z); }
            else if (f.id === 'yagmur') { const fall = Math.min(1, Math.max(0, r * 2 - (n % 5) * 0.12)); ctx.strokeStyle = '#ffd7a8'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(q.x - 6 * z, q.y - (1 - fall) * 90 * z - 24 * z); ctx.lineTo(q.x, q.y - (1 - fall) * 90 * z); ctx.stroke(); }
            else if (f.id === 'kum') { ctx.strokeStyle = '#f3d08a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(q.x + Math.sin(r * 9 + n) * 20 * z, q.y - (n % 4) * 12 * z, 17 * z, 6 * z, 0, r * 12 + n, r * 12 + n + 3.4); ctx.stroke(); }
            else if (f.id === 'kalkan') { ctx.fillStyle = '#fff'; const y = q.y - 70 * z * (1 - r), u = 7 * z; ctx.fillRect(q.x - u * 0.28, y - u, u * 0.56, u * 2.2); ctx.fillRect(q.x - u * 0.75, y - u * 0.5, u * 1.5, u * 0.56); }
            else { ctx.strokeStyle = f.id === 'mehter' ? '#ffd24a' : '#ff5a3c'; ctx.lineWidth = 3; const y = q.y - r * 50 * z; ctx.beginPath(); ctx.moveTo(q.x - 7 * z, y); ctx.lineTo(q.x, y - 9 * z); ctx.lineTo(q.x + 7 * z, y); ctx.stroke(); }
          }
        } else if (f.k === 'level') { // seviye atlama: altın halka ve yükselen yıldızlar
          ctx.strokeStyle = '#ffce3a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(s.x, s.y, (12 + 26 * r) * z, (6 + 13 * r) * z, 0, 0, 7); ctx.stroke();
          for (let k = 1; k < f.n; k++) star(ctx, s.x + (k - f.n / 2) * 22 * z, s.y - (80 + 34 * r) * z, 11 * z);
        } else if (f.k === 'ping') { // komut verilen yerde daralan halka
          ctx.strokeStyle = f.c; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.ellipse(s.x, s.y, (46 - 30 * r) * z, (23 - 15 * r) * z, 0, 0, 7); ctx.stroke();
        } else if (f.k === 'ring') { // ele geçirme dalgası
          ctx.strokeStyle = f.c; ctx.lineWidth = 4 * (1 - r) + 1;
          ctx.beginPath(); ctx.ellipse(s.x, s.y, (20 + 90 * r) * z, (10 + 45 * r) * z, 0, 0, 7); ctx.stroke();
        } else if (f.k === 'puff') {
          ctx.strokeStyle = f.c; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.ellipse(s.x, s.y, (10 + 24 * r) * z, (5 + 12 * r) * z, 0, 0, 7); ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    },
  };
}
