/* ================= two cards for a wide screen, to compare =================
   Will (2026-12-29), of four: "I'm split between Posters and Mosaic. Can you enhance both for a better comparison of each's full
   potential?" ?cards= shows one, and the bar's switch goes between them where you stand. Under 1100 pixels the cards are as
   they were. This is a trial: the one that stays becomes the cards, and this file and src/cards.css go.
   What they share: the title stands in the picture, on a shade of the picture's own colour; pointed at, a card says its topic's
   hook, its light spills on the page, and the others' goes down.
   - posters: upright, four to a row, the title large, a word to a line, and the thing below it.
   - mosaic: one large, two tall, three wide and six single; the large and the wide say their hook always. */
import { $, $$ } from './02-util.js';
import { DOORS } from './13-landing.js';

/** @type {Record<string, string>} */
const NAMES = { posters: 'Posters', mosaic: 'Mosaic' }, FIRST = 'posters', KEY = 'dorkhub:cards', WIDE = '(min-width:1100px)';
/* each design's sizes, for the cards that don't take its usual one, and the picture a size takes. In the cards' own order the
   mosaic's close at five rows of four; two of the posters have an upright picture of their own */
/** @type {Record<string, Record<string, string>>} */
const SIZE = { posters: { 'northern-lights': 't', lightning: 't' }, mosaic: { 'black-holes': 'b', 'northern-lights': 't', lightning: 't', octopuses: 'w', wormholes: 'w', 'venus-flytraps': 'w' } };
/** @type {Record<string, string>} */
const PIC = { b: 'hero', t: 'tall', w: 'wide' };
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
    const size = SIZE[k][el.dataset.card || ''] || '', shape = PIC[size] || 'square'; for (const x of Object.keys(PIC)) el.classList.toggle(`is-${x}`, x === size);
    for (const p of $$('picture', el)) {
      /* a card whose own picture is the wide one has no other for a wide screen yet */
      let s = $(`source[media="${WIDE}"]`, p); const img = $('img', p);
      if (!s) { s = document.createElement('source'); s.setAttribute('media', WIDE); s.setAttribute(img.hasAttribute('src') ? 'srcset' : 'data-srcset', img.getAttribute(at(img, 'src')) || ''); p.prepend(s); }
      const name = at(s, 'srcset'), is = s.getAttribute(name) || '', to = is.replace(/-(wide|square|hero|tall)-(lit|dark)/, `-${shape}-$2`); if (to !== is) s.setAttribute(name, to);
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
