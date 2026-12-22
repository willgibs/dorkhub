// Pages written ahead of time: served free for their topic, complete, and asked for the way production asks.
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { test } from 'node:test';
import { createAnthropic } from '@ai-sdk/anthropic';
import { streamText } from 'ai';
import { cachedPrompt, writerSettings } from '../lib/ai.js';
import { CARDS, DOORS, FRONT, THREADS } from '../lib/front.js';
import { TASKS, pageInput, pageParts, pagePrompt } from '../lib/prompts.js';
import { seedOf } from '../lib/seeds.js';
import { SEED_MODEL, batchCost, readResult, seedProblems, seedPrompt, seedRequest, threadsOf } from '../scripts/seeds.mjs';
import { directId } from '../src/shared/models.js';
import { asksQuestion, topicKey } from '../src/shared/world.js';
import { KEY, client, pageBody } from './helpers.js';

const FIX = new URL('./seeds-fixture/', import.meta.url), REAL = new URL('../lib/seeds/', import.meta.url);
const page = (/** @type {Record<string, unknown>} */ o) => pageInput({ title: 'The Great Emu War', ...o });

test('a page written ahead is served for its topic in the default voice, and for nothing else', async () => {
  for (const [title, has] of /** @type {[string, RegExp][]} */ ([['The Great Emu War', /A door page/], ['the great emu war', /A door page/], ['Lewis gun', /A child page/], ['How many emus did the army kill?', /A question child/], ['Why is ice slippery?', /A question door/]])) assert.match(await seedOf(page({ title }), FIX) || '', has, title);
  for (const [why, p] of /** @type {[string, any][]} */ ([
    ['another voice', page({ lens: 'story' })], ['not one of ours', page({ title: 'Tulip mania' })], ['a topic asked as a question', page({ title: 'Lewis gun', q: true })],
    ['a question asked for as a plain topic', { ...page({ title: 'Why is ice slippery?' }), q: false }], ['a connecting page', page({ title: 'x', bridge: ['Lewis gun', 'Tulip mania'] })],
    ['a name chosen inside another page, which may mean something else there', page({ title: 'Lewis gun', ctx: 'Firearms of the 1910s' })],
  ])) assert.equal(await seedOf(p, FIX), null, why);
});

test('the endpoint serves one free, to keys too and while the trial is paused, but never as a rewrite', async () => {
  const c = client({ env: { DH_TRIAL_OFF: '1' }, seeds: FIX }), body = pageBody('The Great Emu War');
  const r = await c.call(body);
  assert.deepEqual([r.status, r.headers.get('x-dh-cache'), r.headers.get('set-cookie')], [200, 'seed', null]); assert.match(r.text, /A door page/);
  assert.deepEqual(c.logs.at(-1), { evt: 'write', task: 'page', seed: true }, 'the log never names the page');
  assert.equal((await c.call(body, KEY)).headers.get('x-dh-cache'), 'seed');
  assert.equal((await c.call({ ...body, cachedOnly: true })).headers.get('x-dh-cache'), 'seed');
  assert.equal((await c.call({ ...body, fresh: true })).status, 503, 'a rewrite is a live page, and live pages are paused');
});

test('every page written ahead is there, whole, under its topic, and keeps what the front page promises', async () => {
  const { pages } = JSON.parse(readFileSync(new URL('index.json', REAL), 'utf8'));
  assert.deepEqual(Object.keys(pages).sort(), DOORS.map(d => topicKey(d.t)).sort(), 'one for every topic offered');
  /* a thread is there for a reader from one of its two ends at least: a page written before a thread was drawn leaves it to the other */
  const all = await Promise.all(DOORS.map(async d => [d.t, await seedOf(pageInput({ title: d.t }), REAL) || ''])), carries = (/** @type {string} */ text, /** @type {string} */ to) => !seedProblems('', text, []).length && [...text.matchAll(/\[\[([^\]]+)\]\]/g)].some(m => topicKey(m[1].split('|').at(-1)) === topicKey(to));
  const words = new Map(/** @type {[string, string][]} */ (all)); for (const x of THREADS) assert.ok(carries(words.get(x.a) || '', x.b) || carries(words.get(x.b) || '', x.a), `${x.a} – ${x.b}: neither page links the other`);
  for (const [k, p] of Object.entries(/** @type {Record<string, any>} */ (pages))) {
    assert.equal(topicKey(p.title), k); assert.equal(!!p.question, asksQuestion(p.title), p.title); assert.ok(existsSync(new URL(p.file, REAL)), p.title);
    assert.deepEqual(seedProblems(p.title, await seedOf(pageInput({ title: p.title }), REAL) || '', threadsOf(p.title).filter(x => !carries(words.get(x.to) || '', p.title))), [], p.title);
  }
});

