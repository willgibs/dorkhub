/* ================= prompts: the only place Dorkhub's instructions live =================
   The browser never sends a prompt. It names a task and sends the structured context
   (a title, a passage), and this module turns that into the prompt. That keeps the
   endpoint from being a general-purpose chatbot.

   Every task has: a validator that clips and normalizes its input, a builder, an
   output budget, the quota it spends ("page", "extra", or none), and whether
   identical requests may be answered from cache. */

import { KINDS, capFirst, cardsOf, clip, jsonLines, parseArticle, titleIsLocked } from '../src/shared/article.js';
import { asksQuestion } from '../src/shared/world.js';
import { FIELDS } from '../src/shared/fields.js';
import { claims, filed, kept, sides } from './evidence.js';
import { leftovers } from './leftovers.js';

/* Bump when the output format or a prompt changes in a way that should not reuse cached text. */
export const PROMPT_VERSION = '2026-10-19-v3.1';
/* The same for live pages, written in parts (lib/split.js): kept apart from those written in one pass. */
export const SPLIT_VERSION = '2026-12-23-parts2';

export class BadInput extends Error {
  /** @param {string} message */
  constructor(message) { super(message); this.name = 'BadInput'; }
}

/* ---------- input helpers: clip, never trust ---------- */
/** @param {unknown} v @param {number} max */
const str = (v, max) => (typeof v === 'string' ? clip(v.replace(/\s+/g, ' ').trim(), max) : '');
/* Multi-line text (a whole page) keeps its line breaks. */
/** @param {unknown} v @param {number} max */
const text = (v, max) => (typeof v === 'string' ? clip(v.replace(/\r/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim(), max) : '');
/** @param {unknown} v @param {number} max @param {string} field @param {(v: unknown, max: number) => string} [read] */
const need = (v, max, field, read = str) => { const s = read(v, max); if (!s) throw new BadInput(`missing ${field}`); return s; };
/** @template T @param {unknown} v @param {number} max @param {(x: any) => T | null} fn @returns {T[]} */
const list = (v, max, fn) => (Array.isArray(v) ? v.slice(-max).map(fn).filter(/** @returns {x is T} */ x => x != null) : []);
/** @param {unknown} v */
const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? /** @type {Record<string, unknown>} */ (v) : {});

/* ---------- the page ---------- */
export const LENS_VOICE = {
  encyclopedic: 'Encyclopedic: precise, dense with concrete specifics, like the best reference article ever written, but warm and readable.',
  story: 'Storyteller: build the article around people, moments and scenes. Vivid, but every detail factual.',
  nerd: 'Deep nerd: assume an expert reader. Mechanisms, numbers, edge cases, and jargon glossed in a few words.',
  kid: 'Curious kid: explain for a sharp 12-year-old. Concrete comparisons, short sentences, never condescending.',
  skeptic: 'Skeptic: clearly separate what is well established from what is claimed, disputed or legend. Name the kind of evidence.',
};

