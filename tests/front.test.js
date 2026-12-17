// The front page, made by hand (lib/front.js): every topic, card and thread is checkable, each card's cover is there
// in every shape it is asked for, each drawing a page still opens with is accessible, inert and true to its subject,
// the bento tiles without holes at every width, and the lamp lit on the Enigma's cover is the one the machine would light.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { CARDS, DOORS, EARLIER, FRONT, PLATES, THREADS, frontData, plateData } from '../lib/front.js';
import { KINDS, parseArticle } from '../src/shared/article.js';
import { SHAPES, cover } from '../src/shared/covers.js';
import { enigma } from '../src/shared/enigma.js';
import { FOLD, barField, foldLight, foldView, miura } from '../src/shared/plates.js';
import { trace } from '../lib/plates/blackhole.js';
import { PLAN } from '../lib/plates/pompeii.js';
import { topicKey } from '../src/shared/world.js';

const titles = new Set(FRONT.map(t => t.t));
const slug = (/** @type {string} */ t) => topicKey(t).replace(/[^a-z0-9]+/g, '-');
const https = (/** @type {string} */ u) => /^https:\/\/[^\s"]+$/.test(u);

test('the planned topics: each once, with a kind, a hook and a source', () => {
  assert.equal(FRONT.length, 34, 'the 32 planned, Bioluminescence, and Optical illusions');
  assert.equal(titles.size, FRONT.length, 'no topic twice');
  for (const t of FRONT) {
    assert.ok(KINDS.includes(t.k), `${t.t}: kind ${t.k}`);
    assert.ok(t.h.length > 20 && t.h.length <= 100 && /[.!?]$/.test(t.h), `${t.t}: hook ${t.h}`);
    assert.ok(https(t.src), `${t.t}: source`);
  }
});

/* Surprise me and a paused page offer these: the front page's topics first, then the pages written before
   it, each once, each written (or, for the front page's, a placeholder until it is), each in its page's colour */
test('the pages written ahead of time: the front page\'s topics, then the earlier pages, each once', () => {
  const idx = JSON.parse(readFileSync(new URL('../lib/seeds/index.json', import.meta.url), 'utf8')).pages;
  assert.deepEqual(DOORS.map(d => d.t), [...FRONT, ...EARLIER].map(d => d.t));
  assert.equal(new Set(DOORS.map(d => topicKey(d.t))).size, DOORS.length, 'no topic twice');
  for (const d of DOORS) {
    assert.ok(KINDS.includes(d.k) && d.h.length > 20 && /[.!?]$/.test(d.h), `${d.t}: kind and hook`);
    const p = idx[topicKey(d.t)];
    if (!p) { assert.ok(FRONT.some(f => f.t === d.t), `${d.t}: written`); continue; }
    const A = parseArticle(readFileSync(new URL(`../lib/seeds/${p.file}`, import.meta.url), 'utf8'), false);
    assert.equal(A.kind, parseArticle(`# x :: ${d.k}\n`, false).kind, `${d.t}: the kind its page names`);
  }
  for (const p of Object.values(idx)) assert.ok(DOORS.some(d => d.t === /** @type {any} */ (p).title), `${/** @type {any} */ (p).title}: offered`);
});

test('the threads join two planned topics, each with a short label and a source, and leave none alone', () => {
  const pairs = new Set();
  for (const th of THREADS) {
    assert.ok(titles.has(th.a) && titles.has(th.b) && th.a !== th.b, `${th.a} – ${th.b}`);
    const k = [th.a, th.b].sort().join('|'); assert.ok(!pairs.has(k), `twice: ${k}`); pairs.add(k);
    assert.ok(th.l.length >= 3 && th.l.length <= 34 && th.l === th.l.trim(), `label: ${th.l}`);
    assert.ok(https(th.src), `${th.a} – ${th.b}: source`);
  }
  for (const t of titles) assert.ok(THREADS.some(th => th.a === t || th.b === t), `${t} has no thread`);
});

/** a cover's file: its size in pixels and its weight @param {string} path */
function webp(path) {
  const b = readFileSync(new URL(`../src/static${path}`, import.meta.url)); assert.equal(b.toString('latin1', 8, 12), 'WEBP', path);
  assert.equal(b.toString('latin1', 12, 16), 'VP8 ', `${path}: a photograph's encoding, without transparency`);
  return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff, kb: b.length / 1024 };
}
test('every card leads into a planned topic, with a source, and is a cover: there in every shape, lit and dark', () => {
  const data = frontData();
  assert.equal(data.cards.length, 13); assert.equal(new Set(CARDS.map(c => c.t)).size, CARDS.length, 'one card per topic');
  for (const [i, c] of data.cards.entries()) {
    const card = CARDS[i]; assert.ok(titles.has(c.t) && c.t === card.t, c.t);
    assert.ok(card.src.length && card.src.every(https), `${c.t}: sources`);
    assert.ok(card.alt.length >= 40 && card.alt.length <= 130 && !/["<&]/.test(card.alt), `${c.t}: says what is in the picture`);
    /* nothing but pictures of our own: nothing to read, to press or to run */
    assert.doesNotMatch(c.art.replace(/<\/?(?:picture|source|img)\b[^>]*>/g, ''), /\S/, `${c.t}: only its pictures`);
    const [lit, dark, ...rest] = [...c.art.matchAll(/<img class="cv cv-(lit|dark)"[^>]*>/g)]; assert.ok(!rest.length && lit[1] === 'lit' && dark[1] === 'dark', `${c.t}: the lit picture, then the dark one over it`);
    assert.ok(lit[0].includes(`alt="${card.alt}"`) && dark[0].includes('alt=""'), `${c.t}: the dark one says nothing of its own`);
    /* each shape the card, or its page, can ask for is there, at the size its markup says, and light enough for a phone */
    for (const m of (c.art + cover(slug(c.t), 'wide', card.alt)).matchAll(/\b(?:src|srcset)="([^"]*)"/g)) {
      const [, word, shape, state] = /^\/covers\/([a-z0-9-]+)-([a-z]+)-(lit|dark)\.webp$/.exec(m[1]) || []; assert.equal(word, slug(c.t), m[1]);
      const { w, h, kb } = webp(m[1]); assert.deepEqual([w, h], SHAPES[shape], m[1]); assert.ok(kb < (state === 'lit' ? 200 : 60), `${m[1]}: ${kb.toFixed(0)} KB`);
    }
    for (const img of [lit[0], dark[0]]) assert.match(img, /loading="lazy"/, `${c.t}: loads as the card comes near`);
  }
  /* a phone gets the square, a page the wide one at once */
  assert.match(cover('x', 'wide', 'y', { now: true }), /^<picture><source media="\(max-width:760px\)" srcset="\/covers\/x-square-lit\.webp"><img class="cv cv-lit" src="\/covers\/x-wide-lit\.webp" (?!.*lazy)/);
  assert.ok(JSON.stringify(data).length < 20 * 1024, `front.json is ${(JSON.stringify(data).length / 1024).toFixed(0)} KB`);
});

/* five topics' pages open with the drawing their card had before the covers */
test('every drawing opens a planned topic without a card, with a source, and is labelled and inert', () => {
  const data = plateData(); assert.equal(data.cards.length, PLATES.length);
  for (const [i, c] of data.cards.entries()) {
    const card = PLATES[i]; assert.ok(titles.has(c.t) && !CARDS.some(x => x.t === c.t), c.t);
    assert.ok(card.src.length && card.src.every(https), `${c.t}: sources`);
    assert.match(c.art, /role="img" aria-label="[^"]{20,}"/, `${c.t}: its drawing says what it shows`);
    /* a canvas is drawn by the page and says nothing of its own: the labelled drawing beside it does */
    for (const m of c.art.matchAll(/<canvas[^>]*>/g)) assert.match(m[0], /aria-hidden="true"/, `${c.t}: its canvas is hidden from assistive tech`);
    const words = c.art.replace(/<[^>]+>/g, '\n').split('\n').map(w => w.trim()).filter(Boolean);
    assert.ok(words.every(w => w.length <= 48), `${c.t}: a long line on the drawing: ${words.find(w => w.length > 48)}`);
    assert.doesNotMatch(c.art, /\son[a-z]+=|<script|javascript:|style="/i, `${c.t}: nothing runs, nothing is styled inline (the page's CSP)`);
    /* a reference stays inside the drawing */
    for (const m of c.art.matchAll(/\b(?:src|srcset|href)="([^"]*)"/g)) assert.ok(m[1].startsWith('#') && c.art.includes(`id="${m[1].slice(1)}"`), `${c.t}: ${m[1]} is in the drawing`);
  }
  assert.ok(JSON.stringify(data).length < 40 * 1024, `plates.json is ${(JSON.stringify(data).length / 1024).toFixed(0)} KB`);
});

/* an id in one drawing (a gradient, a clip) must not be another's: while one page gives way to the next, both are there */
test('no two drawings use the same id', () => {
  const ids = plateData().cards.flatMap(c => [...c.art.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]));
  assert.ok(ids.length, 'the drawings have their defs');
  assert.equal(new Set(ids).size, ids.length, `twice: ${ids.filter((x, i) => ids.indexOf(x) !== i).join(', ')}`);
});

/* a wide drawing has a phone version, drawn for the narrow column rather than shrunk; and whatever answers the
   pointer has a short reading (the page shows it beside the pointer) */
test('wide drawings come in a phone version, and readings are short', () => {
  for (const c of plateData().cards) {
    const html = c.art;
    if (c.size === 'big') assert.ok(/class="vz vz-w/.test(c.art) && /class="vz vz-n/.test(c.art), `${c.t}: a phone version`);
    const reads = [...html.matchAll(/data-read="([^"]*)"/g)].map(m => m[1]);
    for (const r of reads) assert.ok(r.length >= 3 && r.length <= 90, `${c.t}: reading "${r}"`);
  }
});

/* the drawings are computed from their subjects, so they are checked against them */
test('the drawings are true to their subjects', () => {
  /* Miura's fold: every face stays a flat parallelogram with unit sides however far it folds, and it shuts up
     along its length as it folds */
  let span = Infinity;
  for (const deg of [5, 30, 55, 80]) {
    const th = deg * Math.PI / 180, p = miura(FOLD.m, FOLD.n, th, 1, 1, FOLD.gam), at = (/** @type {number} */ i, /** @type {number} */ j) => p[i * (FOLD.n + 1) + j];
    const len = (/** @type {number[]} */ a, /** @type {number[]} */ b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    for (const [i, j] of [[0, 0], [3, 2], [7, 5], [FOLD.m - 1, FOLD.n - 1]]) {
      assert.ok(Math.abs(len(at(i, j), at(i + 1, j)) - 1) < 1e-9 && Math.abs(len(at(i, j), at(i, j + 1)) - 1) < 1e-9, `fold ${deg}°: sides`);
      const d1 = at(i + 1, j + 1).map((v, k) => v - at(i + 1, j)[k]), d2 = at(i, j + 1).map((v, k) => v - at(i, j)[k]);
      assert.ok(d1.every((v, k) => Math.abs(v - d2[k]) < 1e-9), `fold ${deg}°: a parallelogram`);
    }
    const s = at(FOLD.m, 0)[0]; assert.ok(s < span, `fold ${deg}°: shorter as it folds`); span = s;
  }
  /* a black hole, as its card's hook has it. Luminet's, worked out by tracing light: rays closer than 3√3 M fall in, so the shadow is about 2.6 times the horizon's width;
     the far side shows over the top; the gas coming toward you (on the left) is brighter */
  assert.equal(trace(0, 5.1).at, 'shadow'); assert.notEqual(trace(0, 5.35).at, 'shadow');
  assert.equal(Math.round(3 * Math.sqrt(3) / 2 * 10) / 10, 2.6);
  const top = trace(0, 9); assert.ok(top.at === 'disk' && top.r > 6, 'the far side, over the top');
  const left = trace(-12, -1), right = trace(12, -1);
  assert.ok(left.at === 'disk' && right.at === 'disk' && left.f > 2 * right.f, 'brighter coming toward you');
  /* the bar magnet: its field runs out of the north pole (on the right) and back into the south */
  const [bxN] = barField(260, 196), [bxS] = barField(104, 196);
  assert.ok(bxN > 0 && bxS > 0, 'out of north, round, into south');
  /* the cube: its pieces fit together 8! × 3⁷ × 12!/2 × 2¹¹ ways, the count on its card */
  const fact = (/** @type {number} */ n) => { let r = 1n; for (let i = 2n; i <= BigInt(n); i++) r *= i; return r; };
  const ways = fact(8) * 3n ** 7n * fact(12) / 2n * 2n ** 11n;
  assert.equal(ways.toLocaleString('en-US'), '43,252,003,274,489,856,000');
  assert.match(plateData().cards.find(c => c.t === 'Rubik’s Cube')?.art || '', /43,252,003,<wbr>274,489,856,000/);
  /* Pompeii: what OpenStreetMap's survey of the ruins leaves undug inside the walls is about a third of the town
     (Wikipedia: two-thirds of it has been excavated), as its line says */
  assert.ok(PLAN.still > .25 && PLAN.still < .4, `Pompeii: ${PLAN.still} of the town still buried`);
  assert.match(FRONT.find(t => t.t === 'Pompeii')?.h || '', /Two-thirds/);
});

/* The fold's light is worked out from a formula for the whole sheet; here it is held against the sheet itself, corner by
   corner as miura() lays it. Wherever every ray from a spot to the window gets past the paper, the spot is as bright as
   its face's angle to the light says, and wherever none does, it is dark */
test('the light on the folded paper is the light on that paper', () => {
  const N = 9, m = 26, n = 26, sub = (/** @type {number[]} */ a, /** @type {number[]} */ b) => a.map((q, k) => q - b[k]), dot = (/** @type {number[]} */ a, /** @type {number[]} */ b) => a.reduce((t, q, k) => t + q * b[k], 0), cross = (/** @type {number[]} */ a, /** @type {number[]} */ b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  let sunny = 0, shady = 0;
  for (const deg of [85, 70, 56, 44, 25, 10]) {
    const p = miura(m, n, deg * Math.PI / 180, 1, 1, FOLD.gam), at = (/** @type {number} */ i, /** @type {number} */ j) => p[i * (n + 1) + j], light = foldLight(deg * Math.PI / 180, N);
    assert.ok(light.every(q => q >= 0 && q <= 1.0001), `fold ${deg}°: light out of range`);
    /* does the paper stand in the way? every face is a parallelogram, so one look at each */
    const faces = []; for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const a = at(i, j), e = sub(at(i + 1, j), a), f = sub(at(i, j + 1), a); faces.push({ a, e, f, w: cross(e, f) }); }
    const blocked = (/** @type {number[]} */ o, /** @type {number[]} */ d) => faces.some(({ a, e, f, w }) => { const det = -dot(d, w); if (Math.abs(det) < 1e-9) return false; const t = sub(o, a), q = cross(t, d), far = dot(t, w) / det, u = dot(f, q) / det, v = -dot(e, q) / det; return far > 1e-4 && u >= 0 && u <= 1 && v >= 0 && v <= 1; });
    for (let o = 0; o < 4; o++) for (const [a, b] of [[4, 4], [1, 2], [7, 2], [2, 6], [6, 7]]) {
      const i = 12 + (o >> 1), j = 12 + (o & 1), A = at(i, j), e = sub(at(i + 1, j), A), f = sub(at(i, j + 1), A), w = cross(e, f), k = Math.sign(w[2]) / Math.hypot(...w), up = w.map(q => q * k), u = a / (N - 1), v = b / (N - 1);
      const spot = A.map((q, c) => q + e[c] * u + f[c] * v + up[c] * 1e-3), got = light[((o * N + b) * N + a) * 3], face = dot(up, FOLD.light);
      const rays = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, y]) => blocked(spot, [FOLD.light[0] + x * FOLD.wide * 1.6, FOLD.light[1] + y * FOLD.wide * 1.6, FOLD.light[2]]) || blocked(spot, [FOLD.light[0], FOLD.light[1], FOLD.light[2] + (x + y) * FOLD.wide * 1.6]));
      if (face <= 0 || rays.every(Boolean)) { shady++; assert.ok(got < .02, `fold ${deg}°, way ${o} at ${a},${b}: ${got} in the shade`); }
      else if (!rays.some(Boolean)) { sunny++; assert.ok(Math.abs(got - face) < .03, `fold ${deg}°, way ${o} at ${a},${b}: ${got}, not ${face}`); }
    }
    /* drawn back to front: no face is nearer than one drawn after it */
    const z = foldView(deg * Math.PI / 180, 'w').map(q => q.z); assert.ok(z.every((q, k) => !k || q >= z[k - 1]));
  }
  assert.ok(sunny > 20 && shady > 20, `${sunny} spots in the sun, ${shady} in the shade`);
});

