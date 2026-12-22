// The split writer: a page written in four calls and streamed, in reading order, as one page's text (lib/prompts.js
// "the split writer"). The head (title, kind, deck, key facts) and the plan (the topics the page links, asked for five
// times over: `agreedTopics`) are written at once, and each head line goes out as soon as it is whole. Beside them the
// writer is asked what else the topic is called (`ownTopic`), so the page never links itself under another name. Then
// the body streams as the writer writes it, given both. Then the ways on come as the page's own end lines, written from that body, each out as soon as it is whole. What it
// returns is what lib/write.js reads from streamText: a stream of text, how the writing finished, and what it used
// across its calls.
import { streamText } from 'ai';
import { KINDS, capFirst, keyOf, parseArticle, titleIsLocked } from '../src/shared/article.js';
import { cachedPrompt } from './ai.js';
import { linkedNames, mentionLinker } from './linker.js';
import { HEAD_STOP, PLAN_STOP, SPLIT_KINDS, bodyParts, headParts, namesParts, planParts, waysParts } from './prompts.js';
import { listedTopic } from './topics.js';

/** @typedef {import('./prompts.js').PageInput} PageInput */
/** @typedef {import('./prompts.js').Frame} Frame */

/* what the head, the plan and the ways on may write: a head is about 120 tokens, a plan about 200 and the ways on about
   400 (the caps stop a writer that runs on into a body, or past the end) */
