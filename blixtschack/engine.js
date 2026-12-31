/* Blixtschack – spelmotor.
   Helt deterministisk: samma inställningar + samma drag ger alltid samma ställning.
   Därför räcker det att skicka dragen mellan två mobiler.
   Ruta = rad*8 + linje, rad 0 är vits hemrad. Pjäser ändras aldrig på plats, de byts ut. */
(function (root) {
'use strict';

const W = 'w', B = 'b';
const opp = c => c === W ? B : W;
const R = q => q >> 3, F = q => q & 7, SQ = (r, f) => r * 8 + f;
const on = (r, f) => r >= 0 && r < 8 && f >= 0 && f < 8;
const dir = c => c === W ? 1 : -1;
const name = q => 'abcdefgh'[F(q)] + (R(q) + 1);
const DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]], ORTO = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const ALLA = ORTO.concat(DIAG);
const HOPP = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const TYPE = { p: 'bonden', n: 'springaren', b: 'löparen', r: 'tornet', q: 'damen', k: 'kungen' };
const UPP = { p: 'n', n: 'b', b: 'r', r: 'q' };
const NED = { q: 'r', r: 'b', b: 'n', n: 'p' };
const HILL = [27, 28, 35, 36];
const EMAX = 10, HMAX = 5;
const SHRINK = [12, 24], SHRINK_WARN = 3;

