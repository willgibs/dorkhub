/* A live page, written in parts (lib/split.js) and streamed as one page's text in reading order. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { APICallError } from 'ai';
import { cardsOf, parseArticle } from '../src/shared/article.js';
import { articleFor, articlesOf, bearing, digest, kindSaid, nearestTo } from '../lib/articles.js';
import { Lane } from '../lib/lane.js';
import { HOUSE, pageInput } from '../lib/prompts.js';
import { TOP_STOP, asideAt, readFacts, readLink, readLines, readPlan, readSection, readTop, splitPage, tailOf, titlesOf, trueLine, waysOfLines } from '../lib/split.js';
import { client, pageBody } from './helpers.js';

const input = pageInput({ title: 'Magnets', lens: 'encyclopedic' });
const opening = 'A magnet pulls iron across a gap with nothing in between, and it never tires. The [[lodestone|Lodestone|thing]] showed it first, a rock that hung nails from itself.';
/* each call's answer, in the page's own lines */
const all = {
  top: `# Magnets :: thing\n> Invisible hands that move iron.\n---\n${opening}`,
  facts: 'Oldest :: lodestone, 600 BC\nStrongest :: 45 tesla\nPoles :: never one alone',
  plan: '## The Rock That Points :: lodestone, Chinese spoons, the first needle\n\n## Heat Undoes It :: Pierre Curie, 770 degrees, order melting\n\n## Never One Pole :: cut magnets, Dirac, the hunt for monopoles',
  section1: '## The Rock That Points\n\nA spoon carved from [[lodestone|Lodestone|thing]] swung round on a bronze plate and pointed south, whoever set it down.\n\nSailors made it a [[needle|Compass|thing]] afloat in a bowl, and sailed out of sight of land by it.',
  section2: '## Heat Undoes It\n\nAbove the [[Curie point|Curie temperature|phenomenon]] the order inside melts, and the pull is gone. Iron loses it at 770 degrees.\n\nPierre Curie found it by heating iron until it let go of a [[magnetised needle|Magnet|thing]].',
  section3: '## Never One Pole\n\nSaw a magnet in two and each half has both its poles, down to a single atom of it.\n\nAt the [[Magnetic hill of Atlantis|Magnetic hill of Atlantis|place]] nobody has found a lone one either, though theory has room for it.',
  ways: ['Compass', 'Aurora', 'Magnetic hill of Atlantis', 'Ferrite', 'Magnet', 'Neutron star', 'Homing pigeon', 'Maglev', 'Pigeon post', 'Curie temperature'].map(t => `- [[${t}]] :: ${t} is stranger than it looks :: thing`).join('\n') + '\n???\nWhy does heat destroy a magnet?\nCan a magnet have only one pole?\nHow strong is the strongest magnet?',
  nearest: 'Magnet\nMagnetism',
  shelf: 'What it is: iron that pulls\nField: Science\nSubject: physics',
  /* a line that is there will do, and one is written where there is none */
  lines: (/** @type {string} */ prompt) => [...prompt.matchAll(/^(\d+)\. (.+)\nThe line: (.+)$/gm)].map(([, n, topic, line]) => `${n}. ${line === '(to be written)' ? `${topic} holds a surprise of its own` : 'ok'}`).join('\n'),
};
const article = { titles: ['Magnet'], text: 'A magnet is a material that makes a magnetic field. Lodestones were known by 600 BC.', exact: true };
const real = ['Lodestone', 'Compass', 'Curie temperature', 'Aurora', 'Ferrite', 'Neutron star', 'Homing pigeon', 'Maglev', 'Pigeon post'];
/** What Wikipedia would say: "Magnets" and "Magnet" are one article, and some names have none. @param {any} [source] */
const known = (source = article, asked = /** @type {string[][]} */ ([])) => ({
  articleFor: /** @type {any} */ (async () => source),
  nearestTo: /** @type {any} */ (async (/** @type {string[]} */ titles) => ({ titles, text: 'Magnetism is a force.', exact: false })),
  articlesOf: /** @type {any} */ (async (/** @type {string[]} */ names) => {
    asked.push(names); /** @type {Record<string, string>} */ const has = { Magnets: 'Magnet', Magnet: 'Magnet', ...Object.fromEntries(real.map(n => [n, n])) };
    return new Map(names.filter(n => has[n]).map(n => [n, { article: has[n], part: false }]));
  }),
  openingsOf: /** @type {any} */ (async (/** @type {string[]} */ names) => new Map(names.filter(n => real.includes(n)).map(n => [n, `${n} is a real thing.`]))),
});
/** which call a prompt is @param {string} p */
const callOf = p => (p.includes('An encyclopedia keeps each page in one of these fields') ? 'shelf' : p.includes('Write the top of one page') ? 'top' : p.includes('stand three facts') ? 'facts' : p.includes('Plan this page') ? 'plan' : p.includes('Choose what its reader might open next') ? 'ways' : p.includes('Which articles in the English') ? 'nearest' : p.includes('leads to the topics below') ? 'lines' : `section${/You write section (\d)/.exec(p)?.[1]}`);

/** A model that answers each call in small pieces, as a writer streams, and notes each call and how many were still
    streaming when it began. An answer may be a list, one for each time it is asked. @param {Record<string, any>} answers @param {any[]} seen */
