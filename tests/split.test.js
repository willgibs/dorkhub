/* The split writer (lib/split.js): a page in its several calls, streamed as one page's text in reading order. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cardsOf, parseArticle } from '../src/shared/article.js';
import { linkedNames } from '../lib/linker.js';
import { HEAD_STOP, PLAN_STOP, pageInput } from '../lib/prompts.js';
import { client, pageBody } from './helpers.js';
import { agreedTopics, bodyOf, frameOfLines, headSoFar, moreTail, namesOfLines, ownTopic, pageFromParts, planOfLines, plannedTopics, splitPage, tailSoFar, waysOfLines, waysRequest } from '../lib/split.js';

const input = pageInput({ title: 'Magnets', lens: 'encyclopedic' });
/* the head and the plan as their calls write them: the page's own head lines */
const headText = '# Magnets :: thing\n> Invisible hands that move iron.\n!!!\nOldest :: lodestone, 600 BC\nStrongest :: 45 tesla\nPoles :: never one alone';
const planText = '# Magnets :: thing\n+++\n[[Lodestone]] :: thing\n[[Curie temperature]] :: phenomenon\n[[Magnets]] :: thing';
/* the whole frame in the page's lines, which the head's lines are read as */
const frameText = `${headText}\n${planText.slice(planText.indexOf('+++'))}`;
const frame = { title: 'Magnets', kind: 'thing', deck: 'Invisible hands that move iron.', facts: [{ label: 'Oldest', value: 'lodestone, 600 BC' }, { label: 'Strongest', value: '45 tesla' }, { label: 'Poles', value: 'never one alone' }], links: [{ topic: 'Lodestone', kind: 'thing' }, { topic: 'Curie temperature', kind: 'phenomenon' }, { topic: 'Magnets', kind: 'thing' }] };
const body = 'A magnet pulls iron across a gap with nothing between. The [[Lodestone]] showed it first, three thousand years ago, and sailors steered by it.\n\n## Heat undoes it\nAbove the [[Curie temperature]] the order inside melts, and the pull is gone. Iron loses it at 770 degrees.';
const ways = { next: [{ topic: 'Compass', hook: 'the needle that made the sea legible', kind: 'thing' }, { topic: 'Aurora', hook: 'what a magnetic planet does with sunlight', kind: 'phenomenon' }], questions: ['Why does heat destroy a magnet?', 'Can a magnet have only one pole?', 'How strong is the strongest magnet?'], hooks: [{ topic: 'Lodestone', hook: 'a rock that finds north' }, { topic: 'Curie temperature', hook: 'the heat at which order melts' }] };
/* the ways on as their call writes them: the page's own end lines */
const waysText = '===\n- [[Compass]] :: the needle that made the sea legible :: thing\n- [[Aurora]] :: what a magnetic planet does with sunlight :: phenomenon\n???\nWhy does heat destroy a magnet?\nCan a magnet have only one pole?\nHow strong is the strongest magnet?\n&&&\n[[Lodestone]] :: a rock that finds north\n[[Curie temperature]] :: the heat at which order melts';
/** which call a prompt is @param {string} all */
const callOf = all => (all.includes('write its head') ? 'head' : all.includes('choose the topics it links') ? 'plan' : all.includes('List the ten names closest') ? 'names' : all.includes('write the body of one page') ? 'body' : 'ways');

/** A model that answers each call in small pieces, as a writer streams, and notes each call: what it asked, and how many
    calls were still streaming when it began. @param {Record<string, any>} answers @param {any[]} seen */
