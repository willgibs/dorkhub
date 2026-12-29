// The styles a page's first screen needs, picked out of the whole stylesheet by the build, so the page can be drawn without
// waiting for it. The whole stylesheet follows and says the same things again, so what is drawn doesn't change when it comes.

/** @typedef {{ head: string, body: string, inside: Rule[] | null }} Rule a rule, or an at-rule with rules inside it */

/** @param {string} css minified, with no comments and no nesting @returns {Rule[]} */
export function rulesOf(css) {
  /** @type {Rule[]} */ const out = []; let from = 0, open = 0, depth = 0, quote = '';
  for (let i = 0; i < css.length; i++) {
    const c = css[i];
    if (quote) { if (c === '\\') i++; else if (c === quote) quote = ''; } else if (c === '"' || c === "'") quote = c;
    else if (c === '{') { if (!depth++) open = i; }
    else if (c === '}' && !--depth) {
      const head = css.slice(from, open).trim(), body = css.slice(open + 1, i); from = i + 1;
      out.push({ head, body, inside: /^@(media|supports|container|layer)\b/.test(head) ? rulesOf(body) : null });
    }
  }
  if (depth || quote || css.slice(from).trim()) throw new Error(`the stylesheet can't be read from "${css.slice(from, from + 60)}"`);
  return out;
}

/** what a selector needs the page to have: the classes and ids it names, but for those it gives as one of several, or rules out
    @param {string} selector */
function needs(selector) {
  let s = selector; for (let was = ''; was !== s;) { was = s; s = s.replace(/\([^()]*\)/g, ''); }
  return [...s.replace(/\[[^\]]*\]/g, '').matchAll(/[.#](-?[A-Za-z_][\w-]*)/g)].map(m => m[1]);
}
/** whether it waits for the reader to point at something, or to reach it by keyboard: nobody has yet @param {string} selector */
const answers = selector => /:(hover|active|focus)/.test(selector.replace(/\([^()]*\)/g, ''));
/** a list of selectors, split at the commas between them @param {string} head */
const selectors = head => { let depth = 0; return [...head].reduce((/** @type {string[]} */ all, c) => { if (c === '(' || c === '[') depth++; else if (c === ')' || c === ']') depth--; if (c === ',' && !depth) all.push(''); else all[all.length - 1] += c; return all; }, ['']); };

/** The rules that could apply to anything in `html` as it stands, in their order: a rule stays if every class and id one of its
    selectors names is somewhere in the page, unless it answers the pointer or the keyboard, or `later` says it can wait.
    @param {Rule[]} rules @param {string} html @param {(selector: string, within: string) => boolean} [later] @returns {string} */
export function firstStyles(rules, html, later = () => false) {
  const has = new Set([...html.matchAll(/\s(?:class|id)="([^"]*)"/g)].flatMap(m => m[1].split(/\s+/)));
  const pick = (/** @type {Rule[]} */ list, within = '') => list.flatMap((/** @type {Rule} */ r) => {
    if (r.inside) { const kept = pick(r.inside, within + r.head); return kept.length ? [{ ...r, inside: kept }] : []; }
    return r.head[0] === '@' || selectors(r.head).some(s => !answers(s) && !later(s, within) && needs(s).every(n => has.has(n))) ? [r] : [];
  });
  const text = (/** @type {Rule[]} */ list) => list.map((/** @type {Rule} */ r) => `${r.head}{${r.inside ? text(r.inside) : r.body}}`).join('');
  /* a movement is kept if a rule that is kept names it */
  const kept = pick(rules), said = text(kept.filter(r => !r.head.startsWith('@keyframes')));
  return text(kept.filter(r => !r.head.startsWith('@keyframes') || new RegExp(`\\b${r.head.slice(11).trim()}\\b`).test(said)));
}
