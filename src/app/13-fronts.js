/* ================= front pages for a wide screen, to compare =================
   Will (2026-12-24): "some new homepage designs that work better for desktop. Seems like we've really optimized for phones, but a
   bit narrow for something like my MacBook Pro 16-inch". Of the first four he kept one: "Wide is the only option I'm somewhat a
   fan of. Everything else seems to get a bit too crowded." So these all come from it, and none shows more than it does. ?front=
   shows one, and the bar's switch goes between them. Under 1100 pixels, and on a phone, the front page is as it was.
   - wide: the globe is a horizon behind the composer, and the first row of covers is whole on the first screen.
   - dawn: the horizon is under the composer, which has the sky to itself; the light comes up in the middle. Gallery's covers follow.
   - side: the words to the left, the globe large at the right.
   - gallery: covers alike, three to a row, with their names under them; twelve, and the rest by name.
   - reel: one row of covers, which goes on sideways, and nothing else.
   - focus: one cover, lit, under the composer; its neighbours wait in the dark. It is the one the heading names, and for one a
     hand brings to the middle the globe turns to it. A reader's own world waits beside the one it comes to rest on.
   This is a trial: the one that stays becomes the front page, and this file goes. */
import { CARDS } from 'dorkhub:build';
import { topicKey } from '../shared/world.js';
import { $, $$ } from './02-util.js';
import { ic } from './03-icons.js';
import { lightBox } from './13-globe.js';

const NAMES = { now: 'Now', wide: 'Wide', dawn: 'Dawn', side: 'Side', gallery: 'Gallery', reel: 'Reel', focus: 'Focus' };
/** which is shown (src/early.js reads it from the address), '' for the front page as it is */
export const frontNow = () => { const f = (typeof document === 'object' && document.documentElement.dataset.front) || ''; return f in NAMES && f !== 'now' ? f : ''; };

const list = (/** @type {string} */ s) => s.split('|').map(x => x.trim());
/* the covers in rows of ten columns, each four wide (*) or two: a wide one beside three square, its place moving along */
const ROWS = list(`Black holes* | Northern lights | Snowflakes | Octopuses | Stonehenge | Tutankhamun* | Venus flytraps | Lightning | Fractals | Atlantis | Golden ratio | Solar eclipses* | Fireworks
  | Diamonds* | Optical illusions | Slime moulds | Wormholes* | Roman concrete | Anglerfish | Mars | Apollo 11 | Enigma machine* | Pompeii*`);
const TWELVE = list('Black holes* | Octopuses* | Northern lights* | Tutankhamun* | Snowflakes* | Solar eclipses* | Stonehenge* | Wormholes* | Venus flytraps* | Diamonds* | Lightning* | Pompeii*');
/* the same, for dawn: first those with something at their top, which is all that shows of them at first */
const TWELVE_UP = list('Stonehenge* | Northern lights* | Tutankhamun* | Black holes* | Octopuses* | Snowflakes* | Venus flytraps* | Solar eclipses* | Wormholes* | Diamonds* | Lightning* | Pompeii*');
/* side by side, so that each the heading names is the next along */
const LINE = list(`Fractals* | Enigma machine* | Diamonds* | Black holes* | Octopuses* | Stonehenge* | Northern lights* | Tutankhamun* | Snowflakes* | Solar eclipses* | Venus flytraps* | Wormholes* | Lightning* | Atlantis*
  | Golden ratio* | Fireworks* | Slime moulds* | Mars* | Anglerfish* | Roman concrete* | Apollo 11* | Optical illusions* | Pompeii*`);
const shown = () => ({ dawn: TWELVE_UP, gallery: TWELVE, focus: LINE }[frontNow()] || ROWS);
/** the topics with a cover on this front page: the rest are in the index at its foot */
export const covered = () => new Set(frontNow() ? shown().map(s => s.replace('*', '')) : CARDS.map(c => c.t));
/* the topics the heading names as a visit starts, where they are not the usual ones: on the row, or over the horizon, just then */
/** @type {Record<string, [string, string][]>} */
export const TOLD = {
  focus: [['black holes', 'Black holes'], ['octopuses', 'Octopuses'], ['Stonehenge', 'Stonehenge'], ['northern lights', 'Northern lights']],
  dawn: [['woolly mammoths', 'Woolly mammoths'], ['Atlantis', 'Atlantis'], ['Tutankhamun', 'Tutankhamun'], ['origami', 'Origami']],
};

