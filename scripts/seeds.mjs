// The pages written ahead of time, free and instant: the front page's topics and the ones from before it (lib/front.js).
//   node scripts/seeds.mjs                       every page, and whether today's writer and prompt wrote it
//   node scripts/seeds.mjs prompt "<title>"      the exact prompt a page gets
//   node scripts/seeds.mjs plan ["<title>" …]    what a batch would write (every page, or those), and its likely cost
//   node scripts/seeds.mjs send ["<title>" …]    send it: this spends, on the Console workspace "Dorkhub"
//   node scripts/seeds.mjs take [<batch id>]     wait for the newest batch, or that one, and keep each page that passes
//   node scripts/seeds.mjs keep <folder> <model> keep each page that passes from a folder of <slug>.txt, written without the API
//
// Will, 2026-12-22: "Could we write all of these using our Claude subscription tokens rather than the API?" So an agent in Claude
// Code writes a page from the prompt that `prompt` prints, and nothing else about it changes: `keep` holds it to the same bar.
// A page is asked for as production asks SEED_MODEL for one, in one pass, with what the front page says about it added
// (seedBrief). A batch costs half a live page and takes up to an hour. What a page gets wrong is fixed in the prompt, for
// every page, not by hand in one. After `take`: npm run verify, then node scripts/share.mjs for the links' pictures.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { writerSettings } from '../lib/ai.js';
import { CARDS, DOORS, FRONT, PLATES, THREADS } from '../lib/front.js';
import { leftovers } from '../lib/leftovers.js';
import { PROMPT_VERSION, TASKS, pageInput, pageParts, seedBrief, wholePage } from '../lib/prompts.js';
import { KINDS, cardsOf, isQuestion, keyOf, parseArticle, splitLink } from '../src/shared/article.js';
import { DRAWINGS } from '../src/shared/drawings.js';
import { PAGE_TOKENS, directId, findModel } from '../src/shared/models.js';
import { topicKey } from '../src/shared/world.js';

/* Will's call, 2026-11-17: the front page's ways in get the more engaging writer (every live page has it too since 2026-12-23) */
export const SEED_MODEL = 'anthropic/claude-sonnet-5.5';
const root = fileURLToPath(new URL('..', import.meta.url)), dir = join(root, 'lib/seeds'), runs = join(root, '.seeds-batch');
const slug = (/** @type {string} */ t) => keyOf(t).replace(/\s+/g, '-');
const frontTopic = (/** @type {string} */ t) => FRONT.find(f => topicKey(f.t) === topicKey(t));
/** the topics a front-page topic is tied to @param {string} t */
export const threadsOf = t => THREADS.filter(x => x.a === t || x.b === t).map(x => ({ to: x.a === t ? x.b : x.a, label: x.l, src: x.src }));

/* ---------- asking ---------- */
/** What the front page says about a topic, for its writer: its line, its card's or drawing's, what the picture over its
    page shows, and its threads. @param {typeof FRONT[number]} t */
function briefOf(t) {
  const cover = CARDS.find(c => c.t === t.t), card = cover || PLATES.find(c => c.t === t.t);
  const promises = [{ text: t.h, src: [t.src] }];
  if (card) {
    if (card.hook && card.hook !== t.h) promises.push({ text: card.hook, src: card.src });
    const shown = cover ? [cover.alt] : [...DRAWINGS[t.t].art().matchAll(/role="img" aria-label="([^"]+)"/g)].map(m => m[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&'));
    for (const s of shown) promises.push({ text: `The picture over its page shows ${s.replace(/^(A|An|The) /, w => w.toLowerCase())}.`, src: card.src });
  }
  return seedBrief({ promises, threads: threadsOf(t.t), kind: t.k });
}
/** A page's prompt in two parts: what every page shares, then this page. @param {string} title */
export function seedPrompt(title) {
  const t = frontTopic(title), { fixed, request } = pageParts(pageInput({ title: t ? t.t : title, lens: 'encyclopedic' }));
  return { fixed, request: t ? `${request}\n${briefOf(t)}\n` : request };
}
/** One page's request in a batch, with what every page shares cached for the hour a batch may take.
    @param {string} id @param {string} title */
export function seedRequest(id, title) {
  const { fixed, request } = seedPrompt(title), { room, options } = writerSettings(SEED_MODEL);
  /* writerSettings speaks the AI SDK's options; the Messages API takes the same settings as fields of its own */
  const a = /** @type {{ thinking?: unknown, effort?: string }} */ (options?.anthropic ?? {});
  return { custom_id: id, params: {
    model: directId(SEED_MODEL), max_tokens: TASKS.page.maxTokens + room, ...(a.thinking ? { thinking: a.thinking } : {}), ...(a.effort ? { output_config: { effort: a.effort } } : {}),
    messages: [{ role: 'user', content: [{ type: 'text', text: fixed, cache_control: { type: 'ephemeral', ttl: '1h' } }, { type: 'text', text: request }] }],
  } };
}

