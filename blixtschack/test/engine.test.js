/* node --test blixtschack/test */
const test = require('node:test'), assert = require('node:assert');
const E = require('../engine.js');
const sq = n => 'abcdefgh'.indexOf(n[0]) + 8 * (n[1] - 1);
function fen(str, cfg) {
  const s = E.create({ pm: 'off', ...cfg }); s.b.fill(null); let id = 100;
  const [b, t, cas] = str.split(' ');
  b.split('/').forEach((row, i) => { let f = 0; for (const ch of row) if (ch > '0' && ch < '9') f += +ch; else { const c = ch < 'a' ? 'w' : 'b'; s.b[(7 - i) * 8 + f++] = { id: id++, t: ch.toLowerCase(), c, m: 1 }; } });
  const free = q => { if (s.b[q]) s.b[q] = { ...s.b[q], m: 0 }; };
  for (const ch of cas || '') { if (ch === 'K') { free(4); free(7); } if (ch === 'Q') { free(4); free(0); } if (ch === 'k') { free(60); free(63); } if (ch === 'q') { free(60); free(56); } }
  s.turn = t || 'w'; s.snap = { w: null, b: null }; return s;
}
function perft(s, d) { if (!d) return 1; let n = 0; for (const m of E.legal(s)) { const z = E.clone(s); E.doMove(z, m, E.NOEV); z.turn = E.opp(z.turn); n += perft(z, d - 1); } return n; }
const run = (s, a) => { const r = E.act(s, a); assert.ok(!r.err, r.err); return r.s; };
const pow = (str, id, tg = [], cfg) => { const s = fen(str, { pm: 'energi', ...cfg }); s.P.w.e = s.P.b.e = 10; return [E.act(s, { k: 'p', id, tg }), s]; };
const at = (s, n) => { const p = s.b[sq(n)]; return p ? (p.c === 'w' ? p.t.toUpperCase() : p.t) : '.'; };

