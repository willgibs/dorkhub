// The tools around a page: what they read, and what of their writer's answer a reader is sent.
import test from 'node:test';
import assert from 'node:assert/strict';
import { simulateReadableStream } from 'ai';
import { MockLanguageModelV4 } from 'ai/test';
import { claims, heldBy, kept, sentencesOf, sides } from '../lib/evidence.js';
import { TASKS } from '../lib/prompts.js';
import { jsonLines, parseArticle, plain, typeset } from '../src/shared/article.js';
import { client } from './helpers.js';

const usage = { inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 }, outputTokens: { total: 1, text: 1, reasoning: 0 } };
/** a writer that says `text` a few letters at a time, and keeps what it was asked @param {string} text @param {any[]} [asked] */
const says = (text, asked = []) => ({
  id: 'anthropic/claude-sonnet-5.5', byok: null, via: /** @type {const} */ ('anthropic'),
  model: new MockLanguageModelV4({ doStream: async o => { asked.push(JSON.stringify(o.prompt)); return { stream: simulateReadableStream({ chunks: [{ type: 'stream-start', warnings: [] }, { type: 'text-start', id: 't' }, ...(text.match(/[^]{1,7}/g) || []).map(delta => ({ type: /** @type {const} */ ('text-delta'), id: 't', delta })), { type: 'text-end', id: 't' }, { type: 'finish', usage, finishReason: { unified: 'stop', raw: 'end_turn' } }] }) }; } }),
});
/** @param {{ title: string, text: string }[]} articles */
const has = articles => ({ readFor: async () => articles });

const PAGE = 'Franklin died on 16 April 1958, and the fair opened the next day. Dr. J. D. Bernal called her photographs beautiful. She was 37. Weeks earlier Max Perutz had passed on a report with her measurements in it.';
const WIKI = [{ title: 'Rosalind Franklin', text: 'Career: The fair, with her model in it, opened on 17 April 1958. Max Perutz gave Crick the report in the middle of February 1953.' }];

test('a sentence ends where a reader would say it does', () => {
  assert.deepEqual(sentencesOf(PAGE).map(s => s.slice(0, 12)), ['Franklin die', 'Dr. J. D. Be', 'She was 37.', 'Weeks earlie']);
  assert.deepEqual(sentencesOf('He said “no.” Then he left. It cost $1.5 million. 14 people came'), ['He said “no.”', 'Then he left.', 'It cost $1.5 million.', '14 people came']);
});

test('the check shows only words the page and Wikipedia have, each claim once, and few of what agrees', () => {
  const both = sides(PAGE, WIKI); assert.equal(both.theirs[0].s, 'The fair, with her model in it, opened on 17 April 1958.', 'without the section it is from');
  const say = claims(both), line = (/** @type {string} */ l) => JSON.parse(say(l) || 'null');
  assert.deepEqual(line('1 w1: opened next day / opened 17 April ='), { quote: 'Franklin died on 16 April 1958, and the fair opened the next day.', rating: 'same', evidence: both.theirs[0].s, from: 'Rosalind Franklin' });
  assert.equal(line('1 w2: said again / again x'), null); assert.equal(line('9 w1: no such sentence / x ='), null); assert.equal(line('3 w9: nor such evidence / x ='), null); assert.equal(line('Here are the ten:'), null);
  assert.equal(line('3 w2: weeks before January / mid-February x').rating, 'differs'); assert.deepEqual([line('2: called beautiful / not said ?').evidence], ['']);
  const many = claims(sides(Array.from({ length: 9 }, (_, i) => `This is sentence number ${i} of a page that has nine of them.`).join(' '), WIKI));
  assert.equal(Array.from({ length: 9 }, (_, i) => many(`${i + 1} w1: a / a =`)).filter(Boolean).length, 4); assert.deepEqual(JSON.parse(many(null)), { tally: { same: 9, differs: 0, silent: 0 } }, 'and all of them counted');
});

test('a check goes to the reader as lines of claims, and one with nothing to hold a page to costs nothing', async () => {
  /** @type {any[]} */ const asked = [], ask = { task: 'doubt', input: { title: 'Rosalind Franklin', page: PAGE } };
  const r = await client({ writer: says('1 w1: next day / 17 April =\n3 w2: weeks before / mid-February x\n2: beautiful / not said ?', asked), wiki: has(WIKI) }).call(ask);
  assert.equal(r.status, 200); assert.deepEqual(jsonLines(r.text, true).map(c => c.rating || c.tally), ['same', 'differs', 'silent', { same: 1, differs: 1, silent: 1 }]); assert.match(asked[0], /w2\. Max Perutz gave Crick/);
  const none = await client({ writer: says('1 ?'), wiki: has([]) }).call(ask);
  assert.equal(none.status, 422); assert.deepEqual(none.json(), { error: 'no_source' }); assert.equal(none.headers.get('x-dh-trial'), 'pages=10; extras=50');
});

