/* The split writer (lib/split.js): a page in a few calls, streamed as one page's text in reading order. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { APICallError } from 'ai';
import { cardsOf, parseArticle } from '../src/shared/article.js';
import { articlesOf, digest, linkedIn, sourceFor } from '../lib/articles.js';
import { Lane } from '../lib/lane.js';
import { linkedNames } from '../lib/linker.js';
import { HEAD_STOP, pageInput } from '../lib/prompts.js';
import { chosenTopics, firstParagraph, frameOfLines, headSoFar, openingAt, plannedTopics, splitPage, tailOf, titlesOf, topicsOfLines, waysOfLines } from '../lib/split.js';
import { client, pageBody } from './helpers.js';

const input = pageInput({ title: 'Magnets', lens: 'encyclopedic' });
/* each call's answer in the page's own lines */
const facts = '!!!\nOldest :: lodestone, 600 BC\nStrongest :: 45 tesla\nPoles :: never one alone\n';
const opening = 'A magnet pulls iron across a gap with nothing between. The lodestone showed it first, three thousand years ago.';
const all = {
  head: `# Magnets :: thing\n> Invisible hands that move iron.\n${facts}---\n${opening}`,
  plan: '[[Lodestone]] :: thing\n[[Curie temperature]] :: phenomenon\n[[Magnet]] :: thing\n[[Permanent magnet pole]] :: thing',
  body: '## Heat undoes it\n\nAbove the [[Curie temperature]] the order inside melts, and the pull is gone. Iron loses it at 770 degrees.',
  next: '===\n- [[Compass]] :: thing\n- [[Aurora]] :: phenomenon\n- [[Magnetic hill of Atlantis]] :: place\n???\nWhy does heat destroy a magnet?\nCan a magnet have only one pole?\nHow strong is the strongest magnet?',
  hooks: '[[Compass]] :: the needle that made the sea legible\n[[Aurora]] :: what a magnetic planet does with sunlight\n[[Lodestone]] :: a rock that finds north\n[[Curie temperature]] :: the heat at which order melts',
  nearest: 'Magnet\nMagnetism',
};
/* what Wikipedia would say: an article on magnets, and of the topics, that two have none and "Magnet" is the page's own */
const article = { titles: ['Magnet'], text: 'A magnet is a material that makes a magnetic field. Lodestones were known by 600 BC.', brief: 'A magnet is a material.', links: ['Lodestone', 'Ferrite'], exact: true };
/** @param {Record<string, string>} [more] names that have an article too @param {any} [source] */
const known = (more = {}, source = article) => ({
  sourceFor: /** @type {any} */ (async () => source),
  articlesOf: /** @type {any} */ (async (/** @type {string[]} */ names, /** @type {any} */ o = {}) => {
    /** @type {Record<string, string>} */ const has = { Magnets: 'Magnet', Magnet: 'Magnet', Lodestone: 'Lodestone', 'Curie temperature': 'Curie temperature', Compass: 'Compass', Aurora: 'Aurora', ...more };
    return new Map(names.filter(n => has[n]).map(n => [n, { article: has[n], part: false, ...(o.intros ? { intro: `${n}, as its article opens.` } : {}) }]));
  }),
});
/** which call a prompt is @param {string} all */
const callOf = all => (all.includes('Write the top of the page') ? 'head' : all.includes('Choose topics for a page') ? 'plan' : all.includes('You write the rest of one page') ? 'body' : all.includes('Choose what its reader might open next') ? 'next' : all.includes('Which articles in the English') ? 'nearest' : 'hooks');

/** A model that answers each call in small pieces, as a writer streams, and notes each call and how many were still
    streaming when it began. An answer may be a list, one for each time it is asked. @param {Record<string, any>} answers @param {any[]} seen */
