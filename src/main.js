import { CFG } from './config.js';
import { createGame, step, spawnProgress, prodBlock, ownedCount, unitCount, capacity, spawnInterval, buff, friend, mateOf, won as kazandi, IKIYE_IKI } from './sim.js';
import { createAI, stepAI, DIFFICULTY } from './ai.js';
import { render, toScreen, toWorld, clampCam, setArmies, setLooks, lookOf, teamColor } from './iso.js';
import { drawSoldier } from './soldiers.js';
import { say, sayLaf, sayLine, PERDE, loadVoices, loadCries, loadLaflar, playVoiceEvent } from './voice.js';
import { LAFLAR, VOICES } from './voices.js';
import { bindInput, lockPage } from './input.js';
import { createFx, calm } from './fx.js';
import { createRig } from './camera.js';
import { orderStop, orderStance, orderSkill, orderProd, setOrderSink } from './orders.js';
import { createVision, updateVision, isVisible, isSeen } from './vision.js';
import { seeAll } from './netstate.js';
import { hostRoom, joinRoom } from './online.js';
import { cleanCode } from './room.js';
import { LEVELS, ENEMY_SEATS, loadProgress, saveProgress } from './levels.js';
import { fillIcons, svg } from './icons.js';
import { createLookTab } from './look.js';
import { createGecit, gurAdi, NORMAL } from './gecit.js';
import { createSurpriz } from './surpriz.js';
import { lightAt } from './fogview.js';
import { createStats, clock } from './stats.js';
import { createVolume, createGurluk } from './volume.js';
import { createTutorial } from './tutorial.js';
import { createPicker } from './secim.js';
import { createCard } from './binakart.js';
import { createCredits } from './kredi.js';
import { createSaka } from './saka.js';
import { unlockAudio, playEvent, playSound, loadSound, playMusic, MENU, setHeat, musicState, loadEffects, clickSound, alarmSound } from './audio.js';

const $ = id => document.getElementById(id);
fillIcons();
const label = (el, icon, text) => { el.innerHTML = svg(icon); el.append(text); }; // simge + yazı
const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
const hud = document.getElementById('hud');
const msg = document.getElementById('msg');
let game = createGame();
let stats = createStats(), hudKey = '';
let ais = [], started = false, ended = false, current = null, tut = null;
let diff = 'normal', enemyCount = 3, mapMode = 'rand', army = 0, progress = loadProgress();
try { const d = localStorage.getItem('sw-diff'); if (d in DIFFICULTY) diff = d; const a = +localStorage.getItem('sw-ordu'); if (CFG.armies[a]) army = a; } catch { /* kayıt yoksa varsayılan */ }
const cam = { x: 0, y: 0, zoom: 1, w: 0, h: 0 };
const rig = createRig(cam), fx = createFx();
const vision = createVision();
const ui = { aimSkill: null, aim: null, usedSkill: false, cast: null, selected: new Set(), toast: null, box: null, arrow: null, pings: [], camMoved: false, usedRun: false, time: 0, groups: [[], [], []], fx, vision, rig, cheer: false, alpha: 1, quality: 2, project: (i, j) => toScreen(cam, i, j) };