const model = (answers, seen) => {
  let open = 0;
  return /** @type {any} */ ({
    specificationVersion: 'v4', provider: 'test', modelId: 'test', supportedUrls: {},
    async doGenerate() { throw new Error('streams only'); },
    /** @param {any} o */
    async doStream(o) {
      const prompt = JSON.stringify(o.prompt).replace(/\\n/g, '\n').replace(/\\"/g, '"'), which = callOf(prompt);
      seen.push({ which, max: o.maxOutputTokens, stop: o.stopSequences, open, prompt });
      const given = answers[which], a = Array.isArray(given) ? given[Math.min(given.length, seen.filter(s => s.which === which).length) - 1] : given; if (a instanceof Error) throw a;
      if (a === 'silence') { await new Promise((_, no) => o.abortSignal.addEventListener('abort', () => no(o.abortSignal.reason), { once: true })); }
      const text = typeof a === 'function' ? a(prompt) : typeof a === 'string' ? a : a.text, finish = a.finish || 'stop'; let i = 0; open++;
      return { stream: new ReadableStream({ pull(c) {
        if (!i) { c.enqueue({ type: 'stream-start', warnings: [] }); c.enqueue({ type: 'text-start', id: 't' }); }
        if (i >= text.length) {
          c.enqueue({ type: 'text-end', id: 't' });
          c.enqueue({ type: 'finish', usage: { inputTokens: { total: 100, noCache: 60, cacheRead: 40, cacheWrite: 0 }, outputTokens: { total: 10, text: 10, reasoning: 0 } }, finishReason: { unified: finish, raw: finish } });
          open--; c.close(); return;
        }
        c.enqueue({ type: 'text-delta', id: 't', delta: text.slice(i, i + 7) }); i += 7;
      } }) };
    },
  });
};
/** @param {Record<string, any>} answers @param {{ page?: any, wiki?: any, lane?: Lane, signal?: AbortSignal, room?: number }} [o] */
async function write(answers, { page = input, wiki = known(), lane = new Lane(), signal, room = 0 } = {}) {
  /** @type {any[]} */ const seen = []; /** @type {unknown[]} */ const errors = []; /** @type {string[]} */ const chunks = [];
  const r = splitPage({ writer: { model: model(answers, seen), room }, input: page, onError: ({ error }) => { errors.push(error); }, wiki, lane, abortSignal: signal });
  for await (const c of r.textStream) chunks.push(c);
  const { first, read, plan, silence, quickIn, quickOut, ...notes } = r.notes;
  return { text: chunks.join(''), chunks, seen, errors, reason: await r.finishReason, usage: await r.totalUsage, notes, times: [first, read, plan, silence], free: lane.free };
}
const written = `# Magnets :: thing
> Invisible hands that move iron.
!!!
Oldest :: lodestone, 600 BC
Strongest :: 45 tesla
Poles :: never one alone
---
${opening}

## The Rock That Points

A spoon carved from lodestone swung round on a bronze plate and pointed south, whoever set it down.

Sailors made it a [[needle|Compass|thing]] afloat in a bowl, and sailed out of sight of land by it.

## Heat Undoes It

Above the [[Curie point|Curie temperature|phenomenon]] the order inside melts, and the pull is gone. Iron loses it at 770 degrees.

Pierre Curie found it by heating iron until it let go of a magnetised needle.

## Never One Pole

Saw a magnet in two and each half has both its poles, down to a single atom of it.

At the [[Magnetic hill of Atlantis|Magnetic hill of Atlantis|place]] nobody has found a lone one either, though theory has room for it.

===
- [[Aurora]] :: Aurora is stranger than it looks :: thing
- [[Ferrite]] :: Ferrite is stranger than it looks :: thing
- [[Neutron star]] :: Neutron star is stranger than it looks :: thing
- [[Homing pigeon]] :: Homing pigeon is stranger than it looks :: thing
- [[Maglev]] :: Maglev is stranger than it looks :: thing
- [[Pigeon post]] :: Pigeon post is stranger than it looks :: thing
???
Why does heat destroy a magnet?
Can a magnet have only one pole?
How strong is the strongest magnet?


&&&
[[Lodestone]] :: Lodestone holds a surprise of its own
[[Compass]] :: Compass holds a surprise of its own
[[Curie temperature]] :: Curie temperature holds a surprise of its own
@@@ Science: physics
`;

test('a page in parts reads as one page: each topic linked once, and never the page itself', async () => {
  const w = await write(all); assert.deepEqual(w.errors, []);
  assert.equal(w.text, written);
  assert.deepEqual([w.reason, w.notes, w.free], ['stop', { source: 'exact' }, new Lane().free], 'every place in the queue is given back');
  assert.ok(w.times.every(t => typeof t === 'number'), 'the log hears when the first words and the plan were there');
  /* the top, the facts, the plan and the ways on at once; then the three sections at once */
  const parts = w.seen.filter(s => s.which !== 'lines' && s.which !== 'shelf'); assert.deepEqual([parts.slice(0, 4).map(s => s.which).sort(), parts.slice(4).map(s => s.which)], [['facts', 'plan', 'top', 'ways'], ['section1', 'section2', 'section3']]);
  assert.ok(parts[3].open === 3 && parts[6].open >= 2, 'none waits for another');
  assert.equal(w.seen.length - parts.length, 4, 'the ways on have their lines held to their articles, what a section links has lines from them, and it is filed');
  const filing = w.seen.find(s => s.which === 'shelf').prompt; assert.ok(filing.includes('Magnets') && filing.includes('Invisible hands that move iron.') && !filing.includes('Lodestones'), 'by its title and first line'); assert.ok(!w.seen.some(s => s.which !== 'shelf' && s.prompt.includes('Sport and games')), 'and the writer never hears of the fields');
  assert.deepEqual([w.usage.inputTokens, w.usage.outputTokens, w.usage.inputTokenDetails.cacheReadTokens], [1100, 110, 440], 'what all of them used');
  assert.deepEqual(w.seen.find(s => s.which === 'top').stop, TOP_STOP);
  /* all but the ways on read the article; a section hears the whole plan, which part is its own and what the page is about */
  for (const s of parts) assert.equal(s.prompt.includes('Lodestones were known by 600 BC'), s.which !== 'ways', `${s.which} reads the article`);
  const two = w.seen.find(s => s.which === 'section2').prompt;
  for (const x of ['1. The Rock That Points: lodestone, Chinese spoons', '3. Never One Pole:', 'You write section 2, "Heat Undoes It"', 'It is a thing:', 'Magnets: Invisible hands that move iron.', 'Strongest :: 45 tesla']) assert.ok(two.includes(x), x);
  const A = parseArticle(w.text, false);
  assert.deepEqual([A.title, A.kind, A.keyFacts.length, A.bodyDone, cardsOf(A).length, A.questions.length, A.gloss['curie temperature']], ['Magnets', 'thing', 3, true, 6, 3, { gloss: 'Curie temperature holds a surprise of its own', kind: 'phenomenon', name: 'Curie temperature' }]);
  assert.equal(A.blocks[0].s, opening.replace('|thing', ''), 'the reader never sees a kind');
});
test('a link has its colour the moment it shows, and nothing a reader has seen changes', async () => {
  const w = await write(all); let sofar = '', was = '';
  for (const c of w.chunks) {
    sofar += c; const A = parseArticle(sofar, true), shown = [A.title, A.deck, ...A.blocks.map(b => b.s)].join('\n');
    assert.ok(shown.startsWith(was), JSON.stringify([was.slice(-60), shown.slice(-90)])); was = shown;
    for (const b of A.blocks) for (const m of b.s.matchAll(/\[\[([^\]]+)\]\]/g)) assert.ok(A.gloss[String(m[1].split('|').pop()).toLowerCase()]?.kind, m[1]);
  }
});
test('a link whose kind was left out has the one Wikipedia gives; and the page asks again for its own name', async () => {
  const leads = (/** @type {string[]} */ names) => new Map(names.map(n => [n, { article: n === 'Magnets' ? 'Magnet' : n, part: false, ...(n === 'Pierre Curie' ? { kind: 'person' } : {}) }]));
  const w = await write({ ...all, section2: all.section2.replace('Pierre Curie found', '[[Pierre Curie]] found').replace('|Curie temperature|phenomenon', '|Curie temperature') }, { wiki: { ...known(), articlesOf: async (/** @type {string[]} */ names) => leads(names) } });
  assert.ok(w.text.includes('[[Pierre Curie|Pierre Curie|person]] found') && w.text.includes('[[Curie point|Curie temperature|thing]]'), 'else a plain thing');
  let deaf = true; const once = await write(all, { wiki: { ...known(), articlesOf: async (/** @type {string[]} */ names) => { if (deaf && names.includes('Magnets')) { deaf = false; return null; } return leads(names); } } });
  assert.ok(!deaf && !once.text.includes('|Magnet|') && !once.text.includes('[[Magnet]]'), 'never the page itself');
});
test('a link is read however its brackets went, and none is ever shown', async () => {
  for (const [slip, shown] of [['[[needle]|Compass|thing]', '[[needle|Compass|thing]]'], ['[[needle]|Compass|thing]]', '[[needle|Compass|thing]]'], ['[[needle|Compass|thing]', '[[needle|Compass|thing]]'], ['[[needle|Compass', 'needle']]) {
    for (const after of [' afloat in a bowl, beside a [[raft|Maglev|thing]] and a cup.', ' afloat in a bowl.']) {
      const w = await write({ ...all, section1: `Sailors made it a ${slip}${slip.endsWith(']') ? '' : '\n\n'}${after}` });
      assert.ok(w.text.includes(`Sailors made it a ${shown}`) && !/\|thing\](?!\])/.test(w.text), JSON.stringify([slip, w.text.split('## ')[1]]));
      assert.equal(w.text.includes('[[raft|Maglev|thing]]'), after.includes('raft'));
    }
  }
  const end = await write({ ...all, section3: 'Saw a magnet in two and each half has both its poles. Nobody has found a [[lone one|Ferrite|thing]' }); assert.ok(end.text.includes('found a [[lone one|Ferrite|thing]]\n'));
});
test('names are asked about in few questions, ahead of being read; among the ways on, those nobody knows only fill what is left', async () => {
  /** @type {string[][]} */ const asked = []; await write(all, { wiki: known(article, asked) });
  assert.equal(asked.flat().length, new Set(asked.flat()).size, 'none twice'); assert.ok(asked.length <= 8, String(asked.length));
  const mute = await write(all, { wiki: { articleFor: async () => null, nearestTo: async () => null, articlesOf: async () => null, openingsOf: async () => new Map() } });
  assert.deepEqual([mute.reason, mute.notes], ['stop', { unchecked: true }]); assert.ok(mute.text.includes('- [[Ferrite]] ::'));
  const odd = await write({ ...all, ways: '- [[Rock that hums]] :: nobody else has heard it :: mystery\n- [[Aurora]] :: what a magnetic planet does with sunlight :: phenomenon' });
  assert.deepEqual(cardsOf(parseArticle(odd.text, false)).map(c => c.target), ['Aurora', 'Rock that hums', 'Lodestone', 'Compass', 'Curie temperature']);
});
test('a question, or a topic without an article, is written from the nearest there are, and only its plan and sections wait for them', async () => {
  const w = await write({ ...all, top: all.top.replace('# Magnets', '# Magnetic pull') }, { page: pageInput({ title: 'Why do magnets pull?' }), wiki: known(null) });
  assert.deepEqual([w.reason, w.notes, w.text.split('\n')[0]], ['stop', { source: 'near' }, '# Magnetic pull :: thing'], 'and a question names its own page');
  for (const s of w.seen) assert.equal(s.prompt.includes('Magnetism is a force.'), /^(?:section|plan)/.test(s.which), s.which);
  assert.ok(w.seen.find(s => s.which === 'top').prompt.includes('The reader asked: "Why do magnets pull?"'));
});
test('a page cut off at the limit ends there, with no ways on; a writer that thinks first has room to', async () => {
  const cut = await write({ ...all, section2: { text: all.section2.slice(0, 120), finish: 'length' } }, { room: 8000 });
  assert.equal(cut.reason, 'length'); assert.ok(!cut.text.includes('===') && !cut.text.includes('Never One Pole') && cut.text.includes('the order inside'));
  assert.ok(cut.seen.every(s => s.max > 8000));
  const no = await write({ ...all, top: { text: '', finish: 'content-filter' } }); assert.deepEqual([no.reason, no.text], ['content-filter', '']);
});
test('a topic the writer knows nothing of has no page, and costs the reader nothing', async () => {
  for (const top of ['unknown', 'Unknown.', "I can't write this page: \"Zxqqv blorp\" isn't a topic I recognize.\n\nSend me another.", '']) { const w = await write({ ...all, top }); assert.deepEqual([w.reason, w.text, w.errors], ['unknown', '', []], top); }
  const c = client({ writer: /** @type {any} */ ({ id: 'anthropic/claude-sonnet-5.5', model: model({ ...all, top: 'unknown' }, []), byok: null, via: 'anthropic' }), env: { DH_TRIAL_PAGES: '1' }, wiki: known(null) });
  for (let i = 0; i < 2; i++) { const r = await c.call(pageBody('Zxqqv blorp')); assert.deepEqual([r.status, r.json().error], [422, 'unknown_topic']); await new Promise(f => setTimeout(f, 10)); }
});
test('the facts and the ways on may fail; the top, the plan or a section may not', async () => {
  const no = new Error('credit balance is too low');
  const plain = await write({ ...all, facts: no, ways: no }); assert.deepEqual([plain.reason, plain.errors], ['stop', []]);
  assert.ok(plain.text.includes('iron.\n---\nA magnet pulls') && plain.text.includes('===\n- [[Lodestone]] :: Lodestone holds a surprise of its own :: thing'), 'the page offers its own topics');
  const top = await write({ ...all, top: no }); assert.deepEqual([top.text, top.reason, String(top.errors[0])], ['', 'error', 'Error: credit balance is too low']);
  const plan = await write({ ...all, plan: no }); assert.deepEqual([plan.reason, plan.errors.length, plan.seen.some(s => s.which === 'section1')], ['error', 1, false]);
  const late = await write({ ...all, section3: no }); assert.deepEqual([late.reason, late.errors.length], ['error', 1]); assert.ok(late.text.trimEnd().endsWith('a magnetised needle.\n\n## Never One Pole'), 'what was written stays');
  const vague = await write({ ...all, plan: ['I would tell of rocks.', all.plan] }); assert.deepEqual([vague.reason, vague.text], ['stop', written], 'a plan that names nothing is asked for again');
});
test('a page nobody could file, or filed too late, is whole without it', async () => {
  const bare = written.replace(/@@@ .*\n$/, ''); for (const shelf of [new Error('down'), 'Nowhere I know of', 'silence']) { const lane = new Lane(), w = await write({ ...all, shelf }, { lane }); assert.deepEqual([w.text, w.reason, w.errors], [bare, 'stop', []], String(shelf)); await new Promise(yes => { setTimeout(yes, 5); }); assert.equal(lane.free, new Lane().free, 'one still unanswered is let go'); }
});

