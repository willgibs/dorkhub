/* ================= what a reader may be about to type =================
   Some fifty thousand topics people really read about, and a few hundred questions and rabbit holes picked by hand
   (lib/topics), searched here in the browser: nothing typed is sent anywhere until a page is asked for. Each shelf is in
   order, the most wanted first, so the first ones found are the best ones, and a search can stop early. */
import { keyOf } from './article.js';

export const KIND_LETTERS = /** @type {Record<string, string>} */ ({ c: 'concept', p: 'phenomenon', m: 'mechanism', l: 'place', h: 'person', e: 'event', t: 'thing', y: 'mystery' });
export const KIND_GROUPS = Object.values(KIND_LETTERS);

/** @typedef {{ t: string, k: string, ready?: boolean, read?: boolean, own?: boolean }} Known a topic: its title, its kind, whether its page is written, read, or one of ours */
/** @typedef {{ size: number, get: (i: number) => Known, keys: string, at: Uint32Array }} Shelf */
/** @typedef {Known & { s: string }} Suggestion `s`: which one of that name it is ("planet"), or nothing */

/* every line's key at once: what keyOf does to one title, done to them all, which takes a phone a tenth of the time */
const keysOf = (/** @type {string} */ lines) => `\n${lines}`.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f\u2019']/g, '').replace(/[^a-z0-9\n]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n(?:the|an?) /g, '\n') + '\n';

/** @param {string} lines the titles, one a line @param {(i: number) => Known} get @returns {Shelf} */
function shelve(lines, get) {
  const keys = keysOf(lines); let n = 0; for (let p = keys.indexOf('\n', 1); p > 0; p = keys.indexOf('\n', p + 1)) n++;
  const at = new Uint32Array(n + 1); for (let i = 0, p = 0; i <= n; i++, p = keys.indexOf('\n', p + 1)) at[i] = p;
  return { size: n, get, keys, at };
}
/** a shelf from topics in hand @param {Known[]} list */
export const shelfOf = list => shelve(list.map(x => x.t.replace(/\n/g, ' ')).join('\n'), i => list[i]);
/** a shelf as the build writes it: a line of kinds, a letter a topic, then the titles @param {string} text @param {Partial<Known>} [more] */
export function shelfFrom(text, more = {}) {
  const cut = text.indexOf('\n'), kinds = text.slice(0, cut), lines = text.slice(cut + 1).trimEnd(), titles = lines.split('\n');
  return shelve(lines, i => ({ t: titles[i], k: KIND_LETTERS[kinds[i]] || '', ...more }));
}

/** which topics have this in their key, in order, up to `max` @param {Shelf} s @param {string} what @param {number} max */
function find(s, what, max) {
  const out = /** @type {number[]} */ ([]);
  for (let p = s.keys.indexOf(what); p >= 0 && out.length < max;) {
    let lo = 0, hi = s.size - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (s.at[m] <= p) lo = m; else hi = m - 1; }
    out.push(lo); p = s.keys.indexOf(what, s.at[lo + 1]);
  }
  return out;
}
const keyAt = (/** @type {Shelf} */ s, /** @type {number} */ i) => s.keys.slice(s.at[i] + 1, s.at[i + 1]);

/* how many slips (a letter wrong, missing, extra or swapped with the next) from what is typed to the start of a key; more
   than `most` is only "too many" */
function slips(/** @type {string} */ q, /** @type {string} */ key, /** @type {number} */ most) {
  const n = q.length, m = Math.min(key.length, n + most); if (m < n - most) return most + 1;
  let two = /** @type {number[]} */ ([]), one = Array.from({ length: m + 1 }, (_, j) => j);
  for (let i = 1; i <= n; i++) {
    const row = [i]; let least = i;
    for (let j = 1; j <= m; j++) {
      const same = q[i - 1] === key[j - 1]; let d = Math.min(row[j - 1] + 1, one[j] + 1, one[j - 1] + (same ? 0 : 1));
      if (i > 1 && j > 1 && q[i - 1] === key[j - 2] && q[i - 2] === key[j - 1]) d = Math.min(d, two[j - 2] + 1);
      row[j] = d; if (d < least) least = d;
    }
    if (least > most) return most + 1; two = one; one = row;
  }
  return Math.min(...one.slice(Math.max(0, n - most)));
}

/* what people type for something with a longer name, both as keys */
const SHORT = /** @type {Record<string, string>} */ ({ ai: 'artificial intelligence', usa: 'united states', us: 'united states', uk: 'united kingdom', nyc: 'new york city', la: 'los angeles', ww1: 'world war i', wwi: 'world war i', ww2: 'world war ii', wwii: 'world war ii', ussr: 'soviet union', 911: 'september 11 attacks', '9 11': 'september 11 attacks', covid: 'covid 19 pandemic', gps: 'global positioning system', iss: 'international space station', jwst: 'james webb space telescope', lhc: 'large hadron collider', adhd: 'attention deficit hyperactivity disorder', cbt: 'cognitive behavioral therapy', crypto: 'cryptocurrency', math: 'mathematics', maths: 'mathematics', stats: 'statistics', soccer: 'association football' });

