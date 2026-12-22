/* ================= what is known of a topic, asked of English Wikipedia as its page is written =================
   A fast writer working from memory gets about one serious thing wrong on every page, makes names up, and names its own
   topic again under another ("Killer whale" on Orca). So each page is written from its topic's own article, links only
   names that have one, and never links itself: three requests a page, about 50 ms each from the server. Only topics are
   sent, as api/picture does for a page's picture. When it is slow or fails the answer is null, and the page is written
   without. */

const UA = 'Dorkhub/1.0 (https://dorkhub.com; reads the article a page is written from)';
const WAIT = 900;
/* the most names one request may ask about, and the most it gives an opening for (twice as many go in two) */
const MOST = 50, MOST_INTROS = 20;
/* how much of an article a writer reads: about 3,000 tokens; and in brief, to choose topics by */
const LENGTH = 12_000, BRIEF = 4800;
/* the most of an article's own links offered as topics */
const MOST_LINKED = 80;

/** @typedef {{ fetch?: typeof fetch, ms?: number }} Asking */
/** One question to Wikipedia. @param {Record<string, string>} what @param {Asking} o @returns {Promise<any>} its `query`, or null */
async function ask(what, { fetch: get = fetch, ms = WAIT }) {
  try {
    const url = `https://en.wikipedia.org/w/api.php?${new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', redirects: '1', ppprop: 'disambiguation', explaintext: '1', ...what })}`;
    const r = await get(url, { headers: { 'user-agent': UA, accept: 'application/json' }, signal: AbortSignal.timeout(ms) });
    const q = r.ok ? (await r.json()).query : null; return q && Array.isArray(q.pages) ? q : null;
  } catch { return null; }
}
/** a page that is an article: there, and on one thing ("Keiko" alone means several) @param {any} p */
const isArticle = p => !!p && !p.missing && !p.invalid && p.pageprops?.disambiguation === undefined;
/* what a title can't hold */
const NOT_A_TITLE = /[[\]{}|<>#]/;
const up = (/** @type {string} */ s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
/** the name with only its first letter a capital: "Whale Fall" is under "Whale fall" @param {string} s */
const plainCase = s => up(s.replace(/(?<=\s)\p{Lu}(?=\p{Ll})/gu, c => c.toLowerCase()));

/** Where a name leads: its article, whether only to a part of it ("Dichotomy paradox" in Zeno's paradoxes), and how the
    article opens, if that was asked for. @typedef {{ article: string, part: boolean, intro?: string }} Lead */
/**
 * @param {string[]} names @param {Asking & { intros?: boolean }} [o] intros: with each article's first sentences
 * @returns {Promise<Map<string, Lead> | null>} the names that have an article, or null when Wikipedia didn't say
 */
export async function articlesOf(names, { intros = false, ...o } = {}) {
  const asked = [...new Set(names)].filter(n => n && !NOT_A_TITLE.test(n)); if (!asked.length) return new Map();
  const most = intros ? MOST_INTROS : MOST, titles = [...new Set([...asked, ...asked.map(plainCase).filter(n => !asked.some(a => up(a) === n))])].slice(0, 2 * most);
  const got = await Promise.all([titles.slice(0, most), titles.slice(most)].filter(part => part.length).map(part => ask({ titles: part.join('|'), prop: intros ? 'pageprops|extracts' : 'pageprops', ...(intros ? { exintro: '1', exsentences: '3', exlimit: String(MOST_INTROS) } : {}) }, o)));
  if (got.some(q => !q)) return null;
  const all = (/** @type {string} */ k) => got.flatMap(q => q[k] || []);
  /** @type {Map<string, { to: string, part: boolean }>} */ const next = new Map();
  for (const e of [...all('normalized'), ...all('redirects')]) next.set(e.from, { to: e.to, part: !!e.tofragment });
  /** @type {Map<string, any>} */ const have = new Map(all('pages').filter(isArticle).map((/** @type {any} */ p) => [p.title, p]));
  /** @param {string} name @returns {Lead | null} */
  const lead = name => {
    let at = name, part = false; for (let i = 0; i < 4; i++) { const n = next.get(at); if (!n) break; at = n.to; part = part || n.part; }
    const p = have.get(at) || have.get(up(at)); return p ? { article: p.title, part, ...(p.extract ? { intro: p.extract.replace(/\s+/g, ' ').slice(0, 600) } : {}) } : null;
  };
  /** @type {Map<string, Lead>} */ const out = new Map();
  for (const n of asked) { const l = lead(n) || lead(plainCase(n)); if (l) out.set(n, l); }
  return out;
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

/** The names an article links in the part of it a writer reads, in the order they come: real things the story speaks of, so
    a page that links them can reach them. @param {string} wikitext @param {string} text that part @returns {string[]} */
export function linkedIn(wikitext, text) {
  const low = text.toLowerCase(); /** @type {Map<string, number>} */ const at = new Map();
  for (const [, to, shown] of wikitext.matchAll(/\[\[([^\]|#<>{}\n]{3,80})(?:#[^\]|]*)?(?:\|([^\]|\n]+))?\]\]/g)) {
    const name = up(to.replace(/_/g, ' ').trim()), i = /^:?[a-z -]+:\S|^\d+s?(?: BC)?$/i.test(name) || at.has(name) ? -1 : low.indexOf((shown || to).replace(/'{2,}/g, '').trim().toLowerCase());
    if (i >= 0) at.set(name, i);
  }
  return [...at].sort((a, b) => a[1] - b[1]).map(([name]) => name).slice(0, MOST_LINKED);
}
/** What a page's facts are taken from. `links`: the names it links there. `exact`: the article is on the page's own topic, not the nearest there is.
    @typedef {{ titles: string[], text: string, brief: string, links: string[], exact: boolean }} Source */
/** @param {any} q @param {boolean} exact @param {number} [size] @returns {Source | null} */
function sourceOf(q, exact, size = 1) {
  const p = q?.pages?.[0]; if (!isArticle(p) || !p.extract) return null;
  const part = (q.redirects || []).map((/** @type {any} */ e) => e.tofragment).find(Boolean); const text = digest(p.extract, LENGTH * size, part);
  return text ? { titles: [p.title], text, brief: digest(p.extract, BRIEF * size, part), links: linkedIn(p.revisions?.[0]?.slots?.main?.content || '', text), exact } : null;
}
/** a topic's own article @param {string} title @param {Asking} o @param {number} [size] */
const articleOn = async (title, o, size) => sourceOf(await ask({ titles: title, prop: 'extracts|pageprops|revisions', exsectionformat: 'wiki', rvprop: 'content', rvslots: 'main' }, o), true, size);
/** Two articles as one source, half of each. @param {string[]} titles in order of use @param {Asking} o @returns {Promise<Source | null>} */
async function together(titles, o) {
  const got = (await Promise.all(titles.filter(t => !NOT_A_TITLE.test(t)).slice(0, 3).map(t => articleOn(up(t), o, titles.length > 1 ? 0.5 : 1)))).flatMap(s => (s ? [s] : []));
  const two = got.filter((s, i) => got.findIndex(x => x.titles[0] === s.titles[0]) === i).slice(0, 2); if (!two.length) return null;
  const all = (/** @type {'text' | 'brief'} */ k) => two.map(s => (two.length > 1 ? `On ${s.titles[0]}: ${s[k]}` : s[k])).join('\n\n');
  return { titles: two.map(s => s.titles[0]), text: all('text'), brief: all('brief'), links: [...new Set(two.flatMap(s => s.links))], exact: false };
}
/** What English Wikipedia says of a page's topic, or null when it has nothing on it or doesn't answer: the topic's own
    article; for a page that connects two topics, both; for a question, or a topic without one, the articles its writer
    would read first (a search gave a music album for "the smell of rain", the writer "Petrichor").
    @param {import('./prompts.js').PageInput} page @param {() => Promise<string[]>} nearest the titles the writer names @param {Asking} [o] @returns {Promise<Source | null>} */
export async function sourceFor({ title, q, bridge }, nearest, o = {}) {
  if (bridge) return together(bridge, o);
  const own = q || NOT_A_TITLE.test(title) ? null : await articleOn(up(title), o);
  return own || together(await nearest(), o);
}