export const FORMAT = `Output format. Plain text, no code fences, no preamble. Write everything in exactly this order. The reader starts reading the top of the page while you are still writing the rest, so nothing may ever be added above what they have already read.

# Title :: kind
The first line is the title, then " :: " and the kind of thing the page is about, one of: concept, phenomenon, mechanism, mystery, technique, thing, place, event, era, person, creature, work.
> One sentence under 25 words that makes the reader want to keep going.
!!!
Key facts: exactly 3 lines, "Label :: value", the facts a curious reader wants at a glance, chosen for the kind: a creature's size, lifespan or home; a place's whereabouts, age or what happened there; an event's date, place and toll; a phenomenon's scale, where it is seen or the number that defines it; a thing's maker and date, material or defining number; a mystery's first telling, best evidence and whether it is settled; a concept's origin and the number or case that defines it; a technique's beginnings and what it made possible; a person's dates and what they did. For a question, the facts its answer rests on. A label is 1 to 3 words; a value is under 7 words, its numbers rounded and with units. Never repeat the deck, and no superlatives (largest, first, only) unless they are textbook facts. Only facts you are sure of: if you are unsure of a number, choose another fact.
+++
Your link plan: before writing the body, choose the 10 to 14 topics most worth opening from this page, one per line: "[[Topic]] :: kind", with kind from the same list. Name every topic by the plain name an encyclopedia gives it ("Pumice", "Kraken", "Herculaneum"), without a leading "The" unless the name needs it ("Moon", but "The Hague"), and add a qualifier in parentheses only when that name alone means several different things: "Mercury (planet)", never "Mercury".
---
Body: an opening paragraph that gives a newcomer a vivid, concrete picture, then 2 to 4 sections, each starting "## Section heading", that go past the overview to the surprising specifics, mechanisms and numbers most introductions skip. About 450 to 600 words, blank lines between paragraphs. Every paragraph runs 3 to 6 sentences: never leave a sentence on its own, and never write one that only leads into the next. When a discovery, record or event is well documented, say who, where and when, not "researchers" or "for a long time". Link every topic from your plan as [[Topic]] or [[shown text|Topic]], using the exact topic names from the plan, spread through the whole page.
Margin notes: directly after 1 or 2 of the paragraphs, add one line starting with "^ " holding an aside under 30 words that sits beside that paragraph and adds what it doesn't say: a surprising connection, a number that recontextualizes, or a detail that makes the reader stop. State it plainly, with no stock opener.
Panels: the body is the page, and most of it is prose. A panel earns its place only when it shows something prose can't: dates in order, a process step by step, things side by side, numbers that matter. Most pages need one panel or none. Use two only when the page holds two different shapes of information, say a chronology and a comparison, and never more. Put each on its own lines directly after the paragraph it belongs to: never before the first paragraph, never two in a row. Let the panel carry the details so the prose can tell the story; never repeat what the prose says, and never mention a panel in the prose. Open a panel with one of these lines, and close it with a line ":::".
::: timeline (3 to 6 rows "WHEN :: what happened, under 12 words", oldest first, only for a real chronology)
::: facts (3 to 6 rows "Label :: value under 8 words", when this page's own subject is a concrete thing, creature, place or person)
::: steps (3 to 6 rows "Step :: what happens, under 16 words", for a process or a chain of causes)
::: compare A | B (3 to 5 rows "Attribute :: A's value | B's value", for two or three things the page contrasts)
::: theories (2 to 4 rows "Explanation :: the claim, under 14 words :: accepted, partly, disputed or rejected", for a question that has had rival answers)
::: figures (2 to 4 rows "NUMBER :: what it measures, under 10 words", only well-established numbers, rounded)
::: myth (a row "Myth :: what people wrongly believe", then a row "Actually :: what is true", for a misconception people really hold)
::: formula (a row "Equation :: the equation", then one row per symbol "x :: what it stands for", only for a real, named equation)
::: guess (rows "Question :: a question with a surprising answer", "Answer :: the answer", "Why :: one sentence", so the reader predicts before they see it)
===
Keep exploring: exactly 6 topics to open next, one per line: "- [[Topic]] :: hook under 14 words :: kind". Some go further into this subject; at least two leap into a different field through one specific thread, and their hook names that thread. Never this page's own topic, never a broad umbrella subject. Make each hook irresistible and specific.
???
3 questions a curious reader might ask next, one per line, each under 14 words. Each must make sense on its own: name its subject, never "it" or "this".
&&&
For every topic in your link plan, one line: "[[Topic]] :: what makes it fascinating, under 12 words". Never a dictionary definition.

Choosing links. The best links are specific and surprising: ideas, phenomena, mechanisms, mysteries, techniques, strange objects, places and events that open a whole new world, the things a curious person would stop reading to look up. Prefer the specific over the general: on a page about the Great Emu War, link "Lewis gun" or "the Western Australian wheatbelt", not "First World War" or "Australia". Every link must belong to this page's own story: never add a sentence or a section just to fit in an unrelated topic. Variety comes from linking different kinds of things, not from detours. Never reach for stock curiosities that could follow any page (tardigrades, the Antikythera mechanism, the Voynich manuscript, the Tunguska event) unless this page genuinely leads there. Link a person only when their own story is worth a page, and keep people to at most a quarter of the links. Never link generic words, dates, numbers, broad umbrella subjects (a whole war, country, century or science) mentioned in passing, or the page's own title.

Accuracy: stay factual. If something is uncertain, disputed or legend, say so plainly. Never invent quotes, citations, statistics or dates; leave a panel out rather than guess what goes in it.`;

/* What kind of thing the clicked link leads to shapes the page around it. */
const KIND_SHAPE = {
  concept: 'show what it explains, where it came from and where it breaks down',
  phenomenon: 'show what happens, why it happens and where to see it',
  mechanism: 'show how it works, step by step, and where it turns up',
  technique: 'show how it is done and what it made possible',
  mystery: 'build the page around the puzzle, the rival explanations and what would settle it',
  thing: 'show what it is, how it came to be and why it matters',
  place: 'show what makes it singular and what happened there',
  event: 'tell what happened, what led to it and what it changed',
  era: 'show what defined it, what changed in it and what it left behind',
  person: 'tell what makes them worth a page, the work or the turning point, not a whole biography',
  creature: 'show how it lives and what makes it strange',
  work: 'show what it is, how it was made and what it changed',
};


/** @typedef {{ title: string, lens: keyof typeof LENS_VOICE, q: boolean, ctx: string, bridge: [string, string] | null }} PageInput */

/* A page is written for its topic, so its input is only what makes it that page: the topic, the
   voice, whether it is a question, the sense of a name chosen inside another page (ctx), and the
   pair a connecting page joins. */
