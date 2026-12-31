// Credits penceresi: tuvalde BIYIK GECESİ (kredi-sahne.js), saati ve sesi kredi/film.mp4 verir. Film açılmazsa sahne sessiz sürer.
import { calm } from './fx.js';

// sesli(): müzik açık mı ve seviyesi (0-1); acildi/kapandi: ana ekranın müziği susup geri gelsin
export function createCredits(root, { sesli, acildi, kapandi }) {
  const q = s => root.querySelector(s), cv = q('canvas'), c = cv.getContext('2d'), not = q('p'), oyna = q('#kr-oyna'), son = q('#kr-son');
  const film = document.createElement('video'); film.playsInline = true; film.setAttribute('playsinline', ''); film.preload = 'none'; film.className = 'film'; root.prepend(film); // sayfaya bağlı değilse iPhone kareleri vermeyebilir
  let M = null, isaret = null, acik = false, bozuk = false, saat = 0, once = 0, kalite = 2, yavas = 0, n = 0;
  const hazirla = () => isaret || (isaret = import('./kredi-sahne.js').then(async m => { await m.yukle('kredi/'); M = m; }).catch(e => { isaret = null; throw e; })); // sahne ve fotoğraflar menü açılınca iner
  const cal = () => { const p = film.play(); if (p) p.catch(e => { if (e.name === 'NotSupportedError') bozuk = true; }); }; // dokunuş dışında engellenirse "devam" düğmesi çıkar
  film.onerror = () => { bozuk = true; };

  function boy() {
    const w = root.clientWidth, h = root.clientHeight, d = Math.min(window.devicePixelRatio || 1, kalite), z = Math.min(w / M.W, h / M.H);
    if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
    c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h); c.translate((w - M.W * z) / 2, (h - M.H * z) / 2); c.scale(z, z); c.beginPath(); c.rect(0, 0, M.W, M.H); c.clip();
  }
  function kare(simdi) {
    if (!acik) return; requestAnimationFrame(kare);
    const dt = Math.min(0.1, (simdi - once) / 1000); once = simdi; if (!M) return;
    const caliyor = !bozuk && !film.paused && !film.ended && film.readyState > 2;
    if (caliyor) { saat += dt; const f = film.currentTime - saat; saat += Math.abs(f) > 0.25 ? f : f * 0.1; } else if (bozuk || film.ended) saat += dt; // film saniyeyi kaba verirse arası yumuşar
    not.hidden = caliyor || bozuk || film.ended || film.paused; oyna.hidden = bozuk || film.ended || !film.paused; son.hidden = saat < M.SON - 1.5;
    if (dt < 0.1 && (yavas += dt, ++n === 60)) { if (yavas / n > 0.027 && kalite > 1) kalite -= 0.5; yavas = n = 0; } // yavaş telefonda çözünürlük düşer
    M.kaynak(film.readyState > 1 ? film : null); c.save(); boy(); M.ciz(c, saat); c.restore();
  }
  async function ac() {
    acik = true; root.hidden = false; root.classList.toggle('sakin', calm()); bozuk = false; saat = 0; not.hidden = false; not.textContent = 'Yükleniyor…'; oyna.hidden = son.hidden = true; acildi();
    const [acikMi, v] = sesli(); film.muted = !acikMi || !v; film.volume = v; if (!film.src) film.src = 'kredi/film.mp4'; film.currentTime = 0; cal(); // dokunuşun içinde başlamalı, yoksa telefon sese izin vermez
    once = performance.now(); requestAnimationFrame(kare);
    try { const gec = !M; await hazirla(); if (gec && acik && film.currentTime > 0.4) film.currentTime = 0; } catch { not.textContent = 'Yüklenemedi. İnternetini kontrol et.'; film.pause(); }
  }
  function kapat() { if (!acik) return; acik = false; root.hidden = true; film.pause(); kapandi(); }
  oyna.onclick = cal; q('#kr-bir').onclick = () => { kapat(); ac(); };
  for (const s of ['#kr-kapat', '#kr-tamam']) q(s).onclick = kapat;
  window.addEventListener('keydown', e => { if (e.key === 'Escape') kapat(); });
  document.addEventListener('visibilitychange', () => { if (acik && !bozuk && !film.ended) { if (document.hidden) film.pause(); else cal(); } });
  return { ac, kapat, hazirla: () => hazirla().catch(() => {}), acik: () => acik, durum: () => ({ saat, bozuk, film }), git: t => { saat = t; film.currentTime = t; } };
}
