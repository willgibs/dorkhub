/* ================= a page's claims beside their evidence =================
   Skeptic mode asked a model which claims looked shaky, and it doubted true ones and vouched for its own ("I'm fairly
   confident that…", 2026-12-23). So nobody is asked for an opinion now. Every sentence of the page has a number, and so has
   every sentence of what Wikipedia says on it; the model only pairs them ("4 = w12"), and the words a reader sees are cut
   from the page and the article here. Nothing in between can be made up. */

import { shelfLine } from '../src/shared/fields.js';

/* a full stop that ends no sentence: "Dr. Watson", "c. 300", "J. D. Bernal", "U.S. Navy" */
const SHORT = /(?:^|[\s(])(?:\p{Lu}|Mr|Mrs|Ms|Dr|St|Prof|Sr|Jr|vs|no|c|ca|approx|e\.g|i\.e|etc|al|fl|b|d|\p{Lu}\.\p{Lu})\.$/u;
/** A text's sentences. @param {string} text @returns {string[]} */
export function sentencesOf(text) {
  /** @type {string[]} */ const out = [];
  for (const line of text.split(/\n+/)) {
    let from = 0;
    for (const m of line.matchAll(/[.!?]["”’)]*\s+(?=["“‘(]?[\p{Lu}\p{N}])/gu)) {
      const to = m.index + m[0].trimEnd().length; if (SHORT.test(line.slice(from, to))) continue;
      out.push(line.slice(from, to).trim()); from = m.index + m[0].length;
    }
    out.push(line.slice(from).trim());
  }
  return out.filter(Boolean);
}
/* the section it is from, which an article's paragraph begins with here (lib/articles.js, bearing) */
const SECTION = /^\p{Lu}[^.:!?]{2,70}: (?=[\p{Lu}\p{N}"“])/u;
/** long enough to claim something, and not a heading @param {string} s */
const says = s => s.length >= 40 && /[.!?]["”’)]*$/.test(s);

/** @typedef {{ quote: string, rating: 'same' | 'differs' | 'silent', evidence: string, from: string }} Claim from: the article's title */
/** Both sides, as the model is shown them. @param {string} page @param {{ title: string, text: string }[]} articles */
export function sides(page, articles) {
  const mine = sentencesOf(page).filter(says);
  const theirs = articles.flatMap(({ title, text }) => sentencesOf(text).map(s => s.replace(SECTION, '')).filter(says).map(s => ({ s, from: title })));
  return { mine, theirs };
}
/* "4 w12: 14 April 1899 / 14 April 1899 =": the two sides said again, briefly, before the verdict. Asked for the verdict alone,
   a model called a date that agreed a contradiction */
const PAIR = /^\W*(\d+)\s*(?:w(\d+)|\?)?\s*:.*?([=x×≠?])\W*$/i;
/* the most rows worth reading: every one that differs, but only so many of the rest */
const MOST = { same: 4, silent: 1 };
/** Each line of pairs, as the claim it stands for: a line of JSON, or '' for one that names none, was said already or is one too
    many of its sort; then, asked for no line, the tally of them all.
    @param {ReturnType<typeof sides>} both @returns {(line: string | null) => string} */
export function claims({ mine, theirs }) {
  /** @type {Set<string>} */ const said = new Set(), left = { ...MOST }, tally = { same: 0, differs: 0, silent: 0 };
  return line => {
    if (line === null) return said.size ? `${JSON.stringify({ tally })}\n` : '';
    const [, n, w, sign] = PAIR.exec(line.trim()) || [], quote = mine[+n - 1], they = sign === '?' ? null : theirs[+w - 1];
    if (!quote || said.has(n) || (sign !== '?' && !they)) return '';
    const rating = !they ? 'silent' : sign === '=' ? 'same' : 'differs'; said.add(n); tally[rating]++;
    if (rating !== 'differs' && --left[rating] < 0) return '';
    /** @type {Claim} */ const claim = { quote, rating, evidence: they?.s || '', from: they?.from || '' };
    return `${JSON.stringify(claim)}\n`;
  };
}

/* ---------- what to keep from a page (the recap) ---------- */
const plainly = (/** @type {string} */ s) => s.normalize('NFKD').replace(/\p{M}/gu, '').replace(/[’‘]/g, "'").replace(/(\d),(?=\d{3})/g, '$1').toLowerCase();
/** Whether a page says what a sentence does, as far as code can tell: it has every number and every name in it, and at least half
    of its longer words. A writer asked for the best thing in a page can better it; and of eleven pages, one was once told
    another's story, which shared a third of its words with it, where every line in its right place shared two thirds or more
    (121 lines, 2026-12-23). @param {string} s @param {string} page */
export function heldBy(s, page) {
  const has = plainly(page), numbers = plainly(s).match(/\d+(?:\.\d+)?/g) || [], words = [...new Set(plainly(s).match(/[\p{L}\p{N}]{4,}/gu) || [])];
  /* a capital that only begins the sentence names nobody, and everyone knows these three */
  const names = [...s.matchAll(/(?<=[\p{L}\p{N},;:)’'”"-]\s+[“‘("']?)(?!(?:Earth|Sun|Moon)\b)\p{Lu}[\p{L}’'-]+/gu)].map(m => plainly(m[0]).replace(/'s?$/, ''));
  return numbers.every(n => new RegExp(`(?<![\\d.])${n.replace('.', '\\.')}(?!\\d)`).test(has)) && names.every(n => has.includes(n))
    && words.filter(w => has.includes(w.slice(0, Math.max(4, w.length - 2)))).length * 2 >= words.length;
}
/** "3. Honey :: Honey found in …": the line for a trail's third page, as JSON, or '' for one that is no page's, was said already or
    says more than its page does. The name keeps the writer's count: by the number alone it lost its place.
    @param {{ title: string, text: string }[]} pages @returns {(line: string | null) => string} */
export function kept(pages) {
  /** @type {Set<number>} */ const said = new Set();
  return line => {
    const [, n, name, s] = /^\W*(\d+)[.):]?\s+(.+?)\s+::\s+(.+)$/.exec((line || '').trim()) || []; if (!s) return '';
    const named = pages.findIndex(p => plainly(p.title) === plainly(name)), i = named < 0 ? +n - 1 : named, page = pages[i];
    if (!page || said.has(i) || !heldBy(s, `${page.title}\n${page.text}`)) return '';
    said.add(i); return `${JSON.stringify({ n: i + 1, line: s })}\n`;
  };
}

/* ---------- where pages belong in Your world ---------- */
/** One page's, as the form it was asked for was filled in: "Living things: fungi", or '' @param {string} text */
export const filedAs = text => { const of = (/** @type {string} */ what) => new RegExp(`^\\W*${what}:\\W*(.+?)\\W*$`, 'im').exec(text)?.[1] || ''; return shelfLine(`${of('Field')}: ${of('Subject')}`); };
/** The same as JSON, a line for each page as its answer comes: from "2. a mould > Living things: fungi", or, when one was asked about, from
    its form. A line on no page that was asked about, or that names no field there is, is passed over.
    @param {number} count @returns {(line: string | null) => string} */
export function filed(count) {
  const said = new Set(); let form = '';
  const out = (/** @type {number} */ n, /** @type {string} */ at) => { if (!at || said.has(n) || !(n >= 1 && n <= count)) return ''; said.add(n); return `${JSON.stringify({ n, at })}\n`; };
  return line => {
    if (count === 1) { form += `${line || ''}\n`; return line == null || /^\W*Subject:/i.test(line) ? out(1, filedAs(form)) : ''; }
    const [, n = '', rest = ''] = /^\W*(\d+)[.):]\s*(.+)$/.exec((line || '').trim()) || []; return out(+n, shelfLine(rest.replace(/^.*>/, '')));
  };
}