/* ---------- keeping ---------- */
/** One page from a batch's results: its text when the writer stopped on its own, else why there isn't one.
    @param {any} r @returns {{ text: string, why: string, usage: any }} */
export function readResult({ result: r }) {
  if (r.type !== 'succeeded') return { text: '', why: r.error?.error?.type || r.type, usage: null };
  const text = r.message.content.filter((/** @type {any} */ b) => b.type === 'text').map((/** @type {any} */ b) => b.text).join('').replace(/\u0000/g, '');
  return r.message.stop_reason === 'end_turn' ? { text, why: '', usage: r.message.usage } : { text: '', why: `stopped at ${r.message.stop_reason}`, usage: r.message.usage };
}
/* words only these pages could say: their brief answered ("The front-page claim holds up"), and the format's own label */
const BRIEFED = /^\W*keep exploring\b|\bfront[- ]page(?:'s)? (?:claim|hook|card|points|says|shows|links)\b|\bsources for this page\b/i;
/** What keeps a page from being kept: the bar any page meets, then what the front page promises of it. None, and it can be.
    `threads`: the ones it has to carry; a page kept from before a thread was drawn leaves it to the page at the other end.
    @param {string} title @param {string} text @param {{ to: string }[]} [threads] @returns {string[]} */
export function seedProblems(title, text, threads = threadsOf(title)) {
  const A = parseArticle(text, false), t = frontTopic(title); /** @type {string[]} */ const P = [];
  if (!wholePage(text)) P.push('not a whole page');
  if (!(A.title && A.deck && A.blocks.filter(b => b.t === 'p').length >= 3 && cardsOf(A).length >= 5 && A.questions.length === 3)) P.push('incomplete: a deck, three paragraphs, five cards and three questions');
  if (!KINDS.includes(A.kind)) P.push('no kind on its title line');
  for (const x of leftovers(text, BRIEFED)) P.push(`not for a reader: "${x}"`);
  if (!t) return P;
  const kind = parseArticle(`# x :: ${t.k}\n`, false).kind;
  if (A.kind !== kind) P.push(`a ${A.kind || 'missing'} kind, not the front page's ${kind}`);
  const linked = new Set([...Object.keys(A.gloss), ...cardsOf(A).map(c => keyOf(c.target)), ...A.blocks.flatMap(b => [...b.s.matchAll(/\[\[([^\]]+)\]\]/g)].map(m => keyOf(splitLink(m[1])[1])))]);
  for (const { to } of threads) if (!linked.has(keyOf(to))) P.push(`no link to ${to}, its thread on the front page`);
  if (A.keyFacts.length !== 3) P.push(`${A.keyFacts.length} key facts, not three`);
  return P;
}
/** What a batch's tokens cost: half the model's price, a cache write (kept an hour) at twice the input price, a read at a
    tenth. @param {any[]} usages null for a page that failed */
export function batchCost(usages) {
  const [pin, pout] = findModel(SEED_MODEL)?.price ?? [0, 0];
  return usages.reduce((n, u) => n + (u ? ((u.input_tokens || 0) + (u.cache_creation_input_tokens || 0) * 2 + (u.cache_read_input_tokens || 0) * 0.1) * pin + (u.output_tokens || 0) * pout : 0), 0) / 2e6;
}

