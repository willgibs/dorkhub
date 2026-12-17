/* What a page shows that was never meant for its reader: the writer's notes to itself, and the format's marks standing
   as themselves. A writer that puts a page down in one pass sometimes thinks aloud in it ("I must restart cleanly, as
   the above contains errors" stood on Northern lights for a month, 2026-12-16), and a check that only counts what a page
   has never sees it. lib/prompts.js asks this before a live page is kept for other readers (a refused one costs the next
   reader a rewrite, so it names only what would look wrong to anyone), and scripts/seeds/batch.js, with a few phrases
   more, of a page written ahead of time. Every pattern is held to the answers kept from November's trials and to
   ordinary prose that comes close (tests/leftovers.test.js). */
import { cardsOf, clip, parseArticle } from '../src/shared/article.js';

/* a label of the format opening a paragraph; a heading, a panel's row or a key fact may well be called "Body" */
const LABEL = /^\W*(?:key facts?|labels and values|link plan|margin notes?|body)\s*(?::|$)/i;
/* what writers have said to themselves, as phrases and not single words: a page may well have a correction, a
   placeholder or an engine's output above some number */
const ASIDE = new RegExp([
  String.raw`\bI (?:must|need to|will|should|have to) (?:correct|fix|redo|restart|rewrite|start)\b`, String.raw`\bcorrection (?:of|to) (?:the )?(?:output|format|page)\b`,
  String.raw`\b(?:output above (?:broke|contain|had|has|is|was)|page proper|the required format|final page follows)`, String.raw`\bpage is complete\W*$`,
  String.raw`\bhere is the (?:complete |corrected |final |full |whole )?page\b`, String.raw`\bthis page can(?:not|'t)? confirm\b`,
].join('|'), 'i');
/* the format's marks: a "::" between two things ("std::vector", "::before" and "::1" are none), a section's marker or a
   margin note's "^" where a line begins, a heading's "#" at the start of a paragraph, a fence. Asterisks around a link
   are no mark: the page draws them (src/app/05-render.js inline). */
const MARKUP = /(?:^|\s)::(?:\s|$)|(?:^|[.!?:)\]"”]\s)(?:={3,}|\+{3,}|!{3,}|\?{3,}|&{3,}|-{3,}|\^+)(?:\s|$)|^#+\s|```/;
/* someone quoted may say "I will start" */
const QUOTED = /"[^"]*"|“[^”]*”/g;

/**
 * Each thing a page shows that isn't for its reader, as the words shown, so a person can find and judge it; none, and
 * the page is clean.
 * @param {string} text @param {RegExp} [also] more phrases to look for @returns {string[]}
 */
export function leftovers(text, also) {
  const A = parseArticle(text, false); /** @type {string[]} */ const out = [];
  /* a page begun again shows its second head as a paragraph; whatever came before it was an attempt */
  const heads = text.split('\n').filter(L => /^#\s+\S/.test(L.trim())); if (heads.length > 1) out.push(`${heads.length} title lines`);
  /* the writer is told it writes for Dorkhub, so its name on a page is the writer talking, unless the page is about it */
  const named = /\bdorkhub\b/i.test(A.title) ? null : /\bdorkhub\b/i;
  const look = (/** @type {string} */ s, para = false) => {
    const said = s.replace(QUOTED, q => ' '.repeat(q.length));
    const m = MARKUP.exec(s) || (para && LABEL.exec(s)) || ASIDE.exec(said) || named?.exec(s) || also?.exec(s); if (!m) return;
    const at = Math.max(0, m.index - 30); out.push(clip(s.slice(at).replace(at ? /^\S*\s+/ : /^\s+/, ''), 90));
  };
  look(A.title); look(A.deck);
  for (const b of A.blocks) look(b.s, b.t === 'p');
  for (const s of [...A.notes.map(n => n.s), ...A.keyFacts.flatMap(f => [f.label, f.value]), ...A.panels.flatMap(p => [p.title, ...p.heads, ...p.rows.flat()]), ...cardsOf(A).map(c => c.teaser), ...A.questions, ...Object.values(A.gloss).map(g => g.gloss)]) look(s);
  return out;
}
