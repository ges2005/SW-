import { toWorld, clampCam } from './iso.js';
import { calm } from './fx.js';

// Kamera hareketleri: savurma (parmak kalkınca kaymaya devam), yumuşak geçiş ve açılış turu. Dokunulduğu anda durur.
export function createRig(cam) {
  let vel = null, path = null; const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
  const rig = {
    get busy() { return !!path; },
    // dünya koordinatına (x, y) ve yakınlığa süzül; hareket azaltma açıksa hemen git
    glide(x, y, zoom = cam.zoom, secs = 0.7, done = null) { vel = null; const c = { ...cam, x, y, zoom }; clampCam(c); if (calm() || secs <= 0) { cam.x = c.x; cam.y = c.y; cam.zoom = c.zoom; path = null; if (done) done(); return; } path = { t: 0, secs, x0: cam.x, y0: cam.y, z0: cam.zoom, x1: c.x, y1: c.y, z1: c.zoom, done }; },
    toTile(i, j, zoom, secs, done) { const w = toWorld(i, j); rig.glide(w.x, w.y, zoom, secs, done); },
    fling(vx, vy) { if (calm()) return; const s = Math.hypot(vx, vy); if (s < 60) return; const k = Math.min(1, 2600 / s); vel = { x: vx * k, y: vy * k }; },
    // dokununca: savurma durur, geçiş varsa sonuna atlar (parmağın altındaki yer kaymasın)
    stop() { vel = null; if (path) { cam.x = path.x1; cam.y = path.y1; cam.zoom = path.z1; const d = path.done; path = null; if (d) d(); } },
    update(dt) {
      if (path) { path.t += dt / path.secs; const k = ease(Math.min(1, path.t)); cam.x = path.x0 + (path.x1 - path.x0) * k; cam.y = path.y0 + (path.y1 - path.y0) * k; cam.zoom = path.z0 * (path.z1 / path.z0) ** k; if (path.t >= 1) { const d = path.done; path = null; if (d) d(); } }
      else if (vel) { cam.x += vel.x * dt; cam.y += vel.y * dt; const f = Math.exp(-dt * 4.2); vel.x *= f; vel.y *= f; clampCam(cam); if (Math.hypot(vel.x, vel.y) < 12) vel = null; }
    },
  };
  return rig;
}
