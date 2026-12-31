/* Blixtschack – datorn. Vanlig alfa-beta för drag, och ett steg framåt för krafter.
   Datorn ser inte motståndarens gömda minor. */
(function (root) {
'use strict';
const E = typeof require !== 'undefined' && typeof module !== 'undefined' ? require('./engine.js') : root.E;
const V = { p: 100, n: 310, b: 325, r: 500, q: 920, k: 0 };
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

function evalFor(s) {
  let v = 0, men = 0;
  for (let q = 0; q < 64; q++) if (s.b[q]) men++;
  for (let q = 0; q < 64; q++) {
    const p = s.b[q]; if (!p) continue;
    const r = p.c === 'w' ? q >> 3 : 7 - (q >> 3), f = q & 7, mid = 3.5 - Math.max(Math.abs((q >> 3) - 3.5), Math.abs(f - 3.5));
    let x = V[p.t];
    if (p.t === 'p') x += r * r * 2 + (f > 2 && f < 5 ? r * 5 : 0);
    else if (p.t === 'n') x += mid * 12;
    else if (p.t === 'b') x += mid * 6 + (r ? 8 : 0);
    else if (p.t === 'q') x += mid * 2;
    else if (p.t === 'k') x += s.cfg.tw.hill ? mid * 45 : men > 12 ? (r ? -r * 14 : 6) - (f > 2 && f < 6 ? 14 : 0) : mid * 10;
    if (p.fz) x -= 25 + V[p.t] * .06 * p.fz;
    if (p.po) x -= V[p.t] * (.75 - p.po * .1);
    if (p.sh) x += 18;
    /* Pjäser på kanten strax före raset är illa ute. */
    if (s.cfg.tw.shrink && s.ring < 2 && p.t !== 'k') { const m = Math.min(q >> 3, 7 - (q >> 3), f, 7 - f), d = E.SHRINK[s.ring] - s.ply / 2; if (m === s.ring && d < 5) x -= V[p.t] * (.5 - d * .08); }
    if (s.warn && p.t !== 'k' && s.warn.a.includes(q)) x -= V[p.t] * .6;
    v += p.c === 'w' ? x : -x;
  }
  for (const c of ['w', 'b']) {
    const P = s.P[c]; let x = P.e * 14 + P.hand.length * 45 + P.lives * 350 - P.sil * 30;
    if (s.cfg.tw.three) x += P.checks * P.checks * 160;
    for (const t in P.pocket) x += P.pocket[t] * V[t] * .85;
    v += c === 'w' ? x : -x;
  }
  return s.turn === 'w' ? v : -v;
}
const flip = z => { z.turn = E.opp(z.turn); z.ban = null; z.hs = 0; };
const gain = (s, m) => (s.b[m.t] && s.b[m.t].c !== s.turn ? V[s.b[m.t].t] * 10 - V[s.b[m.f].t] : 0) + (m.p === 'q' ? 9000 : 0);
let stop = 0;

function search(s, d, a, b, ply) {
  if (now() > stop) return evalFor(s);
  const quiet = d <= 0, chk = E.inCheck(s, s.turn);
  if (quiet && !chk) { const v = evalFor(s); if (v >= b || ply > 7) return v; if (v > a) a = v; }
  if (quiet && chk && ply > 7) return evalFor(s);
  let l = E.pseudo(s);
  if (quiet && !chk) l = l.filter(m => s.b[m.t] && !m.cs || m.p === 'q');
  l.forEach(m => { m.o = gain(s, m); }); l.sort((x, y) => y.o - x.o);
  let any = false, best = quiet && !chk ? a : -1e9;
  for (const m of l) {
    const z = E.clone(s); E.doMove(z, m, E.NOEV);
    if (E.inCheck(z, s.turn)) continue;
    any = true;
    let v;
    if (s.cfg.tw.hill && s.b[m.f].t === 'k' && E.HILL.includes(E.kingSq(z, s.turn))) v = 90000 - ply;
    else { flip(z); v = -search(z, d - 1, -b, -a, ply + 1); }
    if (v > best) best = v; if (v > a) a = v; if (a >= b) break;
  }
  if (!any && !quiet) return chk ? -(s.P[s.turn].lives ? 900 : 100000 - ply) : 0;
  if (!any && chk) return -(s.P[s.turn].lives ? 900 : 100000 - ply);
  return best;
}
/* Ta bort motståndarens minor ur datorns bild av brädet. */
function blind(s) { const z = E.clone(s); for (const k in z.tl) if (z.tl[k].k === 'mine' && z.tl[k].by !== s.turn) delete z.tl[k]; return z; }

/* level 1–3. Ger bästa handlingen och dess värde. */
function think(s0, level, ms, movesOnly) {
  const s = blind(s0), me = s.turn, noise = level === 1 ? 130 : level === 2 ? 25 : 4;
  stop = now() + (ms || [0, 250, 600, 1300][level]);
  const list = E.legal(s).map(m => ({ a: m, o: gain(s, m), v: -1e9 })).concat(E.drops(s).map(a => ({ a, o: 50, v: -1e9 })));
  list.sort((x, y) => y.o - x.o);
  const after = a => { const z = E.clone(s); if (E.core(z, a, E.NOEV)) return null; return z; };
  const max = [0, 1, 2, 4][level];
  for (let d = 1; d <= max; d++) {
    let alpha = -1e9, cut = false; const vs = [];
    for (const m of list) {
      const z = after(m.a); if (!z) { vs.push(-1e9); continue; }
      let v;
      if (s.cfg.tw.hill && m.a.k === 'm' && s.b[m.a.f].t === 'k' && E.HILL.includes(E.kingSq(z, me))) v = 90000;
      else if (z.left > 0 && !E.inCheck(z, E.opp(me))) v = search(z, d - 1, -1e9, 1e9, 1);
      else {
        const gives = E.inCheck(z, E.opp(me));
        if (gives) z.P[me].checks++;
        if (gives && s.cfg.tw.three && z.P[me].checks > 2) v = 90000;
        else { flip(z); v = -search(z, d - 1, -1e9, -alpha + noise + 12, 1); if (gives) v += 12; }
      }
      vs.push(v); if (v > alpha) alpha = v;
      if (now() > stop && d > 1) { cut = true; break; }
    }
    if (cut) break;
    list.forEach((m, i) => { m.v = vs[i]; }); list.sort((x, y) => y.v - x.v);
    if (now() > stop) break;
  }
  let best = null;
  for (const m of list) { const v = m.v + Math.random() * noise; if (m.v > -1e8 && (!best || v > best.v)) best = { a: m.a, v }; }
  if (movesOnly && best) return best.a;

  /* Krafter: prova varje kraft på sina mål och låt motståndaren svara. */
  const P = s.P[me];
  if (P.pow && !s.pw && !P.sil && !(level === 1 && best && !E.inCheck(s, me) && Math.random() < .55)) {
    const tEnd = now() + (level === 3 ? 900 : 450);
    const base = best ? best.v : -1e9;
    for (const id of E.powers(s, me)) {
      if (E.why(s, id) || now() > tEnd) continue;
      let l = [...E.targets(s, id)];
      if (l.length > 60) l = l.map(a => [Math.random(), a]).sort((x, y) => x[0] - y[0]).slice(0, 60).map(x => x[1]);
      let top = [];
      for (const a of l) {
        const z = after(a); if (!z) continue;
        const pass = z.left <= 0 || E.inCheck(z, E.opp(me));
        if (pass) flip(z);
        top.push({ a, z, pass, v: pass ? -evalFor(z) : evalFor(z) });
      }
      top.sort((x, y) => y.v - x.v); top = top.slice(0, level === 3 ? 5 : 3);
      const price = s.cfg.pm === 'kort' ? 25 : E.cost(s, me, id) * (P.e > 8 ? 4 : 12);
      for (const t of top) {
        stop = now() + 90;
        let v = t.pass ? -search(t.z, 1, -1e9, 1e9, 1) : search(t.z, 1, -1e9, 1e9, 1);
        if (id === 'tyst') v += 30 + s.P[E.opp(me)].e * 9;
        if (id === 'mina') v = base + (level === 1 ? 0 : 10) + (Math.random() < .25 ? 60 : -60);
        if (id === 'dubbel') v += 130;
        if (id === 'tid') v = s.last ? base + (base < -250 ? 260 : -200) : -1e9;
        if (id === 'joker' || id === 'kaos') v -= 60;
        if (id === 'skold' && v < base + 90) v -= 40;
        v -= price * .5; v += Math.random() * noise;
        if (!best || v > best.v) best = { a: t.a, v };
      }
    }
  }
  return best ? best.a : E.anyPower(s0);
}
const Bot = { think };
if (typeof module !== 'undefined' && module.exports) module.exports = Bot; else root.Bot = Bot;
})(typeof self !== 'undefined' ? self : this);