// Çizim boyutu, tuvalin gerçek (CSS) boyutundan alınır; böylece iPhone Safari'de adres çubuğu açılıp kapanınca
// çizim ile dokunma koordinatları kaymaz. Yakınlaştırma yeniden boyutlandırmada sıfırlanmaz.
function fit() {
  const dpr = Math.min(window.devicePixelRatio || 1, [1.25, 2, 3][ui.quality]);
  cam.w = canvas.clientWidth || window.innerWidth; cam.h = canvas.clientHeight || window.innerHeight;
  canvas.width = Math.round(cam.w * dpr); canvas.height = Math.round(cam.h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
const kart = createCard($('bina'), cam, ui), bilinen = p => (isVisible(ui.vision, p.x, p.y) ? p.owner : ui.vision.known[p.id] ?? -1); // oyuncunun bildiği sahip
const defaultZoom = () => { cam.zoom = cam.w < 700 ? 0.7 : 1; };
function focusBase(secs = 0, t = 0) {
  const b = game.points.find(p => p.base && p.team === t), w = toWorld(b.x, b.y); rig.glide(w.x, w.y, cam.zoom, secs);
}
fit(); defaultZoom(); focusBase();
window.addEventListener('resize', fit);
if (window.visualViewport) window.visualViewport.addEventListener('resize', fit);
if (window.ResizeObserver) new ResizeObserver(fit).observe(canvas);
bindInput(canvas, cam, () => game, ui); lockPage(canvas);
for (const t of ['pointerdown', 'pointerup', 'click']) window.addEventListener(t, unlockAudio, true); // iPhone sesi ancak dokunuşta açar, uygulamadan dönünce yeniden ister
// Her düğme aynı tık sesini çıkarır; ses ve müzik seviyesi duraklatma ekranından ya da menüdeki hoparlörden ayarlanır
document.addEventListener('click', e => { if (e.target.closest && e.target.closest('button')) clickSound(); }, true); loadSound('s-tik-0');
const ses = createVolume([$('p-vol'), $('a-vol')], v => { $('m-sound').innerHTML = svg(v.ses.on || v.muzik.on ? 'ses' : 'sessiz'); });
const gurluk = createGurluk($('a-vol'), { ilk: NORMAL, ad: gurAdi, degisti(v, bitti) { if (bitti && (v === 0 || v === 100)) gecit.de(v ? 'gur-1' : 'gur-0', army); } }); // işe yaramaz ayar: ana ekrandaki bıyıklar
$('m-sound').onclick = () => { $('ayar').hidden = false; }; $('ayar').onclick = e => { if (e.target === $('ayar') || e.target.closest('#a-tamam')) $('ayar').hidden = true; };
// Duraklatma menüsü (☰): oyun açıkken simülasyon durur
let heat = 0, endAt = 0; // heat: savaşın kızışması (müzik), endAt: bitiş ekranının açılacağı an
let paused = false, online = null, watching = false; // online: çevrimiçi oda (online.js), watching: elendi, izliyor
const pauseEl = document.getElementById('pause');
const setPause = on => { if (on && (!started || ended)) return; paused = on; pauseEl.hidden = !on; $('p-restart').hidden = !!online; pauseEl.firstElementChild.textContent = online ? 'Menü (oyun sürüyor)' : 'Duraklatıldı'; if (on) { ui.aimSkill = null; ui.aim = null; } };
document.getElementById('menubtn').onclick = () => setPause(!paused);
$('p-resume').onclick = () => setPause(false);
$('p-restart').onclick = () => { setPause(false); startGame(current); };
const menuMusic = () => playMusic(MENU, 0.75); // ana ekranın hafif mehteri; ordunun kendi müziği savaşta çalar
loadSound('m-menu-sakin'); menuMusic(); // telefonlar ilk dokunuştan önce ses çalmaz
$('p-menu').onclick = () => { if (online && online.role === 'host' && online.playing && !confirm('Sen çıkarsan oyun herkes için biter. Çıkılsın mı?')) return;
  setPause(false); leaveOnline(); started = false; msg.hidden = true; buildLevels(); menu.hidden = false; menuMusic(); };
document.addEventListener('visibilitychange', () => {
  if (online) { if (online.waiting) online.waiting(document.hidden); if (!document.hidden) keepAwake(); return; } // çevrimiçi oyun duraklamaz; kurucu çıkarsa ötekiler bekler
  if (document.hidden) setPause(true);
}); // başka uygulamaya geçince otomatik duraklat

// Özel yetenekler: düğmeye dokun -> hedefleme (alanı göster, bırakınca kullan). Soğuma süresi düğme üstünde görünür.
ui.cast = (id, x, y) => { const ok = orderSkill(game, id, x, y); if (ok) { clickSound(); ui.lastCast = { id, x, y }; } return ok; };
const skillBtns = [...document.querySelectorAll('[data-skill]')];
const toast = text => { ui.toast = { text, t: performance.now() }; };
// İki kullanım: (1) dokun, sonra haritada basılı tutup ayarla, bırak; (2) düğmeyi basılı tutup doğrudan haritaya sürükle ve bırak
// (düğmenin yakınında bırakırsan iptal olur)
skillBtns.forEach(b => {
  let id = b.dataset.skill, drag = null, lastDrag = 0;
  b.addEventListener('pointerdown', e => {
    id = b.dataset.skill; // üçüncü düğme orduya göre değişir
    if (game.teams[0].skills[id] > 0) return; // hazır değilse sürükleme yok (tıklama kalan süreyi gösterir)
    drag = { x: e.clientX, y: e.clientY, active: false };
    try { b.setPointerCapture(e.pointerId); } catch { /* yakalama yoksa tıklama yolu çalışır */ }
  });
  b.addEventListener('pointermove', e => {
    if (!drag) return;
    if (!drag.active && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 14) { drag.active = true; ui.aimSkill = id; unlockAudio(); }
    if (drag.active) ui.aim = ui.aimFromEvent(e);
  });
  const end = e => {
    if (!drag) return;
    const d = drag; drag = null;
    if (!d.active) return; // basit dokunma: onclick halleder
    lastDrag = performance.now();
    const r = b.getBoundingClientRect();
    const cancel = e.type === 'pointercancel' || Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2)) < 50;
    if (cancel) toast('Yetenek iptal edildi'); else if (ui.aim && ui.cast(id, ui.aim.x, ui.aim.y)) ui.usedSkill = true;
    ui.aimSkill = null; ui.aim = null;
  };
  b.addEventListener('pointerup', end); b.addEventListener('pointercancel', end);
  b.onclick = () => {
    if (performance.now() - lastDrag < 500) return; // sürükleyip bırakmanın ardından gelen tıklamayı yok say
    id = b.dataset.skill;
    const left = game.teams[0].skills[id];
    if (left > 0) { toast(`${CFG.skills[id].ad}: ${Math.ceil(left)} sn sonra hazır`); return; }
    ui.aimSkill = ui.aimSkill === id ? null : id; ui.aim = null;
    if (ui.aimSkill) toast(`${CFG.skills[id].ad}: ${CFG.skills[id].ipucu ? CFG.skills[id].ipucu : 'alana bas, ayarla, bırak'}`);
  };
});
const showSkills = () => skillBtns.forEach(b => {
  const id = b.dataset.skill, S = CFG.skills[id], left = Math.max(0, game.teams[0].skills[id]);
  b.style.setProperty('--cd', (left / S.cd).toFixed(3));
  if (left > 0) b.classList.remove('hazir'); else if (b.classList.contains('cool') && started) b.classList.add('hazir');
  b.classList.toggle('cool', left > 0); b.classList.toggle('aim', ui.aimSkill === id);
  b.querySelector('small').textContent = left > 0 ? Math.ceil(left) : S.kisa;
});

// Seçim varken: ✋ Dur ve ↩ Çekil çubuğu; yeteneklerin üstünde kimlerin seçili olduğunu gösteren yuvarlak (dokununca seçim bırakılır)
const selBar = document.getElementById('sel'), selClear = document.getElementById('selclear');
document.getElementById('stop').onclick = () => { orderStop(game, [...ui.selected]); };
// Asker modu: seçililerin hepsi aynı moddaysa o düğme yanar. Seçim bırakılmaz, ardından emir verilebilir.
const stanceBtns = [...document.querySelectorAll('[data-stance]')];
stanceBtns.forEach(b => b.onclick = () => {
  orderStance(game, [...ui.selected], b.dataset.stance); ui.usedStance = true;
  toast(b.dataset.stance === 'sal' ? 'Saldırı: gördüğünün peşine düşer' : 'Savunma: yerini korur, geri döner');
});
const showStance = () => { const us = game.units.filter(u => ui.selected.has(u.id)); for (const b of stanceBtns) { const on = us.length > 0 && us.every(u => (u.stance || 'sal') === b.dataset.stance); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); } };
selClear.onclick = () => ui.selected.clear();
let selKey = '';
const groupBtns = [...document.querySelectorAll('[data-group]')];
groupBtns.forEach(b => b.onclick = () => { for (const u of game.units) if (u.type !== b.dataset.group) ui.selected.delete(u.id); });
function showSelected() {
  selClear.hidden = ui.selected.size === 0; if (selClear.hidden) { selKey = ''; return; }
  const n = {}; for (const u of game.units) if (ui.selected.has(u.id)) n[u.type] = (n[u.type] || 0) + 1;
  const list = Object.keys(CFG.types).filter(k => n[k]), key = game.teams[0].army + JSON.stringify(n); if (key === selKey) return; selKey = key;
  // tür tür yuvarlaklar: kaç tane tutulduğunu gösterir, dokununca yalnızca o tür seçili kalır
  $('groups').hidden = ui.selected.size < 2;
  for (const b of groupBtns) {
    const type = b.dataset.group; b.hidden = !n[type]; if (b.hidden) continue;
    const c = b.querySelector('canvas').getContext('2d'); c.clearRect(0, 0, 120, 120); b.querySelector('b').textContent = n[type]; b.title = `Yalnızca ${type === 'dev' ? 'dev' : unitName(type)} seç`;
    drawSoldier(c, { x: 54, y: 104, z: type === 'dev' ? 0.92 : 1.45, army: game.teams[0].army, type, lvl: 1, id: 0, dir: 1, back: false, moving: false, cd: 0, t: 0 });
  }
  const c = selClear.querySelector('canvas').getContext('2d'); c.clearRect(0, 0, 152, 152); c.font = "800 32px 'Baloo 2', sans-serif"; c.lineWidth = 6; c.strokeStyle = '#000'; c.fillStyle = '#fff'; c.textAlign = 'center';
  // tek tür: ortada büyük; iki tür: yan yana; daha çoğu: ikişerli iki sıra
  const at = list.length === 1 ? [[70, 118, 1.35]] : list.length === 2 ? [[44, 108, 0.95], [102, 108, 0.95]] : [[50, 72, 0.72], [100, 72, 0.72], [50, 134, 0.72], [100, 134, 0.72]];
  list.forEach((type, i) => { const [x, y, z] = at[i]; drawSoldier(c, { x: x - 6, y, z: type === 'dev' ? z * 0.62 : z, army: game.teams[0].army, type, lvl: 1, id: 0, dir: 1, back: false, moving: false, cd: 0, t: 0 }); c.lineWidth = 6; c.strokeStyle = '#000'; c.fillStyle = '#fff'; const tx = x + (list.length === 1 ? 26 : 14), ty = y + 4; c.strokeText(n[type], tx, ty); c.fillText(n[type], tx, ty); });
}

