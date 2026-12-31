/* ================= Your world, as what it is made of =================
   Every page you have read is a place in one of the fields (fields.js). Two places are tied where one page links the other, you
   went from one to the other, or both lead to the same things; and ahead of them are the topics your pages lead to that you
   haven't read. No DOM here, so it can be tested. The globe it is drawn on is src/app/11-globe.js. */
import { FIELDS, fieldOf, readShelf, subjectKey } from './fields.js';
import { topicKey } from './world.js';

/**
 * @typedef {[string, string, string, string?]} Link  topic key, name, kind, hook
 * @typedef {{ key: string, pid: string, title: string, kind: string, saved: number, first: number, last: number, cur: boolean,
 *   pair: string[] | null, field: number, subject: string, deg: number }} Place
 * @typedef {{ a: number, b: number, w: number, link: boolean, went: boolean, from: number }} Tie
 * @typedef {{ key: string, title: string, kind: string, hook: string, from: number[], last: number, rank: number }} Ahead
 * @typedef {{ places: Place[], ties: Tie[], ahead: Map<string, Ahead>, fields: number[][], at: Map<string, number> }} Atlas  fields: the places in each
 */

/* A page's place in the world: its topic, or for a connecting page, its pair. */
/** @param {any} p */
export const placeKeyOf = p => (p.req && p.req.bridge && p.req.bridge.length === 2 ? `c:${p.req.bridge.map(topicKey).sort().join('|')}` : topicKey(p.title));
/* one thing or several of it is one topic here: a link to "Neutron star" leads to the "Neutron stars" already read */
const one = (/** @type {string} */ key) => (key.length > 4 ? key.replace(/([^s])s$/, '$1') : key);
/** @param {any} p */
export const isRead = p => !!p && (p.status === 'done' || p.status === 'partial');

/**
 * The places, how they are tied, and what they lead to.
 * @param {Record<string, any>} pages @param {{ steps: [string, number, string | null, string][] }[]} trails
 * @param {{ current?: string, max?: number, ready?: Map<string, number> }} [o] max: the most places drawn, the latest read. ready: the
 *   fields of the pages kept ready, by topic, for one read before pages said their own
 * @returns {Atlas}
 */
export function buildAtlas(pages, trails, { current = '', max = 600, ready = new Map() } = {}) {
  /** @type {Map<string, Place>} */ const read = new Map();
  /* one place a topic: read in two voices it is one place, which opens its latest page */
  const all = Object.values(pages).filter(isRead);
  for (const p of all) {
    const key = placeKeyOf(p); if (!key) continue; const last = p.last || 0, first = p.first || last;
    let n = read.get(key); if (!n) { n = { key, pid: p.id, title: p.title, kind: '', saved: 0, first, last: -1, cur: false, pair: key.startsWith('c:') ? key.slice(2).split('|') : null, field: ready.get(key) ?? -1, subject: '', deg: 0 }; read.set(key, n); }
    if (last >= n.last) Object.assign(n, { last, pid: p.id, title: p.title, kind: p.kind || p.hint?.kind || n.kind });
    const shelf = readShelf(p.shelf); if (shelf && (n.pid === p.id || !n.subject)) Object.assign(n, shelf);
    n.first = Math.min(n.first, first); n.saved = Math.max(n.saved, p.saved || 0); n.cur ||= p.id === current;
  }
  const places = [...read.values()].sort((a, b) => b.last - a.last).slice(0, max).sort((a, b) => a.first - b.first || (a.key < b.key ? -1 : 1));
  const at = new Map(places.map((n, i) => [n.key, i])), near = new Map(places.map((n, i) => [one(n.key), i])), known = new Set([...read.keys()].map(one));
  /** @type {Map<string, Tie>} */ const ties = new Map();
  const tie = (/** @type {number} */ i, /** @type {number} */ j) => { const a = Math.min(i, j), b = Math.max(i, j), k = `${a},${b}`; let t = ties.get(k); if (!t) ties.set(k, t = { a, b, w: 0, link: false, went: false, from: a }); return t; };
  /** @type {Map<string, Ahead>} */ const ahead = new Map();
  for (const p of all) {
    const i = at.get(placeKeyOf(p)); if (i == null) continue; let rank = 0;
    for (const [k, name, kind, hook] of /** @type {Link[]} */ (p.links || [])) {
      if (!k) continue; const j = at.get(k) ?? near.get(one(k)); if (j === i) continue;
      if (j != null) { const t = tie(i, j); t.w += t.link ? .4 : 1; t.link = true; continue; }
      if (known.has(one(k))) continue;
      let u = ahead.get(k); if (!u) ahead.set(k, u = { key: k, title: name, kind: kind || '', hook: '', from: [], last: 0, rank: 99 });
      if (!u.from.includes(i)) u.from.push(i);
      u.last = Math.max(u.last, p.last || 0); u.rank = Math.min(u.rank, rank++); u.kind ||= kind || ''; /* a word alone is a label, not a reason to go */ u.hook ||= hook && /\s/.test(hook) ? hook : '';
    }
    /* a connecting page is tied to the two it connects */
    for (const k of places[i].pair || []) { const j = at.get(k); if (j != null && j !== i) { const t = tie(i, j); t.w += 2; t.link = true; } }
  }
  /* two pages that lead to the same thing are near each other, the more so the fewer others lead there */
  for (const u of ahead.values()) if (u.from.length > 1 && u.from.length < 9) for (const [n, i] of u.from.entries()) for (const j of u.from.slice(n + 1)) tie(i, j).w += .55 / u.from.length;
  /* the ways you went, the first time you went them */
  const idAt = new Map(all.map(p => [p.id, at.get(placeKeyOf(p))]));
  for (const t of [...(trails || [])].reverse()) for (const [pid, , from] of t.steps || []) {
    const i = from ? idAt.get(from) : null, j = idAt.get(pid); if (i == null || j == null || i === j) continue;
    const e = tie(i, j); if (!e.went) { e.went = true; e.from = i; e.w += .5; }
  }
  const list = [...ties.values()].filter(t => t.link || t.went || t.w > .25);
  for (const t of list) if (t.link || t.went) { places[t.a].deg++; places[t.b].deg++; }
  settle(places, list);
  /** @type {number[][]} */ const fields = FIELDS.map(() => []); places.forEach((p, i) => fields[p.field].push(i));
  return { places, ties: list, ahead, fields, at };
}
/* A page nobody has filed yet goes where what it is tied to is, and with nothing to go by, by the kind of thing it is */
const BY = /** @type {Record<string, number>} */ (Object.fromEntries(Object.entries({ place: 'Places', event: 'History', person: 'History', thing: 'Technology', phenomenon: 'Science', mechanism: 'Science', mystery: 'Ideas and beliefs', concept: 'Ideas and beliefs' }).map(([k, name]) => [k, fieldOf(name)])));
/** @param {Place[]} places @param {Tie[]} ties */
function settle(places, ties) {
  const known = places.map(p => p.field);
  places.forEach((p, i) => {
    if (p.field >= 0) return; /** @type {Map<number, number>} */ const by = new Map();
    for (const t of ties) { const f = t.a === i ? known[t.b] : t.b === i ? known[t.a] : -1; if (f >= 0) by.set(f, (by.get(f) || 0) + t.w); }
    p.field = [...by].sort((a, b) => b[1] - a[1])[0]?.[0] ?? BY[p.kind] ?? BY.concept;
  });
}
/** how many pages share a subject before it is shown */ const SHARED = 3;
/** The subjects within a field that enough of its pages share, the largest first. That is the only way one is ever seen, so what is read
    much of divides and what is dipped into doesn't. @param {Atlas} atlas @param {number} field @returns {{ name: string, places: number[] }[]} */