test('a recap keeps from each page only what the page says, under its own name', async () => {
  const honey = 'Honey was found in the tomb of Tutankhamun, 3,000 years old and still good to eat. Nothing lives in something so dry. Étienne Leblanc weighed 1.5 kilograms of it.';
  for (const s of ['Honey from Tutankhamun’s tomb was still good to eat after 3000 years, because nothing lives in something so dry.', 'Étienne Leblanc weighed 1.5 kilograms of honey from the tomb.', 'On Earth nothing lives in something as dry as honey.']) assert.ok(heldBy(s, honey), s);
  for (const s of ['Honey found in the tomb of Tutankhamun was 5,000 years old and good to eat.', 'Honey found in the tomb by Howard Carter was still good to eat.', 'Leblanc weighed 5 kilograms of the honey found.', 'Sharks can smell blood across whole oceans, then vanish without ever attacking anybody.']) assert.ok(!heldBy(s, honey), s);
  const pages = [{ title: 'Honey', text: honey }, { title: 'Sharks', text: 'Sharks are older than trees, by some fifty million years.' }];
  /* the name says whose it is, where the number is wrong; one that is no page's, another's or said twice is left out */
  const say = kept(pages); assert.deepEqual(JSON.parse(say('1. Sharks :: Sharks are older than trees, by fifty million years.')), { n: 2, line: 'Sharks are older than trees, by fifty million years.' });
  for (const l of ['2. Sharks :: Sharks are older than trees.', '1. Honey :: Sharks are older than trees, by some fifty million years.', '3. Moss :: Moss has no roots.', 'Here are the lines:', '', null]) assert.equal(say(l), '');
  const r = await client({ writer: says('1. Honey :: Honey from a tomb was still good to eat after 3,000 years.\n2. Sharks :: Sharks were older than trees, says Darwin.') }).call({ task: 'recap', input: { pages } });
  assert.deepEqual(jsonLines(r.text, true), [{ n: 1, line: 'Honey from a tomb was still good to eat after 3,000 years.' }]);
});

test('a peek is told from its article, in one paragraph without a word to itself', async () => {
  /** @type {any[]} */ const asked = []; const text = 'The encyclopedia has no case of this, so I’ll use what it does document.\n\nA triad is a secret society.\n\nThe encyclopedia says little else. Its members swore [[oaths|Oath]].';
  const r = await client({ writer: says(text, asked), wiki: has(WIKI) }).call({ task: 'peek', input: { title: 'Kowloon', passage: 'p', target: 'Triad' } });
  assert.equal(r.text.trim(), 'A triad is a secret society. Its members swore [[oaths|Oath]].'); assert.match(asked[0], /middle of February 1953/);
  /* two articles are told apart, and without one it is told to leave out what it isn't sure of */
  const input = TASKS.unfold.input({ title: 'A', paragraph: 'p', mode: 'deeper', links: ['B', 'C', 'D', 'E'] }); assert.deepEqual(input.links, ['B', 'C', 'D']);
  assert.match(TASKS.unfold.prompt(input, [...WIKI, { title: 'B', text: 'b' }]), /On Rosalind Franklin: [^]*On B: b/); assert.match(TASKS.unfold.prompt(input, []), /you are not sure of/);
});

test('a list is read as far as it has come', () => {
  assert.deepEqual(jsonLines('{"a":1}\n{"a":2}\n{"a":'), [{ a: 1 }, { a: 2 }]); assert.deepEqual(jsonLines('{"a":1}\n{"a":2}'), [{ a: 1 }]); assert.deepEqual(jsonLines('{"a":1}\n{"a":2}', true), [{ a: 1 }, { a: 2 }]);
  assert.deepEqual(jsonLines('Here they are:\n[{"a":1},\n{"a":2}]', true), [{ a: 1 }, { a: 2 }], 'one array, a line each'); assert.deepEqual(jsonLines('[{"a":1,\n"b":2}]', true), [{ a: 1, b: 2 }]); assert.deepEqual(jsonLines('Sorry, no.', true), []);
});

test('type is set as a printer sets it, and a link keeps its topic as it was sent', () => {
  for (const [raw, set] of [
    ['"Yes," she said, "it\'s his."', '“Yes,” she said, “it’s his.”'], ["the '90s and rock 'n' roll", 'the ’90s and rock ‘n’ roll'], ["*Beagle*'s crew (\"the ship\")", '*Beagle*’s crew (“the ship”)'],
    ['about 10^23 keys, 5 m^2, 10^-9 s', 'about 10²³ keys, 5 m², 10⁻⁹ s'], ["[[Howlin' Wolf]]'s \"[[Moanin'|Moanin' at Midnight]]\"", "[[Howlin' Wolf]]’s “[[Moanin'|Moanin' at Midnight]]”"],
  ]) assert.equal(typeset(raw), set);
  assert.equal(plain("[[Moanin'|Moanin' at Midnight]]"), 'Moanin’');
  /* nothing shown changes as more comes */
  const start = '# Squid :: creature\n> Deck\n---\n', line = "It's \"the kraken\", 'some' say: 10^23 of *them*, since the '90s."; let was = '';
  for (let n = 1; n <= line.length; n++) { const t = parseArticle(start + line.slice(0, n), true).blocks.map(b => plain(b.s)).join(''); assert.ok(t.startsWith(was), `"${was}" became "${t}"`); was = t; }
  assert.equal(parseArticle(start + line, false).blocks[0].s, 'It’s “the kraken”, ‘some’ say: 10²³ of *them*, since the ’90s.');
});