/** @param {unknown} raw @returns {PageInput} */
export function pageInput(raw) {
  const o = obj(raw);
  const lens = /** @type {keyof typeof LENS_VOICE} */ (typeof o.lens === 'string' && o.lens in LENS_VOICE ? o.lens : 'encyclopedic');
  /** @type {[string, string] | null} */ let bridge = null;
  if (Array.isArray(o.bridge)) { const a = str(o.bridge[0], 160), b = str(o.bridge[1], 160); if (a && b) bridge = [a, b]; }

  /* a tab open since before links said their kind takes the kind for part of the name (2026-12-23) */
  const title = bridge ? str(o.title, 160) || `${bridge[0]} and ${bridge[1]}` : need(o.title, 160, 'title').replace(/\|[a-z]+$/, '');
  /* a topic, not a link or an address: shared links must not carry ads or spam onto Dorkhub */
  if (/:\/\/|\bwww\.|\S@\S+\.\S/i.test(title)) throw new BadInput('not a topic');
  const q = !bridge && (o.q === true || asksQuestion(title));
  return { title, lens, q, ctx: bridge ? '' : str(o.ctx, 160), bridge };
}

/** @param {PageInput} p */
function titleRule(p) {
  if (!titleIsLocked(p)) return 'Title the page with a short, topic-style title.';
  return `The title is this topic's name, "${capFirst(p.title)}", set as an encyclopedia sets a heading: spelling put right, capitals only on the first word and on proper names, and no leading "The" unless the name can't do without it${p.ctx ? ', with a short qualifier in parentheses if it needs one' : ''}. Keep the page on that exact subject: never swap in a narrower, broader or different one.`;
}

const PAGE_INTRO = `You write pages for Dorkhub, an encyclopedia for curious people who move freely from topic to topic. One page is written per topic, and every reader who opens this topic reads the page you write now, so write it for any curious reader: the best page on its subject anywhere, vivid, specific and surprising.

First decide what kind of thing the topic is; that word goes on the title line. Then shape the page to it:
${Object.entries(KIND_SHAPE).map(([k, v]) => `- ${k}: ${v}`).join('\n')}`;

/* The request: what makes this page this page, after the fixed instructions. */
/** @param {PageInput} p @returns {string[]} */
function pageRequest(p) {
  const L = [];
  if (p.bridge) L.push(`This is a connecting page: explain how "${p.bridge[0]}" connects to "${p.bridge[1]}" as a chain of specific steps (people, mechanisms, ideas, events), each one leading to the next. Title it after the connecting thread, not "From A to B".`);
  else if (p.q) L.push(`The reader asked: "${p.title}". Answer it inside the page.`);
  else L.push(`Write the page on: "${p.title}".`);
  if (p.ctx) L.push(`The reader chose this name while reading the page on "${p.ctx}". If it could mean several things, write about the one meant there.`);
  L.push(titleRule(p), `Voice: ${LENS_VOICE[p.lens]}`);
  return L;
}

/* The page in one call, in its two parts: the instructions every page shares, first so a provider can cache them once for
   every page, which a batch keeps cached (scripts/seeds.mjs), then what makes this page this page. */
/** @param {PageInput} p @returns {{ fixed: string, request: string }} */
export const pageParts = p => ({ fixed: `${PAGE_INTRO}\n\n${FORMAT}\n\n`, request: pageRequest(p).join('\n') });
/** @param {PageInput} p */
export function pagePrompt(p) { const { fixed, request } = pageParts(p); return fixed + request; }

/* For a page written ahead of time that the front page leads into (scripts/seeds.mjs, never a
   live page): what the front page already says about it, so the page keeps its promises, and the threads
   the front page draws from it, so the page leads where the map says. Added after the page's own prompt. */
/** @param {{ promises: { text: string, src: string[] }[], threads: { to: string, label: string, src: string }[], kind?: string }} b */
export function seedBrief({ promises, threads, kind = '' }) {
  /* the reader opens it with nothing in mind but the topic (Will, 2026-11-17, of a "Time travel" page that opened on
     GPS clocks, its card's claim: "I just assumed I was coming in with a preconceived notion of a topic within it") */
  const L = ['', "This page opens from Dorkhub's front page, where a reader picks it with nothing in mind but the topic: it is their way into the whole subject, so open on the topic itself and its world, not on one corner of it. The front page already says this about it; bear out each claim somewhere on the page, in your own words:"];
  for (const p of promises) L.push(`- ${p.text} (${p.src.join(', ')})`);
  /* its card shows its kind in that kind's colour, so the page opens in the same one */
  /* the front page's word for it, as the format names kinds (its "idea" is the format's "concept") */
  const k = kind === 'idea' ? 'concept' : kind;
  if (k) L.push('', `The front page shows it as ${/^[aeiou]/.test(k) ? 'an' : 'a'} ${k}: name that kind on the title line.`);
  L.push('', "The front page also draws a thread from this topic to each of these. Use exactly this name, so it opens that topic's own page. Where a thread belongs to this page's story, link it in the body (and so in your link plan); where it doesn't, make it one of your six topics to keep exploring, with a hook that names the thread. Never add a sentence only to fit one in:");
  for (const t of threads) L.push(`- [[${t.to}]]: ${t.label} (${t.src})`);
  return L.join('\n');
}

