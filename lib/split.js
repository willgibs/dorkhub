// The split writer: a page written in a few calls and streamed, in reading order, as one page's text (lib/prompts.js
// "the split writer"). Its top (title, kind, deck, key facts, opening paragraph) and a few lists of topics to link
// are written at once. Each head line goes out as soon as it is whole; then the topics that are real things and not the
// page itself (lib/articles.js), then the opening, linked. The rest of the body and the ways on are written at once too,
// and the ways on go out when the body is done. What it returns is what lib/write.js reads from streamText: a stream of
// text, how the writing finished, and what it used across its calls.
import { streamText } from 'ai';
import { KINDS, capFirst, keyOf, parseArticle, titleIsLocked } from '../src/shared/article.js';
import { cachedPrompt, pauseCause } from './ai.js';
import { articlesOf, sourceFor } from './articles.js';
import { lane as sharedLane } from './lane.js';
import { linkedNames, mentionLinker } from './linker.js';
import { HEAD_STOP, SPLIT_KINDS, bodyParts, headParts, hooksParts, nearestParts, nextParts, planParts } from './prompts.js';
import { listedTopic } from './topics.js';

/** @typedef {import('./prompts.js').PageInput} PageInput */
/** @typedef {import('./prompts.js').Frame} Frame */
/** @typedef {Awaited<ReturnType<typeof articlesOf>>} Found */

/* what each call may write: a page's top is about 240 tokens, a list of topics 100 and the ways on 500 (the caps stop a
   writer that runs on) */
const HEAD_TOKENS = 600;
const PLAN_TOKENS = 400;
const WAYS_TOKENS = 1500;
const NEAREST_TOKENS = 80;
/* how many lists of topics are asked for at once: a few short ones come sooner than one long one, and what several name
   goes first (27 topics, 2026-12-22) */