test('a call slow to speak is asked a second time, and the first to answer is heard', async () => {
  const w = await write({ ...all, plan: ['silence', all.plan] }); assert.deepEqual([w.reason, w.errors, w.text, w.free], ['stop', [], written, new Lane().free]);
  assert.equal(w.seen.filter(s => s.which === 'plan').length, 2); assert.equal(w.usage.inputTokens, 1100, 'the one not heard is dropped');
});
test('a call the provider is too busy for is asked again, and a page waits its turn rather than fail', async () => {
  const busy = new APICallError({ message: "Number of concurrent requests across all models has exceeded your organization's limit.", url: 'x', requestBodyValues: {}, statusCode: 429 });
  const w = await write({ ...all, top: [busy, all.top], section1: [busy, busy, all.section1] }); assert.deepEqual([w.reason, w.errors, w.text], ['stop', [], written]);
  const over = new APICallError({ message: 'You have reached your API usage limits', url: 'x', requestBodyValues: {}, statusCode: 429 });
  const spent = await write({ ...all, top: over }); assert.deepEqual([spent.reason, spent.seen.filter(s => s.which === 'top').length], ['error', 1], 'out of money is not busy');
  /* three pages through two places: all are written, and no more than two calls are ever open */
  const lane = new Lane(2); const three = await Promise.all([1, 2, 3].map(() => write(all, { lane })));
  assert.ok(three.every(x => x.text === written)); assert.equal(lane.free, 2);
});
test('those reading already go before those waiting to begin, and one who leaves gives up the wait', async () => {
  const lane = new Lane(1); /** @type {string[]} */ const order = []; const out = await lane.enter(false);
  const go = (/** @type {string} */ name, /** @type {boolean} */ begun, /** @type {AbortSignal} */ signal) => lane.enter(begun, signal).then(leave => { order.push(name); leave(); }, () => { order.push(`${name} left`); });
  const ac = new AbortController(); const waits = [go('new', false, ac.signal), go('gone', false, AbortSignal.abort()), go('reading', true, ac.signal)]; const quits = new AbortController(); waits.push(go('quits', true, quits.signal)); quits.abort();
  await new Promise(r => setTimeout(r, 0)); out(); out(); await Promise.all(waits);
  assert.deepEqual([order, lane.free], [['gone left', 'quits left', 'reading', 'new'], 1]);
});
test('a reader who leaves stops every call, and every place is given back', async () => {
  const ac = new AbortController(), lane = new Lane(); /** @type {any[]} */ const seen = [];
  const r = splitPage({ writer: { model: model(all, seen) }, input, wiki: known(), lane, abortSignal: ac.signal });
  for await (const c of r.textStream) if (c.includes('---')) ac.abort();
  await new Promise(f => setTimeout(f, 20)); assert.equal(lane.free, new Lane().free); assert.equal(await r.finishReason, 'error');
});