/* ---------- a live page, in parts (lib/split.js) ----------
   The top, the facts under it, a plan and the ways on are asked for at once, then three sections at once. Each prompt says
   what the page is for and what this part is, and leaves the rest to the writer: held to "every fact is stated in the
   article", pages were right and dull, and 22 of 24 blind readings went to these (2026-12-23). Every shape is shown, not
   described, and never begins with "…" (sections then began mid-sentence). */
export const SPLIT_KINDS = KINDS.filter(k => k !== 'idea');
const KIND_LIST = SPLIT_KINDS.join(', ');
const PAGE_AIM = `Dorkhub is an encyclopedia for people who read for the pleasure of finding things out. They wander from page to page, and each page is the best two minutes anyone could spend on its topic: true, concrete, and told by someone who knows the subject from the inside and loves what is strange about it.

What makes a page good is what it chooses to tell. Pick the people, moments, causes and numbers a reader will repeat at dinner over the ones that merely belong in a reference book, and explain how things work rather than that they are important. Write plainly and with some life, in sentences of different lengths. These readers open hundreds of pages, so anything that sounds like a formula wears out: no rhetorical questions, no "not just this but that", no flourish on what nobody did or knows, no closing line that sums up.

Everything on it is true. Where your memory of a name, date, number or quote is hazy, tell the story without it. Call a legend a legend and a dispute a dispute, in a word, without dwelling on it.`;

/** @typedef {import('./articles.js').Source} Source */
/** What every part of every page is written by, the same to the letter each time and first in each request: Anthropic keeps it
    for five minutes and reads it again at a twentieth of the price. Only what all parts share: with the shapes of all of them
    in it, a writer asked for the plan wrote the page (2026-12-23).
    What may come from memory and what may not: "give only what you are sure of" left as many serious errors as no source at
    all, since a writer is sure of what it half remembers. */
export const HOUSE = `${PAGE_AIM}

Links. A link opens a page of its own, so link the specific, surprising things your sentences are about that a curious person would stop to look up: never the page's own topic, nor something as broad as a country, a century or a whole science. Write it as [[words shown|Topic|kind]]: the words as the sentence has them, the name an encyclopedia has its article under (no leading "The"; a qualifier in parentheses only when the bare name means several things), and its kind, one of ${KIND_LIST}.

Sources. A request may come with part of what an encyclopedia says. That is your source for what is true, not for how to tell it: it buries its best stories, and much of it is dull. Find them, and tell them in your own words, never speaking of a source: the reader has only your page.
Where it is on the page's own topic, names, dates, numbers, quotes, who did what and what caused what all come from there. From what you know yourself, add how a thing works, looks, sounds or feels; where the source leaves a detail out, you leave it out.
Where it is only the nearest there is, take its word wherever it bears on the topic. Past that, tell what you know well: how things work, and what is famous. A study, a ruling, a record, a year or a name you only half remember is left out.

`;
/** @param {Source | null} [source] */
const said = source => (source ? `What the encyclopedia says ${source.exact ? "of this page's own topic" : `on ${source.titles.join(' and on ')}, the nearest it has to this page's topic`}:
"""
${source.text}
"""

` : '');
/** What this page is. @param {PageInput} p */
function pageAsked(p) {
  const L = [];
  if (p.bridge) L.push(`This page connects two topics, "${p.bridge[0]}" and "${p.bridge[1]}": it shows how the one leads to the other, as a chain of specific steps (people, mechanisms, ideas, events). Its title names the thread between them, never "From A to B".`);
  else if (p.q) L.push(`The reader asked: "${p.title}". The page answers it, plainly and early, then goes further. Its title is short and names its subject.`);
  else L.push(`The page's topic: "${p.title}".`);
  if (p.ctx) L.push(`The reader chose this name on the page about "${p.ctx}": if it could mean several things, it is the one meant there.`);
  if (p.lens !== 'encyclopedic') L.push(`Its voice: ${LENS_VOICE[p.lens]}`);
  return L.join('\n');
}

