/* Blixtschack – gränssnittet: menyer, bräde, effekter i rätt ordning, datorn och kompisen. */
{
'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const wait = ms => new Promise(r => setTimeout(r, ms));
const ic = Art.icon, POW = E.POW;
const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem('bs.' + k)); return v === null ? d : v; } catch (e) { return d; } };
const store = (k, v) => { try { v === undefined ? localStorage.removeItem('bs.' + k) : localStorage.setItem('bs.' + k, JSON.stringify(v)); } catch (e) { /* privat läge */ } };
/* Inuti Claude-appen går det inte att koppla ihop mobiler, bara att skicka koder. */
const BOXED = typeof RTCPeerConnection === 'undefined' || self !== top || /claude/.test(location.hostname);

/* ---------- val inför matchen ---------- */
const FRESH = () => ({ n1: '', n2: '', me: '', col: 'w', und: 0, lvl: 2, look: 'table', pm: 'energi', tempo: 'drag', gain: 1, start: 3, deck: 'alla', pool: Object.keys(POW), setup: 'std', tw: {}, h: { rem: [] }, undo: 0, clock: 0, inc: 0, pre: 'super', bot: 2 });
let C = { ...FRESH(), ...load('cfg', {}) };
C.h = C.h && Array.isArray(C.h.rem) ? C.h : { rem: [] };
let mode = 'same', openSec = new Set(['und']), M = null, V = {};

const PRE = {
  super: { n: 'Superkrafter', d: 'Samla energi och släpp loss 30 krafter.', i: 'blixt', c: { pm: 'energi', tempo: 'drag', gain: 1, start: 3, deck: 'alla', setup: 'std', tw: {} } },
  kaos: { n: 'Totalt kaos', d: 'Slumpade kort, oväder, kistor och portaler.', i: 'kaos', c: { pm: 'kort', tempo: 'turbo', gain: 2, setup: 's960', tw: { events: true, chests: true, portals: true } } },
  sista: { n: 'Sista brädet', d: 'Brädet krymper. Den som står kvar vinner.', i: 'meteor', c: { pm: 'energi', tempo: 'drag', gain: 1, start: 3, deck: 'alla', setup: 'std', tw: { shrink: true, events: true } } },
  kull: { n: 'Kungens kulle', d: 'Först med kungen till mitten vinner.', i: 'flag', c: { pm: 'energi', tempo: 'drag', gain: 1, start: 3, deck: 'alla', setup: 'std', tw: { hill: true } } },
  fall: { n: 'Fallskärm', d: 'Det du slår blir ditt och kan släppas ner.', i: 'regn', c: { pm: 'off', setup: 'std', tw: { drop: true } } },
  bang: { n: 'Dynamit', d: 'Varje slag exploderar. Kistor med godis.', i: 'mina', c: { pm: 'energi', tempo: 'drag', gain: 1, start: 3, deck: 'slump', setup: 'std', tw: { explode: true, chests: true } } },
  bonde: { n: 'Bondekrig', d: 'Sexton bönder var och full fart framåt.', i: 'marsch', c: { pm: 'energi', tempo: 'drag', gain: 1, start: 3, deck: 'slump', setup: 'pawn', tw: { spawn: true } } },
  klass: { n: 'Vanligt schack', d: 'Inga krafter och inga twistar.', i: 'tid', c: { pm: 'off', setup: 'std', tw: {} } },
};
const LEVEL = [
  ['Lite', { radar: true, undo: 2, tips: 2, rem: [] }],
  ['Lagom', { radar: true, dbl: true, undo: 3, tips: 3, rem: [1] }],
  ['Mycket', { radar: true, only: true, lives: 1, undo: 3, tips: 3, rem: [1, 3] }],
  ['Galet', { radar: true, only: true, half: true, full: true, xq: true, sking: true, lives: 2, undo: 5, tips: 5, rem: [0, 3, 7] }],
];
const rnd = n => Math.floor(Math.random() * n);
const seed = () => crypto.getRandomValues(new Uint32Array(1))[0] & 0x7fffffff;
const p1 = () => mode === 'same' ? (C.n1.trim() || 'Spelare 1') : (C.me.trim() || 'Jag');
const p2 = () => mode === 'same' ? (C.n2.trim() || 'Spelare 2') : mode === 'bot' ? 'Datorn' : mode === 'link' ? (C.n2.trim() || 'Kompisen') : 'Kompisen';
function build() {
  const c1 = C.col === 'r' ? (rnd(2) ? 'w' : 'b') : C.col, n1 = p1(), n2 = p2();
  const cfg = E.clean({ ...C, seed: seed(), names: { [c1]: n1, [E.opp(c1)]: n2 }, und: C.und ? (C.und === 1 ? c1 : E.opp(c1)) : null, clock: mode === 'link' ? 0 : C.clock });
  return { cfg, c1 };
}
const twText = c => Object.keys(E.TWISTS).filter(t => c.tw[t]).map(t => E.TWISTS[t].n);
const cut = a => a.length > 2 ? a.slice(0, 2).join(', ') + ' +' + (a.length - 2) : a.join(', ');

