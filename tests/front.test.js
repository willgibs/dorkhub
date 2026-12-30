// The front page, made by hand (lib/front.js): every topic, card and thread is whole and sourced, each cover is there in
// every shape it is asked for, the drawings say what they show, and the cards tile without holes.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { CARDS, DOORS, EARLIER, FOOT, FRONT, PLATES, THREADS } from '../lib/front.js';
import { KINDS } from '../src/shared/article.js';
import { SHAPES, cardCover, cover } from '../src/shared/covers.js';
import { DRAWINGS } from '../src/shared/drawings.js';
import { asksQuestion, slugOf, topicKey } from '../src/shared/world.js';

const titles = new Set(FRONT.map(t => t.t));
const https = (/** @type {string} */ u) => /^https:\/\/[^\s"]+$/.test(u);

test('every topic is there once, with a kind, a line of its own and a source', () => {
  assert.equal(new Set(DOORS.map(d => topicKey(d.t))).size, FRONT.length + EARLIER.length);
  for (const t of DOORS) assert.ok(KINDS.includes(t.k) && t.h.length > 20 && t.h.length <= 100 && /[.!?]$/.test(t.h), `${t.t}: ${t.k}, ${t.h}`);
  for (const t of FRONT) assert.ok(https(t.src), t.t);
});

test('each thread joins two topics, with a short label and a source, and no topic is left alone', () => {
  assert.equal(new Set(THREADS.map(t => [t.a, t.b].sort().join('|'))).size, THREADS.length, 'no pair twice');
  for (const t of THREADS) assert.ok(titles.has(t.a) && titles.has(t.b) && t.a !== t.b && t.l.length <= 34 && https(t.src), `${t.a} – ${t.b}: ${t.l}`);
  for (const t of titles) assert.ok(THREADS.some(x => x.a === t || x.b === t), t);
});

test('every card is a cover, there in every shape the card and its page ask for, and light enough for a phone', () => {
  assert.equal(new Set(CARDS.map(c => c.t)).size, CARDS.length);
  for (const c of CARDS) {
    const slug = slugOf(c.t); assert.ok(titles.has(c.t) && c.src.length && c.src.every(https) && c.alt.length >= 40 && !/["<&]/.test(c.alt), c.t);
    for (const [, src] of (cardCover(slug, c.size, c.tab, c.desk, c.alt) + cover(slug, 'wide', c.alt)).matchAll(/\b(?:src|srcset)="([^"]*)"/g)) {
      const [, shape, state] = /-([a-z]+)-(lit|dark)\.webp$/.exec(src) || [], b = readFileSync(new URL(`../src/static${src}`, import.meta.url));
      assert.deepEqual([b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff], SHAPES[shape], src); assert.ok(b.length < (state === 'lit' ? 200 : 60) * 1024, `${src}: ${b.length} bytes`);
    }
  }
});

test('every drawing says what it shows, and shares no id with another', () => {
  const ids = PLATES.flatMap(c => {
    const art = DRAWINGS[c.t].art(); assert.ok(titles.has(c.t) && !CARDS.some(x => x.t === c.t) && c.src.every(https), c.t);
    assert.match(art, /role="img" aria-label="[^"]{20,}"/, c.t); for (const m of art.matchAll(/<canvas[^>]*>/g)) assert.match(m[0], /aria-hidden="true"/, c.t);
    return [...art.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
  });
  assert.equal(new Set(ids).size, ids.length);
});

/* CSS grid's dense packing, as the browser does it: each card takes the first place it fits */
function holes(/** @type {number[][]} */ items, /** @type {number} */ cols) {
  /** @type {boolean[][]} */ const g = [];
  for (const [w, h] of items) for (let r = 0, done = false; !done; r++) for (let c = 0; c + w <= cols && !done; c++) {
    const cells = Array.from({ length: w * h }, (_, i) => [r + Math.floor(i / w), c + i % w]); if (cells.some(([y, x]) => g[y]?.[x])) continue;
    for (const [y, x] of cells) (g[y] ||= Array(cols).fill(false))[x] = true; done = true;
  }
  return g.flat().filter(x => !x).length;
}
test('the cards tile without holes, on a laptop, a tablet and a wide screen', () => {
  const size = /** @type {Record<string, number[]>} */ ({ hero: [4, 3], tall: [2, 3], big: [4, 2], wide: [4, 1], sq: [2, 2] });
  assert.equal(holes(CARDS.map(c => size[c.size]), 6), 0); assert.equal(holes(CARDS.map(c => size[c.tab || c.size]), 4), 0);
  /* the last card's place becomes the reader's world (13-landing.js), so a wide screen has it too */
  const desk = { large: [2, 2], tall: [1, 2], wide: [2, 1], one: [1, 1] }; assert.equal(holes(CARDS.flatMap(c => (c.desk ? [desk[c.desk]] : [])), 4), 0); assert.ok(CARDS[CARDS.length - 1].desk);
});

test('the index at the foot of the front page has short names, no two alike, and no question', () => {
  const by = new Map(DOORS.map(d => [d.t, d])); for (const t of Object.keys(FOOT)) assert.ok(by.has(t), `${t} is a topic`);
  for (const c of CARDS) assert.notEqual(FOOT[c.t], '', `${c.t} has a card, and its name in the index where the card isn't shown`);
  const names = DOORS.map(d => FOOT[d.t] ?? d.t).filter(Boolean); assert.equal(new Set(names).size, names.length);
  for (const n of names) assert.ok(n.length <= 17 && !asksQuestion(n), `${n} is too long for its column, or a question`);
});
