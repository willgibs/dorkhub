/* ================= cards for a wide screen, to compare =================
   Will (2026-12-29): "let's also explore better card design UI". ?cards= shows one, and the bar's switch goes between them
   where you stand. Under 1100 pixels the cards are as they were. This is a trial: the one that stays becomes the cards, and
   this file and src/cards.css go.
   What they share: the covers were composed with a dark corner for words, which a caption underneath leaves empty. So the
   words go back in the picture. The kind goes: the picture and the title say it. Pointed at, a card says its topic's hook, and
   the others' light goes down.
   - mosaic: four columns, each row one wide picture and two square ones, the wide one in another place each time.
   - posters: upright, four to a row, the title at the top and the thing below it.
   - inside: today's grid, closer, with the title in the picture.
   - facts: the picture closer in, and under it the title with its hook in full, always. */
import { $, $$ } from './02-util.js';
import { DOORS } from './13-landing.js';

/** @type {Record<string, string>} */
const NAMES = { now: 'Now', posters: 'Posters', mosaic: 'Mosaic', inside: 'Inside', facts: 'Facts' }, FIRST = 'posters', KEY = 'dorkhub:cards', WIDE = '(min-width:1100px)';
/* the mosaic's wide ones, one to a row */
const BIG = ['black-holes', 'octopuses', 'solar-eclipses', 'venus-flytraps'];
let NOW = '';
/* the address says which, and a visit keeps it */
function which() {
  const q = new URLSearchParams(location.search).get('cards') || '';
  try { if (NAMES[q]) sessionStorage.setItem(KEY, q); NOW = sessionStorage.getItem(KEY) || NOW; } catch (e) { if (NAMES[q]) NOW = q; }
  return NAMES[NOW] ? NOW : FIRST;
}
/* a picture that waits for its address keeps it in data-* (13-landing.js holdPics) */
const at = (/** @type {Element} */ el, /** @type {string} */ name) => (el.hasAttribute(name) ? name : `data-${name}`);

/** the cards are in place: this design's shapes and words */
export function dressCards() {
  const k = which(); document.documentElement.dataset.cards = k;
  for (const el of $$('#ways .wc')) {
    const big = BIG.includes(el.dataset.card || ''), shape = k === 'posters' || (k === 'mosaic' && !big) ? 'square' : 'wide'; el.classList.toggle('is-w', k === 'mosaic' && big);
    for (const p of $$('picture', el)) {
      /* a card whose own picture is the wide one has no other for a wide screen yet */
      let s = $(`source[media="${WIDE}"]`, p); const img = $('img', p);
      if (!s) { s = document.createElement('source'); s.setAttribute('media', WIDE); s.setAttribute(img.hasAttribute('src') ? 'srcset' : 'data-srcset', img.getAttribute(at(img, 'src')) || ''); p.prepend(s); }
      const name = at(s, 'srcset'), is = s.getAttribute(name) || '', to = is.replace(/-(wide|square)-(lit|dark)/, `-${shape}-$2`); if (to !== is) s.setAttribute(name, to);
    }
    if (!$('.wc-hook', el)) { const d = DOORS.find(x => x.t === $('.wc-t a', el).dataset.way), p = document.createElement('p'); p.className = 'wc-hook'; p.textContent = d ? d.h : $('.ww-you', el)?.textContent || ''; $('.wc-cap', el).append(p); }
  }
  if (!$('.cards-sw')) {
    document.body.insertAdjacentHTML('beforeend', `<nav class="cards-sw" aria-label="Cards to compare">${Object.entries(NAMES).map(([id, n]) => `<button type="button" data-cards-to="${id}">${n}</button>`).join('')}</nav>`);
    $('.cards-sw').addEventListener('click', pick);
  }
  for (const b of $$('.cards-sw button')) b.setAttribute('aria-pressed', String(b.dataset.cardsTo === k));
}
/* another design, in place, with the cards in view */
function pick(/** @type {MouseEvent} */ e) {
  const to = /** @type {HTMLElement} */ (e.target).closest('[data-cards-to]')?.getAttribute('data-cards-to'); if (!to) return;
  NOW = to; try { sessionStorage.setItem(KEY, to); } catch (err) { /* then the page holds it */ }
  history.replaceState(history.state, '', `/?cards=${to}`); dressCards();
  const ways = $('#ways'); if (ways.getBoundingClientRect().top > 60) ways.scrollIntoView({ block: 'start' });
}
export function undressCards() { $('.cards-sw')?.remove(); }
