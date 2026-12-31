import { SFX, LOOP, PAD } from './sounds.js';

// Ses motoru: savaş sesleri, konuşmalar ve müzik ayrı kanallardan geçer. Kayıtlar ses/ klasöründedir (scripts/sfx.py, voices.py).
// Tarayıcı ilk dokunuşa kadar ses çalmaz; unlockAudio her dokunuşta çağrılır.
let ac = null, bus = null; const levels = { ses: 1, muzik: 1 }; // 0 = kapalı, 1 = oyunun ayarlandığı seviye
export const audioContext = () => (ac && levels.ses > 0 && ac.state === 'running' ? ac : null);
export function unlockAudio() {
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)(); const out = ac.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 5; out.connect(ac.destination);
      const ch = v => { const g = ac.createGain(); g.gain.value = v; g.connect(out); return g; }; bus = { sfx: ch(loud('ses')), voice: ch(loud('ses')), music: ch(0) }; mix();
    }
    if (ac.state !== 'running' && !document.hidden) ac.resume();
  } catch { /* ses yoksa sessiz devam */ }
}
export const channel = k => bus[k];
const ramp = (p, v, t = 0.25) => { p.cancelScheduledValues(ac.currentTime); p.setTargetAtTime(v, ac.currentTime, t); };
const loud = k => levels[k] ** 1.6; // kulak seviyeyi eğri duyar: çubuğun her yeri eşit fark ettirsin
export const setLevel = (k, v) => { levels[k] = v; if (bus) { ramp(bus.sfx.gain, loud('ses'), 0.03); ramp(bus.voice.gain, loud('ses'), 0.03); } mix(); };
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (ac) { if (document.hidden) ac.suspend(); else ac.resume(); } }); // arka planda müzik çalmaz

// ---- kayıtlar: bir kez indirilir, bir kez çözülür ----
const raw = new Map(), decoded = new Map();
export function loadSound(id) { if (!raw.has(id)) raw.set(id, fetch(`ses/${id}.mp3`).then(r => (r.ok ? r.arrayBuffer() : null)).catch(() => null)); return raw.get(id); }
export async function soundBuffer(id) {
  if (decoded.has(id)) return decoded.get(id);
  const b = await loadSound(id); if (!b) return null;
  const d = await new Promise((ok, no) => ac.decodeAudioData(b.slice(0), ok, no)).catch(() => null);
  decoded.set(id, d); return d;
}
export function loadEffects() { for (const [k, n] of Object.entries(SFX)) for (let i = 0; i < n; i++) loadSound(`s-${k}-${i}`); }

const lastAt = {}, lastPick = {};
// tür başına en az `gap` ms ara; perde her seferinde biraz değişir ki tekrar duyulmasın
export async function playSound(kind, vol = 0.5, { pan = 0, gap = 70, vary = 0.08, delay = 0 } = {}) {
  if (!audioContext()) return; const now = performance.now(); if (now - (lastAt[kind] || -1e9) < gap) return; lastAt[kind] = now;
  const n = SFX[kind]; let i = Math.floor(Math.random() * n); if (n > 1 && i === lastPick[kind]) i = (i + 1) % n; lastPick[kind] = i;
  const d = await soundBuffer(`s-${kind}-${i}`); if (!d || !audioContext()) return;
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = d; s.playbackRate.value = 1 + (Math.random() * 2 - 1) * vary; g.gain.value = vol; s.connect(g);
  if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = Math.max(-0.7, Math.min(0.7, pan)); g.connect(p).connect(bus.sfx); } else g.connect(bus.sfx);
  s.start(ac.currentTime + delay);
}