/** @param {PageInput} p @param {Source | null} [source] @returns {string} */
export const topPrompt = (p, source) => `${HOUSE}${said(source)}Write the top of one page, in this shape:

# Title :: kind
> The deck
---
The opening paragraph, with a [[words shown|Topic|kind]] in it.

The kind is what the topic is, one of those above.
The deck is one sentence, under 22 words, that makes a curious reader want the page.
The opening is two or three sentences, 45 to 60 words: the thing itself, so vividly that a newcomer can picture it and knows what it is, and the one thing that makes it remarkable. It doesn't repeat the deck. The story below it, of who, when, how and why, is being told by other writers, so leave them that, and stop after this one paragraph.
If it is nothing you have ever heard of, or someone known only to their friends, write the one word "unknown" instead: never make a topic up.

${pageAsked(p)}`;
/** The facts are looked up more than written, so they are asked for on their own. @param {PageInput} p @param {Source | null} [source] @returns {string} */
export const factsPrompt = (p, source) => `${said(source)}Under the title of each page in Dorkhub, an encyclopedia for curious people, stand three facts worth having at a glance.

${pageAsked(p)}

Write the three facts for this page, one to a line as "Label :: value": a label of one to three words, a value under seven words, its numbers rounded and with units. ${source ? 'They come from what the encyclopedia says. ' : ''}Choose what a curious reader wants to know first about the topic as a whole, not one version or part of it; nothing you are unsure of, and no two that say the same. Write those three lines and nothing else.`;
/* the rows a plan may ask a section for; figures repeated the key facts and invited numbers nobody has (2026-12-23) */
const PLAN_PANELS = {
  timeline: '::: timeline\n<the date> :: <what happened, under 12 words>\n:::',
  steps: "::: steps\n<the step's own name> :: <what happens in it, under 16 words>\n:::",
  compare: "::: compare <A> | <B>\n<what is compared> :: <A's> | <B's>\n:::",
};
/** @typedef {{ heading: string, tells: string, panel: string }} Section */
/** @param {PageInput} p @param {Source | null} [source] @returns {string} */
export const planPrompt = (p, source) => `${HOUSE}${said(source)}${pageAsked(p)}

Plan this page. Its opening, written by someone else, says what the topic is and the one thing that makes it remarkable, and no more. Below it come three sections, each written by a different writer at the same moment, who can't see the others' work. Write three lines, one a section, and nothing else, each in this shape:

## Heading :: what is this section's alone to tell

A heading is two to six words that could stand on no other page. After "::", name in under ten words what belongs to that section and no other, the two or three things it turns on, as notes and not a sentence. Between them the three tell what a reader most needs to know of this topic and what is strangest in it, each making the reader want the next.${source && !source.exact ? ` The articles above are only near this topic: plan the page it needs, never a section on what is theirs alone.` : ''}
If a few rows would show one section's substance better than prose, end that one line with " :: timeline", " :: steps" or " :: compare". Most pages need none.`;
/** @param {PageInput} p @param {{ kind: string, top: string, plan: Section[], mine: number, aside: boolean }} o top: the deck, the facts and the opening
    @param {Source | null} [source] @returns {string} */
export function sectionPrompt(p, { kind, top, plan, mine, aside }, source) {
  const shape = KIND_SHAPE[/** @type {keyof typeof KIND_SHAPE} */ (kind)], own = plan[mine], panel = PLAN_PANELS[/** @type {keyof typeof PLAN_PANELS} */ (own.panel)];
  return `${HOUSE}${said(source)}You write one section of a page, while other writers write the others at the same moment. Write it in this shape, and nothing else:

## The heading you are given

A short paragraph, with a [[words shown|Topic|kind]] in it, and another [[words shown|Topic|kind]].

A short paragraph, with a [[words shown|Topic|kind]] in it.

Two paragraphs of two or three sentences each, 80 words in all and never over 110: these pages are dense, so tell the best of it once and cut the rest. The reader has just read the page's top and the section before yours, so begin past them, in your own part of the story. Everyone writing this page has the same facts in front of them: what is on the page already, each number in it too, and what another section's note names, is taken, so don't tell it again, even in passing. Keep to your own note in the plan.

${pageAsked(p)}
${shape ? `It is a ${kind}: the whole page should ${shape}.\n` : ''}
Already on the page:
${top}

The plan:
${plan.map((s, i) => `${i + 1}. ${s.heading}: ${s.tells}`).join('\n')}

You write section ${mine + 1}, "${own.heading}".${panel ? `\nBetween its two paragraphs put this panel, three to six rows, and let it carry those details so the prose needn't:\n${panel}` : aside ? '\nAfter one of the paragraphs, on a line of its own starting "^ ", add a note for the margin: one true sentence under 25 words, a stray detail too good to leave out that the paragraphs do not mention.' : ''}`;
}
/** @param {PageInput} p @returns {string} */
export const waysPrompt = p => `${HOUSE}${pageAsked(p)}

This page is being written. Choose what its reader might open next: nine topics, a line each, then "???" on a line of its own and three questions, and nothing else. For a page on honey they might begin so:

- [[Honeyguide]] :: a wild bird that leads people to bees' nests, then waits for the wax :: creature
???
Does honey ever go off?

Six of the topics go deeper into this subject, past what its own page would tell; three leap somewhere else entirely through one specific, true thread, and the line says what the thread is. All nine are things you know well: where no true leap comes to mind, go deeper instead. Each line says, in under 14 words, the most surprising true thing about its topic, never a definition. Topics are named by the rule for links, and the kind comes last on the line.
The questions are ones this reader might ask next, each under 14 words, naming its subject so it makes sense alone, and taking nothing for granted that may not be so.`;
/** The lines on the topics a page leads to, held to how their articles open by a light writer: from memory alone, one in eight
    was wrong (2026-12-23). @param {string} page @param {{ topic: string, hook: string, text: string }[]} topics @returns {string} */
