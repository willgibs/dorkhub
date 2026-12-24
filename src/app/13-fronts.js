/* ================= front pages for a wide screen, to compare =================
   Will (2026-12-24): "some new homepage designs that work better for desktop. Seems like we've really optimized for phones, but a
   bit narrow for something like my MacBook Pro 16-inch". Four, each a different answer to what the width is for; ?front= shows
   one, and the bar's switch goes between them. Under 1100 pixels, and on a phone, the front page is as it was.
   - wide: today's page at the window's width. The globe is a horizon, and the first row of covers is whole on the first screen.
   - wall: the composer in the middle of the covers. Each lights as the heading names it, and the box takes its colour.
   - shelf: every cover on one screen, side by side like the spines of an encyclopedia. One is open at a time.
   - atlas: every topic by name, and the whole globe beside them, which turns to the one pointed at.
   This is a trial: the one that stays becomes the front page, and this file goes. */
import { CARDS, EARLIER, FRONT } from 'dorkhub:build';
import { capFirst } from '../shared/article.js';
import { asksQuestion, routeOf, topicKey } from '../shared/world.js';
import { cover } from '../shared/covers.js';
import { kattr } from './01-data.js';
import { $, $$, esc, reducedMotion } from './02-util.js';
import { ic } from './03-icons.js';
import { lightBox } from './13-globe.js';

const NAMES = { now: 'Now', wide: 'Wide', wall: 'Wall', shelf: 'Shelf', atlas: 'Atlas' };
/** which is shown (src/early.js reads it from the address), '' for the front page as it is */
export const frontNow = () => { const f = (typeof document === 'object' && document.documentElement.dataset.front) || ''; return f in NAMES && f !== 'now' ? f : ''; };

/* the covers in rows of ten columns, each four wide or two: a wide cover beside three square ones, its place moving along */
const ROWS = {
  wide: `Black holes* | Northern lights | Snowflakes | Octopuses | Stonehenge | Tutankhamun* | Venus flytraps | Lightning | Fractals | Atlantis | Golden ratio | Solar eclipses* | Fireworks
    | Diamonds* | Optical illusions | Slime moulds | Wormholes* | Roman concrete | Anglerfish | Mars | Apollo 11 | Enigma machine* | Pompeii*`,
  wall: `Northern lights | Black holes* | Octopuses | Snowflakes | Tutankhamun | = | Venus flytraps | Stonehenge | Fractals | Solar eclipses* | Lightning | Atlantis | Golden ratio | Optical illusions | Diamonds*
    | Wormholes* | Slime moulds | Anglerfish | Mars | Fireworks | Roman concrete | Apollo 11 | Enigma machine | Pompeii`,
};
ROWS.atlas = ROWS.wide;
/* the topics the heading names as a visit starts: on the wall, round the composer; on the shelf, along it */
export const TOLD = {
  wall: [['black holes', 'Black holes'], ['snowflakes', 'Snowflakes'], ['Venus flytraps', 'Venus flytraps'], ['solar eclipses', 'Solar eclipses']],
  shelf: [['Atlantis', 'Atlantis'], ['black holes', 'Black holes'], ['octopuses', 'Octopuses'], ['Stonehenge', 'Stonehenge']],
};

