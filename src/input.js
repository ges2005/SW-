import { toTile, clampCam, minimapRect } from './iso.js';
import { orderMove, orderAttack, orderRetreat, orderRestore } from './orders.js';
import { isVisible } from './vision.js';

// Dokunmatik öncelikli kontrol (fare ile de aynı):
//   birime dokun               -> seçili değilken seç (seçiliye tekrar dokun = bırak); çift dokun: ekrandaki aynı türden hepsi
//   seçiliyken BAŞKA birime dokun -> seçimi o birimin yanına gönderir (onu seçime katmaz); çoklu seçim için çerçeve çiz
//   seçiliyken DÜŞMANA dokun   -> seçilenler yalnızca o hedefe odaklanır
//   üssüne dokun               -> (seçim yokken) hepsini seç
//   seçiliyken ÜSSE dokun      -> geri çekil (savaşı bırakıp koşar, varınca mevzi tutar); ayrıca ↩ Çekil düğmesi
//   boş yere dokun             -> seçili birimleri gönder (saldır); emirden sonra seçim kendiliğinden bırakılır
//   yetenek seçiliyken         -> parmağı bas = alanı göster (parmağın biraz üstünde), sürükle = ayarla, bırak = kullan
//   İKİ PARMAKLA tek dokunuş   -> seçimi bırakır (yetenek hedeflemeyi de iptal eder); seçim yoksa son emri (5 sn içinde) geri alır
//   boş yere ÇİFT dokun (tek parmak, art arda) -> (600 ms içinde) emri geri alır ve seçimi bırakır
//   boş yerde basılı tut       -> seçili birimler savaşmadan koşar (geri çekilme)
//   birimden sürükle, bırak    -> o birimi (seçiliyse tüm seçimi) bırakılan yere gönder
//   boş yerde sürükle          -> çerçeveyle seç
//   iki parmak                 -> kaydır + yakınlaştır   (fare: sağ tuşla sürükle, tekerlek)
export function bindInput(canvas, cam, getGame, ui) {
  const ptrs = new Map();
  let drag = null, pinch = null, holdTimer = null, lastTap = { id: -1, t: 0 }, lastOrder = null;
  const MOVE = 10, HOLD = 380;

  // Dokunma noktasını tuvalin çizim koordinatlarına çevirir (CSS boyutu çizim boyutundan farklı olsa da doğru kalır).
  const pos = e => {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * cam.w / r.width, y: (e.clientY - r.top) * cam.h / r.height };
  };
  const inMini = p => { const m = minimapRect(cam); return p.x >= m.x && p.x <= m.x + m.w && p.y >= m.y && p.y <= m.y + m.h; };
  const miniTo = p => {
    const m = minimapRect(cam), N = 24;
    const a = ((p.x - m.x) / m.w - 0.5) * 2 / 0.92, b = ((p.y - m.y) / m.h - 0.5) * 2 / 0.92;
    const i = N / 2 + (a + b) * N / 2, j = N / 2 + (b - a) * N / 2;
    cam.x = (i - j) * 32; cam.y = (i + j) * 16; clampCam(cam); ui.camMoved = true;
  };
  // Yetenek hedefi: dokunmatikte parmağın kapatmaması için alan parmağın 44 px üstünde gösterilir
  const aimAt = (p, e) => tileAt({ x: p.x, y: p.y - (e && e.pointerType === 'mouse' ? 0 : 44) });
  ui.aimFromEvent = e => aimAt(pos(e), e); // (yetenek düğmesinden sürüklerken hedefi hesaplamak için)
  const tileAt = p => { const t = toTile(cam, p.x, p.y); return { x: Math.max(0, Math.min(24, t.i)), y: Math.max(0, Math.min(24, t.j)) }; };

  // Parmağa uygun geniş dokunma alanı; gövdenin ortasına olan uzaklık ölçülür.
  function hitUnit(p, foe = false) {
    let best = null, bd = 1;
    for (const u of getGame().units) {
      if (foe ? u.team === 0 || !isVisible(ui.vision, u.x, u.y) : u.team !== 0) continue;
      const s = ui.project(u.x, u.y), big = u.type === 'dev';
      const d = Math.hypot(s.x - p.x, (s.y - (big ? 45 : 18) * cam.zoom) - p.y) / Math.max(foe ? 22 : 28, (big ? 60 : foe ? 30 : 40) * cam.zoom);
      if (d < bd) { bd = d; best = u; }
    }
    return best;
  }
  function hitBase(p) {
    const b = getGame().points.find(q => q.base && q.team === 0);
    if (!b) return false;
    const t = toTile(cam, p.x, p.y);
    return Math.hypot(t.i - b.x, t.j - b.y) < 1.4;
  }

  // Emir verir ve seçimi bırakır (başka birine dokununca önceki emir bozulmasın). Geri almak için önceki durumu saklar.
  const snap = ids => getGame().units.filter(u => ids.includes(u.id)).map(u => ({ u, tx: u.tx, ty: u.ty, mode: u.mode, hold: u.hold, retreat: u.retreat, focus: u.focus }));
  const sendTile = (ids, tx, ty, mode, p) => {
    const g = getGame();
    const before = snap(ids);
    orderMove(g, ids, tx, ty, mode);
    ui.pings.push({ x: tx, y: ty, mode });
    ui.selected.clear(); ui.order = mode === 'move' ? 'cekil' : 'git';
    lastOrder = { t: performance.now(), p, before };
  };
  const send = (ids, p, mode) => { const t = tileAt(p); sendTile(ids, t.x, t.y, mode, p); };
  // Geri çekil: seçili birimler en yakın kendi noktasına savaşmadan koşar; ↩ Çekil düğmesi de bunu çağırır
  ui.doRetreat = () => {
    const ids = [...ui.selected]; if (!ids.length) return false;
    const before = snap(ids);
    if (!orderRetreat(getGame(), ids)) return false;
    ui.selected.clear(); ui.usedRetreat = true; ui.order = 'cekil'; ui.toast = { text: '↩ Geri çekiliyorlar', t: performance.now() };
    lastOrder = { t: performance.now(), p: { x: -999, y: -999 }, before };
    return true;
  };
  const undoOrder = () => { // son emri geri al
    for (const b of lastOrder.before) { b.u.tx = b.tx; b.u.ty = b.ty; b.u.mode = b.mode; b.u.hold = b.hold; b.u.retreat = b.retreat; b.u.focus = b.focus; }
    orderRestore(lastOrder.before.map(b => [b.u.id, b.tx, b.ty, b.mode, b.hold, b.retreat, b.focus]));
    lastOrder = null; ui.selected.clear();
    ui.toast = { text: '↩ Emir geri alındı, seçim bırakıldı', t: performance.now() };
  };

  function selectBox(b) {
    ui.selected.clear();
    for (const u of getGame().units) {
      if (u.team !== 0) continue;
      const s = ui.project(u.x, u.y), cy = s.y - 18 * cam.zoom; // gövdenin ortası
      if (s.x >= b.x - 6 && s.x <= b.x + b.w + 6 && cy >= b.y - 6 && cy <= b.y + b.h + 6) ui.selected.add(u.id);
    }
  }

  function tapUnit(u, p) {
    const now = performance.now();
    if (lastTap.id === u.id && now - lastTap.t < 350) { // çift dokunma: ekrandaki aynı türden tüm birimler
      for (const v of getGame().units) {
        if (v.team !== 0 || v.type !== u.type) continue;
        const s = ui.project(v.x, v.y);
        if (s.x >= 0 && s.x <= cam.w && s.y >= 0 && s.y <= cam.h) ui.selected.add(v.id);
      }
      lastTap = { id: -1, t: 0 }; return;
    }
    if (ui.selected.size && !ui.selected.has(u.id)) { // seçiliyken başka birime dokun = seçimi onun yanına gönder (seçime katma)
      sendTile([...ui.selected], u.x, u.y, 'attack', p); lastTap = { id: -1, t: 0 };
      ui.toast = { text: 'Birimin yanına gidiyorlar', t: now }; return;
    }
    if (ui.selected.has(u.id)) ui.selected.delete(u.id); else ui.selected.add(u.id);
    lastTap = { id: u.id, t: now };
  }

  function tapGround(p) {
    const now = performance.now();
    // boşa çift dokunma: az önceki emri geri alır, seçim bırakılmış kalır
    // (emirden sonra seçim bırakıldığı için yakın zamanda boşa ikinci dokunuş yalnızca geri alma anlamına gelir; geniş pencere güvenli)
    if (lastOrder && now - lastOrder.t < 600 && Math.hypot(p.x - lastOrder.p.x, p.y - lastOrder.p.y) < 90) { undoOrder(); return; }
    const foe = ui.selected.size && hitUnit(p, true);
    if (foe) { // düşmana dokun = hepsi ona odaklansın
      const ids = [...ui.selected], before = snap(ids);
      orderAttack(getGame(), ids, foe.id); ui.selected.clear(); ui.order = 'saldir'; ui.toast = { text: '🎯 Hedef seçildi', t: now }; lastOrder = { t: now, p, before }; return;
    }
    if (ui.selected.size && hitBase(p)) { ui.doRetreat(); return; } // seçiliyken üsse dokun = geri çekil
    if (ui.selected.size) { send([...ui.selected], p, 'attack'); return; }
    if (hitBase(p)) getGame().units.forEach(u => { if (u.team === 0) ui.selected.add(u.id); }); // üsse dokun = hepsini seç
  }

  // İki parmakla tek dokunuş: seçim varsa bırakır; yoksa az önceki emri (5 sn içinde) geri alır.
  function twoFingerTap() {
    if (ui.aimSkill) { ui.aimSkill = null; ui.aim = null; ui.toast = { text: 'Yetenek iptal edildi', t: performance.now() }; }
    else if (ui.selected.size) { ui.selected.clear(); ui.toast = { text: 'Seçim bırakıldı', t: performance.now() }; }
    else if (lastOrder && performance.now() - lastOrder.t < 5000) undoOrder();
  }

  const mid = () => { const [a, b] = [...ptrs.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) }; };

  canvas.addEventListener('pointerdown', e => {
    canvas.setPointerCapture(e.pointerId);
    const p = pos(e); ptrs.set(e.pointerId, p);
    if (ptrs.size === 2) {
      clearTimeout(holdTimer); drag = null; ui.box = null; ui.arrow = null;
      const m = mid(); pinch = { d: m.d, z: cam.zoom, mx: m.x, my: m.y, d0: m.d, mx0: m.x, my0: m.y, t0: performance.now(), moved: false };
      return;
    }
    if (e.pointerType === 'mouse' && e.button === 2) { drag = { mode: 'pan', last: p }; return; }
    if (inMini(p)) { drag = { mini: true }; miniTo(p); return; }
    if (ui.aimSkill) { drag = { mode: 'aim' }; ui.aim = aimAt(p, e); return; } // yetenek hedefleme
    const u = hitUnit(p);
    drag = { start: p, last: p, mode: u ? 'unit' : 'wait', unit: u };
    if (!u && ui.selected.size) { // boş yerde basılı tut = koşarak git (savaşmaz)
      holdTimer = setTimeout(() => {
        if (drag && drag.mode === 'wait') { send([...ui.selected], p, 'move'); ui.usedRun = true; drag.mode = 'done'; if (navigator.vibrate) navigator.vibrate(15); }
      }, HOLD);
    }
  });

  canvas.addEventListener('pointermove', e => {
    if (!ptrs.has(e.pointerId)) return;
    const p = pos(e); ptrs.set(e.pointerId, p);
    if (pinch && ptrs.size === 2) { // iki parmak: yakınlaştır + kaydır
      const m = mid();
      cam.x -= (m.x - pinch.mx) / cam.zoom; cam.y -= (m.y - pinch.my) / cam.zoom;
      cam.zoom = pinch.z * m.d / pinch.d; pinch.mx = m.x; pinch.my = m.y;
      if (Math.abs(m.d - pinch.d0) > 14 || Math.hypot(m.x - pinch.mx0, m.y - pinch.my0) > 16) pinch.moved = true;
      clampCam(cam); ui.camMoved = true; return;
    }
    if (!drag) return;
    if (drag.mini) { miniTo(p); return; }
    if (drag.mode === 'aim') { ui.aim = aimAt(p, e); return; }
    if (drag.mode === 'pan') { cam.x -= (p.x - drag.last.x) / cam.zoom; cam.y -= (p.y - drag.last.y) / cam.zoom; drag.last = p; clampCam(cam); ui.camMoved = true; return; }
    const moved = Math.hypot(p.x - drag.start.x, p.y - drag.start.y);
    if (moved > MOVE) {
      clearTimeout(holdTimer);
      if (drag.mode === 'wait') drag.mode = 'box';
      if (drag.mode === 'unit') { drag.mode = 'arrow'; if (!ui.selected.has(drag.unit.id)) { ui.selected.clear(); ui.selected.add(drag.unit.id); } }
    }
    if (drag.mode === 'box') ui.box = { x: Math.min(p.x, drag.start.x), y: Math.min(p.y, drag.start.y), w: Math.abs(p.x - drag.start.x), h: Math.abs(p.y - drag.start.y) };
    if (drag.mode === 'arrow') { const s = ui.project(drag.unit.x, drag.unit.y); ui.arrow = { x0: s.x, y0: s.y - 18 * cam.zoom, x1: p.x, y1: p.y }; }
    drag.last = p;
  });

  const end = e => {
    const had = ptrs.delete(e.pointerId);
    clearTimeout(holdTimer);
    if (pinch) {
      if (ptrs.size < 2) { // iki parmakla tek sefer dokunma (kayma/yakınlaşma yok) = iptal
        if (!pinch.moved && performance.now() - pinch.t0 < 350) twoFingerTap();
        pinch = null;
      }
      drag = null; return;
    }
    if (!had || !drag) return;
    if (drag.mode === 'aim') { if (ui.aim && ui.cast(ui.aimSkill, ui.aim.x, ui.aim.y)) ui.usedSkill = true; ui.aimSkill = null; ui.aim = null; }
    else if (drag.mode === 'wait') tapGround(drag.last);
    else if (drag.mode === 'unit') tapUnit(drag.unit, drag.last);
    else if (drag.mode === 'box') { if (ui.box && ui.box.w > 14 && ui.box.h > 14) selectBox(ui.box); }
    else if (drag.mode === 'arrow') { const a = ui.arrow; if (a && Math.hypot(a.x1 - a.x0, a.y1 - a.y0) > 30) send([...ui.selected], { x: a.x1, y: a.y1 }, 'attack'); }
    ui.box = null; ui.arrow = null; drag = null;
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('lostpointercapture', end); // yakalama kaybolursa takılı parmak kalmasın
  canvas.addEventListener('wheel', e => { e.preventDefault(); cam.zoom *= e.deltaY < 0 ? 1.1 : 0.9; clampCam(cam); ui.camMoved = true; }, { passive: false });
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  window.addEventListener('keydown', e => { // masaüstü: ok tuşları / WASD ile kaydır
    const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!k || e.target.tagName === 'INPUT') return;
    cam.x += k[0] * 60 / cam.zoom; cam.y += k[1] * 40 / cam.zoom; clampCam(cam); ui.camMoved = true; e.preventDefault();
  });
}
