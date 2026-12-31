/* Blixtschack – effekter på canvas och ljud från WebAudio. Inga ljudfiler. */
(function (root) {
'use strict';
const calm = () => root.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const rand = (a, b) => a + Math.random() * (b - a);
let cv, g, W = 0, H = 0, items = [], raf = 0, last = 0, origin = () => ({ x: 0, y: 0, s: 40 });

function init(canvas, toXY) { cv = canvas; g = cv.getContext('2d'); origin = toXY; size(); addEventListener('resize', size); }
function size() {
  if (!cv) return; const d = Math.min(2, devicePixelRatio || 1); W = cv.offsetWidth; H = cv.offsetHeight;
  cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0);
}
function add(life, draw) { if (!cv) return; items.push({ t: 0, life, draw }); if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } }
function tick(n) {
  const dt = Math.min(.05, (n - last) / 1000); last = n; g.clearRect(0, 0, W, H);
  items = items.filter(i => { i.t += dt; if (i.t < 0) return true; if (i.t >= i.life) return false; g.save(); i.draw(i.t / i.life, dt); g.restore(); return true; });
  if (items.length) raf = requestAnimationFrame(tick); else { raf = 0; g.clearRect(0, 0, W, H); }
}
/* delar som flyger */
function burst(q, col, n, o = {}) {
  if (calm()) n = Math.ceil(n / 4);
  const c = origin(q), ps = Array.from({ length: n }, () => { const a = rand(0, 6.283), v = rand(.6, 3.6) * c.s * (o.v || 1); return { x: c.x, y: c.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up || 0) * c.s, r: rand(.04, .13) * c.s * (o.r || 1), c: col[Math.floor(Math.random() * col.length)], a: rand(0, 6), w: rand(-9, 9) }; });
  add(o.life || .7, (k, dt) => { for (const p of ps) { p.vy += (o.grav === undefined ? 7 : o.grav) * c.s * dt; p.vx *= .985; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.w * dt; g.globalAlpha = 1 - k * k; g.fillStyle = p.c; g.save(); g.translate(p.x, p.y); g.rotate(p.a); if (o.round) { g.beginPath(); g.arc(0, 0, p.r, 0, 7); g.fill(); } else g.fillRect(-p.r, -p.r, p.r * 2, p.r * 2); g.restore(); } });
}
function ring(q, col, size = 1.2, life = .45, width = .16) {
  const c = origin(q); add(life, k => { const e = 1 - (1 - k) ** 3; g.globalAlpha = 1 - k; g.strokeStyle = col; g.lineWidth = c.s * width * (1 - k) + 1; g.beginPath(); g.arc(c.x, c.y, c.s * size * e, 0, 7); g.stroke(); });
}
function flash(col, a = .7, life = .28) { if (calm()) return; add(life, k => { g.globalAlpha = a * (1 - k); g.fillStyle = col; g.fillRect(0, 0, W, H); }); }
function boltPath(x0, y0, x1, y1, n, j) { const p = [[x0, y0]]; for (let i = 1; i < n; i++) { const k = i / n; p.push([x0 + (x1 - x0) * k + rand(-j, j), y0 + (y1 - y0) * k + rand(-j, j) * .3]); } p.push([x1, y1]); return p; }
function line(p, w, c) { g.strokeStyle = c; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }
function blixt(q) {
  const c = origin(q), x0 = c.x + rand(-.8, .8) * c.s;
  let p = boltPath(x0, -10, c.x, c.y, 9, c.s * .5), side = [], next = 0;
  const redo = () => { p = boltPath(x0, -10, c.x, c.y, 9, c.s * .5); side = [3, 5, 7].map(i => boltPath(p[i][0], p[i][1], p[i][0] + rand(-1.8, 1.8) * c.s, p[i][1] + rand(.6, 1.6) * c.s, 4, c.s * .22)); };
  redo(); flash('#fff8c9', .85);
  add(.5, k => { if (k > next && !calm()) { redo(); next = k + .22; } g.globalAlpha = k < .7 ? 1 : (1 - k) / .3; for (const s of side) { line(s, c.s * .1, '#ffd21f'); line(s, c.s * .04, '#fff'); } line(p, c.s * .34, 'rgba(255,210,31,.35)'); line(p, c.s * .19, '#ffd21f'); line(p, c.s * .08, '#fff'); });
  burst(q, ['#ffd21f', '#fff', '#ff6a4d'], 34, { v: 1.3 }); ring(q, '#fff', 1.5);
}
/* Vågen går från den som använder kraften mot motståndaren. up = uppåt på skärmen. */
function vag(up) {
  const a = origin(0), b = origin(63), s = a.s, x0 = Math.min(a.x, b.x) - s / 2, x1 = x0 + 8 * s, top = Math.min(a.y, b.y) - s / 2, bot = top + 8 * s;
  const sp = Array.from({ length: 46 }, () => ({ x: rand(x0, x1), o: rand(-.5, .5), r: rand(.05, .15) * s, h: rand(.2, 1) }));
  add(1, (k) => {
    g.beginPath(); g.rect(0, top - s * .6, W, 8 * s + s * 1.2); g.clip();
    const y = up ? bot + s * 1.5 - k * (8 * s + s * 3.4) : top - s * 1.5 + k * (8 * s + s * 3.4), d = up ? 1 : -1;
    g.globalAlpha = .93;
    for (const [off, col, amp, ph] of [[1.15, '#0f6b86', .16, 0], [.62, '#1f9fb8', .2, 1.7], [.12, '#6fd6dd', .18, 3.2]]) {
      g.fillStyle = col; g.beginPath(); const yy = y + d * off * s; g.moveTo(x0 - 40, yy + d * s * 1.5);
      for (let x = x0 - 40; x <= x1 + 40; x += 6) g.lineTo(x, yy + Math.sin(x / s * 2.1 + k * 12 + ph) * s * amp - (col === '#6fd6dd' ? 0 : 0));
      g.lineTo(x1 + 40, yy + d * s * (off > 1 ? .5 : .75)); g.lineTo(x0 - 40, yy + d * s * (off > 1 ? .5 : .75)); g.fill();
    }
    g.fillStyle = '#fff'; for (const p of sp) { g.beginPath(); g.arc(p.x + Math.sin(k * 9 + p.o * 9) * s * .2, y + p.o * s * .5 - d * p.h * s * .35 * Math.sin(k * 14 + p.x), p.r, 0, 7); g.fill(); }
  });
}
function boom(q, big) {
  const c = origin(q), R = c.s * (big ? 1.9 : 1);
  add(.42, k => { const e = 1 - (1 - k) ** 3; for (const [m, col] of [[1, '#ff5a3c'], [.74, '#ffb02e'], [.45, '#fff6c4']]) { g.globalAlpha = 1 - k ** 3; g.fillStyle = col; g.beginPath(); for (let i = 0; i <= 16; i++) { const a = i / 16 * 6.283, r = R * m * e * (i % 2 ? 1 : .74); g.lineTo(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r); } g.fill(); } });
  burst(q, ['#26343b', '#ff5a3c', '#ffb02e', '#5b6b70'], big ? 46 : 22, { v: big ? 1.7 : 1.1, life: .8 }); shake(big ? 9 : 5);
}
function meteor(q) {
  const c = origin(q), x0 = c.x + c.s * 5, y0 = -c.s * 2;
  add(.42, k => { const e = k * k, x = x0 + (c.x - x0) * e, y = y0 + (c.y - y0) * e; for (let i = 7; i >= 0; i--) { const j = Math.max(0, e - i * .035), a = x0 + (c.x - x0) * j, b = y0 + (c.y - y0) * j; g.globalAlpha = .9 - i * .1; g.fillStyle = i > 4 ? '#ff5a3c' : i > 1 ? '#ffb02e' : '#5a3a34'; g.beginPath(); g.arc(a, b, c.s * (.62 - i * .05), 0, 7); g.fill(); } });
}
function ice(q) { burst(q, ['#dff6ff', '#9ddcf2', '#fff'], 20, { grav: 2, v: .8 }); ring(q, '#dff6ff', .9); }
function wind(r, d) {
  const a = origin(r * 8), b = origin(r * 8 + 7), flip = b.x < a.x ? -1 : 1, x0 = Math.min(a.x, b.x) - a.s / 2;
  const ls = Array.from({ length: 11 }, () => ({ y: rand(-.4, .4), o: rand(0, .5), l: rand(1, 2.6) }));
  add(.75, k => { g.beginPath(); g.rect(x0, a.y - a.s / 2, a.s * 8, a.s); g.clip(); g.strokeStyle = '#fff'; g.lineCap = 'round'; for (const l of ls) { const p = (k * 1.6 - l.o) * 10 * a.s, x = d * flip > 0 ? x0 + p : x0 + 8 * a.s - p, e = d * flip > 0 ? -1 : 1; g.globalAlpha = .85 * Math.sin(Math.min(1, k) * 3.14); g.lineWidth = a.s * .07; g.beginPath(); g.moveTo(x, a.y + l.y * a.s); g.lineTo(x + e * l.l * a.s, a.y + l.y * a.s); g.stroke(); } });
}
function rope(q, t) { const a = origin(q), b = origin(t); add(.45, k => { g.strokeStyle = '#b5743a'; g.lineWidth = a.s * .1; g.globalAlpha = 1 - k ** 4; g.beginPath(); g.moveTo(b.x, b.y); g.quadraticCurveTo((a.x + b.x) / 2 + a.s * .5 * Math.sin(k * 20), (a.y + b.y) / 2, a.x, a.y); g.stroke(); g.beginPath(); g.ellipse(a.x, a.y, a.s * .5 * (1 - k * .3), a.s * .2, 0, 0, 7); g.stroke(); }); }
function swirl(q, col) { const c = origin(q); add(.7, k => { g.strokeStyle = col; g.lineWidth = c.s * .09; g.lineCap = 'round'; g.globalAlpha = 1 - k ** 3; for (let j = 0; j < 3; j++) { g.beginPath(); for (let i = 0; i < 22; i++) { const a = i * .22 + k * 9 + j * 2.09, r = c.s * (.1 + i * .035) * (1 - k * .4); g.lineTo(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r); } g.stroke(); } }); }
function rise(q, col) { const c = origin(q), ps = Array.from({ length: 12 }, () => ({ x: rand(-.45, .45), o: rand(0, .4), h: rand(.7, 1.4) })); add(.8, k => { g.fillStyle = col; for (const p of ps) { const j = Math.max(0, k - p.o) / .6; if (j <= 0 || j >= 1) continue; g.globalAlpha = 1 - j; const x = c.x + p.x * c.s, y = c.y + c.s * .4 - j * p.h * c.s, r = c.s * .09; g.beginPath(); g.moveTo(x, y - r * 1.6); g.lineTo(x + r, y); g.lineTo(x, y + r * 1.6); g.lineTo(x - r, y); g.fill(); } }); }
function confetti() {
  const cs = ['#ff5a3c', '#ffd21f', '#fff3da', '#6fd6dd', '#1f9fb8'], ps = Array.from({ length: calm() ? 20 : 130 }, () => ({ x: rand(0, W), y: rand(-H * .6, -10), v: rand(.25, .6) * H, w: rand(2, 6), a: rand(0, 6), r: rand(4, 9), c: cs[Math.floor(rand(0, 5))] }));
  add(3.6, (k, dt) => { for (const p of ps) { p.y += p.v * dt; p.a += p.w * dt; g.save(); g.globalAlpha = k > .8 ? (1 - k) * 5 : 1; g.translate(p.x + Math.sin(p.a) * 12, p.y); g.rotate(p.a); g.fillStyle = p.c; g.fillRect(-p.r / 2, -p.r / 2 * Math.cos(p.a * 2), p.r, p.r * Math.cos(p.a * 2)); g.restore(); } });
}
let shakeEl = null;
function shake(px) { if (calm() || !shakeEl || !shakeEl.animate) return; shakeEl.animate([0, 1, 2, 3, 4, 5].map(i => ({ transform: i === 5 ? 'none' : `translate(${rand(-px, px)}px,${rand(-px, px)}px)` })), { duration: 280 }); }
function spin() { if (calm() || !shakeEl || !shakeEl.animate) return; shakeEl.animate([{ transform: 'rotate(0) scale(1)' }, { transform: 'rotate(-360deg) scale(.86)', offset: .6 }, { transform: 'rotate(-360deg) scale(1)' }], { duration: 750, easing: 'ease-in-out' }); }

