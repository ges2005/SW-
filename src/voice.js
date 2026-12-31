import { audioContext, channel, duck, loadSound as load, soundBuffer } from './audio.js';
import { VOICES, CRIES, LAFLAR } from './voices.js';

// Ordu sesleri: her ordu kendi dilinde konuşur. Kayıtlar ses/<ordu>-<anahtar>-<sıra>.mp3 dosyalarındadır (scripts/voices.py üretir).
export function loadVoices(armies) {
  for (const a of armies) for (const [key, lines] of Object.entries(VOICES[a])) lines.forEach((_, i) => load(`${a}-${key}-${i}`));
}
export function loadCries() { for (const [kind, n] of Object.entries(CRIES)) for (let i = 0; i < n; i++) load(`c-${kind}-${i}`); }

export const loadLaflar = () => LAFLAR.forEach((_, i) => load(`l-${i}`));

let busyUntil = 0, prevLine = '';
// Aynı anda tek ses: oyuncunun emir/uyarı sesleri (urgent) öncekini beklemez
// giant: aynı durumun dev sözü (dev… anahtarları) çalınır
export async function say(army, key, urgent = false, vol = 0.9, giant = false, pick = -1) {
  if (giant && VOICES[army]['dev' + key]) key = 'dev' + key;
  const ac = audioContext(), lines = VOICES[army][key], now = performance.now();
  if (!ac || !lines || !lines.length || (!urgent && now < busyUntil)) return;
  busyUntil = now + 900;
  let i = pick >= 0 ? pick : Math.floor(Math.random() * lines.length); if (pick < 0 && lines.length > 1 && `${army}-${key}-${i}` === prevLine) i = (i + 1) % lines.length;
  prevLine = `${army}-${key}-${i}`;
  loadVoices([army]);
  const d = await soundBuffer(prevLine); if (!d) return;
  busyUntil = performance.now() + d.duration * 1000 + (urgent ? 0 : 500);
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = d; g.gain.value = vol; s.connect(g).connect(channel('voice')); s.start(); duck(d.duration);
}

// Sataşma: kayıt tektir, her ordu kendi perdesinden söyler
export const PERDE = [1, 1.07, 1.15, 0.86];
export async function sayLaf(i, army) {
  const ac = audioContext(); if (!ac) return; const d = await soundBuffer(`l-${i}`); if (!d) return;
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = d; s.playbackRate.value = PERDE[army]; g.gain.value = 0.9; s.connect(g).connect(channel('voice')); s.start(); duck(d.duration); busyUntil = performance.now() + d.duration * 1000;
}

// Menüdeki şakaların sözleri: yenisi başlayınca eskisi susar; id yoksa yalnızca susar
let soz = null, sozNo = 0;
export async function sayLine(id, hiz = 1) {
  const n = ++sozNo; if (soz) { try { soz.stop(); } catch { /* bitmiş */ } soz = null; } const ac = audioContext(); if (!id || !ac) return;
  const d = await soundBuffer(id); if (!d || n !== sozNo) return; soz = ac.createBufferSource(); const g = ac.createGain(); soz.buffer = d; soz.playbackRate.value = hiz; g.gain.value = 0.95; soz.connect(g).connect(channel('voice')); soz.start(); duck(d.duration);
}

// Sözsüz düşman sesi: kendi sırası vardır, oyuncunun askerlerinin konuşmasını kesmez ve bekletmez
let cryUntil = 0;
async function cry(kind, vol, rest = 700) {
  const ac = audioContext(), now = performance.now(); if (!ac || now < cryUntil) return;
  cryUntil = now + rest; loadCries();
  const d = await soundBuffer(`c-${kind}-${Math.floor(Math.random() * CRIES[kind])}`); if (!d) return;
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = d; s.playbackRate.value = 0.94 + Math.random() * 0.12; g.gain.value = vol; s.connect(g).connect(channel('voice')); s.start();
}

// Oyuncu yalnızca kendi askerlerinin sözlerini duyar; düşmandan bağırma, ölme ve kükreme gelir
export function playVoiceEvent(e, game) {
  if (e.team === undefined || !game.teams[e.team]) return;
  if (e.team !== 0) {
    if (e.type === 'death') cry(e.unit === 'dev' ? 'dev' : 'olum', 0.45);
    else if (e.type === 'spawn' && e.unit === 'dev') cry('dev', 0.5);
    else if (e.type === 'skill' && !['sifa', 'yagmur'].includes(e.skill)) cry('bagir', 0.45);
    else if (e.type === 'hit' && e.unit && Math.random() < 0.05) cry(e.unit === 'dev' ? 'dev' : 'bagir', 0.28, 2500);
    return;
  }
  const a = game.teams[0].army;
  if (e.type === 'vet') say(a, 'kidemli', true);
  else if (e.type === 'death') say(a, 'olum', false, 0.9, e.unit === 'dev');
  else if (e.type === 'level') say(a, 'seviye', true, 0.9, false, VOICES[a].seviye.length === 3 ? e.lvl - 2 : -1); // yıldızın kendi sözü
  else if (e.type === 'spawn' && e.unit === 'dev') say(a, 'dev', true);
  else if (e.type === 'skill' && !['sifa', 'yagmur'].includes(e.skill)) say(a, 'guc', true);
}
