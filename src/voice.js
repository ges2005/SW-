import { audioContext } from './audio.js';
import { VOICES } from './voices.js';

// Ordu sesleri: her ordu kendi dilinde konuşur. Kayıtlar ses/<ordu>-<anahtar>-<sıra>.mp3 dosyalarındadır (scripts/voices.py üretir).
const raw = new Map(), decoded = new Map();
export function loadVoices(armies) {
  for (const a of armies) for (const [key, lines] of Object.entries(VOICES[a])) lines.forEach((_, i) => {
    const id = `${a}-${key}-${i}`;
    if (!raw.has(id)) raw.set(id, fetch(`ses/${id}.mp3`).then(r => (r.ok ? r.arrayBuffer() : null)).catch(() => null));
  });
}
async function buffer(ac, id) {
  if (decoded.has(id)) return decoded.get(id);
  const b = await raw.get(id); if (!b) return null;
  const d = await new Promise((ok, no) => ac.decodeAudioData(b.slice(0), ok, no)).catch(() => null);
  decoded.set(id, d); return d;
}

let busyUntil = 0, prevLine = '';
// Aynı anda tek ses: oyuncunun emir/uyarı sesleri (urgent) öncekini beklemez, düşman sesleri daha kısıktır
// giant: aynı durumun dev sözü (dev… anahtarları) çalınır
export async function say(army, key, urgent = false, vol = 0.9, giant = false, pick = -1) {
  if (giant && VOICES[army]['dev' + key]) key = 'dev' + key;
  const ac = audioContext(), lines = VOICES[army][key], now = performance.now();
  if (!ac || !lines || (!urgent && now < busyUntil)) return;
  busyUntil = now + 900;
  let i = pick >= 0 ? pick : Math.floor(Math.random() * lines.length); if (pick < 0 && lines.length > 1 && `${army}-${key}-${i}` === prevLine) i = (i + 1) % lines.length;
  prevLine = `${army}-${key}-${i}`;
  loadVoices([army]);
  const d = await buffer(ac, prevLine); if (!d) return;
  busyUntil = performance.now() + d.duration * 1000 + (urgent ? 0 : 500);
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = d; g.gain.value = vol; s.connect(g).connect(ac.destination); s.start();
}

export function playVoiceEvent(e, game) {
  if (e.team === undefined || !game.teams[e.team]) return;
  const a = game.teams[e.team].army, mine = e.team === 0, vol = mine ? 0.9 : 0.45;
  if (e.type === 'vet' && mine) say(a, 'kidemli', true);
  else if (e.type === 'death' && (mine || Math.random() < 0.4)) say(a, 'olum', false, vol, e.unit === 'dev');
  else if (e.type === 'level' && mine) say(a, 'seviye', true, vol, false, VOICES[a].seviye.length === 3 ? e.lvl - 2 : -1); // yıldızın kendi sözü
  else if (e.type === 'spawn' && e.unit === 'dev') say(a, 'dev', mine, vol);
  else if (e.type === 'skill' && !['sifa', 'yagmur'].includes(e.skill)) say(a, 'guc', mine, vol);
}
