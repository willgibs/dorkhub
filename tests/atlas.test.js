// Your world as what it is made of: the topics read, how they are tied, the field each is in, and where to go next.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { filed, filedAs } from '../lib/evidence.js';
import { DOORS, FRONT } from '../lib/front.js';
import { knownPages } from '../lib/share.js';
import { parseArticle } from '../src/shared/article.js';
import { buildAtlas, leadsOf, meetings, placeKeyOf, subjectsOf, unjoined } from '../src/shared/atlas.js';
import { FIELDS, fieldOf, readShelf, shelfLine, subjectKey } from '../src/shared/fields.js';
import { pageId, topicKey } from '../src/shared/world.js';
import { client } from './helpers.js';

/** A read page and what it links to. @param {string} title @param {string[]} [links] @param {number} [last] @param {any} [extra] */
const page = (title, links = [], last = 1, extra = {}) => { const req = { title, lens: 'encyclopedic', q: false, ctx: '', bridge: null, ...extra.req }; return { id: pageId(req), title, status: 'done', kind: 'concept', last, first: last, links: links.map(t => [topicKey(t), t, 'thing', `${t} hook`]), ...extra, req }; };
/** @param {any[]} list */ const byId = list => Object.fromEntries(list.map(p => [p.id, p]));
/** @param {any} atlas @param {string} title */ const at = (atlas, title) => atlas.places[atlas.at.get(topicKey(title))];
/** the field a page went in, by name @param {any} atlas @param {string} title */ const fieldAt = (atlas, title) => FIELDS[at(atlas, title).field].name;

/** Clusters of pages that link one another, each cluster in a field of its own, and, all of them, one topic nobody has read. @param {number} groups @param {number} each */
function islands(groups, each) {
  const out = []; for (let i = 0; i < each; i++) for (let g = 0; g < groups; g++) { const near = Array.from({ length: each }, (_, k) => `G${g} T${k}`).filter((_, k) => k !== i && k % 2 === i % 2 || k === i - 1); out.push(page(`G${g} T${i}`, [...near, `Ahead of G${g}`, ...(i === 0 ? ['Between them all'] : [])], out.length + 1, { shelf: `${FIELDS[g].name}: subject ${g}` })); }
  return out;
}

test('a place for every topic read, its ties, and what it leads to', () => {
  const a = page('Volcanoes', ['Pompeii', 'Magma', 'Diamonds'], 3), b = page('Pompeii', ['Volcanoes', 'Vesuvius', 'Magma'], 5);
  const story = page('Volcanoes', [], 9, { req: { lens: 'story' } }), failed = page('Atlantis', [], 7, { status: 'error' });
  const A = buildAtlas(byId([a, b, story, failed]), [{ steps: [[a.id, 1, null, 'start'], [b.id, 2, a.id, 'link']] }], { current: b.id });
  assert.deepEqual(A.places.map(p => p.key), ['volcanoes', 'pompeii'], 'one place a topic, in any voice, in the order they were read; a page that never came through is not in your world');
  assert.equal(at(A, 'Volcanoes').pid, story.id, 'a topic opens at its latest page'); assert.ok(at(A, 'Pompeii').cur);
  assert.equal(A.ties.length, 1); assert.ok(A.ties[0].link && A.ties[0].went, 'the way you went is on the link you used');
  assert.deepEqual([...A.ahead.keys()].sort(), ['diamonds', 'magma', 'vesuvius']); assert.deepEqual([A.ahead.get('magma')?.from, A.ahead.get('magma')?.hook], [[0, 1], 'Magma hook']);
  assert.equal(buildAtlas(byId([a, b]), [], { max: 1 }).places[0].key, 'pompeii', 'with too many, the latest read');
  const stars = buildAtlas(byId([page('Neutron stars', ['Mars']), page('Supernovas', ['Neutron star', 'Supernova', 'Mars'], 2)]), []); assert.deepEqual([stars.ties.length, [...stars.ahead.keys()]], [1, ['mars']], 'one of a thing is the several already read, and a page is no way on from itself');
});

