// Oda: 6 harfli kodla buluşma. Kurucu en çok 3 misafirle konuşur. Önce telefonlar arası doğrudan bağlantı (WebRTC) denenir;
// kurulana kadar ya da hiç kurulamazsa her şey şifreli olarak aktarma sunucularından geçer (relay.js).
import { openRelay } from './relay.js';

export const PROTO = 4; // iki uçta farklıysa oyun güncel değildir; ağ biçimi değişince artır
const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', STUN = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }];
export const newCode = () => [...crypto.getRandomValues(new Uint8Array(6))].map(b => ABC[b % ABC.length]).join('');
export const cleanCode = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
const rid = () => [...crypto.getRandomValues(new Uint8Array(6))].map(b => b.toString(16).padStart(2, '0')).join('');

// Koddan hem gizli konu adı hem şifre anahtarı türetilir: sunucudan bakan ne kodu ne içeriği (isim, IP) görür
async function secrets(code) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, ['deriveBits']);
  const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode('biyiklord-oda-v1'), iterations: 150000 }, base, 384));
  return { key: await crypto.subtle.importKey('raw', bits.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']), topic: 'bl/' + [...bits.slice(32)].map(b => b.toString(16).padStart(2, '0')).join('') };
}

// on(kimden, mesaj): gelen mesaj. Dönen: { send(kime, mesaj, { bulk }), direct(id), heard(id), online(), drop(id), close() }
// Kurucunun kimliği 'kurucu'. bulk: sık gönderilen durum paketi (tek sunucudan gider, yığılırsa atlanır)
export async function openRoom(code, { host = false, id = host ? 'kurucu' : rid(), on, onState = () => {} }) {
  const { key, topic } = await secrets(code), boot = rid(), peers = new Map(); let seq = 0, closed = false;
  const peer = pid => { let p = peers.get(pid); if (!p) { if (peers.size > 12) peers.delete(peers.keys().next().value); peers.set(pid, p = { id: pid, seen: new Set(), heard: 0, via: undefined, dc: null, pc: null }); } return p; };

  function receive(env, via) {
    const { f, s, m } = env || {}; if (typeof f !== 'string' || f === id || typeof s !== 'string' || !m || typeof m !== 'object' || closed) return;
    if (host ? f === 'kurucu' : f !== 'kurucu') return;
    const p = peer(f); if (p.seen.has(s)) return; // aynı mesaj birkaç sunucudan gelir
    p.seen.add(s); if (p.seen.size > 400) p.seen.delete(p.seen.values().next().value);
    p.heard = performance.now(); if (via !== undefined) p.via = via;
    if (m.k === 'sdp') answer(p, m); else on(f, m);
  }
  const relay = openRelay(`${topic}/${id}`, async (b, via) => {
    try { receive(JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, key, b.slice(12)))), via); } catch { /* bize ait olmayan ya da bozuk mesaj */ }
  }, onState);
  const isOpen = p => p.dc && p.dc.readyState === 'open';

  async function send(to, m, { bulk = false } = {}) {
    if (closed) return;
    const p = peer(to), text = JSON.stringify({ f: id, s: boot + seq++, m });
    if (isOpen(p) && m.k !== 'sdp') { if (!bulk || p.dc.bufferedAmount < 20000) p.dc.send(text); return; }
    const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(text)));
    const out = new Uint8Array(12 + c.length); out.set(iv); out.set(c, 12);
    relay.publish(`${topic}/${to}`, out, bulk ? p.via : undefined);
  }

  // --- doğrudan bağlantı ---
  function wire(p, dc) {
    dc.onopen = () => { p.dc = dc; onState(); };
    dc.onmessage = e => { try { receive(JSON.parse(e.data)); } catch { /* bozuk mesaj */ } };
    dc.onclose = () => { if (p.dc === dc) { p.dc = null; onState(); } };
  }
  function fresh(p) {
    if (p.pc) p.pc.close(); p.dc = null;
    const pc = p.pc = new RTCPeerConnection({ iceServers: STUN });
    pc.onconnectionstatechange = () => { if (p.pc === pc && ['failed', 'disconnected', 'closed'].includes(pc.connectionState)) { p.dc = null; onState(); } else if (p.pc === pc && pc.connectionState === 'connected' && p.ch && p.ch.readyState === 'open') { p.dc = p.ch; onState(); } };
    return pc;
  }
  const gathered = pc => new Promise(ok => { if (pc.iceGatheringState === 'complete') return ok(); pc.addEventListener('icegatheringstatechange', () => pc.iceGatheringState === 'complete' && ok()); setTimeout(ok, 2500); });
  async function offer() { // yalnızca misafir başlatır
    if (closed || typeof RTCPeerConnection === 'undefined') return;
    const p = peer('kurucu'), pc = fresh(p); p.ch = pc.createDataChannel('oyun'); wire(p, p.ch);
    try { await pc.setLocalDescription(await pc.createOffer()); await gathered(pc); if (p.pc === pc) send('kurucu', { k: 'sdp', d: pc.localDescription.toJSON() }); } catch { /* doğrudan bağlantı yoksa aktarma sürer */ }
  }
  async function answer(p, m) {
    try {
      if (!host) { if (p.pc && p.pc.signalingState === 'have-local-offer') await p.pc.setRemoteDescription(m.d); return; }
      if (typeof RTCPeerConnection === 'undefined') return;
      const pc = fresh(p); pc.ondatachannel = e => { p.ch = e.channel; wire(p, e.channel); };
      await pc.setRemoteDescription(m.d); await pc.setLocalDescription(await pc.createAnswer()); await gathered(pc);
      if (p.pc === pc) send(p.id, { k: 'sdp', d: pc.localDescription.toJSON() });
    } catch { /* aktarma sürer */ }
  }
  const retry = host ? 0 : setInterval(() => { const p = peer('kurucu'); if (!isOpen(p) && performance.now() - p.heard < 5000) offer(); }, 20000);

  return {
    id, code, send, offer,
    direct: pid => !!peers.get(pid) && !!isOpen(peers.get(pid)),
    heard: pid => (peers.get(pid) ? performance.now() - peers.get(pid).heard : Infinity),
    online: () => relay.up().length > 0, relays: () => relay.up(),
    drop(pid) { const p = peers.get(pid); if (p && p.pc) p.pc.close(); peers.delete(pid); },
    async close() { clearInterval(retry); await new Promise(r => setTimeout(r, 150)); closed = true; for (const p of peers.values()) if (p.pc) p.pc.close(); relay.close(); },
  };
}