/* ---------- skärmar ---------- */
function show(id) { for (const x of ['home', 'setup', 'codex', 'game']) $('#' + x).hidden = x !== id; $$('body>.sheet').forEach(x => x.remove()); scrollTo(0, 0); }
const at = (x, y, s, t, c, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><g class="pc ${c}">${Art.raw[t]}</g></g>`;
function home() {
  const m = load('match', null), on = m && m.log && !m.over;
  $('#home').innerHTML = `<svg class="art" viewBox="0 0 400 330" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <defs><linearGradient id="g1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a363d"/><stop offset="1" stop-color="#2f8a8d"/></linearGradient><linearGradient id="g2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6fd6dd"/><stop offset="1" stop-color="#1f8ea6"/></linearGradient></defs>
  <path fill="url(#g1)" d="M0 0h400v330H0z"/>
  <path fill="#1a626a" d="M0 96c18-30 50-26 62-8 12-30 62-34 78-6 22-22 60-14 64 12 26-18 62-8 66 14 24-22 66-18 78 6 14-14 38-14 52-4V0H0z"/>
  <path fill="#0f4a52" d="M0 58c26-22 48-14 58 4 18-26 58-22 68 2 26-20 62-10 66 12 24-20 60-14 70 6 22-20 58-16 66 4 20-20 52-20 72-4V0H0z"/>
  <path fill="#fff" d="M226 40l-46 74h27l-20 62 70-88h-32l30-48z" stroke="#ffd21f" stroke-width="9" stroke-linejoin="round"/>
  <path fill="#ff5a3c" d="M206 152l16 26 34-16-13 30 34 8-34 11 13 30-32-13-18 32-16-31-32 14 12-31-34-9 34-11-14-29 33 14z"/><path fill="#ffd21f" d="M206 172l10 18 20-8-7 18 20 6-20 7 7 18-20-7-10 19-10-18-19 8 7-19-20-7 20-7-8-17 20 7z"/>
  ${at(158, 150, .98, 'q', 'b', 9)}
  ${at(28, 176, .82, 'r', 'b', -14)}${at(292, 168, .82, 'n', 'b', 12)}
  <path fill="#1a7f97" d="M0 262c34-34 62-8 88-20s34-34 70-24 40 30 76 18 40-30 74-22 52 30 92 6v110H0z"/>
  <path fill="url(#g2)" d="M0 284c26-30 58-10 84-20 26-10 44-26 74-14s48 24 80 10 52-24 82-12 50 12 80-4v86H0z"/>
  <path fill="#fff" opacity=".9" d="M0 284c26-30 58-10 84-20 26-10 44-26 74-14s48 24 80 10 52-24 82-12 50 12 80-4v9c-30 16-50 16-80 4s-50-2-82 12-52 2-80-10-48 4-74 14-58-10-84 20z"/>
  ${at(74, 206, .8, 'p', 'w', -10)}${at(240, 200, .84, 'k', 'w', 6)}
  <path fill="#0f4a52" d="M0 312c40-14 70 8 110-2s70-18 110-4 70 12 100 0 54-8 80 2v26H0z"/></svg>
  <h1>Blixtschack</h1>
  <div class="in"><p class="lead">Schack med superkrafter. Blixtra bort en dam, sänd en flodvåg och ge den svagare lite extra hjälp.</p>
  ${on ? `<button class="btn" data-a="resume">${ic('play')}<span>Fortsätt matchen<small>${esc(m.cfg.names.w)} mot ${esc(m.cfg.names.b)}</small></span></button>` : ''}
  <button class="btn hot" data-a="new" data-v="same">${ic('one')}<span>Samma mobil<small>Ni sitter bredvid eller mitt emot varandra</small></span></button>
  <button class="btn" data-a="friend">${ic('two')}<span>Varsin mobil<small>Med rumskod, länk eller drag för drag</small></span></button>
  <button class="btn dim" data-a="new" data-v="bot">${ic('bot')}<span>Mot datorn<small>Öva själv i tre nivåer</small></span></button>
  <div class="two"><button class="btn dim sm" data-a="codex" data-v="k">${ic('book')}Alla krafter</button><button class="btn dim sm" data-a="codex" data-v="h">${ic('tips')}Så spelar du</button></div></div>`;
  show('home');
}
const seg = (k, list, val) => `<div class="seg" role="group">${list.map(([v, n]) => `<button data-a="set" data-k="${k}" data-v="${v}" aria-pressed="${String(val) === String(v)}">${esc(n)}</button>`).join('')}</div>`;
const tog = (a, k, n, d, on) => `<button class="tog" data-a="${a}" data-v="${k}" aria-pressed="${!!on}"><span><b>${n}</b>${d ? `<small>${d}</small>` : ''}</span><i></i></button>`;
const step = (k, o) => { const v = C.h[k] || 0; return `<div class="stp"><span><b>${o.n}</b><small>${o.d}</small></span><button data-a="hn" data-k="${k}" data-v="-1" aria-label="Minska" ${v ? '' : 'disabled'}>−</button><output>${v}</output><button data-a="hn" data-k="${k}" data-v="1" aria-label="Öka" ${v < o.max ? '' : 'disabled'}>+</button></div>`; };
const sec = (id, n, sum, body) => `<details class="sec" data-id="${id}" ${openSec.has(id) ? 'open' : ''}><summary><h2>${n}</h2><span>${esc(sum)}</span>${ic('back')}</summary>${body}</details>`;

function setup(keep) {
  const y = keep ? scrollY : 0, sx = keep && $('.pre') ? $('.pre').scrollLeft : 0, n1 = p1(), n2 = p2(), hen = C.und === 1 ? n1 : n2, den = C.und === 1 ? n2 : n1;
  const std = 'rnbqkbnrpppppppp', edge = E.edge(E.clean({ ...C, und: C.und ? 'w' : null })), tw = twText(C);
  const title = { same: 'Samma mobil', bot: 'Mot datorn', net: 'Varsin mobil', link: 'Drag för drag' }[mode];
  $('#setup').innerHTML = `<div class="bar"><button class="round" data-a="home" aria-label="Tillbaka">${ic('back')}</button><h1>${title}</h1></div>
  <section class="sec"><h2>Spelare</h2>
  ${mode === 'same' ? `<div class="names"><label>Spelare 1<input type="text" id="n1" maxlength="14" placeholder="Namn" value="${esc(C.n1)}" autocomplete="off"></label><label>Spelare 2<input type="text" id="n2" maxlength="14" placeholder="Namn" value="${esc(C.n2)}" autocomplete="off"></label></div><h3>Vem är vit och börjar?</h3>${seg('col', [['w', n1], ['b', n2], ['r', 'Slumpa']], C.col)}
  <h3>Var är mobilen?</h3>${seg('look', [['table', 'Mellan oss'], ['pass', 'Skickas runt'], ['still', 'Står still']], C.look)}<p class="hint">${{ table: 'Hela skärmen vänds mot den som har turen.', pass: 'Brädet vänds så att du alltid spelar uppåt.', still: 'Vit är alltid nederst.' }[C.look]}</p>`
  : `<div class="names"${mode === 'link' ? '' : ' style="grid-template-columns:1fr"'}><label>Ditt namn<input type="text" id="me" maxlength="14" placeholder="Namn" value="${esc(C.me)}" autocomplete="off"></label>${mode === 'link' ? `<label>Kompisens namn<input type="text" id="n2" maxlength="14" placeholder="Namn" value="${esc(C.n2)}" autocomplete="off"></label>` : ''}</div><h3>Din färg</h3>${seg('col', [['w', 'Vit, börjar'], ['b', 'Svart'], ['r', 'Slumpa']], C.col)}`}
  ${mode === 'bot' ? `<h3>Hur bra är datorn?</h3>${seg('bot', [[1, 'Lätt'], [2, 'Medel'], [3, 'Svår']], C.bot)}` : ''}</section>
  <section class="sec"><h2>Spelläge</h2><div class="pre">${Object.entries(PRE).map(([k, p]) => `<button data-a="pre" data-v="${k}" aria-pressed="${C.pre === k}">${ic(p.i)}<b>${p.n}</b><span>${p.d}</span></button>`).join('')}</div>
  <button class="btn dim sm" data-a="dice" style="width:100%;margin-top:6px">${ic('dice')}Slumpa ett läge</button></section>
  ${sec('und', 'Underläge', C.und ? hen + ' får hjälp' : 'Ingen', `<p class="hint">Den som är i underläge får hjälp, och den andra får det svårare.</p>${seg('und', [[0, 'Ingen'], [1, n1], [2, n2]], C.und)}
  ${C.und ? `<div class="lvl">${LEVEL.map((l, i) => `<button data-a="lvl" data-v="${i}">${l[0]}</button>`).join('')}<button data-a="lvl" data-v="r">Slumpa</button></div>
  <div class="meter">${edge ? `Hjälpen är värd ungefär ${String(Math.round(edge * 2) / 2).replace('.', ',')} bönder` : 'Välj vad ' + esc(hen) + ' ska få'}<div><i style="width:${Math.min(100, edge * 2.6)}%"></i></div></div>
  <h3>Pjäser som ${esc(den)} får börja utan</h3><div class="army">${[...std].map((t, i) => `<button data-a="rem" data-v="${i}" ${i === 4 ? 'disabled' : ''} class="${C.h.rem.includes(i) ? 'off' : ''}" aria-pressed="${C.h.rem.includes(i)}" aria-label="Ta bort ${E.TYPE[t]}">${Art.piece(t, (C.und === 1) === (C.col !== 'b') ? 'b' : 'w')}</button>`).join('')}</div><p class="hint">Tryck på en pjäs för att ta bort den.</p>
  <h3>Det här får ${esc(hen)}</h3>${Object.entries(E.HANDI).map(([k, o]) => tog('hb', k, o.n, k === 'time' && !C.clock ? 'Kräver att klockan är på.' : (k === 'dbl' || k === 'half') && C.pm !== 'energi' ? 'Gäller när krafterna kostar energi.' : '', C.h[k])).join('')}
  ${Object.entries(E.HNUM).filter(([k]) => !(mode === 'link' && k === 'undo')).map(([k, o]) => step(k, o)).join('')}` : ''}`)}
  ${sec('pow', 'Krafter', { off: 'Av', energi: 'Energi', kort: 'Kort' }[C.pm], `${seg('pm', [['energi', 'Energi'], ['kort', 'Kort'], ['off', 'Av']], C.pm)}<p class="hint">${{ energi: 'Du får energi varje tur och när du slår en pjäs. Krafterna kostar olika mycket.', kort: 'Du drar slumpade kraftkort som är gratis att spela.', off: 'Bara pjäserna räknas.' }[C.pm]}</p>
  ${C.pm === 'off' ? '' : `<h3>När du använder en kraft</h3>${seg('tempo', [['drag', 'Är det ditt drag'], ['turbo', 'Får du flytta också']], C.tempo)}<h3>${C.pm === 'kort' ? 'Nya kort' : 'Energi per tur'}</h3>${seg('gain', C.pm === 'kort' ? [[1, 'Var tredje tur'], [2, 'Varannan'], [3, 'Varje tur']] : [[1, '1, lugnt'], [2, '2, snabbt'], [3, '3, galet']], C.gain)}
  ${C.pm === 'energi' ? `<h3>Vilka krafter har man?</h3>${seg('deck', [['alla', 'Alla'], ['slump', 'Sex slumpade']], C.deck)}` : ''}
  <h3>Krafter som är med (${C.pool.length} av ${Object.keys(POW).length})</h3><div class="pool">${Object.entries(POW).map(([k, p]) => `<button data-a="pool" data-v="${k}" aria-pressed="${C.pool.includes(k)}">${ic(k)}${p.n}</button>`).join('')}</div>`}`)}
  ${sec('tw', 'Twistar', tw.length ? cut(tw) : 'Inga', Object.entries(E.TWISTS).map(([k, t]) => tog('tw', k, t.n, t.d, C.tw[k])).join(''))}
  ${sec('set', 'Uppställning', E.SETUPS[C.setup].n, Object.entries(E.SETUPS).map(([k, t]) => tog('su', k, t.n, t.d, C.setup === k)).join(''))}
  ${mode === 'link' ? '' : sec('tid', 'Klocka och ånger', (C.clock ? C.clock + ' min' : 'Ingen klocka') + (C.undo ? ', ångra på' : ''), `${seg('clock', [[0, 'Av'], [3, '3'], [5, '5'], [10, '10'], [20, '20']], C.clock)}<p class="hint">Minuter per spelare.</p>${C.clock ? `<h3>Extra tid per drag</h3>${seg('inc', [[0, 'Ingen'], [2, '2 s'], [5, '5 s'], [10, '10 s']], C.inc)}` : ''}<h3>Får alla ångra drag?</h3>${seg('undo', [[0, 'Nej'], [3, '3 gånger'], [99, 'Fritt']], C.undo)}`)}
  <div class="go"><button class="btn hot" data-a="start">${mode === 'net' ? 'Skapa rum' : 'Starta matchen'}</button></div>`;
  if (!keep) show('setup'); else { scrollTo(0, y); $('.pre').scrollLeft = sx; }
  store('cfg', C);
}
function codex(what) {
  const grp = { anfall: 'Anfall', kontroll: 'Kontroll', skydd: 'Skydd och bygge', rörelse: 'Rörelse' };
  $('#codex').innerHTML = `<div class="bar"><button class="round" data-a="home" aria-label="Tillbaka">${ic('back')}</button><h1>${what === 'k' ? 'Alla krafter' : 'Så spelar du'}</h1></div>` + (what === 'k'
    ? `<p class="hint">Siffran är priset i energi. ”Snabb” betyder att du får flytta en pjäs efteråt.</p>` + Object.entries(grp).map(([g, n]) => `<section class="sec"><h2>${n}</h2><div class="cx">${Object.entries(POW).filter(([, p]) => p.g === g).sort((a, b) => a[1].c - b[1].c).map(([k, p]) => `<div>${ic(k)}<span><b>${p.n}</b><p>${p.d}${p.q ? ' Snabb.' : ''}</p></span><em>${p.c}${ic('blixt')}</em></div>`).join('')}</div></section>`).join('')
    : `<section class="sec"><h2>Grunderna</h2><ol class="how"><li>Vanliga schackregler gäller. Tryck på en pjäs så ser du vart den kan gå, eller dra den dit.</li><li>Du får energi varje tur, och en extra när du slår en pjäs. Du kan spara högst tio.</li><li>Tryck på en kraft längst ner och sedan på målet. Kraften är ditt drag, om ni inte valt att man får flytta också.</li><li>Snabba krafter har en ljusblå prick. Efter dem får du alltid flytta.</li><li>Du kan använda en kraft per tur. Om den ger schack går turen över direkt.</li><li>Kungen kan aldrig sprängas, frysas eller blixtras bort. Han måste mattas.</li><li>Är du matt men har en kraft som räddar dig lever du fortfarande.</li></ol></section>
    <section class="sec"><h2>Underläge</h2><p class="hint">Välj vem som ska få hjälp. Den spelaren kan till exempel få krafter helt själv, dubbel energi, extraliv eller tips från datorn. Du kan också ta bort pjäser för den andra.</p></section>
    <section class="sec"><h2>Twistar</h2><div class="cx pl2">${Object.values(E.TWISTS).map(t => `<div><span><b>${t.n}</b><p>${t.d}</p></span></div>`).join('')}</div></section>`);
  show('codex');
}

/* ---------- rutor och ark ---------- */
let toastT = 0;
function toast(t) { const e = $('#toast'); e.textContent = t; e.className = 'on' + ($('#game').classList.contains('rot') && !$('#game').hidden ? ' rot' : ''); clearTimeout(toastT); toastT = setTimeout(() => { e.className = ''; }, 2400); }
function sheet(html, host) { const h = host || ($('#game').hidden ? document.body : $('#game')); $$('.sheet').forEach(x => x.remove()); const d = document.createElement('div'); d.className = 'sheet'; d.setAttribute('role', 'dialog'); d.innerHTML = `<div>${html}</div>`; h.append(d); const b = d.querySelector('button'); if (b) b.focus({ preventScroll: true }); return d; }
const shut = () => $$('.sheet').forEach(x => x.remove());

/* ---------- brädet ---------- */
const els = new Map();
const bottom = () => V.bottom, xy = q => V.bottom === 'w' ? [E.F(q), 7 - E.R(q)] : [7 - E.F(q), E.R(q)];
function board() {
  $('#sqs').innerHTML = Array.from({ length: 64 }, (_, i) => { const r = i >> 3, c = i & 7, q = V.bottom === 'w' ? (7 - r) * 8 + c : r * 8 + 7 - c; return `<button data-q="${q}" tabindex="${i ? -1 : 0}" class="${(r + c) % 2 ? 'd' : ''}">${c ? '' : `<s class="r">${E.R(q) + 1}</s>`}${r < 7 ? '' : `<s class="f">${'abcdefgh'[E.F(q)]}</s>`}</button>`; }).join('');
  V.sq = {}; for (const b of $('#sqs').children) V.sq[b.dataset.q] = b;
}
const put = (e, q) => { const [x, y] = xy(q); e.style.transform = `translate(${x * 100}%,${y * 100}%)`; };
function look(o, p) {
  if (o.t !== p.t || o.c !== p.c) { o.t = p.t; o.c = p.c; o.in.innerHTML = Art.piece(p.t, p.c); }
  o.e.classList.toggle('fz', !!p.fz); o.e.classList.toggle('sh', !!p.sh); o.e.classList.toggle('po', !!p.po);
  const n = p.fz || p.po || p.sh || 0; let u = o.in.querySelector('u'); if (!n) { if (u) u.remove(); } else { if (!u) { u = document.createElement('u'); o.in.append(u); } u.textContent = n; }
}
function make(p, q) { const e = document.createElement('div'); e.className = 'man now'; const i = document.createElement('div'); e.append(i); $('#men').append(e); const o = { e, in: i, q, t: '', c: '' }; els.set(p.id, o); look(o, p); put(e, q); return o; }
function sync(s) {
  const live = new Set();
  s.b.forEach((p, q) => { if (!p) return; live.add(p.id); const o = els.get(p.id) || make(p, q); o.q = q; look(o, p); o.e.classList.remove('slow', 'fast', 'hop', 'port', 'drag', 'die', 'fall', 'chk'); put(o.e, q); });
  for (const [id, o] of els) if (!live.has(id)) { o.e.remove(); els.delete(id); }
  requestAnimationFrame(() => requestAnimationFrame(() => els.forEach(o => o.e.classList.remove('now'))));
  tiles(s);
}
/* Vem ser skärmen just nu? Styr vems minor och kort som visas. */
const viewer = s => M.mode === 'same' ? s.turn : M.me;
function tiles(s) {
  const me = viewer(s), h = [];
  for (const k in s.tl) { const t = s.tl[k]; if (t.k === 'mine' && t.by !== me && !s.over) continue; const [x, y] = xy(+k); h.push(`<div class="tl ${t.k}${t.k === 'port' ? ' p' + t.n : ''}" style="transform:translate(${x * 100}%,${y * 100}%)">${t.k === 'mine' ? ic('mina') : t.k === 'chest' ? ic('chest') : ''}</div>`); }
  $('#tiles').innerHTML = h.join('');
}
const dests = q => { const o = {}, s = M.game.s, l = E.legal(s, q); for (const m of l) if (!m.cs) (o[m.t] = o[m.t] || []).push(m); for (const m of l) if (m.cs) { (o[m.t] = o[m.t] || []).push(m); const c = E.castleTo(m); if (!o[c] && !s.b[c]) o[c] = [m]; } return o; };

function paint() {
  const s = M.game.s, sq = V.sq, me = s.turn, chk = !s.over && E.inCheck(s, me) ? E.kingSq(s, me) : -1;
  const mayAct = can(), cfg = s.cfg, radar = cfg.h.radar && cfg.und && viewer(s) === cfg.und && !s.over;
  const aim = V.pw && V.pw.list ? new Set(V.pw.list) : null, d = V.dest || {};
  const soon = cfg.tw.shrink && s.ring < 2 && E.SHRINK[s.ring] - s.ply / 2 <= E.SHRINK_WARN;
  for (let q = 0; q < 64; q++) {
    const p = s.b[q], x = [(E.R(q) + E.F(q)) % 2 ? '' : 'd'];
    if (V.last && (V.last.f === q || V.last.t === q)) x.push('last');
    if (V.sel === q || (V.pw && V.pw.tg.includes(q))) x.push('sel');
    if (q === chk) x.push('chk');
    if (V.tip && (V.tip.f === q || V.tip.t === q)) x.push('tip');
    if (cfg.tw.hill && E.HILL.includes(q)) x.push('hill');
    if (!E.inRing(s, q)) x.push('gone');
    if (s.warn && s.warn.a.includes(q)) x.push('warn');
    if (soon && Math.min(E.R(q), 7 - E.R(q), E.F(q), 7 - E.F(q)) === s.ring) x.push('edge');
    if (d[q] || (V.drop && V.drop.list.has(q))) x.push('to' + (p ? ' hit' : ''));
    if (aim && aim.has(q)) x.push(p || aim.size < 14 ? 'aim' : 'to');
    if (V.area && V.area.includes(q)) x.push('area');
    if (radar && p && p.c === cfg.und && E.attacked(s, q, E.opp(p.c))) x.push('rad');
    const c = x.join(' ').trim(); if (sq[q].className !== c) sq[q].className = c;
    const lab = E.name(q) + (p ? `, ${p.c === 'w' ? 'vit' : 'svart'} ${{ p: 'bonde', n: 'springare', b: 'löpare', r: 'torn', q: 'dam', k: 'kung' }[p.t]}` : ''); if (sq[q].ariaLabel !== lab) sq[q].setAttribute('aria-label', lab);
  }
  panels(); say(); tray(); acts();
  const round = Math.floor(s.ply / 2) + 1, tw = twText(cfg), left = cfg.tw.shrink && s.ring < 2 ? Math.ceil(E.SHRINK[s.ring] - s.ply / 2) : 0;
  $('#top').innerHTML = `<button class="round" data-a="pause" aria-label="Meny">${ic('menu')}</button><p>Runda ${round}${left > 0 ? `. Kanten rasar om ${left}` : tw.length ? '. ' + esc(cut(tw)) : ''}</p><button class="round" data-a="sound" aria-label="Ljud ${FX.sound ? 'på' : 'av'}">${ic(FX.sound ? 'snd' : 'mute')}</button>`;
}
const mmss = t => { t = Math.max(0, t); const s = Math.ceil(t / 1000); return t < 10000 ? (t / 1000).toFixed(1).replace('.', ',') : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
function panel(el, c) {
  const s = M.game.s, P = s.P[c], on = s.turn === c && !s.over, order = 'qrbnp';
  const lost = { ...{} }; for (const t of s.P[E.opp(c)].cap) lost[t] = (lost[t] || 0) + 1;
  const sum = k => s.b.reduce((a, p) => a + (p && p.c === k ? E.VAL[p.t] : 0), 0), diff = sum(c) - sum(E.opp(c));
  const pock = s.cfg.tw.drop ? [...order].filter(t => P.pocket[t] > 0) : [];
  el.className = 'pl' + (on ? ' on' : '');
  el.innerHTML = `<div class="av">${Art.piece('k', c)}</div><div class="nm"><span>${esc(s.cfg.names[c])}</span></div>
  <div class="rt">${P.pow && s.cfg.pm === 'energi' ? `<div class="en" aria-label="${P.e} energi"><div>${Array.from({ length: 10 }, (_, i) => `<i class="${i < P.e ? 'on' : ''}"></i>`).join('')}</div><b>${P.e}</b></div>` : P.pow ? `<div class="en"><b>${P.hand.length}</b>kort</div>` : ''}${s.cfg.clock ? `<div class="clk" id="clk${c}"></div>` : ''}</div>
  <div class="cap">${ic('heart').repeat(P.lives)}${P.sil ? `<span class="tag">Tystad</span>` : ''}${s.cfg.tw.three ? `<span class="tag">Schack ${P.checks}/3</span>` : ''}${[...order].map(t => Art.piece(t, E.opp(c)).repeat(lost[t] || 0)).join('')}${diff > 0 ? `<b>+${diff}</b>` : ''}${pock.map(t => `<span class="pk">${Art.piece(t, c)}${P.pocket[t]}</span>`).join('')}</div>
  ${V.bub && V.bub.c === c ? `<div class="bub">${esc(V.bub.t)}</div>` : ''}`;
}
function panels() { panel($('#pB'), V.bottom); panel($('#pT'), E.opp(V.bottom)); clocks(); }
function clocks() { if (!M || !M.clk) return; for (const c of ['w', 'b']) { const e = $('#clk' + c); if (e) { e.textContent = mmss(M.clk[c]); e.classList.toggle('low', M.clk[c] < 20000); } } }
function say() {
  const s = M.game.s, e = $('#say'), nm = s.cfg.names[s.turn]; e.className = '';
  if (V.pw) {
    const p = POW[V.pw.id], st = V.pw.st; 
    e.innerHTML = `<div class="pwb">${ic(V.pw.id)}<p><b>${p.n}</b>${V.area ? 'Tryck på rutan igen för att bekräfta.' : st ? st.h : p.d}</p><div class="opts">${st && st.opt ? st.list.map(([v, n]) => `<button class="btn hot sm" data-a="opt" data-v="${v}">${n}</button>`).join('') : ''}${st ? '' : `<button class="btn hot sm" data-a="use">Använd</button>`}<button class="round" style="background:var(--ink);color:#fff" data-a="cancel" aria-label="Avbryt">${ic('x')}</button></div></div>`; return;
  }
  let t = '';
  if (s.over) t = '';
  else if (M.mode === 'net' && !Net.live) { t = 'Tappade kontakten med kompisen. Försöker igen …'; e.className = 'warn'; }
  else if (V.busy) t = '';
  else if (M.mode === 'bot' && s.turn !== M.me) t = 'Datorn tänker …';
  else if (M.mode === 'link' && s.turn !== M.me) { e.innerHTML = `<button class="btn hot sm" data-a="send">${ic('mail')}Skicka draget till ${esc(nm)}</button>`; return; }
  else if (!can()) t = `Väntar på ${nm}`;
  else {
    const chk = E.inCheck(s, s.turn), who = M.mode === 'same' ? nm + ', din tur' : 'Din tur';
    if (s.alarm) { t = chk ? 'Nästan matt! Bara en kraft kan rädda dig.' : 'Du kan inte flytta. Använd en kraft.'; e.className = 'warn'; }
    else if (chk) { t = 'Schack! Rädda kungen.'; e.className = 'warn'; }
    else if (s.hs) t = `${who}. ${s.left} drag kvar på din egen halva`;
    else if (s.left > 1) t = `${who}. ${s.left} drag kvar`;
    else if (s.pw) t = `${who}. Nu får du flytta`;
    else if (V.drop) t = 'Välj rutan där pjäsen ska landa.';
    else t = who;
  }
  e.textContent = t;
}
function tray() {
  const s = M.game.s, c = M.mode === 'same' ? s.turn : M.me, P = s.P[c], t = $('#tray'), x = t.scrollLeft, mine = s.turn === c;
  const men = s.cfg.tw.drop ? [...'qrbnp'].filter(k => P.pocket[k] > 0).map(k => `<button class="card men${mine && can() ? '' : ' no'}" data-a="drop" data-v="${k}" aria-pressed="${!!(V.drop && V.drop.t === k)}" aria-label="Släpp ${E.TYPE[k]}">${Art.piece(k, c)}<b>${P.pocket[k]}</b></button>`).join('') : '';
  if (!P.pow) { t.innerHTML = men || `<p>${s.cfg.tw.drop ? 'Pjäser du slår hamnar här. ' : ''}${s.cfg.pm === 'off' ? 'Den här matchen spelas utan krafter.' : 'Bara ' + esc(s.cfg.names[E.opp(c)]) + ' har krafter i den här matchen.'}</p>`; return; }
  let ids = E.powers(s, c).slice(); if (s.cfg.pm === 'energi') ids.sort((a, b) => POW[a].c - POW[b].c || (a < b ? -1 : 1));
  if (!ids.length) { t.innerHTML = men + '<p>Du har inga kort just nu. Nya kommer snart.</p>'; return; }
  t.innerHTML = men + ids.map(id => `<button class="card${!s.over && mine && can() && !E.why(s, id) ? '' : ' no'}" data-a="pow" data-v="${id}" aria-pressed="${!!(V.pw && V.pw.id === id)}">${s.cfg.pm === 'energi' ? `<em>${E.cost(s, c, id)}</em>` : ''}${POW[id].q ? '<i class="qk"></i>' : ''}${ic(id)}${POW[id].n}</button>`).join('');
  t.scrollLeft = x;
}
function acts() {
  const s = M.game.s, c = M.mode === 'same' ? s.turn : M.me, u = M.mode === 'link' ? 0 : M.game.undoLeft(c), tips = tipsLeft(c), mine = can();
  const b = [];
  if (s.cfg.undo || (s.cfg.und === c && s.cfg.h.undo)) if (M.mode !== 'link') b.push(`<button data-a="undo" ${u > 0 && M.game.undoTo(c) >= 0 && !V.busy ? '' : 'disabled'}>${ic('undo')}Ångra${u < 50 ? ` (${Math.max(0, u)})` : ''}</button>`);
  if (s.cfg.und === c && s.cfg.h.tips) b.push(`<button data-a="tips" ${tips > 0 && mine ? '' : 'disabled'}>${ic('tips')}Tips (${tips})</button>`);
  if (M.mode === 'net') b.push(`<button data-a="emo">${ic('hand')}Hälsa</button>`);
  b.push(`<button data-a="pause">${ic('flag')}${s.over ? 'Matchen är slut' : 'Ge upp eller remi'}</button>`);
  $('#acts').innerHTML = b.join('');
}
const tipsLeft = c => (M.game.cfg.und === c ? M.game.cfg.h.tips || 0 : 0) - (M.tips || 0);
const can = () => !!M && !V.busy && !M.game.s.over && (M.mode === 'same' || M.game.s.turn === M.me) && !(M.mode === 'net' && !Net.live);
function clearSel() { V.sel = null; V.dest = null; V.pw = null; V.drop = null; V.area = null; V.tip = null; }

/* ---------- match ---------- */
function begin(cfg, o) {
  shut(); M = { mode: o.mode, me: o.me || null, game: o.game || new E.Game(cfg), look: o.look || C.look, bot: o.bot || C.bot, tips: o.tips || 0, room: o.room || '', clk: null, offer: false };
  if (cfg.clock) { const base = cfg.clock * 60000; M.clk = o.clk || { w: base * (cfg.h.time && cfg.und === 'w' ? 2 : 1), b: base * (cfg.h.time && cfg.und === 'b' ? 2 : 1) }; }
  V = { bottom: M.me || (M.look === 'still' ? 'w' : M.game.s.turn), busy: false, sel: null, tok: {} };
  $('#game').classList.toggle('rot', M.mode === 'same' && M.look === 'table' && M.game.s.turn === 'b');
  show('game'); els.forEach(x => x.e.remove()); els.clear(); $('#shout').innerHTML = ''; board(); sync(M.game.s); FX.size(); paint(); save();
  if (!o.quiet) turn();
}
function save() { if (!M) return; store('match', { mode: M.mode, me: M.me, cfg: M.game.cfg, log: M.game.log, look: M.look, bot: M.bot, tips: M.tips, clk: M.clk, room: M.room, tok: M.tok, over: !!M.game.s.over }); }
let queue = Promise.resolve();
function commit(a, far) {
  const my = M; const s0 = M.game.s, r = M.game.play(a);
  if (r.err) { FX.snd('nej'); toast(r.err); clearSel(); paint(); return false; }
  if (M.clk && M.game.cfg.inc && r.s.turn !== s0.turn && a.k !== 'undo') M.clk[s0.turn] += M.game.cfg.inc * 1000;
  if (M.mode === 'net' && !far) Net.send({ t: 'act', a, n: M.game.log.length - 1, h: E.hash(r.s), clk: M.clk });
  save(); clearSel(); V.busy = true;
  if (a.k === 'm' || a.k === 'd') V.last = r.s.last && r.s.turn === s0.turn ? r.s.last : { f: a.k === 'd' ? a.q : a.f, t: a.k === 'd' ? a.q : a.cs ? E.castleTo(a) : a.t };
  else if (a.k === 'p' || a.k === 'undo') V.last = null;
  const target = r.s;
  queue = queue.then(async () => { if (M !== my) return; paint(); try { await animate(r.ev, target, a, far); if (!FX.calm()) await wait(r.ev.some(e => e.e === 'fx' || e.e === 'boom') ? 420 : M && M.mode === 'same' ? 160 : 0); } catch (e) { console.error(e); } if (M !== my) return; V.busy = M.game.s !== target; sync(target); if (!V.busy) { paint(); await turn(); } });
  return true;
}
async function turn() {
  const s = M.game.s, my = M;
  if (s.over) return finish();
  if (M.mode === 'same' && M.look !== 'still' && V.bottom !== s.turn) {
    V.bottom = s.turn; const g = $('#game');
    if (M.look === 'table') { if (!FX.calm()) await g.animate([{ opacity: 1 }, { opacity: .25 }], { duration: 130 }).finished; g.classList.toggle('rot', s.turn === 'b'); flipBoard(s); if (!FX.calm()) g.animate([{ opacity: .25 }, { opacity: 1 }], { duration: 160 }); }
    else { const st = $('#stage'); if (!FX.calm()) await st.animate([{ transform: 'none' }, { transform: 'scaleX(0)' }], { duration: 130, easing: 'ease-in' }).finished; flipBoard(s); if (!FX.calm()) st.animate([{ transform: 'scaleX(0)' }, { transform: 'none' }], { duration: 160, easing: 'ease-out' }); }
  }
  if (M.mode === 'bot' && s.turn !== M.me) {
    V.busy = true; paint(); await wait(280); if (M !== my || M.game.s !== s) return;
    const t0 = performance.now(), a = Bot.think(s, M.bot); await wait(Math.max(0, 350 - (performance.now() - t0)));
    if (M !== my || M.game.s !== s) return; V.busy = false; if (a) commit(a); else commit({ k: 'resign', c: s.turn });
  }
}
function flipBoard(s) { els.forEach(o => o.e.classList.add('now')); board(); sync(s); paint(); }

/* Spelar upp allt som hände, i ordning. */
async function animate(ev, s, a, far) {
  const mine = !far && !(M.mode === 'bot' && M.game.stack.at(-2).turn !== M.me), K = FX.calm() ? .4 : 1, up = c => c === V.bottom;
  const at = id => { for (let q = 0; q < 64; q++) if (s.b[q] && s.b[q].id === id) return s.b[q]; return null; };
  const relook = q => { const p = s.b[q], o = p && els.get(p.id); if (o) look(o, p); };
  const say = async (cls, icon, t, sub, ms = 900) => { $('#shout').innerHTML = `<div class="${cls}">${icon}<b>${esc(t)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}</div>`; await wait(ms); $('#shout').innerHTML = ''; };
  for (let i = 0; i < ev.length; i++) {
    const x = ev[i], nx = ev[i + 1];
    switch (x.e) {
      case 'power': FX.snd('kraft'); if (!mine || x.id === 'joker') await say('', ic(x.id), POW[x.id].n, s.cfg.names[x.c]); panels(); break;
      case 'joker': FX.snd('kraft'); await say('', ic(x.id), POW[x.id].n, 'Jokern valde den här'); break;
      case 'mv': {
        const o = els.get(x.id); if (!o) break;
        o.q = x.t; o.e.classList.remove('now', 'drag'); o.e.style.zIndex = 4;
        const slow = ['vag', 'kaos', 'drag'].includes(x.how), port = x.how === 'port' || x.how === 'wrap';
        if (slow) o.e.classList.add('slow'); if (x.how === 'raket') o.e.classList.add('fast'); if (x.how === 'hop') o.e.classList.add('hop');
        if (port) { o.e.classList.add('port'); setTimeout(() => { o.e.classList.add('now'); put(o.e, x.t); }, 190 * K); } else put(o.e, x.t);
        if (nx && nx.e === 'mv' && nx.how === x.how && x.how) break;
        if (!slow && !x.cap) FX.snd('mv');
        await wait((slow ? 560 : port ? 400 : x.how === 'raket' ? 280 : 200) * K);
        els.forEach(p => { p.e.style.zIndex = ''; p.e.classList.remove('slow', 'fast', 'hop', 'port', 'now'); }); break;
      }
      case 'die': {
        const o = els.get(x.id); if (!o) break; els.delete(x.id);
        if (x.why === 'slag') { FX.snd('slag'); FX.burst(x.q, o.c === 'w' ? ['#fff3da', '#eacb92'] : ['#36454f', '#1b252d'], 12, { v: .7 }); FX.buzz(20); }
        if (x.why === 'gift') { FX.burst(x.q, ['#a6cf4d', '#55801a'], 22, { grav: -2, round: 1, v: .5 }); FX.snd('ner'); }
        o.e.classList.add(x.why === 'fall' ? 'fall' : 'die'); setTimeout(() => o.e.remove(), 620);
        if (x.why === 'gift') await wait(350 * K); break;
      }
      case 'boom': FX.snd('boom'); FX.boom(x.q, x.r); FX.buzz([40, 30, 60]); tiles(s); await wait(140 * K); break;
      case 'fizz': FX.burst(x.q, ['#8aa', '#cdd'], 12, { grav: -3, round: 1, v: .4 }); tiles(s); toast('En mina klickade, men gick inte av.'); break;
      case 'block': FX.ring(x.q, '#7fd0ff', .8); FX.snd('is'); break;
      case 'promo': relook(x.q); FX.rise(x.q, '#ffd21f'); FX.snd('upp'); await wait(250 * K); break;
      case 'new': { const p = s.b[x.q] || null; if (p && p.id === x.id) { const o = make(p, x.q); o.e.classList.add('in'); FX.snd('mv'); await wait(260 * K); o.e.classList.remove('in', 'now'); } break; }
      case 'card': if (x.c === viewer(s) && M.mode !== 'same') toast('Nytt kort: ' + POW[x.id].n); break;
      case 'chest': FX.burst(x.q, ['#ffd21f', '#fff3da', '#ff5a3c'], 26, { up: 2 }); FX.snd('upp'); tiles(s); relook(x.q); await say('ev', ic('chest'), { en: s.cfg.pm === 'kort' ? 'Ett kort!' : 'Fyra energi!', sh: 'En sköld!', up: 'Uppgradering!', nil: 'Tom kista' }[x.o], '', 800); break;
      case 'spawn': tiles(s); FX.ring(x.q, '#ffd21f', .8); FX.snd('magi'); await wait(180 * K); break;
      case 'meteors': for (const q of x.a) FX.meteor(q); await wait(400 * K); break;
      case 'event': FX.snd('larm'); await say('ev', ic({ meteor: 'meteor', vind: 'rulla', istid: 'frys', lyft: 'upp', vulkan: 'mur', guld: 'blixt' }[x.k]), { meteor: 'Meteorer på väg!', vind: 'Stormby!', istid: 'Istid!', lyft: 'Lyckobönder!', vulkan: 'Berg reser sig!', guld: s.cfg.pm === 'kort' ? 'Kort till alla!' : 'Guldregn!' }[x.k], { meteor: 'De slår ner på de markerade rutorna om en runda', guld: s.cfg.pm === 'kort' ? '' : 'Alla får fyra energi', lyft: 'En bonde var blir springare' }[x.k] || '', 1100); break;
      case 'collapse': { FX.snd('boom'); FX.shake(10); for (let q = 0; q < 64; q++) if (Math.min(E.R(q), 7 - E.R(q), E.F(q), 7 - E.F(q)) === x.ring) { V.sq[q].classList.add('gone'); FX.burst(q, ['#dbe8cc', '#62a9a3'], 4, { v: .5 }); } FX.snd('fall'); await say('hot', ic('meteor'), 'Kanten rasar!', '', 800); break; }
      case 'life': FX.flash('#ff5a3c', .5); FX.snd('upp'); await say('hot', ic('heart'), 'Extraliv!', s.cfg.names[x.c] + ' slapp undan', 1000); break;
      case 'check': if (!s.over) { FX.snd('schack'); const k = els.get(s.b[E.kingSq(s, x.c)].id); if (k) k.e.classList.add('chk'); await wait(120); } break;
      case 'alarm': if (x.chk) { FX.snd('larm'); await say('hot', ic('blixt'), 'Nästan matt!', 'En kraft kan fortfarande rädda ' + s.cfg.names[s.turn], 1200); } break;
      case 'undo': FX.snd('magi'); sync(s); break;
      case 'sync': sync(s); await wait(420 * K); break;
      case 'fx': await power(x, s, up, relook, K, say); break;
    }
  }
}
async function power(x, s, up, relook, K, say) {
  switch (x.n) {
    case 'blixt': FX.snd('blixt'); FX.buzz([30, 40, 90]); FX.blixt(x.q); FX.shake(8); await wait(150 * K); break;
    case 'vag': FX.snd('vag'); FX.vag(up(x.c)); FX.buzz(120); await wait(380 * K); break;
    case 'meteor': FX.snd('fall'); FX.meteor(x.q); await wait(410 * K); break;
    case 'gift': FX.snd('ner'); FX.burst(x.q, ['#a6cf4d', '#55801a', '#d3ee8f'], 24, { grav: -2, round: 1, v: .5 }); relook(x.q); await wait(350 * K); break;
    case 'krymp': FX.snd('ner'); FX.ring(x.q, '#ff5a3c', 1); FX.swirl(x.q, '#ff5a3c'); await wait(260 * K); relook(x.q); await wait(250 * K); break;
    case 'hypnos': FX.snd('magi'); FX.swirl(x.q, '#ff7ab8'); await wait(420 * K); relook(x.q); FX.ring(x.q, '#ff7ab8', 1); await wait(250 * K); break;
    case 'lasso': FX.rope(x.q, x.t); FX.snd('vind'); await wait(180 * K); break;
    case 'frys': FX.snd('is'); FX.ice(x.q); relook(x.q); await wait(320 * K); break;
    case 'storm': FX.snd('vind'); FX.snd('is'); FX.flash('#dff6ff', .5); for (let q = 0; q < 64; q++) if (Math.abs(E.R(q) - E.R(x.q)) < 2 && Math.abs(E.F(q) - E.F(x.q)) < 2) { FX.ice(q); relook(q); } await wait(450 * K); break;
    case 'mur': FX.snd('boom'); tiles(s); for (const q of x.a) FX.burst(q, ['#c9674b', '#7d3b2a'], 10, { v: .6 }); FX.shake(3); await wait(300 * K); break;
    case 'mina': FX.snd('tap'); tiles(s); if (M.mode === 'same' || x.c === M.me) FX.ring(x.q, '#1d2b33', .7); await wait(220 * K); break;
    case 'rulla': FX.snd('vind'); FX.wind(x.r, x.d); await wait(160 * K); break;
    case 'tyst': FX.snd('ner'); panels(); await say('', ic('tyst'), 'Tyst!', s.cfg.names[x.c] + ' har inga krafter i två turer', 1000); break;
    case 'stold': FX.snd('upp'); panels(); await say('', ic('stold'), x.id ? 'Ett kort stulet!' : `${x.k} energi stulen!`, '', 800); break;
    case 'kaos': FX.snd('vind'); FX.snd('magi'); FX.shake(6); break;
    case 'skold': FX.snd('is'); FX.ring(x.q, '#7fd0ff', 1); relook(x.q); await wait(220 * K); break;
    case 'tina': FX.snd('upp'); FX.rise(x.q, '#8fe3b0'); relook(x.q); await wait(120 * K); break;
    case 'ater': case 'klon': case 'regn': FX.rise(x.q, '#fff3da'); FX.snd('magi'); await wait(120 * K); break;
    case 'upp': FX.snd('upp'); FX.rise(x.q, '#ffd21f'); FX.ring(x.q, '#ffd21f', 1); await wait(200 * K); relook(x.q); await wait(250 * K); break;
    case 'tid': FX.snd('vind'); FX.spin(); await wait(380 * K); break;
    case 'tele': FX.snd('magi'); FX.swirl(x.q, '#3fbeff'); FX.swirl(x.t, '#3fbeff'); await wait(160 * K); break;
    case 'dubbel': FX.snd('upp'); await say('', ic('dubbel'), 'Dubbeldrag!', '', 650); break;
    case 'spok': FX.snd('magi'); FX.swirl(x.q, '#fff'); await wait(160 * K); break;
    case 'byte': FX.snd('magi'); FX.swirl(x.q, '#ffd21f'); FX.swirl(x.t, '#ffd21f'); break;
    case 'marsch': FX.snd('kraft'); break;
  }
}

/* ---------- slutet ---------- */
const key = () => Object.values(M.game.cfg.names).map(n => n.toLowerCase()).sort().join('|');
function finish() {
  const s = M.game.s, o = s.over, cfg = s.cfg, sc = load('score', {}), k = key(); let r = sc[k] || {};
  if (!M.counted) { M.counted = true; if (o.w) r[cfg.names[o.w].toLowerCase()] = (r[cfg.names[o.w].toLowerCase()] || 0) + 1; else r['='] = (r['='] || 0) + 1; sc[k] = r; store('score', sc); }
  save(); paint();
  const good = o.w && (M.mode === 'same' || o.w === M.me); if (good) { FX.confetti(); FX.snd('vinst'); } else FX.snd(o.w ? 'slut' : 'magi');
  const lose = o.w && E.opp(o.w), used = M.game.log.filter(a => a.k === 'p').length, moves = Math.ceil(s.ply / 2), n = c => r[cfg.names[c].toLowerCase()] || 0;
  const mineLast = M.game.stack.length > 1 && M.game.stack.at(-2).turn === M.me;
  const host = M.mode !== 'net' || Net.role === 'host';
  sheet(`<div class="big">${Art.piece('k', o.w || 'w')}</div><h2>${o.w ? esc(cfg.names[o.w]) + ' vann!' : 'Oavgjort'}</h2><p>${o.y[0].toUpperCase() + o.y.slice(1)} efter ${moves} ${moves === 1 ? 'runda' : 'rundor'}${used ? ` och ${used} ${used === 1 ? 'kraft' : 'krafter'}` : ''}.</p>
  <div class="score"><span>${esc(cfg.names.w)}</span><b>${n('w')} – ${n('b')}</b><span>${esc(cfg.names.b)}</span></div>
  ${M.mode === 'link' ? `${mineLast ? `<button class="btn hot" data-a="send">${ic('mail')}Skicka resultatet</button>` : ''}<button class="btn${mineLast ? ' dim sm' : ' hot'}" data-a="again">Revansch</button>` : host ? `<button class="btn hot" data-a="again">Revansch</button>${lose ? `<button class="btn" data-a="help" data-v="${lose}">Revansch med mer hjälp till ${esc(cfg.names[lose])}</button>` : ''}<button class="btn dim sm" data-a="rules">Ändra reglerna</button>` : `<button class="btn hot" data-a="again">Be om revansch</button>`}
  <div class="row"><button class="btn dim sm" data-a="shut">Se brädet</button><button class="btn dim sm" data-a="home">Till menyn</button></div>`);
}
const LADDER = [['radar', true], ['undo', 2], ['tips', 3], ['rem', 1], ['dbl', true], ['lives', 1], ['rem', 3], ['only', true], ['half', true], ['rem', 0], ['xq', true], ['lives', 2], ['full', true], ['rem', 7], ['sking', true]];
function moreHelp(cfg, c) {
  const h = cfg.und === c ? { ...cfg.h, rem: cfg.h.rem.slice() } : { rem: [] }; if (cfg.und === E.opp(c)) return { und: null, h };
  let n = 0; for (const [k, v] of LADDER) { if (n > 1) break; if (k === 'rem') { if (h.rem.includes(v)) continue; h.rem.push(v); } else if (v === true ? h[k] : (h[k] || 0) >= v) continue; else { if (cfg.pm !== 'energi' && ['dbl', 'half', 'full'].includes(k)) continue; if (k === 'only' && cfg.pm === 'off') continue; h[k] = v; } n++; }
  return { und: c, h };
}
function rematch(extra) {
  const g = M.game.cfg, x = extra ? moreHelp(g, extra) : { und: g.und, h: g.h };
  /* Färgerna byts, men hjälpen följer personen. */
  const cfg = E.clean({ ...g, seed: seed(), names: { w: g.names.b, b: g.names.w }, und: x.und && E.opp(x.und), h: x.h }), me = M.me && E.opp(M.me), room = M.room, tok = M.tok;
  begin(cfg, { mode: M.mode, me, look: M.look, bot: M.bot, room }); M.tok = tok; save(); if (M.mode === 'net') Net.send({ t: 'start', cfg, log: [], you: E.opp(me), clk: M.clk });
}

/* ---------- klockan ---------- */
let tk = performance.now(), flagged = 0;
setInterval(() => {
  const n = performance.now(); let dt = n - tk; tk = n;
  if (!M || !M.clk || M.game.s.over || $('#game').hidden || !M.game.log.length || (V.busy && M.mode !== 'net')) { flagged = 0; return; }
  if (M.mode !== 'net') dt = Math.min(dt, 1000); else if (!Net.live) return;
  const c = M.game.s.turn; M.clk[c] -= dt; clocks();
  if (M.clk[c] <= 0 && !V.busy) { if (M.mode !== 'net' || c === M.me) commit({ k: 'flag', c }); else if (++flagged > 50) { flagged = 0; commit({ k: 'flag', c }); } }
}, 100);

/* ---------- tryck på brädet ---------- */
function pickPower(id) {
  const s = M.game.s, c = M.mode === 'same' ? s.turn : M.me; clearSel();
  if (s.over) return;
  const w = !can() ? (s.turn !== c ? 'Vänta på din tur.' : '') : E.why(s, id);
  if (w || !can()) { toast(`${POW[id].n}: ${POW[id].d}${w ? ' ' + w : ''}`); return paint(); }
  V.pw = { id, tg: [] }; next();
}
function next() {
  const p = V.pw, s = M.game.s, st = E.step(s, p.id, p.tg); V.area = null; p.st = st; p.list = null;
  if (st && !st.opt) {
    const last = p.tg.length === POW[p.id].steps.length - 1;
    p.list = last ? st.list.filter(q => E.ok(s, { k: 'p', id: p.id, tg: p.tg.concat(q) })) : st.list;
    if (!p.list.length) { toast(st.list.length ? 'Kraften skulle ställa din egen kung i schack.' : 'Det finns inget att använda kraften på just nu.'); if (p.tg.length) { p.tg.pop(); return next(); } clearSel(); }
  }
  if (!st && p.tg.length) { const a = { k: 'p', id: p.id, tg: p.tg }; commit(a); return; }
  FX.snd('tap'); paint();
}
const AREA = { meteor: q => ringOf(q, 1, 1), storm: q => ringOf(q, 1, 1), mur: q => ringOf(q, 0, 1), rulla: q => Array.from({ length: 8 }, (_, f) => E.SQ(E.R(q), f)) };
const ringOf = (q, a, b) => { const o = []; for (let r = -a; r <= a; r++) for (let f = -b; f <= b; f++) { const y = E.R(q) + r, x = E.F(q) + f; if (y >= 0 && y < 8 && x >= 0 && x < 8) o.push(E.SQ(y, x)); } return o; };
function select(q) { V.pw = V.drop = V.area = V.tip = null; V.sel = q; V.dest = dests(q); FX.snd('tap'); }
function state(p) { return [p.fz && `Fryst i ${p.fz} ${p.fz > 1 ? 'turer' : 'tur'} till.`, p.po && `Förgiftad. Dör om ${p.po} ${p.po > 1 ? 'turer' : 'tur'} om den inte slår något.`, p.sh && `Sköld i ${p.sh} ${p.sh > 1 ? 'turer' : 'tur'} till.`].filter(Boolean).join(' '); }
function tap(q) {
  const s = M.game.s, p = s.b[q]; if (!can()) { if (p && state(p)) toast(state(p)); return; }
  if (V.pw) {
    const w = V.pw; if (w.st && w.st.opt) return;
    if (!w.list || !w.list.includes(q)) { toast(w.st ? w.st.h + '.' : 'Tryck på Använd.'); return; }
    if (AREA[w.id] && !(V.area && V.aq === q) && w.id !== 'rulla') { V.area = AREA[w.id](q); V.aq = q; FX.snd('tap'); return paint(); }
    w.tg = w.tg.concat(q); return next();
  }
  if (V.drop) { if (V.drop.list.has(q)) return commit({ k: 'd', t: V.drop.t, q }); V.drop = null; return paint(); }
  if (V.sel !== null && V.dest && V.dest[q]) return go(V.dest[q]);
  if (p && p.c === s.turn && q !== V.sel) { select(q); if (p.fz) toast(state(p)); else if (!Object.keys(V.dest).length) toast(E.inCheck(s, s.turn) ? 'Den pjäsen kan inte rädda kungen.' : 'Den pjäsen kan inte flytta just nu.'); else if (state(p)) toast(state(p)); }
  else { clearSel(); if (p && state(p)) toast(state(p)); }
  paint();
}
function go(l) {
  if (l.length === 1) return commit(l[0]);
  const c = M.game.s.turn; V.promo = l;
  sheet(`<h2>Vad ska bonden bli?</h2><div class="row pr">${l.map((m, i) => `<button data-a="promo" data-v="${i}" aria-label="${E.TYPE[m.p]}">${Art.piece(m.p, c)}</button>`).join('')}</div>`);
}
{
  const b = $('#board'); let d = null;
  const sqAt = e => { const r = b.getBoundingClientRect(); let x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; if ($('#game').classList.contains('rot')) { x = 1 - x; y = 1 - y; } if (x < 0 || y < 0 || x >= 1 || y >= 1) return -1; const c = Math.floor(x * 8), w = Math.floor(y * 8); return V.bottom === 'w' ? E.SQ(7 - w, c) : E.SQ(w, 7 - c); };
  const xyAt = e => { const r = b.getBoundingClientRect(); let x = (e.clientX - r.left) / r.width * 8, y = (e.clientY - r.top) / r.height * 8; if ($('#game').classList.contains('rot')) { x = 8 - x; y = 8 - y; } return [x - .5, y - .5]; };
  b.addEventListener('pointerdown', e => {
    if (!M || d || (e.button && e.pointerType === 'mouse')) return; const q = sqAt(e); if (q < 0) return; const s = M.game.s, p = s.b[q];
    d = { q, x: e.clientX, y: e.clientY, id: e.pointerId, on: false, was: V.sel === q, el: null };
    if (can() && !V.pw && !V.drop && p && p.c === s.turn && !p.fz && !(V.dest && V.dest[q])) { if (V.sel !== q) { select(q); paint(); } d.el = els.get(p.id); }
    try { b.setPointerCapture(e.pointerId); } catch (x) { /* saknas ibland */ }
  });
  b.addEventListener('pointermove', e => { if (!d || e.pointerId !== d.id || !d.el || !can()) return; if (!d.on && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 9) return; d.on = true; d.el.e.classList.add('drag'); const [x, y] = xyAt(e); d.el.e.style.transform = `translate(${x * 100}%,${y * 100}%)`; });
  const up = e => {
    if (!d || e.pointerId !== d.id) return; const o = d; d = null;
    if (o.on) { const q = sqAt(e); o.el.e.classList.remove('drag'); if (e.type === 'pointerup' && can() && V.dest && V.dest[q]) { put(o.el.e, q); if (V.dest[q].length > 1) put(o.el.e, o.q); return go(V.dest[q]); } put(o.el.e, o.q); return; }
    if (e.type !== 'pointerup') return;
    if (o.el && !o.was) { const p = M.game.s.b[o.q]; if (V.sel === o.q && !Object.keys(V.dest || {}).length) toast(E.inCheck(M.game.s, M.game.s.turn) ? 'Den pjäsen kan inte rädda kungen.' : 'Den pjäsen kan inte flytta just nu.'); else if (p && state(p)) toast(state(p)); return; }
    tap(o.q);
  };
  b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
  b.addEventListener('click', e => { if (e.detail === 0 && e.target.dataset.q) tap(+e.target.dataset.q); });
  b.addEventListener('keydown', e => { const m = { ArrowUp: -8, ArrowDown: 8, ArrowLeft: -1, ArrowRight: 1 }[e.key], a = [...$('#sqs').children], i = a.indexOf(e.target); if (!m || i < 0) return; e.preventDefault(); const t = a[i + m]; if (t && !(Math.abs(m) === 1 && (i >> 3) !== ((i + m) >> 3))) t.focus(); });
}

/* ---------- varsin mobil ---------- */
const link = h => location.href.split('#')[0] + '#' + h;
async function share(text, url) { if (navigator.share && !BOXED) { try { await navigator.share(url ? { text, url } : { text }); return; } catch (e) { if (e.name === 'AbortError') return; } } copy(url || text); }
async function copy(t) { try { await navigator.clipboard.writeText(t); toast('Kopierat. Klistra in det i ett meddelande.'); } catch (e) { const a = $('.sheet textarea'); if (a) { a.focus(); a.select(); } toast('Markera texten och kopiera den själv.'); } }
function friend() {
  sheet(`<h2>Varsin mobil</h2>${BOXED ? '<p>Här inne spelar ni drag för drag. Ni skickar en kod till varandra efter varje tur.</p>' : `<button class="btn hot" data-a="new" data-v="net">Skapa ett rum</button><p>Har du fått en kod?</p><input type="text" id="code" maxlength="5" placeholder="KODEN" aria-label="Rumskod" autocomplete="off" autocapitalize="characters" style="text-align:center;font:400 30px/1 Lilita;letter-spacing:.12em;text-transform:uppercase"><input type="text" id="gname" maxlength="14" placeholder="Ditt namn" aria-label="Ditt namn" value="${esc(C.me)}" autocomplete="off"><button class="btn" data-a="join">Gå med</button><p class="hint">Hinner ni inte spela samtidigt? Skicka dragen till varandra i stället.</p>`}
  <button class="btn ${BOXED ? 'hot' : 'dim sm'}" data-a="new" data-v="link">Spela drag för drag</button>
  <button class="btn dim sm" data-a="paste">Jag har fått ett drag</button><button class="link" data-a="shut">Stäng</button>`, document.body);
}
const NERR = { saknas: 'Hittar inget rum med den koden. Försöker igen …', upptagen: 'Rummet är redan öppet i en annan flik. Försöker igen …', webb: 'Webbläsaren kan inte koppla ihop mobiler. Prova drag för drag.', nat: 'Når inte servern som kopplar ihop er. Försöker igen …' };
let N = null;
function hostRoom() {
  const { cfg, c1 } = build(), code = Net.newCode(); N = { cfg, me: c1, tok: null, started: false };
  sheet(`<h2>Ditt rum</h2><p>Säg koden till din kompis, eller skicka länken.</p><div class="code">${code}</div><button class="btn hot" data-a="invite" data-v="${code}">${ic('mail')}Skicka länken</button><p id="nst" class="hint">Öppnar rummet …</p><button class="link" data-a="leave">Avbryt</button>`, document.body);
  openHost(code);
}
const nst = t => { const e = $('#nst'); if (e) e.textContent = t; else if (M && M.mode === 'net') toast(t); };
function openHost(code) {
  Net.host(code, {
    ready: () => nst(N.started ? '' : 'Väntar på din kompis …'), err: e => { if (!(N.started && Net.live)) nst(NERR[e]); },
    up: () => { if (M && M.mode === 'net') paint(); }, down: () => { if (M && M.mode === 'net') { clearSel(); paint(); } },
    msg: m => {
      if (m.t === 'hi') {
        if (typeof m.tok !== 'string' || (N.tok && m.tok !== N.tok)) return void Net.send({ t: 'full' });
        N.tok = m.tok.slice(0, 40);
        if (!N.started) { N.started = true; const cfg = E.clean({ ...N.cfg, names: { ...N.cfg.names, [E.opp(N.me)]: m.name || 'Kompisen' } }); begin(cfg, { mode: 'net', me: N.me, room: code }); M.tok = N.tok; save(); toast(`${cfg.names[E.opp(N.me)]} är med. Nu kör vi!`); }
        full();
      } else heard(m);
    },
  });
}
const full = () => Net.send({ t: 'start', cfg: M.game.cfg, log: M.game.log, you: E.opp(M.me), clk: M.clk });
function joinRoom(code, name) {
  let tok = load('tok', null); if (!tok) { tok = String(seed()) + seed(); store('tok', tok); } N = { tok };
  sheet(`<h2>Går med i ${esc(code)}</h2><p id="nst" class="hint">Kopplar upp …</p><button class="link" data-a="leave">Avbryt</button>`, document.body);
  Net.join(code, {
    err: e => { if (!Net.live) nst(NERR[e]); }, up: () => { nst('Hittade rummet. Startar …'); Net.send({ t: 'hi', name, tok }); }, down: () => { if (M && M.mode === 'net') { clearSel(); paint(); } },
    msg: m => {
      if (m.t === 'full') { Net.close(); shut(); if (M && M.mode === 'net') M = null; home(); return toast('Rummet är redan fullt.'); }
      if (m.t === 'start') {
        if (m.you !== 'w' && m.you !== 'b') return; const cfg = E.clean(m.cfg); let g; try { g = E.Game.load(cfg, Array.isArray(m.log) ? m.log : []); } catch (e) { return toast('Kunde inte läsa matchen.'); }
        const same = M && M.mode === 'net' && !V.busy && JSON.stringify(M.game.cfg) === JSON.stringify(cfg) && M.game.log.length === g.log.length && E.hash(M.game.s) === E.hash(g.s);
        if (same) { M.clk = clk(m.clk); return paint(); }
        begin(cfg, { mode: 'net', me: m.you, game: g, room: code, clk: clk(m.clk) }); return;
      }
      heard(m);
    },
  });
}
const clk = c => c && Number.isFinite(c.w) && Number.isFinite(c.b) ? { w: c.w, b: c.b } : null;
const resync = () => Net.role === 'host' ? full() : Net.send({ t: 'sync' });
function heard(m) {
  if (!M || M.mode !== 'net') return; const you = E.opp(M.me), a = m.a, s = M.game.s;
  if (m.t === 'act' && a && typeof a === 'object') {
    if (m.n < M.game.log.length) return; if (m.n !== M.game.log.length) return resync();
    const may = ['m', 'p', 'd'].includes(a.k) ? s.turn === you : a.k === 'resign' || a.k === 'undo' ? a.c === you : a.k === 'flag' ? a.c === you || (M.clk && M.clk[M.me] < 1500) : a.k === 'draw' ? M.offer : false;
    if (!may) return resync();
    M.offer = false; const c = clk(m.clk); if (c && M.clk) M.clk[you] = c[you];
    shut(); if (!commit(a, true) || E.hash(M.game.s) !== m.h) resync();
  } else if (m.t === 'sync' && Net.role === 'host') full();
  else if (m.t === 'emo' && EMO[m.i]) bubble(you, EMO[m.i]);
  else if (m.t === 'draw' && !s.over) sheet(`<h2>Remi?</h2><p>${esc(s.cfg.names[you])} föreslår att ni delar på det.</p><div class="row"><button class="btn hot" data-a="drawyes">Ja, remi</button><button class="btn dim" data-a="drawno">Nej, spela på</button></div>`);
  else if (m.t === 'nodraw') { M.offer = false; toast('Kompisen vill spela vidare.'); }
  else if (m.t === 're' && Net.role === 'host') toast(s.cfg.names[you] + ' vill ha revansch!');
}
const EMO = ['Bra drag!', 'Oj!', 'Haha!', 'Neeej!', 'Skynda dig!', 'Bra spelat!'];
function bubble(c, t) { V.bub = { c, t }; panels(); FX.snd('tap'); const b = V.bub; setTimeout(() => { if (V.bub === b) { V.bub = null; if (M) panels(); } }, 2600); }

/* Drag för drag: hela matchen ligger i länken. */
const b64 = u => btoa(Array.from(u, x => String.fromCharCode(x)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), un64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const pack = a => a.k === 'm' ? (a.cs ? [a.f, a.t, 0, 1] : a.p ? [a.f, a.t, a.p] : [a.f, a.t]) : a.k === 'p' ? [a.id, ...a.tg] : a.k === 'd' ? ['+', a.t, a.q] : ['!', a.k, a.c];
const unpack = a => typeof a[0] === 'number' ? { k: 'm', f: a[0], t: a[1], ...(a[2] ? { p: a[2] } : {}), ...(a[3] ? { cs: 1 } : {}) } : a[0] === '+' ? { k: 'd', t: a[1], q: a[2] } : a[0] === '!' ? { k: a[1], c: a[2] } : { k: 'p', id: a[0], tg: a.slice(1) };
async function encode() {
  const c = {}, d = E.defaults(); for (const k in M.game.cfg) if (JSON.stringify(M.game.cfg[k]) !== JSON.stringify(d[k])) c[k] = M.game.cfg[k];
  const u = new TextEncoder().encode(JSON.stringify([c, M.game.log.map(pack)]));
  try { const z = new Response(new Blob([u]).stream().pipeThrough(new CompressionStream('deflate-raw'))); return '1' + b64(new Uint8Array(await z.arrayBuffer())); } catch (e) { return '0' + b64(u); }
}
async function decode(t) {
  t = String(t).trim(); const m = t.match(/drag-([01][\w-]+)/) || t.match(/^([01][\w-]{20,})$/); if (!m || m[1].length > 60000) throw new Error('kod');
  let u = un64(m[1].slice(1)); if (m[1][0] === '1') u = new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
  const [c, l] = JSON.parse(new TextDecoder().decode(u)); return { cfg: E.clean(c), log: l.map(unpack) };
}
async function openLink(t) {
  let g, d; try { d = await decode(t); g = E.Game.load(d.cfg, d.log); } catch (e) { home(); return toast('Koden gick inte att läsa. Kopiera hela meddelandet och försök igen.'); }
  const last = g.log.length ? g.stack[g.stack.length - 2].turn : 'b', me = g.s.over ? E.opp(last) : g.s.turn;
  /* Visa motståndarens senaste tur igen, så att man ser vad som hände. */
  let i = g.log.length; while (i > 0 && g.stack[i - 1].turn !== me) i--;
  begin(d.cfg, { mode: 'link', me, game: E.Game.load(d.cfg, d.log.slice(0, i)), quiet: true }); await wait(500);
  if (i === d.log.length) return turn();
  const my = M; for (const a of d.log.slice(i)) { if (M !== my) return; commit(a, true); await queue; }
}
async function sendMove() {
  const code = await encode(), s = M.game.s, to = s.cfg.names[E.opp(M.me)], t = s.over ? 'Matchen är slut! Se hur det gick i Blixtschack.' : 'Din tur i Blixtschack!';
  M.out = { t, code };
  sheet(BOXED ? `<h2>Skicka koden</h2><p>Skicka den till ${esc(to)}. Hen väljer Varsin mobil och sedan ”Jag har fått ett drag”.</p><textarea readonly aria-label="Kod">drag-${code}</textarea><button class="btn hot" data-a="copycode">Kopiera koden</button><button class="btn dim sm" data-a="shut">Stäng</button>`
    : `<h2>Skicka draget</h2><p>Skicka länken till ${esc(to)}. När du får en länk tillbaka är det din tur igen.</p><button class="btn hot" data-a="sharemove">${ic('mail')}Skicka länken</button><button class="btn dim sm" data-a="copylink">Kopiera länken</button><button class="link" data-a="shut">Stäng</button>`);
}

/* ---------- alla knappar ---------- */
const redo = () => setup(true);
const ACT = {
  home() { if (M && M.mode === 'net') Net.close(); M = null; home(); }, new(v) { mode = v; if (Net.role) Net.close(); setup(); }, friend, codex, shut() { shut(); if (M) paint(); },
  resume() {
    const m = load('match', null); if (!m) return home(); let g; try { g = E.Game.load(m.cfg, m.log); } catch (e) { store('match'); home(); return toast('Matchen gick inte att öppna.'); }
    if (m.mode === 'net') { if (!m.tok) return joinRoom(m.room, C.me.trim() || 'Kompisen'); N = { tok: m.tok, me: m.me, cfg: g.cfg, started: true }; }
    begin(g.cfg, { ...m, game: g }); M.tok = m.tok; if (m.mode === 'net') openHost(m.room);
  },
  set(v, b) { const k = b.dataset.k; C[k] = ['und', 'gain', 'clock', 'inc', 'undo', 'bot'].includes(k) ? +v : v; if (k === 'und' && C.und && !E.edge(E.clean({ ...C, und: 'w' }))) C.h = JSON.parse(JSON.stringify(LEVEL[1][1])); if (['pm', 'tempo', 'gain', 'deck'].includes(k)) C.pre = ''; if (k === 'pm' && v === 'off') C.h.only = false; redo(); },
  pre(v) { Object.assign(C, JSON.parse(JSON.stringify(PRE[v].c)), { pre: v, pool: Object.keys(POW) }); if (C.pm === 'off') C.h.only = false; redo(); },
  dice() { const t = Object.keys(E.TWISTS), n = 1 + rnd(3), tw = {}; while (Object.keys(tw).length < n) tw[t[rnd(t.length)]] = true; Object.assign(C, { tw, pre: '', pool: Object.keys(POW), pm: ['energi', 'energi', 'kort', 'kort', 'off'][rnd(5)], tempo: ['drag', 'turbo'][rnd(2)], gain: 1 + rnd(2), deck: ['alla', 'slump'][rnd(2)], setup: rnd(2) ? 'std' : Object.keys(E.SETUPS)[rnd(6)] }); if (C.pm === 'off') C.h.only = false; openSec.add('tw'); redo(); toast(twText(C).join(', ')); },
  lvl(v) { if (v === 'r') { const h = { rem: [] }; for (const k in E.HANDI) if (!rnd(3)) h[k] = true; for (const k in E.HNUM) h[k] = rnd(3); for (let i = 0; i < 16; i++) if (i !== 4 && !rnd(6)) h.rem.push(i); C.h = h; } else C.h = JSON.parse(JSON.stringify(LEVEL[v][1])); if (C.h.only && C.pm === 'off') C.pm = 'energi'; redo(); },
  rem(v) { v = +v; C.h.rem = C.h.rem.includes(v) ? C.h.rem.filter(x => x !== v) : C.h.rem.concat(v); redo(); }, hb(v) { C.h[v] = !C.h[v]; if (v === 'only' && C.h.only && C.pm === 'off') { C.pm = 'energi'; toast('Krafterna slogs på.'); } if (v === 'time' && C.h.time && !C.clock) { C.clock = 5; toast('Klockan slogs på.'); } redo(); },
  hn(v, b) { const k = b.dataset.k; C.h[k] = Math.max(0, Math.min(E.HNUM[k].max, (C.h[k] || 0) + +v)); redo(); }, tw(v) { C.tw = { ...C.tw, [v]: !C.tw[v] }; C.pre = ''; redo(); }, su(v) { C.setup = v; C.pre = ''; redo(); },
  pool(v) { C.pool = C.pool.includes(v) ? C.pool.filter(x => x !== v) : C.pool.concat(v); if (!C.pool.length) { C.pool = [v]; toast('Minst en kraft måste vara med.'); } redo(); },
  start() { if (N && N.keep && Net.live) { const k = N.keep; N.keep = null; const { cfg, c1 } = build(); cfg.names[E.opp(c1)] = k; begin(cfg, { mode: 'net', me: c1, room: Net.code }); M.tok = N.tok; save(); return full(); } if (mode === 'net') return hostRoom(); const { cfg, c1 } = build(); begin(cfg, { mode, me: mode === 'same' ? null : c1 }); },
  /* i spelet */
  pow: pickPower, use() { if (V.pw) commit({ k: 'p', id: V.pw.id, tg: V.pw.tg }); }, cancel() { clearSel(); paint(); }, opt(v) { if (V.pw) { V.pw.tg = V.pw.tg.concat(v); next(); } },
  drop(v) { if (!can()) return; const was = V.drop && V.drop.t === v; clearSel(); if (!was) { V.drop = { t: v, list: new Set(E.drops(M.game.s).filter(a => a.t === v).map(a => a.q)) }; if (!V.drop.list.size) { V.drop = null; toast('Den kan inte släppas någonstans just nu.'); } } paint(); },
  promo(v) { shut(); const m = V.promo[v]; if (can()) commit(m); }, sound() { FX.sound = !FX.sound; store('snd', FX.sound); paint(); },
  undo() { if (V.busy) return; const s = M.game.s; let c = M.mode === 'same' ? s.turn : M.me; commit({ k: 'undo', c }); },
  tips() { if (!can()) return; clearSel(); const c = M.game.s.turn; if (tipsLeft(c) < 1) return; M.tips++; save(); const a = Bot.think(M.game.s, 3, 700, true); if (!a) return; V.tip = a.k === 'd' ? { f: a.q, t: a.q } : { f: a.f, t: a.t }; toast(a.k === 'd' ? 'Datorn skulle släppa en pjäs på ' + E.name(a.q) + '.' : a.k === 'p' ? 'Datorn skulle använda ' + POW[a.id].n + '.' : `Datorn skulle flytta ${E.TYPE[M.game.s.b[a.f].t]} till ${E.name(a.cs ? E.castleTo(a) : a.t)}.`); if (a.k === 'p') V.tip = null; paint(); },
  emo() { sheet(`<h2>Hälsa</h2>${EMO.map((t, i) => `<button class="btn dim sm" data-a="emosend" data-v="${i}">${t}</button>`).join('')}<button class="link" data-a="shut">Stäng</button>`); }, emosend(v) { shut(); Net.send({ t: 'emo', i: +v }); bubble(M.me, EMO[v]); },
  pause() { const s = M.game.s; if (s.over) return finish(); const c = M.mode === 'same' ? s.turn : M.me, tw = twText(s.cfg); sheet(`<h2>Paus</h2><button class="btn hot" data-a="shut">Spela vidare</button>${M.mode === 'bot' ? '' : M.mode === 'same' ? `<button class="btn dim sm" data-a="drawyes">Vi är överens om remi</button>` : M.mode === 'net' ? `<button class="btn dim sm" data-a="drawask">Föreslå remi</button>` : ''}<button class="btn dim sm" data-a="resign" data-v="${c}">${esc(s.cfg.names[c])} ger upp</button><button class="btn dim sm" data-a="home">Till menyn, matchen sparas</button>${tw.length ? `<p class="hint">Twistar: ${esc(tw.join(', '))}.</p>` : ''}`); },
  resign(v) { shut(); if (!M.game.s.over) commit({ k: 'resign', c: v }); }, drawask() { shut(); M.offer = true; Net.send({ t: 'draw' }); toast('Du föreslog remi.'); }, drawyes() { shut(); commit({ k: 'draw' }); }, drawno() { shut(); Net.send({ t: 'nodraw' }); },
  again() { if (M.mode === 'net' && Net.role !== 'host') { Net.send({ t: 're' }); return toast('Vi har frågat. Kompisen startar nästa match.'); } rematch(); }, help(v) { rematch(v); },
  rules() { mode = M.mode; if (mode === 'net') { N = N || {}; N.keep = M.game.cfg.names[E.opp(M.me)]; N.tok = M.tok; } M = null; setup(); },
  /* kompisen */
  invite(v) { share('Spela Blixtschack med mig! Koden är ' + v + '.', link('rum-' + v)); }, leave() { Net.close(); shut(); if ($('#setup').hidden) home(); },
  join() { const c = Net.tidy($('#code').value), n = $('#gname').value.trim(); if (c.length < 5) return toast('Koden har fem bokstäver.'); C.me = n; store('cfg', C); joinRoom(c, n || 'Kompisen'); },
  joinlink(v) { const n = $('#gname').value.trim(); C.me = n; store('cfg', C); joinRoom(v, n || 'Kompisen'); },
  paste() { sheet(`<h2>Klistra in draget</h2><p>Klistra in länken eller koden du fick.</p><textarea id="pst" aria-label="Länk eller kod"></textarea><button class="btn hot" data-a="pasted">Öppna</button><button class="link" data-a="shut">Stäng</button>`, document.body); }, pasted() { const t = $('#pst').value; shut(); openLink(t); },
  send: sendMove, sharemove() { share(M.out.t, link('drag-' + M.out.code)); }, copylink() { copy(link('drag-' + M.out.code)); }, copycode() { copy('drag-' + M.out.code); },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; FX.wake(); const f = ACT[b.dataset.a]; if (f) f(b.dataset.v, b); });
document.addEventListener('input', e => { if (['n1', 'n2', 'me'].includes(e.target.id)) { C[e.target.id] = e.target.value; store('cfg', C); } });
document.addEventListener('change', e => { if (['n1', 'n2', 'me'].includes(e.target.id)) setTimeout(() => { if (!$('#setup').hidden && !(document.activeElement && document.activeElement.tagName === 'INPUT')) redo(); }, 60); });
document.addEventListener('toggle', e => { const id = e.target.dataset && e.target.dataset.id; if (id) e.target.open ? openSec.add(id) : openSec.delete(id); }, true);
document.addEventListener('keydown', e => { if (e.key === 'Escape') { if ($('.sheet')) { if (!(M && M.game.s.over)) shut(); } else if (M) { clearSel(); paint(); } } });

FX.init($('#fx'), q => { const st = $('#stage'), s = st.offsetWidth / 8, [x, y] = xy(q); return { x: st.offsetLeft + (x + .5) * s, y: st.offsetTop + (y + .5) * s, s }; });
FX.shakeEl = $('#stage'); FX.sound = load('snd', true);
function route() {
  const h = location.hash.slice(1); if (h) history.replaceState(null, '', location.href.split('#')[0]);
  if (h.startsWith('drag-')) return openLink(h);
  home(); const c = h.startsWith('rum-') && Net.tidy(h.slice(4));
  if (c && c.length === 5) { if (BOXED) return toast('Öppna länken i webbläsaren för att gå med.'); sheet(`<h2>Du är bjuden!</h2><p>Gå med i rummet ${esc(c)}.</p><input type="text" id="gname" maxlength="14" placeholder="Ditt namn" aria-label="Ditt namn" value="${esc(C.me)}" autocomplete="off"><button class="btn hot" data-a="joinlink" data-v="${esc(c)}">Gå med</button>`, document.body); }
}
addEventListener('hashchange', () => { if (/^#(drag|rum)-/.test(location.hash)) { if (Net.role) Net.close(); M = null; route(); } });
route();
self.BS = { flip: () => flipBoard(M.game.s), get M() { return M; }, get V() { return V; }, commit, begin, get C() { return C; }, idle: () => queue };
}
