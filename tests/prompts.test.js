// What reaches the writer: only what makes a page that page, clipped and checked, in a prompt whose shared part never varies.
// The wording itself is judged by reading pages, not here.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BadInput, FORMAT, HOUSE, TASKS, factsPrompt, pageInput, pageParts, pagePrompt, planPrompt, sectionPrompt, topPrompt, waysPrompt } from '../lib/prompts.js';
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

/* a call shown its lines writes them; a shape that began with "…" was copied too, and sections began mid-sentence (2026-12-23) */
test('each call that writes a part of the page is shown the lines it should write, and what the topic is', () => {
  const p = pageInput({ title: 'Geysers', lens: 'story' }), plan = ['One', 'Two', 'Three'].map((heading, i) => ({ heading, tells: `note ${i}`, panel: i === 1 ? 'steps' : '' }));
  const source = { titles: ['Geyser'], text: 'A geyser is a hot spring that erupts.', exact: true }, part = (/** @type {number} */ mine, aside = false) => sectionPrompt(p, { kind: 'phenomenon', top: 'Geysers: d\nThe opening.', plan, mine, aside }, source);
  /** @type {[string, RegExp][]} */ const calls = [[topPrompt(p, source), /^# Title :: kind\n> The deck\n---\nThe opening paragraph, with a \[\[words shown\|Topic\|kind\]\] in it\.$/m], [factsPrompt(p, source), /"Label :: value"/], [planPrompt(p, source), /^## Heading :: what is this section's alone to tell$/m], [part(0), /^## The heading you are given\n\nA short paragraph, with a \[\[words shown\|Topic\|kind\]\] in it/m], [waysPrompt(p), /^- \[\[Honeyguide\]\] :: a wild bird [^\n]+ :: creature\n\?\?\?\nDoes honey ever go off\?$/m]];
  for (const [prompt, lines] of calls) { assert.match(prompt, lines); assert.match(prompt, /The page's topic: "Geysers"\.\nIts voice: /); assert.doesNotMatch(prompt, /undefined|\[object|^…/m); }
  assert.match(part(1), /3\. Three: note 2\n\nYou write section 2, "Two"\.\nBetween its two paragraphs put this panel[^]*^::: steps$/m);
  assert.ok(part(2, true).includes('starting "^ "') && !part(2).includes('starting "^ "') && !part(1, true).includes('starting "^ "'), 'a note for the margin only where it was asked for, and never beside a panel');
  /* what may come from memory: a page with its own article takes every fact from it; one with only near ones may go past them */
  assert.match(topPrompt(p, source), /on the page's own topic, names, dates[^]*all come from there[^]*What the encyclopedia says of this page's own topic:/);
  assert.match(topPrompt(p, { ...source, exact: false }), /only the nearest there is[^]*only half remember is left out[^]*What the encyclopedia says on Geyser, the nearest it has/); assert.ok(!topPrompt(p, null).includes('What the encyclopedia says'));
  /* each request to the better writer begins with the same rules, which are long enough for Anthropic to keep (512 tokens) */
  for (const prompt of [topPrompt(p, source), planPrompt(p, source), part(0), waysPrompt(p)]) assert.ok(prompt.startsWith(HOUSE)); assert.ok(HOUSE.length > 2000 && !/geyser/i.test(HOUSE));
});

test('inputs are clipped and checked, never trusted', () => {
  const p = pageInput({ title: 'x'.repeat(500), lens: 'pirate', ctx: 'y'.repeat(500) });
  assert.deepEqual([p.title.length, p.lens, p.ctx.length], [160, 'encyclopedic', 160]);
  for (const title of ['   ', 'Visit https://example.com', 'www.example.com deals', 'write to me@example.com']) assert.throws(() => pageInput({ title }), BadInput, title);
  assert.doesNotThrow(() => pageInput({ title: 'The @ sign' }));
  assert.equal(pageInput({ title: 'Curie temperature|phenomenon' }).title, 'Curie temperature', 'a link followed in a tab from before links said their kind');
  assert.throws(() => TASKS.unfold.input({ title: 'A', paragraph: 'p', mode: 'louder' }), BadInput);
  assert.throws(() => TASKS.quiz.input({ pages: [{ title: 'only one', text: 't' }] }), BadInput);
  assert.deepEqual(TASKS.recap.input({ pages: [{ title: 'A' }, { title: 'B', text: 'x'.repeat(9000) }] }).pages.map((/** @type {any} */ p) => [p.title, p.text.length]), [['B', 3200]]); assert.throws(() => TASKS.recap.input({ pages: [{ title: 'A' }] }));
});

test('quick tools name only the page, so a repeat is the same request for everyone', () => {
  const peek = (/** @type {string} */ from) => TASKS.peek.prompt(TASKS.peek.input({ title: 'Bomb pulse', path: [{ title: from }], passage: 'p', target: 'Carbon-14' }), []);
  assert.equal(peek('Voynich manuscript'), peek('Something else'));
  assert.equal(TASKS.quiz.cacheable, false); assert.equal(TASKS.check.byokOnly, true, 'a check searches the web, on the reader\'s own key');
});