// Ana üs uyarısı: görünen bir düşman üsse (2'ye 2'de ortağınkine de) yaklaşınca ya da ele geçirmeye başlayınca. Dokununca kamera oraya gider.
const alarm = { on: false, seen: -1e9, said: -1e9, kim: 0 };
const tehlikede = t => { const b = game.teams[t].alive && game.points.find(p => p.base && p.team === t && p.owner === t); return !!b && ((b.capTeam >= 0 && !friend(game, b.capTeam, 0) && b.prog > 0) || game.units.some(u => !friend(game, u.team, 0) && isVisible(ui.vision, u.x, u.y) && Math.hypot(u.x - b.x, u.y - b.y) < 4.5)); };
function checkAlarm(now) {
  const live = started && !ended && game.winner === -1, m = live && mateOf(game, 0), kim = live && tehlikede(0) ? 0 : m && tehlikede(m.id) ? m.id : -1;
  if (kim >= 0) { alarm.seen = now; if (alarm.kim !== kim) { alarm.kim = kim; $('alarm').lastElementChild.firstChild.textContent = kim ? 'Ortağının üssü saldırı altında! ' : 'Ana üssün saldırı altında! '; } }
  const on = live && game.teams[alarm.kim].alive && now - alarm.seen < 2500;
  if (on && !alarm.on && now - alarm.said > 12000) { alarm.said = now; alarmSound(); if (!alarm.kim) setTimeout(() => say(game.teams[0].army, 'us', true), 650); if (navigator.vibrate) navigator.vibrate([120, 80, 120]); }
  alarm.on = on; ui.alarm = on && { team: alarm.kim }; $('alarm').hidden = !on;
}
$('alarm').onclick = () => { focusBase(0.6, alarm.kim); ui.camMoved = true; };
$('retreat').onclick = () => ui.doRetreat();

// Masaüstü kısayolları (isteğe bağlı): 1-3 grup seç, Ctrl+1-3 kaydet, S dur, Esc seçimi bırak
const alive = id => game.units.some(u => u.id === id);
const saveGroup = n => { ui.groups[n] = [...ui.selected].filter(alive); };
const recallGroup = n => { ui.groups[n] = ui.groups[n].filter(alive); ui.selected.clear(); ui.groups[n].forEach(id => ui.selected.add(id)); };
window.addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' || !started) return; // ad/kod yazarken kısayol çalışmasın
  if (e.key >= '1' && e.key <= '3') { const n = +e.key - 1; if (e.ctrlKey || e.metaKey) { e.preventDefault(); saveGroup(n); } else recallGroup(n); }
  else if (e.key === 's' || e.key === 'S') orderStop(game, [...ui.selected]);
  else if (e.key === 'Escape') { if (ui.selected.size || ui.aimSkill) { ui.selected.clear(); ui.aimSkill = null; ui.aim = null; } else setPause(!paused); }
  else if ('qwe'.includes(e.key.toLowerCase()) && e.key.length === 1) skillBtns['qwe'.indexOf(e.key.toLowerCase())].click();
});
const prodBtns = [...document.querySelectorAll('[data-prod]')];
const unitName = type => CFG.armies[game.teams[0].army].adlar[type] || CFG.types[type].label; // türün o ordudaki adı
// Seçili üretim kartında sıradaki birime kalan süre dolan bir çember olarak ve saniyeyle görünür (yer kalmayınca adı yazar, kart silikleşir)
const showProd = () => {
  const pr = spawnProgress(game, 0);
  prodBtns.forEach(b => {
    const on = game.teams[0].prod === b.dataset.prod, block = prodBlock(game, 0, b.dataset.prod);
    const half = b.dataset.prod === 'dev' && Math.floor(100 * game.teams[0].devT / (spawnInterval(game, 0) * CFG.types.dev.cost)); // yarım kalan dev
    b.classList.toggle('block', !!block && block !== 'dolu'); b.classList.toggle('dolu', block === 'dolu'); // yazı yerine siliklik: basılamaz / yer yok
    b.classList.toggle('on', on); b.classList.toggle('full', on && pr.full);
    b.style.setProperty('--pg', on && !pr.full ? (1 - pr.left / pr.total).toFixed(3) : '0');
    b.querySelector('small').textContent = on && !pr.full ? `${Math.ceil(pr.left)} sn` : half && !block ? `Dev %${half}` : unitName(b.dataset.prod);
  });
};
prodBtns.forEach(b => b.onclick = () => {
  const why = prodBlock(game, 0, b.dataset.prod);
  if (why === 'nokta') { toast(`${CFG.armies[game.teams[0].army].dev} için en az ${CFG.types.dev.minPoints} nokta gerekli`); return; }
  if (why === 'var') { toast(`${CFG.armies[game.teams[0].army].dev} zaten sahada`); return; }
  orderProd(game, b.dataset.prod); showProd(); });


// ---- Menü, bölümler, hızlı oyun ----
const menu = $('menu'), levelsEl = $('levels'), tutEl = $('tut'), spotEl = $('spot');
const tabs = { camp: $('tab-camp'), quick: $('tab-quick'), net: $('tab-net'), look: $('tab-look') };
const looks = createLookTab($, () => ({ army }), () => {});
const showTab = t => { Object.entries(tabs).forEach(([k, el]) => { el.hidden = k !== t; }); document.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === t)); };
document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => showTab(b.dataset.tab));

