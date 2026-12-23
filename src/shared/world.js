/* ================= the world: pages by topic, their links, and the trails a reader takes =================
   Pages are written for their topic, never for the reader's path. So an exact repeat (the same
   topic after trivial cleanup, the same voice, the same question-ness, the same sense for a name
   chosen inside a page, the same pair for a connecting page) is the same page, and the server may
   serve the one written before. Similar but different topics ("whale", "blue whale") are simply
   different pages: nothing here tries to be clever about meaning. Shared by the browser and the
   server. */
import { capFirst, cardsOf, clip, isQuestion, keyOf, plain } from './article.js';

/* A topic's key: keyOf (case, accents, punctuation, a leading "the"), or, for scripts keyOf can't
   read, the text itself lowercased, so a page in Greek or Japanese still has a key. */
/** @param {unknown} t */
export const topicKey = t => keyOf(t) || String(t || '').normalize('NFKC').toLowerCase().replace(/["\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 160);

/* A question is answered rather than titled after itself, so it is its own page. */
/** @param {string} title */
export const asksQuestion = title => isQuestion(String(title || '').trim());

/** @typedef {{ title: string, lens: string, q: boolean, ctx: string, bridge: string[] | null }} PageReq */

/**
 * What makes a page the page it is. A connecting page's pair is unordered: A↔B is B↔A.
 * @param {{ title?: string, lens?: string, q?: boolean, ctx?: string, bridge?: string[] | null }} p
 */
export function pageId({ title = '', lens = 'encyclopedic', q = false, ctx = '', bridge = null }) {
  if (bridge && bridge.length === 2) return ['c', lens, ...bridge.map(topicKey).sort()].join('|');
  return [q ? 'q' : 't', lens, topicKey(title), ctx ? topicKey(ctx) : ''].join('|');
}

/* ---------- links: one topic per screen, at a clean address ----------
   A topic lives at its key with hyphens (dorkhub.com/black-holes). Another voice (?v=), the sense of
   a name chosen inside a page (?in=) and a question the address alone can't show (?q=1) ride in the
   query; a connecting page lives at /connect/a/b. Names the site itself uses get a trailing hyphen,
   which no topic's own address ever has. */
const RESERVED = ['world', 'connect', 'trail', 'share', 'covers', 'assets', 'api', 'fonts', 'index', 'about', 'pro', 'privacy', 'terms', 'help', 'settings', 'new', 'search', 'saved', 'trails', 'keys', 'licenses', '404'];
/** @param {unknown} t */
export function slugOf(t) { const k = topicKey(t).replace(/ /g, '-'); return RESERVED.includes(k) ? `${k}-` : k; }
/** @param {string} s */
export const titleOfSlug = s => capFirst(String(s || '').replace(/-+$/, '').replace(/-/g, ' ').replace(/\s+/g, ' ').trim());
/** @param {string} s */
const dec = s => { try { return decodeURIComponent(s); } catch { return s; } };

/** The address of a page. @param {Partial<PageReq>} p */
export function routeOf({ title = '', lens = 'encyclopedic', q = false, ctx = '', bridge = null }) {
  const qs = new URLSearchParams(); let path;
  if (lens && lens !== 'encyclopedic') qs.set('v', lens);
  if (bridge && bridge.length === 2) path = `/connect/${encodeURIComponent(slugOf(bridge[0]))}/${encodeURIComponent(slugOf(bridge[1]))}`;
  else {
    const s = slugOf(title); path = `/${encodeURIComponent(s)}`;
    if (ctx) qs.set('in', slugOf(ctx));
    if (q && !asksQuestion(titleOfSlug(s))) qs.set('q', '1');
  }
  const t = qs.toString(); return t ? `${path}?${t}` : path;
}

/* ---------- a trail as a link: how a reader got somewhere, page by page ----------
   /trail/<a>/<b>/<c>: each page's address word in the order it was first opened (a connecting page is its pair
   joined by "+"), the latest TRAIL_MAX of them. It names topics and nothing else: a voice, the sense of a name and
   a question the words can't show stay with the reader who took it, and the trail opens each page in the default
   voice, where the pages written ahead of time are free. */
export const TRAIL_MAX = 12;
/** @param {Partial<PageReq>[]} reqs */
export function trailRouteOf(reqs) {
  /** @type {string[]} */ const words = [];
  for (const r of reqs) {
    const w = r.bridge && r.bridge.length === 2 ? r.bridge.map(b => encodeURIComponent(slugOf(b))).join('+') : encodeURIComponent(slugOf(r.title));
    if (w && !/^\+|\+$/.test(w) && !words.includes(w)) words.push(w);
  }
  return words.length ? `/trail/${words.slice(-TRAIL_MAX).join('/')}` : '';
}
/** The pages a trail's address names, in its order, each once. @param {string[]} words @returns {PageReq[]} */
function trailOf(words) {
  /** @type {PageReq[]} */ const out = []; const ids = new Set();
  for (const w of words) {
    const pair = w.split('+'); /** @type {PageReq | null} */ let req = null;
    if (pair.length === 2) { const [a, b] = pair.map(titleOfSlug); if (a && b) req = { title: `${a} and ${b}`, lens: 'encyclopedic', q: false, ctx: '', bridge: [a, b] }; }
    else if (pair.length === 1) { const title = titleOfSlug(w); if (title) req = { title, lens: 'encyclopedic', q: asksQuestion(title), ctx: '', bridge: null }; }
    if (!req) continue; const id = pageId(req); if (ids.has(id)) continue;
    ids.add(id); out.push(req); if (out.length === TRAIL_MAX) break;
  }
  return out;
}

/**
 * What an address shows: the front page, Your world, a page, a trail, or nothing we know.
 * @param {string} pathname @param {string} [search]
 * @returns {{ view: 'home' } | { view: 'world' } | { view: 'none' } | { view: 'page', input: PageReq } | { view: 'trail', steps: PageReq[] }}
 */
export function parseRoute(pathname, search = '') {
  const parts = String(pathname || '/').split('/').filter(Boolean).map(dec);
  const qs = new URLSearchParams(search || ''); const lens = (qs.get('v') || 'encyclopedic').toLowerCase();
  if (!parts.length) return { view: 'home' };
  if (parts.length === 1 && parts[0] === 'world') return { view: 'world' };
  if (parts[0] === 'trail') { const steps = trailOf(parts.slice(1)); return steps.length ? { view: 'trail', steps } : { view: 'none' }; }
  if (parts.length === 3 && parts[0] === 'connect') {
    const a = titleOfSlug(parts[1]), b = titleOfSlug(parts[2]);
    if (a && b) return { view: 'page', input: { title: `${a} and ${b}`, lens, q: false, ctx: '', bridge: [a, b] } };
  }
  if (parts.length === 1) {
    const title = titleOfSlug(parts[0]); const ctx = titleOfSlug(qs.get('in') || '');
    if (title) return { view: 'page', input: { title, lens, q: qs.get('q') === '1' || asksQuestion(title), ctx, bridge: null } };
  }
  return { view: 'none' };
}

/* ---------- trails: the reader's own moves, kept beside the pages, never shaping them ----------
   A trail is one sitting: it starts from the front page, or after half an hour away. Each step is
   [page id, when, the page it came from, how]. */
export const TRAIL_GAP = 30 * 60e3, MAX_TRAILS = 30, MAX_STEPS = 120;
/** @typedef {[string, number, string | null, string]} Step */
/** @typedef {{ id: string, steps: Step[] }} Trail */
/**
 * @param {Trail[]} trails @param {string} pid
 * @param {{ at?: number, from?: string | null, via?: string, id?: string }} [o]
 */
export function addStep(trails, pid, { at = Date.now(), from = null, via = '', id = '' } = {}) {
  let t = trails[0]; const last = t ? t.steps[t.steps.length - 1] : null;
  if (!t || !last || via === 'start' || at - last[1] > TRAIL_GAP || t.steps.length >= MAX_STEPS) {
    t = { id: id || `t${at.toString(36)}${trails.length.toString(36)}`, steps: [] };
    trails.unshift(t); if (trails.length > MAX_TRAILS) trails.length = MAX_TRAILS;
  } else if (last[0] === pid) { last[1] = at; return t; }
  t.steps.push([pid, at, from, via]);
  return t;
}

/* ---------- two tabs, one world ----------
   Every open tab holds the whole world and saves the whole of it, so each takes in what the others kept. */
const rank = (/** @type {any} */ p) => (p.status === 'done' ? 2 : p.status === 'partial' && p.text ? 1 : 0);
/** Which copy of a page to keep: a whole one over one cut off, then the one that changed last (its `at`).
    @param {any} theirs @param {any} ours */
export const isNewer = (theirs, ours) => (rank(theirs) !== rank(ours) ? rank(theirs) > rank(ours) : rank(ours) > 0 && (theirs.at || 0) > (ours.at || 0));
/** A page as it was kept, by another tab or an earlier visit: whatever was being written into it then is not being written
    here. @param {any} p */
export function settled(p) {
  if (p.status === 'digging') p.status = p.text ? 'partial' : 'empty';
  if (p.doubts === 'loading') p.doubts = null;
  if (Array.isArray(p.peeks)) p.peeks = p.peeks.filter((/** @type {any} */ x) => x.status !== 'digging');
  for (const [i, u] of Object.entries(p.unfolds || {})) if (u.status === 'digging') delete p.unfolds[i];
  return p;
}
/** Takes another tab's trails into these, in place: the same trail becomes one with the steps of both, in the order they
    were taken. Its recap and quiz are theirs, unless `mine` says this tab has something still to save.
    @param {Trail[]} ours @param {Trail[]} theirs @param {boolean} [mine] */
export function mergeTrails(ours, theirs, mine = false) {
  for (const t of theirs) {
    if (!t || !t.id || !Array.isArray(t.steps) || !t.steps.length) continue;
    const same = ours.find(o => o.id === t.id); if (!same) { ours.push(t); continue; }
    const all = [...same.steps, ...t.steps].sort((a, b) => a[1] - b[1]);
    /* a page still on screen has its time moved on, so the same step can come twice */
    const steps = all.filter((s, i) => !i || s[0] !== all[i - 1][0]).slice(-MAX_STEPS);
    Object.assign(same, mine ? { ...t, ...same } : t, { steps });
  }
  const last = (/** @type {Trail} */ t) => t.steps[t.steps.length - 1][1];
  ours.sort((a, b) => last(b) - last(a)); if (ours.length > MAX_TRAILS) ours.length = MAX_TRAILS;
}

/* ---------- room in the browser: the texts to drop first ----------
   Page texts take most of the room. Past `keep` of them, the oldest go first, never a saved page
   or one being read; a dropped page keeps its place in the world and is fetched again when opened
   (free while the server still has it). */
/** @param {Record<string, any>} pages @param {{ keep?: number, protect?: string[] }} [o] */
export function textsToDrop(pages, { keep = 200, protect = [] } = {}) {
  const prot = new Set(protect);
  return Object.values(pages).filter(p => p && p.text && !p.saved && !prot.has(p.id)).sort((a, b) => (b.last || 0) - (a.last || 0)).slice(Math.max(0, keep)).map(p => p.id);
}

/* the topics a finished page links to, kept so Your world can draw them without reading the page again */
/** @param {ReturnType<typeof import('./article.js').parseArticle>} A @param {{ title: string, req: { title: string } }} p @returns {[string, string, string, string][]} each: topic key, name, kind, hook */
export function linksFrom(A, p) {
  /** @type {Map<string, [string, string, string, string]>} */ const out = new Map(); const self = topicKey(p.title); const own = topicKey(p.req.title);
  const add = (/** @type {string} */ name, /** @type {string} */ kind, /** @type {string} */ hook) => { const k = topicKey(name); if (k && k !== self && k !== own && !out.has(k)) out.set(k, [k, clip(name, 80), kind || '', clip(plain(hook || ''), 100)]); };
  /* the topics the page offers to keep exploring first: they are its invitations */
  for (const c of cardsOf(A)) add(c.target, c.kind, c.teaser);
  /* of the topics it planned, those it reached: only they have a line on them (unless it has none at all) */
  const plan = Object.values(A.gloss), reached = plan.filter(g => g.gloss);
  for (const g of reached.length ? reached : plan) add(g.name, g.kind, g.gloss);
  return [...out.values()].slice(0, 28);
}