/* ---------- the commands ---------- */
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const fail = (/** @type {string} */ why) => { console.error(why); process.exit(1); };
  const [cmd = 'list', ...named] = process.argv.slice(2);
  /** @type {Record<string, any>} */ const index = JSON.parse(readFileSync(join(dir, 'index.json'), 'utf8')).pages;
  const titles = named.length && cmd !== 'take' && cmd !== 'keep' ? named.map(n => DOORS.find(d => topicKey(d.t) === topicKey(n))?.t ?? n) : DOORS.map(d => d.t);
  /** saves a page if it passes, and says why if it doesn't @param {string} title @param {string} text @param {string} model @param {string} prompt */
  const keep = (title, text, model, prompt) => {
    const problems = seedProblems(title, text); if (problems.length) { console.log(`Not kept, ${title}: ${problems.join('; ')}`); return 0; }
    const file = `${slug(title)}/index.txt`; mkdirSync(join(dir, slug(title)), { recursive: true }); writeFileSync(join(dir, file), `${text.trimEnd()}\n`);
    index[topicKey(title)] = { title, file, ...(isQuestion(title) ? { question: true } : {}), model, prompt }; return 1;
  };
  /* in the front page's order, without a page that is no longer one of them */
  const saveIndex = () => writeFileSync(join(dir, 'index.json'), `${JSON.stringify({ pages: Object.fromEntries(DOORS.map(d => [topicKey(d.t), index[topicKey(d.t)]]).filter(([, p]) => p)) }, null, 1)}\n`);
  const client = async () => {
    /* Dorkhub's key and nothing else that may be in the shell, so a batch is always spent on its workspace */
    if (existsSync(join(root, '.env.local'))) process.loadEnvFile(join(root, '.env.local'));
    const apiKey = process.env.DH_ANTHROPIC_KEY?.trim() || fail('Put DH_ANTHROPIC_KEY (a key from the Console workspace "Dorkhub") in .env.local first.');
    const { default: Anthropic } = await import('@anthropic-ai/sdk');
    return new Anthropic({ apiKey: String(apiKey), authToken: null, baseURL: 'https://api.anthropic.com' });
  };
  if (cmd === 'list') for (const t of titles) {
    const p = index[topicKey(t)];
    console.log(`${t.padEnd(38)} ${!p ? 'not written' : p.model === SEED_MODEL && p.prompt === PROMPT_VERSION ? 'current' : `by ${p.model || 'an unknown writer'}, prompt ${p.prompt || 'unknown'}`}`);
  }
  else if (cmd === 'prompt') { const { fixed, request } = seedPrompt(titles[0]); process.stdout.write(fixed + request); }
  else if (cmd === 'plan' || cmd === 'send') {
    const unknown = titles.filter(t => !DOORS.some(d => d.t === t)); if (unknown.length) fail(`not a page written ahead of time: ${unknown.join(', ')}`);
    const requests = titles.map((t, i) => seedRequest(`p${i}`, t));
    /* about four characters a token, nothing from the cache, and a page's usual length out */
    const cost = batchCost(requests.map(r => ({ input_tokens: JSON.stringify(r.params.messages).length / 4, output_tokens: PAGE_TOKENS[1] })));
    console.log(`${titles.length} page${titles.length === 1 ? '' : 's'} by ${SEED_MODEL}, prompt ${PROMPT_VERSION}, about $${cost.toFixed(2)}: ${titles.join(', ')}`);
    if (cmd === 'send') {
      const sent = await (await client()).messages.batches.create({ requests: /** @type {any} */ (requests) });
      mkdirSync(runs, { recursive: true });
      writeFileSync(join(runs, `${sent.id}.json`), JSON.stringify({ id: sent.id, model: SEED_MODEL, prompt: PROMPT_VERSION, at: new Date().toISOString(), titles }, null, 1));
      console.log(`Sent ${sent.id}. Then: node scripts/seeds.mjs take`);
    }
  } else if (cmd === 'take') {
    const sent = existsSync(runs) ? readdirSync(runs).filter(f => f.endsWith('.json')).map(f => JSON.parse(readFileSync(join(runs, f), 'utf8'))).sort((a, b) => b.at.localeCompare(a.at)) : [];
    const run = named[0] ? sent.find(r => r.id === named[0]) : sent[0]; if (!run?.titles) fail('No such batch was sent from this checkout (.seeds-batch/).');
    const api = await client();
    for (;;) {
      const { processing_status: at, request_counts: n } = await api.messages.batches.retrieve(run.id);
      if (at === 'ended') break;
      console.log(`${n.succeeded} written, ${n.processing} to go`); await new Promise(r => setTimeout(r, 30000));
    }
    /** @type {any[]} */ const usages = []; let kept = 0;
    for await (const r of await api.messages.batches.results(run.id)) {
      const title = run.titles[Number(r.custom_id.slice(1))], { text, why, usage } = readResult(r); usages.push(usage);
      /* every answer is saved, kept or not, to read again for free */
      if (text) { mkdirSync(join(runs, run.id), { recursive: true }); writeFileSync(join(runs, run.id, `${slug(title)}.txt`), text); }
      if (text) kept += keep(title, text, run.model, run.prompt); else console.log(`Not kept, ${title}: ${why}`);
    }
    saveIndex();
    console.log(`Kept ${kept} of ${run.titles.length}, for about $${batchCost(usages).toFixed(2)}. The page before each one not kept stays.`);
  } else if (cmd === 'keep') {
    const [from, model] = named; if (!from || !existsSync(from) || !/^[a-z]+\/[a-z0-9.-]+$/.test(model || '')) fail('Which folder, and which model wrote them? For example: anthropic/claude-sonnet-5.5');
    const files = readdirSync(from).filter(f => f.endsWith('.txt')); let kept = 0;
    for (const f of files) {
      const title = DOORS.find(d => slug(d.t) === f.slice(0, -4))?.t; if (!title) { console.log(`Not kept, ${f}: no topic of that name`); continue; }
      kept += keep(title, readFileSync(join(from, f), 'utf8').replace(/\u0000/g, '').trim(), model, PROMPT_VERSION);
    }
    saveIndex(); console.log(`Kept ${kept} of ${files.length}.`);
  } else fail('usage: see the top of scripts/seeds.mjs');
}