const writer = (answers, seen) => {
  let open = 0;
  return {
    specificationVersion: 'v4', provider: 'test', modelId: 'test', supportedUrls: {},
    async doGenerate() { throw new Error('streams only'); },
    /** @param {any} o */
    async doStream(o) {
      const prompt = JSON.stringify(o.prompt), which = callOf(prompt);
      seen.push({ which, max: o.maxOutputTokens, stop: o.stopSequences, open, prompt });
      const given = answers[which], a = Array.isArray(given) ? given[Math.min(given.length, seen.filter(s => s.which === which).length) - 1] : given; if (a instanceof Error) throw a;
      const text = typeof a === 'string' ? a : a.text, finish = a.finish || 'stop'; let i = 0; open++;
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
  };
};
/** @param {Record<string, any>} answers @param {{ page?: any, wiki?: any, lane?: Lane, signal?: AbortSignal }} [o] */
async function write(answers, { page = input, wiki = known(), lane = new Lane(), signal } = {}) {
  /** @type {any[]} */ const seen = []; /** @type {unknown[]} */ const errors = []; /** @type {string[]} */ const chunks = [];
  const r = splitPage({ model: /** @type {any} */ (writer(answers, seen)), input: page, maxTokens: 3000, onError: ({ error }) => { errors.push(error); }, wiki, lane, abortSignal: signal });
  for await (const c of r.textStream) chunks.push(c);
  return { text: chunks.join(''), chunks, seen, errors, reason: await r.finishReason, usage: await r.totalUsage, notes: r.notes, free: lane.free };
}
const links = (/** @type {string} */ t) => [...t.matchAll(/\[\[([^\]]+)\]\]/g)].map(m => m[1]);
const written = `# Magnets :: thing\n> Invisible hands that move iron.\n${facts}+++\n[[Lodestone]] :: thing\n[[Curie temperature]] :: phenomenon\n---\n${opening.replace('lodestone', '[[lodestone|Lodestone]]')}\n\n${all.body}\n\n===\n- [[Compass]] :: the needle that made the sea legible :: thing\n- [[Aurora]] :: what a magnetic planet does with sunlight :: phenomenon\n- [[Lodestone]] :: a rock that finds north :: thing\n- [[Curie temperature]] :: the heat at which order melts :: phenomenon\n???\nWhy does heat destroy a magnet?\nCan a magnet have only one pole?\nHow strong is the strongest magnet?\n&&&\n[[Lodestone]] :: a rock that finds north\n[[Curie temperature]] :: the heat at which order melts\nSource :: Magnet\n`;