/* through the endpoint, as Dorkhub's own writer and a reader's key each reach it */
test("a live page is written in parts and kept, on Dorkhub's credit or a reader's key", async () => {
  /** @type {any[]} */ const seen = []; const via = (/** @type {string} */ v, /** @type {any} */ answers = all) => ({ id: 'anthropic/claude-sonnet-5.5', model: model(answers, seen), byok: v === 'reader' ? 'anthropic' : null, via: v, quick: { id: 'anthropic/claude-haiku-5.5', model: model(answers, seen) } });
  const wiki = known(), c = client({ writer: via('anthropic'), wiki }), first = await c.call(pageBody('Magnets'));
  assert.deepEqual([first.text, first.tail, seen.length], [written, null, 11]);
  const log = c.logs.at(-1); assert.deepEqual([log.split, log.end, log.in, log.source, 'unchecked' in log, typeof log.first], [true, 'ok', 1100, 'exact', false, 'number']);
  assert.ok(!JSON.stringify(c.logs).includes('agnet'), 'the log never names a topic');
  assert.equal((await c.call(pageBody('Magnets'))).headers.get('x-dh-cache'), 'hit'); assert.equal(seen.length, 11, 'kept for the next reader');
  assert.equal((await client({ writer: via('reader'), wiki }).call(pageBody('Magnets'))).text, written, "a reader's key gets the same page");
  /* it fails before its first word: the page costs the reader nothing */
  const f = client({ writer: via('anthropic', { ...all, top: new Error('overloaded') }), env: { DH_TRIAL_PAGES: '1' }, wiki });
  assert.ok((await f.call(pageBody('Magnets'))).status >= 500); await new Promise(r => setTimeout(r, 10));
  assert.ok((await f.call(pageBody('Magnets'))).status >= 500, 'still not 402: the page was given back');
  /* it fails after: what was written stays, and the reader is told */
  const half = await client({ writer: via('anthropic', { ...all, section1: new Error('overloaded') }), wiki }).call(pageBody('Magnets'));
  assert.ok(half.text.startsWith('# Magnets :: thing') && half.tail.error, JSON.stringify(half.tail));
});

