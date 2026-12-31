/* Blixtschack – två mobiler direkt mot varandra (WebRTC via PeerJS).
   PeerJS öppna server används bara för att mobilerna ska hitta varandra. */
(function (root) {
'use strict';
const PRE = 'blixtschack-1-', ABC = 'ABCDEFGHJKLMNPRSTUVXYZ';
let peer = null, con = null, h = {}, role = '', code = '', seen = 0, beat = 0, retry = 0, live = false, gen = 0;

const newCode = () => Array.from(crypto.getRandomValues(new Uint32Array(5)), n => ABC[n % ABC.length]).join('');
const tidy = s => String(s || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5);
function lib() {
  if (root.Peer) return Promise.resolve();
  return new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'vendor/peerjs.min.js'; s.onload = ok; s.onerror = () => { s.remove(); no(new Error('lib')); }; document.head.append(s); });
}
function up(v) { if (live === v) return; live = v; h[v ? 'up' : 'down'] && h[v ? 'up' : 'down'](); }
function wire(c) {
  const my = gen;
  c.on('open', () => { if (my !== gen) return c.close(); if (con && con !== c) { const o = con; con = c; try { o.close(); } catch (e) { /* redan stängd */ } } con = c; seen = Date.now(); up(true); });
  c.on('data', d => { if (my !== gen || c !== con) return; seen = Date.now(); if (d === 'p') { try { c.send('q'); } catch (e) { /* tappad */ } return; } if (d === 'q') return; if (d && typeof d === 'object' && h.msg) h.msg(d); });
  c.on('close', () => { if (my === gen && c === con) { con = null; up(false); again(); } });
  c.on('error', () => { if (my === gen && c === con) { con = null; up(false); again(); } });
}
function again() { if (role !== 'join' || retry) return; const my = gen; retry = setTimeout(() => { retry = 0; if (my === gen && !live) dial(); }, 2500); }
function dial() {
  if (!peer || peer.destroyed) return begin();
  if (peer.disconnected) { try { peer.reconnect(); } catch (e) { return begin(); } return again(); }
  wire(peer.connect(PRE + code, { reliable: true, serialization: 'json' })); again();
}
function begin() {
  const my = gen; if (peer) { try { peer.destroy(); } catch (e) { /* redan borta */ } }
  const opt = root.BS_PEER || {};
  peer = role === 'host' ? new root.Peer(PRE + code, opt) : new root.Peer(opt);
  peer.on('open', () => { if (my !== gen) return; h.ready && h.ready(); if (role === 'join') dial(); });
  peer.on('connection', c => { if (my === gen && role === 'host') wire(c); });
  peer.on('disconnected', () => { if (my === gen && !peer.destroyed) setTimeout(() => { if (my === gen && peer.disconnected && !peer.destroyed) { try { peer.reconnect(); } catch (e) { /* nytt försök senare */ } } }, 1500); });
  peer.on('error', e => {
    if (my !== gen) return;
    if (e.type === 'peer-unavailable') { h.err && h.err('saknas'); return again(); }
    if (e.type === 'unavailable-id') { h.err && h.err('upptagen'); return setTimeout(() => { if (my === gen && !live) begin(); }, 4000); }
    if (e.type === 'browser-incompatible') return h.err && h.err('webb');
    h.err && h.err('nat'); setTimeout(() => { if (my === gen && !live && (peer.destroyed || !peer.open)) begin(); }, 4000);
  });
}
async function open(r, c, handlers) {
  close(); const my = ++gen; role = r; code = c; h = handlers;
  try { await lib(); } catch (e) { return h.err && h.err('nat'); }
  if (my !== gen) return; begin();
  beat = setInterval(() => {
    if (!con) return; if (Date.now() - seen > 12000) { const c0 = con; con = null; try { c0.close(); } catch (e) { /* tappad */ } up(false); return again(); }
    try { con.send('p'); } catch (e) { /* märks av nästa slag */ }
  }, 3000);
}
function close() { gen++; clearInterval(beat); clearTimeout(retry); retry = 0; live = false; role = ''; if (con) { try { con.close(); } catch (e) { /* redan stängd */ } } con = null; if (peer) { try { peer.destroy(); } catch (e) { /* redan borta */ } } peer = null; }
function send(o) { if (!con || !live) return false; try { con.send(o); return true; } catch (e) { return false; } }
document.addEventListener('visibilitychange', () => { if (!document.hidden && role) { if (con) { seen = Math.max(seen, Date.now() - 8000); try { con.send('p'); } catch (e) { /* tappad */ } } else if (role === 'join') again(); } });
root.Net = { host: (c, hs) => open('host', c, hs), join: (c, hs) => open('join', c, hs), send, close, newCode, tidy, get live() { return live; }, get role() { return role; }, get code() { return code; } };
})(self);