test('a page in a few calls reads as one page: only real topics are linked, and never the page itself', async () => {
  const w = await write(all); assert.deepEqual(w.errors, []);
  assert.equal(w.text, written);
  assert.deepEqual([w.reason, w.errors, w.notes, w.free], ['stop', [], { source: 'exact' }, new Lane().free], 'every place in the queue is given back');
  assert.deepEqual([w.seen.slice(0, 4).map(s => s.which).sort(), w.seen.slice(4).map(s => s.which).sort()], [['head', 'plan', 'plan', 'plan'], ['body', 'hooks', 'next']]);
  assert.ok(w.seen[3].open >= 1 && w.seen[5].open >= 1, 'the top and the topics are written at once, then the body and the ways on');
  const body = w.seen.find(s => s.which === 'body');
  assert.deepEqual([w.seen.find(s => s.which === 'head').stop, body.max], [HEAD_STOP, 3000]);
  assert.ok(body.prompt.includes(opening) && body.prompt.includes('truly does: [[Curie temperature]]'), 'the body hears the opening, and which topics it left');
  for (const s of w.seen) assert.equal(s.prompt.includes('Lodestones were known by 600 BC'), s.which === 'head' || s.which === 'body', `${s.which} reads the article`);
  for (const s of w.seen.filter(s => s.which === 'plan')) assert.ok(s.prompt.includes('by these exact names: Lodestone; Ferrite'), 'topics come from what the article links');
  assert.ok(w.seen.find(s => s.which === 'hooks').prompt.includes('[[Compass]]: Compass, as its article opens.'), 'a line on a topic is written from its own article');
  assert.deepEqual([w.usage.inputTokens, w.usage.outputTokens, w.usage.inputTokenDetails.cacheReadTokens], [700, 70, 280], 'what all seven used');
  const A = parseArticle(w.text, false);
  assert.deepEqual([A.title, A.kind, A.keyFacts.length, A.bodyDone, cardsOf(A).length, A.questions.length, A.sources], ['Magnets', 'thing', 3, true, 4, 3, ['Magnet']]);
  /* above the body, only whole lines go out, and the last fact before the topics are in */
  let sofar = ''; for (const c of w.chunks) { sofar += c; if (!sofar.includes('\n---\n')) assert.ok(sofar.endsWith('\n'), `a head line went out unfinished: ${JSON.stringify(sofar.slice(-40))}`); }
  assert.ok(w.chunks.some(c => c.endsWith('+++\n')), 'before the topics');
  /* the writer's slips: a preamble, no "---", a body that repeats the title and deck, kinds inside the brackets */
  const slipped = await write({ ...all, head: `Here it is.\n${all.head.replace('---\n', '\n')}\n\nA second paragraph nobody asked for.`, plan: all.plan.replace(/\]\] :: (\w+)/g, ' :: $1]]'), body: `# Magnets\n> Invisible hands that move iron.\n---\n${all.body}`, next: all.next.replace('===\n', '') });
  assert.deepEqual([slipped.errors.map(String), slipped.reason], [[], 'stop']);
  assert.equal(slipped.text, written);
});
test('when Wikipedia does not answer, the page is written with names from our own list, and says it is unchecked', async () => {
  const w = await write({ ...all, plan: [...['Compass', 'Iron', 'Electromagnetism', 'Aurora', 'Cobalt', 'Michael Faraday'], 'Magnetic hill of Atlantis'].map(t => `[[${t}]] :: thing`).join('\n') }, { wiki: { sourceFor: async () => null, articlesOf: async () => null } });
  assert.equal(w.reason, 'stop'); assert.deepEqual(w.notes, { unchecked: true }); assert.ok(!w.text.includes('Source ::'));
  assert.ok(!links(w.text.split('\n---\n')[0]).includes('Magnetic hill of Atlantis'));
});
test('a body cut off at the limit ends there, with no ways on', async () => {
  const cut = await write({ ...all, body: { text: all.body.slice(0, 90), finish: 'length' } });
  assert.equal(cut.reason, 'length'); assert.ok(cut.text.endsWith(all.body.slice(0, 90)));
});
test('a failing call is handed on as a failing stream is, and nothing half-built follows it', async () => {
  const no = new Error('credit balance is too low');
  const early = await write({ ...all, head: no }); assert.deepEqual([early.text, early.reason, String(early.errors[0])], ['', 'error', 'Error: credit balance is too low']);
  const plan = await write({ ...all, plan: no }); assert.equal(plan.reason, 'error');
  assert.ok(!plan.seen.some(s => s.which === 'body') && !plan.text.includes('\n---\n'), 'no body without its topics');
  const late = await write({ ...all, next: no }); assert.deepEqual([late.reason, late.errors.length], ['error', 1]);
  assert.ok(late.text.endsWith(all.body.split('\n').at(-1) || ''), 'the body stays as it was written');
  const one = await write({ ...all, plan: [no, all.plan] }); assert.deepEqual([one.reason, one.text], ['stop', written], 'one list of topics is enough');
});
test('a call the provider is too busy for is asked again, and a page waits its turn rather than fail', async () => {
  const busy = new APICallError({ message: "Number of concurrent requests across all models has exceeded your organization's limit.", url: 'x', requestBodyValues: {}, statusCode: 429 });
  const w = await write({ ...all, head: [busy, all.head], body: [busy, busy, all.body] }); assert.deepEqual([w.reason, w.errors, w.text], ['stop', [], written]);
  const over = new APICallError({ message: 'You have reached your API usage limits', url: 'x', requestBodyValues: {}, statusCode: 429 });
  const spent = await write({ ...all, head: over }); assert.deepEqual([spent.reason, spent.seen.filter(s => s.which === 'head').length], ['error', 1], 'out of money is not busy');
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
  const r = splitPage({ model: /** @type {any} */ (writer(all, seen)), input, maxTokens: 3000, wiki: known(), lane, abortSignal: ac.signal });
  for await (const c of r.textStream) if (c.includes('---')) ac.abort();
  await new Promise(f => setTimeout(f, 20)); assert.equal(lane.free, new Lane().free); assert.equal(await r.finishReason, 'error');
});

/* through the endpoint, as production's own writer and a reader's key each reach it */
test("Dorkhub's own writer writes a page in a few calls and keeps it; a reader's key writes it in one", async () => {
  /** @type {any[]} */ const seen = []; const via = (/** @type {string} */ v, /** @type {any} */ answers = all) => ({ id: 'anthropic/claude-haiku-5.5', model: writer(answers, seen), byok: v === 'reader' ? 'anthropic' : null, via: v });
  const more = ['Lorentz force', 'Ferrite', 'Domain wall', 'Magnetar'], wiki = known(Object.fromEntries(more.map(t => [t, t])));
  const whole = { ...all, plan: `${all.plan}\n${more.map(t => `[[${t}]] :: thing`).join('\n')}`, body: `${all.body}\n\n${'The pull reaches further than it looks. '.repeat(60)}` };
  const c = client({ writer: via('anthropic', whole), wiki }), first = await c.call(pageBody('Magnets'));
  assert.ok(first.text.startsWith('# Magnets :: thing\n>') && first.text.endsWith('Source :: Magnet\n'), JSON.stringify(first.text.slice(-80))); assert.equal(first.tail, null); assert.equal(seen.length, 7);
  assert.deepEqual([c.logs.at(-1).split, c.logs.at(-1).end, c.logs.at(-1).in, c.logs.at(-1).source, 'unchecked' in c.logs.at(-1)], [true, 'ok', 700, 'exact', false]);
  assert.ok(!JSON.stringify(c.logs).includes('agnet'), 'the log never names a topic');
  assert.equal((await c.call(pageBody('Magnets'))).headers.get('x-dh-cache'), 'hit'); assert.equal(seen.length, 7, 'kept for the next reader');
  await client({ writer: via('reader') }).call(pageBody('Magnets')); assert.equal(seen.length, 8, "a reader's key pays for one call");
  /* it fails before its first word: the page costs the reader nothing */
  const f = client({ writer: via('anthropic', { ...all, head: new Error('overloaded') }), env: { DH_TRIAL_PAGES: '1' }, wiki });
  assert.ok((await f.call(pageBody('Magnets'))).status >= 500); await new Promise(r => setTimeout(r, 10));
  assert.ok((await f.call(pageBody('Magnets'))).status >= 500, 'still not 402: the page was given back');
  /* it fails after: what was written stays, and the reader is told */
  const half = await client({ writer: via('anthropic', { ...all, body: new Error('overloaded') }), wiki }).call(pageBody('Magnets'));
  assert.ok(half.text.startsWith('# Magnets :: thing') && half.tail.error, JSON.stringify(half.tail));
});