export function subjectsOf({ places, fields }, field) {
  /** @type {Map<string, number[]>} */ const by = new Map(); for (const i of fields[field]) if (places[i].subject) { const k = subjectKey(places[i].subject); by.set(k, [...(by.get(k) || []), i]); }
  /* said in two ways, it goes by the one said more */
  const word = (/** @type {number[]} */ list) => { const n = (/** @type {string} */ s) => list.filter(i => places[i].subject === s).length; return list.map(i => places[i].subject).sort((a, b) => n(b) - n(a) || a.length - b.length || (a < b ? -1 : 1))[0]; };
  return [...by.values()].filter(l => l.length >= SHARED).sort((a, b) => b.length - a.length || a[0] - b[0]).map(l => ({ name: word(l), places: l }));
}

/* ---------- where to go next ----------
   No model and no profile: the topics more than one of your pages leads to, and most of all those that lie between two
   fields, since reading one of them is what joins the two. */
/** @typedef {Ahead & { fields: number[], score: number }} Meeting */
/** @param {Atlas} atlas @param {{ field?: number, count?: number }} [o] field: what that one leads to, met or not @returns {Meeting[]} */
export function meetings({ places, ahead }, { field = -1, count = 6 } = {}) {
  return [...ahead.values()].map(u => { const fields = [...new Set(u.from.map(i => places[i].field))]; return { ...u, fields, score: u.from.length + (fields.length - 1) * 1.6 - Math.min(u.rank, 12) * .06 }; })
    .filter(u => (field < 0 ? u.from.length > 1 : u.fields.includes(field))).sort((a, b) => b.score - a.score || b.last - a.last || (a.key < b.key ? -1 : 1)).slice(0, count);
}
/** Two pages in different fields that nothing joins yet: no page leads from one field to the other, and nobody went that way.
    Another two each day. @param {Atlas} atlas @param {number} [day] @returns {[number, number] | null} */
export function unjoined({ places, ties, fields }, day = 0) {
  const own = fields.map(list => list.filter(i => !places[i].pair)), joined = new Set(ties.filter(t => t.link || t.went).map(t => [places[t.a].field, places[t.b].field].sort((a, b) => a - b).join()));
  const all = own.flatMap((l, f) => (l.length ? [f] : [])), pairs = all.flatMap((a, n) => all.slice(n + 1).map(b => [a, b])).filter(p => !joined.has(p.join())); if (!pairs.length) return null;
  /* one of the best known of each */ const one = (/** @type {number} */ f, /** @type {number} */ turn) => { const list = [...own[f]].sort((a, b) => places[b].deg - places[a].deg || a - b).slice(0, 3); return list[turn % list.length]; };
  const [a, b] = pairs[day * 7 % pairs.length]; return [one(a, day), one(b, day >> 1)];
}
/** what one place leads to that isn't read, in the order its page offers it @param {Atlas} atlas @param {number} i @param {any[]} links */
export const leadsOf = ({ ahead }, i, links) => /** @type {Ahead[]} */ ((links || []).map(l => ahead.get(l[0])).filter(u => u && u.from.includes(i)));