export const linesPrompt = (page, topics) => `A page on "${page}" in an encyclopedia for curious people leads to the topics below. Each has a line meant to make a reader open it, written from memory, and what another encyclopedia says of the topic.

${topics.map((t, i) => `${i + 1}. ${t.topic}\nThe line: ${t.hook || '(to be written)'}\nThe encyclopedia: ${t.text}`).join('\n\n')}

Answer for each, numbered the same, and write nothing else:
- "1. ok" where the encyclopedia is about the same thing as the line and nothing in it contradicts the line. It need not mention what the line says.
- "1. " and a new line where it is still to be written, or where it is wrong: the most surprising, concrete thing the encyclopedia does say of the topic, told plainly in under 14 words as one whole thought, never a definition, without the topic's name before it. The reader sees only the line, so never explain a change or mention an encyclopedia.
- "1. other" where the encyclopedia is about some other thing of that name.`;
/* what to read for a question, or a topic with no article under its own name */
/** @param {PageInput} p @returns {string} */
export const nearestPrompt = p => `Which articles in the English Wikipedia would a writer read first, to get the facts right on a page about the topic below? Write their exact titles, the best first, at most three, one to a line and nothing else. If none bears on it, write "none".

The topic: ${p.title}${p.ctx ? `, as the page on "${p.ctx}" means it` : ''}`;

/* ---------- the small tasks around a page ---------- */
/** @param {{ title: string }} c */
const ctxLine = c => `The reader is on the page "${c.title}" of Dorkhub, an encyclopedia for curious people.`;
/** the topics a passage links: with the page's own, whose articles a tool may read @param {any} o @returns {string[]} */
const linked = o => (Array.isArray(o.links) ? o.links.slice(0, 3).map((/** @type {unknown} */ x) => str(x, 160)).filter(Boolean) : []);
/** @param {unknown} raw */
const onPage = raw => { const o = obj(raw); return { o, title: need(o.title, 160, 'title') }; };

/* A tool's words stand in the page, among a writer's that were held to an article. Told only to "flag anything uncertain",
   the tools ended on a note to themselves ("I'm confident of the general outline, but verify his birth year") and listed
   what was "worth opening" (2026-12-23). So they read the article too, and say what they know or nothing. */
/** @param {Article[]} articles */
const reading = articles => (articles.length ? `What an encyclopedia says that bears on it:
"""
${articles.map(a => (articles.length > 1 ? `On ${a.title}: ${a.text}` : a.text)).join('\n\n')}
"""

` : '');
/** @param {Article[]} articles */
const inPage = articles => `${articles.length ? 'Names, dates, numbers and who did what come from the encyclopedia\'s words; how a thing works, looks or feels you may add from what you know. ' : 'Leave out any name, date or number you are not sure of. '}Tell it in your own words. Link two or three specific things where your sentences name them, as [[words|Topic]], never as a list.
Your paragraph is set in the page exactly as you write it. So write only the paragraph, about the thing itself: no heading, not a word on how sure you are or on what to read next, and never "the paragraph", "the passage" or "the encyclopedia".`;
const UNFOLD = {
  simpler: 'Tell it again so a sharp 12-year-old gets it at once: 50 to 80 words, the same facts, one comparison to something they have seen or held, never condescending.',
  deeper: 'Go one level further down than it does: the mechanism, the cause or the detail it passed over. Take one thread and follow it, in 60 to 100 words. Start where the paragraph stops, and repeat nothing it says.',
  example: 'Give one real case that makes it vivid: a person, a place, an object or a day, in 60 to 90 words. Start inside the case.',
  counter: 'Give the best case against it, or the part of it that people argue over: what is said instead, by whom, and why, in 60 to 90 words. If nobody argues with it, tell what most people get wrong about it.',
};
/** An article, cut to what bears on the matter. @typedef {{ title: string, text: string }} Article */
/** What a tool reads before it writes: the articles on `titles` (the first two there are; without one, the nearest to `on`),
    as they bear on `about`. @typedef {{ titles: string[], on: { title: string, ctx?: string }, about: string, size: number }} Reads */

/**
 * @typedef {object} Task
 * @property {(raw: unknown) => any} input  validate and normalize
 * @property {(input: any, articles: Article[]) => string} prompt  `articles`: what `reads` found
 * @property {number} maxTokens  output budget
 * @property {'page' | 'extra' | null} spends  which trial allowance it uses
 * @property {boolean} cacheable  identical requests may share an answer
 * @property {(text: string) => boolean} [usable]  a finished answer worth caching (default: any text)
 * @property {(text: string) => boolean} [clean]  one to keep at once; a usable answer that isn't gets one more try a day (lib/write.js)
 * @property {(input: any) => Reads} [reads]
 * @property {boolean} [inPage]  its words stand in the page, so any on its source or to itself are left out
 * @property {(input: any, articles: Article[]) => (line: string | null) => string} [shape]  what the reader is sent for each line written, and at the end (null); one that `reads` needs an article
 * @property {boolean} [light]  a few words, so the quick model writes them
 * @property {boolean} [byokOnly]
 */

