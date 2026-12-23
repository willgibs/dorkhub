/* ================= the mock writer: local development, tests and previews =================
   A stand-in language model that streams believable, correctly formatted output for
   every task, so the whole interface can be exercised without a key or any spend.
   It is only reachable when DH_MOCK=1 outside production (see lib/ai.js).

   A page or quick-tool answer recorded from a real writer (lib/recorded.js) is replayed at a
   writer's pace: a page as the live writer sends one, an answer a few words at a time after a
   pause. Anything else gets a synthetic stand-in. Pace: "writer" (the default), "quick" (no pause, short bursts; the
   browser test) or "fast" (no waiting at all; unit tests).

   Failure drills, by putting a marker in a page title or using a key containing "bad":
   [fail-early] fails before any text, [fail-mid] fails halfway, [cut] stops at the
   length limit, [slow] streams slowly, [garbled] answers a JSON task with prose. */

import { APICallError } from 'ai';
import { capFirst, keyOf } from '../src/shared/article.js';

const TOPICS = [
  ['Grid cells', 'Neurons that tile the space around you into hexagons', 'mechanism'],
  ['Bomb pulse', 'Cold War tests left a timestamp in every living cell', 'phenomenon'],
  ['Premelting', 'Ice wears a liquid skin far below its melting point', 'phenomenon'],
  ['Whale falls', 'One carcass feeds a deep-sea city for fifty years', 'phenomenon'],
  ['Cuneiform', 'Wedges pressed in clay that kept accounts for 3,000 years', 'work'],
  ['Fresnel lens', 'A lighthouse lens folded into rings of glass', 'technique'],
  ['Tulip breaking virus', 'The aphid-borne disease behind the priciest flowers', 'creature'],
  ['Antikythera mechanism', 'A Greek bronze computer that predicted eclipses', 'thing'],
  ['Kessler syndrome', 'A cascade of collisions that could close orbit', 'phenomenon'],
  ['Regelation', 'Ice that melts under pressure and refreezes behind', 'mechanism'],
  ['Endosymbiosis', 'The ancient merger that put bacteria inside your cells', 'concept'],
  ['Singing sand dunes', 'Desert dunes that boom like low organ notes', 'mystery'],
  ['Mycorrhizal networks', 'Fungal threads that trade sugar between trees', 'thing'],
  ['The longitude problem', 'Why ships needed a clock that ignored the sea', 'event'],
  ['Ball lightning', 'Glowing spheres that drift through rooms, then vanish', 'mystery'],
  ['Stradivarius varnish', 'Was the secret in the wood, the finish or the myth?', 'mystery'],
];

/** @param {string} s */
const hashOf = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h; };
/** @param {string} title @param {number} n */
function topicsFor(title, n) {
  const k = title.toLowerCase(); const start = hashOf(k) % TOPICS.length;
  /** @type {string[][]} */
  const out = [];
  for (let i = 0; out.length < n && i < TOPICS.length; i++) { const t = TOPICS[(start + i * 5) % TOPICS.length]; if (!k.includes(t[0].toLowerCase()) && !out.includes(t)) out.push(t); }
  return out;
}

/* Every synthetic page has the same two panels: facts beside its first paragraph and a guess after
   its third (the browser test checks both). The recorded pages carry every other kind of panel. */
const MOCK_FACTS = '::: facts\nWritten by :: the local mock writer\nCost :: nothing at all\nTopics it knows :: sixteen\n:::';
const MOCK_GUESS = '::: guess\nQuestion :: How many words of this page did a real writer write?\nAnswer :: 0\nWhy :: Every line here comes from the local mock writer.\n:::';

/* A page in the format pages are written in now: written for its topic, the topic's kind on the
   title line, six equal cards to open next. Its input is what pageInput keeps: title, lens, q, ctx, bridge. */