/* only the front page wears the cards' look, and only five pages the drawings': each lives in a sheet of its own, which
   the build ships as /front.css and /plates.css */
test('the cards\' styles live in their own sheet, and the drawings\' in theirs, not the page\'s', () => {
  const page = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(page, /\.(wc|vz|bento|threads)[-{.:\s]/, 'a front-page rule left in styles.css');
  const [front, plates] = ['front', 'plates'].map(n => readFileSync(new URL(`../public/${n}.css`, import.meta.url), 'utf8'));
  assert.match(front, /\.bento\{/); assert.doesNotMatch(front + plates, /\/\*/, 'shipped without their notes');
  assert.doesNotMatch(front, /\.vz/, 'a drawing\'s rule left in front.css');
  /* with the rules the build computes from the drawings: the cube's pieces coming apart */
  assert.match(plates, /\.rb-q25\{transform:translate/);
});

/* CSS grid's dense packing, as the browser does it: each card takes the first place it fits */
function holes(/** @type {{ w: number, h: number }[]} */ items, /** @type {number} */ cols) {
  /** @type {boolean[][]} */ const g = []; const free = (r, c, it) => { if (c + it.w > cols) return false; for (let y = r; y < r + it.h; y++) for (let x = c; x < c + it.w; x++) if (g[y]?.[x]) return false; return true; };
  for (const it of items) {
    let done = false;
    for (let r = 0; !done; r++) for (let c = 0; c < cols && !done; c++) if (free(r, c, it)) { for (let y = r; y < r + it.h; y++) { g[y] = g[y] || []; for (let x = c; x < c + it.w; x++) g[y][x] = true; } done = true; }
  }
  let n = 0; for (const row of g) for (let x = 0; x < cols; x++) if (!row[x]) n++; return n;
}
test('the cards tile without holes, on a desktop and on a tablet', () => {
  const desk = { hero: [4, 3], tall: [2, 3], big: [4, 2], wide: [4, 1], sq: [2, 2] };
  const tab = { ...desk };
  const cut = CARDS.findIndex(c => c.t === 'Fireworks'); assert.ok(cut > 0, 'the cards close into a second group at Fireworks');
  for (const [name, part] of [['above the map', CARDS.slice(0, cut)], ['below it', CARDS.slice(cut)]]) {
    assert.equal(holes(part.map(c => ({ w: desk[c.size][0], h: desk[c.size][1] })), 6), 0, `desktop, ${name}`);
    assert.equal(holes(part.map(c => { const [w, h] = tab[c.tab || c.size]; return { w, h }; }), 4), 0, `tablet, ${name}`);
  }
});

test('the Enigma’s cover is true to an Enigma I: rotors I, II, III, reflector B, the double step, and never itself', () => {
  /* the cover: R held down, as the last letter of WETTER, lights T */
  assert.equal(enigma('WETTER').out, 'KLHFRT');
  assert.match(CARDS.find(c => c.t === 'Enigma machine')?.alt || '', /the R key is held down, and the lamp that lights is T/);
  assert.deepEqual(enigma('AAAAA'), { out: 'BDZGO', pos: 'AAF' });
  assert.equal(enigma('HELLOWORLD').out, 'ILBDAAMTAZ');
  assert.equal(enigma('A', 'ADU').pos, 'ADV'); assert.equal(enigma('AA', 'ADU').pos, 'AEW'); assert.equal(enigma('AAA', 'ADU').pos, 'BFX');
  let s = 7; const text = Array.from({ length: 2000 }, () => { s = (s * 9301 + 49297) % 233280; return String.fromCharCode(65 + Math.floor(s / 233280 * 26)); }).join('');
  const { out } = enigma(text); assert.ok([...out].every((c, i) => c !== text[i]), 'a letter became itself');
  assert.equal(enigma(out).out, text, 'the same settings read it back');
  assert.equal(enigma('wetter vorhersage!').out.length, 16, 'only letters are typed');
});