/* one topic under two names of it (volcano, volcanoes; the octopus, octopuses) is offered once */
const stem = (/** @type {string} */ key) => key.replace(/ies$/, 'y').replace(/(s|x|ch|sh|o)es$/, '$1').replace(/([^siu])s$/, '$1').replace(/e$/, '');

/**
 * @param {string} typed @param {Shelf[]} shelves the ones that matter most first @param {number} [n] how many to offer
 * @returns {{ list: Suggestion[], said: Suggestion | undefined }} what to offer, and the topic already typed in full: that is no
 *   suggestion, unless its page is there to open
 */
export function suggest(typed, shelves, n = 6) {
  const q = keyOf(typed); if (!q) return { list: [], said: undefined };
  const meant = SHORT[q], words = q.split(' '), found = /** @type {Map<string, { x: Known, score: number }>} */ (new Map());
  const add = (/** @type {Shelf} */ s, /** @type {number} */ i, /** @type {number} */ before, /** @type {number} */ how) => {
    const x = s.get(i), key = keyAt(s, i), id = stem(key);
    /* the most wanted first, whichever shelf it is on; ours stand level with a well-known topic, behind the famous ones */
    const wanted = x.ready || x.read ? .74 - .1 * i / s.size : x.own ? .46 - .06 * i / s.size : 1 - Math.log(2 + before + i) / 11.5;
    const score = wanted + how + (x.ready ? .75 : 0) + (x.read ? .5 : 0) + (key === q || key === meant ? 2 : 0) - (x.own ? 0 : key.length * .002);
    const was = found.get(id); if (!was || was.score < score) found.set(id, { x: { ...x, ready: x.ready || was?.x.ready, read: x.read || was?.x.read, ...(was?.x.ready && !x.ready ? { t: was.x.t, k: was.x.k } : {}) }, score }); else if (x.ready || x.read) Object.assign(was.x, { ready: was.x.ready || x.ready, read: was.x.read || x.read });
  };
  /* how many topics more wanted than this shelf's are on the shelves before it; the short ones are ranked by themselves */
  let before = 0;
  for (const s of shelves) {
    find(s, `\n${q}`, 24).forEach(i => add(s, i, before, 1));
    if (meant) find(s, `\n${meant}\n`, 1).forEach(i => add(s, i, before, 1));
    /* a person is as likely to be asked for by surname */
    find(s, ` ${q}`, 40).forEach(i => add(s, i, before, s.get(i).k === 'person' && keyAt(s, i).lastIndexOf(' ') === keyAt(s, i).indexOf(` ${q}`) ? .9 : .3));
    /* its words in any order, each at least begun: "war emu" */
    if (words.length > 1) { const long = words.reduce((a, b) => (b.length > a.length ? b : a)); for (const at of ['\n', ' ']) find(s, at + long, 60).filter(i => { const k = ` ${keyAt(s, i)}`; return words.every(w => k.includes(` ${w}`)); }).forEach(i => add(s, i, before, .2)); }
    if (s.size > 1000) before += s.size;
  }
  /* nothing much: perhaps it is misspelt. Only the shorter shelves are worth that search */
  if (found.size < 3 && q.length > 3) {
    const most = q.length > 5 ? 2 : 1; before = 0;
    /* the first letter is seldom the wrong one; a person's surname may be what was meant */
    for (const s of shelves) {
      if (s.size <= 12000) for (let i = 0; i < s.size; i++) {
        const key = keyAt(s, i), last = key.lastIndexOf(' ') + 1; let d = key[0] === q[0] ? slips(q, key, most) : 9;
        if (d > most && last && key[last] === q[0] && s.get(i).k === 'person') d = slips(q, key.slice(last), most);
        if (d && d <= most) add(s, i, before, .5 - .35 * d);
      }
      if (s.size > 1000) before += s.size;
    }
  }
  const some = [...found.values()].sort((a, b) => b.score - a.score).map(f => f.x), said = some.find(x => keyOf(x.t) === q), all = some.filter(x => x !== said || x.ready || x.read), out = all.slice(0, n);
  /* where there is a question or a rabbit hole of ours to offer, one is always among them */
  if (!out.some(x => x.own)) { const own = all.find(x => x.own); if (own && out.length === n) out[n - 1] = own; }
  const whole = (/** @type {Known} */ x) => { const m = /^(.+?) \(([^()]+)\)$/.exec(x.t); return { ...x, t: m ? m[1] : x.t, s: m ? m[2] : '' }; };
  return { list: out.map(whole), said: said && whole(said) };
}