/** @param {any} p */
export function page(p) {
  const title = p.bridge ? `What joins ${p.bridge[0]} and ${p.bridge[1]}` : p.q ? `The answer to ${String(p.title).replace(/\?\s*$/, '')}` : capFirst(p.title);
  const T = topicsFor(p.title, 12); const L = (/** @type {number} */ i) => `[[${T[i][0]}]]`;
  const KIND = ['concept', 'phenomenon', 'mechanism', 'thing', 'place', 'event', 'creature', 'mystery'][hashOf(keyOf(p.title)) % 8];
  return `# ${title} :: ${KIND}
> A stand-in page from the local mock writer, shaped exactly like a real one so the interface can be tested for free.
!!!
A key fact :: Stands in for a real one
Another :: About 3 mm, made up
A third :: Written by the mock writer
+++
${T.slice(0, 10).map(t => `[[${t[0]}]] :: ${t[2]}`).join('\n')}
---
This opening paragraph stands in for the real thing. It links ${L(0)} and ${L(1)} so link colours, hover cards and peeks all have something to work with, and it runs long enough to wrap across several lines on a phone.
^ A margin note sits beside the paragraph it belongs to.

${MOCK_FACTS}

## Where the mock begins
The second paragraph links ${L(2)} and ${L(3)}, then keeps going for a while so the reveal animation has a few lines to glide through before the next heading appears.

A third paragraph mentions ${L(4)} in passing, the way a real page threads its plan through the body.
^ Another aside, under thirty words, about ${T[4][0].toLowerCase()}.

${MOCK_GUESS}

## A section in the middle
Here ${L(5)} and ${L(6)} meet. Real pages use this space for the mechanism, the numbers and the surprising turn.

## Where it goes next
Finally ${L(7)}, ${L(8)} and ${L(9)} close the page and set up the topics below.
===
- [[${T[10][0]}]] :: ${T[10][1]} :: ${T[10][2]}
- [[${T[11][0]}]] :: ${T[11][1]} :: ${T[11][2]}
- [[${T[0][0]}]] :: ${T[0][1]} :: ${T[0][2]}
- [[${T[2][0]}]] :: ${T[2][1]} :: ${T[2][2]}
- [[${T[3][0]}]] :: ${T[3][1]} :: ${T[3][2]}
- [[${T[5][0]}]] :: ${T[5][1]} :: ${T[5][2]}
???
What would a real page say about ${T[0][0].toLowerCase()}?
How does the mock writer pick its links?
Why does the mock writer only know sixteen topics?
&&&
${T.slice(0, 10).map(t => `[[${t[0]}]] :: ${t[1]}`).join('\n')}
`;
}

/** What Claude Haiku 5.5 called the regions of the sample worlds (scripts/sample-world.mjs, 2026-12-23): a name, and the topics it was given
    @type {[string, string][]} */
