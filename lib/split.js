// A live page, written in parts and streamed, in reading order, as one page's text (lib/prompts.js "a live page, in
// parts"). At once: the top (title, kind, deck, opening), the three facts under it, a plan of three sections, and the ways
// on. As soon as the top and the plan are whole, its sections are written, all three at once. So the first words are there in about a
// second, and the page in the time of its longest part rather than of all of them. What it returns is what lib/write.js
// reads from streamText: a stream of text, how the writing finished, and what it used across its calls.
import { streamText } from 'ai';
import { KINDS, capFirst, titleIsLocked } from '../src/shared/article.js';
import { topicKey } from '../src/shared/world.js';
import { pauseCause } from './ai.js';
import { articleFor, articlesOf, nearestTo, openingsOf, sourceIn, sourceOn } from './articles.js';
import { filedAs } from './evidence.js';
import { lane as sharedLane } from './lane.js';
import { HOUSE, SPLIT_KINDS, factsPrompt, linesPrompt, nearestPrompt, planPrompt, sectionPrompt, shelfPrompt, topPrompt, waysPrompt } from './prompts.js';

/** @typedef {import('./prompts.js').PageInput} PageInput */
/** @typedef {import('./prompts.js').Section} Section */
/** @typedef {import('./articles.js').Source} Source */
/** @typedef {import('./articles.js').Lead} Lead */
/** @typedef {{ model: import('ai').LanguageModel, options?: any, room?: number }} Writer room: what a writer that thinks first may spend on it */
/** @typedef {{ articleFor: typeof articleFor, nearestTo: typeof nearestTo, articlesOf: typeof articlesOf, openingsOf: typeof openingsOf, readFor?: typeof import('./articles.js').readFor }} Wiki */

/* what each call may write, in tokens (the caps stop a writer that runs on): a top is about 200, a plan 150, a section 330 */
const MOST = { top: 500, facts: 150, plan: 400, section: 900, ways: 900, nearest: 80, lines: 600, shelf: 60 };
/* how much of the article each part reads, in characters: at what the better writer costs, reading was two thirds of a page's
   price. A section's share is picked for it from the whole article (2026-12-23) */
const READS = { top: 2400, plan: 6000, section: 4500 };
/* where the top's call stops if the writer goes on into the page */
export const TOP_STOP = ['\n## ', '\n&&&'];
/* and a section's */
export const SECTION_STOP = ['\n===', '\n???', '\n&&&'];
/* A call usually says its first word within 0.4 to 1.1 s, and about one in thirty takes 2 to 12 (2026-12-23): one that has
   said nothing by now is asked a second time, and whichever speaks first is heard. The better writer is dearer to ask twice */
const SLOW = 1200, SLOWER = 1800;
/* how long a call is asked again while the provider is too busy to begin it, and the first wait between */
const PATIENCE = 12_000, FIRST_WAIT = 300;
/* how long the page's own article may hold up its top, the nearest ones its plan, and the facts and a link's check the words
   after them. A plan is worth the wait: a question's, made without, was built on a court case nobody can find (2026-12-23) */
const ARTICLE_WAIT = 350, NEAREST_WAIT = 1600, FACTS_WAIT = 1500, LINK_WAIT = 450, LINES_WAIT = 1500, SHELF_WAIT = 400;
/* names asked about within this long go in one question */
const GATHER = 15;

/** @param {number} ms @param {AbortSignal} [signal] @returns {Promise<void>} */
const wait = (ms, signal) => new Promise((yes, no) => { const t = setTimeout(yes, ms); signal?.addEventListener('abort', () => { clearTimeout(t); no(signal.reason); }, { once: true }); });
/** a promise's value, or `other` if it takes too long or fails @template T, U @param {Promise<T>} p @param {number} ms @param {U} other @returns {Promise<T | U>} */
const within = async (p, ms, other) => {
  const late = new AbortController();
  try { return await Promise.race([p.catch(() => other), wait(ms, late.signal).then(() => other)]); } finally { late.abort(); }
};

/**
 * @param {{ writer: Writer, quick?: Writer, input: PageInput, abortSignal?: AbortSignal, onError?: (e: { error: unknown }) => void, wiki?: Wiki, lane?: import('./lane.js').Lane }} o
 *   quick: a light writer, for what is only looked up: the facts in an article, the articles nearest to a question, whether a line
 *   on a topic is true
 * @returns {{ textStream: AsyncIterable<string>, finishReason: Promise<string>, totalUsage: Promise<import('ai').LanguageModelUsage>, notes: Notes }}
 */