/* ---------- ljud ---------- */
let ac = null, out = null, on = true;
function wake() { if (!on) return; try { if (!ac) { ac = new (root.AudioContext || root.webkitAudioContext)(); out = ac.createDynamicsCompressor(); const v = ac.createGain(); v.gain.value = .55; out.connect(v); v.connect(ac.destination); } if (ac.state !== 'running') ac.resume(); } catch (e) { on = false; } }
function tone(f, d, o = {}) { const t = ac.currentTime + (o.at || 0), x = ac.createOscillator(), v = ac.createGain(); x.type = o.type || 'triangle'; x.frequency.setValueAtTime(f, t); if (o.to) x.frequency.exponentialRampToValueAtTime(o.to, t + d); v.gain.setValueAtTime(.0001, t); v.gain.linearRampToValueAtTime(o.v || .3, t + (o.in || .006)); v.gain.exponentialRampToValueAtTime(.0001, t + d); x.connect(v); v.connect(out); x.start(t); x.stop(t + d + .02); }
let nb = null;
function noise(d, o = {}) { if (!nb) { nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const a = nb.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; } const t = ac.currentTime + (o.at || 0), x = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain(); x.buffer = nb; x.loop = true; f.type = o.type || 'lowpass'; f.Q.value = o.q || .8; f.frequency.setValueAtTime(o.f || 1200, t); if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + d); v.gain.setValueAtTime(.0001, t); v.gain.linearRampToValueAtTime(o.v || .4, t + (o.in || .005)); v.gain.exponentialRampToValueAtTime(.0001, t + d); x.connect(f); f.connect(v); v.connect(out); x.start(t, Math.random()); x.stop(t + d + .02); }
const SND = {
  tap: () => tone(620, .05, { v: .1 }),
  mv: () => { noise(.05, { f: 1900, v: .35 }); tone(210, .08, { to: 120, v: .3 }); },
  slag: () => { noise(.09, { f: 2600, v: .5 }); tone(170, .16, { to: 60, v: .5, type: 'square' }); },
  blixt: () => { noise(.12, { type: 'highpass', f: 2600, v: .8 }); noise(1.1, { f: 900, to: 70, v: .9, at: .06 }); tone(90, .7, { to: 34, v: .6, at: .05, type: 'sawtooth' }); },
  vag: () => { noise(1.15, { f: 260, to: 1700, v: .75, in: .55 }); noise(.7, { f: 1600, to: 300, v: .5, at: .7 }); },
  boom: () => { noise(.6, { f: 1300, to: 60, v: 1 }); tone(120, .5, { to: 32, v: .8 }); },
  fall: () => { noise(.42, { type: 'bandpass', f: 1600, to: 300, v: .4, in: .1 }); tone(900, .42, { to: 160, v: .12 }); },
  is: () => [1568, 2093, 2637, 3136].forEach((f, i) => tone(f, .35, { at: i * .05, v: .12, type: 'sine' })),
  upp: () => [392, 523, 659, 784].forEach((f, i) => tone(f, .22, { at: i * .07, v: .22 })),
  ner: () => [659, 523, 392, 262].forEach((f, i) => tone(f, .2, { at: i * .07, v: .2, type: 'square' })),
  magi: () => { [330, 415, 494, 622].forEach((f, i) => tone(f, .5, { at: i * .04, v: .14, type: 'sine' })); },
  vind: () => noise(.8, { type: 'bandpass', f: 500, to: 1500, q: 2, v: .8, in: .3 }),
  kraft: () => { tone(196, .3, { to: 784, v: .2, type: 'sawtooth' }); tone(98, .35, { v: .3 }); },
  schack: () => { tone(740, .14, { v: .3, type: 'square' }); tone(740, .22, { at: .16, v: .3, type: 'square' }); },
  larm: () => [880, 660, 880, 660].forEach((f, i) => tone(f, .14, { at: i * .14, v: .25, type: 'square' })),
  nej: () => tone(150, .16, { to: 100, v: .3, type: 'square' }),
  vinst: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, .3, { at: i * .12, v: .3 })),
  slut: () => [392, 370, 349, 262].forEach((f, i) => tone(f, .34, { at: i * .17, v: .25 })),
};
function snd(n) { if (!on || !ac || ac.state !== 'running' || !SND[n]) return; try { SND[n](); } catch (e) { /* ljud är aldrig viktigt nog att krascha för */ } }
for (const e of ['pointerdown', 'touchend']) addEventListener(e, wake, { passive: true });
root.FX = { init, size, burst, ring, flash, blixt, vag, boom, meteor, ice, wind, rope, swirl, rise, confetti, shake, spin, snd, wake, calm,
  set shakeEl(e) { shakeEl = e; }, set sound(v) { on = v; if (v) wake(); }, get sound() { return on; }, buzz: p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) { /* saknas på iPhone */ } } };
})(self);