/** the ways in, as this front page lays them out @param {(c: any) => string} way a card's HTML @param {string} world the reader's own world's, if they have one */
export function waysOf(way, world) {
  const front = frontNow(), all = shown(), cards = all.map(s => way({ ...CARDS.find(c => c.t === s.replace('*', '')), size: s.endsWith('*') ? 'big' : 'sq', tab: '' }));
  /* it takes the last one's place; in a line, one of its own, beside the one the heading ends on */
  if (world) cards.splice(...(front === 'focus' ? /** @type {const} */ ([all.indexOf('Northern lights*') + 1, 0, world]) : /** @type {const} */ ([-1, 1, world])));
  const row = { reel: 'reel', focus: 'line' }[front] || 'bento', html = cards.join('');
  return `<section class="ways" id="ways" aria-label="Ways in"><div class="${row}">${/^(dawn|gallery)$/.test(front) ? html.replaceAll(' wc-night', '') : html}</div>${front === 'reel' ? ['Back', 'On'].map((n, i) => `<button class="reel-b" type="button" data-reel="${i ? 1 : -1}" aria-label="${n}" data-tip="${n}">${ic('arrow')}</button>`).join('') : ''}</section>`;
}
const slugOf = (/** @type {string} */ t) => topicKey(t).replace(/[^a-z0-9]+/g, '-');
/* a card's pictures wait for it to come near (13-landing.js); these are wanted now */
const load = (/** @type {Element} */ el) => $$('[data-src],[data-srcset]', el).forEach(x => ['srcset', 'src'].forEach(k => { const v = x.getAttribute(`data-${k}`); if (v) { x.removeAttribute(`data-${k}`); x.setAttribute(k, v); } }));

/** the page is in place: what this front page adds to it, and how it answers a hand */
export function dressFront() {
  const front = frontNow(), view = $('#view'); $('.fronts')?.remove();
  /* which is shown is settled as the page loads (src/early.js), so these load it; a link with no target opens in place (16-router.js) */
  document.body.insertAdjacentHTML('beforeend', `<nav class="fronts" aria-label="Front pages to compare">${Object.entries(NAMES).map(([k, n]) => `<a href="/?front=${k}" target="_self"${k === (front || 'now') ? ' aria-current="true"' : ''}>${n}</a>`).join('')}</nav>`);
  if (!front) return;
  /* these are drawn while the page is still held back (src/early.js), when nothing in it can take the caret */
  if (document.documentElement.dataset.wait && matchMedia('(hover: hover) and (pointer: fine)').matches) setTimeout(() => { if (document.activeElement === document.body) $('#seedIn')?.focus({ preventScroll: true }); }, 80);
  if (front === 'reel') {
    const row = $('.reel', view), cards = $$('.wc', row), ends = () => $$('.reel-b', view).forEach(b => { b.hidden = +(b.dataset.reel || 0) < 0 ? row.scrollLeft < 8 : row.scrollLeft > row.scrollWidth - row.clientWidth - 8; });
    cards.slice(0, 6).forEach(load); row.addEventListener('scroll', () => { cards.forEach(load); ends(); }, { passive: true }); row.addEventListener('pointerenter', () => cards.forEach(load), { once: true }); ends();
    $('#ways').addEventListener('click', e => { const b = /** @type {HTMLElement} */ (e.target).closest('[data-reel]'); if (b) row.scrollBy({ left: +(/** @type {HTMLElement} */ (b).dataset.reel || 0) * row.clientWidth * .72, behavior: 'smooth' }); });
  }
  if (front === 'focus') dressLine($('.line', view));
}