const writer = (answers, seen) => {
  let open = 0;
  return {
    specificationVersion: 'v4', provider: 'test', modelId: 'test', supportedUrls: {},
    async doGenerate() { throw new Error('streams only'); },
    /** @param {any} o */
    async doStream(o) {
      const all = JSON.stringify(o.prompt); const which = callOf(all);
      seen.push({ which, format: o.responseFormat?.type || 'text', max: o.maxOutputTokens, stop: o.stopSequences, open, prompt: all });
      const given = answers[which], a = Array.isArray(given) ? given[seen.filter(s => s.which === which).length - 1] : given; if (a instanceof Error) throw a;
      const text = typeof a === 'string' ? a : typeof a.text === 'string' ? a.text : JSON.stringify(a);
      const finish = a.finish || 'stop'; let i = 0; open++;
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
/** @param {Record<string, any>} answers */
async function write(answers, page = input) {
  /** @type {any[]} */ const seen = []; /** @type {unknown[]} */ const errors = []; /** @type {string[]} */ const chunks = [];
  const r = splitPage({ model: /** @type {any} */ (writer(answers, seen)), input: page, maxTokens: 3000, onError: ({ error }) => { errors.push(error); } });
  for await (const c of r.textStream) chunks.push(c);
  return { text: chunks.join(''), chunks, seen, errors, reason: await r.finishReason, usage: await r.totalUsage };
}
const all = { head: headText, plan: planText, names: 'Magnet :: same\nMagnetism :: own', body, ways: waysText };
/** @param {any[]} seen */
const order = seen => [seen.slice(0, 7).map(s => s.which).sort(), ...seen.slice(7).map(s => s.which)];
const first = ['head', 'names', ...Array(5).fill('plan')];

test('a page in four calls reads as the page one pass would have written', async () => {
  const w = await write({ ...all, body: `# Magnets\n> Invisible hands that move iron.\n\n${body}` });
  assert.deepEqual({ ...frameOfLines(headText), links: planOfLines(planText) }, frame, 'the head and plan lines read back as the frame');
  assert.deepEqual(waysOfLines(waysText), ways, 'the end lines read back as the ways on');
  assert.equal(w.text, pageFromParts(input, frame, body, ways), 'the joined page, the title and deck the body repeated left out');
  assert.deepEqual(order(w.seen), [first, 'body', 'ways'], "the head, the plan, asked for five times over, and the topic's other names, then the body, then the end lines");
  assert.ok(w.seen.every(s => s.format === 'text'), 'all as text');
  assert.equal(Math.max(...w.seen.slice(0, 7).map(s => s.open)), 6, 'the first seven are written at once');
  assert.equal(w.seen[7].open, 0, 'the body once all are done');
  assert.deepEqual([w.seen.find(s => s.which === 'head').stop, w.seen.find(s => s.which === 'plan').stop], [HEAD_STOP, PLAN_STOP], 'each stops where the next part would begin');
  assert.equal(w.seen[7].max, 3000, "the body may use the page's whole limit");
  assert.equal(w.reason, 'stop');
  assert.deepEqual([w.usage.inputTokens, w.usage.outputTokens, w.usage.inputTokenDetails.cacheReadTokens], [900, 90, 360], 'what all nine used');
  const A = parseArticle(w.text, false);
  assert.deepEqual([A.title, A.kind, A.keyFacts.length, A.bodyDone, cardsOf(A).map(c => c.target), A.questions.length], ['Magnets', 'thing', 3, true, ['Compass', 'Aurora'], 3]);
  assert.ok(!Object.keys(A.gloss).includes('magnets') || A.gloss.magnets.gloss === '', 'the page never plans itself');
  /* the head goes out a whole line at a time, its last fact as soon as the head is done: nothing shown is rewritten */
  let sofar = '';
  for (const c of w.chunks) { sofar += c; if (!sofar.includes('\n---\n')) assert.ok(sofar.endsWith('\n'), `a head line went out unfinished: ${JSON.stringify(sofar.slice(-40))}`); }
  assert.ok(w.chunks.some(c => c.endsWith('Poles :: never one alone\n+++\n')), 'the last fact goes out with the head, before the plan');
  assert.ok(w.seen[8].prompt.includes('links: Lodestone; Curie temperature'), 'the ways on hear which topics the body links');
});

test('a body cut off at the limit ends there', async () => {
  const cut = await write({ ...all, body: { text: body.slice(0, 120), finish: 'length' } });
  assert.equal(cut.reason, 'length');
  assert.deepEqual(order(cut.seen), [first, 'body'], 'no ways on for a body that did not finish');
  assert.ok(cut.text.endsWith(body.slice(0, 120)));
  assert.equal(bodyOf('```\n# T\n> d\n\nText.\n```'), 'Text.');
});

test('a failing call is handed on as a failing stream is, and nothing half-built follows it', async () => {
  const early = await write({ ...all, head: new Error('credit balance is too low') });
  assert.deepEqual([early.text, early.reason, String(early.errors[0])], ['', 'error', 'Error: credit balance is too low']);
  const plan = await write({ ...all, plan: new Error('overloaded') });
  assert.equal(plan.reason, 'error');
  assert.ok(!plan.seen.some(s => s.which === 'body') && !plan.text.includes('\n---\n'), 'no body without its plan');
  const late = await write({ ...all, ways: new Error('overloaded') });
  assert.equal(late.reason, 'error');
  assert.ok(late.text.endsWith(body.split('\n').at(-1) || ''), 'the body stays as it was written');
  assert.equal(late.errors.length, 1);
  const busy = new Error('too many at once'); const short = await write({ ...all, plan: [busy, planText, busy, planText, planText] });
  assert.deepEqual([short.text, short.reason, short.errors.length], [pageFromParts(input, frame, body, ways), 'stop', 0], 'a plan asked for five times can do without some of them');
  const nameless = await write({ ...all, names: new Error('overloaded') });
  assert.deepEqual([nameless.text, nameless.reason, nameless.errors.length], [pageFromParts(input, frame, body, ways), 'stop', 0], 'a page can do without its other names');
});

/* through the endpoint, as production's own writer and a reader's key each reach it */
test("Dorkhub's own writer writes a page in four calls and keeps it; a reader's key writes it in one", async () => {
  /** @type {any[]} */ const seen = []; const via = (/** @type {string} */ v, answers = all) => ({ id: 'anthropic/claude-haiku-5.5', model: writer(answers, seen), byok: v === 'reader' ? 'anthropic' : null, via: v });
  const whole = { ...all, plan: `${planText}\n${['Lorentz force', 'Ferrite', 'Domain wall', 'Magnetar'].map(t => `[[${t}]] :: thing`).join('\n')}`, body: `${body}\n\n${'The pull reaches further than it looks. '.repeat(60)}`, ways: waysText.replace('???', '- [[Gauss]] :: the unit and the man :: person\n- [[Railgun]] :: metal thrown by a field :: thing\n- [[Maglev]] :: a train that never touches its track :: thing\n???') };
  const c = client({ writer: via('anthropic', whole) }), first = await c.call(pageBody('Magnets'));
  assert.ok(first.text.startsWith(headText) && first.text.endsWith('melts\n'), JSON.stringify(first.text.slice(-80))); assert.equal(first.tail, null); assert.equal(seen.length, 9);
  assert.deepEqual([c.logs.at(-1).split, c.logs.at(-1).end, c.logs.at(-1).in], [true, 'ok', 900]);
  assert.equal((await c.call(pageBody('Magnets'))).headers.get('x-dh-cache'), 'hit'); assert.equal(seen.length, 9, 'kept for the next reader');
  await client({ writer: via('reader') }).call(pageBody('Magnets')); assert.equal(seen.length, 10, 'a reader\'s key pays for one call');
  /* it fails before its first word: the page costs the reader nothing */
  const f = client({ writer: via('anthropic', /** @type {any} */ ({ ...all, head: new Error('overloaded') })), env: { DH_TRIAL_PAGES: '1' } });
  assert.ok((await f.call(pageBody('Magnets'))).status >= 500); await new Promise(r => setTimeout(r, 10));
  assert.ok((await f.call(pageBody('Magnets'))).status >= 500, 'still not 402: the page was given back');
  /* it fails after: what was written stays, and the reader is told */
  const half = await client({ writer: via('anthropic', /** @type {any} */ ({ ...all, body: new Error('overloaded') })) }).call(pageBody('Magnets'));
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
test('to Anthropic: every call asks for plain text, the head and the plan stop before what follows, and each has thinking off and its shared part cached', async () => {
  const { createAnthropic } = await import('@ai-sdk/anthropic');
  const { writerSettings } = await import('../lib/ai.js');
  /** @type {any[]} */ const sent = [];
  const fetch = /** @type {any} */ (async (/** @type {any} */ _url, /** @type {any} */ init) => {
    const b = JSON.parse(init.body); b.which = callOf(JSON.stringify(b.messages)); sent.push(b);
    return new Response(sse(/** @type {any} */ (all)[b.which]), { headers: { 'content-type': 'text/event-stream' } });
  });
  const r = splitPage({ model: createAnthropic({ apiKey: 'sk-ant-test', fetch })('claude-haiku-5-5'), input, maxTokens: 3000, providerOptions: writerSettings('anthropic/claude-haiku-5.5').options });
  let text = ''; for await (const c of r.textStream) text += c;
  assert.equal(text, pageFromParts(input, frame, body, ways));
  assert.deepEqual(sent.map(b => [b.output_config?.format?.type ?? 'text', b.thinking?.type, b.messages[0].content[0].cache_control?.type]), Array(9).fill(['text', 'disabled', 'ephemeral']));
  assert.deepEqual(Object.fromEntries(sent.map(b => [b.which, b.stop_sequences])), { head: HEAD_STOP, plan: PLAN_STOP, names: undefined, body: undefined, ways: undefined }, 'only the head and the plan have a place to stop');
  assert.deepEqual([(await r.totalUsage).inputTokenDetails.cacheReadTokens, await r.finishReason], [360, 'stop']);
});

/* the names are from three live lists for Guillotine (2026-12-22): a fast writer invents, but rarely the same thing twice */
test('a planned topic is one that most of the lists name, or two when those are few', () => {
  const l = (/** @type {string[]} */ ...names) => names.map(topic => ({ topic, kind: 'thing' }));
  const names = (/** @type {any[]} */ lists) => agreedTopics(lists).map(x => x.topic);
  assert.deepEqual(names([l("Doctor Crow's wine-barrel and ice", 'Death mask', 'Reign of Terror'), l('Reign of Terror', 'Bernard Hammer'), l('The Reign of Terror', 'Death masks', 'Halifax Gibbet')]), ['Reign of Terror', 'Death mask'], 'the most agreed on first');
  assert.deepEqual(names([l('Mercury (planet)'), l('Mercury (god)'), l('Mercury (planet)')]), ['Mercury (planet)'], 'worded as most lists do');
  assert.deepEqual(names([l('Invented thing', 'Invented thing'), l(), l()]), [], 'twice in one list is once');
  assert.deepEqual(names([l('Anything')]), ['Anything'], 'one list alone is taken as it is');
  const ten = [...'ABCDEFGHIJ'].map(x => `Topic ${x}`), five = (/** @type {string[]} */ most) => [l(...most, 'Octave Chevalier'), l(...most, 'Octave Chevalier'), l(...most), l(), l()];
  assert.deepEqual([names(five(ten)), names(five(ten.slice(0, 9)))], [ten, [...ten.slice(0, 9), 'Octave Chevalier']], 'two of five only fill a short plan');
});
/* the slips are from live pages (2026-12-22): a third of them linked themselves under another name */
test('a page never links itself under another name, in its plan, its text or its ways on', async () => {
  const shrimp = { ...all,
    head: headText.replace('# Magnets :: thing', '# Pistol shrimp :: creature'),
    names: 'Snapping shrimp :: same\n- **Alpheid shrimp** :: same\nMantis shrimp :: own',
    plan: '# Pistol shrimp :: creature\n+++\n[[Snapping shrimp]] :: creature\n[[Cavitation]] :: phenomenon\n[[Mantis shrimp]] :: creature',
    body: 'The pistol shrimp, or [[snapping shrimp|Snapping shrimp]], stuns with [[Cavitation]]. An [[Alpheid shrimp]] is no [[Mantis shrimp]], though a snapping shrimp is as quick.',
    ways: waysText.replace('[[Compass]]', '[[Snapping shrimp]]') };
  const w = await write(shrimp, pageInput({ title: 'Pistol shrimp' })); const linked = [...w.text.matchAll(/\[\[([^\]]+)\]\]/g)].map(m => m[1]);
  assert.equal(w.reason, 'stop');
  assert.ok(!linked.some(t => /snapping|alpheid/i.test(t)), linked.join(', '));
  assert.ok(w.text.includes('The pistol shrimp, or snapping shrimp, stuns with [[Cavitation]]. An Alpheid shrimp is no [[Mantis shrimp]], though a snapping shrimp is as quick.'), 'its words stay, only the link goes');
  assert.ok(w.text.includes('\n===\n- [[Aurora]]'), 'and the rest of the ways on');
  const seven = { next: ['Snapping shrimp', ...'ABCDEFG'].map(topic => ({ topic, hook: 'h', kind: '' })) };
  assert.deepEqual([...tailSoFar(seven, true, ownTopic('Pistol shrimp', ['Snapping shrimp'])).matchAll(/\[\[(.+?)\]\]/g)].map(m => m[1]), [...'ABCDEF'], 'six are shown, whichever one was itself');
  /* a question or a connecting page has no other name to ask for */
  assert.ok(!(await write(all, pageInput({ title: 'Why do magnets attract?' }))).seen.some(s => s.which === 'names'));
});
test('another name is only what the writer calls the very same thing, never a topic with an article of its own', () => {
  assert.deepEqual(namesOfLines('Here they are:\n1. Killer whale :: same\n- Orcinus orca :: **same**\n1918 flu :: same\nDolphin :: own\nBlackfish\n:: same\n北极光 :: same'), ['Killer whale', 'Orcinus orca', '1918 flu']);
  const own = (/** @type {string} */ title, /** @type {string[]} */ names, /** @type {string[]} */ topics) => topics.filter(ownTopic(title, names));
  assert.deepEqual(own('Mary Celeste', ['Marie Celeste'], ['Marie Celeste (ship)', 'The Mary Celeste', 'Celeste']), ['Marie Celeste (ship)', 'The Mary Celeste'], 'with a qualifier or without');
  assert.deepEqual(own('Istanbul', ['Constantinople', 'Stamboul'], ['Constantinople', 'Stamboul']), ['Stamboul'], 'both listed, so two topics');
  assert.deepEqual(own('Water bear', ['Tardigrade'], ['Tardigrade']), ['Tardigrade'], 'one listed, the other its nickname');
  assert.deepEqual(own('Mercury (planet)', ['Mercury', 'Planet Mercury'], ['Mercury (mythology)', 'Mercury', 'Planet Mercury']), ['Mercury', 'Planet Mercury'], 'another sense is another topic');
  assert.deepEqual(own('Magnets', [], ['Magnet', 'Electromagnet']), ['Magnet']);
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

test('the ways on hear the topics the body links, by the names the plan gives them', () => {
  assert.deepEqual(linkedNames(['Lodestone', 'Curie temperature'], 'A [[lodestone|Lodestone]], [[the Curie point|Curie temperature]], [[Compass]] and [[Lodestone]] again.'), ['Lodestone', 'Curie temperature', 'Compass']);
  assert.ok(waysRequest(input, frame, 'Only the [[Lodestone]] here.').request.startsWith('The page "Magnets", a thing, links: Lodestone\n'), 'a planned topic the body never reached gets no hook');
});

test("the head's and the plan's lines are read however Haiku slips, and each head line goes out as soon as it is whole", () => {
  /* a preamble above the title, the format's names as labels, topics numbered, bulleted or without brackets, a deck
     after the facts: the same frame */
  const slipped = 'Here is the head.\n\n# Magnets :: thing\n> Invisible hands that move iron.\nKey facts:\nOldest :: lodestone, 600 BC\nStrongest :: 45 tesla\nPoles :: never one alone\nLink plan:\n1. Lodestone :: thing\n- [[Curie temperature]] :: phenomenon\n> a second deck\nMagnets :: thing\n';
  assert.deepEqual(frameOfLines(slipped), frame);
  /* the kinds in parentheses, as 4 of 24 live frames wrote them, with a second "+++" over the page's own topic */
  const head = frameText.slice(0, frameText.indexOf('+++\n') + 4);
  const parens = `${head}Lodestone (thing)\nCurie temperature (phenomenon)\n+++\n[[Magnets]] :: thing\n`;
  assert.deepEqual(frameOfLines(parens), frame);
  /* a name alone, and parentheses that are the name's own, are topics without a kind; a sentence is no topic */
  assert.deepEqual(frameOfLines(`${head}Lodestone\nMercury (planet)\nThat is the head.\n`).links, [{ topic: 'Lodestone', kind: '' }, { topic: 'Mercury (planet)', kind: '' }]);
  /* the facts with one colon, a bar or a colon too many, numbered or bold, as 3 of 88 live frames wrote them */
  const facts = frameText.replace('Oldest :: ', 'Oldest: ').replace('Strongest :: ', '1. **Strongest** | ').replace('Poles :: ', 'Poles: :: ');
  assert.deepEqual(frameOfLines(facts), frame);
  /* a plan with no title line or no "+++", a preamble, its topics numbered, bulleted or kinded in parentheses */
  for (const t of [planText, planText.replace('# Magnets', 'Magnets'), '[[Lodestone]] :: thing\n[[Curie temperature]] :: phenomenon\n[[Magnets]] :: thing', 'Here are the topics.\n\n# Magnets :: thing\n+++\n1. Lodestone :: thing\n- Curie temperature (phenomenon)\n+++\n[[Magnets]] :: thing\n']) assert.deepEqual(planOfLines(t), frame.links, JSON.stringify(t));
  assert.deepEqual(planOfLines(''), [], 'no plan, no topics');
  /* a page never plans itself, however its plan words its name */
  assert.deepEqual(plannedTopics(pageInput({ title: 'Venus flytraps' }), { links: [{ topic: 'Venus flytrap', kind: 'creature' }, { topic: 'The Venus flytraps', kind: 'creature' }, { topic: 'Sundew', kind: 'creature' }] }).map(l => l.topic), ['Sundew']);
  const at = (/** @type {string} */ t) => headSoFar(input, frameOfLines(t, false), false);
  assert.equal(at('# Magnets :: th'), '', 'nothing before the title line is whole');
  assert.equal(at('# Magnets :: thing\n'), '# Magnets :: thing\n', 'the title line as soon as it is whole');
  assert.equal(at('# Magnets :: thing\n> Invisible hands that move iron.\n'), '# Magnets :: thing\n> Invisible hands that move iron.\n', 'then the deck');
  assert.ok(at(frameText.slice(0, frameText.indexOf('Strongest'))).endsWith('!!!\nOldest :: lodestone, 600 BC\n'), 'then each fact');
  assert.ok(at(`${frameText.slice(0, frameText.indexOf('[[Curie'))}`).endsWith('+++\n[[Lodestone]] :: thing\n'), 'then each topic');
  /* written a character at a time, slipped or not, the head only grows, and ends as the whole frame's head */
  for (const t of [frameText, headText, slipped, parens, facts]) {
    let shown = '';
    for (let i = 1; i <= t.length; i++) { const head = at(t.slice(0, i)); assert.ok(head.startsWith(shown), `rewritten at ${i}: ${JSON.stringify(head.slice(-60))}`); shown = head; }
    assert.ok(headSoFar(input, frameOfLines(t), true).startsWith(shown));
  }
  assert.deepEqual(frameOfLines('Sure! Writing it now.'), { title: '', kind: '', deck: '', facts: [], links: [] }, 'no title line, no frame');
});

test("the ways on's lines are read however Haiku slips, and each goes out as soon as it is whole", () => {
  const end = (/** @type {string} */ t) => tailSoFar(waysOfLines(t, false), false);
  assert.equal(end('===\n- [[Compass]] :: the needle'), '', 'nothing before a line is whole');
  assert.equal(end(waysText.slice(0, waysText.indexOf('- [[Aurora'))), '\n\n===\n- [[Compass]] :: the needle that made the sea legible :: thing\n', 'each topic as soon as it is whole');
  assert.ok(end(waysText.slice(0, waysText.indexOf('Can a'))).endsWith('???\nWhy does heat destroy a magnet?\n'), 'then each question');
  assert.ok(end(waysText.slice(0, waysText.indexOf('[[Curie'))).endsWith('&&&\n[[Lodestone]] :: a rock that finds north\n'), 'then each hook');
  /* the "===" left out, as 43 of 44 live ends did, with a first kind outside the list or no kinds at all: the same six
     topics with their hooks, and read the same while streaming as finished */
  const bare = waysText.replace('===\n', '').replace(':: thing\n', ':: material\n');
  const kindless = waysText.replace('===\n', '').replace(/ :: (?:thing|phenomenon)\n/g, '\n');
  for (const t of [bare, kindless]) assert.deepEqual(waysOfLines(t).next.map(n => [n.topic, n.hook]), ways.next.map(n => [n.topic, n.hook]), t.slice(0, 40));
  /* a line that reads differently once the call ends never costs the page its end */
  assert.equal(moreTail('\n\n===\n- [[Graphite]] :: \n', '\n\n===\n- [[Quantum sensing]] :: q :: technique\n???\nWhy?\n&&&\n[[Kimberlite]] :: h\n', true), '\n???\nWhy?\n&&&\n[[Kimberlite]] :: h\n');
  assert.equal(moreTail('\n\n===\n- [[Graphite]] :: \n', '\n\n===\n- [[Quantum sensing]] :: q\n', false), '', 'while streaming, nothing that would rewrite a line');
  /* written a character at a time, the end only grows, and ends as the whole ways on's end */
  for (const t of [waysText, bare, kindless]) {
    let shown = '';
    for (let i = 1; i <= t.length; i++) { const e = end(t.slice(0, i)); assert.ok(e.startsWith(shown), `rewritten at ${i}: ${JSON.stringify(e.slice(-60))}`); shown = e; }
    assert.equal(tailSoFar(waysOfLines(t), true), shown + (shown.endsWith('\n') && t.endsWith('\n') ? '' : tailSoFar(waysOfLines(t), true).slice(shown.length)));
  }
});