/** the ways in, as this front page lays them out @param {(c: any) => string} way a card's HTML @param {string} world the reader's own world's, if they have one */
export function waysOf(way, world) {
  const front = frontNow(), of = (/** @type {string} */ t) => CARDS.find(c => c.t === t);
  if (front === 'shelf') return `<section class="ways" id="ways" aria-label="Ways in"><div class="spines">${[...CARDS].sort((a, b) => a.t.localeCompare(b.t)).map(spine).join('')}</div></section>`;
  const list = ROWS[/** @type {'wide'} */ (front)].split('|').map(s => s.trim());
  return `<section class="ways" id="ways" aria-label="Ways in"><div class="bento">${list.map((s, i) => { const big = s.endsWith('*'), t = s.replace('*', ''); return t === '=' ? '<div data-box></div>' : i === list.length - 1 && world ? world : way({ ...of(t), size: big ? 'big' : 'sq', tab: '' }); }).join('')}</div></section>`;
}
const slugOf = (/** @type {string} */ t) => topicKey(t).replace(/[^a-z0-9]+/g, '-');
const wayTo = (/** @type {{ t: string, k: string, h: string }} */ d) => `href="${esc(routeOf({ title: d.t, lens: 'encyclopedic', q: asksQuestion(d.t), ctx: '', bridge: null }))}" data-way="${esc(d.t)}" data-fk="${esc(d.k)}" data-h="${esc(d.h)}"`;
/* the slice of its picture each spine shows: how far across it is, in hundredths */
/** @type {Record<string, number>} */
const SLICE = { anglerfish: 65, 'apollo-11': 55, atlantis: 63, 'black-holes': 54, diamonds: 72, 'enigma-machine': 62, fireworks: 72, fractals: 72, 'golden-ratio': 75, lightning: 75, mars: 70, 'northern-lights': 45, octopuses: 67, 'optical-illusions': 90, pompeii: 62, 'roman-concrete': 76, 'slime-moulds': 45, snowflakes: 78, 'solar-eclipses': 53, stonehenge: 41, tutankhamun: 65, 'venus-flytraps': 69, wormholes: 72 };
/** @param {typeof CARDS[number]} c */
const spine = c => `<article class="wc wc-night spine" data-card="${slugOf(c.t)}"${kattr(c.k)} style="--at:${SLICE[slugOf(c.t)] || 50}%">
  <div class="wc-art">${cover(slugOf(c.t), 'wide', esc(c.alt)).replace(/ (src|srcset)="\/covers\//g, ' data-$1="/covers/')}</div>
  <span class="sp-t" aria-hidden="true">${esc(c.t)}</span>
  <div class="wc-cap"><p class="wc-kind"><span class="kind"${kattr(c.k)}>${esc(capFirst(c.k))}</span></p><h2 class="wc-t"><a ${wayTo({ t: c.t, k: c.k, h: c.hook })}>${esc(c.t)}</a></h2><p class="sp-h">${esc(c.hook)}</p></div>
  <span class="wc-open" aria-hidden="true">${ic('arrow')}</span>
</article>`;

/** every topic by name, for the atlas @param {Set<string>} read the keys of those read */
export const namesHTML = read => `<nav class="names rise" style="--i:3" aria-labelledby="namesH"><h2 id="namesH">${FRONT.length + EARLIER.length} pages, ready to read</h2><ul>${[...FRONT, ...EARLIER].sort((a, b) => a.t.localeCompare(b.t)).map(d => `<li${read.has(topicKey(d.t)) ? ' class="read"' : ''}${kattr(d.k)}><a ${wayTo(d)}>${esc(d.t)}</a></li>`).join('')}</ul></nav>`;