/* to Anthropic, as production sends it (no network: a fetch that answers in server-sent events) */
const sse = (/** @type {string} */ text) => {
  const ev = (/** @type {string} */ t, /** @type {object} */ d) => `event: ${t}\ndata: ${JSON.stringify({ type: t, ...d })}\n\n`;
  return ev('message_start', { message: { id: 'm', type: 'message', role: 'assistant', model: 'claude-sonnet-5-5', content: [], stop_reason: null, usage: { input_tokens: 100, output_tokens: 1, cache_read_input_tokens: 40, cache_creation_input_tokens: 0 } } })
    + ev('content_block_start', { index: 0, content_block: { type: 'text', text: '' } })
    + [...text.matchAll(/[\s\S]{1,9}/g)].map(m => ev('content_block_delta', { index: 0, delta: { type: 'text_delta', text: m[0] } })).join('')
    + ev('content_block_stop', { index: 0 }) + ev('message_delta', { delta: { stop_reason: 'end_turn' }, usage: { output_tokens: 20 } }) + ev('message_stop', {});
};
test('to Anthropic: no call thinks first, and the small one goes to the quick model', async () => {
  const { createAnthropic } = await import('@ai-sdk/anthropic');
  const { writerSettings } = await import('../lib/ai.js');
  /** @type {any[]} */ const sent = [];
  const fetch = /** @type {any} */ (async (/** @type {any} */ _url, /** @type {any} */ init) => {
    const b = JSON.parse(init.body); b.which = callOf([b.messages[0].content].flat().map((/** @type {any} */ c) => c.text ?? c).join('')); sent.push(b);
    const a = /** @type {any} */ (all)[b.which]; return new Response(sse(typeof a === 'function' ? a([b.messages[0].content].flat().map((/** @type {any} */ c) => c.text ?? c).join('')) : a), { headers: { 'content-type': 'text/event-stream' } });
  });
  const an = createAnthropic({ apiKey: 'sk-ant-test', fetch }), by = (/** @type {string} */ id, /** @type {string} */ name) => ({ model: an(name), options: writerSettings(id).options });
  const r = splitPage({ writer: by('anthropic/claude-sonnet-5.5', 'claude-sonnet-5-5'), quick: by('anthropic/claude-haiku-5.5', 'claude-haiku-5-5'), input, wiki: known() });
  let text = ''; for await (const c of r.textStream) text += c;
  assert.equal(text, written);
  for (const b of sent) assert.deepEqual([b.model, b.thinking?.type], /^(?:facts|lines|shelf)$/.test(b.which) ? ['claude-haiku-5-5', 'disabled'] : ['claude-sonnet-5-5', 'between_tools'], b.which);
  /* the rules every part of every page begins with are the same to the letter, and Anthropic is asked to keep them */
  const kept = sent.filter(b => b.model === 'claude-sonnet-5-5').map(b => b.messages[0].content[0]); assert.equal(kept.length, 6);
  for (const c of kept) assert.deepEqual([c.text, c.cache_control], [HOUSE, { type: 'ephemeral' }]);
});