// ---- müzik: her ordunun sakin ve savaş katmanı aynı anda döner; savaş kızışınca ikinci katman açılır ve tempo hafifçe hızlanır.
// Ana ekranın (MENU) kendi hafif mehteri vardır, tek katmandır ----
export const MENU = 'menu';
let song = null, want = null, heat = 0, level = 1, duckUntil = 0;
const VOL = 0.3;
export function playMusic(army, vol = 1) { level = vol; want = army; mix(); }
export function setHeat(h) { if (Math.abs(h - heat) > 0.02) { heat = h; mix(); } }
export const duck = secs => { duckUntil = performance.now() + secs * 1000; mix(); setTimeout(mix, secs * 1000 + 60); }; // konuşma sırasında müzik kısılır
function mix() {
  if (!bus) return; const on = want !== null && levels.muzik > 0; ramp(bus.music.gain, on ? VOL * level * loud('muzik') * (performance.now() < duckUntil ? 0.45 : 1) : 0, 0.18);
  if (on && (!song || song.army !== want)) startSong(want);
  if (song && song.calm) { ramp(song.calm.gain.gain, 1 - 0.35 * heat, 0.7); if (song.war) ramp(song.war.gain.gain, heat, 0.7); for (const k of ['calm', 'war']) if (song[k]) ramp(song[k].src.playbackRate, 1 + 0.05 * heat, 1.2); }
}
async function startSong(army) {
  const old = song, me = song = { army }; const [a, b] = await Promise.all((army === MENU ? ['sakin'] : ['sakin', 'savas']).map(k => soundBuffer(`m-${army}-${k}`)));
  if (old && old.calm) for (const k of ['calm', 'war']) if (old[k]) { ramp(old[k].gain.gain, 0, 0.3); old[k].src.stop(ac.currentTime + 1.6); }
  if (song !== me || !a || (!b && army !== MENU)) return; const t = ac.currentTime + 0.1;
  const part = d => { const src = ac.createBufferSource(), gain = ac.createGain(); src.buffer = d; src.loop = true; src.loopStart = PAD; src.loopEnd = PAD + LOOP[army]; gain.gain.value = 0; src.connect(gain).connect(bus.music); src.start(t, PAD); return { src, gain }; };
  me.calm = part(a); if (b) me.war = part(b); mix();
}
export const musicState = () => ({ gain: bus ? { ses: bus.sfx.gain.value, muzik: bus.music.gain.value } : null, army: song && song.army, playing: !!(song && song.calm), heat, want });

// ---- olaylar ----
// at: { vol, pan } olayın ekrandaki yerine göre (uzaktaki savaş kısık duyulur)
export function playEvent(e, myTeam, at = { vol: 1, pan: 0 }) {
  const v = at.vol, o = { pan: at.pan }, mine = e.team === myTeam;
  if (e.type === 'hit') {
    if (e.unit === 'dev') playSound('gum', 0.75 * v, { ...o, gap: 120 });
    else if (e.unit === 'okcu' || !e.unit) { playSound('yay', 0.4 * v, { ...o, gap: 80 }); playSound('sap', 0.45 * v, { ...o, gap: 80, delay: 0.2 }); }
    else { playSound('celik', (e.unit === 'zirh' ? 0.36 : 0.44) * v, { ...o, gap: 65, vary: 0.12 }); if (e.k) playSound('tok', 0.4 * v, o); }
  }
  else if (e.type === 'death') { playSound('dus', 0.6 * v, { ...o, delay: 0.18 }); if (e.unit === 'dev') playSound('gum', 0.8 * v, { ...o, gap: 0, delay: 0.3 }); }
  else if (e.type === 'capture') playSound(mine ? 'aldik' : 'kaybettik', mine ? 0.6 : 0.42, { vary: 0, gap: 400 });
  else if (e.type === 'skill') playSound(e.skill, (e.skill === 'ofke' ? 0.4 : 0.62) * Math.max(0.5, v), { ...o, vary: 0, gap: 0 });
  else if (e.type === 'level' && mine) playSound('seviye', 0.5, { vary: 0 });
  else if (e.type === 'spawn' && mine) playSound('asker', 0.35);
}
export const alarmSound = () => playSound('alarm', 0.5, { vary: 0 });
// ilk dokunuşta ses motoru daha yeni uyanıyor olabilir: uyanınca çal
export const clickSound = () => { const tik = () => playSound('tik', 0.5, { gap: 30 }); if (ac && ac.state !== 'running') ac.resume().then(tik).catch(() => {}); else tik(); };