/* What a finished answer must look like before it may be served to anyone else from cache: a page is whole. One that
   shows something its writer wrote to itself (lib/leftovers.js) is left for the next reader to get afresh, once a day.
   Its own reader has it either way. */
/** @param {string} t */
export const wholePage = t => { const A = parseArticle(t, false); return !!A.title && A.bodyDone && A.blocks.filter(b => b.t === 'p').length >= 3 && cardsOf(A).length >= 4 && Object.keys(A.gloss).length >= 6; };
const cleanPage = (/** @type {string} */ t) => !leftovers(t).length;
/** @param {string} t */
export const usablePage = t => wholePage(t) && cleanPage(t);
/** @param {string} t */
const usableText = t => t.trim().length >= 40;

/** Where pages belong in Your world (src/shared/fields.js). It is a question of its own, for the light writer: whoever writes a page is
    never told of the fields, so they take nothing from its writing. It says what a thing is before where it goes: asked for the subject
    cold, it filed giant squid under mammals. And a page alone is a form to fill in, where one answer in ten to a plain question ran on
    past its line (1,509 topics, 2026-12-30). @param {{ title: string, deck?: string }[]} pages */
export function shelfPrompt(pages) {
  const one = pages.length === 1, said = (/** @type {{ title: string, deck?: string }} */ { title, deck }) => `${title}${deck ? `\n   It begins: ${deck}` : ''}`;
  return `An encyclopedia keeps each page in one of these fields, and inside the field under a subject. After each field are a few of its subjects; there are many more.

${FIELDS.map(f => `${f.name}: ${f.some}`).join('\n')}

${one ? `The page: ${said(pages[0])}` : `The pages:\n${pages.map((p, i) => `${i + 1}. ${said(p)}`).join('\n')}`}

Which field is ${one ? 'it' : 'each'} kept in, and under which subject? A person is kept with what they are known for. The subject is one plain word or two that a hundred other pages could share, whether or not it is listed above.

${one ? `Answer by filling in these three lines, with nothing before or after them:
What it is: (two or three words)
Field: (one of the fields above)
Subject: (a word or two)` : `Answer with a line for each page and nothing else: its number and a full stop, then what it is in two or three words, ">", the field, a colon and the subject. For example:
4. a flat bread > Everyday life: food`}`;
}