test('names are asked of Wikipedia once, with nothing but the names', async () => {
  /** @type {any[]} */ const asked = []; /** @param {any} body @param {number} [status] */ const said = (body, status = 200) => /** @type {any} */ (async (/** @type {string} */ url, /** @type {any} */ init) => { asked.push([new URL(url), init]); return new Response(JSON.stringify(body), { status }); });
  /* as it answered on 2026-12-22, with "Keiko", which means several things: there is a page there, so a link may lead to it */
  const answer = { query: { normalized: [{ from: 'whale fall', to: 'Whale fall' }], redirects: [{ from: 'Dichotomy paradox', to: "Zeno's paradoxes", tofragment: 'Dichotomy paradox' }, { from: 'Killer whale', to: 'Orca' }], pages: [{ title: 'Whale Fall', missing: true }, { title: 'Orca', description: 'Largest species of dolphin' }, { title: "Zeno's paradoxes" }, { title: 'Whale fall' }, { title: 'Puma concolor cousin', missing: true }, { title: 'Keiko' }] } };
  const found = await articlesOf(['Orca', 'Killer whale', 'Dichotomy paradox', 'Whale Fall', 'Puma concolor cousin', 'Keiko', 'a|b', 'Orca'], { fetch: said(answer) });
  assert.deepEqual([...(found || [])], [['Orca', { article: 'Orca', part: false, kind: 'creature' }], ['Killer whale', { article: 'Orca', part: false, kind: 'creature' }], ['Dichotomy paradox', { article: "Zeno's paradoxes", part: true }], ['Whale Fall', { article: 'Whale fall', part: false }], ['Keiko', { article: 'Keiko', part: false }]]);
  assert.equal(asked.length, 1); assert.equal(asked[0][0].host, 'en.wikipedia.org');
  assert.equal(asked[0][0].searchParams.get('titles'), 'Orca|Killer whale|Dichotomy paradox|Whale Fall|Puma concolor cousin|Keiko|Whale fall');
  assert.deepEqual([await articlesOf(['Orca'], { fetch: said({}, 429) }), await articlesOf(['Orca'], { fetch: said({ error: {} }) }), await articlesOf(['Orca'], { fetch: async () => { throw new Error('offline'); } })], [null, null, null], 'no answer is no answer, never "none of them"');
  /* a kind only where the description is plain about it (as Wikipedia had them on 2026-12-23) */
  for (const [description, kind] of [['British missionary (born 1944)', 'person'], ['Dutch physiologist and chemist (1730–1799)', 'person'], ['Town of Greater London', 'place'], ['Skyscraper in London, England', 'place'], ['Dam along the Brazil–Paraguay border', 'place'], ['Country in East Asia', 'place'], ['Genus of flowering plants', 'creature'], ['1940 film by Walt Disney', 'work'], ['1941 US–UK statement on post-WWII goals', 'event'], ['Ballet company (founded in 1956)', ''], ['Hong Kong-founded triad', ''], ['Topics referred to by the same term', ''], [undefined, '']]) assert.equal(kindSaid(description), kind, description);
  assert.deepEqual(await articlesOf([], { fetch: said({}) }), new Map()); assert.equal(asked.length, 3);
});
test("a page's facts are from its own article, or the ones its writer would read first", async () => {
  /** @type {Record<string, any>} */ const wiki = { Orca: { title: 'Orca', extract: 'The orca is a dolphin.\n\n\n== Range ==\nAll oceans.\n\n\n== References ==\nNone.' }, Mercury: { title: 'Mercury', extract: 'Mercury may refer to:', pageprops: { disambiguation: '' } }, Petrichor: { title: 'Petrichor', extract: 'Petrichor is the smell of rain on dry soil.' }, Geosmin: { title: 'Geosmin', extract: 'Geosmin is an earthy compound.' }, Submarine: { title: 'Submarine', extract: 'A submarine dives.' } };
  const fetch = /** @type {any} */ (async (/** @type {string} */ url) => { const t = new URL(url).searchParams.get('titles') || ''; return new Response(JSON.stringify({ query: { pages: [wiki[t] || { title: t, missing: true }] } })); });
  const own = (/** @type {any} */ page) => articleFor(pageInput(page), { fetch });
  const orca = await own({ title: 'orca' }); assert.deepEqual([orca?.titles, orca?.text, orca?.exact], [['Orca'], 'The orca is a dolphin.\n\nRange: All oceans.', true]);
  assert.deepEqual([await own({ title: 'Mercury' }), await own({ title: 'Why do orcas sing?' }), await own({ title: 'Zxqqv blorp' })], [null, null, null], 'a name that means several things is no article');
  assert.deepEqual((await own({ bridge: ['Orca', 'Submarine'] }))?.titles, ['Orca', 'Submarine']);
  const rain = await nearestTo(['Petrichor', 'Smell of rain (weather)', 'Geosmin'], { fetch });
  assert.deepEqual([rain?.titles, rain?.text, rain?.exact], [['Petrichor', 'Geosmin'], 'On Petrichor: Petrichor is the smell of rain on dry soil.\n\nOn Geosmin: Geosmin is an earthy compound.', false]);
  assert.deepEqual([await nearestTo([], { fetch }), await articleFor(pageInput({ title: 'Orca' }), { fetch: async () => { throw new Error('offline'); } })], [null, null]);
  assert.deepEqual(titlesOf('1. Petrichor\n- "Geosmin"\n\nnone'), ['Petrichor', 'Geosmin']); assert.deepEqual(titlesOf('none'), []);
  /* a long article is cut to size: its opening and something of every section, ending on whole sentences */
  const long = `${'An opening sentence. '.repeat(400)}\n\n\n== One ==\n${'First things. '.repeat(400)}\n\n\n== Two ==\n${'Second things. '.repeat(400)}\n\n\n== See also ==\nOther.`, cut = digest(long, 3000);
  assert.ok(cut.length <= 3000 && /One: First/.test(cut) && /Two: Second/.test(cut) && !/Other/.test(cut) && cut.endsWith('.'), String(cut.length));
  assert.ok((digest(long, 3000, 'Two').match(/Second/g) || []).length > (cut.match(/Second/g) || []).length, 'most of the section its name leads to');
});