const REGIONS = [
  ['Limits of Perception', 'Black holes; Infinity; Optical illusions'],
  ['Space and perception', 'Black holes; Infinity; Optical illusions'],
  ['Life beneath the surface', 'Octopuses; Coral reefs; Fungal networks'],
  ["Earth's fiery forces", 'Pompeii; Roman concrete; Volcanoes'],
  ["Nature's electric currents", 'Lightning; Venus flytraps; Magnets'],
  ['Life and its traces', 'Octopuses; Coral reefs; Fungal networks; DNA; Axolotls; Stonehenge; Pyramids of Giza; Göbekli Tepe; Ice ages'],
  ['Stars and solar forces', 'Magnets; Sun; Voyager probes; Fireworks; Supernovas; Big Bang; Northern lights; Carrington Event; Kessler syndrome'],
  ['Puzzles of the mind', 'Black holes; Infinity; Optical illusions; Enigma machine; Rubik’s Cube; Mona Lisa; Terracotta Army'],
  ['Eruptions and fire', 'Pompeii; Roman concrete; Volcanoes; Lightning; Venus flytraps'],
  ['Cold and the Moon', 'Why is ice slippery?; Antarctica; Tardigrades; Moon; Apollo 11'],
  ['The mind at rest', 'Dreams; Déjà vu; Memory palaces; Synaesthesia'],
  ['Volcanic ground', 'Pompeii; Roman concrete; Volcanoes; Lightning; Quicksand; Earthquakes; Diamonds; Atlantis; Thera eruption; Tsunamis; Mars; Umami'],
  ['Ancient builders', 'DNA; Axolotls; Stonehenge; Pyramids of Giza; Göbekli Tepe; Ice ages; Fingerprints; Origami; Boomerangs; Tutankhamun; Woolly mammoths'],
  ['Mathematical beauty', 'Infinity; Optical illusions; Mona Lisa; Terracotta Army; Snowflakes; Fractals; Placebo effect; Golden ratio; Möbius strips'],
  ['Minds without brains', 'Octopuses; Coral reefs; Fungal networks; Dreams; Déjà vu; Memory palaces; Synaesthesia; Slime moulds'],
  ['Solar storms', 'Venus flytraps; Magnets; Sun; Voyager probes; Northern lights; Carrington Event; Kessler syndrome; Morse code'],
  ['Ice and the Moon', 'Why is ice slippery?; Antarctica; Tardigrades; Moon; Apollo 11; Antikythera mechanism; Solar eclipses'],
  ['Deep sea', 'Mariana Trench; Bioluminescence; Anglerfish; Giant squid; Whale falls; Hydrothermal vents; Geysers'],
  ['Space physics', 'Black holes; Fireworks; Supernovas; Big Bang; Time travel; Wormholes; Holograms; Neutron stars; Gravitational waves'],
  ['Codes and ciphers', 'Enigma machine; Rubik’s Cube; Hieroglyphs; Voynich manuscript; Rosetta Stone; Alan Turing'],
];
/** @type {Record<string, (c: any) => string>} */
const SMALL = {
  peek: c => `${c.target} is shown here by the mock writer: a short peek that stays on the page. It links [[${topicsFor(c.target, 2)[0][0]}]] and [[${topicsFor(c.target, 2)[1][0]}]] so the peek has places to go.`,
  unfold: c => `The mock writer's take on this paragraph (${c.mode}): it would add a mechanism, a number or a caveat here, and link [[${topicsFor(c.paragraph, 1)[0][0]}]].`,
  recap: c => c.pages.map((/** @type {{ title: string }} */ p, /** @type {number} */ i) => JSON.stringify({ n: i + 1, line: `The mock writer would keep one thing from ${p.title}, with the number that makes it land.` })).join('\n'),
/* as a reader is sent them (lib/evidence.js) */
  doubt: () => [{ quote: 'It links', rating: 'same', evidence: 'The mock writer agrees with itself.', from: 'Mock' }, { quote: 'stands in for the real thing', rating: 'differs', evidence: 'It is the real thing, says nobody.', from: 'Mock object' }, { quote: 'long enough to wrap', rating: 'silent', evidence: '', from: '' }, { tally: { same: 9, differs: 1, silent: 2 } }].map(c => `${JSON.stringify(c)}\n`).join(''),
  quiz: c => Array.from({ length: 5 }, (_, i) => JSON.stringify({ q: `Mock question ${i + 1}: which page was this?`, right: 'This one', wrong: ['Another', 'Neither', 'Both'], why: 'Because the mock says so.', page: c.pages[i % c.pages.length].title })).join('\n'),
  /* a region of the sample worlds, or one much like it, is called what the real writer called it */
  regions: c => {
    const used = new Set(c.taken); return c.regions.map((/** @type {{ topics: string[] }} */ { topics }, /** @type {number} */ i) => {
      const [best] = REGIONS.map(([name, of]) => { const was = of.split('; '), both = topics.filter(t => was.includes(t)).length; return { name, like: both / (was.length + topics.length - both) }; }).filter(x => x.like > .2 && !used.has(x.name)).sort((a, b) => b.like - a.like);
      const name = best?.name || `Mock land ${i + 1}`; used.add(name); return JSON.stringify({ n: i + 1, name });
    }).join('\n');
  },
  check: () => 'OK',
};

/** @param {string} title */
const fail = title => new APICallError({ message: `mock failure (${title})`, url: 'mock://write', requestBodyValues: {}, statusCode: 529, isRetryable: false });

