// Hizmet çalışanı: uygulama kabuğunu önbelleğe alır, internetsiz çalıştırır.
// Yayında VERSION, derleme sırasında commit kimliğiyle değiştirilir (eski önbellek temizlensin diye).
const VERSION = 'dev';
const CACHE = 'sw-strateji-' + VERSION;
const FILES = [
  './', 'index.html', 'manifest.webmanifest',
  'src/main.js', 'src/online.js', 'src/room.js', 'src/relay.js', 'src/netstate.js', 'src/orders.js', 'src/config.js', 'src/sim.js', 'src/ai.js', 'src/iso.js', 'src/ground.js', 'src/buildings.js', 'src/banner.js', 'src/trees.js', 'src/fogview.js', 'src/ambient.js', 'src/input.js', 'src/fx.js', 'src/soldiers.js',
  'src/audio.js', 'src/sounds.js', 'src/camera.js', 'src/voice.js', 'src/voices.js', 'src/vision.js', 'src/mapgen.js', 'src/levels.js', 'src/tutorial.js', 'src/icons.js', 'src/look.js', 'src/gecit.js', 'src/kizgin.js', 'src/surpriz.js', 'src/hayvanlar.js', 'src/stats.js', 'src/volume.js', 'src/secim.js', 'src/alan.js', 'src/binakart.js', 'src/kredi.js', 'src/kredi-sahne.js', 'src/saka.js', 'src/sakalar.js',
  'yazi/baloo-800.woff2', 'yazi/baloo-800-ext.woff2',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png', 'icons/icon.svg',
];

self.addEventListener('install', e => {
  e.waitUntil(Promise.all([caches.open(CACHE), fetch('ses/liste.json').then(r => r.json())]).then(([c, ses]) => c.addAll([...FILES, 'ses/liste.json', ...ses])).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('sw-strateji-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Önbellek öncelikli; arka planda güncelle (bir sonraki açılışta yeni sürüm gelir)
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || e.request.url.endsWith('.mp4') /* Emeği Geçenler filmi: parça parça istenir, saklanmaz */ || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