const playLevel = i => { unlockAudio(); startGame({ ...LEVELS[i], levelId: LEVELS[i].id, idx: i, army }); };
function buildLevels() { // bütün bölümler baştan açık; bitirilenler tik alır
  levelsEl.textContent = '';
  LEVELS.forEach((lv, i) => {
    const done = progress.done.includes(lv.id), b = document.createElement('button'), rakip = lv.enemies.length;
    b.className = 'level' + (done ? ' done' : ''); b.style.setProperty('--i', i);
    b.innerHTML = `<span class="num">${done ? svg('tamam') : lv.tutorial ? svg('okul') : lv.goal ? svg(lv.goal.tip === 'reis' ? 'tac' : 'kalkan') : i}</span>
      <span class="txt"><b>${lv.ad}</b><small>${lv.ipucu}</small></span>
      <span class="meta"><em class="pill d-${lv.diff}">${DIFFICULTY[lv.diff].label}</em><em class="pill">${rakip} rakip</em></span>`;
    b.onclick = () => playLevel(i);
    levelsEl.appendChild(b);
  });
}
const mark = (sel, attr, val) => document.querySelectorAll(sel).forEach(b => b.classList.toggle('on', b.dataset[attr] === String(val)));
// Ordu seçimi: her düğmede o ordunun piyonu
const armiesEl = $('armies');
const armyFace = i => { const c = document.createElement('canvas'); c.width = 192; c.height = 216; drawSoldier(c.getContext('2d'), { x: 88, y: 204, z: 2.9, army: i, type: 'piyon', lvl: 1, id: 0, dir: 1, back: false, moving: false, cd: 0, t: 0.5 }); return c; };
const pickArmy = i => { army = i; try { localStorage.setItem('sw-ordu', i); } catch { /* sessiz */ } unlockAudio(); loadVoices([i]); showQuick(); looks.mark(); say(i, 'sec', true); };
CFG.armies.forEach((a, i) => { const b = document.createElement('button'); b.className = 'chip'; b.dataset.army = i; b.append(armyFace(i), a.ad); b.onclick = () => pickArmy(i); armiesEl.append(b); });
const showQuick = () => {
  mark('[data-army]', 'army', army); const S = CFG.skills[CFG.armies[army].guc]; $('armynote').textContent = `${S.ad}: ${S.ipucu}`;
  picker.show(); };
// Zorluk, rakip sayısı ve harita: her biri tek düğme, seçenekleri açılır pencerede (secim.js)
const picker = createPicker($('ayarlar'), $('secim'), {
  diff: { ad: 'Zorluk', get: () => diff, set: v => { diff = v; try { localStorage.setItem('sw-diff', v); } catch { /* sessiz */ } }, list: [['kolay', 'kolay', 'Kolay', 'Rakipler ağırdan alır'], ['normal', 'normal', 'Normal', 'Dengeli kapışma'], ['zor', 'zor', 'Zor', 'Rakipler acımaz']] },
  en: { ad: 'Rakip', get: () => enemyCount, set: v => { enemyCount = v; }, list: [[1, 'kisi', '1 rakip', 'Teke tek, dikdörtgen harita'], [2, ['kisi', 'kisi'], '2 rakip', 'Üç ordu, üçgen harita'], [3, ['kisi', 'kisi', 'kisi'], '3 rakip', 'Dört ordu, kare harita'], ['2v2', 'dost', "2'ye 2", 'Bir ortağınla iki orduya karşı']] },
  map: { ad: 'Harita', get: () => mapMode, set: v => { mapMode = v; }, list: [['rand', 'karisik', 'Rastgele', 'Binaların yeri her oyunda değişir'], ['classic', 'pusula', 'Klasik', 'Hep aynı yerleşim']] },
});
$('play').onclick = () => {
  unlockAudio();
  startGame({ seed: mapMode === 'classic' ? 0 : 1 + Math.floor(Math.random() * 999999), enemies: ENEMY_SEATS[enemyCount] || [2, 3], ortak: enemyCount === '2v2', diff, army, aiDelay: 0 });
};

