const test = require('node:test'), assert = require('node:assert');
const E = require('../engine.js'), Bot = require('../bot.js');
function match(cfg, lw, lb, max = 160) {
  const G = new E.Game(cfg); let t = 0, p = 0;
  for (let n = 0; n < max && !G.s.over; n++) {
    const t0 = performance.now(), a = Bot.think(G.s, G.s.turn === 'w' ? lw : lb, 60); t = Math.max(t, performance.now() - t0);
    assert.ok(a); if (a.k === 'p') p++; const r = G.play(a); assert.ok(!r.err, r.err + JSON.stringify(a));
  }
  return { over: G.s.over, n: G.log.length, t, p };
}
test('datorn hittar matt i ett', () => {
  const G = E.Game.load({ pm: 'off' }, [[12, 28], [52, 36], [5, 26], [57, 42], [3, 39], [62, 45]].map(([f, t]) => ({ k: 'm', f, t })));
  const a = Bot.think(G.s, 2); assert.equal(a.t, 53);
});
test('datorn klarar alla lägen utan otillåtna drag, och bättre nivå vinner oftast', () => {
  const tw = Object.keys(E.TWISTS); let good = 0, bad = 0, pw = 0;
  for (let i = 0; i < 10; i++) {
    const strong = i % 2 ? 'b' : 'w';
    const r = match({ seed: i * 91 + 3, pm: ['energi', 'kort', 'off'][i % 3], tempo: i % 4 ? 'drag' : 'turbo', tw: i > 4 ? { [tw[i % tw.length]]: true, [tw[(i * 3) % tw.length]]: true } : {} }, strong === 'w' ? 2 : 1, strong === 'b' ? 2 : 1);
    if (process.env.V) console.log(i, r); pw += r.p;
    if (r.over && r.over.w === strong) good++; else if (r.over && r.over.w) bad++;
  }
  assert.ok(good > bad, `${good} mot ${bad}`); assert.ok(pw > 20);
});
