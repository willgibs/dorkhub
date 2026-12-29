/* ================= what opens over a page: sheets, menus, cards =================
   They are one family (src/pop.css): a pane with a hair of light round it, more of it at the edge nearest to what opened it,
   in the colour of what is lit there: the globe's topic on the front page, the page's own kind on a page, a link's on its card. */
import { $, $$ } from './02-util.js';

/** the last thing pressed, which is where a sheet comes from @type {{ x: number, y: number, at: number }} */
let PRESS = { x: 0, y: 0, at: -1e9 };
/** what is lit where the reader is */
const lit = () => { const g = $('.cglow'); return (g ? g.dataset.kind : document.documentElement.dataset.accent) || ''; };
/** opens a dialog, lit from the side of what opened it @param {HTMLDialogElement} d */
export function show(d) {
  if (d.open) return;
  d.dataset.kind = lit();
  d.showModal();
  const r = d.getBoundingClientRect(), near = performance.now() - PRESS.at < 900, x = near ? PRESS.x : r.left + r.width / 2, y = near ? PRESS.y : 0;
  const part = (/** @type {number} */ v, /** @type {number} */ from, /** @type {number} */ size) => `${Math.round(Math.max(0, Math.min(1, (v - from) / (size || 1))) * 100)}%`;
  d.style.setProperty('--lx', part(x, r.left, r.width)); d.style.setProperty('--ly', part(y, r.top, r.height));
}

/* ---------- a trial: the sheets three ways ----------
   ?pop= shows one, and the switch goes between them, with a sheet open or not. The one that stays becomes the sheets, and
   this half of the file goes with the other two. */
/** @type {Record<string, string>} */
const NAMES = { horizon: 'Horizon', glass: 'Glass', sky: 'Open sky' }, KEY = 'dorkhub:pop', FIRST = 'horizon';
function dress(/** @type {string} */ want) {
  const to = NAMES[want] ? want : FIRST; try { sessionStorage.setItem(KEY, to); } catch (e) { /* then the page holds it */ }
  document.documentElement.dataset.pop = to; for (const b of $$('.pop-sw button')) b.setAttribute('aria-pressed', String(b.dataset.popTo === to));
}

/* What this module does when the page starts. main.js runs these in order, after every module has loaded. */
export function init() {
  document.addEventListener('click', e => { if (e.detail) PRESS = { x: e.clientX, y: e.clientY, at: performance.now() }; }, true);
  /* a press beside a sheet closes it; one that began in it, choosing words, doesn't */
  let from = null; document.addEventListener('pointerdown', e => { from = e.target; }, true);
  for (const d of $$('dialog')) d.addEventListener('click', e => { if (e.target === d && from === d) d.close(); });
  /* a menu takes the light as it opens */
  document.addEventListener('toggle', e => { const d = /** @type {HTMLElement} */ (e.target), p = d.matches?.('details.voice') && $('.pop', d); if (p) p.dataset.kind = lit(); }, true);
  let kept = ''; try { kept = sessionStorage.getItem(KEY) || ''; } catch (e) { /* none */ }
  const sw = document.createElement('nav'); sw.className = 'pop-sw'; sw.setAttribute('aria-label', 'Sheets to compare'); sw.popover = 'manual';
  sw.innerHTML = Object.entries(NAMES).map(([id, n]) => `<button type="button" data-pop-to="${id}">${n}</button>`).join('');
  /* in whatever is open, so it can be pressed over a sheet too */
  const place = () => { ($('dialog[open]') || document.body).append(sw); sw.showPopover?.(); };
  new MutationObserver(place).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] }); place();
  sw.addEventListener('click', e => { const to = /** @type {HTMLElement} */ (e.target).closest('button')?.dataset.popTo; if (!to) return; e.stopPropagation(); dress(to); });
  dress(new URLSearchParams(location.search).get('pop') || kept);
}
