// Ses ayarı: "Ses efektleri" (konuşmalar dahil) ve "Müzik" için aç/kapat düğmesi ve seviye çubuğu.
// Aynı satırlar duraklatma ekranında ve menüdeki ses penceresinde durur; biri değişince öteki de değişir. Tercih telefonda saklanır.
import { svg } from './icons.js';
import { setLevel, clickSound } from './audio.js';

const KINDS = {
  ses: { ad: 'Ses efektleri', on: 'ses', off: 'sessiz', key: 'sw-mute', shut: '1', open: '0', lv: 'sw-ses-seviye' },
  muzik: { ad: 'Müzik', on: 'muzik', off: 'muzikyok', key: 'sw-muzik', shut: '0', open: '1', lv: 'sw-muzik-seviye' },
};
export const DEFAULT = 70; // 70 = oyunun ayarlandığı seviye; üstü daha gür
const load = k => { try { return localStorage.getItem(k); } catch { return null; } };
const save = (k, v) => { try { localStorage.setItem(k, v); } catch { /* kayıt yoksa oturumluk */ } };
const clean = v => { const n = Math.round(Number(v) / 5) * 5; return v !== null && Number.isFinite(n) && n >= 5 && n <= 100 ? n : DEFAULT; };

// roots: satırların kurulacağı kutular; changed(durum): menü düğmesinin simgesi için
export function createVolume(roots, changed) {
  const st = {}, rows = [];
  const show = () => { for (const r of rows) { const { on, level } = st[r.k], v = on ? level : 0, K = KINDS[r.k]; r.btn.innerHTML = svg(on ? K.on : K.off); r.btn.setAttribute('aria-label', `${K.ad}: ${on ? 'Açık' : 'Kapalı'}`); r.ray.style.setProperty('--v', v / 100); r.ray.setAttribute('aria-valuenow', v); r.val.textContent = on ? v : 'Kapalı'; } changed(st); };
  const set = (k, v, on = v > 0) => { // v = 0 kapatır ama eski seviye unutulmaz; düğmeyle geri açılır
    const s = st[k], K = KINDS[k], was = s.on ? s.level : 0; s.on = on; if (v > 0) s.level = v; if ((s.on ? s.level : 0) === was) return;
    save(K.key, on ? K.open : K.shut); save(K.lv, s.level); setLevel(k, on ? s.level / DEFAULT : 0); show(); if (k === 'ses' && on) clickSound(); // yeni seviye hemen duyulsun
  };
  for (const k in KINDS) { const K = KINDS[k]; st[k] = { on: load(K.key) !== K.shut, level: clean(load(K.lv)) }; setLevel(k, st[k].on ? st[k].level / DEFAULT : 0); }
  for (const root of roots) for (const k in KINDS) {
    const row = document.createElement('div'); row.className = 'vol'; row.dataset.vol = k;
    row.innerHTML = `<button title="Aç/kapat"></button><div class="ad"><span>${KINDS[k].ad}</span><b></b></div><div class="ray" role="slider" tabindex="0" aria-label="${KINDS[k].ad} seviyesi" aria-valuemin="0" aria-valuemax="100"><i></i></div>`;
    const btn = row.firstChild, ray = row.lastChild, at = e => { const r = ray.getBoundingClientRect(), p = 14; set(k, Math.round(Math.max(0, Math.min(1, (e.clientX - r.left - p) / (r.width - 2 * p))) * 20) * 5); };
    btn.onclick = () => set(k, st[k].on ? 0 : st[k].level);
    let held = false; ray.onpointerdown = e => { held = true; try { ray.setPointerCapture(e.pointerId); } catch { /* yakalama yoksa da çalışır */ } at(e); }; ray.onpointermove = e => { if (held) at(e); }; ray.onpointerup = ray.onpointercancel = () => { held = false; };
    ray.onkeydown = e => { const d = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5 }[e.key]; if (d) { e.preventDefault(); e.stopPropagation(); set(k, Math.max(0, Math.min(100, (st[k].on ? st[k].level : 0) + d))); } };
    rows.push({ k, btn, ray, val: row.querySelector('b') }); root.append(row);
  }
  show(); return { set, state: st };
}