/* to Anthropic, as production sends it (no network: a fetch that answers in server-sent events) */
const sse = (/** @type {string} */ text) => {
  const ev = (/** @type {string} */ t, /** @type {object} */ d) => `event: ${t}\ndata: ${JSON.stringify({ type: t, ...d })}\n\n`;
  return ev('message_start', { message: { id: 'm', type: 'message', role: 'assistant', model: 'claude-haiku-5-5', content: [], stop_reason: null, usage: { input_tokens: 100, output_tokens: 1, cache_read_input_tokens: 40, cache_creation_input_tokens: 0 } } })
    + ev('content_block_start', { index: 0, content_block: { type: 'text', text: '' } })
    + [...text.matchAll(/[\s\S]{1,9}/g)].map(m => ev('content_block_delta', { index: 0, delta: { type: 'text_delta', text: m[0] } })).join('')
    + ev('content_block_stop', { index: 0 }) + ev('message_delta', { delta: { stop_reason: 'end_turn' }, usage: { output_tokens: 20 } }) + ev('message_stop', {});
};
test('to Anthropic: every call asks for plain text, with thinking off and its shared part cached', async () => {
  const { createAnthropic } = await import('@ai-sdk/anthropic');
  const { writerSettings } = await import('../lib/ai.js');
  /** @type {any[]} */ const sent = [];
  const fetch = /** @type {any} */ (async (/** @type {any} */ _url, /** @type {any} */ init) => {
    const b = JSON.parse(init.body); b.which = callOf(JSON.stringify(b.messages)); sent.push(b);
    return new Response(sse(/** @type {any} */ (all)[b.which]), { headers: { 'content-type': 'text/event-stream' } });
  });
  const r = splitPage({ model: createAnthropic({ apiKey: 'sk-ant-test', fetch })('claude-haiku-5-5'), input, maxTokens: 3000, providerOptions: writerSettings('anthropic/claude-haiku-5.5').options, wiki: known() });
  let text = ''; for await (const c of r.textStream) text += c;
  assert.equal(text, written);
  assert.deepEqual(sent.map(b => [b.output_config?.format?.type ?? 'text', b.thinking?.type, b.messages[0].content[0].cache_control?.type]), Array(7).fill(['text', 'disabled', 'ephemeral']));
  assert.deepEqual([(await r.totalUsage).inputTokenDetails.cacheReadTokens, await r.finishReason], [280, 'stop']);
});