/** @param {any} input @returns {Promise<string | null>} */
async function recordedPage(input) {
  /* DH_MOCK_PAGES=<folder>, on a developer's machine: pages kept there as <address>.txt are replayed first, so a wait
     can be watched with pages a writer wrote today (the recorded ones are in the format of 2026-10) */
  if (process.env.DH_MOCK_PAGES) {
    const { readFile } = await import('node:fs/promises'); const { slugOf } = await import('../src/shared/world.js');
    const own = await readFile(`${process.env.DH_MOCK_PAGES}/${slugOf(String(input?.title || ''))}.txt`, 'utf8').catch(() => null);
    if (own) return own;
  }
  const { RECORDED } = await import('./recorded.js');
  const k = keyOf(input?.title); const r = RECORDED.find(p => keyOf(p.title) === k);
  return r ? r.text : null;
}

/* Which recorded answer a quick tool's request should get: the page it ran on, plus whatever
   else tells two requests on that page apart. */
/** @param {string} task @param {any} c @returns {string} */
function toolKey(task, c) {
  switch (task) {
    case 'peek': return `${keyOf(c.title)} | ${keyOf(c.target)}`;
    case 'unfold': return `${keyOf(c.title)} | ${c.mode} | ${keyOf(c.paragraph).slice(0, 60)}`;
    case 'doubt': return keyOf(c.page).slice(0, 80);
    default: return keyOf(c.title);
  }
}
/** @param {string} task @param {any} input @returns {Promise<string | null>} */
async function recordedTool(task, input) {
  const { RECORDED_TOOLS } = await import('./recorded.js');
  /* a quiz is on whichever pages were read: those questions there are on them */
  if (task === 'quiz') {
    const on = new Set(input.pages.map((/** @type {{ title: string }} */ p) => keyOf(p.title)));
    const asked = RECORDED_TOOLS.filter(t => t.task === 'quiz').flatMap(t => t.text.split('\n')).filter(L => on.has(keyOf(JSON.parse(L).page)));
    return asked.length > 2 ? asked.slice(0, 5).join('\n') : null;
  }
  /* a recap keeps a line from each page: the recorded ones, wherever there is one */
  if (task === 'recap') {
    const lines = input.pages.map((/** @type {{ title: string }} */ p) => RECORDED_TOOLS.find(t => t.task === 'recap' && t.key === keyOf(p.title))?.text);
    return lines.some(Boolean) ? lines.map((/** @type {string | undefined} */ line, /** @type {number} */ i) => JSON.stringify({ n: i + 1, line: line || JSON.parse(SMALL.recap({ pages: [input.pages[i]] })).line })).join('\n') : null;
  }
  const k = toolKey(task, input); const r = RECORDED_TOOLS.find(t => t.task === task && t.key === k);
  return r ? r.text : null;
}

/* A recorded page arrives as the live writer sends one (lib/split.js), so a preview is as fast as the site and no faster:
   its medians over 30 pages from this Mac (2026-12-23). Each part goes out over its own span, in ms after the request: the
   second section is written by the time the first is read out, and most of the third. */
