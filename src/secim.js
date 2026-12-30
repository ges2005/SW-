// Hızlı oyunun ayar düğmeleri: her ayar tek düğmedir, dokununca seçenekleri açılır, seçince kapanır.
import { svg } from './icons.js';

// ayarlar: { anahtar: { ad, get(), set(değer), list: [[değer, simge(ler), ad, açıklama], ...] } }
export function createPicker(dugmeler, pencere, ayarlar) {
  const kart = pencere.firstElementChild, kapat = () => { pencere.hidden = true; };
  const sim = i => `<span class="sm">${[].concat(i).map(k => svg(k)).join('')}</span>`;
  const show = () => { for (const [k, A] of Object.entries(ayarlar)) { const o = A.list.find(q => String(q[0]) === String(A.get())) || A.list[0]; dugmeler.querySelector(`[data-ayar="${k}"]`).innerHTML = `${sim(o[1])}<small>${A.ad}</small><b>${o[2]}</b>`; } };
  for (const k of Object.keys(ayarlar)) {
    const b = document.createElement('button'); b.dataset.ayar = k; b.setAttribute('aria-haspopup', 'dialog'); dugmeler.append(b);
    b.onclick = () => {
      const A = ayarlar[k]; kart.innerHTML = `<h3>${A.ad}</h3>`;
      for (const [v, i, ad, ac] of A.list) { const s = document.createElement('button'); s.dataset[k] = v; s.classList.toggle('on', String(v) === String(A.get())); s.innerHTML = `${sim(i)}<span><b>${ad}</b><small>${ac}</small></span>`; s.onclick = () => { A.set(v); show(); kapat(); }; kart.append(s); }
      pencere.setAttribute('aria-label', A.ad); pencere.hidden = false;
    };
  }
  pencere.addEventListener('click', e => { if (e.target === pencere) kapat(); }); // kartın dışına dokununca kapanır
  window.addEventListener('keydown', e => { if (e.key === 'Escape') kapat(); });
  show(); return { show, kapat };
}
