/* ================= the article format, shared by the browser and the server =================
   Pages stream in a line-prefixed plain-text format (FORMAT in lib/prompts.js), and this
   module is the one place that reads it, on both sides: keep it dependency-free. */

/** @param {unknown} t */
export const keyOf = t => String(t || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[\u2019']/g, '').replace(/^(the|a|an)\s+/, '').replace(/[^a-z0-9]+/g, ' ').trim();
/** @param {unknown} s @param {number} n @returns {string} */
export const clip = (s, n) => { const t = String(s || ''); return t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t; };
/** @param {string} s */
export const capFirst = s => s ? s[0].toUpperCase() + s.slice(1) : s;
/** @param {string} t */
export const isQuestion = t => /\?\s*$|^(why|how|what|who|when|where|is|are|do|does|did|can|could|should|would)\b/i.test(t);
/** a link's words and its topic; a live page's link says its kind too, [[words|Topic|kind]] @param {string} inner @returns {[string, string]} */
export const splitLink = inner => { const [words, topic = words] = inner.split('|'); return [words.trim(), topic.replace(/_/g, ' ').trim()]; };
/* Type as a printer sets it: quotes and apostrophes that curl, and powers raised ("10^23"); writers send what a keyboard
   has. A link's topic is the name its page goes by, so typeset leaves links alone and their words are set as they are drawn.
   Which way a quote curls is told by what stands before it, so nothing shown changes as more comes. */
const RAISED = '⁰¹²³⁴⁵⁶⁷⁸⁹';
/** @param {string} s */
const curl = s => s.replace(/["']|(?<=[\dm])\^(-?)(\d{1,3})(?!\d)/g, (m, minus, power, at) => {
  if (power) return (minus && '⁻') + [...power].map(d => RAISED[+d]).join('');
  const before = s.slice(0, at).replace(/\*+$/, ''), opens = !before || /[\s([{—–/“‘-]$/.test(before);
  return m === '"' ? (opens ? '“' : '”') : opens && !/^\d/.test(s.slice(at + 1)) ? '‘' : '’';
});
/** @param {string} text */
export const typeset = text => text.split(/(\[\[[^\]\n]*\]\])/).map((part, i, all) => (i % 2 ? part : i ? curl(`${all[i - 1].at(-1)}${part}`).slice(1) : curl(part))).join('');
/** @param {unknown} s */
export const plain = s => String(s || '').replace(/\[\[([^\]]+)\]\]/g, (_, i) => curl(splitLink(i)[0])).replace(/\*\*?([^*]+)\*\*?/g, '$1');

/** @type {Record<string, string>} */
const MARKS = { '!!!': 'keyfacts', '+++': 'gloss', '===': 'tunnels', '???': 'questions', '&&&': 'hooks' };
export const KINDS = ['concept', 'phenomenon', 'mechanism', 'mystery', 'technique', 'thing', 'place', 'event', 'era', 'person', 'creature', 'work', 'idea'];
/* The panels a writer may set between paragraphs (FORMAT in lib/prompts.js). Anything else renders as a plain labelled list. */
export const PANELS = ['timeline', 'facts', 'steps', 'compare', 'theories', 'figures', 'myth', 'formula', 'guess'];
const PANEL_ALIAS = { time: 'timeline', fact: 'facts', glance: 'facts', step: 'steps', process: 'steps', comparison: 'compare', versus: 'compare', theory: 'theories', explanations: 'theories', figure: 'figures', numbers: 'figures', stats: 'figures', misconception: 'myth', equation: 'formula', math: 'formula', quiz: 'guess', predict: 'guess' };
const PRE_BODY = new Set(['gloss', 'keyfacts']);
const PLURAL = { people: 'person', phenomena: 'phenomenon', mysteries: 'mystery', ideas: 'idea' };

/* A clicked topic stays the topic. Only questions and connecting pages choose their own title. */
/** @param {{ title: string, q?: boolean, bridge?: unknown }} page */
export const titleIsLocked = ({ title, q, bridge }) => !q && !bridge && !isQuestion(title);

/* a section's marker, alone on its line */
const MARKER = /^(={3,}|\+{3,}|\?{3,}|&{3,}|!{3,}|-{3,})\s*$/;
/* The runs of a page's text that show nothing while they stream in: the key facts (a row shown only once all three are
   in), the link plan and the hooks for link cards, each from its marker to the next (the body's own "---" with it), as
   [start, end) offsets, the last open-ended while it is still being written. A run holds only lines shaped like those
   sections' own (a link, a " :: ", a label ending in a colon) and ends at any other line, which the parser would show:
   so a reveal that passes over a run at once never hides anything. */
const QUIET = new Set(['!!!', '+++', '&&&']);
const QUIET_LINE = /^[-*•]?\s*\[\[|::|:\W*$|^@@@ /;
/* and where the page belongs in Your world, the last line of it: put there by the server, not by the writer (fields.js) */
const SHELF = /^@@@ (\S.{2,60})$/;
/** @param {string} text @returns {[number, number][]} */
export function quietRuns(text) {
  /** @type {[number, number][]} */ const runs = []; let at = 0, from = -1;
  for (const line of String(text || '').split('\n')) {
    const L = line.trim(), m = MARKER.exec(L), end = at + line.length + 1;
    if (m) { const k = m[1].slice(0, 3); if (QUIET.has(k)) { if (from < 0) from = at; } else if (from >= 0) { runs.push([from, k === '---' ? end : at]); from = -1; } }
    else if (from >= 0 && L && !QUIET_LINE.test(L)) { runs.push([from, at]); from = -1; }
    at = end;
  }
  if (from >= 0) runs.push([from, Infinity]);
  return runs;
}

/* A word longer than a phone's line (24 letters or more) in running text, marked so it may break at a syllable (.hy) if
   it must: no other word in the prose ever does. Tags pass whole, so an address or a link's target is never touched. */
/** @param {string} html @returns {string} */
export const longWords = html => String(html).replace(/(<[^>]*>)|[\p{L}\p{M}]{24,}/gu, (m, tag) => tag || `<span class="hy">${m}</span>`);

/* Emphasis as writers mark it: **bold**, and *italic* around whole words, which what follows may lean on ("*Beagle*'s").
   A star that ends a word is its own ("Sagittarius A*"). The same on escaped text, where a quote mark ends in ";". */
const LINK = /\[\[([^\]\n]+?)\]\]/g, BOLD = /\*\*([^*]+)\*\*/g, ITALIC = /(^|[\s("'“‘—–;/-])\*([^*\s][^*]*)\*(?![\p{L}\p{N}*])/gu;
/** @param {string} html */
export const emphasis = html => html.replace(BOLD, '<strong>$1</strong>').replace(ITALIC, '$1<em>$2</em>');
/* A run of text drawn, its links by `link`. Each link is one character (NUL, which no page holds: lib/write.js) while
   the emphasis is found, so a link can stand inside it: the linker of the split writer links a name the writer set in
   italics as *[[Architeuthis dux]]*, and styling the words between links apart left the stars showing (2026-12-16). */
/** @param {string} s @param {(t: string) => string} esc @param {(shown: string, target: string) => string} link */
export function inlineHTML(s, esc, link) {
  /** @type {string[]} */ const links = [];
  const html = emphasis(esc(s.replace(LINK, (_, inner) => { const [words, topic] = splitLink(inner); links.push(link(curl(words), topic)); return '\0'; })));
  return longWords(html.replace(/\0/g, () => links.shift() || ''));
}
/* The line being written, without the marks of emphasis that hasn't closed: a run that has keeps its marks, one still
   open shows its words plain, and a star at the very end waits, since it can't yet be told what it is. */
/** @param {string} line */
function holdMarks(line) {
  const done = (/** @type {string} */ m) => m.replace(/\*/g, '_');
  let seen = line.replace(LINK, done).replace(BOLD, done).replace(ITALIC, done).replace(/\*+$/, ''), out = line.slice(0, seen.length), m;
  while ((m = /()(\*{2,})[^*]*$|(^|[\s("'“‘—–;/-])(\*)[^*\s][^*]*$/.exec(seen))) {
    const at = m.index + (m[3] || '').length, to = at + (m[2] || m[4]).length;
    seen = seen.slice(0, at) + seen.slice(to); out = out.slice(0, at) + out.slice(to);
  }
  return out;
}

/* For answers that should be JSON: tolerate code fences and stray prose around the value. */
/** @param {unknown} text @returns {any} */
export function looseJSON(text) {
  const t = String(text || '').replace(/^\s*```[a-z]*\s*/i, '').replace(/```\s*$/, '');
  const a = t.search(/[[{]/); if (a < 0) return null;
  const b = t.lastIndexOf(t[a] === '[' ? ']' : '}'); if (b <= a) return null;
  try { return JSON.parse(t.slice(a, b + 1)); } catch { return null; }
}

/* An answer that is a list, a JSON object to a line, as far as it has come: a line still being written waits. A writer that
   sends one array of them all the same is read once it is done. */
/** @param {unknown} text @param {boolean} [done] @returns {any[]} */
export function jsonLines(text, done = false) {
  const t = String(text || ''), out = [];
  for (const line of (done ? t : t.slice(0, t.lastIndexOf('\n') + 1)).split('\n')) {
    const a = line.indexOf('{'), b = line.lastIndexOf('}'); if (a < 0 || b < a) continue;
    try { out.push(JSON.parse(line.slice(a, b + 1))); } catch { /* not a whole object: read past */ }
  }
  if (out.length || !done) return out;
  const v = looseJSON(t); return Array.isArray(v) ? v : [];
}

/* A timeline's WHEN as a year: "1932", "2 Nov 1932" (the year, not the day), "1950s", "300 BCE",
   "AD 79", "14th century", "65 million years ago". */
/** @param {unknown} t */
export function yearOf(t) {
  const s = String(t).toLowerCase().replace(/,/g, '');
  const big = /(\d+(?:\.\d+)?)\s*(billion|million|thousand)\b/.exec(s);
  if (big || /years? ago|\bya\b|\bmya\b/.test(s)) {
    const m = big || /(\d+(?:\.\d+)?)/.exec(s); if (!m) return null;
    let n = parseFloat(m[1]); const k = big && big[2]; if (k === 'billion') n *= 1e9; else if (k === 'million') n *= 1e6; else if (k === 'thousand') n *= 1e3;
    return new Date().getFullYear() - n;
  }
  let n; const c = /(\d{1,2})(?:st|nd|rd|th)\s+century/.exec(s);
  if (c) n = (+c[1] - 1) * 100 + 50;
  else { const nums = s.match(/\d+/g); if (!nums) return null; n = +(nums.find(x => x.length >= 3) || nums[0]); }
  return /\bbce?\b|\bb\.c/.test(s) ? -n : n;
}

/**
 * @typedef {{ t: 'p' | 'h' | 'li', s: string }} Block
 * @typedef {{ label: string, target: string, teaser: string, kind?: string }} Branch
 * @typedef {{ gloss: string, kind: string, name: string }} Gloss
 * @typedef {{ type: string, title: string, heads: string[], rows: string[][], at: number, after: number, o: number, done: boolean }} Panel
 *   `at` is how many blocks come before the panel (its slot), `after` the paragraph it follows,
 *   `o` how many margin notes came before it (its place among them).
 * @typedef {{ title: string, kind: string, deck: string, blocks: Block[], panels: Panel[], tunnels: Branch[],
 *   gloss: Record<string, Gloss>, notes: { n: number, s: string }[], questions: string[],
 *   keyFacts: { label: string, value: string }[], bodyDone: boolean, wait: boolean, shelf: string }} Article
 *   `shelf` is where it belongs in Your world, "Living things: fungi" (fields.js), or '' where nobody has said
 */
/* Writers link both ways round ([[shown|Topic]] and the wiki habit [[Topic|shown]]) and sometimes
   link a plural of a planned topic. The link plan arrives before the body, so every link can be
   pointed at the topic the writer planned: whichever side names a planned topic is the target. */
/** @param {string} k */
const stemOf = k => k.replace(/s$/, '');
/** @param {string} s @param {Record<string, Gloss>} gloss */
function canonLinks(s, gloss) {
  return s.replace(/\[\[([^\]\n]+?)\]\]/g, (whole, inner) => {
    const [a, b] = splitLink(inner);
    const exact = (/** @type {string} */ t) => gloss[keyOf(t)]?.name;
    const near = (/** @type {string} */ t) => { const k = stemOf(keyOf(t)); for (const [gk, g] of Object.entries(gloss)) if (stemOf(gk) === k) return g.name; return undefined; };
    let target;
    if ((target = exact(b))) return target === b ? whole : `[[${a}|${target}]]`;
    if ((target = exact(a))) return `[[${b}|${target}]]`;
    if ((target = near(b))) return `[[${a}|${target}]]`;
    if ((target = near(a))) return `[[${b}|${target}]]`;
    return whole;
  });
}

/* A kind named on its own ("thing", "events"), or, loosely, at the start of a field ("phenomenon, rare"). */
/** @param {string} s @param {boolean} [loose] */
function kindOfWord(s, loose) {
  const w = s.trim().toLowerCase(); const one = PLURAL[/** @type {keyof typeof PLURAL} */ (w)] || w.replace(/s$/, '');
  const k = KINDS.find(x => x === w || x === one) || (loose ? KINDS.find(x => w.startsWith(x)) : '');
  return k === 'idea' ? 'concept' : k || '';
}
/* One line grammar for the link plan and the hooks: "[[Topic]] :: hook :: kind",
   "[[Topic]] :: kind" or "[[Topic]] :: hook". The first hook, kind and name heard for a topic stay. */
/** @param {Record<string, Gloss>} G @param {string} inner @param {string} rest */
function addGloss(G, inner, rest) {
  const [, target] = splitLink(inner); const k = keyOf(target); if (!k) return;
  const parts = rest.split('::').map(x => x.trim()).filter(Boolean);
  const lone = parts.length === 1 ? kindOfWord(parts[0]) : '';
  const hook = lone ? '' : parts[0] || ''; const kind = lone || kindOfWord(parts[1] || '', true);
  const e = G[k] || (G[k] = { gloss: '', kind: '', name: target });
  if (!e.gloss && hook) e.gloss = hook;
  if (!e.kind && kind) e.kind = kind;
}

/* ---------- panels: ::: type [title | A | B], rows that each hold " :: ", then ::: ---------- */
const SEP = /\s+::\s*|\s*::\s+/;
const OPENER = /^:{3,}\s*([a-z][a-z-]*)\s*(?:[:—–-]\s*)?(.*)$/i;
const CLOSER = /^:{3,}\s*$/;
/* "|" splits compare cells, but never inside a [[shown|Topic]] link */
/** @param {string} s */
function splitBars(s) {
  const out = ['']; let depth = 0;
  for (let i = 0; i < s.length; i++) {
    if (s.startsWith('[[', i)) { depth++; out[out.length - 1] += '[['; i++; continue; }
    if (s.startsWith(']]', i) && depth) { depth--; out[out.length - 1] += ']]'; i++; continue; }
    if (s[i] === '|' && !depth) out.push(''); else out[out.length - 1] += s[i];
  }
  return out.map(x => x.trim()).filter(Boolean);
}
/** @param {string} R */
const isRow = R => { if (/^(#|\^\s)/.test(R)) return false; const m = SEP.exec(R); return !!m && m.index <= 64; };
/** @param {string} R @param {string} type */
function cellsOf(R, type) {
  const cells = R.split(new RegExp(SEP.source, 'g')).map(x => x.trim());
  if (type !== 'compare') return cells.filter((x, i) => x || i === 0);
  /* values split on "|"; a writer who used " :: " between them instead still gets columns */
  const rest = cells.slice(1); const bars = splitBars(rest.join(' :: '));
  return [cells[0], ...(bars.length > 1 || rest.length < 2 ? bars : rest)];
}
/** @param {string} t */
const panelType = t => { const w = t.trim().toLowerCase(); return /** @type {Record<string, string>} */ (PANEL_ALIAS)[w] || w.replace(/\s+/g, '-'); };

/* The line shapes of the sections after the body (FORMAT in lib/prompts.js): a topic to keep exploring,
   "- [[Topic]] :: hook :: kind", and a link's hook, "[[Topic]] :: hook"; then a line still being written that could
   turn out to be one of them, and a lone HTML tag ("<br>"), which is never prose. */
const CARD_LINE = /^[-*•]\s*\[\[[^\]\n]+\]\]\s+::\s.*\s::\s*([a-z]+)$/i;
const HOOK_LINE = /^\[\[[^\]\n]+\]\]\s+::\s/;
const SHAPING = /^[-*•]?\s*\[\[[^\]\n]*(?:\]\]\s*:{0,2})?$|^[-*•]?\s*\[\[[^\]\n]+\]\]\s*::/;
const TAG_LINE = /^<\/?[a-z][a-z0-9]*\s*\/?>$/i;
/** @param {string} L */
const isCardLine = L => { const m = CARD_LINE.exec(L); return !!m && !!kindOfWord(m[1]); };
/* The format's own labels for its sections, which writers copy onto a line of their own ("Keep exploring:" on 21 of
   Claude Haiku 5.5's 44 pages, 2026-11-17; "Body:" on one of Sonnet 5.5's): never prose. A line still being
   written waits while it could yet turn out to be one. */
const LABELS = ['body', 'margin notes', 'panels', 'keep exploring', 'questions a curious reader might ask next', 'for every topic in your link plan'].map(x => `${x}:`);
/** @param {string} L */
const labelOf = L => L.replace(/\*+/g, '').trim().toLowerCase();
/** @param {string} L */
const isLabel = L => LABELS.includes(labelOf(L).replace(/\s+:$/, ':'));
/** @param {string} L */
const mayBeLabel = L => { const w = labelOf(L); return !!w && LABELS.some(x => x.startsWith(w)); };

/* Tolerant of partial, streaming text: a half-written link, bold or italic run is held back until
   it closes, and so is a half-written line of the link plan, a panel or the hooks, so nothing
   flashes up in the wrong place and vanishes again. Panels never sit above the first paragraph:
   one written before it waits until that paragraph is finished, then settles in below it. */
/** @param {unknown} raw @param {boolean} [streaming] @returns {Article} */
export function parseArticle(raw, streaming) {
  let text = String(raw || '').replace(/\r/g, '').replace(/^\s*```[a-z]*\s*\n/i, '').replace(/\n```\s*$/, '');
  if (streaming) {
    const o = text.lastIndexOf('[['); if (o >= 0 && !/\]\]|\n/.test(text.slice(o))) text = text.slice(0, o);
    text = text.replace(/\[$|'$|\^-?\d*$/, ''); const at = text.lastIndexOf('\n') + 1; text = text.slice(0, at) + holdMarks(text.slice(at));
  }
  text = typeset(text);
  /* a live page's links say what kind of thing they lead to, so each has its colour the moment it shows */
  /** @type {[string, string][]} */ const kinds = [];
  text = text.replace(/\[\[([^\]\n|]+)\|([^\]\n|]+)\|([a-z]+)\]\]/g, (_, words, topic, kind) => { kinds.push([topic, kind]); return words === topic ? `[[${topic}]]` : `[[${words}|${topic}]]`; });
  /** @type {Article} */
  const A = { title: '', kind: '', deck: '', blocks: [], panels: [], tunnels: [], gloss: {}, notes: [], questions: [], keyFacts: [], bodyDone: false, wait: false, shelf: '' };
  for (const [topic, kind] of kinds) addGloss(A.gloss, topic, kind);
  let mode = 'body', pcount = 0, deckSeen = false, body = false, kept = 0, lastAfter = 0, paraOpen = false, unmarked = false, stray = false;
  /** @type {Set<string> | null} */ let plan = null;
  /** @type {Panel | null} */ let P = null;
  /** @type {Panel[]} */ const held = [];
  /** @type {string[]} */
  let para = [];
  /* the body begins: the link plan is fixed from here on */
  const begin = () => { if (body) return; body = true; plan = new Set(Object.keys(A.gloss)); };
  const flush = () => { if (para.length) { begin(); A.blocks.push({ t: 'p', s: para.join(' ') }); pcount++; para = []; } };
  const lines = text.split('\n');
  const open = streaming && !text.endsWith('\n') ? lines.length - 1 : -1;
  for (let li = 0; li < lines.length; li++) {
    const L = lines[li].trim(); let m;
    if (P) {
      if (!L) continue;
      const R = L.replace(/^[-*•]\s+/, '');
      /* a line still being written waits for its newline, unless it can no longer be a row or the closer */
      if (li === open && !/^(#|\^\s)/.test(R) && !(R.length > 64 && !SEP.test(R.slice(0, 68)))) continue;
      if (CLOSER.test(L)) { P.done = true; P = null; continue; }
      if (!OPENER.test(L) && isRow(R)) { if (P.rows.length < 8) P.rows.push(cellsOf(R, P.type)); continue; }
      P.done = true; P = null;
    }
    if ((m = SHELF.exec(L))) { flush(); if (li !== open) A.shelf = m[1]; continue; }
    if (!L || TAG_LINE.test(L)) { flush(); continue; }
    const mk = MARKER.exec(L);
    if (mk) {
      flush(); const k = mk[1].slice(0, 3);
      mode = k === '---' ? 'body' : k === '+++' && body ? 'hooks' : MARKS[k];
      if (mode === 'body' || !PRE_BODY.has(mode)) begin();
      if (!PRE_BODY.has(mode) && mode !== 'body') A.bodyDone = true;
      unmarked = stray = false; continue;
    }
    if (body && (mode === 'body' || mode === 'questions')) {
      if (li === open && mayBeLabel(L)) continue;
      if (isLabel(L)) { flush(); continue; }
    }
    /* Writers sometimes leave out the markers of the sections after the body (Claude Haiku 5.5 without thinking, on
       16 of 44 pages, 2026-11-17: its topics to keep exploring showed as a list in the body, "::" and all, and its
       questions and hooks as paragraphs) but still write each section in its own line shape. Once the body has a
       paragraph, the shape names the section: a topic's line opens the topics to keep exploring, and after them a
       line ending in "?" is a question and a hook's line opens the hooks. Hooks' lines straight after the body
       might yet be stray lines inside it (2 of 176 pages carried on in prose), so until a topic or a question
       follows them the body isn't done, and prose takes it up again. A line still being written that could turn
       out to be any of these waits for its newline, so it never shows as prose first. */
    if (pcount && (mode === 'body' || mode === 'tunnels' || mode === 'questions' || (mode === 'hooks' && unmarked))) {
      const card = isCardLine(L), hook = !card && HOOK_LINE.test(L), link = /^[-*•]?\s*\[\[/.test(L);
      if (li === open && (stray || ((mode === 'body' || mode === 'questions') && SHAPING.test(L)))) continue;
      if (stray && !link) { mode = 'body'; unmarked = stray = false; }
      else {
        const to = card && (mode === 'body' || mode === 'hooks') ? 'tunnels'
          : hook && (mode === 'body' || mode === 'questions') ? 'hooks'
          : mode === 'tunnels' && li !== open && !link && /\?$/.test(L) ? 'questions' : '';
        if (to) { flush(); stray = to === 'hooks' && mode === 'body'; unmarked = true; if (!stray) A.bodyDone = true; mode = to; }
        else if (mode === 'questions' && link) continue;
      }
    }
    if (mode === 'tunnels') {
      if ((m = /\[\[([^\]]+)\]\]\s*(.*)$/.exec(L))) {
        const [label, target] = splitLink(m[1]); const [teaser = '', ...rest] = m[2].replace(/^\s*(::|:|—|–|-)\s*/, '').split('::').map(s => s.trim());
        A.tunnels.push({ label, target, teaser, kind: rest.map(x => kindOfWord(x, true)).find(Boolean) || '' });
      }
      continue;
    }
    if (mode === 'gloss' || mode === 'hooks') {
      if ((m = /^[-*•]?\s*\[\[([^\]]+)\]\]\s*(?:::|:)?\s*(.*)$/.exec(L))) { if (li !== open) addGloss(A.gloss, m[1], m[2]); continue; }
      if (li === open || mode === 'hooks') continue;
      /* the format calls the plan "Your link plan:", and writers copy the label ("Link plan:", Claude Haiku 5.5 on 5
         of 132 pages, 2026-11-17) or another line of the instructions ending in a colon: never the body's first line */
      if (mode === 'gloss' && /:\W*$/.test(L)) continue;
      mode = 'body';
    }
    /* the line of key facts: "Label :: value", at most three; a line still being written waits for its newline */
    if (mode === 'keyfacts') {
      /* the format names the section "Key facts", and writers copy the label (Sonnet 5.5 on 35 of 43 pages, 2026-11-17):
         as a line of its own ("Key facts ::", "Key facts: 3 lines") or ahead of the first fact. It is never a fact. */
      const K = L.replace(/^[-*•]?\s*\**\s*key\s+facts?\s*\**\s*(?:::|:)\s*/i, '');
      if (/^[-*•]?\W*key\s+facts?\W*$/i.test(L) || (K !== L && !/\s::\s/.test(K))) continue;
      if ((m = /^[-*•]?\s*([^:]{1,40}?)\s+::\s+(.+)$/.exec(K))) { if (li !== open && A.keyFacts.length < 3) A.keyFacts.push({ label: m[1].trim(), value: clip(m[2].trim(), 80) }); continue; }
      if (li === open) continue;
      mode = 'body';
    }
    if (mode === 'questions') { const q = L.replace(/^([-*•]|\d+[.)])\s*/, '').trim(); if (q.length > 3 && A.questions.length < 3) A.questions.push(q); continue; }
    /* a line of nothing but marks is never prose */
    if (/^(?:[=+^?>%&@!:~-]{1,2}|>{3,}|%{3,}|@{3,}|\^{3,}|~{3,}|#+)$/.test(L) || CLOSER.test(L)) continue;
    if ((m = OPENER.exec(L))) {
      if (li === open) continue;
      flush(); begin();
      const type = panelType(m[1]); const after = Math.max(1, pcount); const rest = (m[2] || '').trim();
      /** @type {Panel} */
      const panel = { type, title: type === 'compare' ? '' : clip(rest, 80), heads: type === 'compare' ? splitBars(rest).slice(0, 3) : [], rows: [], at: A.blocks.length, after, o: A.notes.length, done: false };
      /* at most two, and never two in a row: a panel needs a paragraph of its own since the last one */
      if (kept < 2 && after > lastAfter) { kept++; lastAfter = after; (pcount ? A.panels : held).push(panel); }
      P = panel; continue;
    }
    if ((m = /^\^\s+(.+)$/.exec(L))) { flush(); if (pcount) A.notes.push({ n: pcount, s: m[1] }); continue; }
    /* A page's first line is its title line, but writers sometimes leave off the "# " (Claude Haiku 5.5 without
       thinking, on about half its pages: 2026-11-17). So a first line naming a kind after " :: " is the title line
       all the same. Until that line is whole it is held back, since it can't yet be told from a paragraph. */
    if (!A.title && !deckSeen && !body && !para.length && mode === 'body' && !/^[#>^~@:*•-]/.test(L)) {
      if (li === open) continue;
      const s = /\s+::|::(?=\s|$)/.exec(L);
      if (s) { A.kind = kindOfWord(L.slice(s.index + s[0].length), true); A.title = L.slice(0, s.index).replace(/\[\[|\]\]/g, '').replace(/\*\*/g, '').trim(); continue; }
    }
    if ((m = /^#\s+(.+)$/.exec(L)) && !A.title) {
      /* v3 names the page's kind after " :: ". The kind counts once the line is whole, and a title
         like "std::vector" keeps its colons, the way "::" without spaces stays prose in the body. */
      let t = m[1]; const s = /\s+::|::(?=\s|$)/.exec(t);
      if (s) { if (li !== open) A.kind = kindOfWord(t.slice(s.index + s[0].length), true); t = t.slice(0, s.index); }
      else if (li === open) t = t.replace(/\s*:$/, '');
      A.title = t.replace(/\[\[|\]\]/g, '').replace(/\*\*/g, '').trim(); continue;
    }
    if ((m = /^#{2,3}\s+(.+)$/.exec(L))) { flush(); begin(); A.blocks.push({ t: 'h', s: m[1] }); continue; }
    if ((m = /^>\s?(.*)$/.exec(L)) && !deckSeen) {
      /* the format names the line "Deck:", and writers sometimes copy the label */
      deckSeen = true; A.deck = m[1].replace(/^\**\s*deck\s*\**\s*:\s*\**\s*/i, '');
      if (li === open && /^\**\s*d(e(c(k)?)?)?\s*\**$/i.test(A.deck)) A.deck = '';
      continue;
    }
    if ((m = /^[-*•]\s+(.+)$/.exec(L))) { flush(); begin(); A.blocks.push({ t: 'li', s: m[1] }); continue; }
    para.push(L); paraOpen = li === open;
  }
  /* a paragraph counts as finished once a line that isn't part of it has begun */
  const settled = pcount + (para.length && !paraOpen ? 1 : 0); flush();
  if (P && !streaming) P.done = true;
  if (stray && !streaming) A.bodyDone = true;
  if (settled >= 1 || !streaming) {
    const p1 = A.blocks.findIndex(b => b.t === 'p'); const at = p1 >= 0 ? p1 + 1 : A.blocks.length;
    held.forEach(p => { p.at = at; p.after = 1; p.o = 0; });
    A.panels.unshift(...held);
  }
  A.wait = !A.blocks.length && !A.bodyDone && (mode === 'gloss' || mode === 'keyfacts' || body);
  /* links point at planned topics; a page with no plan is only straightened out once it is finished */
  const ps = /** @type {Set<string> | null} */ (plan);
  const G = ps && ps.size ? Object.fromEntries([...ps].map(k => [k, A.gloss[k]])) : !streaming && Object.keys(A.gloss).length ? A.gloss : null;
  if (G) {
    const fix = (/** @type {string} */ s) => canonLinks(s, G);
    A.blocks.forEach(b => { b.s = fix(b.s); }); A.notes.forEach(n => { n.s = fix(n.s); });
    A.deck = fix(A.deck); A.panels.forEach(p => { p.title = fix(p.title); p.heads = p.heads.map(fix); p.rows = p.rows.map(r => r.map(fix)); });
  }
  /* branches add a kind to topics the plan didn't name; their hooks stay with the branch (hookOf) */
  for (const t of A.tunnels) { const k = keyOf(t.target); const e = A.gloss[k]; if (!e) { if (t.kind) A.gloss[k] = { gloss: '', kind: t.kind, name: t.target }; } else if (!e.kind && t.kind) e.kind = t.kind; }
  if (!A.tunnels.length && !streaming) {
    const seen = new Set();
    for (const b of A.blocks) for (const m of b.s.matchAll(/\[\[([^\]]+)\]\]/g)) { const [label, target] = splitLink(m[1]); if (!seen.has(keyOf(target)) && A.tunnels.length < 6) { seen.add(keyOf(target)); A.tunnels.push({ label, target, teaser: '' }); } }
  }
  return A;
}

/* What makes a topic on this page worth opening: its hook, else its card's. */
/** @param {Article} A @param {string} k */
export const hookOf = (A, k) => A.gloss[k]?.gloss || A.tunnels.find(x => keyOf(x.target) === k)?.teaser || '';
/* The topics a page offers next, as equal cards, without repeats or the page itself. */
/** @param {Article} A @param {number} [n] @returns {{ label: string, target: string, teaser: string, kind: string }[]} */
export function cardsOf(A, n = 6) {
  /** @type {{ label: string, target: string, teaser: string, kind: string }[]} */ const out = [];
  const seen = new Set([keyOf(A.title)]);
  for (const { label, target, teaser, kind } of A.tunnels) {
    const k = keyOf(target); if (!k || seen.has(k) || out.length >= n) continue;
    seen.add(k); out.push({ label, target, teaser, kind: kind || A.gloss[k]?.kind || '' });
  }
  return out;
}
/* The dated rows of a page's timelines, for its deep time. */
/** @param {Article} A */
export const timeOf = A => A.panels.filter(p => p.type === 'timeline').flatMap(p => p.rows).map(([when, s = '']) => ({ when, y: yearOf(when), s })).filter(t => t.y != null).map(t => ({ ...t, y: /** @type {number} */ (t.y) }));
/* A page's panels as plain lines, for the tools that read a page as text (skeptic, quiz, recap, export). */
/** @param {Article} A */
export function panelLines(A) {
  return A.panels.flatMap(p => p.type === 'compare' && p.heads.length
    ? p.rows.map(([label, ...vals]) => `${label}: ${vals.map((v, i) => `${p.heads[i] || '?'} ${v}`).join('; ')}`)
    : p.rows.map(r => r.filter(Boolean).join(': ')));
}
