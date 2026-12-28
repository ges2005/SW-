// Ücretsiz, hesapsız ortak MQTT aktarma sunucuları üzerinden mesajlaşma (MQTT 3.1.1, QoS 0, WebSocket).
// Telefonlar farklı ağlarda olsa da çalışır. Mesajlar çağıran tarafından şifrelenir; sunucu yalnızca anlamsız bayt görür.
// Biri kapalıysa öteki çalışsın diye hepsine birden bağlanılır.
export const RELAYS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://mqtt.eclipseprojects.io/mqtt'];

const enc = new TextEncoder(), dec = new TextDecoder();
const str = s => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
export function packet(type, head, body = new Uint8Array(0)) {
  let n = head.length + body.length; const len = [];
  do { let d = n % 128; n = Math.floor(n / 128); if (n) d |= 128; len.push(d); } while (n);
  const out = new Uint8Array(1 + len.length + head.length + body.length);
  out.set([type, ...len, ...head]); out.set(body, 1 + len.length + head.length); return out;
}
// Akıştan tam paketleri ayırır: { packets: [[tür, gövde]], rest }
export function unpack(buf) {
  const packets = []; let i = 0;
  for (;;) {
    let n = 0, m = 1, j = i + 1, d;
    do { if (j >= buf.length || j > i + 4) return { packets, rest: buf.slice(i) }; d = buf[j++]; n += (d & 127) * m; m *= 128; } while (d & 128);
    if (j + n > buf.length) return { packets, rest: buf.slice(i) };
    packets.push([buf[i], buf.slice(j, j + n)]); i = j + n;
  }
}

// onMsg(baytlar, sunucuNo); dönen: { publish(konu, baytlar, sunucuNo?), up(): açık sunucular, close() }
export function openRelay(topic, onMsg, onState = () => {}) {
  const socks = []; let closed = false;
  RELAYS.forEach((url, k) => {
    let tries = 0;
    const connect = () => {
      if (closed) return;
      let ws, ping, rest = new Uint8Array(0);
      const retry = () => { clearInterval(ping); if (socks[k] === ws) { socks[k] = null; onState(); } if (!closed) setTimeout(connect, Math.min(15000, 1000 * 2 ** tries++)); };
      try { ws = new WebSocket(url, 'mqtt'); } catch { retry(); return; }
      ws.binaryType = 'arraybuffer';
      const dead = setTimeout(() => ws.close(), 8000);
      ws.onopen = () => ws.send(packet(0x10, [...str('MQTT'), 4, 2, 0, 50, ...str('bl' + Math.random().toString(36).slice(2, 14))]));
      ws.onmessage = e => {
        const add = new Uint8Array(e.data), all = new Uint8Array(rest.length + add.length); all.set(rest); all.set(add, rest.length);
        const r = unpack(all); rest = r.rest;
        for (const [t, b] of r.packets) {
          if (t >> 4 === 2) { if (b[1] !== 0) { ws.close(); return; } ws.send(packet(0x82, [0, 1, ...str(topic), 0])); }
          else if (t >> 4 === 9) { clearTimeout(dead); tries = 0; socks[k] = ws; ping = setInterval(() => ws.readyState === 1 && ws.send(packet(0xc0, [])), 25000); onState(); }
          else if (t >> 4 === 3) { const n = b[0] * 256 + b[1]; if (dec.decode(b.slice(2, 2 + n)) === topic) onMsg(b.slice(2 + n), k); }
        }
      };
      ws.onclose = () => { clearTimeout(dead); retry(); };
    };
    connect();
  });
  const live = () => RELAYS.map((_, k) => k).filter(k => socks[k] && socks[k].readyState === 1);
  return {
    up: live,
    publish(to, bytes, k) {
      const p = packet(0x30, str(to), bytes), list = live();
      for (const i of list.includes(k) ? [k] : list) socks[i].send(p);
    },
    close() { closed = true; for (const s of socks) if (s) s.close(); },
  };
}