/* ---------- focus: the line of covers under a hand ---------- */
/* the cover in the middle. Come back to, it is as it was left; once a hand has moved it the heading's words go on alone */
let AT = -1, MID = 'black-holes', told = false, held = 0;
/* by name: a reader's first page puts a card of their world in the line, and the places after it move on */
const nameOf = (/** @type {HTMLElement} */ c) => c.dataset.card || 'world';
/** @param {HTMLElement} row */
function dressLine(row) {
  const cards = $$('.wc', row), n = cards.length, go = (/** @type {number} */ i) => { told = true; line((i + n) % n); hold(cards[AT]); };
  const which = (/** @type {Event} */ e) => cards.indexOf(/** @type {HTMLElement} */ (/** @type {HTMLElement} */ (e.target).closest('.wc')));
  let from = NaN, pulled = false, far = 0, need = 0, last = -1e4;
  cards.forEach(c => c.classList.add('seen')); line(Math.max(0, cards.findIndex(c => nameOf(c) === MID)));
  /* one at the side comes to the middle; the one there opens */
  row.addEventListener('click', e => { const i = which(e); if (i < 0 || (i === AT && !pulled)) return; e.preventDefault(); e.stopPropagation(); if (!pulled) go(i); }, true);
  row.addEventListener('focusin', e => { const i = which(e); if (i >= 0 && i !== AT && /** @type {HTMLElement} */ (e.target).matches(':focus-visible')) go(i); });
  row.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); $('.wc-t a', cards[(AT + d + n) % n]).focus(); } });
  /* two fingers on a trackpad: a flick moves it one along, and a cover's width more of it one more. The page's own scroll is left alone */
  row.addEventListener('wheel', e => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; e.preventDefault();
    if (e.timeStamp - last > 160) { far = 0; need = 36; } last = e.timeStamp; far += e.deltaX;
    if (Math.abs(far) > need) { go(AT + Math.sign(far)); far = 0; need = cards[AT].offsetWidth; }
  }, { passive: false });
  /* a finger, or a mouse with its button down, pulls it along */
  row.addEventListener('dragstart', e => e.preventDefault());
  row.addEventListener('pointerdown', e => {
    from = e.button ? NaN : e.clientX; pulled = false;
    addEventListener('pointerup', u => { const by = u.clientX - from; from = NaN; if (Math.abs(by) > 40) { pulled = true; go(AT - Math.sign(by)); } }, { once: true });
  });
}
/* the globe turns to the topic a hand has brought to the middle and names it; a while later it goes on, from there */
function hold(/** @type {HTMLElement} */ card) {
  const title = $('.wc-t a', card)?.dataset.way, box = /** @type {HTMLTextAreaElement} */ ($('#seedIn')); clearTimeout(held); if (box.value.trim()) return;
  lightBox('', null, title || null); held = window.setTimeout(() => { if (!box.value.trim()) lightBox('', null, null); }, 9000);
}
/** @param {number} i the one to bring to the middle */
function line(i) {
  const cards = $$('.line .wc'), n = cards.length; AT = i; MID = nameOf(cards[i]);
  cards.forEach((c, k) => {
    let d = (k - i + n) % n; if (d > n / 2) d -= n; const near = Math.abs(d) < 3; if (near) load(c);
    c.style.setProperty('--d', String(d)); c.classList.toggle('mid', !d); c.classList.toggle('far', !near); const a = $('.wc-t a', c); if (a) a.tabIndex = d ? -1 : 0;
  });
}
/** the heading names a topic, or '' when it has named them all @param {string} title */
export function tellFront(title) {
  if (frontNow() !== 'focus') return; if (title === TOLD.focus[0][1]) told = false;
  /* the heading is done: the globe comes to rest on the one it ended on */
  if (!title) { if (!told) hold($('.line .mid')); return; }
  const i = $$('.line .wc').findIndex(c => c.dataset.card === slugOf(title)); if (!told && i >= 0) line(i);
}

/** where the globe is on this front page, or null for where it always was. `face`: how it is held to show a topic asked for;
    `sun`: where its light stands, and how far that leans after the pointer; `tilt`: how it is tipped, if not the usual way, and
    `yaw`: how it stands as a visit starts @param {number} w @param {number} h @param {number} x the composer's middle
    @returns {{ R: number, cx: number, cy: number, face: { side: number, pitch: number }, sun?: number[], tilt?: number, yaw?: number } | null} */
export function globeSpot(w, h, x) {
  const front = frontNow(); if (!front || w < 1100) return null;
  /* so held, a topic comes to rest `dx` to the side of the middle, `y` down the page */
  const face = (/** @type {number} */ R, /** @type {number} */ cy, /** @type {number} */ dx, /** @type {number} */ y) => { const up = cy - y, side = Math.asin(Math.min(.94, Math.min(dx, Math.sqrt(Math.max(0, R * R - up * up)) * .86) / R)); return { side, pitch: Math.asin(Math.min(1, up / (R * Math.cos(side)))) }; };
  /* so low only its crown shows, and that is bare: tipped back, its topics come over the horizon */
  if (front === 'dawn') { const R = w * .68, cy = h * .6 + R; return { R, cx: x, cy, face: face(R, cy, w * .2, h * .76), sun: [0, .3], tilt: .85, yaw: .42 }; }
  if (front === 'side') { const R = Math.min(w * .345, h * .86), cy = h * .13 + R; return { R, cx: w * .765, cy, face: face(R, cy, 0, h * .46) }; }
  const R = w * .6, cy = h * .15 + R; return { R, cx: x, cy, face: face(R, cy, w, h * .43) };
}