const PARTS = { deck: [1100, 1450], opening: [1550, 2700], sections: [[3300, 5700], [5800, 5900], [6000, 6900]], ways: [7300, 7400] };
/** @param {string} text @returns {{ text: string, at: number }[]} the page in pieces, each with when it is due */
export function timeline(text) {
  const cuts = [...text.matchAll(/^(?:!!!|\+\+\+|---|## .*|===)$/gm)], body = cuts.findIndex(m => m[0] === '---'), end = cuts.findIndex(m => m[0] === '==='), heads = cuts.slice(body + 1, end < 0 ? undefined : end).filter(m => m[0][0] === '#').map(m => m.index);
  /* everything above the opening, but the title and deck, comes with it */
  const from = [0, cuts[0]?.index ?? text.length, ...heads.slice(0, 3), ...(end < 0 ? [] : [cuts[end].index]), text.length];
  const spans = [PARTS.deck, PARTS.opening, ...PARTS.sections.slice(0, heads.length), ...(end < 0 ? [] : [PARTS.ways])];
  return spans.flatMap(([on, off], k) => {
    const pieces = text.slice(from[k], from[k + 1]).match(/[\s\S]{1,24}/g) || [];
    return pieces.map((t, i) => ({ text: t, at: Math.round(on + (off - on) * i / pieces.length) }));
  });
}

/** @typedef {'writer' | 'quick' | 'fast'} Pace */
/**
 * @param {{ task: string, input: any, key?: string, pace?: Pace, replay?: boolean }} o
 * @returns {import('@ai-sdk/provider').LanguageModelV4}
 */
export function mockModel({ task, input, key = '', pace = 'writer', replay = true }) {
  const marker = String(input?.title || '');
  return {
    specificationVersion: 'v4', provider: 'dorkhub-mock', modelId: 'mock', supportedUrls: {},
    async doGenerate() { throw new Error('the mock only streams'); },
    async doStream({ abortSignal }) {
      if (/bad/.test(key)) throw new APICallError({ message: 'invalid api key', url: 'mock://write', requestBodyValues: {}, statusCode: 401, isRetryable: false });
      if (marker.includes('[fail-early]')) throw fail(marker);
      const recorded = !replay || /\[(fail|cut|slow|garbled)/.test(marker) ? null : task === 'page' ? await recordedPage(input) : await recordedTool(task, input);
      const text = marker.includes('[garbled]') ? 'Sorry, I could not put that into JSON, but here is a long friendly paragraph instead.' : recorded || (task === 'page' ? page(input) : (SMALL[task] || (() => 'OK'))(input));
      const writerLike = !!recorded && pace === 'writer';
      const timed = writerLike && task === 'page' ? timeline(text) : [];
      const cut = marker.includes('[cut]') ? Math.floor(text.length / 3) : text.length;
      const failAt = marker.includes('[fail-mid]') ? Math.floor(text.length / 2) : -1;
      const pause = marker.includes('[slow]') ? 60 : pace === 'fast' ? 0 : 9;
      const usage = { inputTokens: { total: 900, noCache: 900, cacheRead: 0, cacheWrite: 0 }, outputTokens: { total: Math.ceil(cut / 4), text: Math.ceil(cut / 4), reasoning: 0 } };
      let i = 0; let begun = false; let line = 0; const t0 = Date.now();
      const until = (/** @type {number} */ at) => new Promise(r => setTimeout(r, Math.max(0, t0 + at - Date.now())));
      /** @type {ReadableStream<import('@ai-sdk/provider').LanguageModelV4StreamPart>} */
      const stream = new ReadableStream({
        async pull(c) {
          if (abortSignal?.aborted) { c.error(new DOMException('aborted', 'AbortError')); return; }
          if (!begun) { begun = true; if (writerLike && !timed.length) await new Promise(r => setTimeout(r, task === 'recap' ? 1600 : 700)); c.enqueue({ type: 'stream-start', warnings: [] }); c.enqueue({ type: 'text-start', id: 't' }); return; }
          if (line < timed.length) { const piece = timed[line++]; await until(piece.at); c.enqueue({ type: 'text-delta', id: 't', delta: piece.text }); i += piece.text.length; return; }
          if (failAt >= 0 && i >= failAt) { c.enqueue({ type: 'error', error: fail(marker) }); c.close(); return; }
          if (i >= cut) {
            c.enqueue({ type: 'text-end', id: 't' });
            c.enqueue({ type: 'finish', usage, finishReason: cut < text.length ? { unified: 'length', raw: 'max_tokens' } : { unified: 'stop', raw: 'end_turn' } });
            c.close(); return;
          }
          /* a real writer sends a few words every few dozen milliseconds: about 450 characters a second */
          if (writerLike) await new Promise(r => setTimeout(r, 38 + ((i * 13) % 31)));
          else if (pause) await new Promise(r => setTimeout(r, pause));
          const n = writerLike ? 12 + ((i * 7) % 17) : 6 + ((i * 7) % 9); c.enqueue({ type: 'text-delta', id: 't', delta: text.slice(i, Math.min(cut, i + n)) }); i += n;
        },
      });
      return { stream };
    },
  };
}
