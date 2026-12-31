/* ================= suggestions, as a reader types =================
   Will (2026-12-22): "the suggested search as someone begins typing would be incredible", and from a deep range of topics
   rather than the few written ahead of time. The composer opens downward, one surface with what is typed, and offers what it
   may become (src/shared/suggest.js): pages that are ready, topics from the reader's own world, questions and rabbit holes
   of ours, and some fifty thousand topics people read about. Each has the point of its kind's colour, and the light on the
   box goes to the one that is picked. All of it is searched here: nothing typed leaves the page until a page is asked for.
   The lists come with the first letter, the short one of the most-read topics first, so there is something at once. */
import { TOPICS } from 'dorkhub:build';
import { shelfFrom, shelfOf, suggest } from '../shared/suggest.js';
import { kattr, kindOf } from './01-data.js';
import { $, $$, esc } from './02-util.js';
import { canVT, openTopic } from './04-pages.js';
import { worldIndex } from './05-render.js';
import { lightBox } from './13-globe.js';
import { DOORS, growSeed, seedMirror, syncSend } from './13-landing.js';

/** @typedef {import('../shared/suggest.js').Shelf} Shelf */
let CAME = /** @type {Shelf[]} */ ([]), ASKED = false, READY = /** @type {Shelf | null} */ (null);
const later = fn => (typeof requestIdleCallback === 'function' ? requestIdleCallback(fn, { timeout: 1500 }) : setTimeout(fn, 60));
/** fetch the lists, once; each is there as soon as it has come @param {() => void} [then] */
export function wantTopics(then = () => {}) {
  if (ASKED) return; ASKED = true;
  const get = async (/** @type {string} */ url, more = {}) => { const r = await fetch(url); if (!r.ok) throw new Error(String(r.status)); return shelfFrom(await r.text(), more); };
  Promise.all([get(TOPICS.own, { own: true }), get(TOPICS.first)]).then(s => {
    CAME = s; then();
    /* the long tail, unless the reader has asked for less */
    if (!/** @type {any} */ (navigator).connection?.saveData) later(() => get(TOPICS.rest).then(rest => { CAME = [...s, rest]; then(); }, () => {}));
  }, () => { ASKED = false; });
}
/** what these letters may become, the reader's own world and the pages that are ready before the rest @param {string} typed @param {number} [n] */
export function offers(typed, n) {
  READY ||= shelfOf(DOORS.map(d => ({ t: d.t, k: d.k, ready: true })));
  const mine = [...worldIndex().read.values()].sort((a, b) => b.last - a.last).map(p => ({ t: p.title, k: p.kind || '', read: true }));
  return suggest(typed, [...(mine.length ? [shelfOf(mine)] : []), READY, ...CAME], n);
}

/** @typedef {import('../shared/suggest.js').Suggestion} Suggestion */
/* what is offered, which of them is picked, and the topic already typed in full */
let LIST = /** @type {Suggestion[]} */ ([]), AT = -1, SHUT = false, SAID = /** @type {Suggestion | undefined} */ (undefined);
/* one of several of a name says which it is, on its page as here: Mercury (planet) */
const full = (/** @type {Suggestion} */ x) => (x.s ? `${x.t} (${x.s})` : x.t);
const box = () => /** @type {HTMLTextAreaElement | null} */ ($('#seedIn')), list = () => $('#seedSug');
/* what is typed stands back, so what each would add to it is what is read */
function named(t, typed) {
  const i = t.toLowerCase().indexOf(typed.toLowerCase()), n = typed.length, whole = i === 0 || (i > 0 && /[^\p{L}\p{N}]/u.test(t[i - 1]));
  return whole ? `${esc(t.slice(0, i))}<span class="sg-was">${esc(t.slice(i, i + n))}</span>${esc(t.slice(i + n))}` : esc(t);
}
const rowHTML = (x, i, typed) => `<li class="sg" role="option" id="sg${i}" data-sg="${i}" aria-selected="false"${kattr(x.k)}><i class="sg-dot" aria-hidden="true"></i><span class="sg-t">${named(x.t, typed)}${x.s ? ` <span class="sg-s">${esc(x.s)}</span>` : ''}</span>${x.read || x.ready ? `<span class="sg-tag">${x.read ? 'Read' : 'Ready'}</span>` : ''}</li>`;

