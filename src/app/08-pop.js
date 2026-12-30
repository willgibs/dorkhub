/* ================= what opens over a page: sheets, menus, cards =================
   They are one family (src/pop.css), each in the colour of what is lit where it opens: the globe's topic on the front page,
   the page's own kind on a page, a link's on its card. */
import { $, $$ } from './02-util.js';

/** what is lit where the reader is */
const lit = () => { const g = $('.cglow'); return (g ? g.dataset.kind : document.documentElement.dataset.accent) || ''; };
/** opens a dialog, in the light of what is behind it @param {HTMLDialogElement} d */
export function show(d) { if (!d.open) { d.dataset.kind = lit(); d.showModal(); } }

/* What this module does when the page starts. main.js runs these in order, after every module has loaded. */
export function init() {
  /* a press beside a sheet closes it; one that began in it, choosing words, doesn't */
  let from = null; document.addEventListener('pointerdown', e => { from = e.target; }, true);
  for (const d of $$('dialog')) d.addEventListener('click', e => { if (e.target === d && from === d) d.close(); });
  /* a menu takes the light as it opens */
  document.addEventListener('toggle', e => { const d = /** @type {HTMLElement} */ (e.target), p = d.matches?.('details.voice') && $('.pop', d); if (p) p.dataset.kind = lit(); }, true);
}
