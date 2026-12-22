// What reaches the writer: only what makes a page that page, clipped and checked, in a prompt whose shared part never varies.
// The wording itself is judged by reading pages, not here.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BadInput, FORMAT, TASKS, bodyParts, headParts, pageInput, pageParts, pagePrompt, hooksParts, nextParts, planParts } from '../lib/prompts.js';
import { PANELS } from '../src/shared/article.js';

const page = (/** @type {Record<string, unknown>} */ o) => pagePrompt(pageInput({ title: 'Tardigrades', ...o }));

test('a page is written for its topic, and nothing about the reader is ever part of it', () => {
  assert.deepEqual(pageInput({ title: 'Lewis gun', depth: 3, path: [{ title: 'X' }], ratings: [1] }), { title: 'Lewis gun', lens: 'encyclopedic', q: false, ctx: '', bridge: null });
  assert.match(page({}), /Write the page on: "Tardigrades"\.[^]*The title is this topic's name, "Tardigrades"[^]*Voice: Encyclopedic/);
  assert.match(page({ lens: 'story' }), /Voice: Storyteller/);
});

test('questions, pairs and names with a sense each say so', () => {
  for (const title of ['Why is ice slippery?', 'why is ice slippery']) assert.match(page({ title }), /The reader asked: ".+"\. Answer it inside the page\.[^]*short, topic-style title/);
  assert.match(page({ title: 'x', bridge: ['Radiocarbon dating', 'Tulip mania'] }), /how "Radiocarbon dating" connects to "Tulip mania"[^]*short, topic-style title/);
  assert.match(page({ title: 'Mercury', ctx: 'Planets of the solar system' }), /while reading the page on "Planets of the solar system"/);
});

/* the shared part is what the prompt cache keeps, so one byte that varies by topic makes every page cost full price */
test('every topic, voice and question shares one cached part, long enough to be cached', () => {
  const shared = pageParts(pageInput({ title: 'Tardigrades' })).fixed; assert.ok(shared.length > 512 * 4 * 3, `${shared.length} characters`);
  for (const raw of [{ title: 'Black holes', lens: 'nerd' }, { title: 'Why is ice slippery?' }, { title: 'Mercury', ctx: 'Planets', lens: 'kid' }, { title: 'A and B', bridge: ['A', 'B'] }]) {
    const p = pageInput(raw), { fixed, request } = pageParts(p); assert.equal(fixed, shared, raw.title); assert.equal(fixed + request, pagePrompt(p));
  }
});

test('the format asks for the sections and panels the parser reads', () => {
  const at = ['!!!', '+++', '---', '===', '???', '&&&'].map(m => FORMAT.indexOf(`\n${m}\n`));
  assert.ok(at.every((x, i) => x > 0 && (!i || x > at[i - 1])), `in the order they are read: ${at}`);
  for (const t of PANELS) assert.match(FORMAT, new RegExp(`^::: ${t}\\b`, 'm'), t);
});

/* a call shown its lines writes them: the body's asked for headings in words alone, and 23 of 24 live pages had none (2026-12-22) */
test('each call that writes a part of the page is shown the lines it should write', () => {
  const p = pageInput({ title: 'Geysers' }), f = { title: 'Geysers', kind: 'phenomenon', deck: 'd', facts: [], links: [] };
  /** @type {[{ fixed: string }, RegExp][]} */ const calls = [[headParts(p), /^# Title :: kind\n> deck\n!!!\n(?:Label :: value\n){3}---\nOpening paragraph$/m], [planParts(p), /^\[\[Topic\]\] :: kind$/m], [bodyParts(p, f, 'o', []), /^## …\n\n… \[\[Topic\]\] … \[\[the words shown\|Topic\]\] …\n/m], [nextParts('Geysers', f, 'o', []), /^===\n- \[\[Topic\]\] :: kind\n\?\?\?\n/m], [hooksParts('Geysers', f, []), /"\[\[Topic\]\] :: hook"/]];
  for (const [call, lines] of calls) assert.match(call.fixed, lines);
});

test('inputs are clipped and checked, never trusted', () => {
  const p = pageInput({ title: 'x'.repeat(500), lens: 'pirate', ctx: 'y'.repeat(500) });
  assert.deepEqual([p.title.length, p.lens, p.ctx.length], [160, 'encyclopedic', 160]);
  for (const title of ['   ', 'Visit https://example.com', 'www.example.com deals', 'write to me@example.com']) assert.throws(() => pageInput({ title }), BadInput, title);
  assert.doesNotThrow(() => pageInput({ title: 'The @ sign' }));
  assert.throws(() => TASKS.unfold.input({ title: 'A', paragraph: 'p', mode: 'louder' }), BadInput);
  assert.throws(() => TASKS.quiz.input({ pages: [{ title: 'only one', text: 't' }] }), BadInput);
  assert.equal(TASKS.recap.input({ pages: [{ title: 'A' }, { title: 'B', text: 'x'.repeat(900) }] }).pages[1].text.length, 420);
});

test('quick tools name only the page, so a repeat is the same request for everyone', () => {
  const peek = (/** @type {string} */ from) => TASKS.peek.prompt(TASKS.peek.input({ title: 'Bomb pulse', path: [{ title: from }], passage: 'p', target: 'Carbon-14' }));
  assert.equal(peek('Voynich manuscript'), peek('Something else'));
  assert.doesNotMatch(TASKS.around.prompt(TASKS.around.input({ title: 'Grid cells', read: ['Hippocampus'] })), /Hippocampus/);
  assert.equal(TASKS.quiz.cacheable, false); assert.equal(TASKS.check.byokOnly, true, 'a check searches the web, on the reader\'s own key');
});
