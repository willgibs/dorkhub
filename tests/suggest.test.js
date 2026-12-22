// What the composer suggests: the lists the build ships (lib/topics), and the search over them (src/shared/suggest.js).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gzipSync } from 'node:zlib';
import { topicFiles } from '../scripts/build.mjs';
import { DOORS } from '../lib/front.js';
import { KIND_GROUPS, KIND_LETTERS, shelfFrom, shelfOf, suggest } from '../src/shared/suggest.js';
import { topicKey } from '../src/shared/world.js';

const lines = (/** @type {string} */ f) => readFileSync(new URL(`../lib/topics/${f}`, import.meta.url), 'utf8').split('\n').filter(l => l && l[0] !== '#');
const files = Object.fromEntries(topicFiles().map(f => [f.name, f])), ready = shelfOf(DOORS.map(d => ({ t: d.t, k: d.k, ready: true })));
const shelves = [ready, shelfFrom(files.own.text, { own: true }), shelfFrom(files.first.text), shelfFrom(files.rest.text)];
const said = (/** @type {string} */ typed, n = 6) => suggest(typed, shelves, n).list.map(x => x.t);

test('every topic has a kind and a name, and ours are there once each', () => {
  const ours = lines('curious.txt'), theirs = lines('topics.txt'); assert.ok(ours.length > 450 && theirs.length > 40000);
  for (const l of ours) assert.ok(KIND_GROUPS.includes(l.split(' ')[0]) && l.split(' ').slice(1).join(' ').length > 2 && l.trim() === l, l);
  for (const l of theirs) assert.ok(KIND_LETTERS[l[0]] && l[1] === ' ' && l.length > 2 && l.length <= 62 && !/[<>]|&\w+;/.test(l), l);
  assert.equal(new Set(ours.map(l => topicKey(l.slice(l.indexOf(' '))))).size, ours.length);
});
test('what nobody should be nudged towards is not in the lists', () => {
  for (const l of [...lines('curious.txt'), ...lines('topics.txt')]) assert.ok(!/\b(porn\w*|suicide|self-harm|rape|incest|pedophil\w*)\b|^. (list|outline|timeline) of /i.test(l), l);
});
test('the first lists are light enough to be there by the second letter', () => {
  const sent = (/** @type {string} */ name) => gzipSync(files[name].text).length / 1024;
  assert.ok(sent('own') + sent('first') < 80, `${(sent('own') + sent('first')).toFixed(0)} KB`); assert.ok(sent('rest') < 340, `${sent('rest').toFixed(0)} KB`);
  for (const f of Object.values(files)) assert.match(f.path, /^\/assets\/topics-\w+-[0-9a-f]{8}\.txt$/);
});
test('a page that is ready comes first, under its own name, however it is typed', () => {
  for (const typed of ['vol', 'volcano', 'Volcanoes', 'VOLC']) assert.equal(said(typed)[0], 'Volcanoes', typed);
  assert.equal(said('octopus')[0], 'Octopuses'); assert.ok(!said('octopus').includes('Octopus')); assert.equal(said('war emu')[0], 'The Great Emu War');
});
test('it finds surnames, short names, accents and slips of the hand', () => {
  assert.equal(said('einst')[0], 'Albert Einstein'); assert.equal(said('einstien')[0], 'Albert Einstein'); assert.equal(said('ww2')[0], 'World War II');
  assert.equal(said('ai')[0], 'Artificial intelligence'); assert.ok(said('dinosor').includes('Dinosaur')); assert.ok(said('deja vu').some(t => /déjà vu/.test(t)));
});
test('one of several of a name says which, and a question of ours is among them where there is one', () => {
  const m = suggest('mercury', shelves).list; assert.deepEqual(m.slice(0, 2).map(x => [x.t, x.s]).sort(), [['Mercury', 'element'], ['Mercury', 'planet']]);
  assert.ok(m.some(x => x.own && /Mercury\?$/.test(x.t))); assert.ok(said('why').every(t => t.startsWith('Why')));
});
test('what is typed in full is known, but offered only if its page is there to open', () => {
  const { list, said: it } = suggest('Black', shelves); assert.equal(it?.t, 'Black'); assert.ok(!list.some(x => x.t === 'Black') && list.length === 6 && list.some(x => x.own));
  const v = suggest('volcanoes', shelves); assert.equal(v.said?.t, 'Volcanoes'); assert.equal(v.list[0].t, 'Volcanoes');
});
test('nothing typed, or nothing like it, offers nothing', () => { assert.deepEqual(said(''), []); assert.deepEqual(said('  ?'), []); assert.deepEqual(said('zzzzqx'), []); });
test('what the reader has read is offered as read, once', () => {
  const mine = suggest('volc', [shelfOf([{ t: 'Volcanoes', k: 'phenomenon', read: true }]), ...shelves]).list; assert.equal(mine.filter(x => x.t === 'Volcanoes').length, 1); assert.ok(mine[0].read);
});