/** @type {Record<string, Task>} */
export const TASKS = {
  page: { input: pageInput, prompt: pagePrompt, maxTokens: 3000, spends: 'page', cacheable: true, usable: wholePage, clean: cleanPage },

  peek: {
    input: raw => { const { o, title } = onPage(raw); return { title, passage: str(o.passage, 600), target: need(o.target, 160, 'target') }; },
    reads: c => ({ titles: [c.target], on: { title: c.target, ctx: c.title }, about: c.passage, size: 2600 }),
    prompt: (c, articles) => `${ctxLine(c)} They have stopped at "${c.target}" in this passage: "${c.passage}"

${reading(articles)}Give them a glimpse of ${c.target} without leaving the page: one paragraph of 60 to 90 words. Say what it is in a few words, then the one or two strangest or most telling particulars there are about it. ${inPage(articles)}`,
    inPage: true, usable: usableText, maxTokens: 400, spends: 'extra', cacheable: true,
  },

  unfold: {
    input: raw => { const { o, title } = onPage(raw); const mode = typeof o.mode === 'string' && o.mode in UNFOLD ? /** @type {keyof typeof UNFOLD} */ (o.mode) : null; if (!mode) throw new BadInput('bad mode'); return { title, paragraph: need(o.paragraph, 900, 'paragraph'), links: linked(o), mode }; },
    reads: c => ({ titles: [c.title, ...c.links], on: c, about: c.paragraph, size: 4500 }),
    prompt: (c, articles) => `${ctxLine(c)} They have stopped at this paragraph: "${c.paragraph}"

${reading(articles)}${UNFOLD[/** @type {keyof typeof UNFOLD} */ (c.mode)]} ${inPage(articles)}`,
    inPage: true, usable: usableText, maxTokens: 400, spends: 'extra', cacheable: true,
  },

  /* skeptic mode: the page's claims beside Wikipedia's own words (lib/evidence.js) */
  doubt: {
    input: raw => { const { o, title } = onPage(raw); return { title, page: need(o.page, 9000, 'page', text) }; },
    reads: c => ({ titles: [c.title], on: c, about: c.page, size: 14000 }),
    prompt: (c, articles) => { const { mine, theirs } = sides(c.page, articles); return `A page on "${c.title}", its sentences numbered:
${mine.map((s, i) => `${i + 1}. ${s}`).join('\n')}

What Wikipedia says that bears on it, its sentences numbered too:
${theirs.map((t, i) => `w${i + 1}. ${t.s}`).join('\n')}

Hold the page to Wikipedia. Go through it from the first sentence to the last, and take each one that states a fact someone might repeat: a date, a number, a first or a most, who did what and when, a cause. For each, find the one Wikipedia sentence that speaks of that fact.
Answer with a line for each and nothing else: the page's sentence, Wikipedia's, that fact as each side has it in a few words, and a sign. Like these, from a page on honey:
4 w12: never spoils if sealed / does not spoil when sealed =
7 w30: tomb sealed in 1922 / tomb opened in 1922 x
9: a twelfth of a teaspoon / not said ?
"=" only where Wikipedia's sentence says that same fact, a rounder number or other words included. "x" where only one can, so the page would have to be corrected: another date, number, name or order of events. "?" where none of Wikipedia's sentences says it.`; },
    shape: (c, articles) => claims(sides(c.page, articles)),
    usable: t => jsonLines(t, true).length >= 3, maxTokens: 1000, spends: 'extra', cacheable: true,
  },

  /* the one thing to keep from each page of a trail, in the page's own facts (lib/evidence.js, kept) */
  recap: {
    input: raw => {
      const pages = list(obj(raw).pages, 12, x => { const p = obj(x); const title = str(p.title, 160), said = text(p.text, 3200); return title && said ? { title, text: said } : null; });
      if (!pages.length) throw new BadInput('a recap needs a page');
      return { pages };
    },
    prompt: c => `Someone has spent an evening reading in an encyclopedia for curious people. These are the pages they read:

${c.pages.map((/** @type {{ title: string, text: string }} */ p, /** @type {number} */ i) => `${i + 1}. ${p.title}\n"""\n${p.text}\n"""`).join('\n\n')}

For each page, write the one thing in it they will still be telling people next week. Not what the page is about, nor its most important fact: the particular that makes someone say "wait, really?", with the number that makes it land, or the reason where the page gives one. One sentence of 12 to 30 words, plain and spoken, true on its own to someone who has not read the page.
Take everything from the page itself, with its names and numbers as they stand there. Answer with a line for each page and nothing else: its number, its title, and the sentence, like this one from a page on honey:
4. Honey :: Honey found in a pharaoh's tomb after 3,000 years was still good to eat, because nothing can live in something that dry.`,
    shape: c => kept(c.pages),
    usable: t => jsonLines(t, true).length > 0, maxTokens: 900, spends: 'extra', cacheable: true,
  },

  quiz: {
    input: raw => {
      const pages = list(obj(raw).pages, 8, x => { const p = obj(x); const title = str(p.title, 160); const text = typeof p.text === 'string' ? p.text.trim().slice(0, 900) : ''; return title && text ? { title, text } : null; });
      if (pages.length < 2) throw new BadInput('a quiz needs two pages');
      return { pages };
    },
    prompt: c => `A reader has been reading these pages on Dorkhub, a generative encyclopedia:

${c.pages.map((/** @type {{ title: string, text: string }} */ p) => `## ${p.title}\n${p.text}`).join('\n\n')}

Write a quiz of 5 questions on what is most worth remembering in them: how something works, why it happened, the detail one would tell a friend, rather than a bare date or a name. Use only what is stated above, and take from as many of the pages as you can. Each question names what it asks about, so it makes sense to someone who read the page yesterday.
Reply with five lines and nothing else, a JSON object on each, like this one from a page on honey:
{"q": "Why does honey in a shut jar never spoil?", "right": "It holds too little water", "wrong": ["Its sugar turns to alcohol", "Wax seals out the air", "Bees add a preservative"], "why": "Under 18 percent water, it draws moisture out of anything that tries to grow in it.", "page": "Honey"}
"q" is under 18 words. All four answers are a few words long, the same sort of thing and believable, and only one is right. "why" is one sentence that adds the story behind the answer, never mentioning a page. "page" is the exact title of the page it comes from.`,
    maxTokens: 1200, spends: 'extra', cacheable: false,
  },

  /* where pages read before they were filed as they were written belong in Your world: a line of each is all it is told */
  shelves: {
    input: raw => {
      const pages = list(obj(raw).pages, 30, x => { const p = obj(x); const title = str(p.title, 160); return title ? { title, deck: str(p.deck, 200) } : null; });
      if (!pages.length) throw new BadInput('there is no page to file');
      return { pages };
    },
    prompt: c => shelfPrompt(c.pages),
    shape: c => filed(c.pages.length),
    usable: t => jsonLines(t, true).length > 0, maxTokens: 750, spends: 'extra', cacheable: true, light: true,
  },

  /* Proves a key works with the chosen model before the browser saves it. */
  check: { input: () => ({}), prompt: () => 'Reply with the single word OK.', maxTokens: 5, spends: null, cacheable: false, byokOnly: true },
};