function startGame(cfg) {
  current = cfg;
  const mine = cfg.army || 0, armies = [0, 1, 2, 3]; armies[mine] = 0; armies[0] = mine; // seçilen ordu oyuncunun köşesine geçer
  const robotlar = cfg.ortak ? [1, ...cfg.enemies] : cfg.enemies;
  enter(createGame({ seed: cfg.seed, seats: [0, ...robotlar], armies, humans: [0], goal: cfg.goal, taraf: cfg.ortak ? IKIYE_IKI : null }), [looks.look]);
  const vs = cfg.enemies.map(t => CFG.armies[armies[t]].ad).join(', '), lv = LEVELS.find(l => l.id === cfg.levelId);
  if (!cfg.tutorial) banner(lv ? lv.ad : `${CFG.armies[mine].ad} ordusu`, cfg.goal ? (cfg.goal.tip === 'reis' ? 'Taçlı dev reisi yen' : `${cfg.goal.sure / 60} dakika kaleni koru`) : `Rakip: ${vs}`, lv ? lv.hikaye : cfg.ortak && `Ortağın: ${CFG.armies[armies[1]].ad}`);
  ais = robotlar.map(t => createAI(t, cfg.diff, cfg.aiDelay || 0));
  tut = cfg.tutorial ? createTutorial(game, cam, ui, $) : null; if (tut) ui.surpriz = null; // öğreticide şaka yok: dikkat dağılmasın
}
// Hazır bir oyuna girer (tek kişilik ya da çevrimiçi)
function banner(b, em, small) { const e = $('banner'); e.textContent = ''; for (const [t, x] of [['b', b], ['em', em], ['small', small]]) if (x) { const n = document.createElement(t); n.textContent = x; e.append(n); } e.hidden = true; void e.offsetWidth; e.hidden = false; clearTimeout(banner.t); banner.t = setTimeout(() => { e.hidden = true; }, calm() ? 1200 : 3400); }
function enter(g, seatLooks) {
  game = g; cam.field = g.field; const armies = g.teams.map(t => t.army), mine = armies[0];
  setArmies(armies); setLooks(seatLooks); stats = createStats(); hudKey = ''; $('banner').hidden = true; loadVoices([armies[0]]); loadCries();
  { const S = CFG.skills[CFG.armies[mine].guc], b = $('guc'); b.dataset.skill = CFG.armies[mine].guc; b.title = `${S.ad}: ${S.ipucu} (E)`; b.querySelector('b').innerHTML = svg(CFG.armies[mine].guc); }
  for (const b of prodBtns) { const c = b.querySelector('canvas').getContext('2d'), dev = b.dataset.prod === 'dev'; c.clearRect(0, 0, 198, 186); drawSoldier(c, { x: 88, y: dev ? 206 : 200, z: dev ? 1.62 : 2.95, army: mine, type: b.dataset.prod, lvl: 1, id: 0, dir: 1, back: false, moving: false, cd: 0, t: 0.5, look: seatLooks && seatLooks[0] }); }
  alarm.on = false; alarm.seen = -1e9; alarm.said = -1e9; $('alarm').hidden = true;
  ui.vision = createVision(); ui.info = null; elde = new Set(); saray = -1; ui.selected.clear(); ui.groups = [[], [], []]; ui.camMoved = false; ui.usedRun = false; ui.usedSkill = false; ui.usedRetreat = false; ui.aimSkill = null; ui.aim = null; ui.pings.length = 0;
  ais = []; tut = null; watching = false; ui.surpriz = surpriz;
  fit(); defaultZoom(); fx.clear(); heat = 0; endAt = 0; ui.cheer = false; loadEffects(); playMusic(mine);
  { const b = game.points.find(p => p.base && p.team === 0), w = toWorld(b.x, b.y), L = game.field.land, z = cam.zoom, cx = L.x + L.w / 2 - w.x, cy = L.y + L.h / 2 - w.y, k = Math.min(1, cam.w / z * 0.16 / Math.hypot(cx, cy)); // bakış kaleden biraz haritanın ortasına kayık: kale kenarda, önü açık görünür
    if (calm()) { rig.glide(w.x + cx * k, w.y + cy * k, z, 0); } else { cam.x = L.x + L.w / 2; cam.y = L.y + L.h / 2; cam.zoom = Math.max(0.28, Math.min(0.5, cam.w / L.w * 1.1)); rig.glide(w.x + cx * k, w.y + cy * k, z, 2.4); } } // açılış turu
  started = true; ended = false; paused = false; pauseEl.hidden = true; menu.hidden = true; msg.hidden = true;
}
function celebrate() {
  ui.cheer = true; ui.selected.clear(); playSound('zafer', 0.7, { vary: 0 }); const us = game.units.filter(u => u.team === 0), u = us[0] || game.points.find(p => p.base && p.team === 0);
  if (!calm()) rig.toTile(u.x, u.y, Math.max(cam.zoom, 0.95), 1.4); fx.add({ type: 'zafer', x: u.x, y: u.y, team: 0 });
}
function showEnd(won) {
  msg.hidden = false; ended = true; playMusic(game.teams[0].army, 0.5); if (!won) playSound('yenilgi', 0.6, { vary: 0 }); say(game.teams[0].army, won ? 'zafer' : 'olum', true);
  msg.firstChild.textContent = won ? 'Kazandın!' : mateOf(game, 0) ? 'Kaybettiniz' : online && game.winner > 0 ? `${online.names[game.winner]} kazandı` : 'Kaybettin';
  $('retry').hidden = !!online && online.role !== 'host'; $('retry').textContent = online ? 'Odaya dön' : 'Yeniden dene';
  if (online && online.role === 'host') online.over();
  $('msg-ic').innerHTML = svg(won ? 'kupa' : 'kirik'); stats.show($('stats'), game, looks.look);
  msg.classList.toggle('win', won); msg.classList.toggle('lose', !won);
  $('retry').classList.toggle('primary', !won);
  if (won && current.levelId && !progress.done.includes(current.levelId)) { progress.done.push(current.levelId); saveProgress(progress); }
  const nextLv = won && current.idx != null ? LEVELS[current.idx + 1] : null;
  $('next').hidden = !nextLv;
  $('next').onclick = () => startGame({ ...nextLv, levelId: nextLv.id, idx: current.idx + 1, army });
}
$('retry').onclick = () => { if (online) { online.toLobby(); backToRoom(); } else startGame(current); };
$('restart').onclick = () => { leaveOnline(); started = false; msg.hidden = true; buildLevels(); menu.hidden = false; menuMusic(); };
buildLevels(); showQuick(); showTab('camp');

// Kıdemli asker ölmek üzereyken
const surpriz = createSurpriz({ // haritadaki boş şeylere dokununca çıkan şakalar
  ekran: (i, j) => toScreen(cam, i, j), isik: (i, j) => lightAt(ui.vision, i, j), ordu: () => ({ army: game.teams[0].army, look: lookOf(0) }),
  soyle: (id, ordu) => sayLine(id, ordu === null ? 1 : PERDE[ordu]), ses: (ad, v) => playSound(ad, v), toz: (x, y) => fx.add({ type: 'dust', x, y }) });
const gecit = createGecit(document.querySelector('.brand'), { get: () => ({ army, look: looks.look, gur: gurluk.v }), soyle: (id, ordu) => sayLine(id, ordu === undefined ? 1 : PERDE[ordu]), ses: (ad, v) => playSound(ad, v) });
const VET = ['Reisi kaybediyoruuuz!', 'Usta gidiyor, yetişiiin!', 'Bıyıklar elden gidiyooor!'];
// Seçilen asker ve verilen emir seslendirilir
let lastSel = 0, selDev = false; // selDev: yalnızca dev seçili, kalın sesle konuşur
function voiceSelection() {
  const n = ui.selected.size, a = game.teams[0].army;
  if (ui.order) { say(a, ui.order, false, 0.9, selDev); ui.order = null; }
  if (n) selDev = game.units.every(u => u.type === 'dev' || !ui.selected.has(u.id));
  if (n > lastSel) say(a, 'sec', false, 0.9, selDev);
  lastSel = n;
}