/* ---------- slump ---------- */
function rnd(s) {
  s.rng = (s.rng + 0x6D2B79F5) | 0;
  let t = Math.imul(s.rng ^ (s.rng >>> 15), 1 | s.rng);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pick = (s, a) => a[Math.floor(rnd(s) * a.length)];
function shuffle(s, a) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd(s) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/* ---------- inställningar ---------- */
const TWISTS = {
  shrink:  { n: 'Krympande bräde', d: 'Kanten rasar efter 12 rundor, och en gång till efter 24. Pjäser som står kvar faller. Kungar räddas inåt.' },
  events:  { n: 'Oväder', d: 'Var femte runda händer något: meteorregn, stormbyar, istid eller guldregn. Meteorer varnar en runda innan.' },
  chests:  { n: 'Skattkistor', d: 'Kistor dyker upp på brädet. Ställ en pjäs på kistan och få energi, sköld eller en uppgradering.' },
  portals: { n: 'Portaler', d: 'Två par portaler. En pjäs som landar i den ena kommer ut ur den andra.' },
  double:  { n: 'Dubbla drag', d: 'Alla gör två drag per tur. Den som schackar avslutar sin tur direkt.' },
  explode: { n: 'Explosiva slag', d: 'När en pjäs slås smäller det. Båda försvinner, och alla grannar utom bönder och kungar.' },
  cham:    { n: 'Kameleont', d: 'Den som slår en pjäs förvandlas till det den slog.' },
  drop:    { n: 'Fallskärm', d: 'Pjäser du slår blir dina. Släpp ner dem på en tom ruta i stället för att flytta.' },
  hill:    { n: 'Kungen på kullen', d: 'Gå med kungen till någon av de fyra mittrutorna så vinner du.' },
  three:   { n: 'Tre schackar', d: 'Schacka motståndaren tre gånger så vinner du.' },
  spawn:   { n: 'Superbönder', d: 'Bönder får också gå ett steg åt sidan.' },
};
const SETUPS = {
  std:  { n: 'Vanlig', d: 'Som i vanligt schack.' },
  s960: { n: 'Slumpad bakrad', d: 'Pjäserna på bakre raden blandas, lika för båda.' },
  mix:  { n: 'Slumpad armé', d: 'Helt slumpade pjäser, lika för båda.' },
  pawn: { n: 'Bondekrig', d: 'Kung och sexton bönder. Först fram till damen vinner ofta.' },
  hors: { n: 'Ryttarstorm', d: 'Alla torn och löpare är springare.' },
  quee: { n: 'Damkrig', d: 'Alla officerare är damer.' },
};
const HANDI = {
  only:  { n: 'Bara hen har krafter', v: 5 },
  dbl:   { n: 'Dubbel energi', v: 2.5 },
  half:  { n: 'Halva priset på krafter', v: 2.5 },
  full:  { n: 'Börjar med full energi', v: 1.5 },
  sking: { n: 'Superkung som går två steg', v: 1.5 },
  spawn: { n: 'Superbönder som går åt sidan', v: 1.5 },
  xq:    { n: 'En extra dam i stället för en löpare', v: 6 },
  radar: { n: 'Radar som visar hotade pjäser', v: 1 },
  slow:  { n: 'Motståndaren går högst tre rutor', v: 3 },
  nocas: { n: 'Motståndaren får inte rockera', v: 0.5 },
  time:  { n: 'Dubbel betänketid', v: 1 },
};
const HNUM = {
  lives: { n: 'Extraliv för kungen', d: 'Vid matt flyr kungen till en säker ruta.', max: 3, v: 4 },
  head:  { n: 'Extra drag i starten', d: 'Bara på egen planhalva.', max: 3, v: 1 },
  tips:  { n: 'Tips från datorn', d: 'Datorn visar ett bra drag.', max: 5, v: 0.5 },
  undo:  { n: 'Ångra drag', d: 'Ta tillbaka ett helt drag.', max: 5, v: 0.6 },
};

function defaults() {
  return {
    v: 1, seed: 1, names: { w: 'Vit', b: 'Svart' },
    pm: 'energi', tempo: 'drag', gain: 1, start: 3, deck: 'alla', pool: Object.keys(POW),
    setup: 'std', tw: {}, und: null, h: { rem: [] }, undo: 0, clock: 0, inc: 0,
  };
}
/* Gör om vad som helst (länk, kompisens mobil) till giltiga inställningar. */
function clean(x) {
  const d = defaults(), o = x && typeof x === 'object' ? x : {}, c = d;
  const one = (v, list, def) => list.includes(v) ? v : def;
  const num = (v, a, b, def) => Number.isFinite(v) ? Math.min(b, Math.max(a, Math.round(v))) : def;
  c.seed = num(o.seed, 0, 2147483647, 1);
  for (const k of [W, B]) c.names[k] = String((o.names || {})[k] || d.names[k]).replace(/[\u0000-\u001f]/g, '').slice(0, 14);
  c.pm = one(o.pm, ['off', 'energi', 'kort'], d.pm);
  c.tempo = one(o.tempo, ['drag', 'turbo'], d.tempo);
  c.gain = num(o.gain, 1, 3, 1); c.start = num(o.start, 0, EMAX, 3);
  c.deck = one(o.deck, ['alla', 'slump'], 'alla');
  if (Array.isArray(o.pool)) c.pool = Object.keys(POW).filter(k => o.pool.includes(k));
  if (!c.pool.length) c.pool = Object.keys(POW);
  c.setup = one(o.setup, Object.keys(SETUPS), 'std');
  for (const k in TWISTS) if (o.tw && o.tw[k] === true) c.tw[k] = true;
  c.und = one(o.und, [W, B], null);
  const h = o.h || {};
  for (const k in HANDI) if (h[k] === true) c.h[k] = true;
  for (const k in HNUM) { const n = num(h[k], 0, HNUM[k].max, 0); if (n) c.h[k] = n; }
  if (Array.isArray(h.rem)) c.h.rem = [...new Set(h.rem.filter(i => Number.isInteger(i) && i >= 0 && i < 16 && i !== 4))];
  c.undo = num(o.undo, 0, 99, 0);
  c.clock = num(o.clock, 0, 60, 0); c.inc = num(o.inc, 0, 60, 0);
  return c;
}
/* Ungefär hur många bönder underläget är värt. */
function edge(cfg) {
  if (!cfg.und) return 0;
  const std = 'rnbqkbnrpppppppp', h = cfg.h;
  let v = h.rem.reduce((a, i) => a + VAL[std[i]], 0);
  for (const k in HANDI) if (h[k] && !(cfg.pm !== 'energi' && (k === 'dbl' || k === 'half' || k === 'full')) && !(k === 'only' && cfg.pm === 'off') && !(k === 'time' && !cfg.clock)) v += HANDI[k].v;
  for (const k in HNUM) v += (h[k] || 0) * HNUM[k].v;
  return v;
}

/* ---------- start ---------- */
function create(cfg) {
  cfg = clean(cfg);
  const s = {
    cfg, b: Array(64).fill(null), tl: {}, turn: W, ply: 0, left: 1, pw: 0, hs: 0, ring: 0, ep: null, half: 0,
    ban: null, warn: null, snap: { w: null, b: null }, rep: {}, rng: cfg.seed | 0, nid: 1, over: null, last: null, alarm: 0,
    P: {},
  };
  const mk = (t, c) => ({ id: s.nid++, t, c });
  let back = 'rnbqkbnr'.split(''), front = Array(8).fill('p'), third = null;
  if (cfg.setup === 's960') back = nine60(s);
  if (cfg.setup === 'mix') {
    back = back.map(() => pick(s, ['q', 'r', 'r', 'b', 'b', 'b', 'n', 'n', 'n']));
    back[pick(s, [2, 3, 4, 5])] = 'k';
  }
  if (cfg.setup === 'pawn') { back = [null, null, null, null, 'k', null, null, null]; third = front; }
  if (cfg.setup === 'hors') back = 'nnnqknnn'.split('');
  if (cfg.setup === 'quee') back = 'qqqqkqqq'.split('');
  for (const c of [W, B]) {
    const r0 = c === W ? 0 : 7, d = dir(c);
    let bk = back.slice(), fr = front.slice(), th = third && third.slice();
    if (cfg.und === c && cfg.h.xq) {
      let i = bk.lastIndexOf('b'); if (i < 0) i = bk.lastIndexOf('n'); if (i < 0) i = bk.findIndex(x => !x);
      if (i >= 0) bk[i] = 'q';
    }
    if (cfg.und === opp(c)) for (const i of cfg.h.rem) {
      if (i >= 8) { fr[i - 8] = null; if (th && i % 2) th[i - 8] = null; continue; }
      const want = 'rnbqkbnr'[i];
      let j = bk[i] === want ? i : bk.indexOf(want);
      if (j < 0) j = bk.findIndex(x => x && x !== 'k');
      if (j >= 0) bk[j] = null; else { j = fr.findIndex(x => x); if (j >= 0) fr[j] = null; }
    }
    for (let f = 0; f < 8; f++) {
      if (bk[f]) s.b[SQ(r0, f)] = mk(bk[f], c);
      if (fr[f]) s.b[SQ(r0 + d, f)] = mk('p', c);
      if (th && th[f]) s.b[SQ(r0 + 2 * d, f)] = mk('p', c);
    }
    const und = cfg.und === c, pow = cfg.pm !== 'off' && !(cfg.und && cfg.h.only && !und);
    const H = und ? cfg.h : {};
    s.P[c] = {
      pow, e: pow && cfg.pm === 'energi' ? (H.full ? EMAX : cfg.start) : 0,
      gain: cfg.gain * (H.dbl ? 2 : 1), half: !!H.half,
      hand: [], deck: null, tick: 0, sil: 0, cap: [], pocket: {}, checks: 0, lives: H.lives || 0, head: H.head || 0,
      sking: !!H.sking, spawn: !!(H.spawn || cfg.tw.spawn), rng: cfg.und === opp(c) && cfg.h.slow ? 3 : 8,
      nocas: !!(cfg.und === opp(c) && cfg.h.nocas),
    };
  }
  if (cfg.pm === 'energi') for (const c of [W, B]) if (s.P[c].pow) {
    const pool = cfg.pool;
    s.P[c].deck = cfg.deck === 'slump' ? shuffle(s, pool).slice(0, 6).sort((a, b) => POW[a].c - POW[b].c) : pool.slice();
  }
  if (cfg.pm === 'kort') for (const c of [W, B]) if (s.P[c].pow) for (let i = 0; i < 2 + (cfg.und === c && cfg.h.full ? 2 : 0); i++) draw(s, c);
  if (cfg.tw.portals) {
    const a = shuffle(s, [16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 29, 30, 31]).slice(0, 2);
    a.forEach((q, i) => { s.tl[q] = { k: 'port', to: 63 - q, n: i }; s.tl[63 - q] = { k: 'port', to: q, n: i }; });
  }
  s.left = 1 + s.P.w.head; s.hs = s.P.w.head ? 1 : 0; s.P.w.head = 0;
  if (s.P.w.pow && cfg.pm === 'energi') s.P.w.e = Math.min(EMAX, s.P.w.e);
  s.snap.w = snap(s);
  return s;
}
function nine60(s) {
  const a = Array(8).fill(null);
  a[pick(s, [0, 2, 4, 6])] = 'b'; a[pick(s, [1, 3, 5, 7])] = 'b';
  const free = () => a.map((x, i) => x ? -1 : i).filter(i => i >= 0);
  a[pick(s, free())] = 'q'; a[pick(s, free())] = 'n'; a[pick(s, free())] = 'n';
  const f = free(); a[f[0]] = 'r'; a[f[1]] = 'k'; a[f[2]] = 'r';
  return a;
}
const clone = s => ({ ...s, b: s.b.slice(), tl: { ...s.tl }, P: { w: { ...s.P.w }, b: { ...s.P.b } }, snap: { ...s.snap } });
const snap = s => ({ b: s.b.slice(), tl: { ...s.tl }, ep: s.ep, ring: s.ring, half: s.half, cap: { w: s.P.w.cap, b: s.P.b.cap }, pocket: { w: s.P.w.pocket, b: s.P.b.pocket } });

/* ---------- brädet ---------- */
const inRing = (s, q) => { const r = R(q), f = F(q), g = s.ring; return r >= g && r < 8 - g && f >= g && f < 8 - g; };
const blocked = (s, q) => !inRing(s, q) || (s.tl[q] !== undefined && s.tl[q].k === 'wall');
const empty = (s, q) => !s.b[q] && !blocked(s, q);
/* Fri från specialrutor. En gömd fiendemina räknas som fri, annars skulle rutorna avslöja den. */
const mineOf = (s, q, c) => s.tl[q] !== undefined && s.tl[q].k === 'mine' && s.tl[q].by !== c;
const clear = (s, q) => empty(s, q) && (!s.tl[q] || mineOf(s, q, s.turn));
function defuse(s, q, ev) { if (mineOf(s, q, s.turn)) { delete s.tl[q]; ev.push({ e: 'fizz', q }); } }
const lastRow = (s, c) => c === W ? 7 - s.ring : s.ring;
const homeRow = (s, c) => c === W ? s.ring : 7 - s.ring;
const kingSq = (s, c) => { for (let i = 0; i < 64; i++) { const p = s.b[i]; if (p && p.t === 'k' && p.c === c) return i; } return -1; };
const squares = (s, fn) => { const o = []; for (let i = 0; i < 64; i++) if (fn(s.b[i], i)) o.push(i); return o; };

/* Kan pjäsen på f slå på t? (Bryr sig inte om vad som står på t.) */
function attacks(s, f, t) {
  const p = s.b[f]; if (!p || p.fz || f === t) return false;
  const dr = R(t) - R(f), df = F(t) - F(f), ar = Math.abs(dr), af = Math.abs(df);
  switch (p.t) {
    case 'p': return dr === dir(p.c) && af === 1;
    case 'n': return ar * af === 2;
    case 'k': if (ar <= 1 && af <= 1) return true;
      if (!s.P[p.c].sking || ar > 2 || af > 2 || ar * af === 2) return false; break;
    case 'b': if (ar !== af) return false; break;
    case 'r': if (ar && af) return false; break;
    case 'q': if (ar && af && ar !== af) return false; break;
  }
  const n = Math.max(ar, af); if (n > s.P[p.c].rng) return false;
  const a = Math.sign(dr), b = Math.sign(df);
  for (let i = 1; i < n; i++) { const q = SQ(R(f) + a * i, F(f) + b * i); if (s.b[q] || blocked(s, q)) return false; }
  return true;
}
function attacked(s, q, by) {
  for (let i = 0; i < 64; i++) { const p = s.b[i]; if (p && p.c === by && attacks(s, i, q)) return true; }
  return false;
}
const inCheck = (s, c) => { const k = kingSq(s, c); return k >= 0 && attacked(s, k, opp(c)); };

/* Alla drag utan hänsyn till egen schack. */
function pseudo(s, only) {
  const out = [], me = s.turn, P = s.P[me], d = dir(me), last = lastRow(s, me);
  const okHalf = t => !s.hs || (me === W ? R(t) < 4 : R(t) > 3);
  const add = (f, t, x) => {
    if (!okHalf(t)) return;
    if (s.b[f].t === 'p' && R(t) === last && !(x && x.side)) for (const p of ['q', 'r', 'b', 'n']) out.push({ k: 'm', f, t, p, ...(x && x.ep ? { ep: 1 } : {}) });
    else out.push({ k: 'm', f, t, ...(x && x.ep ? { ep: 1 } : {}) });
  };
  const free = t => { const q = s.b[t]; return !blocked(s, t) && (!q || (q.c !== me && q.t !== 'k' && !q.sh)); };
  const from = only === undefined ? null : only;
  for (let f = 0; f < 64; f++) {
    if (from !== null && f !== from) continue;
    const p = s.b[f]; if (!p || p.c !== me || p.fz) continue;
    const r = R(f), c = F(f);
    if (p.t === 'p') {
      if (on(r + d, c) && empty(s, SQ(r + d, c))) {
        add(f, SQ(r + d, c));
        if (r === (me === W ? 1 : 6) && empty(s, SQ(r + 2 * d, c))) add(f, SQ(r + 2 * d, c));
      }
      for (const e of [-1, 1]) {
        if (on(r + d, c + e)) {
          const t = SQ(r + d, c + e), q = s.b[t];
          if (q && q.c !== me && q.t !== 'k' && !q.sh && !blocked(s, t)) add(f, t);
          else if (!q && s.ep && s.ep.s === t && s.ep.c !== me && !blocked(s, t)) {
            const v = s.b[s.ep.v]; if (v && v.id === s.ep.id && v.t === 'p' && !v.sh) add(f, t, { ep: 1 });
          }
        }
        if (P.spawn && on(r, c + e) && empty(s, SQ(r, c + e))) add(f, SQ(r, c + e), { side: 1 });
      }
    } else if (p.t === 'n') {
      for (const [a, b] of HOPP) if (on(r + a, c + b) && free(SQ(r + a, c + b))) add(f, SQ(r + a, c + b));
    } else {
      const dirs = p.t === 'b' ? DIAG : p.t === 'r' ? ORTO : ALLA;
      const max = p.t === 'k' ? (P.sking ? 2 : 1) : P.rng;
      for (const [a, b] of dirs) for (let i = 1; i <= max; i++) {
        if (!on(r + a * i, c + b * i)) break;
        const t = SQ(r + a * i, c + b * i);
        if (free(t)) add(f, t);
        if (s.b[t] || blocked(s, t)) break;
      }
      if (p.t === 'k' && !p.m && !P.nocas && !s.hs && r === (me === W ? 0 : 7)) castles(s, f, out);
    }
  }
  return s.ban ? out.filter(m => !(m.f === s.ban.f && m.t === s.ban.t)) : out;
}
function castles(s, k, out) {
  const me = s.turn, r = R(k), en = opp(me);
  if (s.ring || attacked(s, k, en)) return;
  for (let f = 0; f < 8; f++) {
    const q = SQ(r, f), p = s.b[q];
    if (!p || p.c !== me || p.t !== 'r' || p.m || p.fz) continue;
    const right = f > F(k), kt = SQ(r, right ? 6 : 2), rt = SQ(r, right ? 5 : 3);
    const lo = Math.min(k, q, kt, rt), hi = Math.max(k, q, kt, rt);
    let ok = true;
    for (let i = lo; i <= hi && ok; i++) if (i !== k && i !== q && (s.b[i] || s.tl[i])) ok = false;
    for (let i = Math.min(k, kt); i <= Math.max(k, kt) && ok; i++) if (attacked(s, i, en)) ok = false;
    if (ok) out.push({ k: 'm', f: k, t: q, cs: 1 });
  }
}
const castleTo = m => SQ(R(m.f), F(m.t) > F(m.f) ? 6 : 2);

/* ---------- hjälp för drag och krafter ---------- */
const NOEV = { push() {} };
function lose(s, p) { const P = s.P[p.c]; P.cap = P.cap.concat(p.pr ? 'p' : p.t); }
/* Tar bort en pjäs med en kraft. Kungar och sköldar klarar sig. */
function kill(s, q, ev, why) {
  const p = s.b[q]; if (!p || p.t === 'k') return false;
  if (p.sh) { ev.push({ e: 'block', q }); return false; }
  s.b[q] = null; lose(s, p); s.half = 0;
  ev.push({ e: 'die', q, id: p.id, why }); return true;
}
function set(s, q, patch) { s.b[q] = { ...s.b[q], ...patch }; }
function move(s, f, t, ev, how) {
  const p = s.b[f]; s.b[f] = null; s.b[t] = p.m ? p : { ...p, m: 1 };
  ev.push({ e: 'mv', id: p.id, f, t, how });
}
function gainE(s, c, n) { const P = s.P[c]; if (P.pow && s.cfg.pm === 'energi') P.e = Math.max(0, Math.min(EMAX, P.e + n)); }
function draw(s, c, ev) {
  const P = s.P[c]; if (!P.pow || P.hand.length >= HMAX) return;
  const pool = s.cfg.pool.filter(id => !P.hand.includes(id));
  if (!pool.length) return;
  const id = pick(s, pool); P.hand = P.hand.concat(id);
  if (ev) ev.push({ e: 'card', c, id });
}
/* Det som händer när en pjäs landar på en specialruta. */
function land(s, q, ev) {
  const t = s.tl[q], p = s.b[q]; if (!t || !p) return;
  if (t.k === 'mine' && t.by !== p.c) {
    delete s.tl[q];
    if (p.t === 'k' || p.sh) { ev.push({ e: 'fizz', q }); return; }
    s.b[q] = null;
    if (p.c === s.turn && inCheck(s, p.c)) { s.b[q] = p; ev.push({ e: 'fizz', q }); return; }
    lose(s, p); ev.push({ e: 'boom', q, r: 0 }); ev.push({ e: 'die', q, id: p.id, why: 'mina' });
  } else if (t.k === 'port') {
    if (empty(s, t.to)) { move(s, q, t.to, ev, 'port'); }
  } else if (t.k === 'chest') {
    delete s.tl[q];
    const opts = ['sh'];
    if (s.P[p.c].pow) opts.push('en', 'en');
    if (UPP[p.t]) opts.push('up');
    if (s.cfg.pm === 'off' && p.t !== 'k') opts.push('sh');
    const o = p.t === 'k' && !s.P[p.c].pow ? 'nil' : p.t === 'k' ? 'en' : pick(s, opts);
    if (o === 'en') { if (s.cfg.pm === 'kort') draw(s, p.c, ev); else gainE(s, p.c, 4); }
    if (o === 'sh') set(s, q, { sh: 3 });
    if (o === 'up') set(s, q, { t: UPP[p.t], pr: p.pr || p.t === 'p' ? 1 : 0, m: 1 });
    ev.push({ e: 'chest', q, o });
  }
}
function around(q) { const o = []; for (const [a, b] of ALLA) if (on(R(q) + a, F(q) + b)) o.push(SQ(R(q) + a, F(q) + b)); return o; }

function doMove(s, m, ev) {
  const me = s.turn, p = s.b[m.f], P = s.P[me];
  if (m.cs) {
    const kt = castleTo(m), rt = SQ(R(m.f), F(kt) === 6 ? 5 : 3), k = p, r = s.b[m.t];
    s.b[m.f] = null; s.b[m.t] = null; s.b[kt] = { ...k, m: 1 }; s.b[rt] = { ...r, m: 1 };
    ev.push({ e: 'mv', id: k.id, f: m.f, t: kt, how: 'cs' }); ev.push({ e: 'mv', id: r.id, f: m.t, t: rt, how: 'cs' });
    s.ep = null; s.half++; return;
  }
  const cq = m.ep ? s.ep.v : s.b[m.t] ? m.t : -1, cp = cq >= 0 ? s.b[cq] : null;
  s.b[m.f] = null;
  if (cp) {
    s.b[cq] = null; lose(s, cp); gainE(s, me, 1);
    if (s.cfg.tw.drop) { const t = cp.pr ? 'p' : cp.t; P.pocket = { ...P.pocket, [t]: (P.pocket[t] || 0) + 1 }; }
  }
  const q = { ...p, m: 1 };
  if (cp && q.po) delete q.po;
  if (m.p) { q.t = m.p; q.pr = 1; }
  else if (cp && s.cfg.tw.cham && p.t !== 'k' && !(cp.t === 'p' && (R(m.t) === lastRow(s, me)))) { q.t = cp.t; if (p.t === 'p' && q.t !== 'p') q.pr = 1; }
  s.b[m.t] = q;
  ev.push({ e: 'mv', id: p.id, f: m.f, t: m.t, how: p.t === 'n' ? 'hop' : '', cap: cp ? cp.id : 0, cq });
  if (cp) ev.push({ e: 'die', q: cq, id: cp.id, why: 'slag' });
  if (m.p) ev.push({ e: 'promo', q: m.t });
  s.ep = p.t === 'p' && Math.abs(R(m.t) - R(m.f)) === 2 ? { s: (m.f + m.t) >> 1, v: m.t, c: me, id: p.id } : (s.ep && s.ep.c === me && s.ep.id !== p.id ? s.ep : null);
  s.half = cp || p.t === 'p' ? 0 : s.half + 1;
  if (cp && s.cfg.tw.explode && p.t !== 'k') {
    ev.push({ e: 'boom', q: m.t, r: 1 });
    set(s, m.t, { sh: 0 }); kill(s, m.t, ev, 'boom');
    for (const n of around(m.t)) if (s.b[n] && s.b[n].t !== 'p') kill(s, n, ev, 'boom');
  } else land(s, m.t, ev);
}

/* ---------- krafter ----------
   c = pris, q = snabb (du får flytta efteråt), mv = kraften är själva flytten.
   steps = val spelaren gör. Varje steg ger rutor (sq) eller knappar (opt). */
const own = f => (s, me) => squares(s, p => p && p.c === me && f(p));
const foe = f => (s, me) => squares(s, p => p && p.c !== me && f(p));
const nk = p => p.t !== 'k';
const POW = {
  blixt: { n: 'Blixt', c: 7, g: 'anfall', d: 'Blixten slår ner och en av motståndarens pjäser försvinner. Biter inte på kungen.',
    steps: [{ h: 'Välj pjäsen som ska blixtras bort', get: foe(p => nk(p) && !p.sh) }],
    run(s, me, [q], ev) { ev.push({ e: 'fx', n: 'blixt', q }); kill(s, q, ev, 'blixt'); } },
  vag: { n: 'Flodvåg', c: 5, g: 'anfall', d: 'Alla motståndarens pjäser trycks bak ett steg. De som redan står längst bak, eller har något bakom sig, står kvar.',
    steps: [],
    run(s, me, _, ev) {
      const en = opp(me), d = -dir(en);
      ev.push({ e: 'fx', n: 'vag', c: me });
      const rows = en === W ? [1, 2, 3, 4, 5, 6, 7] : [6, 5, 4, 3, 2, 1, 0];
      let n = 0;
      for (const r of rows) for (let f = 0; f < 8; f++) {
        const q = SQ(r, f), p = s.b[q], t = SQ(r + d, f);
        if (p && p.c === en && empty(s, t)) { move(s, q, t, ev, 'vag'); if (s.tl[t] && s.tl[t].k === 'mine') land(s, t, ev); n++; }
      }
      s.ep = null; if (!n) return 'Ingen pjäs kan tryckas bakåt.';
    } },
  meteor: { n: 'Meteor', c: 9, g: 'anfall', d: 'Slår ner på en ruta och tar med sig allt runt omkring, även dina egna pjäser. Kungar överlever.',
    steps: [{ h: 'Välj var meteoren ska slå ner', get: s => squares(s, (p, q) => inRing(s, q)) }],
    run(s, me, [q], ev) {
      ev.push({ e: 'fx', n: 'meteor', q }); ev.push({ e: 'boom', q, r: 1 });
      let n = 0; for (const t of [q, ...around(q)]) if (kill(s, t, ev, 'boom')) n++;
      if (!n) return 'Meteoren skulle inte träffa något.';
    } },
  raket: { n: 'Bonderaket', c: 4, g: 'anfall', d: 'En av dina bönder flyger rakt fram och spränger det första den träffar.',
    steps: [{ h: 'Välj bonden som ska flyga', get: (s, me) => own(p => p.t === 'p' && !p.fz)(s, me).filter(q => { const t = rocket(s, q); return t >= 0; }) }],
    run(s, me, [q], ev) { const t = rocket(s, q), p = s.b[q]; ev.push({ e: 'mv', id: p.id, f: q, t, how: 'raket' }); s.b[q] = null; lose(s, p); ev.push({ e: 'boom', q: t, r: 0 }); ev.push({ e: 'die', q: t, id: p.id, why: 'boom' }); kill(s, t, ev, 'boom'); } },
  gift: { n: 'Gift', c: 4, g: 'anfall', d: 'En pjäs förgiftas och dör efter tre turer. Den räddas om den hinner slå något.',
    steps: [{ h: 'Välj pjäsen som ska förgiftas', get: foe(p => nk(p) && !p.po && !p.sh) }],
    run(s, me, [q], ev) { set(s, q, { po: 4 }); ev.push({ e: 'fx', n: 'gift', q }); } },
  krymp: { n: 'Krympstråle', c: 4, g: 'anfall', d: 'En motståndarpjäs blir ett steg sämre: dam, torn, löpare, springare, bonde.',
    steps: [{ h: 'Välj pjäsen som ska krympas', get: (s, me) => foe(p => NED[p.t] && !p.sh)(s, me).filter(q => s.b[q].t !== 'n' || R(q) !== lastRow(s, opp(me))) }],
    run(s, me, [q], ev) { set(s, q, { t: NED[s.b[q].t], m: 1 }); ev.push({ e: 'fx', n: 'krymp', q }); } },
  hypnos: { n: 'Hypnos', c: 9, g: 'anfall', d: 'En motståndarpjäs byter lag och blir din. Funkar inte på dam eller kung.',
    steps: [{ h: 'Välj pjäsen som ska byta lag', get: (s, me) => foe(p => nk(p) && p.t !== 'q' && !p.sh)(s, me).filter(q => s.b[q].t !== 'p' || R(q) !== lastRow(s, me)) }],
    run(s, me, [q], ev) { set(s, q, { c: me, m: 1, fz: 0, po: 0 }); ev.push({ e: 'fx', n: 'hypnos', q }); } },
  lasso: { n: 'Lasso', c: 3, g: 'anfall', d: 'Dra en motståndarpjäs rakt mot dig tills något tar emot.',
    steps: [{ h: 'Välj pjäsen du vill dra hit', get: (s, me) => foe(p => nk(p) && !p.sh)(s, me).filter(q => pull(s, q, me) !== q) }],
    run(s, me, [q], ev) { const t = pull(s, q, me); ev.push({ e: 'fx', n: 'lasso', q, t }); move(s, q, t, ev, 'drag'); land(s, t, ev); } },

  frys: { n: 'Frys', c: 3, g: 'kontroll', d: 'En pjäs blir is i två turer. Den kan varken flytta eller schacka.',
    steps: [{ h: 'Välj pjäsen som ska frysas', get: foe(p => nk(p) && !p.fz && !p.sh) }],
    run(s, me, [q], ev) { set(s, q, { fz: 2 }); ev.push({ e: 'fx', n: 'frys', q }); } },
  storm: { n: 'Isstorm', c: 6, g: 'kontroll', d: 'Fryser alla motståndarpjäser i ett område på 3×3 rutor i två turer.',
    steps: [{ h: 'Välj mitten av isstormen', get: (s, me) => squares(s, (p, q) => inRing(s, q) && [q, ...around(q)].some(t => s.b[t] && s.b[t].c !== me && nk(s.b[t]) && !s.b[t].fz && !s.b[t].sh)) }],
    run(s, me, [q], ev) { ev.push({ e: 'fx', n: 'storm', q }); for (const t of [q, ...around(q)]) { const p = s.b[t]; if (p && p.c !== me && nk(p) && !p.sh) set(s, t, { fz: 2 }); } } },
  mur: { n: 'Mur', c: 3, g: 'kontroll', d: 'Bygg en mur på upp till tre rutor i bredd. Den står i tre rundor.',
    steps: [{ h: 'Välj murens mitt', get: s => squares(s, (p, q) => clear(s, q)) }],
    run(s, me, [q], ev) { const a = []; for (const e of [-1, 0, 1]) if (on(R(q), F(q) + e)) { const t = q + e; if (clear(s, t)) { defuse(s, t, ev); s.tl[t] = { k: 'wall', n: 7 }; a.push(t); } } ev.push({ e: 'fx', n: 'mur', q, a }); } },
  mina: { n: 'Mina', c: 3, q: 1, g: 'kontroll', d: 'Göm en mina på en tom ruta. Första motståndarpjäs som landar där sprängs. Kungen klarar sig.',
    steps: [{ h: 'Välj var minan ska gömmas', get: s => squares(s, (p, q) => clear(s, q)) }],
    run(s, me, [q], ev) { defuse(s, q, ev); s.tl[q] = { k: 'mine', by: me }; ev.push({ e: 'fx', n: 'mina', q, c: me }); } },
  rulla: { n: 'Stormby', c: 4, g: 'kontroll', d: 'Blås en hel rad ett steg i sidled. Den som ramlar ut kommer in på andra sidan.',
    steps: [{ h: 'Välj raden som ska blåsa', get: s => { const o = []; for (let r = 0; r < 8; r++) if (rowOk(s, r)) for (let f = s.ring; f < 8 - s.ring; f++) o.push(SQ(r, f)); return o; } },
      { h: 'Åt vilket håll?', opt: 1, get: () => [['1', 'Mot h-linjen'], ['-1', 'Mot a-linjen']] }],
    run(s, me, [q, d], ev) { ev.push({ e: 'fx', n: 'rulla', r: R(q), d: +d }); roll(s, R(q), +d, ev); s.ep = null; } },
  tyst: { n: 'Tystnad', c: 4, g: 'kontroll', d: 'Motståndaren kan inte använda krafter under sina två nästa turer.',
    steps: [], can: (s, me) => s.P[opp(me)].pow && !s.P[opp(me)].sil ? '' : 'Motståndaren har inga krafter att tysta.',
    run(s, me, _, ev) { s.P[opp(me)].sil = 2; ev.push({ e: 'fx', n: 'tyst', c: opp(me) }); } },
  stold: { n: 'Energistöld', c: 2, q: 1, g: 'kontroll', d: 'Ta tre energi av motståndaren. Spelar ni med kort tar du ett kort i stället.',
    steps: [], can: (s, me) => { const o = s.P[opp(me)]; return (s.cfg.pm === 'kort' ? o.hand.length : o.e) ? '' : 'Det finns inget att stjäla.'; },
    run(s, me, _, ev) {
      const o = s.P[opp(me)], P = s.P[me];
      if (s.cfg.pm === 'kort') { const id = pick(s, o.hand); o.hand = o.hand.filter(x => x !== id); if (P.hand.length < HMAX && !P.hand.includes(id)) P.hand = P.hand.concat(id); ev.push({ e: 'fx', n: 'stold', c: me, id }); }
      else { const n = Math.min(3, o.e); o.e -= n; gainE(s, me, n); ev.push({ e: 'fx', n: 'stold', c: me, k: n }); }
    } },
  kaos: { n: 'Kaos', c: 5, g: 'kontroll', d: 'Alla officerare på brädet byter plats huller om buller. Kungar och bönder står kvar.',
    steps: [], can: s => squares(s, p => p && nk(p) && p.t !== 'p').length > 1 ? '' : 'Det finns för få pjäser att blanda.',
    run(s, me, _, ev) {
      const a = squares(s, p => p && nk(p) && p.t !== 'p'), b0 = s.b;
      ev.push({ e: 'fx', n: 'kaos' });
      for (let i = 0; i < 40; i++) {
        const o = shuffle(s, a); s.b = b0.slice();
        o.forEach((f, j) => { s.b[a[j]] = { ...b0[f], m: 1 }; });
        if (!inCheck(s, me) && o.some((f, j) => f !== a[j])) { o.forEach((f, j) => { if (f !== a[j]) ev.push({ e: 'mv', id: b0[f].id, f, t: a[j], how: 'kaos' }); }); return; }
      }
      s.b = b0; return 'Kaoset hittar ingen ställning där din kung är säker.';
    } },

  skold: { n: 'Sköld', c: 2, q: 1, g: 'skydd', d: 'En egen pjäs kan inte slås eller träffas av krafter under motståndarens två nästa turer.',
    steps: [{ h: 'Välj pjäsen som ska skyddas', get: own(p => nk(p) && !p.sh) }],
    run(s, me, [q], ev) { set(s, q, { sh: 2 }); ev.push({ e: 'fx', n: 'skold', q }); } },
  tina: { n: 'Läkning', c: 2, q: 1, g: 'skydd', d: 'Tar bort is och gift från alla dina pjäser.',
    steps: [], can: (s, me) => own(p => p.fz || p.po)(s, me).length ? '' : 'Ingen av dina pjäser är frusen eller förgiftad.',
    run(s, me, _, ev) { for (const q of own(p => p.fz || p.po)(s, me)) { set(s, q, { fz: 0, po: 0 }); ev.push({ e: 'fx', n: 'tina', q }); } } },
  ater: { n: 'Återuppliva', c: 6, g: 'skydd', d: 'En pjäs du förlorat kommer tillbaka på dina två bakersta rader. Damen är borta för gott.',
    can: (s, me) => s.P[me].cap.some(t => t !== 'q') ? '' : 'Du har ingen pjäs att återuppliva.',
    steps: [{ h: 'Vem ska komma tillbaka?', opt: 1, get: (s, me) => ['r', 'b', 'n', 'p'].filter(t => s.P[me].cap.includes(t)).map(t => [t, { r: 'Torn', b: 'Löpare', n: 'Springare', p: 'Bonde' }[t]]) },
      { h: 'Var ska pjäsen stå?', get: (s, me, [t]) => { const h = homeRow(s, me); return squares(s, (p, q) => clear(s, q) && (R(q) === h + dir(me) || (R(q) === h && t !== 'p'))); } }],
    run(s, me, [t, q], ev) { const P = s.P[me], i = P.cap.indexOf(t); P.cap = P.cap.filter((_, j) => j !== i); defuse(s, q, ev); s.b[q] = { id: s.nid++, t, c: me, m: 1 }; ev.push({ e: 'new', q, id: s.b[q].id }); ev.push({ e: 'fx', n: 'ater', q }); } },
  klon: { n: 'Klona', c: 6, g: 'skydd', d: 'Kopiera en egen bonde, springare eller löpare till en ruta bredvid.',
    steps: [{ h: 'Välj pjäsen som ska klonas', get: (s, me) => own(p => 'pnb'.includes(p.t))(s, me).filter(q => cloneTo(s, q).length) },
      { h: 'Var ska klonen stå?', get: (s, me, [q]) => cloneTo(s, q) }],
    run(s, me, [q, t], ev) { defuse(s, t, ev); s.b[t] = { id: s.nid++, t: s.b[q].t, c: me, m: 1 }; ev.push({ e: 'new', q: t, id: s.b[t].id, from: q }); ev.push({ e: 'fx', n: 'klon', q: t }); } },
  regn: { n: 'Bonderegn', c: 5, g: 'skydd', d: 'Två nya bönder faller ner på din planhalva.',
    steps: [], can: (s, me) => rain(s, me).length ? '' : 'Det finns ingen plats för fler bönder.',
    run(s, me, _, ev) { for (const q of shuffle(s, rain(s, me)).slice(0, 2)) { defuse(s, q, ev); s.b[q] = { id: s.nid++, t: 'p', c: me, m: 1 }; ev.push({ e: 'new', q, id: s.b[q].id }); ev.push({ e: 'fx', n: 'regn', q }); } } },
  upp: { n: 'Uppgradera', c: 5, g: 'skydd', d: 'En egen pjäs blir ett steg bättre: bonde, springare, löpare, torn, dam.',
    steps: [{ h: 'Välj pjäsen som ska uppgraderas', get: own(p => UPP[p.t]) }],
    run(s, me, [q], ev) { const p = s.b[q]; set(s, q, { t: UPP[p.t], pr: p.pr || p.t === 'p' ? 1 : 0, m: 1 }); ev.push({ e: 'fx', n: 'upp', q }); } },
  tid: { n: 'Tidsresa', c: 6, mv: 1, g: 'skydd', d: 'Spola tillbaka motståndarens senaste tur. De måste hitta på något annat.',
    steps: [], can: (s, me) => { const x = s.snap[opp(me)]; return x && x.ring === s.ring && s.ply > 0 ? '' : 'Det finns inget att spola tillbaka.'; },
    run(s, me, _, ev) {
      const x = s.snap[opp(me)];
      s.b = x.b.slice(); s.tl = { ...x.tl }; s.ep = x.ep; s.half = x.half;
      for (const c of [W, B]) { s.P[c].cap = x.cap[c]; s.P[c].pocket = x.pocket[c]; }
      s.left = 1; s.back = 1; ev.push({ e: 'fx', n: 'tid' }); ev.push({ e: 'sync' });
    } },

  tele: { n: 'Teleport', c: 5, mv: 1, g: 'rörelse', d: 'Flytta en egen pjäs till vilken tom ruta som helst. Gäller inte kungen.',
    steps: [{ h: 'Välj pjäsen som ska teleporteras', get: own(p => nk(p) && !p.fz) },
      { h: 'Vart ska den?', get: (s, me, [q]) => squares(s, (p, t) => empty(s, t) && !(s.b[q].t === 'p' && R(t) === lastRow(s, me))) }],
    run(s, me, [q, t], ev) { ev.push({ e: 'fx', n: 'tele', q, t }); move(s, q, t, ev, 'port'); land(s, t, ev); s.ep = null; } },
  dubbel: { n: 'Dubbeldrag', c: 7, q: 1, g: 'rörelse', d: 'Du får göra två drag den här turen. Schackar du med det första är turen slut.',
    steps: [], run(s, me, _, ev) { s.left++; ev.push({ e: 'fx', n: 'dubbel', c: me }); } },
  spok: { n: 'Spökdrag', c: 4, mv: 1, g: 'rörelse', d: 'En löpare, ett torn eller en dam går rakt igenom allt som står i vägen.',
    steps: [{ h: 'Välj pjäsen som ska bli spöke', get: (s, me) => own(p => 'brq'.includes(p.t) && !p.fz)(s, me).filter(q => ghost(s, q).length) },
      { h: 'Vart ska spöket?', get: (s, me, [q]) => ghost(s, q) }],
    run(s, me, [q, t], ev) { ev.push({ e: 'fx', n: 'spok', q, t }); doMove(s, { f: q, t }, ev); } },
  hopp: { n: 'Hästhopp', c: 3, mv: 1, g: 'rörelse', d: 'Valfri egen pjäs hoppar som en springare den här gången.',
    steps: [{ h: 'Välj pjäsen som ska hoppa', get: (s, me) => own(p => p.t !== 'n' && !p.fz)(s, me).filter(q => hop(s, q).length) },
      { h: 'Vart ska den hoppa?', get: (s, me, [q]) => hop(s, q) }],
    run(s, me, [q, t], ev) { doMove(s, { f: q, t, p: s.b[q].t === 'p' && R(t) === lastRow(s, me) ? 'q' : undefined }, ev); } },
  byte: { n: 'Platsbyte', c: 3, g: 'rörelse', d: 'Två av dina egna pjäser byter plats. Kungen får vara med.',
    steps: [{ h: 'Välj första pjäsen', get: own(() => true) },
      { h: 'Välj pjäsen den ska byta med', get: (s, me, [q]) => own(() => true)(s, me).filter(t => t !== q && s.b[t].t !== s.b[q].t && ![[q, t], [t, q]].some(([a, b]) => s.b[a].t === 'p' && R(b) === lastRow(s, me))) }],
    run(s, me, [q, t], ev) { const a = s.b[q], b = s.b[t]; s.b[t] = { ...a, m: 1 }; s.b[q] = { ...b, m: 1 }; ev.push({ e: 'fx', n: 'byte', q, t }); ev.push({ e: 'mv', id: a.id, f: q, t, how: 'port' }); ev.push({ e: 'mv', id: b.id, f: t, t: q, how: 'port' }); s.ep = null; } },
  marsch: { n: 'Bondemarsch', c: 4, g: 'rörelse', d: 'Alla dina bönder som har fritt framför sig tar ett steg framåt. De stannar före sista raden.',
    steps: [],
    run(s, me, _, ev) {
      const d = dir(me), rows = me === W ? [6, 5, 4, 3, 2, 1, 0] : [1, 2, 3, 4, 5, 6, 7]; let n = 0;
      ev.push({ e: 'fx', n: 'marsch', c: me });
      for (const r of rows) for (let f = 0; f < 8; f++) {
        const q = SQ(r, f), p = s.b[q];
        if (p && p.c === me && p.t === 'p' && !p.fz && on(r + d, f) && r + d !== lastRow(s, me) && empty(s, SQ(r + d, f))) { const t = SQ(r + d, f); move(s, q, t, ev, 'vag'); if (s.tl[t] && s.tl[t].k !== 'port') land(s, t, ev); n++; }
      }
      s.half = 0; s.ep = null; if (!n) return 'Ingen bonde kan gå framåt.';
    } },
  joker: { n: 'Joker', c: 3, g: 'rörelse', d: 'En slumpad kraft används på ett slumpat mål. Kan bli precis vad som helst.',
    steps: [],
    run(s, me, _, ev) {
      const ids = shuffle(s, Object.keys(POW).filter(id => id !== 'joker' && id !== 'tid'));
      for (const id of ids) {
        const p = POW[id]; if (p.can && p.can(s, me)) continue;
        for (let n = 0; n < 6; n++) {
          const tg = []; let ok = true;
          for (const st of p.steps) { const l = st.get(s, me, tg); if (!l.length) { ok = false; break; } const x = pick(s, l); tg.push(st.opt ? x[0] : x); }
          if (!ok) break;
          const z = clone(s), e2 = [];
          if (p.run(z, me, tg, e2) || inCheck(z, me)) { s.rng = z.rng; continue; }
          Object.assign(s, z); ev.push({ e: 'joker', id }); e2.forEach(x => ev.push(x)); return;
        }
      }
      return 'Jokern hittade inget att göra.';
    } },
};
function rocket(s, q) { const p = s.b[q], d = dir(p.c); for (let r = R(q) + d; r >= 0 && r < 8; r += d) { const t = SQ(r, F(q)), x = s.b[t]; if (blocked(s, t)) return -1; if (x) return x.c !== p.c && x.t !== 'k' && !x.sh ? t : -1; } return -1; }
function pull(s, q, me) { const d = -dir(me); let t = q; while (on(R(t) + d, F(t)) && empty(s, t + 8 * d) && !(s.b[q].t === 'p' && R(t) + d === lastRow(s, opp(me)))) t += 8 * d; return t; }
function cloneTo(s, q) { const p = s.b[q]; return around(q).filter(t => clear(s, t) && !(p.t === 'p' && R(t) === lastRow(s, p.c))); }
function rain(s, me) { return squares(s, (p, q) => clear(s, q) && (me === W ? R(q) > s.ring && R(q) < 4 : R(q) < 7 - s.ring && R(q) > 3)); }
function rowOk(s, r) { if (r < s.ring || r > 7 - s.ring) return false; let n = 0; for (let f = s.ring; f < 8 - s.ring; f++) { const t = s.tl[SQ(r, f)]; if (t && t.k === 'wall') return false; if (s.b[SQ(r, f)]) n++; } return n > 0; }
function roll(s, r, d, ev) {
  const lo = s.ring, n = 8 - 2 * s.ring, row = [];
  for (let i = 0; i < n; i++) row.push(s.b[SQ(r, lo + i)]);
  for (let i = 0; i < n; i++) {
    const j = (i + d + n) % n, p = row[i];
    s.b[SQ(r, lo + j)] = p ? { ...p, m: 1 } : null;
    if (p) ev.push({ e: 'mv', id: p.id, f: SQ(r, lo + i), t: SQ(r, lo + j), how: Math.abs(i - j) > 1 ? 'wrap' : 'vag' });
  }
}
function ghost(s, q) {
  const p = s.b[q], o = [], L = s.P[p.c].rng;
  for (const [a, b] of p.t === 'b' ? DIAG : p.t === 'r' ? ORTO : ALLA) {
    let thru = false;
    for (let i = 1; i <= L && on(R(q) + a * i, F(q) + b * i); i++) {
      const t = SQ(R(q) + a * i, F(q) + b * i), x = s.b[t];
      if (thru && !blocked(s, t) && (!x || (x.c !== p.c && x.t !== 'k' && !x.sh))) o.push(t);
      if (x || blocked(s, t)) thru = true;
    }
  }
  return o;
}
function hop(s, q) {
  const p = s.b[q], o = [];
  for (const [a, b] of HOPP) if (on(R(q) + a, F(q) + b)) { const t = SQ(R(q) + a, F(q) + b), x = s.b[t]; if (!blocked(s, t) && (!x || (x.c !== p.c && x.t !== 'k' && !x.sh))) o.push(t); }
  return o;
}

const cost = (s, c, id) => s.cfg.pm === 'kort' ? 0 : s.P[c].half ? Math.ceil(POW[id].c / 2) : POW[id].c;
const powers = (s, c) => !s.P[c].pow ? [] : s.cfg.pm === 'kort' ? s.P[c].hand : s.P[c].deck;
/* Tom text = går att använda, annars orsaken. */
function why(s, id) {
  const me = s.turn, P = s.P[me], p = POW[id];
  if (!p || !P.pow) return 'Du har inga krafter i den här matchen.';
  if (!powers(s, me).includes(id)) return 'Du har inte den kraften.';
  if (P.sil) return 'Du är tystad den här turen.';
  if (s.hs) return 'Krafter väntar tills försprånget är slut.';
  if (s.pw) return 'Du har redan använt en kraft den här turen.';
  if (s.cfg.pm === 'energi' && P.e < cost(s, me, id)) return `Kostar ${cost(s, me, id)} energi, du har ${P.e}.`;
  return p.can ? p.can(s, me) : '';
}
/* Nästa val i en kraft, eller null när allt är valt. */
function step(s, id, tg) { const st = POW[id].steps[tg.length]; return st ? { h: st.h, opt: !!st.opt, list: st.get(s, s.turn, tg) } : null; }
const passes = (s, id) => !(POW[id].q || (s.cfg.tempo === 'turbo' && !POW[id].mv));

/* Utför själva handlingen på s. Ger feltext eller tomt. */
function core(s, a, ev) {
  const me = s.turn;
  if (a.k === 'm') {
    const m = pseudo(s, a.f).find(x => x.t === a.t && (x.p || '') === (a.p || '') && !!x.cs === !!a.cs);
    if (!m) return 'Så går inte den pjäsen.';
    s.last = { f: m.f, t: m.cs ? castleTo(m) : m.t }; doMove(s, m, ev); s.left--;
  } else if (a.k === 'd') {
    if (!dropOk(s, a.t, a.q)) return 'Pjäsen kan inte släppas där.';
    const P = s.P[me]; P.pocket = { ...P.pocket, [a.t]: P.pocket[a.t] - 1 };
    s.b[a.q] = { id: s.nid++, t: a.t, c: me, m: 1 }; s.last = { f: a.q, t: a.q }; s.ep = null; s.half = 0;
    ev.push({ e: 'new', q: a.q, id: s.b[a.q].id, drop: 1 }); land(s, a.q, ev); s.left--;
  } else if (a.k === 'p') {
    const w = why(s, a.id); if (w) return w;
    const p = POW[a.id], tg = Array.isArray(a.tg) ? a.tg : [];
    if (tg.length !== p.steps.length) return 'Kraften saknar mål.';
    for (let i = 0; i < tg.length; i++) if (!step(s, a.id, tg.slice(0, i)).list.some(x => p.steps[i].opt ? x[0] === tg[i] : x === tg[i])) return 'Kraften kan inte användas där.';
    const P = s.P[me];
    if (s.cfg.pm === 'kort') P.hand = P.hand.filter(x => x !== a.id); else P.e -= cost(s, me, a.id);
    ev.push({ e: 'power', id: a.id, c: me });
    const err = p.run(s, me, tg, ev); if (err) return err;
    s.pw = 1; s.half = 0; s.last = null;
    if (passes(s, a.id)) s.left--;
  } else return 'Okänd handling.';
  return inCheck(s, me) ? 'Din kung skulle stå i schack.' : '';
}
function dropOk(s, t, q) {
  if (!s.cfg.tw.drop || !(s.P[s.turn].pocket[t] > 0) || !Number.isInteger(q) || q < 0 || q > 63 || !empty(s, q) || s.hs) return false;
  if (s.tl[q] && s.tl[q].k === 'port') return false;
  return t !== 'p' || (R(q) !== lastRow(s, s.turn) && R(q) !== homeRow(s, s.turn));
}
const ok = (s, a) => { const z = clone(s); return !core(z, a, NOEV); };

/* Snabbare variant för vanliga drag när vi redan har dem från pseudo(). */
function legalOf(s, list, first) {
  const me = s.turn, out = [];
  for (const m of list) { const z = clone(s); doMove(z, m, NOEV); if (!inCheck(z, me)) { out.push(m); if (first) break; } }
  return out;
}
const legal = (s, f) => s.over ? [] : legalOf(s, pseudo(s, f));
function drops(s, first) {
  const o = []; if (!s.cfg.tw.drop || s.hs) return o;
  const chk = inCheck(s, s.turn);
  for (const t in s.P[s.turn].pocket) for (let q = 0; q < 64; q++) if (dropOk(s, t, q)) {
    const a = { k: 'd', t, q }; if (!chk || ok(s, a)) { o.push(a); if (first) return o; }
  }
  return o;
}
const anyMove = s => legalOf(s, pseudo(s), true).length > 0 || drops(s, true).length > 0;
function* targets(s, id, tg = []) {
  const st = step(s, id, tg); if (!st) { yield { k: 'p', id, tg }; return; }
  for (const x of st.list) yield* targets(s, id, tg.concat([st.opt ? x[0] : x]));
}
function anyPower(s) {
  if (!s.P[s.turn].pow) return null;
  for (const id of powers(s, s.turn)) { if (why(s, id)) continue; for (const a of targets(s, id)) if (ok(s, a)) return a; }
  return null;
}

/* ---------- turen är slut ---------- */
/* Provar en ändring. Om den skulle ställa väntande spelares kung i schack görs den inte. */
function attempt(s, fn, ev, strict) {
  const z = clone(s), e2 = []; const no = fn(z, e2);
  if (no === false || inCheck(z, opp(z.turn))) { s.rng = z.rng; return false; }
  if (strict && (inCheck(z, z.turn) || !anyMove(z))) { s.rng = z.rng; return false; }
  Object.assign(s, z); e2.forEach(x => ev.push(x)); return true;
}
function endTurn(s, ev) {
  const me = s.turn, en = opp(me);
  const moved = s.last;
  for (let q = 0; q < 64; q++) {
    const p = s.b[q]; if (!p) continue;
    if (p.c === me && p.fz) set(s, q, { fz: p.fz - 1 });
    if (p.c === en && p.sh) set(s, q, { sh: p.sh - 1 });
  }
  if (s.P[me].sil) s.P[me].sil--;
  s.turn = en; s.ply++; s.pw = 0; s.hs = 0; s.ban = null;
  s.left = s.cfg.tw.double ? 2 : 1;
  if (s.P[en].head) { s.left += s.P[en].head; s.hs = 1; s.P[en].head = 0; }
  for (let q = 0; q < 64; q++) {
    const p = s.b[q]; if (!p || p.c !== en || !p.po) continue;
    if (p.po > 1) set(s, q, { po: p.po - 1 });
    else attempt(s, (z, e) => { if (z.b[q].sh) set(z, q, { sh: 0 }); kill(z, q, e, 'gift'); }, ev);
  }
  for (const k of Object.keys(s.tl)) {
    const t = s.tl[k]; if (t.n === undefined || t.k !== 'wall') continue;
    if (t.n > 1) s.tl[k] = { ...t, n: t.n - 1 }; else attempt(s, z => { delete z.tl[k]; }, ev);
  }
  const P = s.P[en];
  if (P.pow) { if (s.cfg.pm === 'energi') gainE(s, en, P.gain); else if (++P.tick % Math.max(1, 4 - P.gain) === 0) draw(s, en, ev); }
  world(s, ev);
  if (s.back) { s.back = 0; const m = s.snap[en] && s.snap[en].mv; if (m && m.f !== m.t) { s.ban = m; if (!legalOf(s, pseudo(s), true).length) s.ban = null; } }
  if (s.snap[me]) s.snap[me] = { ...s.snap[me], mv: moved };
  s.snap[en] = snap(s);
  judge(s, ev);
}
/* Banan lever: ras, oväder och kistor. */
function world(s, ev) {
  const tw = s.cfg.tw, round = s.ply / 2;
  if (s.warn && s.ply >= s.warn.at) {
    const w = s.warn; s.warn = null; ev.push({ e: 'meteors', a: w.a });
    for (const q of w.a) attempt(s, (z, e) => { e.push({ e: 'boom', q, r: 0 }); kill(z, q, e, 'boom'); }, ev);
  }
  if (tw.shrink && s.ring < 2 && round >= SHRINK[s.ring]) attempt(s, collapse, ev);
  if (tw.chests && s.ply % 6 === 0 && Object.values(s.tl).filter(t => t.k === 'chest').length < 2) {
    const a = squares(s, (p, q) => empty(s, q) && !s.tl[q] && R(q) > 1 && R(q) < 6);
    if (a.length) { const q = pick(s, a); s.tl[q] = { k: 'chest' }; ev.push({ e: 'spawn', q }); }
  }
  if (tw.events && s.ply > 0 && s.ply % 10 === 0 && !inCheck(s, s.turn)) {
    const pow = s.P.w.pow || s.P.b.pow;
    const kinds = shuffle(s, ['meteor', 'meteor', 'vind', 'istid', 'lyft', 'vulkan', ...(pow ? ['guld', 'guld'] : [])]);
    for (const k of kinds) if (attempt(s, (z, e) => { e.push({ e: 'event', k }); return EVENTS[k](z, e); }, ev, true)) break;
  }
}
const EVENTS = {
  meteor(s) { const a = shuffle(s, squares(s, p => p && nk(p))).slice(0, 2).concat(shuffle(s, squares(s, (p, q) => empty(s, q))).slice(0, 2)); if (!a.length) return false; s.warn = { a, at: s.ply + 2 }; },
  vind(s, ev) { const r = [0, 1, 2, 3, 4, 5, 6, 7].filter(x => rowOk(s, x)); if (!r.length) return false; const y = pick(s, r), d = pick(s, [-1, 1]); ev.push({ e: 'fx', n: 'rulla', r: y, d }); roll(s, y, d, ev); s.ep = null; },
  istid(s, ev) { for (const c of [W, B]) for (const q of shuffle(s, squares(s, p => p && p.c === c && nk(p) && !p.fz)).slice(0, 2)) { set(s, q, { fz: 2 }); ev.push({ e: 'fx', n: 'frys', q }); } },
  lyft(s, ev) { let n = 0; for (const c of [W, B]) { const a = squares(s, p => p && p.c === c && p.t === 'p'); if (!a.length) return false; const q = pick(s, a); set(s, q, { t: 'n', pr: 1, m: 1 }); ev.push({ e: 'fx', n: 'upp', q }); n++; } return n > 0; },
  vulkan(s, ev) { const a = shuffle(s, squares(s, (p, q) => empty(s, q) && !s.tl[q] && R(q) > 1 && R(q) < 6)).slice(0, 3); if (!a.length) return false; for (const q of a) s.tl[q] = { k: 'wall', n: 9 }; ev.push({ e: 'fx', n: 'mur', q: a[0], a }); },
  guld(s, ev) { for (const c of [W, B]) if (s.cfg.pm === 'kort') draw(s, c, ev); else gainE(s, c, 4); },
};
function collapse(s, ev) {
  ev.push({ e: 'collapse', ring: s.ring });
  s.ring++;
  const kings = [];
  for (let q = 0; q < 64; q++) {
    if (inRing(s, q)) continue;
    const p = s.b[q];
    if (p && p.t === 'k') { kings.push([q, p]); s.b[q] = null; }
    else if (p) { s.b[q] = null; lose(s, p); ev.push({ e: 'die', q, id: p.id, why: 'fall' }); }
    if (s.tl[q]) { const t = s.tl[q]; delete s.tl[q]; if (t.k === 'port') delete s.tl[t.to]; }
  }
  for (const [q, p] of kings) {
    const a = squares(s, (x, t) => empty(s, t) && !s.tl[t] && !attacked(s, t, opp(p.c)))
      .sort((x, y) => dist(q, x) - dist(q, y));
    if (!a.length) return false;
    s.b[a[0]] = { ...p, m: 1 }; ev.push({ e: 'mv', id: p.id, f: q, t: a[0], how: 'hop' });
  }
  for (const c of [W, B]) for (let f = 0; f < 8; f++) { const q = SQ(lastRow(s, c), f), p = s.b[q]; if (p && p.c === c && p.t === 'p') { set(s, q, { t: 'q', pr: 1 }); ev.push({ e: 'promo', q }); } }
  s.ep = null; s.half = 0;
}
const dist = (a, b) => Math.max(Math.abs(R(a) - R(b)), Math.abs(F(a) - F(b))) + (Math.abs(R(a) - R(b)) + Math.abs(F(a) - F(b))) / 10;

const end = (s, w, y, ev) => { s.over = { w, y }; ev.push({ e: 'over' }); };
function judge(s, ev) {
  const me = s.turn, en = opp(me); s.alarm = 0;
  const chk = inCheck(s, me);
  if (chk) {
    s.P[en].checks++; ev.push({ e: 'check', c: me });
    if (s.cfg.tw.three && s.P[en].checks >= 3) return end(s, en, 'tre schackar', ev);
  }
  if (!anyMove(s)) {
    if (anyPower(s)) { s.alarm = 1; ev.push({ e: 'alarm', chk }); }
    else if (chk) { if (!extraLife(s, ev)) return end(s, en, 'schackmatt', ev); }
    else return end(s, null, 'patt', ev);
  }
  const men = s.b.filter(Boolean);
  if (!s.cfg.tw.hill && !s.cfg.tw.drop) {
    if (men.length === 2) return end(s, null, 'bara kungar kvar', ev);
    if (s.cfg.pm === 'off' && men.length === 3 && men.some(p => p.t === 'n' || p.t === 'b')) return end(s, null, 'för få pjäser för matt', ev);
  }
  if (s.half >= 100) return end(s, null, 'femtio drag utan slag', ev);
  const key = s.b.map(p => p ? (p.c === W ? p.t.toUpperCase() : p.t) : '.').join('') + s.turn + s.ring + JSON.stringify(s.P.w.pocket) + JSON.stringify(s.P.b.pocket);
  s.rep = { ...s.rep, [key]: (s.rep[key] || 0) + 1 };
  if (s.rep[key] >= (s.cfg.pm === 'off' ? 3 : 5)) return end(s, null, 'samma ställning för många gånger', ev);
}
function extraLife(s, ev) {
  const me = s.turn, P = s.P[me]; if (!P.lives) return false;
  const k = kingSq(s, me), king = s.b[k];
  const place = z => {
    const b = z.b[k]; z.b[k] = null;
    const a = squares(z, (p, q) => q !== k && empty(z, q) && !z.tl[q] && !attacked(z, q, opp(me)) && !(z.cfg.tw.hill && HILL.includes(q)));
    z.b[k] = b; return a;
  };
  const home = homeRow(s, me);
  for (let round = 0; round < 2; round++) {
    const z = clone(s), e2 = [];
    /* Andra försöket: pjäserna som schackar slås ut. */
    if (round) for (const q of squares(z, (p, i) => p && p.c !== me && p.t !== 'k' && attacks(z, i, k))) { set(z, q, { sh: 0 }); kill(z, q, e2, 'boom'); }
    for (const q of [...(round && !inCheck(z, me) ? [k] : []), ...place(z).sort((a, b) => Math.abs(R(a) - home) - Math.abs(R(b) - home) || dist(a, k) - dist(b, k))]) {
      const y = clone(z); y.b[k] = null; y.b[q] = { ...king, m: 1 };
      if (inCheck(y, me) || inCheck(y, opp(me)) || !anyMove(y)) continue;
      y.P[me].lives--; Object.assign(s, y);
      e2.forEach(x => ev.push(x)); ev.push({ e: 'life', c: me, q }); if (q !== k) ev.push({ e: 'mv', id: king.id, f: k, t: q, how: 'port' });
      return true;
    }
  }
  return false;
}

/* Spelar en handling. Ger { s, ev } eller { err }. */
function act(s0, a) {
  if (!a || typeof a !== 'object') return { err: 'Okänd handling.' };
  if (s0.over) return { err: 'Matchen är slut.' };
  const s = clone(s0), ev = [];
  if (a.k === 'resign' || a.k === 'flag') {
    const c = a.c === B ? B : W; end(s, opp(c), a.k === 'flag' ? 'tiden tog slut' : 'uppgivet', ev); return { s, ev };
  }
  if (a.k === 'draw') { end(s, null, 'överenskommet', ev); return { s, ev }; }
  const me = s.turn, err = core(s, a, ev);
  if (err) return { err };
  if (a.k === 'm' && s.cfg.tw.hill && HILL.includes(kingSq(s, me)) && s0.b[a.f].t === 'k') { end(s, me, 'kungen nådde kullen', ev); return { s, ev }; }
  if (inCheck(s, opp(me))) s.left = 0;
  if (s.left > 0 && !anyMove(s)) s.left = 0;
  if (s.left <= 0) endTurn(s, ev); else ev.push({ e: 'again', n: s.left });
  return { s, ev };
}

/* ---------- match = inställningar + logg ---------- */
class Game {
  constructor(cfg) { this.cfg = clean(cfg); this.stack = [create(this.cfg)]; this.log = []; this.undone = { w: 0, b: 0 }; }
  get s() { return this.stack[this.stack.length - 1]; }
  undoLeft(c) { return this.cfg.undo + (this.cfg.und === c ? this.cfg.h.undo || 0 : 0) - this.undone[c]; }
  /* Ångra: tillbaka till starten av spelarens förra tur. */
  undoTo(c) {
    let i = this.stack.length - 1;
    while (i > 0 && this.stack[i].turn === c && !this.stack[i].over) i--;
    while (i > 0 && this.stack[i].turn !== c) i--;
    while (i > 0 && this.stack[i - 1].turn === c) i--;
    return this.stack[i].turn === c && i < this.stack.length - 1 ? i : -1;
  }
  play(a) {
    if (a && a.k === 'undo') {
      const c = a.c === B ? B : W, i = this.undoTo(c);
      if (this.undoLeft(c) < 1) return { err: 'Inga ångringar kvar.' };
      if (i < 0) return { err: 'Det finns inget att ångra.' };
      this.stack.length = i + 1; this.undone[c]++; this.log.push(a);
      return { s: this.s, ev: [{ e: 'undo', c }] };
    }
    const r = act(this.s, a); if (r.err) return r;
    this.stack.push(r.s); this.log.push(a); return r;
  }
  static load(cfg, log) { const g = new Game(cfg); for (const a of log) { const r = g.play(a); if (r.err) throw new Error(r.err); } return g; }
}
/* Kort kontrollsumma så att två mobiler kan märka om de räknat olika. */
function hash(s) {
  const t = s.b.map(p => p ? p.c + p.t + (p.fz || 0) + (p.sh || 0) + (p.po || 0) : '-').join('') + s.turn + s.ply + s.left + s.rng + s.ring + s.P.w.e + s.P.b.e + s.P.w.hand + s.P.b.hand + JSON.stringify(s.tl);
  let h = 5381; for (let i = 0; i < t.length; i++) h = (h * 33 ^ t.charCodeAt(i)) >>> 0; return h;
}

const E = { W, B, opp, R, F, SQ, name, VAL, TYPE, POW, TWISTS, SETUPS, HANDI, HNUM, HILL, EMAX, HMAX, SHRINK, SHRINK_WARN,
  defaults, clean, edge, create, clone, act, ok, core, legal, pseudo, legalOf, drops, targets, step, why, cost, powers, passes, castleTo,
  inCheck, attacked, attacks, kingSq, inRing, blocked, anyMove, anyPower, doMove, hash, Game, NOEV, squares };
if (typeof module !== 'undefined' && module.exports) module.exports = E; else root.E = E;
})(typeof self !== 'undefined' ? self : this);