test('vanligt schack: perft stämmer med kända tal', () => {
  assert.equal(perft(E.create({ pm: 'off' }), 3), 8902);
  assert.equal(perft(fen('r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq'), 3), 97862);
  assert.equal(perft(fen('8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w'), 4), 43238);
  assert.equal(perft(fen('r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq'), 3), 9467);
});
test('skolmatt ger vinst', () => {
  let s = E.create({ pm: 'off' });
  for (const [f, t] of [['e2', 'e4'], ['e7', 'e5'], ['f1', 'c4'], ['b8', 'c6'], ['d1', 'h5'], ['g8', 'f6'], ['h5', 'f7']]) s = run(s, { k: 'm', f: sq(f), t: sq(t) });
  assert.deepEqual(s.over, { w: 'w', y: 'schackmatt' });
});
test('patt är oavgjort', () => {
  const s = run(fen('7k/8/5KQ1/8/8/8/8/8 w'), { k: 'm', f: sq('g6'), t: sq('f7') });
  assert.equal(s.over.w, null);
});
test('blixt tar bort en pjäs, kostar energi och tar draget', () => {
  const [r] = pow('3qk3/8/8/8/8/8/8/4K2R w', 'blixt', [sq('d8')]);
  assert.equal(at(r.s, 'd8'), '.'); assert.equal(r.s.P.w.e, 3); assert.equal(r.s.turn, 'b');
});
test('blixt går inte på kungen eller en sköldad pjäs', () => {
  assert.ok(pow('3qk3/8/8/8/8/8/8/4K3 w', 'blixt', [sq('e8')])[0].err);
  const s = fen('3qk3/8/8/8/8/8/8/4K3 w', { pm: 'energi' }); s.P.w.e = 10; s.b[sq('d8')] = { ...s.b[sq('d8')], sh: 2 };
  assert.ok(E.act(s, { k: 'p', id: 'blixt', tg: [sq('d8')] }).err);
});
test('flodvågen trycker bak ett steg, men inte de längst bak eller blockerade', () => {
  const [r] = pow('r3k3/8/n7/8/4p3/3P4/8/K7 w', 'vag');
  assert.equal(at(r.s, 'a8'), 'r'); assert.equal(at(r.s, 'e8'), 'k');
  assert.equal(at(r.s, 'a7'), 'n'); assert.equal(at(r.s, 'e5'), 'p'); assert.equal(at(r.s, 'd3'), 'P');
  const [t] = pow('4k3/8/8/n7/n7/n7/8/K7 w', 'vag');
  assert.deepEqual(['a6', 'a5', 'a4', 'a3'].map(x => at(t.s, x)), ['n', 'n', 'n', '.']);
  const [v] = pow('4k3/8/8/8/8/N7/8/K7 b', 'vag');
  assert.equal(at(v.s, 'a2'), 'N'); assert.equal(at(v.s, 'a1'), 'K');
});
test('en kraft får inte blotta egen kung', () => {
  const [r] = pow('4r2k/8/8/4n3/8/8/8/4K3 w', 'blixt', [sq('e5')]);
  assert.match(r.err, /schack/);
});
test('kraft kan rädda från matt', () => {
  const s = fen('6k1/8/8/8/8/8/5PPP/1r4K1 w', { pm: 'energi' });
  s.turn = 'b'; s.b[sq('b1')] = null; s.b[sq('b8')] = { id: 999, t: 'r', c: 'b', m: 1 }; s.P.w.e = 9; s.P.w.deck = ['blixt'];
  const z = run(s, { k: 'm', f: sq('b8'), t: sq('b1') });
  assert.equal(z.over, null); assert.equal(z.alarm, 1);
  s.P.w.e = 0; assert.equal(run(s, { k: 'm', f: sq('b8'), t: sq('b1') }).over.w, 'b');
});
test('frusen pjäs kan inte flytta i två turer', () => {
  let s = pow('r3k3/8/8/8/8/8/8/K7 w', 'frys', [sq('a8')])[0].s;
  for (let i = 0; i < 2; i++) { assert.ok(E.act(s, { k: 'm', f: sq('a8'), t: sq('b8') }).err); s = run(s, { k: 'm', f: E.kingSq(s, 'b'), t: sq(i ? 'e8' : 'e7') }); s = run(s, { k: 'm', f: E.kingSq(s, 'w'), t: sq(i ? 'b2' : 'b1') }); }
  run(s, { k: 'm', f: sq('a8'), t: sq('d8') });
});
test('gift dödar efter tre turer', () => {
  let s = pow('r3k3/8/8/8/8/8/7P/K6N w', 'gift', [sq('a8')], {})[0];
  assert.ok(s.err); // kungen på a1 står redan i schack
  s = pow('r3k3/8/8/8/8/8/8/1K6 w', 'gift', [sq('a8')])[0].s;
  for (let i = 0; i < 3; i++) { assert.equal(at(s, 'a8'), 'r', 'tur ' + i); s = run(s, { k: 'm', f: E.kingSq(s, 'b'), t: sq(i % 2 ? 'e8' : 'e7') }); s = run(s, { k: 'm', f: E.kingSq(s, 'w'), t: sq(i % 2 ? 'b1' : 'c1') }); }
  assert.equal(at(s, 'a8'), '.');
});
test('mina spränger motståndaren men inte kungen', () => {
  let s = pow('r3k3/8/8/8/8/8/8/1K6 w', 'mina', [sq('d8')])[0].s; assert.equal(s.turn, 'w');
  s = run(s, { k: 'm', f: sq('b1'), t: sq('b2') });
  assert.equal(at(run(s, { k: 'm', f: sq('a8'), t: sq('d8') }), 'd8'), '.');
  assert.equal(at(run(s, { k: 'm', f: sq('e8'), t: sq('d8') }), 'd8'), 'k');
});
test('dubbeldrag ger två drag, schack avslutar', () => {
  let s = pow('4k3/8/8/8/8/8/8/K6R w', 'dubbel')[0].s; assert.equal(s.left, 2);
  assert.equal(run(s, { k: 'm', f: sq('h1'), t: sq('h2') }).turn, 'w');
  assert.equal(run(s, { k: 'm', f: sq('h1'), t: sq('h8') }).turn, 'b');
});
test('turbo: kraft och drag i samma tur, en kraft per tur', () => {
  const s = pow('r3k3/8/8/8/8/8/8/1K5R w', 'frys', [sq('a8')], { tempo: 'turbo' })[0].s;
  assert.equal(s.turn, 'w'); assert.ok(E.act(s, { k: 'p', id: 'skold', tg: [sq('h1')] }).err);
});
test('tidsresa spolar tillbaka och förbjuder samma drag', () => {
  let s = fen('r3k3/8/8/8/8/8/P7/1K6 b', { pm: 'energi' }); s.P.w.e = 10; s.snap.b = null;
  s = E.create({ pm: 'energi', start: 10 });
  s = run(s, { k: 'm', f: sq('e2'), t: sq('e4') }); s = run(s, { k: 'm', f: sq('d7'), t: sq('d5') });
  s = run(s, { k: 'p', id: 'tid', tg: [] });
  assert.equal(at(s, 'd7'), 'p'); assert.equal(at(s, 'e4'), 'P'); assert.equal(s.turn, 'b');
  assert.ok(E.act(s, { k: 'm', f: sq('d7'), t: sq('d5') }).err); run(s, { k: 'm', f: sq('d7'), t: sq('d6') });
});
test('underläge: borttagna pjäser, bara ena har krafter, extraliv', () => {
  const s = E.create({ und: 'b', h: { only: true, rem: [3, 0, 8], lives: 1, full: true } });
  assert.equal(at(s, 'd1'), '.'); assert.equal(at(s, 'a1'), '.'); assert.equal(at(s, 'a2'), '.'); assert.equal(at(s, 'd8'), 'q');
  assert.equal(s.P.w.pow, false); assert.equal(s.P.b.e, 10);
  let z = fen('6k1/5ppp/8/8/8/8/8/R5K1 w'); z.P.b.lives = 1;
  z = run(z, { k: 'm', f: sq('a1'), t: sq('a8') });
  assert.equal(z.over, null); assert.equal(z.P.b.lives, 0); assert.equal(z.turn, 'b'); assert.ok(!E.inCheck(z, 'b'));
});
test('försprång: extra drag bara på egen halva', () => {
  let s = E.create({ pm: 'off', und: 'w', h: { head: 2 } }); assert.equal(s.left, 3);
  s = run(s, { k: 'm', f: sq('e2'), t: sq('e4') }); assert.equal(s.turn, 'w');
  s = run(s, { k: 'm', f: sq('f1'), t: sq('c4') });
  assert.ok(E.act(s, { k: 'm', f: sq('c4'), t: sq('f7') }).err);
  assert.equal(run(s, { k: 'm', f: sq('d2'), t: sq('d3') }).turn, 'b');
});
test('kullen, tre schackar och fallskärm', () => {
  assert.equal(run(fen('k7/8/8/8/8/4K3/8/8 w', { tw: { hill: true } }), { k: 'm', f: sq('e3'), t: sq('e4') }).over.w, 'w');
  const t = fen('4k3/8/8/8/8/8/8/K6R w', { tw: { three: true } }); t.P.w.checks = 2;
  assert.equal(run(t, { k: 'm', f: sq('h1'), t: sq('h8') }).over.w, 'w');
  let d = run(fen('4k3/8/8/8/8/7n/8/K6R w', { tw: { drop: true } }), { k: 'm', f: sq('h1'), t: sq('h3') });
  assert.equal(d.P.w.pocket.n, 1); d = run(d, { k: 'm', f: sq('e8'), t: sq('d8') }); d = run(d, { k: 'd', t: 'n', q: sq('d5') }); assert.equal(at(d, 'd5'), 'N');
});
test('ångra går tillbaka till egen tur', () => {
  const g = new E.Game({ pm: 'off', undo: 1 });
  g.play({ k: 'm', f: sq('e2'), t: sq('e4') }); g.play({ k: 'm', f: sq('e7'), t: sq('e5') });
  assert.ok(!g.play({ k: 'undo', c: 'w' }).err); assert.equal(at(g.s, 'e2'), 'P'); assert.ok(g.play({ k: 'undo', c: 'w' }).err);
});
test('skräp från nätet kraschar inte', () => {
  const s = E.create(E.clean({ names: 5, tw: [], h: { rem: 'x', lives: 1e9 }, pool: ['__proto__'] }));
  for (const a of [null, 1, {}, { k: 'm' }, { k: 'm', f: 999, t: -1 }, { k: 'p', id: 'constructor', tg: [1] }, { k: 'p', id: 'blixt', tg: [null] }, { k: 'd', t: 'q', q: 'x' }, { k: 'd', t: '__proto__', q: 30 }]) assert.ok(E.act(s, a).err, JSON.stringify(a));
});
test('fuzz: tusentals slumpade handlingar med alla twistar håller reglerna', () => {
  let r = 12345; const rn = n => { r = (r * 1103515245 + 12345) & 0x7fffffff; return (r >> 8) % n; };
  const used = {}, ends = {}, tw = Object.keys(E.TWISTS), st = Object.keys(E.SETUPS);
  for (let g = 0; g < +(process.env.FUZZ || 150); g++) {
    const cfg = { seed: g * 7919, pm: ['off', 'energi', 'energi', 'kort'][rn(4)], tempo: ['drag', 'turbo'][rn(2)], gain: 1 + rn(3), deck: ['alla', 'slump'][rn(2)], setup: st[rn(st.length)], tw: {}, und: [null, 'w', 'b'][rn(3)], h: { rem: [], lives: rn(3), head: rn(3), undo: 2 } };
    for (const t of tw) if (!rn(3)) cfg.tw[t] = true;
    for (const h in E.HANDI) if (!rn(3)) cfg.h[h] = true;
    for (let i = 0; i < 16; i++) if (!rn(4)) cfg.h.rem.push(i);
    const G = new E.Game(cfg);
    for (let n = 0; n < 160 && !G.s.over; n++) {
      const s = G.s, me = s.turn;
      assert.ok(!E.inCheck(s, E.opp(me)), `väntande kung i schack, match ${g} drag ${n} efter ${JSON.stringify(G.log.at(-1))}`);
      assert.equal(s.b.filter(p => p && p.t === 'k').length, 2);
      const ids = s.b.filter(Boolean).map(p => p.id); assert.equal(new Set(ids).size, ids.length);
      for (let q = 0; q < 64; q++) if (s.b[q]) { assert.ok(!E.blocked(s, q), 'pjäs i mur'); if (s.b[q].t === 'p') assert.notEqual(E.R(q), s.b[q].c === 'w' ? 7 - s.ring : s.ring, `bonde på sista raden ${g}/${n} ${JSON.stringify(G.log.at(-1))}`); }
      let a = null;
      const ps = E.powers(s, me).filter(id => !E.why(s, id));
      if (ps.length && (s.alarm || rn(2))) { const id = ps[rn(ps.length)], l = [...E.targets(s, id)]; for (let k = 0; k < 8 && l.length && !a; k++) { const x = l[rn(l.length)]; if (E.ok(s, x)) { a = x; used[id] = (used[id] || 0) + 1; } } }
      if (!a) { const l = E.legal(s).concat(E.drops(s)); a = l.length ? l[rn(l.length)] : E.anyPower(s); }
      assert.ok(a, 'ingen handling men matchen är inte slut');
      const res = G.play(a); assert.ok(!res.err, res.err + ' ' + JSON.stringify(a));
    }
    if (G.s.over) ends[G.s.over.y] = (ends[G.s.over.y] || 0) + 1;
    assert.equal(E.hash(E.Game.load(cfg, JSON.parse(JSON.stringify(G.log))).s), E.hash(G.s), 'omspelning ger samma ställning');
  }
  for (const id in E.POW) assert.ok(used[id], 'kraften användes aldrig: ' + id);
  if (process.env.FUZZ) console.log(used, ends);
});