// olayın ekrandaki yerine göre ses: ekran dışındaki savaş kısık ve yandan gelir
const hear = e => { const s = toScreen(cam, e.x, e.y), dx = (s.x - cam.w / 2) / cam.w, dy = (s.y - cam.h / 2) / cam.h, d = Math.hypot(dx, dy); return { vol: Math.max(0.15, 1 - Math.max(0, d - 0.35) * 1.1), pan: dx * 0.9 }; };
const kredi = createCredits($('kredi'), { sesli: () => { const m = ses.state.muzik; return [m.on, Math.min(1, m.level / 70)]; }, acildi: () => playMusic(null), kapandi: menuMusic });
let last = performance.now(), acc = 0, dustT = 0;
const DT = 1 / 20; let drawn = last, slow = 0, frames = 0;
let paradeAt = 0, tutKey = '';
// Üst bilgi: nokta, asker, üretim süresi, güç; değişen değer kısa süre büyür
function showHud(t) {
  const v = [ownedCount(game, t), `${unitCount(game, t)}/${capacity(game, t)}`, `${(spawnInterval(game, t) * CFG.types[game.teams[0].prod].cost).toFixed(0)}sn`, `+%${Math.round((buff(game, t) - 1) * 100)}`], key = v.join();
  if (key !== hudKey) { const old = hudKey.split(','); hudKey = key; hud.innerHTML = [['nokta', 'Nokta'], ['asker', 'Asker'], ['sure', 'Üretim'], ['guc', 'Güç']].map(([k, ad], i) => `<span title="${ad}" class="${old.length > 1 && old[i] !== String(v[i]) ? 'artti' : ''}">${svg(k)}<b>${v[i]}</b></span>`).join(''); }
  const G = started && !ended && game.goal, el = $('goal'); el.hidden = !G; if (!G) return;
  if (G.tip === 'dayan') { const m = `Dayan: ${clock(Math.max(0, G.sure - game.t))}`; if (el.dataset.k !== m) { el.dataset.k = m; label(el, 'sure', m); } }
  else { const u = game.units.find(q => q.id === G.id), f = u ? u.hp / u.maxHp : 0; if (el.dataset.k !== 'reis') { el.dataset.k = 'reis'; el.innerHTML = `${svg('tac')}Dev reis<i></i>`; } el.lastElementChild.style.setProperty('--g', f.toFixed(3)); }
}
// Elden çıkan bina ve el değiştiren saray haber verilir (sarayın sancağı her yerden görünür)
let elde = new Set(), saray = -1;
function watchPoints() {
  if (!started || ended || !game.teams[0].alive || game.winner !== -1) return;
  for (const p of game.points) {
    const B = CFG.buildings[p.kind];
    if (p.owner === 0) elde.add(p.id); else if (elde.delete(p.id)) toast(`${B.ad} elden gitti: -${B.yer} asker`);
    if (p.kind !== 'saray' || p.owner === saray) continue;
    saray = p.owner; if (saray === 0) banner('Saray senin!', `+${B.yer} asker, %${B.hiz * 100} hızlı üretim`, 'Şimdi koru, herkes peşinde'); else if (friend(game, saray, 0)) toast('Saray ortağında!'); else if (saray > 0) { toast(`Saray artık ${CFG.armies[game.teams[saray].army].ad} ordusunda!`); playSound('kaybettik', 0.35, { vary: 0 }); }
  }
}
function showTutorial(now) {
  const on = !!tut && !tut.finished() && started && !ended; tutEl.hidden = spotEl.hidden = !on; if (!on) { tutKey = ''; return; }
  if (!paused && !rig.busy && tut.update(now) === 'aferin') playSound('seviye', 0.5, { vary: 0 });
  if (tut.finished()) { tutEl.hidden = spotEl.hidden = true; ais.forEach(a => { a.delay = game.t + 8; }); banner('Savaş başlasın!', 'Düşman kalesini al'); return; }
  const key = tut.index + ':' + tut.praised; if (key !== tutKey) { tutKey = key; $('tut-ad').textContent = tut.ad; $('tut-text').textContent = tut.step.text; $('tut-n').textContent = `${tut.index + 1}/${tut.total}`; $('tut-skip').textContent = tut.step.done ? 'Atla' : 'Savaşa!'; $('tut-skip').classList.toggle('primary', !tut.step.done); tutEl.classList.toggle('oldu', tut.praised); $('tut-dots').innerHTML = Array.from({ length: tut.total }, (_, k) => `<i class="${k < tut.index || (k === tut.index && tut.praised) ? 'gecti' : k === tut.index ? 'simdi' : ''}"></i>`).join(''); }
  tut.draw(spotEl, now); tut.face($('tut-yuz'), now, game.teams[0].army, looks.look);
}
function frame(now) {
  if (kredi.acik()) { last = drawn = now; requestAnimationFrame(frame); return; } // credits ekranı kaplar, arkası çizilmez
  const run = started && (online || !paused);
  const real = run ? Math.min(0.25, Math.max(0, (now - last) / 1000)) : 0; acc += real; last = now; // efektler ve canlandırma ekran hızında, kurallar sabit adımda ilerler
  while (run && acc >= DT) { for (const u of game.units) { u.ox = u.x; u.oy = u.y; } if (online) online.tick(DT); else { if (!tut || tut.finished()) ais.forEach(a => stepAI(game, a, DT)); step(game, DT); } acc -= DT; } // öğreticide rakip bekler
  // yavaş cihazda önce çözünürlük ve süsler azalır, oyun akıcı kalır
  if (run && !document.hidden && now - drawn < 200) { slow += now - drawn; if (++frames === 120) { if (slow / frames > 27 && ui.quality > 0) { ui.quality--; fit(); } slow = frames = 0; } }
  rig.update(Math.min(0.1, (now - drawn) / 1000)); drawn = now; heat = Math.max(0, heat - real * 0.22); setHeat(started && !ended && !paused ? Math.min(1, Math.max(ui.alarm ? 0.7 : 0, heat)) : 0);
  if (real && (dustT += real) > 0.16) { dustT = 0; for (const u of game.units) if (u.moving && Math.random() < 0.6 && (u.team === 0 || isVisible(ui.vision, u.x, u.y))) fx.add({ type: 'dust', x: u.x, y: u.y }); }
  fx.update(real); ui.time += real; ui.alpha = started ? Math.min(1, acc / DT) : 1;
  if (watching && !(mateOf(game, 0) || {}).alive) seeAll(ui.vision, game); else updateVision(ui.vision, game, 0);
  // sis altındaki olayların efekti ve sesi oyuncuya sızmaz
  for (const e of game.events) stats.event(e);
  for (const e of game.events) if (e.team === 0 || isVisible(ui.vision, e.x, e.y)) {
    fx.add(e); playEvent(e, 0, hear(e)); playVoiceEvent(e, game); if (e.type === 'hit') heat = Math.min(1.6, heat + (e.team === 0 || e.ft === 0 ? 0.16 : 0.05));
    if (e.type === 'akin') { banner(`${e.n}. akın geliyor!`, 'Kaleni koru'); playSound('ofke', 0.4, { vary: 0 }); }
    if (e.type === 'vet' && e.team === 0 && VOICES[game.teams[0].army].kidemli.length) toast(VET[Math.floor(Math.random() * VET.length)]);
  }
  voiceSelection();
  game.events.length = 0;
  for (const id of [...ui.selected]) if (!game.units.some(u => u.id === id)) ui.selected.delete(id);
  render(ctx, cam, game, ui);
  if (started && (online || mateOf(game, 0))) drawNames();
  const t = 0; showProd(); showSkills();
  const tt = document.getElementById('toast'); tt.hidden = !(ui.toast && performance.now() - ui.toast.t < 1400); if (!tt.hidden) tt.textContent = ui.toast.text;
  selBar.hidden = ui.selected.size === 0; showSelected(); showStance(); checkAlarm(now);
  for (const pg of ui.pings.splice(0)) fx.add({ type: 'ping', ...pg });
  showHud(t); watchPoints(); kart.update(game, started && !ended && !paused, bilinen, now);
  const sd = $('seed'); sd.hidden = !(started && current && current.seed); if (!sd.hidden) sd.textContent = 'Harita #' + current.seed;
  if (started && !ended && game.winner !== -1) { // zaferde askerler sevinir, konfeti yağar; bitiş ekranı biraz sonra gelir
    if (!endAt) { endAt = calm() ? now : now + 2600; if (kazandi(game)) celebrate(); }
    if (now >= endAt) showEnd(kazandi(game));
  }
  if (online && started && !ended) {
    if (!watching && !game.teams[0].alive) { watching = true; toast((mateOf(game, 0) || {}).alive ? 'Kalen düştü! Şimdi sıra ortağında' : 'Elendin! Oyunun kalanını izliyorsun'); say(game.teams[0].army, 'olum', true); }
    const w = online.role === 'guest' && (online.hold ? 'Oyunu kuran uygulamadan çıktı, bekleniyor…' : online.silent > 3500 ? 'Bağlantı koptu, yeniden bağlanılıyor…' : '');
    $('netwait').hidden = !w; if (w) $('netwait').textContent = w;
  } else $('netwait').hidden = true;
  { const on = !!online && started && !ended; if (lafBtn.hidden === on) { lafBtn.hidden = !on; laflar.hidden = true; } lafBtn.classList.toggle('bekle', now - lafAt < 2000); }
  showTutorial(now);
  if (!menu.hidden) { if (now - paradeAt > (gecit.mesgul ? 12 : 32)) { paradeAt = now; gecit.ciz(now); if (!tabs.look.hidden) looks.draw(now); } }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
// ---- Arkadaşlarla (çevrimiçi) ----
const WHY = { surum: 'Oyun sürümleri farklı. İkiniz de oyunu tamamen kapatıp yeniden açın.', dolu: 'Oda dolu (en çok 4 kişi).', basladi: 'Bu odada oyun çoktan başladı.', yok: 'Oda bulunamadı. Kodu kontrol et; odayı kuran kişinin ekranı açık olmalı.', ag: 'Bağlantı sunucusuna ulaşılamadı. İnternetini kontrol et ya da başka bir ağ dene.', kurucu: 'Oyunu kuran kişi odadan çıktı.' };
const SITE = 'https://ges2005.github.io/SW-/';
let busy = false, lobbyState = null, lock = null, netAi = true;
try { $('net-name').value = localStorage.getItem('sw-isim') || ''; } catch { /* sessiz */ }
const keepAwake = async () => { try { if (online && navigator.wakeLock) lock = await navigator.wakeLock.request('screen'); } catch { /* desteklenmiyorsa ekran ayarı geçerli */ } };
const netNote = t => { $('net-note').textContent = t || ''; };
const showRoom = on => { $('net-join').hidden = on; $('net-room').hidden = !on; };
function backToRoom() { started = false; ended = false; msg.hidden = true; pauseEl.hidden = true; paused = false; menu.hidden = false; showTab('net'); menuMusic(); }
function leaveOnline() {
  if (!online) return; const o = online; online = null; setOrderSink(null); o.leave(); lobbyState = null; showRoom(false); netNote('');
  if (lock) { lock.release().catch(() => {}); lock = null; }
}
const netCb = {
  toast, lobby: l => { lobbyState = l; if (started && online && online.role === 'guest' && !l.playing) backToRoom(); drawRoom(); },
  start(g, names, st, seatLooks) { kredi.kapat(); saka.kapat(); anaMenu.hidden = true; current = { seed: st.seed }; enter(g, seatLooks); const m = mateOf(g, 0); banner(`${CFG.armies[g.teams[0].army].ad} ordusu`, 'Rakip: ' + names.filter((_, i) => g.teams[i].alive && !friend(g, i, 0)).join(', '), m && `Ortağın: ${names[m.id]}`); buildLaflar(); },
  laf: soyle,
  closed(why) { const o = online; online = null; setOrderSink(null); if (o) o.leave(); if (started) backToRoom(); showRoom(false); netNote(WHY[why] || 'Bağlantı kesildi.'); if (lock) { lock.release().catch(() => {}); lock = null; } },
};
const myName = () => { const n = $('net-name').value.trim(); try { localStorage.setItem('sw-isim', n); } catch { /* sessiz */ } return n; };
async function openNet(make) {
  if (busy) return; if (!myName()) { netNote('Önce adını yaz.'); $('net-name').focus(); return; }
  if (!(window.crypto && crypto.subtle && window.WebSocket)) { netNote('Bu tarayıcı çevrimiçi oyunu desteklemiyor.'); return; }
  busy = true; unlockAudio(); netNote('Bağlanılıyor…'); $('net-host').disabled = $('net-go').disabled = true;
  try { leaveOnline(); online = await make(); if (online.role === 'guest') setOrderSink(online.order); keepAwake(); if (online.role === 'host') netNote(''); }
  catch { online = null; netNote('Bağlantı kurulamadı, yeniden dene.'); }
  busy = false; $('net-host').disabled = $('net-go').disabled = false; drawRoom();
}
$('net-host').onclick = () => openNet(() => hostRoom({ name: myName(), army, look: looks.look, ai: netAi, diff }, netCb));
$('net-go').onclick = () => { const code = cleanCode($('net-code').value); if (code.length !== 6) { netNote('Oda kodu 6 harf olmalı.'); return; } openNet(() => joinRoom({ code, name: myName(), army, look: looks.look }, netCb)); };
$('net-code').oninput = () => { $('net-code').value = cleanCode($('net-code').value); };
$('net-leave').onclick = () => { leaveOnline(); };
$('net-start').onclick = () => { if (!online.start()) toast('En az 2 oyuncu gerekli (ya da yapay zekayı aç)'); };
$('net-ai').onclick = () => { netAi = !online.ai; online.set({ ai: netAi }); };
document.querySelectorAll('[data-takim]').forEach(b => { b.onclick = () => online.set({ takim: b.dataset.takim === '1' }); });
$('net-diff').onclick = () => { const k = Object.keys(DIFFICULTY); diff = k[(k.indexOf(online.diff) + 1) % k.length]; online.set({ diff }); showQuick(); };
async function sendLink(text, ek, done) { // telefonun paylaşma penceresi; yoksa panoya kopyalar
  const web = /^https?:$/.test(location.protocol) && !window.Capacitor, url = (web ? location.origin + location.pathname : SITE) + ek;
  try { if (navigator.share) await navigator.share({ title: 'BıyıkLord', text, url }); else { await navigator.clipboard.writeText(`${text}\n${url}`); done(); } } catch { /* vazgeçildi */ }
}
$('net-share').onclick = () => sendLink(`BıyıkLord odama gel! Oda kodu: ${online.code}`, '?oda=' + online.code, () => toast('Davet linki kopyalandı'));
// Ana ekranın sağ üstündeki menü
$('am-kredi').onclick = () => { anaMenu.hidden = true; kredi.ac(); };
const anaMenu = $('anamenu'), saka = createSaka($('saka'), anaMenu, { soyle: sayLine, ses: (ad, v) => playSound(ad, v) }); // menünün işe yaramayan tuşları
$('m-menu').onclick = () => { $('am-paylas').lastChild.textContent = 'Oyunu arkadaşına gönder'; anaMenu.hidden = false; kredi.hazirla(); saka.kayitlar.forEach(loadSound); };
anaMenu.onclick = e => { if (e.target === anaMenu || e.target.closest('#am-kapat')) anaMenu.hidden = true; };
$('am-ogren').onclick = () => { anaMenu.hidden = true; playLevel(LEVELS.findIndex(l => l.tutorial)); };
$('am-paylas').onclick = () => sendLink('BıyıkLord oynuyorum, sen de gel!', '', () => { $('am-paylas').lastChild.textContent = 'Link kopyalandı'; });
CFG.armies.forEach((a, i) => { const b = document.createElement('button'); b.className = 'chip'; b.dataset.netarmy = i; b.append(armyFace(i), a.ad); b.onclick = () => { pickArmy(i); if (online) online.set({ army: i }); }; $('net-armies').append(b); });
function drawRoom() {
  const l = lobbyState; if (!online || !l) { showRoom(false); return; }
  showRoom(true); $('net-code-big').textContent = l.code;
  const list = $('net-players'); list.textContent = '';
  // 2'ye 2: solda bakanın takımı, sağda rakipler; kurucu bir oyuncuya dokunarak ortağını değiştirir
  const kur = l.players[0], ort = l.players.find(p => p.id === l.es), A = [kur, ort], B = l.players.filter(p => p !== kur && p !== ort), benA = A.some(p => p && p.id === l.you), sira = l.takim ? [...(benA ? [A, B] : [B, A]).flatMap((t, k) => [k ? 'Rakip takım' : 'Senin takımın', t[0], t[1]])] : [0, 1, 2, 3].map(i => l.players[i]);
  list.classList.toggle('ikili', !!l.takim); document.querySelectorAll('[data-takim]').forEach(b => b.classList.toggle('on', (b.dataset.takim === '1') === !!l.takim)); $('net-takim').hidden = !l.host;
  for (const p of sira) {
    if (typeof p === 'string') { const h = document.createElement('li'); h.className = 'bos baslik' + (p[0] === 'R' ? ' rakip' : ''); h.textContent = p; list.append(h); continue; }
    const li = document.createElement('li'), n = document.createElement('b'), t = document.createElement('small');
    if (p) { li.style.setProperty('--c', CFG.armies[p.army].color); n.textContent = p.name + (p.id === l.you ? ' (sen)' : ''); t.textContent = `${CFG.armies[p.army].ad}${p === kur ? ' · kurucu' : ''}${p.off ? ' · bağlantı yok' : ''}`; if (l.takim && l.host && p !== kur) { li.setAttribute('role', 'button'); li.onclick = () => { clickSound(); online.set({ es: p.id }); }; } }
    else { li.className = 'bos'; n.textContent = l.ai || l.takim ? 'Yapay zeka' : 'Boş'; t.textContent = 'arkadaş bekleniyor'; }
    li.append(n, t); list.append(li);
  }
  const mine = l.players.find(p => p.id === l.you); document.querySelectorAll('[data-netarmy]').forEach(b => { const a = +b.dataset.netarmy; b.classList.toggle('on', !!mine && mine.army === a); b.disabled = l.players.some(p => p.id !== l.you && p.army === a); });
  $('net-start').hidden = !l.host; $('net-ai').hidden = !l.host || l.takim;
  label($('net-ai'), 'robot', `Boş yer: ${l.ai ? 'robot' : 'boş'}`); $('net-diff').textContent = `Zorluk: ${DIFFICULTY[l.diff].label}`; $('net-diff').hidden = !l.host || !(l.ai || l.takim);
  netNote(!l.online ? 'Sunucuya bağlanılıyor…' : l.host ? (l.players.length < 2 ? 'Linki arkadaşlarına gönder, katılınca burada görünürler.' : l.takim ? 'Ortağını değiştirmek için bir oyuncuya dokun.' : '') : 'Kurucunun başlatması bekleniyor…');
}
// ---- Laf atma ----
const lafBtn = $('lafbtn'), laflar = $('laflar'); let lafAt = -1e9;
function buildLaflar() { // ortağa giden laf yalnızca 2'ye 2'de çıkar
  laflar.textContent = ''; $('sozler').textContent = ''; loadLaflar();
  LAFLAR.forEach((l, i) => { if (l.ortak && !mateOf(game, 0)) return; const b = document.createElement('button'); b.textContent = l.soz; if (l.ortak) b.className = 'ortak'; b.onclick = () => { laflar.hidden = true; if (!online) return; lafAt = performance.now(); online.laf(i); soyle(0, i); }; laflar.append(b); });
}
lafBtn.onclick = () => { if (performance.now() - lafAt > 2000) laflar.hidden = !laflar.hidden; };
canvas.addEventListener('pointerdown', () => { laflar.hidden = true; });
function soyle(t, i) { // söyleyenin askeri, adı ve lafı sol üstte belirir
  if (!started || !game.teams[t]) return; const kutu = $('sozler'), d = document.createElement('div'), c = document.createElement('canvas'), y = document.createElement('div'), ad = document.createElement('small'), s = document.createElement('b'), a = game.teams[t].army;
  c.width = 132; c.height = 150; drawSoldier(c.getContext('2d'), { x: 60, y: 142, z: 2, army: a, type: 'piyon', lvl: 1, id: 0, dir: 1, back: false, moving: false, cd: 0, t: 0.5, look: lookOf(t) });
  d.style.setProperty('--c', teamColor(t)); ad.textContent = t ? online.names[t] : 'Sen'; s.textContent = LAFLAR[i].soz; y.append(ad, s); d.append(c, y); kutu.append(d); while (kutu.children.length > 3) kutu.firstChild.remove(); setTimeout(() => d.remove(), 3600); sayLaf(i, a);
}
// Ana noktaların üstünde oyuncu adları (ortağınki mavi)
function drawNames() {
  const ad = t => (online ? online.names[t] : friend(game, t, 0) && t ? 'Ortağın' : '');
  ctx.font = "800 15px 'Baloo 2', sans-serif"; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = '#000a'; ctx.fillStyle = '#fff';
  for (const p of game.points) if (p.base && p.team !== undefined && isSeen(ui.vision, p.x, p.y)) { const s = toScreen(cam, p.x, p.y), y = s.y + 48 * cam.zoom; ctx.fillStyle = p.team && friend(game, p.team, 0) ? '#9fe0ff' : '#fff'; ctx.strokeText(ad(p.team), s.x, y); ctx.fillText(ad(p.team), s.x, y); }
  ctx.textAlign = 'start';
}
{ const c = cleanCode(new URLSearchParams(location.search).get('oda')); if (c.length === 6) { $('net-code').value = c; showTab('net'); netNote('Adını yaz ve Katıl\'a dokun.'); } }

$('tut-skip').onclick = () => { if (tut) tut.skip(); };
window.__game = () => ({ game, cam, ui, online, rig, tut, music: musicState(), kredi, saka, gecit, gurluk }); // test/hata ayıklama için

// PWA: internetsiz çalışma için hizmet çalışanı (yalnızca https ya da localhost'ta kayıt olur)
if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