export function splitPage({ writer, quick = writer, input, abortSignal, onError, wiki = { articleFor, nearestTo, articlesOf, openingsOf }, lane = sharedLane }) {
  const usage = { inputTokens: 0, outputTokens: 0, totalTokens: 0, inputTokenDetails: { noCacheTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0 }, outputTokenDetails: { textTokens: 0, reasoningTokens: 0 } };
  /** @param {any} u @param {Writer} who */
  const add = (u, who) => {
    if (!u) return;
    if (who === quick && quick !== writer) { notes.quickIn = (notes.quickIn || 0) + (u.inputTokens || 0); notes.quickOut = (notes.quickOut || 0) + (u.outputTokens || 0); }
    usage.inputTokens += u.inputTokens || 0; usage.outputTokens += u.outputTokens || 0; usage.totalTokens += u.totalTokens || 0;
    for (const k of /** @type {const} */ (['noCacheTokens', 'cacheReadTokens', 'cacheWriteTokens'])) usage.inputTokenDetails[k] += u.inputTokenDetails?.[k] || 0;
  };
  /** what the log says of it: the source its facts are from, whether its links went unchecked, when its first words, that
      source and its plan were there, and the longest any call fell silent (ms), and how many of its tokens were the light writer's @typedef {{ source?: 'exact' | 'near', unchecked?: boolean, first?: number, read?: number, plan?: number, silence?: number, quickIn?: number, quickOut?: number }} Notes */
  /** @type {Notes} */ const notes = {};
  /** @type {(r: string) => void} */ let finish = () => {};
  const finishReason = new Promise(r => { finish = r; });
  /** @type {(u: any) => void} */ let settle = () => {};
  const totalUsage = new Promise(r => { settle = r; });
  /* the page's calls stop together: when its reader leaves, or when one of them fails for good */
  const off = new AbortController(), signal = abortSignal ? AbortSignal.any([abortSignal, off.signal]) : off.signal;
  const t0 = Date.now();

  /** One asking, and its first words as soon as they come. @param {string} prompt @param {number} max @param {Writer} who @param {string[]} [stop] */
  const attempt = (prompt, max, who, stop) => {
    const own = new AbortController();
    /** @type {{ why: any }} */ const o = { why: null };
    const r = streamText({
      model: who.model, ...asking(prompt), maxOutputTokens: max + (who.room || 0), abortSignal: AbortSignal.any([signal, own.signal]), maxRetries: 0,
      ...(stop ? { stopSequences: stop } : {}), ...(who.options ? { providerOptions: who.options } : {}),
      onError: ({ error }) => { o.why = o.why || error; },
    });
    const words = r.textStream[Symbol.asyncIterator]();
    const first = words.next().catch(e => { o.why = o.why || e; return /** @type {IteratorResult<string>} */ ({ done: true, value: undefined }); });
    return { o, r, words, first, drop: () => own.abort() };
  };
  /** One call's words as they come. It waits its turn, is asked twice when slow to begin, and again while the provider is
      too busy. @param {string} prompt @param {number} max
      @param {{ who?: Writer, stop?: string[], begun?: boolean, end?: { reason?: string } }} [o] begun: a reader is already reading this page; end: told how it ended */
  async function* say(prompt, max, { who = writer, stop, begun = false, end = {} } = {}) {
    const asked = Date.now();
    for (let pause = FIRST_WAIT; ; pause *= 1.6) {
      const leave = [await lane.enter(begun, signal)]; let any = false; /** @type {any} */ let why = null;
      try {
        let heard = attempt(prompt, max, who, stop);
        if (!(await within(heard.first, who === quick ? SLOW : SLOWER, null)) && lane.free > 0) {
          leave.push(await lane.enter(begun, signal)); const twin = attempt(prompt, max, who, stop), one = heard;
          heard = await Promise.race([one.first.then(() => one), twin.first.then(() => twin)]);
          if (heard.o.why) { heard = heard === one ? twin : one; await heard.first; }
          (heard === one ? twin : one).drop();
        }
        for (let n = await heard.first; !n.done;) { any = any || !!n.value; yield n.value; const since = Date.now(); n = await heard.words.next(); notes.silence = Math.max(notes.silence || 0, Date.now() - since); }
        why = heard.o.why;
        if (!why) { end.reason = await heard.r.finishReason; add(await heard.r.totalUsage, who); return; }
      } finally { leave.forEach(go => go()); }
      signal.throwIfAborted();
      if (any || !why.isRetryable || pauseCause(why) || Date.now() - asked > PATIENCE) throw why;
      await wait(pause * (0.75 + Math.random() / 2), signal);
    }
  }
  /** a call's whole text @param {Parameters<typeof say>} o */
  const said = async (...o) => { let t = ''; for await (const d of say(...o)) t += d; return t; };
  /** a promise nobody may wait for in the end @template T @param {Promise<T>} p */
  const quiet = p => { p.catch(() => {}); return p; };

  /** The lines on some topics, held to what their articles say; without an article, or an answer, a line stands.
      @template {{ topic: string, hook: string }} T @param {T[]} topics @returns {Promise<T[]>} */
  const trueLines = async topics => {
    const has = topics.length ? await wiki.openingsOf(topics.map(t => t.topic)) : new Map(), told = topics.flatMap(t => { const text = has.get(t.topic); return text ? [{ ...t, text }] : []; });
    if (!told.length) return topics;
    const lines = readLines(await said(linesPrompt(capFirst(input.title), told), MOST.lines, { who: quick }));
    return topics.map(t => { const line = lines.get(told.findIndex(x => x.topic === t.topic)); return line === undefined || /^ok\b/i.test(line) ? t : { ...t, hook: /^other\b/i.test(line) ? '' : trueLine(line, t.topic) }; });
  };

  async function* text() {
    let reason = 'error';
    try {
      /* the article the facts are from: the topic's own, which is quick to come; else the nearest, in time for the plan */
      const near = async () => wiki.nearestTo(titlesOf(await said(nearestPrompt(input), MOST.nearest, { who: quick })));
      const asking = input.q ? quiet(near()) : null, own = wiki.articleFor(input), exact = await within(own, ARTICLE_WAIT, null);
      const sourcing = exact ? Promise.resolve(exact) : within((async () => (await own) || (asking || near()))(), NEAREST_WAIT, null);
      const links = linker(wiki.articlesOf); links.own(capFirst(input.title)); if (exact?.exact) links.own(exact.titles[0]);

      const topEnd = { reason: '' }, topping = ahead(say(topPrompt(input, exact && sourceIn(exact, READS.top)), MOST.top, { stop: TOP_STOP, end: topEnd }));
      const facting = quiet(said(factsPrompt(input, exact), MOST.facts, { who: exact ? quick : writer }));
      const waying = quiet((async () => { const w = waysOfLines(await said(waysPrompt(input), MOST.ways)); return { ...w, next: await within(trueLines(w.next), LINES_WAIT, w.next) }; })());
      const planning = quiet((async () => {
        const source = await sourcing; notes.read = Date.now() - t0; if (source) notes.source = source.exact ? 'exact' : 'near';
        /* "Mercury", met on Thermometer, is Mercury (element): the page's own article all the same */
        for (const t of source?.titles || []) if (topicKey(t.replace(/\s*\([^)]*\)$/, '')) === topicKey(input.title)) links.own(t);
        const asked = planPrompt(input, source && sourceIn(source, READS.plan));
        let plan = readPlan(await said(asked, MOST.plan)); if (plan.length < 2) plan = readPlan(await said(asked, MOST.plan));
        if (!plan.length) throw new Error('the page has no plan');
        notes.plan = Date.now() - t0; return { plan, source };
      })());
      /* where it belongs in Your world, asked of the light writer as soon as the page says what it is; none of the page waits for it */
      const shelving = quiet((async () => { const top = readTop(await topping.whole, true); return filedAs(await said(shelfPrompt([{ title: pageTitle(input, top), deck: top.deck }]), MOST.shelf, { who: quick })); })().catch(() => ''));
      /* the sections begin when the plan and the top are whole: begun on half an opening, they told its best fact again */
      const writing = quiet((async () => {
        const { plan, source } = await planning;
        const top = readTop(await topping.whole, true), aside = asideAt(input.title), facts = readFacts(await within(facting, 0, ''));
        const so = [`${pageTitle(input, top)}: ${top.deck}`, ...facts, plainLinks(top.opening)].join('\n').trim();
        return plan.map((section, mine) => {
          const end = { reason: '' };
          return { heading: section.heading, end, words: ahead(say(sectionPrompt(input, { kind: kindFor([top.kind]), top: so, plan, mine, aside: aside === mine }, source && sourceOn(source, `${section.heading}. ${section.tells}`, READS.section)), MOST.section, { begun: true, stop: SECTION_STOP, end }), links.expect) };
        });
      })());

      /* the top as it comes: its title, its deck word by word, the facts, then the opening */
      let raw = '', shown = { title: false, deck: 0, facts: false, opening: 0, said: '' };
      const linked = links.pass();
      /** @param {boolean} done */
      const showTop = async function* (done) {
        const top = readTop(raw, done); if (!top.title && !done) return;
        if (!shown.title) { if (!top.title && !top.deck && !top.opening) return; shown.title = true; const kind = kindFor([top.kind]); links.own(pageTitle(input, top)); yield `# ${pageTitle(input, top)}${kind && ` :: ${kind}`}\n`; }
        if (top.deck.length > shown.deck) { yield (shown.deck ? '' : '> ') + top.deck.slice(shown.deck); shown.deck = top.deck.length; }
        if (!shown.facts && (top.opening || done)) {
          shown.facts = true; const facts = readFacts(await within(facting, FACTS_WAIT, ''));
          yield `${shown.deck ? '\n' : ''}${facts.length ? `!!!\n${facts.join('\n')}\n` : ''}---\n`;
        }
        if (top.opening.length > shown.opening) { yield* linked.push(top.opening.slice(shown.opening)); shown.opening = top.opening.length; shown.said = top.opening; }
      };
      for await (const d of topping) { raw += d; yield* showTop(false); }
      yield* showTop(true); yield* linked.end();
      if (topEnd.reason === 'content-filter') { reason = topEnd.reason; return; }
      /* it knows of no such thing, and says so rather than make one up */
      if (!shown.title) { reason = 'unknown'; return; }

      /* the sections, in order: the one being read as it is written, the next at once if it is already there */
      const sections = await writing; let any = !!shown.opening;
      /* a line on each topic the text links, asked for as soon as it is written */
      const lining = quiet(Promise.all(sections.map((s, i) => s.words.whole.then(t => trueLines([...`${i ? '' : shown.said}${readSection(t, true).body}`.matchAll(LINKED)].map(m => ({ topic: readLink(m[1]).topic, hook: '' })).filter(l => l.topic))))));
      for (const s of sections) {
        let got = '', out = 0; const pass = links.pass();
        const show = async function* (/** @type {boolean} */ done) {
          const { body } = readSection(got, done); if (body.length <= out) return;
          yield* pass.push(body.slice(out)); out = body.length;
        };
        /* its heading is known already, and tells a reader where the page is going while the section is on its way */
        yield `${any ? '\n\n' : ''}## ${flat(s.heading)}\n\n`; any = true;
        for await (const d of s.words) { got += d; yield* show(false); if (readSection(got).over) break; }
        yield* show(true); yield* pass.end();
        if (!readSection(got).over && s.end.reason !== 'stop') { reason = s.end.reason || 'error'; return; }
      }

      /* the ways on: topics the page doesn't link already. Where they are too few for six, its own make them up, once their
         lines are in */
      const more = await waying.catch(() => /** @type {Ways} */ ({ next: [], questions: [] })), next = (await links.fresh(more.next)).slice(0, 6);
      if (next.length === 6) yield tailOf({ next, questions: more.questions, hooks: [] });
      const lines = new Map((await within(lining, LINES_WAIT, [])).flat().map(h => [topicKey(h.topic), h.hook]));
      const hooks = links.made.slice(0, links.made.length - next.length).map(l => ({ ...l, hook: lines.get(topicKey(l.topic)) || '' })).filter(l => l.hook);
      yield tailOf(next.length === 6 ? { next: [], questions: [], hooks } : { next: [...next, ...hooks].slice(0, 6), questions: more.questions, hooks });
      const shelf = await within(shelving, SHELF_WAIT, ''); if (shelf) yield `${hooks.length ? '' : '\n&&&\n'}@@@ ${shelf}\n`;
      if (links.unchecked) notes.unchecked = true;
      reason = 'stop';
    } catch (error) {
      onError?.({ error }); reason = 'error';
    } finally {
      off.abort(); finish(reason); settle(usage);
    }
  }
  async function* words() { for await (const s of text()) if (s) { notes.first ??= Date.now() - t0; yield s; } }
  return { textStream: words(), finishReason, totalUsage, notes };
}

