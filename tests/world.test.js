// When two page requests are the same page: exact repeats only, nothing clever about meaning.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pageInput } from '../lib/prompts.js';
import { asksQuestion, pageId, topicKey } from '../src/shared/world.js';

const id = (/** @type {Record<string, unknown>} */ o) => pageId(pageInput(o));

test('a topic is the same topic after trivial cleanup, and only then', () => {
  for (const t of ['Black holes', 'black holes', 'The Black Holes', '  Black   holes ', 'Black-holes', 'black holes!']) assert.equal(topicKey(t), 'black holes', t);
  assert.equal(topicKey('Café'), topicKey('cafe'));
  for (const [a, b] of [['Whale', 'Whales'], ['Whales', 'Wales'], ['Whales', 'Blue whale'], ['Mercury', 'Mercury (planet)']]) assert.notEqual(topicKey(a), topicKey(b), `${a} / ${b}`);
});

test('scripts the Latin key cannot read still have a key of their own', () => {
  assert.equal(topicKey('Μαύρη τρύπα'), 'μαύρη τρύπα');
  assert.equal(topicKey('ブラックホール'), 'ブラックホール');
  assert.notEqual(topicKey('ブラックホール'), topicKey('白色矮星'));
  assert.equal(topicKey(''), '');
});

test('what makes a page that page: topic, voice, question, sense and pair', () => {
  assert.equal(id({ title: 'Black holes' }), id({ title: 'black holes' }));
  assert.notEqual(id({ title: 'Black holes' }), id({ title: 'Black holes', lens: 'story' }), 'voice');
  assert.notEqual(id({ title: 'Black holes' }), id({ title: 'Black holes', q: true }), 'a question is its own page');
  assert.equal(id({ title: 'Why is ice slippery?' }), id({ title: 'why is ice slippery' }), 'a question is a question with or without its mark');
  assert.notEqual(id({ title: 'Atlantis' }), id({ title: 'Atlantis', ctx: 'Space Shuttle' }), 'a name chosen inside another page');
  assert.equal(id({ title: 'Atlantis', ctx: 'Space Shuttle' }), id({ title: 'atlantis', ctx: 'The space shuttle' }));
  assert.ok(asksQuestion('how do magnets work') && !asksQuestion('Magnets'));
});

test('a connecting page is one page whichever side the reader starts from', () => {
  const ab = id({ title: 'Tulip mania and Radiocarbon dating', bridge: ['Tulip mania', 'Radiocarbon dating'] });
  assert.equal(ab, id({ title: 'whatever it was called', bridge: ['radiocarbon dating', 'The Tulip Mania'] }));
  assert.notEqual(ab, id({ title: 'Tulip mania' }));
  assert.notEqual(ab, id({ title: 'x', bridge: ['Tulip mania', 'Radiocarbon dating'], lens: 'story' }));
});

/* ---------- links ---------- */
import { addStep, isNewer, mergeTrails, parseRoute, routeOf, settled, slugOf, textsToDrop, titleOfSlug, TRAIL_GAP } from '../src/shared/world.js';

test('a topic lives at its key with hyphens, and the address reads back as the same page', () => {
  assert.equal(routeOf({ title: 'Black holes' }), '/black-holes');
  assert.equal(routeOf({ title: 'The Great Emu War' }), '/great-emu-war');
  assert.equal(routeOf({ title: "Rubik's Cube" }), '/rubiks-cube');
  assert.equal(routeOf({ title: 'Black holes', lens: 'story' }), '/black-holes?v=story');
  assert.equal(routeOf({ title: 'Atlantis', ctx: 'Space Shuttle' }), '/atlantis?in=space-shuttle');
  assert.equal(routeOf({ title: 'Why is ice slippery?', q: true }), '/why-is-ice-slippery', 'a question that says so needs no flag');
  assert.equal(routeOf({ title: 'Ice, slippery?', q: true }), '/ice-slippery?q=1');
  assert.equal(routeOf({ title: 'x', bridge: ['Tulip mania', 'Radiocarbon dating'] }), '/connect/tulip-mania/radiocarbon-dating');
  assert.equal(routeOf({ title: 'World' }), '/world-', 'names the site uses get a trailing hyphen');
  assert.equal(routeOf({ title: 'ブラックホール' }), `/${encodeURIComponent('ブラックホール')}`);
  for (const p of [{ title: 'Black holes' }, { title: "Rubik's Cube" }, { title: 'Atlantis', ctx: 'Space Shuttle', lens: 'kid' }, { title: 'Why is ice slippery?', q: true }, { title: 'Ice, slippery?', q: true }, { title: 'x', bridge: ['Tulip mania', 'Radiocarbon dating'] }, { title: 'World' }, { title: 'Connect' }, { title: 'ブラックホール' }]) {
    const url = new URL(routeOf(p), 'https://dorkhub.com'); const r = parseRoute(url.pathname, url.search);
    assert.equal(r.view, 'page', JSON.stringify(p));
    assert.equal(pageId(/** @type {any} */ (r).input), pageId(pageInput(p)), `${JSON.stringify(p)} → ${url.pathname}${url.search}`);
  }
});