/** the page is in place: what this front page adds to it, and how it answers a hand @param {Set<string>} read */
export function dressFront(read) {
  const front = frontNow(), view = $('#view'), hero = $('.hero', view); $('.fronts')?.remove();
  document.body.insertAdjacentHTML('beforeend', `<nav class="fronts" aria-label="Front pages to compare">${Object.entries(NAMES).map(([k, n]) => `<a href="/?front=${k}"${k === (front || 'now') ? ' aria-current="true"' : ''}>${n}</a>`).join('')}</nav>`);
  if (!front) return;
  /* these are drawn while the page is still held back (src/early.js), when nothing in it can take the caret */
  if (document.documentElement.dataset.wait && matchMedia('(hover: hover) and (pointer: fine)').matches) setTimeout(() => { if (document.activeElement === document.body) $('#seedIn')?.focus({ preventScroll: true }); }, 80);
  if (front === 'wall') { $('[data-box]', view).replaceWith(hero); hand('.wc[data-card]', el => tell(el), () => tell(null)); }
  if (front === 'shelf') { hand('.spine', el => open(el), () => {}); open($(`.spine[data-card="${OPEN}"]`, view)); }
  if (front === 'atlas') {
    $('.hero-foot', hero).insertAdjacentHTML('afterend', namesHTML(read)); $('.lf-more', view)?.remove();
    hand('.names a', a => lightBox(a.closest('li').dataset.kind || '', null, a.dataset.way), () => lightBox('', null, null));
  }
}
/** a hand, or the keyboard, on one of these and off it again @param {string} what @param {(el: any) => void} on @param {() => void} off */
function hand(what, on, off) {
  /* a pointer only lying where the page came up under it asks for nothing: it has to move */
  let t = 0; const view = $('#view > *'), root = $('#view'); /** @type {any} */ let over = null; const which = (/** @type {Event} */ e) => /** @type {HTMLElement} */ (e.target).closest(what); if (!view) return;
  const come = (/** @type {Event} */ e) => { const el = which(e); if (e.type === 'pointermove' && el === over) return; over = el; clearTimeout(t); if (el) t = window.setTimeout(() => { told = true; on(el); }, e.type === 'focusin' ? 0 : 70); }, go = (/** @type {Event} */ e) => { if (which(e)) { over = null; clearTimeout(t); t = window.setTimeout(off, 160); } };
  $$(':scope > *', root).forEach(el => { el.addEventListener('pointermove', come); el.addEventListener('focusin', come); el.addEventListener('pointerout', go); el.addEventListener('focusout', go); });
}
/* once a hand has been on them the heading's words go on alone */
let told = false;
/** the heading names a topic, or '' when it has named them all @param {string} title */
export function tellFront(title) {
  const front = frontNow(); if (title && title === TOLD[/** @type {'wall'} */ (front)]?.[0][1]) told = false; if (told) return;
  const el = title ? $(`#ways .wc[data-card="${slugOf(title)}"]`) : null;
  if (front === 'wall') tell(el); if (front === 'shelf' && el) open(el);
}
/* the shelf: one cover open, the rest their spines. Come back to, it is as it was left */
let OPEN = 'stonehenge';
/** @param {HTMLElement | null} el */
function open(el) { if (!el || el.classList.contains('open')) return; OPEN = el.dataset.card || ''; $('.spine.open')?.classList.remove('open'); el.classList.add('open'); shine(el); }
/** the wall: one cover up, the rest back @param {HTMLElement | null} el */
function tell(el) { $$('#ways .told').forEach(x => x.classList.remove('told')); $('#ways')?.classList.toggle('telling', !!el); if (el) { el.classList.add('told'); $$('[data-src],[data-srcset]', el).forEach(x => ['srcset', 'src'].forEach(k => { const v = x.getAttribute(`data-${k}`); if (v) { x.removeAttribute(`data-${k}`); x.setAttribute(k, v); } })); el.classList.add('seen'); } shine(el); }
/** the composer's edge nearest to it takes its colour (with a globe, the globe's own light does this) @param {HTMLElement | null} el */
function shine(el) {
  const lamp = $('.cglow'), box = $('#seedBox'); if (!lamp || !box || (el && frontNow() === 'shelf')) return;
  if (!el) { $$('b', lamp).forEach(b => { b.style.opacity = '0'; }); return; }
  const r = box.getBoundingClientRect(), c = el.getBoundingClientRect(), x = Math.max(24, Math.min(r.width - 24, c.left + c.width / 2 - r.left)), y = Math.max(0, Math.min(r.height, c.top + c.height / 2 - r.top));
  lamp.dataset.kind = el.dataset.kind || ''; $$('b', lamp).forEach(b => { b.style.transition = reducedMotion() ? 'none' : 'transform .9s var(--ease-in-out),opacity .5s'; b.style.transform = `translate(${x}px,${y}px)`; b.style.opacity = '1'; });
}
/** where the globe is on this front page, or null for where it always was @param {number} w @param {number} h @param {number} x the composer's middle */
export function globeSpot(w, h, x) {
  const front = frontNow(); if (w < 1100) return null;
  if (front === 'wide' || front === 'shelf') {
    /* a topic asked for comes up beside the box, a third of the way down, just inside the horizon */
    const R = w * .6, up = R - h * .28, side = Math.asin(Math.sqrt(R * R - up * up) * .86 / R); return { R, cx: x, cy: h * .15 + R, face: { side, pitch: Math.asin(up / (R * Math.cos(side))) } };
  }
  if (front === 'atlas') { const R = Math.min(w * .238, h * .41), edge = Math.max(34, Math.min(72, w * .026)); return { R, cx: w - edge - R, cy: h * .5 + 14, face: { pitch: .18, side: 0 } }; }
  return null;
}
