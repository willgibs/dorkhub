/* ================= what is known of a topic, asked of English Wikipedia as its page is written =================
   Two things: what its article says, for the writer to take its facts from, and which of the names a page links are real
   (a writer makes some up, and names its own topic again under another, "Killer whale" on Orca). About 50 ms a question
   from the server. Only topics are sent, as api/picture does for a page's picture. When it is slow or fails the answer is
   null, and the page is written without. */

const UA = 'Dorkhub/1.0 (https://dorkhub.com; reads the article on a page\'s topic)';
const WAIT = 900;
/* the most names one request may ask about (twice as many go in two) */
const MOST = 50;
/* the most of an article anyone reads, about 3,000 tokens */
const LENGTH = 9000;

/** @typedef {{ fetch?: typeof fetch, ms?: number }} Asking */
/** One question to Wikipedia. @param {Record<string, string>} what @param {Asking} o @returns {Promise<any>} its `query`, or null */
async function ask(what, { fetch: get = fetch, ms = WAIT }) {
  try {
    const url = `https://en.wikipedia.org/w/api.php?${new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', redirects: '1', ppprop: 'disambiguation', explaintext: '1', ...what })}`;
    const r = await get(url, { headers: { 'user-agent': UA, accept: 'application/json' }, signal: AbortSignal.timeout(ms) });
    const q = r.ok ? (await r.json()).query : null; return q && Array.isArray(q.pages) ? q : null;
  } catch { return null; }
}
/** @param {any} p */
const isThere = p => !!p && !p.missing && !p.invalid;
/* what a title can't hold */
const NOT_A_TITLE = /[[\]{}|<>#]/;
/** a name as Wikipedia files it: a capital first, and a keyboard's apostrophe @param {string} s */
const up = s => (s ? s[0].toUpperCase() + s.slice(1) : s).replace(/[‘’]/g, "'");
/** the name with only its first letter a capital: "Whale Fall" is under "Whale fall" @param {string} s */
const plainCase = s => up(s.replace(/(?<=\s)\p{Lu}(?=\p{Ll})/gu, c => c.toLowerCase()));

/* what Wikipedia's one-line description of an article says of its kind: "British missionary (born 1944)", "Town of Greater
   London". For the one link in eight whose writer left its kind out; anything less plain is left alone */
/** @type {[RegExp, string][]} */ const KIND_SAID = [
  [/\((?:born|died|c\.|fl\.|\d{2,4}\s*(?:BC)?\s*[–-])/, 'person'],
  [/^(?:\S+ ){0,3}(?:species|genus|family|order|breed|subspecies) of\b/i, 'creature'],
  [/^(?:\S+ ){0,4}(?:city|town|village|suburb|district|neighbou?rhood|area|borough|county|province|region|state|country|island|archipelago|river|lake|sea|bay|mountain|volcano|desert|valley|cave|airport|street|building|skyscraper|castle|palace|temple|church|cathedral|museum|bridge|dam|park|prison|settlement|municipality|capital)\b.*\b(?:in|of|on|along|near|between)\b/i, 'place'],
  [/\b(?:film|novel|painting|album|song|poem|opera|ballet|symphony|sculpture|play|book|video game|television series)\b.*\bby\b|^\d{4} (?:\S+ ){0,3}(?:film|novel|album|song|book|video game)\b/i, 'work'],
  [/\b(?:war|battle|revolution|massacre|disaster|earthquake|eruption|flood|uprising|expedition|scandal)\b.*\d{4}|^\d{4} (?:\S+ ){0,4}(?:war|battle|massacre|disaster|earthquake|eruption|flood|treaty|statement|scandal)\b/i, 'event'],
];
/** @param {string} [description] */
export const kindSaid = (description = '') => KIND_SAID.find(([re]) => re.test(description))?.[1] || '';
/** Where a name leads: its article, whether only to a part of it ("Dichotomy paradox" in Zeno's paradoxes), and its kind where
    Wikipedia says so plainly. @typedef {{ article: string, part: boolean, kind?: string }} Lead */
/**
 * @param {string[]} names @param {Asking} [o]
 * @returns {Promise<Map<string, Lead> | null>} the names that lead somewhere (a name of several things does: the reader who
 *   follows it brings the page they came from), or null when Wikipedia didn't say
 */
export async function articlesOf(names, o = {}) {
  const asked = [...new Set(names)].filter(n => n && !NOT_A_TITLE.test(n)); if (!asked.length) return new Map();
  const titles = [...new Set([...asked, ...asked.map(plainCase).filter(n => !asked.some(a => up(a) === n))])].slice(0, 2 * MOST);
  const got = await Promise.all([titles.slice(0, MOST), titles.slice(MOST)].filter(part => part.length).map(part => ask({ titles: part.join('|'), prop: 'description' }, o)));
  if (got.some(q => !q)) return null;
  const all = (/** @type {string} */ k) => got.flatMap(q => q[k] || []);
  /** @type {Map<string, { to: string, part: boolean }>} */ const next = new Map();
  for (const e of [...all('normalized'), ...all('redirects')]) next.set(e.from, { to: e.to, part: !!e.tofragment });
  /** @type {Map<string, string>} each article there is, and its kind */
  const have = new Map(all('pages').filter(isThere).map((/** @type {any} */ p) => [p.title, kindSaid(p.description)]));
  /** @param {string} name @returns {Lead | null} */
  const lead = name => {
    let at = name, part = false; for (let i = 0; i < 4; i++) { const n = next.get(at); if (!n) break; at = n.to; part = part || n.part; }
    const article = [at, up(at)].find(t => have.has(t)); const kind = article && !part && have.get(article); return article ? { article, part, ...(kind ? { kind } : {}) } : null;
  };
  /** @type {Map<string, Lead>} */ const out = new Map();
  for (const n of asked) { const l = lead(n) || lead(plainCase(n)); if (l) out.set(n, l); }
  return out;
}

/** How the articles on some topics open, for a line on each to be true to. @param {string[]} names @param {Asking} [o]
    @returns {Promise<Map<string, string>>} the names that have one, and its first 1,200 characters */
export async function openingsOf(names, o = {}) {
  const asked = [...new Set(names)].filter(n => n && !NOT_A_TITLE.test(n)).slice(0, 20); if (!asked.length) return new Map();
  const q = await ask({ titles: asked.map(up).join('|'), prop: 'extracts|pageprops', exintro: '1', exlimit: '20', exchars: '1200' }, o); if (!q) return new Map();
  const next = new Map([...(q.normalized || []), ...(q.redirects || [])].map((/** @type {any} */ e) => [e.from, e.to]));
  const have = new Map(q.pages.filter((/** @type {any} */ p) => isThere(p) && p.extract && p.pageprops?.disambiguation === undefined).map((/** @type {any} */ p) => [p.title, p.extract.replace(/\s+/g, ' ').trim()]));
  return new Map(asked.flatMap(n => { let at = up(n); for (let i = 0; i < 4 && next.has(at); i++) at = next.get(at); const text = have.get(at); return text ? [/** @type {[string, string]} */ ([n, text])] : []; }));
}

/* sections that tell a writer nothing */
const DULL = /^(?:see also|references|notes|footnotes|citations|sources|bibliography|further reading|external links|works cited|gallery|publications|in popular culture)$/i;
/** a text cut at the end of a sentence @param {string} s @param {number} max */
const sentences = (s, max) => { if (s.length <= max) return s; const c = s.slice(0, max), end = Math.max(c.lastIndexOf('. '), c.lastIndexOf('.\n')); return end > max / 3 ? c.slice(0, end + 1) : ''; };
/** An article's text cut to size: its opening, then something of every section, most of the one a name leads to.
    @param {string} text @param {number} max @param {string} [part] that section */
export function digest(text, max, part = '') {
  const parts = text.split(/\n(?===\s)/).map(s => { const m = /^==+\s*(.*?)\s*==+\s*\n?/.exec(s); return { name: m ? m[1] : '', body: s.slice(m ? m[0].length : 0).replace(/^=+\s*(.*?)\s*=+$/gm, '').replace(/\n{2,}/g, '\n').trim() }; }).filter(s => s.body && !DULL.test(s.name));
  if (!parts.length) return '';
  const [lead, ...rest] = parts, mine = rest.find(s => s.name.toLowerCase() === part.toLowerCase()), others = rest.filter(s => s !== mine);
  /** @param {{ name: string, body: string }} s @param {number} n */ const some = (s, n) => { const t = sentences(s.body, n); return t && `${s.name}: ${t}`; };
  const top = [sentences(lead.body, max / (mine ? 3 : 2)), ...(mine ? [some(mine, max / 3)] : [])], left = max - top.join('').length;
  let out = top.filter(Boolean).join('\n\n');
  for (const s of others) { const t = some(s, Math.max(200, left / others.length - s.name.length - 4)); if (t && out.length + t.length + 2 <= max) out += `\n\n${t}`; }
  return out;
}

/* words that say nothing of what a paragraph is about */
const COMMON = new Set('about after again also among another around because been before being between both came could does down during each even ever every first from gets give goes have having here into itself just kept last later less like made make makes many more most much must never once only other over same says should since some such take than that their them then there these they thing this those three through time under until upon used very want well were what when where which while whole will with without work would years your'.split(' '));
/** the words a text turns on, each cut to its stem's first letters, so "ridges" finds "ridge" and "dissolved", "dissolves" @param {string} s */
const wordsOf = s => (s.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []).filter(w => (w.length > 3 && !COMMON.has(w)) || /^\d{3,}$/.test(w)).map(w => (w.length > 6 ? w.slice(0, 6) : w.replace(/s$/, '')));
/** What articles say about one part of a page: how each opens, then the paragraphs that bear on it most, in their own order.
    A section told from an article cut short all over filled the gaps from memory, and most of its errors were there: who
    ran a study, what year, which way round (2026-12-23).
    @param {{ title: string, text: string }[]} articles @param {string} about @param {number} max */
export function bearing(articles, about, max) {
  const all = articles.flatMap(({ title, text }) => text.split(/\n(?===+\s)/).flatMap((part, n) => {
    const m = /^==+\s*(.*?)\s*==+\s*\n?/.exec(part), name = m ? m[1] : ''; if (DULL.test(name)) return [];
    return part.slice(m ? m[0].length : 0).split(/\n+/).map(p => p.replace(/^=+\s*(.*?)\s*=+$/, '').trim()).filter(p => p.length > 60).map((body, i) => ({ title, name, body, opens: !n && !i, has: new Set(wordsOf(body)), under: new Set(wordsOf(name)) }));
  }));
  /* a word most paragraphs share tells them apart least */
  const rare = (/** @type {string} */ w) => Math.log((all.length + 1) / (1 + all.filter(p => p.has.has(w)).length));
  const asked = [...new Set(wordsOf(about))].map(w => ({ w, by: Math.max(0, rare(w)) }));
  const score = (/** @type {typeof all[number]} */ p) => asked.reduce((n, { w, by }) => n + (p.has.has(w) ? by : 0) + (p.under.has(w) ? by / 2 : 0), 0) / (1 + p.body.length / 1500);
  const ranked = all.map((p, i) => ({ p, i, n: score(p) })).sort((a, b) => b.n - a.n || a.i - b.i);
  const told = (/** @type {typeof all[number]} */ p) => (p.opens ? sentences(p.body, 700) || p.body.slice(0, 700) : sentences(p.body, 1600));
  /** @type {Set<number>} */ const kept = new Set(); let left = max;
  const keep = (/** @type {number} */ i) => { if (!all[i] || kept.has(i)) return; const n = told(all[i]).length + 40; if (n > left) return; kept.add(i); left -= n; };
  all.forEach((p, i) => { if (p.opens) keep(i); });
  /* what bears on it, each with the paragraph after it, where a story goes on; then the rest, best first */
  for (const { i, n } of ranked.slice(0, 5)) if (n > 0) { keep(i); if (all[i + 1]?.name === all[i].name && all[i + 1].title === all[i].title) keep(i + 1); }
  for (const { i } of ranked) keep(i);
  let was = ''; const out = [];
  for (const i of [...kept].sort((a, b) => a - b)) {
    const { title, name } = all[i], at = articles.length > 1 ? `${title}${name && `, ${name}`}` : name;
    out.push(at && at !== was ? `${at}: ${told(all[i])}` : told(all[i])); was = at;
  }
  return out.join('\n\n');
}

/** What a page's facts are taken from. `exact`: the article is on the page's own topic, not the nearest there is. `whole`:
    the articles in full, for what bears on one section.
    @typedef {{ titles: string[], text: string, exact: boolean, whole?: { title: string, text: string, part?: string }[] }} Source part: the section of it a name led to */
/** the same source, as it bears on one part of the page @param {Source} source @param {string} about @param {number} size @returns {Source} */
export const sourceOn = ({ whole, ...s }, about, size) => ({ ...s, text: (whole && bearing(whole, about, size)) || s.text });
/** the same source, cut shorter all over @param {Source} source @param {number} size @returns {Source} */
export const sourceIn = ({ whole = [], ...s }, size) => ({ ...s, text: whole.map(({ title, text, part }) => { const t = digest(text, size / whole.length, part); return whole.length > 1 ? `On ${title}: ${t}` : t; }).join('\n\n') || s.text });
/** a topic's own article, if it is on one thing ("Keiko" alone means several) @param {string} title @param {Asking} o @param {number} [size] @returns {Promise<Source | null>} */
async function articleOn(title, o, size = 1) {
  if (NOT_A_TITLE.test(title)) return null;
  const q = await ask({ titles: up(title), prop: 'extracts|pageprops', exsectionformat: 'wiki' }, o), p = q?.pages?.[0];
  if (!isThere(p) || p.pageprops?.disambiguation !== undefined || !p.extract) return null;
  const part = (q.redirects || []).map((/** @type {any} */ e) => e.tofragment).find(Boolean), text = digest(p.extract, LENGTH * size, part);
  return text ? { titles: [p.title], text, exact: true, whole: [{ title: p.title, text: p.extract, part }] } : null;
}
/** The nearest articles there are, as one source, half of each. @param {string[]} titles in order of use @param {Asking} [o] @returns {Promise<Source | null>} */
export async function nearestTo(titles, o = {}) {
  const got = (await Promise.all(titles.slice(0, 3).map(t => articleOn(t, o, titles.length > 1 ? 0.5 : 1)))).flatMap(s => (s ? [s] : []));
  const two = got.filter((s, i) => got.findIndex(x => x.titles[0] === s.titles[0]) === i).slice(0, 2); if (!two.length) return null;
  return { titles: two.map(s => s.titles[0]), text: two.map(s => (two.length > 1 ? `On ${s.titles[0]}: ${s.text}` : s.text)).join('\n\n'), exact: false, whole: two.flatMap(s => s.whole || []) };
}
/** What Wikipedia has on a page's own topic; for a page that connects two topics, on both. Null for a question, a topic
    without an article, or no answer. @param {import('./prompts.js').PageInput} page @param {Asking} [o] @returns {Promise<Source | null>} */
export const articleFor = async ({ title, q, bridge }, o = {}) => (bridge ? nearestTo(bridge, o) : q ? null : articleOn(title, o));
/** What a quick tool reads (lib/prompts.js): the articles on its titles, or without one the nearest there are, each cut to what
    bears on the matter. None when there are none, or Wikipedia is slow.
    @param {import('./prompts.js').Reads} reads @param {() => Promise<string[]>} nearest names those articles @param {Asking} [o] @returns {Promise<import('./prompts.js').Article[]>} */
export async function readFor({ titles, about, size }, nearest, o = {}) {
  const got = (await nearestTo(titles, o)) || (await nearestTo(await nearest().catch(() => []), o)), whole = got?.whole || [];
  return whole.map(a => ({ title: a.title, text: bearing([a], about, size / whole.length) })).filter(a => a.text);
}
