/* ================= the first screen, before the script =================
   A page arrives drawn: the build runs this app's own drawing code once, as a first visitor would have it, and writes what
   it makes into the page (scripts/build.mjs), so the heading or the title shows as soon as the styles have come. The script
   then takes the page over as it stands: it keeps what is there, and adds what is this reader's.

   src/early.js, in the head, says how much of it is true for this reader (<html data-wait>), before anything is drawn:
   - new: all of it.
   - back: all but what a reader's own world and keys change (the bar's right side, the voice, the line under the
     composer), which stays unseen until the script has it right.
   - hold: another copy of the page, or another place in it, is what they are about to see, so nothing shows until then. */
import { parseArticle } from '../shared/article.js';
import { pageId, parseRoute } from '../shared/world.js';
import { $ } from './02-util.js';
import { ic } from './03-icons.js';
import { shownTitle } from './04-pages.js';
import { columnHTML, headParts } from './05-render.js';
import { growSeed, syncSend, viewStart } from './13-landing.js';

/* ---------- for the build: these read a world nobody has begun, and touch no document ---------- */
export const firstFront = () => viewStart(true);
export const firstTheme = () => ic('system');
/** A page written ahead of time: its picture or its drawing's place, its kind, title and deck. The key facts are laid out by
    measuring them, so they come with the text. @param {{ path: string, text: string }} known @returns {{ id: string, html: string }} */
export function firstPage({ path, text }) {
  const r = parseRoute(path); if (r.view !== 'page') throw new Error(`${path} is no page's address`);
  const req = { ...r.input, lens: 'encyclopedic' }, { title } = req;
  const p = { id: pageId(req), req, title, text, status: 'done', kind: '', hint: null }, A = parseArticle(text, false), { where, main } = headParts(p, A, false);
  p.title = shownTitle(p, A);
  return { id: p.id, html: columnHTML(p, { where, main: main.filter(m => m.k === 'title' || m.k === 'deck') }) };
}

/* What this module does when the page starts, after all the others: the page is this reader's now. What they asked of it
   before the script came (early.js marks the button) happens. */
export function init() {
  $('.late')?.remove(); delete document.documentElement.dataset.wait;
  if ($('#seedIn')?.value) { growSeed(); syncSend(); }
  const asked = $('[data-early]'); if (asked) { asked.removeAttribute('data-early'); asked.click(); }
}