test('a page goes in the field it says, or where what it is tied to is, or by its kind', () => {
  const said = page('Octopuses', ['Coral reefs'], 1, { shelf: 'Living things: sea creatures' }), tied = page('Coral reefs', ['Octopuses'], 2), alone = page('Byzantium', [], 3, { kind: 'place' }), odd = page('Umami', [], 4, { shelf: '-', kind: 'nothing' });
  const A = buildAtlas(byId([said, tied, alone, odd]), []); assert.deepEqual(['Octopuses', 'Coral reefs', 'Byzantium', 'Umami'].map(t => fieldAt(A, t)), ['Living things', 'Living things', 'Places', 'Ideas and beliefs']); assert.equal(at(A, 'Octopuses').subject, 'sea creatures');
  assert.deepEqual(A.fields.map(f => f.length).filter(Boolean), [1, 1, 2]); assert.equal(A.fields.length, FIELDS.length, 'a field for each, dark or not');
  assert.equal(fieldAt(buildAtlas(byId([alone]), [], { ready: new Map([['byzantium', fieldOf('History')]]) }), 'Byzantium'), 'History', 'a page kept ready has a field before it says so itself');
  const again = page('Byzantium', [], 9, { req: { lens: 'story' }, shelf: 'History: empires' }), told = page('Byzantium', [], 3, { shelf: 'Places: cities' }); assert.equal(fieldAt(buildAtlas(byId([told, again]), []), 'Byzantium'), 'History', 'read in two voices, it goes by the latest');
  assert.equal(fieldAt(buildAtlas(byId([told, { ...again, shelf: '' }]), []), 'Byzantium'), 'Places', 'or by the one that says');
});

test('a subject shows once three pages share it, however each of them says it', () => {
  const list = (/** @type {string[]} */ of) => buildAtlas(byId(of.map((s, i) => page(`T${i}`, [], i + 1, { shelf: `Body and mind: ${s}` }))), []), f = fieldOf('Body and mind');
  assert.deepEqual(subjectsOf(list(['sleep', 'sleep', 'memory']), f), []); assert.deepEqual(subjectsOf(list(['the senses', 'sleep', 'senses', 'memory', 'the senses', 'sleep']), f), [{ name: 'the senses', places: [0, 2, 4] }]);
  assert.deepEqual(subjectsOf(list(['sleep', 'feelings', 'sleep', 'feelings', 'sleep', 'feelings', 'feelings']), f).map(s => s.name), ['feelings', 'sleep'], 'the largest first'); assert.equal(subjectKey('Films'), subjectKey('the film'));
});

test('where pages meet: the topics several lead to, first of all those between two fields', () => {
  const A = buildAtlas(byId(islands(3, 5)), []), met = meetings(A); assert.deepEqual([met[0].title, met[0].fields.length], ['Between them all', 3], 'three pages, but in three fields');
  assert.ok(meetings(A, { field: 0, count: 9 }).length && meetings(A, { field: 0, count: 9 }).every(u => u.fields.includes(0))); const i = A.at.get('g0 t0') ?? -1, p = islands(3, 5).find(x => x.title === 'G0 T0'); assert.deepEqual(leadsOf(A, i, p.links).map(u => u.title), ['Ahead of G0', 'Between them all']);
});

test('two pages nothing joins are from different fields, with no way between those, and change with the day', () => {
  const A = buildAtlas(byId(islands(4, 4)), []), seen = new Set(); for (let day = 0; day < 12; day++) { const two = unjoined(A, day); assert.ok(two); const [a, b] = two.map(i => A.places[i]); assert.notEqual(a.field, b.field); seen.add(`${a.key}|${b.key}`); } assert.ok(seen.size > 3);
  const joined = buildAtlas(byId([...islands(2, 3), page('G0 T0 and G1 T0', [], 90, { req: { bridge: ['G0 T0', 'G1 T0'] }, shelf: `${FIELDS[0].name}: x` })]), []); assert.equal(unjoined(joined), null, 'a page that connects two joins their fields');
});

test('a connecting page is tied to its pair; an empty world, and a world of one', () => {
  const pair = page('Tulip mania and Radiocarbon dating', [], 3, { req: { bridge: ['Tulip mania', 'Radiocarbon dating'] } }); assert.equal(placeKeyOf(pair), 'c:radiocarbon dating|tulip mania'); assert.equal(buildAtlas(byId([page('Tulip mania', [], 1), page('Radiocarbon dating', [], 2), pair]), []).ties.length, 2);
  const none = buildAtlas({}, []); assert.deepEqual([none.places.length, meetings(none).length, unjoined(none), none.fields.flat().length], [0, 0, null, 0]); const one = buildAtlas(byId([page('Umami', ['Glutamate'])]), []); assert.deepEqual([one.places.length, unjoined(one)], [1, null]);
});