/** offer what the box may be on its way to */
export function offer() {
  const i = box(), ul = list(); if (!i || !ul) return; const typed = i.value.trim().replace(/\s+/g, ' ');
  /* the lists come after the first letters: what a reader has picked by then stays picked, and its row where it is */
  if (!typed) SHUT = false; else wantTopics(() => { if (AT < 0) offer(); });
  const none = !typed || SHUT || typed.length > 60 || i.value.includes('\n') || document.activeElement !== i;
  ({ list: LIST, said: SAID } = none ? { list: [], said: undefined } : offers(typed, Math.max(3, Math.min(6, Math.floor((seen().height - 138) / 42)))));
  if (LIST.length) ul.innerHTML = LIST.map((x, n) => rowHTML(x, n, typed)).join('');
  AT = -1; show(); pick(-1);
}
/* the box opens over what is under it, and moves nothing: its form gives back below what the list adds */
function show() {
  const form = $('#seedForm'), ul = list(), i = box(); if (!form || !ul || !i) return; const open = LIST.length > 0;
  if (open) ul.hidden = false;
  form.style.setProperty('--sug', open ? `${/** @type {HTMLElement} */ (ul.firstElementChild).offsetHeight * LIST.length + 9}px` : '0px');
  form.classList.toggle('open', open); if (open) i.setAttribute('aria-controls', 'seedSug'); else { i.removeAttribute('aria-controls'); i.removeAttribute('aria-activedescendant'); }
  const say = $('#seedSay'); if (say) say.textContent = open ? `${LIST.length} suggestion${LIST.length === 1 ? '' : 's'}, up and down to choose` : '';
  if (open) inView();
}
/* on a phone the keyboard takes half the screen: the box goes up far enough for its list to be seen over it. Where the box
   is, is measured from the top of the document: with its keyboard up, an iPhone counts the same shift in both scrollY and
   offsetTop, and a sum with the two of them finds room that isn't there */
const seen = () => window.visualViewport || { height: innerHeight, pageTop: scrollY };
function inView() {
  const v = seen(), top = $('#seedBox').getBoundingClientRect().top + scrollY - v.pageTop, over = top + 62 + parseFloat($('#seedForm').style.getPropertyValue('--sug')) + 10 - v.height;
  if (over > 0 && top > 66) scrollBy({ top: Math.min(over, top - 66), behavior: 'smooth' });
}
function pick(n) {
  AT = n; const i = box(); $$('#seedSug .sg').forEach((li, k) => li.setAttribute('aria-selected', String(k === n)));
  if (i) { if (n >= 0) i.setAttribute('aria-activedescendant', `sg${n}`); else i.removeAttribute('aria-activedescendant'); }
  light();
}
/* the light goes to the row that is picked; with none, what is typed has its colour as soon as it names a topic */
function light() {
  const x = AT >= 0 ? LIST[AT] : SAID, row = AT >= 0 ? $(`#sg${AT}`) : null, b = $('#seedBox');
  lightBox(x ? kindOf(x.k) : '', row && b ? row.getBoundingClientRect().top - b.getBoundingClientRect().top + row.offsetHeight / 2 : null, row && x ? x.t : null);
}
export function closeOffers() { if (!LIST.length) return; LIST = []; AT = -1; show(); light(); }
/** open one of them, as if it had been typed: its page's title leaves from the box, and comes home to it */
function take(n) {
  const x = LIST[n], i = box(); if (!x || !i) return;
  const t = full(x); i.value = t; growSeed(); syncSend(); closeOffers(); $('#seedBox')?.classList.add('go');
  openTopic(t, { via: 'start', src: canVT() ? seedMirror(t) : null, seed: t, hint: x.k ? { gloss: '', kind: x.k } : null });
}

/* What this module does when the page starts. main.js runs these in order, after every module has loaded. */
export function init() {
  const at = e => { const li = /** @type {HTMLElement | null} */ (/** @type {HTMLElement} */ (e.target).closest?.('#seedSug .sg')); return li ? +li.dataset.sg : -1; };
  document.addEventListener('input', e => { if (/** @type {HTMLElement} */ (e.target).id === 'seedIn') { SHUT = false; offer(); } });
  /* before the box's own keys (13-landing.js): a picked suggestion is what Enter opens */
  document.addEventListener('keydown', e => {
    if (/** @type {HTMLElement} */ (e.target).id !== 'seedIn' || !LIST.length || e.isComposing) return;
    const go = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (go && !e.shiftKey && !e.altKey && !e.metaKey) { e.preventDefault(); const n = LIST.length + 1; pick((AT + 1 + go + n) % n - 1); }
    else if (e.key === 'Enter' && !e.shiftKey && AT >= 0) { e.preventDefault(); e.stopImmediatePropagation(); take(AT); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); SHUT = true; closeOffers(); }
  }, true);
  document.addEventListener('pointermove', e => { const n = at(e); if (n >= 0 && n !== AT && e.pointerType !== 'touch') pick(n); });
  document.addEventListener('pointerout', e => { if (at(e) >= 0 && AT >= 0 && !(/** @type {Element | null} */ (e.relatedTarget)?.closest?.('#seedSug'))) pick(-1); });
  /* the box keeps the caret while a row is pressed */
  document.addEventListener('pointerdown', e => { if (at(e) >= 0) e.preventDefault(); });
  document.addEventListener('mousedown', e => { if (at(e) >= 0) e.preventDefault(); });
  document.addEventListener('click', e => { const n = at(e); if (n >= 0) take(n); });
  /* the keyboard rises after the box has the caret, and changes how much there is room for */
  window.visualViewport?.addEventListener('resize', () => { if (LIST.length && AT < 0) offer(); });
  document.addEventListener('focusout', e => { if (/** @type {HTMLElement} */ (e.target).id === 'seedIn') closeOffers(); });
  document.addEventListener('click', e => { if (/** @type {HTMLElement} */ (e.target).id === 'seedIn' && !LIST.length) { SHUT = false; offer(); } });
}