/** What to send for a prompt: the rules every part begins with are a block of their own, which Anthropic is asked to keep
    (others do so by themselves). @param {string} prompt @returns {{ prompt: string } | { messages: import('ai').ModelMessage[] }} */
const asking = prompt => (!prompt.startsWith(HOUSE) ? { prompt } : { messages: [{ role: 'user', content: [
  { type: 'text', text: HOUSE, providerOptions: { anthropic: { cacheControl: { type: 'ephemeral' } } } }, { type: 'text', text: prompt.slice(HOUSE.length) },
] }] });

/** A call that is written now and read when its turn comes: `text` is what there is so far, `whole` all of it, in the end.
    @param {AsyncIterable<string>} words @param {(text: string) => void} [seen] told of its text as it grows */
function ahead(words, seen) {
  /** @type {string[]} */ const got = []; let done = false, /** @type {any} */ failed = null, wake = () => {};
  const o = {
    text: '', whole: Promise.resolve(''),
    async *[Symbol.asyncIterator]() {
      for (let i = 0; ;) {
        if (i < got.length) yield got[i++];
        else if (failed) throw failed.error;
        else if (done) return;
        else await new Promise(r => { wake = () => r(undefined); });
      }
    },
  };
  o.whole = (async () => { try { for await (const d of words) { got.push(d); o.text += d; seen?.(o.text); wake(); } } catch (error) { failed = { error }; } done = true; wake(); return o.text; })();
  return o;
}