test('a section has in front of it what its own part of the page is about, from anywhere in the article', () => {
  const filler = (/** @type {string} */ of) => Array.from({ length: 12 }, (_, i) => `${of} paragraph ${i} goes on about ${of} for a good while, naming ${of} again and again. ${'It is long enough to fill what a writer reads. '.repeat(12)}`).join('\n');
  const text = `The mole-rat is a burrowing rodent that lives in colonies of the Horn of Africa.\n\n\n== Anatomy ==\n${filler('teeth')}\n\n\n== Colony ==\n${filler('tunnels')}\n\n\n=== Breeding ===\nThe queen alone nurses the pups for the first month, and then the workers feed them.\nOnly three males breed with her, for years at a time, and the others never do.\n\n\n== References ==\nThe queen and her pups, a study of queens and pups and nursing in the colony.`;
  const got = bearing([{ title: 'Mole-rat', text }], 'Queen of the Tunnels. one breeding queen, her pups, who feeds them', 4000);
  assert.ok(got.length <= 4000 && got.startsWith('The mole-rat is a burrowing rodent'), got.slice(0, 80));
  assert.ok(got.includes('Breeding: The queen alone nurses the pups') && got.includes('Only three males breed'), 'the paragraph that bears on it, and where it goes on');
  assert.ok(!got.includes('a study of queens'));
  const two = bearing([{ title: 'Yawn', text }, { title: 'Empathy', text: 'Empathy is feeling what another feels, and it grows through childhood.' }], 'empathy', 4000); assert.ok(two.startsWith('Yawn: The mole-rat') && two.includes('Empathy: Empathy is feeling'), 'each says which article it is from');
  assert.equal(bearing([], 'anything', 4000), '');
});