test('an unreadable index or page is tried again next time, and logged once without its name', async () => {
  const tmp = mkdtempSync(join(tmpdir(), 'dh-seeds-')), dir = pathToFileURL(`${tmp}/`);
  /** @type {string[]} */ const lines = []; const err = console.error; console.error = (/** @type {string} */ l) => { lines.push(l); };
  try {
    assert.equal(await seedOf(page({}), dir), null); assert.equal(await seedOf(page({}), dir), null, 'no index yet');
    writeFileSync(join(tmp, 'index.json'), JSON.stringify({ pages: { 'great emu war': { title: 'The Great Emu War', file: 'emu.txt' } } }));
    assert.equal(await seedOf(page({}), dir), null, 'the index now, but not the page');
    writeFileSync(join(tmp, 'emu.txt'), '# The Great Emu War :: event\n> Written.\n');
    assert.match(await seedOf(page({}), dir) || '', /Written/);
  } finally { console.error = err; }
  assert.deepEqual(lines.map(l => JSON.parse(l)), [{ evt: 'seeds', what: 'index', error: 'ENOENT' }, { evt: 'seeds', what: 'page', error: 'ENOENT' }]);
});

/* ---------- writing them: scripts/seeds.mjs ---------- */
test('a batch asks for a page as production asks that model for one', async () => {
  /** @type {any} */ let live = null;
  const fetch = /** @type {any} */ (async (/** @type {any} */ _url, /** @type {any} */ init) => { live = JSON.parse(init.body); return new Response('{"type":"error","error":{"type":"invalid_request_error","message":"a test"}}', { status: 400 }); });
  const { room, options } = writerSettings(SEED_MODEL);
  const r = streamText({ model: createAnthropic({ apiKey: 'sk-ant-test', fetch })(directId(SEED_MODEL)), prompt: cachedPrompt(pageParts(pageInput({ title: 'Umami' }))), maxOutputTokens: TASKS.page.maxTokens + room, maxRetries: 0, ...(options ? { providerOptions: options } : {}), onError: () => {} });
  try { for await (const _ of r.textStream) { /* nothing comes */ } } catch { /* refused, as asked */ }
  const { params } = seedRequest('p0', 'Umami'), words = (/** @type {any} */ b) => b.messages[0].content.map((/** @type {any} */ c) => c.text).join('');
  assert.deepEqual([params.model, params.max_tokens, params.thinking, params.output_config, words(params)], [live.model, live.max_tokens, live.thinking, live.output_config, words(live)]);
  assert.deepEqual(params.messages[0].content.map((/** @type {any} */ c) => c.cache_control?.ttl), ['1h', undefined], 'what every page shares is cached for the hour a batch may take');
});

test('a front-page topic is asked for with everything the front page says about it', () => {
  const { fixed, request } = seedPrompt('Black holes'), card = CARDS.find(c => c.t === 'Black holes');
  assert.ok((fixed + request).startsWith(pagePrompt(pageInput({ title: 'Black holes' }))), 'after the page\'s own prompt, unchanged');
  for (const c of [FRONT[0].h, FRONT[0].src, card?.hook || '', ...THREADS.filter(x => x.a === 'Black holes' || x.b === 'Black holes').map(x => x.l)]) assert.ok(request.includes(c), c);
});

test('only a whole page the writer finished is kept', () => {
  const good = readFileSync(new URL('black-holes/index.txt', REAL), 'utf8');
  const result = (/** @type {string} */ stop, text = good) => ({ result: { type: 'succeeded', message: { stop_reason: stop, content: [{ type: 'thinking', thinking: 'x' }, { type: 'text', text }], usage: { input_tokens: 1000, cache_read_input_tokens: 10000, output_tokens: 2000 } } } });
  assert.equal(readResult(result('end_turn')).text, good);
  assert.deepEqual([readResult(result('max_tokens')).text, readResult(result('max_tokens')).why], ['', 'stopped at max_tokens']);
  assert.equal(readResult({ result: { type: 'errored', error: { error: { type: 'overloaded_error' } } } }).why, 'overloaded_error');
  for (const [text, why] of /** @type {[string, RegExp][]} */ ([[good.slice(0, 900), /not a whole page/], [good.replace(/^# .*$/m, '# Black holes :: place'), /a place kind/], [good.replace(/\n---\n/, '\n---\nThe front-page claim holds up.\n\n'), /not for a reader/]])) assert.match(seedProblems('Black holes', text).join('; '), why);
  assert.ok(batchCost([readResult(result('end_turn')).usage, null]) > 0);
});