test('names are asked of Wikipedia once, with nothing but the names', async () => {
  /** @type {any[]} */ const asked = []; /** @param {any} body @param {number} [status] */ const said = (body, status = 200) => /** @type {any} */ (async (/** @type {string} */ url, /** @type {any} */ init) => { asked.push([new URL(url), init]); return new Response(JSON.stringify(body), { status }); });
  /* as it answered on 2026-12-22, with "Keiko", which means several things */
  const answer = { query: { normalized: [{ from: 'whale fall', to: 'Whale fall' }], redirects: [{ from: 'Dichotomy paradox', to: "Zeno's paradoxes", tofragment: 'Dichotomy paradox' }, { from: 'Killer whale', to: 'Orca' }], pages: [{ title: 'Whale Fall', missing: true }, { title: 'Orca' }, { title: "Zeno's paradoxes" }, { title: 'Whale fall' }, { title: 'Puma concolor cousin', missing: true }, { title: 'Keiko', pageprops: { disambiguation: '' } }] } };
  const found = await articlesOf(['Orca', 'Killer whale', 'Dichotomy paradox', 'Whale Fall', 'Puma concolor cousin', 'Keiko', 'a|b', 'Orca'], { fetch: said(answer) });
  assert.deepEqual([...(found || [])], [['Orca', { article: 'Orca', part: false }], ['Killer whale', { article: 'Orca', part: false }], ['Dichotomy paradox', { article: "Zeno's paradoxes", part: true }], ['Whale Fall', { article: 'Whale fall', part: false }]]);
  assert.equal(asked.length, 1); assert.equal(asked[0][0].host, 'en.wikipedia.org');
  assert.equal(asked[0][0].searchParams.get('titles'), 'Orca|Killer whale|Dichotomy paradox|Whale Fall|Puma concolor cousin|Keiko|Whale fall');
  assert.deepEqual([await articlesOf(['Orca'], { fetch: said({}, 429) }), await articlesOf(['Orca'], { fetch: said({ error: {} }) }), await articlesOf(['Orca'], { fetch: async () => { throw new Error('offline'); } })], [null, null, null], 'no answer is no answer, never "none of them"');
  assert.deepEqual(await articlesOf([], { fetch: said({}) }), new Map()); assert.equal(asked.length, 3);
  /* with how each article opens, for more names than one request may ask of */
  asked.length = 0; const many = Array.from({ length: 24 }, (_, i) => `T${i}`);
  const opens = await articlesOf(many, { intros: true, fetch: /** @type {any} */ (async (/** @type {string} */ url) => { asked.push(url); const titles = (new URL(url).searchParams.get('titles') || '').split('|'); return new Response(JSON.stringify({ query: { pages: titles.map(title => ({ title, extract: `${title} is\na thing.` })) } })); }) });
  assert.deepEqual([asked.length, opens?.size, opens?.get('T23')], [2, 24, { article: 'T23', part: false, intro: 'T23 is a thing.' }]);
});
test('a page is written from its own article, or the ones its writer would read first', async () => {
  /** @type {Record<string, any>} */ const wiki = { Orca: { title: 'Orca', extract: 'The orca is a dolphin.\n\n\n== Range ==\nAll oceans.\n\n\n== References ==\nNone.', revisions: [{ slots: { main: { content: "The '''orca''' is a [[Oceanic dolphin|dolphin]]. [[File:Orca.jpg|thumb]] [[Whaling]]" } } }] }, Mercury: { title: 'Mercury', extract: 'Mercury may refer to:', pageprops: { disambiguation: '' } }, Petrichor: { title: 'Petrichor', extract: 'Petrichor is the smell of rain on dry soil.' }, Geosmin: { title: 'Geosmin', extract: 'Geosmin is an earthy compound.' }, Submarine: { title: 'Submarine', extract: 'A submarine dives.' } };
  let named = 0; const fetch = /** @type {any} */ (async (/** @type {string} */ url) => { const t = new URL(url).searchParams.get('titles') || ''; return new Response(JSON.stringify({ query: { pages: [wiki[t] || { title: t, missing: true }] } })); });
  const from = (/** @type {any} */ page, /** @type {string[]} */ titles = []) => sourceFor(pageInput(page), async () => { named++; return titles; }, { fetch });
  assert.deepEqual(await from({ title: 'orca' }), { titles: ['Orca'], text: 'The orca is a dolphin.\n\nRange: All oceans.', brief: 'The orca is a dolphin.\n\nRange: All oceans.', links: ['Oceanic dolphin'], exact: true }); assert.equal(named, 0);
  const rain = await from({ title: 'The smell of rain' }, ['Petrichor', 'Smell of rain (weather)', 'Geosmin']);
  assert.deepEqual([rain?.titles, rain?.exact, rain?.text], [['Petrichor', 'Geosmin'], false, 'On Petrichor: Petrichor is the smell of rain on dry soil.\n\nOn Geosmin: Geosmin is an earthy compound.']);
  assert.deepEqual((await from({ title: 'Mercury', ctx: 'Thermometer' }, ['Orca']))?.titles, ['Orca'], 'a name that means several things is no article');
  assert.deepEqual((await from({ title: 'Why do orcas sing?', q: true }, ['Orca']))?.titles, ['Orca']);
  assert.deepEqual((await from({ bridge: ['Orca', 'Submarine'] }))?.titles, ['Orca', 'Submarine']);
  assert.equal(await from({ title: 'Zxqqv blorp' }), null); assert.equal(await sourceFor(pageInput({ title: 'Orca' }), async () => [], { fetch: async () => { throw new Error('offline'); } }), null);
  assert.deepEqual(titlesOf('1. Petrichor\n- "Geosmin"\n\nnone'), ['Petrichor', 'Geosmin']); assert.deepEqual(titlesOf('none'), []);
  /* the names an article links, in the order the writer meets them: things, not files, years or what was cut away */
  assert.deepEqual(linkedIn('[[600 BC]] [[Curie temperature#History|Curie point]] [[lodestone]]s [[Lodestone]] [[Category:Magnets]] [[Compass]] {{x|[[1820]]}}', 'By 600 BC lodestones were known. The Curie point came later, in 1820.'), ['Lodestone', 'Curie temperature']);
  /* a long article is cut to size: its opening and something of every section, ending on whole sentences */
  const long = `${'An opening sentence. '.repeat(400)}\n\n\n== One ==\n${'First things. '.repeat(400)}\n\n\n== Two ==\n${'Second things. '.repeat(400)}\n\n\n== See also ==\nOther.`, cut = digest(long, 3000);
  assert.ok(cut.length <= 3000 && /One: First/.test(cut) && /Two: Second/.test(cut) && !/Other/.test(cut) && cut.endsWith('.'), String(cut.length));
  assert.ok((digest(long, 3000, 'Two').match(/Second/g) || []).length > (cut.match(/Second/g) || []).length, 'most of the section its name leads to');
});
test('the topics worth linking are real, each once, and never the page itself', () => {
  const l = (/** @type {string[]} */ ...names) => names.map(topic => ({ topic, kind: 'thing' })); const names = (/** @type {any[]} */ t) => t.map(x => x.topic);
  const lead = (/** @type {Record<string, string>} */ o) => new Map(Object.entries(o).map(([k, v]) => [k, { article: v.replace('#', ''), part: v.endsWith('#') }]));
  assert.deepEqual(names(chosenTopics('Orca', [l('Killer whale', 'Echolocation', 'Pod life'), l('Orcas', 'Salish Sea', 'Echolocation')], lead({ Orca: 'Orca', 'Killer whale': 'Orca', Orcas: 'Orca', Echolocation: 'Animal echolocation', 'Salish Sea': 'Salish Sea' }))), ['Echolocation', 'Salish Sea'], 'what both lists name goes first');
  assert.deepEqual(names(chosenTopics("Zeno's paradoxes", [l('Dichotomy paradox', 'Arrow paradox')], lead({ "Zeno's paradoxes": "Zeno's paradoxes", 'Dichotomy paradox': "Zeno's paradoxes#", 'Arrow paradox': "Zeno's paradoxes#" }))), ['Dichotomy paradox', 'Arrow paradox'], 'a part of the page is a topic of its own');
  assert.deepEqual(names(chosenTopics('Laughing gas', [l('Anesthesia', 'Anaesthesia')], lead({ Anesthesia: 'Anesthesia', Anaesthesia: 'Anesthesia' }))), ['Anesthesia'], 'one thing under two spellings is linked once');
  assert.deepEqual(names(chosenTopics('Chladni figures', [l('Ernst Chladni')], lead({ 'Chladni figures': 'Ernst Chladni#', 'Ernst Chladni': 'Ernst Chladni' }))), ['Ernst Chladni'], 'nor is a page that is only a part of another the whole of it');
  assert.equal(chosenTopics('X', [l(...Array.from({ length: 30 }, (_, i) => `T${i}`))], new Map(Array.from({ length: 30 }, (_, i) => [`T${i}`, { article: `T${i}`, part: false }]))).length, 16);
  /* a kind from whichever list gives one we use, else the nearest to the writer's own word */
  const kinds = [['Yeast', 'organism', 'organism'], ['Pepsin', 'enzyme', ''], ['Dashi', 'dish', 'thing'], ['Rome', '', '']];
  assert.deepEqual(chosenTopics('X', [kinds.map(([topic, kind]) => ({ topic, kind })), kinds.map(([topic, , kind]) => ({ topic, kind }))], lead(Object.fromEntries(kinds.map(([t]) => [t, t])))).map(t => t.kind), ['creature', 'thing', 'thing', '']);
  assert.deepEqual(topicsOfLines('[[Pepsin]] :: enzyme\n[[Rome]] :: place\n[[Dashi]]').map(t => t.kind), ['enzyme', 'place', '']);
  const kindOfPage = (/** @type {string} */ line) => headSoFar(input, frameOfLines(`${line}\n> A deck.\n`)).split('\n')[0];
  assert.deepEqual(['# Magnets :: concept', '# Magnets :: constructed language', '# Magnets :: question', '# Magnets'].map(kindOfPage), ['# Magnets :: concept', '# Magnets :: thing', '# Magnets :: mystery', '# Magnets']);
  /* nobody to ask: our own list's names if they are enough, else whatever there is */
  assert.deepEqual(names(chosenTopics('Magnets', [l('Compass', 'Made up', 'Iron', 'Magnet')], null)), ['Compass', 'Made up', 'Iron']);
});
test('a planned topic the writer left plain is linked at its first mention, as it streams, never in a heading, a longer name or the page\'s own title', async () => {
  const { linkMentions, mentionLinker } = await import('../lib/linker.js');
  const topics = ['Low Earth orbit', 'Lodestone', 'Iridium 33 and Cosmos 2251 collision', 'Orbit'];
  const text = '## Low Earth orbit crowds\nA lodestone hangs in low Earth orbit. The Iridium 33 and Cosmos 2251 collision left low Earth orbit worse. An orbit decays.\n\nThe [[Orbit|orbit]] again, and a lodestone again.';
  const once = linkMentions(topics, text);
  assert.equal(once, '## Low Earth orbit crowds\nA [[lodestone|Lodestone]] hangs in [[low Earth orbit|Low Earth orbit]]. The [[Iridium 33 and Cosmos 2251 collision]] left low Earth orbit worse. An [[orbit|Orbit]] decays.\n\nThe [[Orbit|orbit]] again, and a lodestone again.');
  assert.equal(linkMentions(['Lodestone'], 'The [[Lodestone|stone]] and a lodestone.'), 'The [[Lodestone|stone]] and a lodestone.', 'linked by the writer first, left as it linked it');
  /* streamed in pieces of any size, it reads exactly as at once, and nothing passed on is ever taken back */
  for (let n = 1; n <= 13; n++) {
    const L = mentionLinker(topics); let out = '';
    for (let i = 0; i < text.length; i += n) out += L.push(text.slice(i, i + n));
    assert.equal(out + L.end(), once, `in pieces of ${n}`);
  }
  const half = mentionLinker(['Lodestone']); assert.equal(half.push('A lode'), '', 'a word that may become a name waits'); assert.equal(half.push('stone pulls.') + half.end(), 'A [[lodestone|Lodestone]] pulls.');
  assert.equal(linkMentions(['Coral reef'], 'On [[coral reefs]], near [[Atlantis]] and [[the old city|Tyre]].'), 'On [[coral reefs|Coral reef]], near Atlantis and the old city.', 'a link to what the page never planned keeps only its words');
  assert.equal(linkMentions(['Emu', 'Vickers machine gun'], 'Emus ran. Two Vickers machine guns fired.'), '[[Emus|Emu]] ran. Two [[Vickers machine guns|Vickers machine gun]] fired.', 'a planned topic in its plural');
  /* a planned topic inside the page's own title stays plain there, however the title streams in */
  const own = 'Ball lightning drifts through walls. Some say ordinary lightning makes it.';
  const ownOnce = linkMentions(['Lightning'], own, ['Ball lightning']);
  assert.equal(ownOnce, 'Ball lightning drifts through walls. Some say ordinary [[lightning|Lightning]] makes it.');
  for (let n = 1; n <= 9; n++) {
    const L = mentionLinker(['Lightning'], ['Ball lightning']); let out = '';
    for (let i = 0; i < own.length; i += n) out += L.push(own.slice(i, i + n));
    assert.equal(out + L.end(), ownOnce, `the title in pieces of ${n}`);
  }
});