const HEAD_TOKENS = 400;
const PLAN_TOKENS = 600;
const WAYS_TOKENS = 1500;
/* the ten names nearest a topic are about 130 */
const NAMES_TOKENS = 300;
/* how many times the plan is asked for, all at once: the wait is one call's, and each costs about $0.0001 */
const PLANS = 5;
/* a plan shorter than this takes in topics only two of the lists name */
const ENOUGH = 10;
/* a line the body shouldn't open with (a title, the deck or a fence on top), and one that could still become one */
const LEAD = /^\s*(#\s|>|```)/;
const MAYBE_LEAD = /^\s*(#?|>|`{1,3})$/;

/**
 * @param {{ model: import('ai').LanguageModel, input: PageInput, maxTokens: number,
 *   providerOptions?: any, abortSignal?: AbortSignal, onError?: (e: { error: unknown }) => void }} o
 * @returns {{ textStream: AsyncIterable<string>, finishReason: Promise<string>, totalUsage: Promise<import('ai').LanguageModelUsage> }}
 */
export function splitPage({ model, input, maxTokens, providerOptions, abortSignal, onError }) {
  const usage = { inputTokens: 0, outputTokens: 0, totalTokens: 0, inputTokenDetails: { noCacheTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0 }, outputTokenDetails: { textTokens: 0, reasoningTokens: 0 } };
  /** @param {any} u */
  const add = u => {
    if (!u) return;
    usage.inputTokens += u.inputTokens || 0; usage.outputTokens += u.outputTokens || 0; usage.totalTokens += u.totalTokens || 0;
    usage.inputTokenDetails.cacheReadTokens += u.inputTokenDetails?.cacheReadTokens || 0;
    usage.inputTokenDetails.cacheWriteTokens += u.inputTokenDetails?.cacheWriteTokens || 0;
    usage.inputTokenDetails.noCacheTokens += u.inputTokenDetails?.noCacheTokens || 0;
  };
  /** @type {(r: string) => void} */ let finish = () => {};
  const finishReason = new Promise(r => { finish = r; });
  /** @type {(u: any) => void} */ let settle = () => {};
  const totalUsage = new Promise(r => { settle = r; });
  /** the first failure of a call the page can't do without, handed on as streamText would hand it on @type {unknown} */ let failed = null;
  /** @param {{ fixed: string, request: string }} parts @param {number} max @param {string[]} [stop] @param {(e: unknown) => void} [lost] */
  const call = (parts, max, stop, lost = e => { failed = failed || e; }) => streamText({
    model, prompt: cachedPrompt(parts), maxOutputTokens: max, abortSignal, maxRetries: 1,
    ...(stop ? { stopSequences: stop } : {}),
    ...(providerOptions ? { providerOptions } : {}),
    onError: ({ error }) => lost(error),
  });
  const check = () => { if (failed) throw failed; };
  /** One of the calls a page can do without: its whole text, or why there is none.
      @param {{ fixed: string, request: string }} parts @param {number} max @param {string[]} [stop] @returns {Promise<{ text: string, why: unknown }>} */
  const ask = async (parts, max, stop) => {
    /** @type {unknown} */ let why = null; let t = '';
    try {
      const r = call(parts, max, stop, e => { why = why || e; });
      for await (const d of r.textStream) t += d;
      if (!why) add(await r.totalUsage);
    } catch (e) { why = why || e; }
    return why ? { text: '', why } : { text: t, why: null };
  };

  async function* text() {
    let reason = 'error';
    try {
      /* the head and the plan at once, so the body waits for the later of the two rather than both in turn: the head a
         line at a time as each is whole, the plan whole, both in the page's own lines however the writer slipped */
      const hr = call(headParts(input), HEAD_TOKENS, HEAD_STOP);
      const plans = Promise.all(Array.from({ length: PLANS }, () => ask(planParts(input), PLAN_TOKENS, PLAN_STOP)));
      const names = titleIsLocked(input) ? ask(namesParts(input), NAMES_TOKENS) : null;
      let lines = '', shown = '';
      /** @param {string} head */
      const show = head => { if (head.length <= shown.length || !head.startsWith(shown)) return ''; const s = head.slice(shown.length); shown = head; return s; };
      for await (const d of hr.textStream) {
        lines += d; if (!d.includes('\n')) continue;
        const s = show(headSoFar(input, frameOfLines(lines, false), false)); if (s) yield s;
      }
      check();
      /* the head is done: its last fact goes out now, the topics once the plan is done */
      const top = /** @type {Frame} */ (frameOfLines(lines, true));
      const facts = show(headSoFar(input, { ...top, links: /** @type {any} */ ([null]) }, false)); if (facts) yield facts;
      const asked = await plans, planned = asked.filter(a => !a.why); if (!planned.length) throw asked[0].why;
      add(await hr.totalUsage);
      const isOwn = ownTopic(pageTitle(input, top), namesOfLines((await names)?.text || ''));
      const frame = { ...top, links: agreedTopics(planned.map(a => planOfLines(a.text).filter(l => !isOwn(l.topic)))) };
      const head = headSoFar(input, frame, true);
      yield head.startsWith(shown) ? head.slice(shown.length) : '---\n';

      /* the body, as it is written, each planned topic linked at its first mention if the writer left it plain */
      const br = call(bodyRequest(input, frame), maxTokens);
      const linker = pageLinker(input, frame, isOwn);
      /* the body as a reader has it, linked, for the ways on */
      let body = '', held = '', opening = true;
      /** @param {string} s */
      const pass = s => { const out = linker.push(s); body += out; return out; };
      for await (const d of br.textStream) {
        if (!opening) { const out = pass(d); if (out) yield out; continue; }
        held += d;
        for (;;) {
          const nl = held.indexOf('\n'); const line = nl >= 0 ? held.slice(0, nl) : held;
          if (nl >= 0 && (LEAD.test(line) || !line.trim())) { held = held.slice(nl + 1); continue; }
          if (nl < 0 && (LEAD.test(line) || MAYBE_LEAD.test(line))) break;
          opening = false; if (held) { const out = pass(held); if (out) yield out; } held = ''; break;
        }
      }
      if (opening && held && !LEAD.test(held)) { const out = pass(held); if (out) yield out; }
      const rest = linker.end(); body += rest; if (rest) yield rest;
      check(); reason = await br.finishReason; add(await br.totalUsage);
      if (reason !== 'stop') return;

      /* the ways on: the end, a line at a time as each is whole, in the page's own lines however the writer slipped */
      reason = 'error';
      const wr = call(waysRequest(input, frame, bodyOf(body)), WAYS_TOKENS);
      let ends = '', tail = '';
      for await (const d of wr.textStream) {
        ends += d; if (!d.includes('\n')) continue;
        const s = moreTail(tail, tailSoFar(waysOfLines(ends, false), false, isOwn), false); if (s) { yield s; tail += s; }
      }
      check(); add(await wr.totalUsage);
      const last = moreTail(tail, tailSoFar(waysOfLines(ends, true), true, isOwn), true); if (last) yield last;
      reason = 'stop';
    } catch (error) {
      onError?.({ error }); reason = 'error';
    } finally {
      finish(reason); settle(usage);
    }
  }
  return { textStream: text(), finishReason, totalUsage };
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
  return label && value && (m[0].includes('::') || label.split(/\s+/).length <= 4) ? `${label} :: ${value}` : t;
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
    const s = t.replace(MARK, '');
    if (/^\[\[[^\]\n]+\]\]/.test(s)) return s;
    const m = /^([^:[\]\n]{2,80}?)\s*::\s*([a-z]+)$/i.exec(s);
    if (m) return `[[${m[1].trim()}]] :: ${m[2].toLowerCase()}`;
    /* a name alone, or with its kind in parentheses; other parentheses are the name's own ("Mercury (planet)") */
    if (!/^[\p{L}\p{N}][^:[\]\n]{1,79}$/u.test(s) || /[.!?]$/.test(s) || s.split(/\s+/).length > 10) return L;
    const p = /^(.+?)\s*\(([a-z]+)\)$/.exec(s);
    return p && isKind(p[2]) ? `[[${p[1]}]] :: ${p[2]}` : `[[${s}]]`;
  });
  const A = parseArticle(lines.join('\n'), false);
  const planned = Object.values(A.gloss).map(g => ({ topic: g.name, kind: g.kind || '' }));
  if (done) return { title: A.title, kind: A.kind, deck: A.deck, facts: A.keyFacts, links: planned };
  /** @type {any} */ const f = { title: A.title, kind: A.kind, deck: A.deck };
  if (A.deck || facts || links) f.facts = [...A.keyFacts, null];
  if (links) f.links = [...planned, null];
  return f;
}
/** The topics a page links, from the lines its plan's call wrote, read as a head's topics are: everything above its
    "+++" is its title line, written without its "#" on 20 of 44 live plans ("Venus flytrap :: creature", 2026-11-18);
    with no "+++", every line but a title is a topic. @param {string} text */
