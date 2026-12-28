// Dosyasız, WebAudio ile üretilen kısa sesler. Mobilde ilk dokunuşta açılır.
let ac = null, muted = false;
export const audioContext = () => (ac && !muted && ac.state === 'running' ? ac : null);
export function unlockAudio() {
  try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch { /* ses yoksa sessiz devam */ }
}
export const setMuted = m => { muted = m; };
export const isMuted = () => muted;

function tone(freq, dur, type = 'square', vol = 0.05, slide = 0) {
  if (!ac || muted || ac.state !== 'running') return;
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur);
}

let lastHit = 0;
export function playEvent(e, myTeam) {
  const now = performance.now();
  if (e.type === 'hit') { if (now - lastHit < 60) return; lastHit = now; tone(180, 0.08, 'square', 0.035, -80); }
  else if (e.type === 'death') tone(220, 0.25, 'sawtooth', 0.04, -170);
  else if (e.type === 'capture') { const mine = e.team === myTeam; tone(mine ? 520 : 260, 0.18, 'triangle', 0.06); setTimeout(() => tone(mine ? 780 : 200, 0.25, 'triangle', 0.06), 120); }
  else if (e.type === 'skill') {
    if (e.skill === 'sifa') [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.18, 'sine', 0.05), i * 90));
    else if (e.skill === 'yagmur') { tone(120, 0.35, 'sawtooth', 0.05, -60); setTimeout(() => tone(90, 0.3, 'sawtooth', 0.05, -40), 140); }
    else if (e.skill === 'mehter') [0, 220, 440, 550].forEach((t, i) => setTimeout(() => tone(i === 3 ? 140 : 95, 0.22, 'triangle', 0.14, -40), t)); // davul
    else if (e.skill === 'kalkan') [392, 523, 659].forEach(f => tone(f, 0.9, 'sine', 0.04));
    else if (e.skill === 'kum') { tone(700, 0.9, 'sawtooth', 0.02, -550); tone(240, 1.0, 'sawtooth', 0.02, 260); }
    else { tone(130, 0.8, 'sawtooth', 0.07, 60); tone(196, 0.8, 'sawtooth', 0.05, 70); } // boru
  }
  else if (e.type === 'level' && e.team === myTeam) [660, 880, 1320].forEach((f, i) => setTimeout(() => tone(f, 0.16, 'triangle', 0.06), i * 80));
  else if (e.type === 'spawn' && e.team === myTeam) tone(400, 0.06, 'sine', 0.025);
}
export const alarmSound = () => [0, 260, 520].forEach(t => { setTimeout(() => tone(740, 0.13, 'square', 0.05), t); setTimeout(() => tone(520, 0.13, 'square', 0.05), t + 130); });
export const clickSound = () => tone(600, 0.05, 'sine', 0.04);