test('addresses that are not pages', () => {
  assert.deepEqual(parseRoute('/'), { view: 'home' });
  assert.deepEqual(parseRoute('/world'), { view: 'world' });
  assert.deepEqual(parseRoute('/a/b'), { view: 'none' });
  assert.deepEqual(parseRoute('/connect/a'), { view: 'none' });
  assert.equal(titleOfSlug('great-emu-war'), 'Great emu war');
  assert.equal(slugOf('  Black   Holes! '), 'black-holes');
  for (const own of ['Assets', 'Covers', 'Trail']) assert.match(slugOf(own), /-$/, 'a folder of the site is never a topic\'s address');
});

/* ---------- trails ---------- */
test('a trail is one sitting: it starts from the front page or after half an hour away', () => {
  /** @type {any[]} */ const trails = []; const t0 = 1_000_000;
  addStep(trails, 'a', { at: t0, via: 'start' });
  addStep(trails, 'b', { at: t0 + 60e3, from: 'a', via: 'link' });
  addStep(trails, 'b', { at: t0 + 90e3, from: 'a', via: 'link' });
  assert.equal(trails.length, 1); assert.deepEqual(trails[0].steps.map((/** @type {any} */ s) => s[0]), ['a', 'b'], 'the same page twice in a row is one step');
  addStep(trails, 'c', { at: t0 + 90e3 + TRAIL_GAP + 1, from: 'b', via: 'link' });
  assert.equal(trails.length, 2, 'half an hour away starts a new trail');
  addStep(trails, 'd', { at: t0 + 90e3 + TRAIL_GAP + 2, via: 'start' });
  assert.equal(trails.length, 3, 'so does the front page');
  for (let i = 0; i < 200; i++) addStep(trails, `p${i}`, { at: t0 + 2 * TRAIL_GAP + i, via: 'link' });
  assert.ok(trails.every((/** @type {any} */ t) => t.steps.length <= 120));
  for (let i = 0; i < 40; i++) addStep(trails, `s${i}`, { at: t0 + 3 * TRAIL_GAP + i, via: 'start' });
  assert.equal(trails.length, 30);
});

test('two tabs keep one record of the way you went', () => {
  const t0 = 1_000_000, trail = (/** @type {string} */ id, /** @type {any[]} */ ...steps) => ({ id, steps: steps.map(([p, at]) => [p, t0 + at, '', 'link']) });
  /** @type {any[]} */ const ours = [trail('one', ['a', 0], ['b', 10]), trail('mine', ['x', 5])];
  mergeTrails(ours, [trail('one', ['a', 0], ['b', 12], ['c', 20]), trail('theirs', ['y', 50]), null, { id: 'empty', steps: [] }]);
  assert.deepEqual(ours.map(t => t.id), ['theirs', 'one', 'mine'], 'every trail once, the latest first');
  assert.deepEqual(ours[1].steps.map((/** @type {any} */ s) => s[0]), ['a', 'b', 'c'], 'a step both tabs have counts once');
  mergeTrails(ours, structuredClone(ours));
  assert.deepEqual(ours[1].steps.map((/** @type {any} */ s) => s[0]), ['a', 'b', 'c'], 'and merging again changes nothing');
});

test('two tabs keep the whole copy of a page, then the one changed last', () => {
  const page = (/** @type {string} */ status, at = 0, text = 'words') => ({ status, at, text });
  assert.ok(isNewer(page('done'), page('digging')) && isNewer(page('done', 1), page('partial', 9)) && isNewer(page('partial'), page('empty', 0, '')), 'more of it wins');
  assert.ok(!isNewer(page('partial', 9), page('done', 1)) && !isNewer(page('digging', 9), page('partial', 1)) && !isNewer(page('error', 9, ''), page('done')), 'and is never lost to less');
  assert.ok(isNewer(page('done', 2), page('done', 1)) && !isNewer(page('done', 1), page('done', 2)) && !isNewer(page('done'), page('done')), 'a tab with an old copy changes nothing');
  const p = settled({ ...page('digging'), doubts: 'loading', peeks: [{ status: 'digging' }, { status: 'done' }], unfolds: { 1: { status: 'digging' }, 2: { status: 'done' } } });
  assert.deepEqual([p.status, p.doubts, p.peeks.length, Object.keys(p.unfolds)], ['partial', null, 1, ['2']], 'nothing is left waiting for a tab that is gone');
});

test('a trail’s quiz is as the last tab to answer left it', () => {
  const trail = (/** @type {number} */ i) => ({ id: 'one', steps: /** @type {any} */ ([['a', 1, null, 'start']]), recall: { i } });
  const ours = [trail(1)]; mergeTrails(ours, [trail(2)]); assert.equal(ours[0].recall.i, 2);
  mergeTrails(ours, [trail(1)], true); assert.equal(ours[0].recall.i, 2, 'unless this one has an answer still to save');
});

test('when the browser is full, the oldest unsaved texts go first, never the page being read', () => {
  /** @type {Record<string, any>} */ const pages = {};
  for (let i = 0; i < 10; i++) pages[`p${i}`] = { id: `p${i}`, text: 'x', last: i, saved: i === 1 ? 5 : 0 };
  pages.none = { id: 'none', text: null, last: 0 };
  assert.deepEqual(textsToDrop(pages, { keep: 6, protect: ['p0'] }).sort(), ['p2', 'p3']);
  assert.deepEqual(textsToDrop(pages, { keep: 100 }), []);
});