/* ---------- filing ---------- */
test('a filing names a field there is, and its subject is a word or few of its own', () => {
  assert.deepEqual(readShelf('Living things: fungi'), { field: fieldOf('Living things'), subject: 'fungi' }); assert.deepEqual(readShelf('Space'), { field: 0, subject: '' }); assert.equal(readShelf('History: ancient Egypt')?.subject, 'ancient Egypt', 'a name in it keeps its capital');
  for (const bad of ['', null, '-', 'Animals: cats', 'What it is: a mould', '7']) assert.equal(readShelf(bad), null, String(bad)); for (const loose of ['Space: space', 'Space: stars, planets', 'Space: stars? no', 'Space: what happens to the very largest stars']) assert.equal(readShelf(loose)?.subject, '', loose);
  assert.equal(shelfLine('living things: Sea creatures.'), 'Living things: sea creatures'); assert.equal(shelfLine('Nowhere: x'), '');
});

test('the light writer’s answer: a form for one page, a line each for several', () => {
  assert.equal(filedAs('What it is: a mould\nField: Living things\nSubject: fungi'), 'Living things: fungi'); assert.equal(filedAs('Field: Living things'), 'Living things'); assert.equal(filedAs('I can’t say.'), '');
  const say = filed(3); assert.equal(say('1. a mould > Living things: fungi'), '{"n":1,"at":"Living things: fungi"}\n'); assert.equal(say('3. Space: stars'), '{"n":3,"at":"Space: stars"}\n'); for (const bad of ['1. Space: stars', '4. Space: stars', '2. Nowhere: at all', 'Here they are:', '', null]) assert.equal(say(bad), '', String(bad));
  const one = filed(1); assert.equal(one('Field: Culture') + one('Subject: music') + one(null), '{"n":1,"at":"Culture: music"}\n'); const cut = filed(1); assert.equal(cut('Field: Culture') + cut(null), '{"n":1,"at":"Culture"}\n', 'cut short, the field is enough');
});

test('pages read before are filed by title and first line alone, and the logs hold neither', async () => {
  const c = client(), ok = await c.call({ task: 'shelves', input: { pages: [{ title: 'Anglerfish', deck: 'A lamp in the dark.', text: 'x' }, { title: 'Enigma machine', deck: '' }] } }); assert.equal(ok.status, 200);
  const said = ok.text.trim().split('\n').map(l => JSON.parse(l)); assert.deepEqual(said.map(x => x.n), [1, 2]); assert.ok(said.every(x => readShelf(x.at))); assert.ok(!/Anglerfish|lamp/.test(JSON.stringify(c.logs)));
  for (const pages of [[], 'x', [{ deck: 'no title' }]]) assert.equal((await c.call({ task: 'shelves', input: { pages } })).status, 400);
});

test('a page’s last line says where it belongs, and a reader never sees it, whole or half come', () => {
  const text = '# Slime moulds :: creature\n> One cell, no brain.\n---\nA slime mould solves a maze.\n\n===\n- [[Fungi]] :: Close, but not kin :: creature\n???\nHow does it remember?\n&&&\n[[Fungi]] :: They are nearer to us\n@@@ Living things: fungi\n', A = parseArticle(text, false);
  assert.equal(A.shelf, 'Living things: fungi'); const plain = parseArticle(text.replace(/@@@.*\n/, ''), false); for (const k of /** @type {const} */ (['blocks', 'questions', 'cards', 'gloss'])) assert.deepEqual(/** @type {any} */ (A)[k], /** @type {any} */ (plain)[k], k);
  for (let n = text.indexOf('@@@'); n < text.length; n++) assert.ok(!JSON.stringify({ ...parseArticle(text.slice(0, n), true), shelf: '' }).includes('@@'), `at ${n}`);
});

test('every page kept ready says where it belongs, and every field has one to start with', async () => {
  const known = await knownPages(), by = new Map(known.map(p => [p.key, readShelf(parseArticle(p.text, false).shelf)])); for (const p of known) assert.ok(by.get(p.key)?.subject, p.title);
  const ready = new Set(DOORS.map(d => by.get(topicKey(d.t))?.field)); assert.deepEqual(FIELDS.filter((_, i) => !ready.has(i)).map(f => f.name), []); assert.ok(FRONT.length);
});