/* ================= links: each topic once, and never the page itself =================
   A writer marks a link [[words|Topic|kind]] as it writes. One to the page's own topic, under this name or another
   ("Killer whale" on Orca), or to a topic the page links already, keeps only its words. Each name is asked about as soon
   as it is written, so by the time it is read the answer is usually there. One in five has no article under that name;
   most are real all the same ("Muqanni", "Sign painter's mahlstick"), and a page can be written on anything, so a link
   in the text stands. Among the ways on, where a writer reaches furthest and invents ("Hindware of Mumbai"), those with
   an article go first and the others only fill what is left (2026-12-23). */
const LINKED = /\[\[([^\]\n]*)\]\]/g;
/* a link where a text begins with one: "[[words|Topic|kind]]", or as a writer slips, "[[words]|Topic|kind]" or with one "]" */
const LINK_AT = /^\[\[([^[\]\n]*)\](?:\]|(\|[^[\]\n]*)\]\]?(?!$)|(?=[^\]|]))/;
/** What a writer meant by a link's inside: "words|Topic|kind", "words|Topic", "Topic|kind" or "Topic". @param {string} inner */
export function readLink(inner) {
  const parts = inner.split('|').map(s => s.trim()).filter(Boolean), last = (parts.at(-1) || '').toLowerCase();
  const kind = parts.length > 1 && isKind(last) ? last.replace(/s$/, '') : ''; if (kind) parts.pop();
  const [words = '', topic = words] = parts; return { words, topic: isKind(topic.toLowerCase()) ? '' : topic, kind };
}
/** @param {typeof articlesOf} ask */
function linker(ask) {
  /** @type {Map<string, Promise<Lead | null | undefined>>} */ const asked = new Map();
  /** @type {{ names: string[], got: Promise<Map<string, Lead> | null> } | null} */ let batch = null;
  /** where a name leads: null, nowhere; undefined, Wikipedia didn't say @param {string} name */
  const lead = name => {
    let mine = asked.get(name); if (mine) return mine;
    if (!batch) {
      /** @type {string[]} */ const names = [];
      batch = { names, got: wait(GATHER).then(() => { batch = null; return ask(names); }).catch(() => null) };
    }
    batch.names.push(name); mine = batch.got.then(m => (m ? m.get(name) || null : undefined)); asked.set(name, mine); return mine;
  };
  /** the links a reader has been given, in order @type {{ unchecked: boolean, made: { topic: string, kind: string }[] }} */ const l = { unchecked: false, made: [] };
  /** what the page may not link again: its own names, the topics it links, and their articles @type {Set<string>} */ const used = new Set();
  /** @type {Promise<Lead | null | undefined>[]} */ const selves = [];
  /** @param {Lead | null | undefined} to */
  const articleKey = to => (to && !to.part ? topicKey(to.article) : '');
  /** may the page link this? if so, it now does, and this is its kind: the writer's, else Wikipedia's @param {{ topic: string, kind: string }} link */
  async function take({ topic, kind }) {
    const key = topicKey(topic); if (!key || used.has(key)) return '';
    const [to, ...mine] = await Promise.all([lead(topic), ...selves].map(p => within(p, LINK_WAIT, undefined)));
    if (to === undefined) l.unchecked = true;
    const article = articleKey(to); if (used.has(key) || (article && (used.has(article) || mine.some(m => articleKey(m) === article)))) return '';
    const its = kindFor([kind]) || to?.kind || 'thing'; used.add(key); if (article) used.add(article); l.made.push({ topic, kind: its }); return its;
  }
  return Object.assign(l, {
    /** a name of the page itself @param {string} name */
    own(name) {
      if (used.has(topicKey(name))) return; used.add(topicKey(name));
      /* asked again when there is no answer: every link is held against this one */
      selves.push(lead(name).then(to => (to !== undefined ? to : ask([name]).then(m => (m ? m.get(name) || null : undefined), () => undefined))));
    },
    /** ask ahead about the links in a text still being written @param {string} text */
    expect(text) { for (const m of text.matchAll(LINKED)) { const { topic } = readLink(m[1]); if (topic) void lead(topic); } },
    /** Text through which links pass as they may stand; a link still being written is held. */
    pass() {
      let held = '';
      /** @param {string} inner */
      const stand = async inner => { const { words, topic, kind } = readLink(inner), its = topic && await take({ topic, kind }); return its ? `[[${words}|${topic}|${its}]]` : words; };
      return {
        /** @param {string} more */
        async *push(more) {
          held += more;
          for (let a; (a = held.indexOf('[[')) >= 0;) {
            if (a) { yield held.slice(0, a); held = held.slice(a); }
            const link = LINK_AT.exec(held);
            if (link) { yield await stand(link[1] + (link[2] || '')); held = held.slice(link[0].length); continue; }
            /* still being written; or, where a line or another link begins, never closed, and only its words are kept */
            const next = held.slice(2).search(/\n|\[\[/); if (next < 0) return;
            yield held.slice(2, next + 2).replace(/\|.*/, ''); held = held.slice(next + 2);
          }
          const keep = held.endsWith('[') ? 1 : 0; const out = held.slice(0, held.length - keep); held = held.slice(held.length - keep); if (out) yield out;
        },
async *end() { const link = LINK_AT.exec(`${held}\n`), out = link ? await stand(link[1] + (link[2] || '')) + held.slice(link[0].length) : held.replace(/^\[\[?([^|\]]*).*/s, '$1'); held = ''; if (out) yield out; },
      };
    },
    /** the ways on that are new here, those known to be real first @template {{ topic: string, kind: string, hook: string }} T @param {T[]} next */
    async fresh(next) {
      const known = await Promise.all(next.map(n => within(lead(n.topic), LINK_WAIT, undefined))); /** @type {T[]} */ const out = [];
      for (const n of [...next.filter((_, i) => known[i]), ...next.filter((_, i) => !known[i])]) {
        if (out.length === 6) break; /** @type {string} */ const kind = n.hook ? await take(n) : ''; if (kind) out.push({ ...n, kind });
      }
      return out;
    },
  });
}

/* ================= reading what each call wrote =================
   A writer slips in small ways (a preamble, a label copied, a marker left out, a word to itself), so each call's text is
   read as it was meant. What is read while a call runs only ever grows, so nothing a reader has seen changes. */
/** a field's words on one line, without the format's own marks @param {unknown} s */
const flat = s => String(s ?? '').replace(/\s*::+\s*/g, ': ').replace(/\[\[|\]\]/g, '').replace(/\s+/g, ' ').trim();
/** a text with its links as their words @param {string} s */
const plainLinks = s => s.replace(LINKED, (_, inner) => readLink(inner).words);
/** @param {string} w */
const isKind = w => KINDS.includes(w) || KINDS.includes(w.replace(/s$/, ''));
/** A page's or a topic's kind, from what was said of it. A word of the writer's own ("enzyme", "organism", "question")
    would leave it without a colour. @param {(string | undefined)[]} said */
const kindFor = said => {
  const own = said.find(k => k && SPLIT_KINDS.includes(k)); if (own) return own;
  const k = said.find(k => k && /^[a-z][a-z ]+$/i.test(k) && k !== 'no') || '';
  return k === 'idea' ? 'concept' : /organism|species|animal|plant$|fung|bacteri|virus|insect|bird|fish/i.test(k) ? 'creature' : /question|puzzle/i.test(k) ? 'mystery' : k && 'thing';
};
/* the title: a clicked topic stays the title (titleIsLocked); a question or a connecting page names its own */
/** @param {PageInput} p @param {{ title: string }} top */
const pageTitle = (p, top) => (titleIsLocked(p) ? capFirst(p.title) : flat(top.title) || capFirst(p.title));
/** which section carries a note for the margin: one page in four has none, and it isn't always the same place @param {string} title */
export const asideAt = title => [...title].reduce((n, c) => n + (c.codePointAt(0) || 0), 0) % 4;
/* a line a writer said to itself, never to a reader: "Wait, correcting format: links must…" (6 of 36 pages, 2026-12-23) */
const TO_SELF = /^\W*(?:wait[,:.!—–-]|correction:|\(correction|note to self|placeholder\b|let me (?:fix|redo|rewrite|correct|start|try)\b|here(?:'s| is) (?:the|your|my) (?:corrected|revised|rewritten|section|page|top|plan)\b|i(?:'ll|'m going to| will| need to) (?:pick up|pass|write|rewrite|start|correct|fix|redo)\b|the (?:fragment|text|section) above\b|[^.]{0,60}\b(?:omitted from this section|per (?:the )?format)\b)/i;
/* A sentence a writer says to itself, or on its source: "The source says it took almost a year, so I'll keep to that", "The
   Alabama store is already told, so start at what it does". Those on a source begin with it; the others open a section */
const ON_SOURCE = /(^|[.!?]["”’)]*\s+)(?:The|One) (?:source|encyclopedia|article)(?:'s|’s)? (?:says|said|gives|puts|states|notes|calls|claims|mentions|account|does(?:n't|n’t| not))\b[^.!?\n]*(?:[.!?]+["”’)]*[ \t]*|$)/gim;
const MAYBE_ON_SOURCE = ['The source ', 'The encyclopedia ', 'The article ', 'One source ', 'One encyclopedia ', 'One article '];
const TO_ITSELF = /\balready (?:told|covered|on the page)\b|\bso (?:I['’]ll\b|I will\b|(?:start|begin) (?:at|with|past|from)\b)|\bI['’]ll (?:keep to|start|begin|stick|leave|tell|pick up)\b/i;
/** a text without such sentences. While it is being written, its first is held until it is whole, and any that may turn out to
    be on its source until that is clear @param {string} text @param {boolean} done */
export const offSource = (text, done) => {
  const first = /^\s*[^\n]*?[.!?]["”’)\]]*(?=\s|$)/.exec(text)?.[0]; if (!done && (!first || first.length === text.length)) return '';
  const rest = first && TO_ITSELF.test(first) ? text.slice(first.length).trimStart() : text;
  const last = done ? '' : /(?:^|[.!?]["”’)]*\s+)([^.!?\n]{1,34})$/.exec(rest)?.[1] || '';
  return (last && MAYBE_ON_SOURCE.some(w => w.startsWith(last) || last.startsWith(w)) ? rest.slice(0, -last.length) : rest).replace(ON_SOURCE, '$1');
};
/* a line still being written waits until it is this long, so what turns out to be a heading, a mark or a word to itself never shows */
const SURE = 32;

/** The top as far as it is written: its title and kind once their line is whole, its deck and its opening as they come.
    @param {string} raw @param {boolean} [done] */
export function readTop(raw, done = false) {
  const top = { title: '', kind: '', deck: '', opening: '' }; const lines = raw.split('\n'), last = done ? lines.length : lines.length - 1;
  let i = lines.findIndex((L, n) => n < last && /^\s*#\s*\S|\S\s*::\s*[a-z]+\s*$/i.test(L)); if (i < 0) return top;
  const [, title, kind = ''] = /** @type {RegExpExecArray} */ (/^\s*#*\s*(.*?)(?:\s*::+\s*([a-z ]*?))?\s*$/i.exec(lines[i])); top.title = flat(title.replace(/\*\*/g, '')); top.kind = kind.toLowerCase();
  for (i++; i < lines.length && !lines[i].trim(); i++);
  if (i < lines.length && /^\s*>/.test(lines[i])) {
    const d = lines[i].replace(/^\s*>\s*(?:\**deck\**\s*:\s*)?/i, ''); if (i < last || d.length > 6) top.deck = plainLinks(d).replace(i < last ? /\s+$/ : /\s*(?:\[.*)?$/, '');
    i++;
  }
  for (; i < lines.length; i++) {
    const L = lines[i].trim(); if (i >= last && L.length < SURE) return top;
    if (!L || /^(?:[-=+!*_]{2,}|.{1,40} :: .*|(?:the )?opening(?: paragraph)?:?)$/i.test(L) || TO_SELF.test(L)) continue;
    if (/^(?:#|&&&)/.test(L)) return top;
    const end = lines.findIndex((x, n) => n > i && !x.trim()); const para = lines.slice(i, end < 0 ? undefined : end).filter(x => !/^\s*(?:[#>!+&=]|---)/.test(x)).join(' ');
    top.opening = para.trim(); return top;
  }
  return top;
}
/** The three facts under the title, "Label :: value". @param {string} text */
export const readFacts = text => text.split('\n').flatMap(L => {
  /* 'Males decorate :: "Bower": built of sticks' is the fact after it */
  const m = /^(.{1,40}?)\s*(?:::+|\||:)\s+(.{1,80})$/.exec(L.trim().replace(/^.*?::\s*"([^"]{1,40})":\s*/, '$1 :: ').replace(/^(?:[-*•]|\d+[.)])\s*/, '').replace(/\*\*/g, '')); return m && !/\bfacts?$/i.test(m[1]) && m[1].split(/\s+/).length <= 4 && !TO_SELF.test(L) ? [`${flat(m[1])} :: ${flat(m[2])}`] : [];
}).slice(0, 3);
/** The sections a plan names. @param {string} text @returns {Section[]} */
export const readPlan = text => text.split('\n').flatMap(L => {
  const m = /^\s*(?:#+|[-*•]|\d+[.)])?\s*(.{2,90}?)\s*::+\s*(.+?)(?:\s*::+\s*(timeline|steps|compare)\W*)?\s*$/i.exec(L.replace(/\*\*/g, ''));
  return m ? [{ heading: flat(m[1].replace(/^#+\s*/, '')), tells: flat(m[2]), panel: (m[3] || '').toLowerCase() }] : [];
}).slice(0, 3);
/** A section as far as it is written: its text without its heading (the plan's stands), and without any lines on what it links. @param {string} raw @param {boolean} [done] @returns {{ body: string, over: boolean }} */
export function readSection(raw, done = false) {
  /* it ends at "&&&" or at a line on what it links, which nobody asked for */
  const cut = /(?:^|\n)\s*(?:&{3}[^\n]*(?:\n|$)|(?=(?:[-*•]\s*)?\[\[[^\]\n]+\]\]\s*::))/.exec(raw), over = !!cut, lines = (cut ? raw.slice(0, cut.index) : raw).split('\n');
  const last = (lines.at(-1) || '').trim(); if (!done && !over && (last.length < SURE || /^(?:[-*•]\s*)?\[\[[^\]]*(?:\]\]?\s*:?)?$/.test(last))) lines.pop();
  const kept = lines.filter(L => !TO_SELF.test(L) && !/^\s*(?:#.*|-{3,}|={3,}|```.*)$/.test(L)).join('\n');
  /* a note for the margin is on a line of its own */
  return { body: offSource(kept, done).replace(/\n+(\^ )/g, '\n\n$1').replace(/\n{3,}/g, '\n\n').trim(), over };
}
/* what a writer says of a topic it has just made up to fill a line (2 of 144, 2026-12-23) */
const MADE_UP = /\bmade[- ]up (?:item|topic|name|thing)\b|\bto be replaced\b|\bplaceholder\b|^one (?:specific |true )*thread\b/i;
/** a hook as it may be shown: not the format's own word, nor the writer's to itself @param {string} s */
const hookOf = s => { const h = flat(s).replace(/^(?:hook|something surprising(?: about it)?)\s*[:,]\s*/i, ''); return h.split(' ').length > 2 && !TO_SELF.test(h) && !MADE_UP.test(h) ? capFirst(h) : ''; };

/** @typedef {{ next: { topic: string, hook: string, kind: string }[], questions: string[] }} Ways */
/** The ways on from the lines their call wrote: a line with "::" is a topic and its hook, a line that asks is a question,
    whatever became of the brackets, the bullets or the markers. @param {string} text @returns {Ways} */
export function waysOfLines(text) {
  /** @type {Ways} */ const w = { next: [], questions: [] };
  for (const line of String(text || '').split('\n')) {
    const L = line.replace(/\*\*/g, '').replace(/^\s*(?:[-*•]|\d{1,2}[.)])\s*/, '').replace(/\]\]\s*:+\s*/, ']] :: ').trim(); if (!L || TO_SELF.test(L)) continue;
    const at = L.indexOf(' :: ');
    if (at < 0) { if (/\p{L}.*\?$/u.test(L) && L.length <= 140 && L.split(' ').length > 2) w.questions.push(L); continue; }
    const cells = L.split(/\s*::+\s*/).flatMap((c, i, all) => (i === all.length - 1 ? c.split(/\s+\|\s+(?=[a-z]+$)/i) : [c])).map(c => c.trim()).filter(Boolean);
    const { topic, kind } = readLink(cells[0].replace(/^\[\[|\]\]$/g, '')), last = cells.length > 2 && /^[a-z]+$/i.test(cells[cells.length - 1]) ? String(cells.pop()).toLowerCase() : '';
    if (topic && topic.length <= 100) w.next.push({ topic: flat(topic), hook: hookOf(cells.slice(1).join(', ')), kind: last || kind });
  }
  return w;
}
/** The page's end: six topics, three questions, and what makes each topic it links worth opening.
    @param {Ways & { hooks: { topic: string, hook: string }[] }} w */
export function tailOf(w) {
  const L = [];
  if (w.next.length) L.push('===', ...w.next.map(n => `- [[${flat(n.topic)}]] :: ${n.hook}${n.kind ? ` :: ${n.kind}` : ''}`));
  if (w.questions.length) L.push('???', ...w.questions.slice(0, 3).map(flat));
  const hooks = w.hooks.filter(h => h.hook); if (hooks.length) L.push('&&&', ...hooks.map(h => `[[${flat(h.topic)}]] :: ${h.hook}`));
  return L.length ? `\n\n${L.join('\n')}\n` : '';
}
/** A line on a topic, without its name before it or a word on how it was written; '' if that is all there is. @param {string} said @param {string} topic */
export const trueLine = (said, topic) => {
  /* it may repeat what it was told: "None yet — it opened in 1851 (under 14 words)" */
  const line = said.replace(/^(?:none yet|to be written|new line|\(to be written\))\s*[—–:-]+\s*/i, '').replace(/\s*\([^)]*\b(?:words|definition|topic name|encyclopedia|replac\w+|rewritten)\b[^)]*\)\.?$/i, '');
  const name = topic.replace(/\s*\([^)]*\)$/, '').toLowerCase(), own = line.toLowerCase().startsWith(name) && /^\s*(?:\([^)]*\)\s*)?[:–—]\s+/.exec(line.slice(name.length));
  const l = hookOf(own ? line.slice(name.length + own[0].length) : line); return /encyclopedia|\bthe line\b/i.test(l) || topicKey(l) === topicKey(topic) ? '' : l;
};
/** Lines numbered from 1, by their place from 0. @param {string} text @returns {Map<number, string>} */
export const readLines = text => new Map(text.split('\n').flatMap(L => { const m = /^\s*(\d{1,2})[.):]\s*(.+)$/.exec(L.replace(/\*\*/g, '')); return m ? [/** @type {[number, string]} */ ([+m[1] - 1, m[2].trim().replace(/^["“](.*)["”]$/, '$1').replace(/\.$/, '')])] : []; }));
/** The article titles a writer named, one to a line. @param {string} text */
export const titlesOf = text => text.split('\n').map(L => flat(L.trim().replace(/^(?:[-*•]|\d{1,2}[.)])\s*/, '')).replace(/^["“*]+|["”*.]+$/g, '')).filter(t => t && !/^none\b/i.test(t) && t.length <= 100);