const LISTS = 3;
/* the most topics a page plans (its body reaches about two in three), and how many it needs before it settles for names nobody has checked */
const MOST_TOPICS = 16;
const FEW_TOPICS = 6;
/* how long a call is asked again while the provider is too busy to begin it, and the first wait between */
const PATIENCE = 12_000;
const FIRST_WAIT = 300;
/* a line the body shouldn't open with (a title, the deck or a fence on top), and one that could still become one */
const LEAD = /^\s*(#\s|>|```|---)/;
const MAYBE_LEAD = /^\s*(#?|>|`{1,3}|-{1,3})$/;

/** @param {number} ms @param {AbortSignal} [signal] @returns {Promise<void>} */
const wait = (ms, signal) => new Promise((yes, no) => { const t = setTimeout(yes, ms); signal?.addEventListener('abort', () => { clearTimeout(t); no(signal.reason); }, { once: true }); });

/**
 * @param {{ model: import('ai').LanguageModel, input: PageInput, maxTokens: number, providerOptions?: any,
 *   abortSignal?: AbortSignal, onError?: (e: { error: unknown }) => void, wiki?: { articlesOf: typeof articlesOf, sourceFor: typeof sourceFor }, lane?: import('./lane.js').Lane }} o
 * @returns {{ textStream: AsyncIterable<string>, finishReason: Promise<string>, totalUsage: Promise<import('ai').LanguageModelUsage>, notes: { source?: 'exact' | 'near', unchecked?: boolean } }}
 *   notes.source: whether the page was written from its topic's own article or the nearest; notes.unchecked: nobody has checked the names it links
 */
export function splitPage({ model, input, maxTokens, providerOptions, abortSignal, onError, wiki = { articlesOf, sourceFor }, lane = sharedLane }) {
  const usage = { inputTokens: 0, outputTokens: 0, totalTokens: 0, inputTokenDetails: { noCacheTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0 }, outputTokenDetails: { textTokens: 0, reasoningTokens: 0 } };
  /** @param {any} u */
  const add = u => {
    if (!u) return;
    usage.inputTokens += u.inputTokens || 0; usage.outputTokens += u.outputTokens || 0; usage.totalTokens += u.totalTokens || 0;
    usage.inputTokenDetails.cacheReadTokens += u.inputTokenDetails?.cacheReadTokens || 0;
    usage.inputTokenDetails.cacheWriteTokens += u.inputTokenDetails?.cacheWriteTokens || 0;
    usage.inputTokenDetails.noCacheTokens += u.inputTokenDetails?.noCacheTokens || 0;
  };
  /** @type {{ source?: 'exact' | 'near', unchecked?: boolean }} */ const notes = {};
  /** @type {(r: string) => void} */ let finish = () => {};
  const finishReason = new Promise(r => { finish = r; });
  /** @type {(u: any) => void} */ let settle = () => {};
  const totalUsage = new Promise(r => { settle = r; });

  /** One call's words as they come. It waits its turn, and is asked again while the provider is too busy to begin it.
      @param {{ fixed: string, request: string }} parts @param {number} max
      @param {{ stop?: string[], begun?: boolean, end?: { reason?: string } }} [o] begun: a reader is already reading this page; end: told how it ended */
  async function* say(parts, max, { stop, begun = false, end = {} } = {}) {
    const t0 = Date.now();
    for (let pause = FIRST_WAIT; ; pause *= 1.6) {
      /** @type {any} */ let why = null; let any = false;
      const leave = await lane.enter(begun, abortSignal);
      try {
        const r = streamText({
          model, prompt: cachedPrompt(parts), maxOutputTokens: max, abortSignal, maxRetries: 0,
          ...(stop ? { stopSequences: stop } : {}), ...(providerOptions ? { providerOptions } : {}),
          onError: ({ error }) => { why = why || error; },
        });
        for await (const d of r.textStream) { any = any || !!d; yield d; }
        if (!why) { end.reason = await r.finishReason; add(await r.totalUsage); return; }
      } finally { leave(); }
      if (any || !why.isRetryable || pauseCause(why) || Date.now() - t0 > PATIENCE) throw why;
      await wait(pause * (0.75 + Math.random() / 2), abortSignal);
    }
  }
  /** a call's whole text @param {Parameters<typeof say>} o */
  const said = async (...o) => { let t = ''; for await (const d of say(...o)) t += d; return t; };

  async function* text() {
    let reason = 'error';
    try {
      const source = await wiki.sourceFor(input, async () => titlesOf(await said(nearestParts(input), NEAREST_TOKENS))); if (source) notes.source = source.exact ? 'exact' : 'near';
      const planning = (async () => {
        const asked = await Promise.allSettled(Array.from({ length: LISTS }, () => said(planParts(input, source), PLAN_TOKENS)));
        const lists = asked.flatMap(a => (a.status === 'fulfilled' ? [topicsOfLines(a.value)] : []));
        if (!lists.length) throw /** @type {PromiseRejectedResult} */ (asked[0]).reason;
        return { lists, found: await wiki.articlesOf([capFirst(input.title), ...lists.flat().map(l => l.topic)]) };
      })();
      planning.catch(() => {});

      /* the top, a line at a time as each is whole, however the writer slipped; then the topics; then the opening */
      let raw = '', shown = '', opening = '', linked = '';
      /** the page once its top and topics are in @type {{ frame?: Frame, found?: Found, linker?: ReturnType<typeof mentionLinker> }} */ const page = {};
      /** @param {string} head */
      const show = head => { if (head.length <= shown.length || !head.startsWith(shown)) return ''; const s = head.slice(shown.length); shown = head; return s; };
      /** words of the body, linked @param {string} s */
      const pass = s => { const out = page.linker?.push(s) ?? ''; linked += out; return out; };
      /** the head is whole: its last fact goes out at once, the topics once they are in @param {string} head */
      async function* begin(head) {
        const top = /** @type {Frame} */ (frameOfLines(head, true));
        yield show(headSoFar(input, { ...top, links: /** @type {any} */ ([null]) }, false));
        const { lists, found } = await planning; if (!found) notes.unchecked = true;
        const frame = { ...top, links: chosenTopics(pageTitle(input, top), lists, found) };
        page.frame = frame; page.found = found; page.linker = pageLinker(input, frame);
        const whole = headSoFar(input, frame, true);
        yield whole.startsWith(shown) ? whole.slice(shown.length) : '---\n';
      }
      for await (const d of say(headParts(input, source), HEAD_TOKENS, { stop: HEAD_STOP })) {
        raw += d; const at = openingAt(raw);
        if (!page.frame) {
          yield show(headSoFar(input, frameOfLines(at < 0 ? raw : raw.slice(0, at), false), false));
          if (at < 0) continue;
          yield* begin(raw.slice(0, at));
        }
        const o = firstParagraph(raw.slice(at)); if (o.length > opening.length) { yield pass(o.slice(opening.length)); opening = o; }
      }
      if (!page.frame) yield* begin(raw);
      const f = /** @type {Frame} */ (page.frame), names = plannedNames(input, f);

      /* the ways on, while the body is written: more topics, then, from how their articles open, a line on each */
      const ending = (async () => {
        const title = pageTitle(input, f), more = waysOfLines(await said(nextParts(title, f, opening, names), WAYS_TOKENS, { begun: true }));
        const found = await wiki.articlesOf([...more.next, ...f.links].map(t => t.topic), { intros: true });
        /** what is known of a topic, from this request or the plan's @type {Found} */ const known = found && new Map([...(page.found || []), ...found]);
        const fresh = chosenTopics(title, [more.next.map(n => ({ topic: n.topic, kind: n.kind || n.hook }))], known).filter(n => !f.links.some(l => keyOf(l.topic) === keyOf(n.topic)));
        /* the page's own topics make up the six where too few were real */
        const next = [...fresh, ...f.links].slice(0, 6), all = [...new Set([...next, ...f.links])];
        const lines = await said(hooksParts(title, f, all.map(t => ({ topic: t.topic, text: found?.get(t.topic)?.intro || '' }))), WAYS_TOKENS, { begun: true });
        const { hooks } = waysOfLines(`&&&\n${lines}`), hookOf = (/** @type {{ topic: string }} */ t) => hooks.find(h => keyOf(h.topic) === keyOf(t.topic))?.hook || '';
        return { next: next.map(n => ({ ...n, hook: hookOf(n) })), questions: more.questions, hooks: f.links.map(l => ({ topic: l.topic, hook: hookOf(l) })) };
      })();
      ending.catch(() => {});

      /* the rest of the body, as it is written, each topic linked at its first mention if the writer left it plain */
      const body = { reason: '' }; let held = '', starting = true;
      if (opening) yield pass('\n\n');
      const already = linkedNames(names, linked);
      for await (const d of say(bodyParts(input, f, opening, names.filter(n => !already.includes(n)), source), maxTokens, { begun: true, end: body })) {
        if (!starting) { yield pass(d); continue; }
        held += d;
        for (;;) {
          const nl = held.indexOf('\n'); const line = nl >= 0 ? held.slice(0, nl) : held;
          if (nl >= 0 && (LEAD.test(line) || !line.trim())) { held = held.slice(nl + 1); continue; }
          if (nl < 0 && (LEAD.test(line) || MAYBE_LEAD.test(line))) break;
          starting = false; yield pass(held); held = ''; break;
        }
      }
      if (starting && held && !LEAD.test(held)) yield pass(held);
      const rest = page.linker?.end() ?? ''; linked += rest; yield rest;
      if (body.reason !== 'stop') { reason = body.reason; return; }

      const ways = await ending; const inText = linkedNames(names, linked).map(keyOf);
      yield tailOf({ ...ways, hooks: ways.hooks.filter(h => inText.includes(keyOf(h.topic))) }, source?.titles);
      reason = 'stop';
    } catch (error) {
      onError?.({ error }); reason = 'error';
    } finally {
      finish(reason); settle(usage);
    }
  }
  async function* words() { for await (const s of text()) if (s) yield s; }
  return { textStream: words(), finishReason, totalUsage, notes };
}

/* ================= reading each call's lines, and joining them into one page =================
   The writer slips in small ways (a preamble, copied labels, a fact with one colon, a topic without its brackets, a
   marker left out), so each call's lines are read as it meant them. While a call runs only whole lines count, so nothing
   a reader has seen ever changes: the text only grows. */
/* how a head line can slip: a preamble above the title, the format's own names as labels, a key fact with one colon,
   a bar or a colon too many (3 of 88 live frames, 2026-11-18), a planned topic numbered, bulleted, without its brackets
   or with its kind in parentheses ("Wild yeast (creature)", 4 of 24 live frames before the prompt showed the line), a
   second "+++" */
const TITLE_LINE = /^\s*#\s*\S|\S\s*::\s*[a-z]+\s*$/i;
const MARK = /^(?:[-*•]|\d{1,2}[.)])\s*/;
/** @param {string} w */
const isKind = w => KINDS.includes(w) || KINDS.includes(w.replace(/s$/, ''));
/** a key fact as "Label :: value", from "Label: value", "Label | value" or "Label: :: value" @param {string} t */
function factLine(t) {
  const s = t.replace(MARK, '').replace(/\*\*/g, '');
  const m = /\s*::\s*/.exec(s) || /\s+\|\s+/.exec(s) || /:\s+/.exec(s);
  if (!m) return t;
  const label = s.slice(0, m.index).replace(/:\s*$/, '').trim(); const value = s.slice(m.index + m[0].length).trim();
  return label && value && (m[0].includes('::') || label.split(/\s+/).length <= 6) ? `${label} :: ${value}` : t;
}
const FACTS_LABEL = /^[-*•#\s]*\**\s*key\s+facts?\s*\**\s*:?\s*$/i;
const LINKS_LABEL = /^[-*•#\s]*\**\s*(?:your\s+)?(?:link\s+plan|links|topics)\s*\**\s*:?\s*$/i;
/** A frame from the head lines written so far, read by the page's own parser. While the call runs only whole lines
    count, and each list keeps an empty last place, so `headSoFar` puts each line out as soon as it is whole; the deck
    counts only above the facts and topics, so nothing a reader has seen ever changes.
    @param {string} text @param {boolean} [done] @returns {Partial<Frame>} */
export function frameOfLines(text, done = true) {
  const all = String(text || ''); const upto = done ? all : all.slice(0, all.lastIndexOf('\n') + 1);
  const raw = upto.split('\n'); const top = raw.findIndex(L => TITLE_LINE.test(L));
  if (top < 0) return done ? { title: '', kind: '', deck: '', facts: [], links: [] } : {};
  let facts = false, links = false;
  const lines = raw.slice(top).map((L, i) => {
    const t = L.trim();
    if (i && (t === '!!!' || FACTS_LABEL.test(t))) { facts = true; return '!!!'; }
    if (i && (t === '+++' || LINKS_LABEL.test(t))) { const again = links; links = true; return again ? '' : '+++'; }
    if (i && (facts || links) && /^(?:>|#\s)/.test(t)) return '';
    if (!links) return facts && t ? factLine(t) : L;
    /* the kind inside the brackets, as Haiku wrote it in 4 of 12 lists (2026-12-22) */
    const s = t.replace(MARK, '').replace(/^\[\[([^\]\n]+?)\s*::\s*([a-z]+)\s*\]\]/i, '[[$1]] :: $2');
    if (/^\[\[[^\]\n]+\]\]/.test(s)) return s;
    const m = /^([^:[\]\n]{2,80}?)\s*::\s*([a-z]+)$/i.exec(s);
    if (m) return `[[${m[1].trim()}]] :: ${m[2].toLowerCase()}`;
    /* a name alone, or with its kind in parentheses; other parentheses are the name's own ("Mercury (planet)") */
    if (!/^[\p{L}\p{N}][^:[\]\n]{1,79}$/u.test(s) || /[.!?]$/.test(s) || s.split(/\s+/).length > 10) return L;
    const p = /^(.+?)\s*\(([a-z]+)\)$/.exec(s);
    return p && isKind(p[2]) ? `[[${p[1]}]] :: ${p[2]}` : `[[${s}]]`;
  });
  const A = parseArticle(lines.join('\n'), false);
  /* a kind that isn't one of ours is kept as the writer put it, for `kindFor` to place; the parser drops it */
  const own = new Map(lines.flatMap(L => { const m = /^\[\[([^\]]+)\]\]\s*::\s*([a-z][a-z ]*?)\s*$/i.exec(L); return m ? [[keyOf(m[1]), m[2].toLowerCase()]] : []; }));
  const kind = A.kind || (/\s::\s*([a-z][a-z ]*?)\s*$/i.exec(lines[0])?.[1] || '').toLowerCase();
  const planned = Object.values(A.gloss).map(g => ({ topic: g.name, kind: g.kind || own.get(keyOf(g.name)) || '' }));
  if (done) return { title: A.title, kind, deck: A.deck, facts: A.keyFacts, links: planned };
  /** @type {any} */ const f = { title: A.title, kind, deck: A.deck };
  if (A.deck || facts || links) f.facts = [...A.keyFacts, null];
  if (links) f.links = [...planned, null];
  return f;
}
/** The topics in the lines a plan's call wrote, read as a head's topics are; a title or a "+++" above them is
    left out. @param {string} text */
export const topicsOfLines = text => /** @type {Frame} */ (frameOfLines(`# Page\n+++\n${String(text || '').split('\n').filter(L => !/^\s*(?:#\s|\+\+\+)/.test(L)).join('\n')}`, true)).links;
/** The article titles a writer named, one to a line. @param {string} text */
export const titlesOf = text => text.split('\n').map(L => flat(L.trim().replace(MARK, '')).replace(/^["“*]+|["”*.]+$/g, '')).filter(t => t && !/^none\b/i.test(t) && t.length <= 100);
/** Where a page's opening paragraph begins in what the writer has written of its top, or -1: after its "---", or, where
    that was left out, at the first line of prose below the facts. @param {string} raw */
export function openingAt(raw) {
  const m = /^-{3,}[ \t]*\n/m.exec(raw); if (m) return m.index + m[0].length;
  const facts = /^(?:!!!|[-*•#\s]*\**\s*key\s+facts?.*)$/im.exec(raw); if (!facts) return -1;
  let at = facts.index + facts[0].length + 1;
  for (const L of raw.slice(at).split('\n')) { if (!/::|\s\|\s/.test(L) && L.trim().split(/\s+/).length > 12) return at; at += L.length + 1; }
  return -1;
}
/** the first paragraph of a text, as far as it is written @param {string} s */
export const firstParagraph = s => { const t = s.replace(/^\s+/, ''); const end = /\n\s*\n|\n(?=[#>!+-])/.exec(t); return (end ? t.slice(0, end.index) : t).trimEnd(); };
/* the title: a clicked topic stays the title (titleIsLocked); a question or a connecting page names its own */
/** @param {PageInput} p @param {Frame} f */
const pageTitle = (p, f) => (titleIsLocked(p) ? capFirst(p.title) : (f.title || '').trim() || capFirst(p.title));
/** a field's words on one line, without the format's own marks @param {unknown} s */
const flat = s => String(s ?? '').replace(/\s*::+\s*/g, ': ').replace(/\[\[|\]\]/g, '').replace(/\s+/g, ' ').trim();

/* The page's text, built from its parts as they arrive: each line goes out only once its field is whole (the field after
   it has begun, or the call has ended), so what a reader has seen never changes; the text only grows. */
/** the items of a list that are whole: all of them once the list is done, else all but the one still being written
    @template T @param {T[] | undefined} a @param {boolean} done @returns {T[]} */
const whole = (a, done) => (Array.isArray(a) ? (done ? a : a.slice(0, -1)) : []);
/** A page's or a topic's kind, from what was said of it. About one in ten is a word of the writer's own ("enzyme",
    "organism", "question"), which would leave the page or its link without a colour. @param {(string | undefined)[]} said */
const kindFor = said => {
  const own = said.find(k => k && SPLIT_KINDS.includes(k)); if (own) return own;
  const k = said.find(k => k && /^[a-z][a-z ]+$/i.test(k) && k !== 'no') || '';
  return /organism|species|animal|plant$|fung|bacteri|virus|insect|bird|fish/i.test(k) ? 'creature' : /question|puzzle/i.test(k) ? 'mystery' : k && 'thing';
};
/** The page's text down to its body, from its frame so far. @param {PageInput} p @param {Partial<Frame>} f @param {boolean} [done] */
export function headSoFar(p, f, done = true) {
  if (!done && f.deck === undefined) return '';
  const kind = kindFor([f.kind]);
  const L = [`# ${pageTitle(p, /** @type {Frame} */ (f))}${kind && ` :: ${kind}`}`];
  if (done || f.facts !== undefined) {
    if (flat(f.deck)) L.push(`> ${flat(f.deck)}`);
    const factsDone = done || f.links !== undefined;
    const facts = whole(f.facts, factsDone).slice(0, 3).filter(x => x && flat(x.label) && flat(x.value)).map(x => `${flat(x.label)} :: ${flat(x.value)}`);
    if (facts.length) L.push('!!!', ...facts);
    if (factsDone) {
      L.push('+++', ...plannedTopics(p, f, done).map(l => `[[${flat(l.topic)}]]${SPLIT_KINDS.includes(String(l.kind)) ? ` :: ${l.kind}` : ''}`));
    }
  }
  if (done) L.push('---');
  return `${L.join('\n')}\n`;
}
/** @typedef {{ next: { topic: string, hook: string, kind: string }[], questions: string[], hooks: { topic: string, hook: string }[] }} Ways */
/** The page's end, from its ways on: the first six topics, and last the article or two its facts are from. @param {Ways} w @param {string[]} [sources] */
export function tailOf(w, sources = []) {
  const L = [];
  const next = w.next.filter(n => flat(n.topic)).slice(0, 6).map(n => `- [[${flat(n.topic)}]] :: ${flat(n.hook)}${SPLIT_KINDS.includes(String(n.kind)) ? ` :: ${n.kind}` : ''}`);
  if (next.length) L.push('===', ...next);
  const questions = w.questions.slice(0, 3).map(flat).filter(Boolean); if (questions.length) L.push('???', ...questions);
  const hooks = w.hooks.filter(h => flat(h.topic) && flat(h.hook)).map(h => `[[${flat(h.topic)}]] :: ${flat(h.hook)}`); if (hooks.length || sources.length) L.push('&&&', ...hooks, ...(sources.length ? [`Source :: ${sources.join(' | ')}`] : []));
  return L.length ? `\n\n${L.join('\n')}\n` : '';
}
/** The ways on from the lines their call wrote, read by the page's own parser (which also reads them with a marker left
    out, by each section's line shape). The end begins with its topics, so lines above any marker are those: Haiku left
    the "===" out of 43 of 44 live ends, and a topic line with no kind or one outside the list then read as body
    (2026-11-18). @param {string} text @returns {Ways} */
export function waysOfLines(text) {
  const all = String(text || ''); const first = all.split('\n').find(L => L.trim());
  const A = parseArticle(`# Page\n---\nThe page.\n\n${first && !/^(?:===|\?\?\?|&&&)$/.test(first.trim()) ? `===\n${all}` : all}`, false);
  return { next: A.tunnels.map(t => ({ topic: t.target, hook: t.teaser, kind: t.kind || '' })), questions: A.questions, hooks: Object.values(A.gloss).filter(g => g.gloss).map(g => ({ topic: g.name, hook: g.gloss })) };
}
/** A body as the writer sent it, without a title, deck or fence it may have added on top. @param {string} b */
export const bodyOf = b => { let s = String(b || ''); for (let m; (m = /^([^\n]*)\n/.exec(s)) && (LEAD.test(m[1]) || !m[1].trim());) s = s.slice(m[0].length); return s.replace(/\n```\s*$/, '').trim(); };
/** a topic's key, loose enough that a page never plans itself ("Venus flytrap" on "Venus flytraps", "The Antikythera
    mechanism" on "Antikythera mechanism", both in live plans, 2026-11-18) @param {unknown} t */
const selfKey = t => keyOf(flat(t)).replace(/(\w\w)s\b/g, '$1');
/** The topics the page's head plans, in its order: never the page itself, never one twice.
    @param {PageInput} p @param {Partial<Frame>} f @param {boolean} [done] */
export function plannedTopics(p, f, done = true) {
  const own = selfKey(pageTitle(p, /** @type {Frame} */ (f))); /** @type {Set<string>} */ const seen = new Set();
  return whole(f.links, done).filter(l => { const k = flat(l?.topic).toLowerCase(); if (!k || seen.has(k) || selfKey(l?.topic) === own) return false; seen.add(k); return true; });
}

/** The topics worth linking, those most lists name first: those that are real things, each once, and never the page itself,
    under this name or another ("Killer whale" on Orca; a third of live pages linked themselves so, 2026-12-22). A name
    Wikipedia has no article for may be made up, as a third were. One that leads only to a part of the page's own article
    is a topic of its own ("Dichotomy paradox" on Zeno's paradoxes). When Wikipedia didn't say, the names our own list has
    will do, if they are enough. @template {{ topic: string, kind: string }} T
    @param {string} title @param {T[][]} lists @param {Found} found @returns {T[]} */
export function chosenTopics(title, lists, found) {
  const self = found?.get(title), own = self && !self.part ? self.article : '';
  /** @param {T} t */ const named = t => lists.filter(l => l.some(o => selfKey(o.topic) === selfKey(t.topic))).length;
  const turn = Array.from({ length: Math.max(0, ...lists.map(l => l.length)) }, (_, i) => lists.flatMap(l => (l[i] ? [l[i]] : []))).flat().sort((a, b) => named(b) - named(a));
  const listed = found ? [] : turn.filter(t => listedTopic(t.topic)); const pool = found ? turn.filter(t => found.has(t.topic)) : listed.length >= FEW_TOPICS ? listed : turn;
  /** @type {Set<string>} */ const seen = new Set([selfKey(title), ...(own ? [own] : [])]);
  return pool.filter(t => {
    const lead = found?.get(t.topic), keys = [selfKey(t.topic), ...(lead && !lead.part ? [lead.article] : [])];
    if (keys.some(k => seen.has(k))) return false;
    keys.forEach(k => seen.add(k)); return true;
  }).slice(0, MOST_TOPICS).map(t => ({ ...t, kind: kindFor(turn.filter(o => selfKey(o.topic) === selfKey(t.topic)).map(o => o.kind)) }));
}
/** The planned topics by the names the page's head gives them. @param {PageInput} p @param {Frame} f */
const plannedNames = (p, f) => plannedTopics(p, f).map(l => flat(l.topic));
/** The linker for a page's body: its planned topics and nothing else, never inside its own title.
    @param {PageInput} p @param {Frame} f */
const pageLinker = (p, f) => mentionLinker(plannedNames(p, f), [flat(pageTitle(p, f))]);