/** written a character at a time, what is read only grows, and ends as the whole does @template T @param {string} raw @param {(raw: string, done: boolean) => string} read */
const grows = (raw, read) => { let was = ''; for (let i = 1; i <= raw.length; i++) { const now = read(raw.slice(0, i), false); assert.ok(now.startsWith(was), `rewritten at ${i}: ${JSON.stringify([was.slice(-50), now.slice(-50)])}`); was = now; } const end = read(raw, true); assert.ok(end.startsWith(was)); return end; };
test('the top is read as it was meant, however it slips, and only ever grows', () => {
  const want = { title: 'Magnets', kind: 'thing', deck: 'Invisible hands that move iron.', opening };
  const slips = [all.top, `Here is the top.\n\n${all.top}`, all.top.replace('---\n', '\n'), all.top.replace('> ', '> Deck: '), all.top.replace('---\n', '!!!\nOldest :: lodestone\n---\n'), `${all.top}\n\n## The Rock That Points\nMore.`, `${all.top}\n\nWait, correcting format: links must use the three-part form.\n\n# Magnets :: thing\n> Again.`, all.top.replace('---\n', '---\nWait, that is the wrong shape.\n')];
  for (const raw of slips) {
    assert.deepEqual(readTop(raw, true), want, JSON.stringify(raw.slice(0, 90)));
    for (const k of /** @type {const} */ (['title', 'deck', 'opening'])) assert.equal(grows(raw, (r, done) => readTop(r, done)[k]), want[k]);
  }
  assert.deepEqual([readTop('# Magn'), readTop('# Magnets :: thing\n> Inv').deck, readTop('# Magnets :: thing\n> Invisible hands').deck], [{ title: '', kind: '', deck: '', opening: '' }, '', 'Invisible hands'], 'the title once whole, the deck as it comes');
  assert.equal(readTop('Sure! Writing it now.', true).title, '');
  assert.deepEqual(readFacts('Key facts:\n1. **Oldest**: lodestone, 600 BC\n- Strongest | 45 tesla\nPoles :: never one alone\nExtra :: a fourth'), ['Oldest :: lodestone, 600 BC', 'Strongest :: 45 tesla', 'Poles :: never one alone']);
  assert.deepEqual(readFacts('Tulip Mania to Radiocarbon Dating :: From a Dutch Bulb Bubble to Clocks\nHalf-life :: 5,730 years'), ['Half-life :: 5,730 years'], 'a title is no label');
  assert.deepEqual(readFacts('# Umami\n\nIn 1907, a chemist at Tokyo Imperial University sat down to dinner and noticed that his bowl of dashi was good.'), []);
});
test('a section is read without its heading, its marks or a word the writer said to itself, and only ever grows', () => {
  const body = 'A spoon carved from stone swung round.\n\nSailors made it a needle afloat.\n\n^ The first compasses pointed south.\n\n::: timeline\n600 BC :: Thales writes of lodestone\n:::\n\nWait times for iron were long in those days, and nobody minded.';
  for (const raw of [body, `## The Rock That Points\n\n${body}`, `## The Rock That Points\n${body}\n&&&\n[[Compass]] :: the needle that made the sea legible`, `Wait, correcting format: links must use the three-part form.\n\n## The Rock\n\n${body}\n\n&&&\n\n[[Compass|Compass|thing]] ::: the needle that made the sea legible`]) {
    assert.equal(grows(raw, (r, done) => readSection(r, done).body), body, JSON.stringify(raw.slice(0, 60)));
  }
  /* "&&&" left out, and a name longer than a line is held for */
  const loose = `${body}\n\n[[National Hot Dog and Sausage Council|National Hot Dog and Sausage Council|thing]] :: it settled the question by refusing to\n\n[[Compass]] :: the needle that made the sea legible`;
  assert.equal(grows(loose, (r, done) => readSection(r, done).body), body);
  const opens = '[[Garum|Garum|thing]] was made of fish, salt and sun, and nobody minded the smell.'; assert.equal(grows(opens, (r, done) => readSection(r, done).body), opens, 'a paragraph may begin with a link');
  /* a sentence on its source is for itself; one that only begins like it is the reader's */
  const sourced = 'It began in Paris. The source says it took almost a year, so I\'ll keep to that. The source of the river is a bog, and nobody minds. The article he wrote was lost.';
  assert.equal(grows(sourced, (r, done) => readSection(r, done).body), 'It began in Paris. The source of the river is a bog, and nobody minds. The article he wrote was lost.');
  assert.equal(grows('The long wait and the store are already told, so start at what the store does with a case. Staff unpack it by hand. Nobody minds.', (r, done) => readSection(r, done).body), 'Staff unpack it by hand. Nobody minds.');
  assert.equal(grows('The source says little of this and I will not add to it.\n\nHe went home to a cold house and sat down.', (r, done) => readSection(r, done).body), 'He went home to a cold house and sat down.');
  for (const [said, line] of [['None yet — it opened in Berlin in 1895', 'It opened in Berlin in 1895'], ['Automat: opened in Berlin in 1895 (under 14 words, not a definition)', 'Opened in Berlin in 1895'], ['The encyclopedia does not mention it', ''], ['Automat', '']]) assert.equal(trueLine(said, 'Automat (restaurant)'), line, said);
  assert.deepEqual([...readLines('1. ok\n2) **Falls** for weeks before it lands.\n3. "Ties itself in a knot"\nand so on')], [[0, 'ok'], [1, 'Falls for weeks before it lands'], [2, 'Ties itself in a knot']]);
});
test('a plan, a link and the ways on are read as they were meant', () => {
  assert.deepEqual(readPlan(all.plan).map(s => [s.heading, s.panel]), [['The Rock That Points', ''], ['Heat Undoes It', ''], ['Never One Pole', '']]);
  assert.deepEqual(readPlan('Here is the plan.\n1. **Heat Undoes It** :: Curie, 770 degrees :: timeline\n- A rock: the first :: lodestone :: steps.'), [{ heading: 'Heat Undoes It', tells: 'Curie, 770 degrees', panel: 'timeline' }, { heading: 'A rock: the first', tells: 'lodestone', panel: 'steps' }]);
  for (const [raw, link] of /** @type {[string, any][]} */ ([['kelp|Kombu|thing', ['kelp', 'Kombu', 'thing']], ['kelp|Kombu', ['kelp', 'Kombu', '']], ['Kombu|thing', ['Kombu', 'Kombu', 'thing']], ['Kombu', ['Kombu', 'Kombu', '']], ['Panera v. Qdoba|Event|event', ['Panera v. Qdoba', '', 'event']], ['bees|Honey bee|creatures', ['bees', 'Honey bee', 'creature']]])) { const l = readLink(raw); assert.deepEqual([l.words, l.topic, l.kind], link, raw); }
  const ways = waysOfLines('Wait, let me choose.\n- [[Compass]] :: it made the open sea legible | thing\n- [[Aurora]] :: Wait, replaced below :: phenomenon\n- [[Spacecraft Tundra]] :: a made-up item, to be replaced by whatever this line becomes :: thing\n- [[Maglev]] :: trains that never touch their track :: thing\n???\nI\'m going to pass on writing the page, but here are three questions:\nWhy does heat destroy a magnet?');
  assert.deepEqual([ways.next, ways.questions], [[{ topic: 'Compass', hook: 'It made the open sea legible', kind: 'thing' }, { topic: 'Aurora', hook: '', kind: 'phenomenon' }, { topic: 'Spacecraft Tundra', hook: '', kind: 'thing' }, { topic: 'Maglev', hook: 'Trains that never touch their track', kind: 'thing' }], ['Why does heat destroy a magnet?']]);
  /* in every shape a writer has for one */
  for (const line of ['- [[Calvin cycle]] :: mapped with a lollipop flask :: mechanism', '3. [[Calvin cycle]] :: mapped with a lollipop flask :: mechanism', '[[Calvin cycle|mechanism]] :: mapped with a lollipop flask', '- [[Calvin cycle|Calvin cycle|mechanism]] :: mapped with a lollipop flask', '- Calvin cycle :: mapped with a lollipop flask :: mechanism', '- **[[Calvin cycle]]** :: mapped with a lollipop flask :: mechanism', '[[Calvin cycle]]: mapped with a lollipop flask | mechanism'])
    assert.deepEqual(waysOfLines(`Nine topics:\n${line}\n???\n- Why are leaves green?`), { next: [{ topic: 'Calvin cycle', hook: 'Mapped with a lollipop flask', kind: 'mechanism' }], questions: ['Why are leaves green?'] }, line);
  assert.equal(tailOf({ next: [], questions: [], hooks: [] }), '');
  assert.deepEqual([0, 1, 2, 3].map(n => ['Magnets', 'Umami', 'Qanat', 'Orca', 'Lichen', 'Vuvuzela', 'Sutton Hoo', 'Pangolin'].filter(t => asideAt(t) === n).length > 0), [true, true, true, true], 'a note for the margin is in no fixed place');
});