export function planOfLines(text) {
  const lines = String(text || '').split('\n'); const at = lines.findIndex(L => L.trim() === '+++' || LINKS_LABEL.test(L.trim()));
  const topics = at >= 0 ? lines.slice(at + 1) : lines.filter(L => !/^\s*#\s/.test(L));
  return /** @type {Frame} */ (frameOfLines(`# Page\n+++\n${topics.join('\n')}`, true)).links;
}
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
/** The page's text down to its body, from its frame so far. @param {PageInput} p @param {Partial<Frame>} f @param {boolean} [done] */
export function headSoFar(p, f, done = true) {
  if (!done && f.deck === undefined) return '';
  const kind = SPLIT_KINDS.includes(String(f.kind)) ? ` :: ${f.kind}` : '';
  const L = [`# ${pageTitle(p, /** @type {Frame} */ (f))}${kind}`];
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
/** The page's end, from its ways on so far: the first six topics that aren't the page itself.
    @param {Partial<Ways>} w @param {boolean} [done] @param {(topic: string) => boolean} [isOwn] */
export function tailSoFar(w, done = true, isOwn = () => false) {
  const L = [];
  const next = whole(w.next, done || w.questions !== undefined).filter(n => n && flat(n.topic) && !isOwn(flat(n.topic))).slice(0, 6).map(n => `- [[${flat(n.topic)}]] :: ${flat(n.hook)}${SPLIT_KINDS.includes(String(n.kind)) ? ` :: ${n.kind}` : ''}`);
  if (next.length) L.push('===', ...next);
  if (done || w.questions !== undefined) {
    const questions = whole(w.questions, done || w.hooks !== undefined).slice(0, 3).map(flat).filter(Boolean);
    if (questions.length) L.push('???', ...questions);
    const hooks = whole(w.hooks, done).filter(h => h && flat(h.topic) && flat(h.hook)).map(h => `[[${flat(h.topic)}]] :: ${flat(h.hook)}`);
    if (hooks.length) L.push('&&&', ...hooks);
  }
  return L.length ? `\n\n${L.join('\n')}\n` : '';
}
/** What to add to the page's end so far: what is new, or, where a line came to read differently once the call ended,
    each section not yet begun, so what a reader has seen stays and one misread line never costs the page its end (a
    first topic read as body while streaming, then dropped, cut 2 of 44 live ends short, 2026-11-18).
    @param {string} shown @param {string} now @param {boolean} done */
export function moreTail(shown, now, done) {
  if (now.startsWith(shown)) return now.slice(shown.length);
  if (!done) return '';
  const at = ['\n???\n', '\n&&&\n'].map(m => (shown.includes(m) ? -1 : now.indexOf(m))).find(i => i >= 0);
  return at === undefined ? '' : now.slice(at);
}
/** The ways on from the end lines their call has written so far, read by the page's own parser (which also reads them
    with a marker left out, by each section's line shape). The end begins with its topics, so lines above any
    marker are those: Haiku left the "===" out of 43 of 44 live ends, and a topic line with no kind or one outside the
    list then read as body, while streaming and finished alike (2026-11-18). While the call runs only whole lines
    count, and each list keeps an empty last place, so `tailSoFar` puts each line out as soon as it is whole.
    @param {string} text @param {boolean} [done] @returns {Partial<Ways>} */
export function waysOfLines(text, done = true) {
  const all = String(text || ''); const cut = done ? all : all.slice(0, all.lastIndexOf('\n') + 1);
  const first = cut.split('\n').find(L => L.trim());
  const upto = first && !/^(?:===|\?\?\?|&&&)$/.test(first.trim()) ? `===\n${cut}` : cut;
  /** @type {Record<string, boolean>} */ const seen = {};
  for (const L of upto.split('\n')) { const k = { '===': 'next', '???': 'questions', '&&&': 'hooks' }[L.trim()]; if (k) seen[k] = true; }
  const A = parseArticle(`# Page\n---\nThe page.\n\n${upto}`, false);
  const next = A.tunnels.map(t => ({ topic: t.target, hook: t.teaser, kind: t.kind || '' }));
  const questions = A.questions;
  const hooks = Object.values(A.gloss).filter(g => g.gloss).map(g => ({ topic: g.name, hook: g.gloss }));
  if (done) return { next, questions, hooks };
  /** @type {any} */ const w = {};
  if (next.length || seen.next) w.next = [...next, null];
  if (questions.length || seen.questions || seen.hooks || hooks.length) w.questions = [...questions, null];
  if (hooks.length || seen.hooks) w.hooks = [...hooks, null];
  return w;
}
/** A body as the writer sent it, without a title, deck or fence it may have added on top. @param {string} b */
export const bodyOf = b => { let s = String(b || ''); for (let m; (m = /^([^\n]*)\n/.exec(s)) && (LEAD.test(m[1]) || !m[1].trim());) s = s.slice(m[0].length); return s.replace(/\n```\s*$/, '').trim(); };
/** a topic's key, loose enough that a page never plans itself ("Venus flytrap" on "Venus flytraps", "The Antikythera
    mechanism" on "Antikythera mechanism", both in live plans, 2026-11-18) @param {unknown} t */
const selfKey = t => keyOf(flat(t)).replace(/(\w\w)s\b/g, '$1');
/** a topic's key without a trailing "(qualifier)" @param {unknown} t */
const bareKey = t => selfKey(flat(t).replace(/\s*\([^)]*\)$/, ''));
/** The other names a topic goes by, from the lines their call wrote: those it marks as the very same thing.
    @param {string} text */
export const namesOfLines = text => String(text || '').split('\n').flatMap(L => {
  const m = /^(.+?)\s*::+\s*\**same\b/i.exec(L.trim().replace(MARK, '')); const name = m ? flat(m[1]).replace(/^\*+|\*+$/g, '') : '';
  return name && name.length <= 60 && selfKey(name) ? [name] : [];
});
/** Whether a topic is the page itself: by its title, or by one of the other names its writer gives it ("Snapping shrimp"
    on Pistol shrimp; a third of live pages linked themselves under one, 2026-12-22). Two topics that each have an
    article of their own are never one thing, whatever the writer says ("Constantinople" on Istanbul, "Wootz steel" on
    Damascus steel), nor are two senses of one name ("Mercury (mythology)" on Mercury (planet)).
    @param {string} title @param {string[]} names */
export function ownTopic(title, names) {
  const own = selfKey(title), bare = bareKey(title), listed = listedTopic(title);
  const others = names.filter(n => selfKey(n) !== own && !(listed && listedTopic(n)));
  const also = new Set(others.flatMap(n => [selfKey(n), bareKey(n)]));
  /** @param {string} topic */
  const isOwn = topic => {
    const k = selfKey(topic), b = bareKey(topic);
    return k === own || (!(listed && listedTopic(topic)) && (also.has(k) || (b !== bare && also.has(b))));
  };
  return Object.assign(isOwn, { names: others });
}
/** The topics the page's head plans, in its order: never the page itself, never one twice, at most 14.
    @param {PageInput} p @param {Partial<Frame>} f @param {boolean} [done] */
export function plannedTopics(p, f, done = true) {
  const own = selfKey(pageTitle(p, /** @type {Frame} */ (f))); /** @type {Set<string>} */ const seen = new Set();
  return whole(f.links, done).filter(l => { const k = flat(l?.topic).toLowerCase(); if (!k || seen.has(k) || selfKey(l?.topic) === own) return false; seen.add(k); return true; }).slice(0, 14);
}

/** The topics worth planning, from several lists asked for at once: those most of them name, then, while that is few, those two
    of them do. A fast writer makes some names up, and the body then writes them in as fact ("Alexander Lamont Feely" on Damascus steel;
    a third of 320 names on 24 live pages had no Wikipedia article, 2026-12-22), but it rarely makes up the same one
    twice, and hardly ever three times (two of five shared an "Octave Chevalier" on Mary Celeste).
    @param {Frame['links'][]} lists @returns {Frame['links']} */
export function agreedTopics(lists) {
  /** each topic's wordings, one for each list that names it @type {Map<string, Frame['links']>} */ const all = new Map();
  for (const list of lists) {
    const here = new Set();
    for (const l of list) {
      const k = selfKey(flat(l?.topic).replace(/\s*\([^)]*\)$/, '')); if (!k || here.has(k)) continue;
      here.add(k); all.set(k, [...(all.get(k) || []), l]);
    }
  }
  /** as most of them word it @param {Frame['links']} ls */
  const worded = ls => ls.map(l => ({ l, n: ls.filter(o => o.topic === l.topic).length })).sort((a, b) => b.n - a.n)[0].l;
  const ranked = [...all.values()].sort((a, b) => b.length - a.length);
  return ranked.filter((ls, i) => ls.length > lists.length / 2 || (ls.length > 1 && i < ENOUGH)).map(worded);
}
/** The planned topics by the names the page's head gives them. @param {PageInput} p @param {Frame} f */
const plannedNames = (p, f) => plannedTopics(p, f).map(l => flat(l.topic));
/** The linker for a page's body: its planned topics, never the page itself, nor any inside one of its own names.
    @param {PageInput} p @param {Frame} f @param {ReturnType<typeof ownTopic>} [isOwn] */
const pageLinker = (p, f, isOwn = ownTopic(pageTitle(p, f), [])) => mentionLinker(plannedNames(p, f), [flat(pageTitle(p, f)), ...isOwn.names], isOwn);
/** The whole page, as one pass would have written it. @param {PageInput} p @param {Frame} f @param {string} body @param {Ways} w */
export const pageFromParts = (p, f, body, w) => { const L = pageLinker(p, f); return `${headSoFar(p, f)}${L.push(bodyOf(body))}${L.end()}${tailSoFar(w)}`; };

/** @param {PageInput} p @param {Frame} f */
const bodyRequest = (p, f) => bodyParts(p, f, plannedNames(p, f));
/** @param {PageInput} p @param {Frame} f @param {string} body the body as linked */
export const waysRequest = (p, f, body) => waysParts(pageTitle(p, f), f, linkedNames(plannedNames(p, f), body), body);