test('the ways on have hooks only for topics the text links, by the names the plan gives them', async () => {
  assert.deepEqual(linkedNames(['Lodestone', 'Curie temperature'], 'A [[lodestone|Lodestone]], [[the Curie point|Curie temperature]] and [[Lodestone]] again.'), ['Lodestone', 'Curie temperature']);
  const w = await write({ ...all, body: 'Heat undoes it.' }); assert.ok(!w.text.split('\n&&&\n')[1].includes('Curie'), 'a planned topic the body never reached gets no hook');
});

test("the top's lines are read however Haiku slips, and each goes out as soon as it is whole", () => {
  const frame = { title: 'Magnets', kind: 'thing', deck: 'Invisible hands that move iron.', facts: [{ label: 'Oldest', value: 'lodestone, 600 BC' }, { label: 'Strongest', value: '45 tesla' }, { label: 'Poles', value: 'never one alone' }], links: [] };
  const top = `# Magnets :: thing\n> Invisible hands that move iron.\n${facts}`;
  assert.deepEqual(frameOfLines(top), frame);
  /* a preamble above the title, the format's names as labels, a deck after the facts: the same frame */
  const slipped = `Here is the head.\n\n${top.replace('!!!', 'Key facts:')}> a second deck\n`; assert.deepEqual(frameOfLines(slipped), frame);
  /* the facts with one colon, a bar or a colon too many, numbered or bold, as 3 of 88 live frames wrote them */
  const loose = top.replace('Oldest :: ', 'Oldest: ').replace('Strongest :: ', '1. **Strongest** | ').replace('Poles :: ', 'Poles: :: '); assert.deepEqual(frameOfLines(loose), frame);
  /* where the opening begins, with its marker or without, and where it ends */
  for (const t of [`${top}---\n${opening}`, `${top}\n${opening}`]) assert.equal(t.slice(openingAt(t)).trim(), opening);
  assert.equal(openingAt(top), -1); assert.equal(firstParagraph(`\n${opening}\n\nMore.`), opening); assert.equal(firstParagraph(`${opening}\n## Next`), opening);
  const at = (/** @type {string} */ t) => headSoFar(input, frameOfLines(t, false), false);
  assert.equal(at('# Magnets :: th'), '', 'nothing before the title line is whole');
  assert.equal(at('# Magnets :: thing\n> Invisible hands that move iron.\n'), '# Magnets :: thing\n> Invisible hands that move iron.\n', 'then the deck');
  assert.ok(at(top.slice(0, top.indexOf('Strongest'))).endsWith('!!!\nOldest :: lodestone, 600 BC\n'), 'then each fact');
  /* written a character at a time, slipped or not, the top only grows, and ends as the whole frame's */
  for (const t of [top, slipped, loose]) {
    let shown = ''; for (let i = 1; i <= t.length; i++) { const head = at(t.slice(0, i)); assert.ok(head.startsWith(shown), `rewritten at ${i}: ${JSON.stringify(head.slice(-60))}`); shown = head; }
    assert.ok(headSoFar(input, frameOfLines(t), true).startsWith(shown));
  }
  assert.deepEqual(frameOfLines('Sure! Writing it now.'), { title: '', kind: '', deck: '', facts: [], links: [] }, 'no title line, no frame');
  /* a page never plans itself, however its plan words its name */
  assert.deepEqual(plannedTopics(pageInput({ title: 'Venus flytraps' }), { links: [{ topic: 'Venus flytrap', kind: 'creature' }, { topic: 'The Venus flytraps', kind: 'creature' }, { topic: 'Sundew', kind: 'creature' }] }).map(l => l.topic), ['Sundew']);
});
test("a list of topics and the ways on are read however Haiku slips", () => {
  const want = [{ topic: 'Lodestone', kind: 'thing' }, { topic: 'Curie temperature', kind: 'phenomenon' }];
  for (const t of ['[[Lodestone]] :: thing\n[[Curie temperature]] :: phenomenon', '[[Lodestone :: thing]]\n[[Curie temperature :: phenomenon]]', '# Magnets :: thing\n+++\n1. Lodestone :: thing\n- Curie temperature (phenomenon)']) assert.deepEqual(topicsOfLines(t), want, JSON.stringify(t));
  assert.deepEqual(topicsOfLines('Lodestone\nMercury (planet)\nThat is the list.\n'), [{ topic: 'Lodestone', kind: '' }, { topic: 'Mercury (planet)', kind: '' }], 'parentheses that are the name\'s own, and a sentence is no topic');
  assert.deepEqual(topicsOfLines(''), []);
  const end = `${all.next.replace('thing\n', 'the needle :: thing\n')}\n&&&\n[[Lodestone]] :: a rock that finds north\n[[Curie temperature]] :: the heat at which order melts`, ways = waysOfLines(end); assert.deepEqual([ways.next.map(n => n.topic), ways.questions.length, ways.hooks.map(h => h.topic)], [['Compass', 'Aurora', 'Magnetic hill of Atlantis'], 3, ['Lodestone', 'Curie temperature']]);
  /* the "===" left out, as 43 of 44 live ends did, with a first kind outside the list or no kinds at all */
  for (const t of [end.replace('===\n', '').replace(':: thing\n', ':: material\n'), end.replace('===\n', '').replace(/ :: (?:thing|phenomenon|place)\n/g, '\n')]) assert.deepEqual(waysOfLines(t).next.map(n => n.topic), ways.next.map(n => n.topic), t.slice(0, 40));
  assert.equal(links(tailOf({ next: [...'ABCDEFGH'].map(topic => ({ topic, hook: 'h', kind: '' })), questions: [], hooks: [] })).length, 6, 'six are shown');
});
