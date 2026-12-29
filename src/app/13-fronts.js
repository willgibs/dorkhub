/* ================= front pages for a wide screen, to compare =================
   Will (2026-12-24): "some new homepage designs that work better for desktop. Seems like we've really optimized for phones, but a
   bit narrow for something like my MacBook Pro 16-inch". Of nine he chose one to go on from (2026-12-28): "Dawn sets the best
   direction across the group, but not perfect yet." These all come from it: a horizon under the composer, which has the sky to
   itself, and calm covers beneath. ?front= shows one, and the bar's switch goes between them. Under 1100 pixels, and on a phone,
   the front page is as it was. All but dawn have the world as it looks from close to (13-globe-near.js), with a sun behind it
   that takes the colour of whatever is lit, as the heading and the composer's edge do.
   - dawn: as he chose it.
   - light: dawn, with that world and that light.
   - crest: the composer stands on the horizon, and the sun comes up behind it.
   - still: nothing but the sky, the composer and a long low horizon; one line under it tells the thread that is lit,
     and a mark at its foot leads down to the covers, none of which shows at first.
   - sky: what the heading names is up there in the sky, over the horizon.
   This is a trial: the one that stays becomes the front page, and this file goes. */
import { CARDS, FRONT } from 'dorkhub:build';
import { cover } from '../shared/covers.js';
import { routeOf, topicKey } from '../shared/world.js';
import { $, reducedMotion } from './02-util.js';
import { lightBox } from './13-globe.js';
import { tipAttrs } from './14-map-tips.js';

const NAMES = { now: 'Now', dawn: 'Dawn', light: 'First light', crest: 'Crest', still: 'Still', sky: 'Sky' };
/** which is shown (src/early.js reads it from the address), '' for the front page as it is */
export const frontNow = () => (typeof document === 'object' && document.documentElement.dataset.front) || '';

/* the covers: first those with something at their top, which is all that shows of them at first */
const TWELVE = ['Stonehenge', 'Northern lights', 'Tutankhamun', 'Black holes', 'Octopuses', 'Snowflakes', 'Venus flytraps', 'Solar eclipses', 'Wormholes', 'Diamonds', 'Lightning', 'Pompeii'];
/** the topics with a cover on this front page: the rest are in the index at its foot */
export const covered = () => new Set(frontNow() ? TWELVE : CARDS.map(c => c.t));
/* the topics the heading names as a visit starts, where they are not the usual ones: those there is a picture of */
/** @type {Record<string, string[][]>} */
export const TOLD = { sky: [['black holes', 'Black holes'], ['lightning', 'Lightning'], ['Stonehenge', 'Stonehenge'], ['northern lights', 'Northern lights']] };

/** the ways in, as this front page lays them out @param {(c: any) => string} way a card's HTML @param {string} world the reader's own world's, if they have one */
export function waysOf(way, world) {
  const cards = TWELVE.map(t => way({ ...CARDS.find(c => c.t === t), size: 'big', tab: '' })); if (world) cards.splice(-1, 1, world);
  return `<section class="ways" id="ways" aria-label="Ways in"><div class="bento">${cards.join('').replaceAll(' wc-night', '')}</div></section>`;
}
const slugOf = (/** @type {string} */ t) => topicKey(t).replace(/[^a-z0-9]+/g, '-');

/** the page is in place: what this front page adds to it */
export function dressFront() {
  const front = frontNow(); $('.fronts')?.remove(); stopSky();
  /* which is shown is settled as the page loads (src/early.js), so these load it; a link with no target opens in place (16-router.js) */
  document.body.insertAdjacentHTML('beforeend', `<nav class="fronts" aria-label="Front pages to compare">${Object.entries(NAMES).map(([k, n]) => `<a href="/?front=${k}" target="_self"${k === (front || 'now') ? ' aria-current="true"' : ''}>${n}</a>`).join('')}</nav>`);
  if (!front) return;
  /* these are drawn while the page is still held back (src/early.js), when nothing in it can take the caret */
  if (document.documentElement.dataset.wait && matchMedia('(hover: hover) and (pointer: fine)').matches) setTimeout(() => { if (document.activeElement === document.body) $('#seedIn')?.focus({ preventScroll: true }); }, 80);
  const hero = $('#view .hero');
  if (front === 'still' || front === 'sky') hero.insertAdjacentHTML('beforeend', '<p class="hero-cap" aria-hidden="true"></p>');
  if (front === 'still') {
    hero.insertAdjacentHTML('beforeend', `<button class="hero-more" type="button"${tipAttrs('More topics')}><svg viewBox="0 0 26 10" aria-hidden="true"><path d="M1.5 1.5 13 8l11.5-6.5"/></svg></button>`);
    $('.hero-more').addEventListener('click', () => $('#ways').scrollIntoView({ block: 'start', behavior: reducedMotion() ? 'auto' : 'smooth' }));
  }
  if (front === 'sky') { hero.insertAdjacentHTML('afterbegin', `<div class="sky" aria-hidden="true">${SKY.map(skyHTML).join('')}</div>`); hero.insertAdjacentHTML('beforeend', '<a class="sky-hit" aria-hidden="true" tabindex="-1"></a>'); if (!$('.lw[data-live]')) { sky(UP >= 0 ? UP : SKY.findIndex(s => s.t === 'Northern lights')); turn = window.setTimeout(rest, 400); } }
}

/* ---------- sky: a picture over the horizon ----------
   The covers are lit things in the dark, so the dark round them is the sky. One is up at a time: the one the heading names, and
   after that the next, each with its topic brought round on the globe below it and its colour on the light behind */
/* `x`, `y`: where in its picture the thing is; `w`: how wide the picture is, of the page; `r`: how far round it is seen, of its
   width; `at`: how far down the page the thing stands */
const SKY = [
  { t: 'Black holes', s: 'wide', x: .71, y: .5, w: .62, r: .29, at: .56 }, { t: 'Lightning', s: 'square', x: .6, y: .5, w: .33, r: .41, at: .53 }, { t: 'Stonehenge', s: 'wide', x: .5, y: .5, w: .46, r: .48, at: .545 }, { t: 'Northern lights', s: 'wide', x: .42, y: .42, w: .72, r: .4, at: .55 },
  { t: 'Octopuses', s: 'square', x: .52, y: .6, w: .29, r: .48, at: .535 }, { t: 'Fireworks', s: 'wide', x: .6, y: .62, w: .56, r: .4, at: .55 }, { t: 'Venus flytraps', s: 'square', x: .56, y: .6, w: .3, r: .44, at: .57 }, { t: 'Snowflakes', s: 'square', x: .59, y: .62, w: .29, r: .42, at: .62 }, { t: 'Fractals', s: 'square', x: .6, y: .6, w: .36, r: .42, at: .62 }, { t: 'Diamonds', s: 'square', x: .48, y: .56, w: .33, r: .44, at: .565 },
];
let UP = -1, turn = 0;
const skyHTML = (/** @type {{ t: string, s: string, x: number, y: number, w: number, r: number, at: number }} */ s) => { return `<div class="sky-p" style="--x:${s.x};--y:${s.y};--w:${s.w};--r:${s.r};--at:${s.at};--ar:${s.s === 'wide' ? 2.126 : 1.05}">${cover(slugOf(s.t), /** @type {any} */ (s.s), '').replace(/ (src|srcset)="\/covers\//g, ' data-$1="/covers/')}</div>`; };
const show = (/** @type {Element | undefined} */ el) => el?.querySelectorAll('[data-src],[data-srcset]').forEach(x => ['srcset', 'src'].forEach(k => { const v = x.getAttribute(`data-${k}`); if (v) { x.removeAttribute(`data-${k}`); x.setAttribute(k, v); } }));
/** @param {number} i the one to bring up */
function sky(i) {
  const all = [...document.querySelectorAll('.sky-p')]; if (i < 0 || !all[i]) return; UP = i; show(all[i]); show(all[(i + 1) % all.length]);
  all.forEach((el, k) => el.classList.toggle('up', k === i));
  /* the picture opens its page, from where it can be seen: the rest of it is behind the globe */
  const { t } = SKY[i], f = FRONT.find(o => o.t === t), hit = $('.sky-hit'); hit.setAttribute('href', routeOf({ title: t, lens: 'encyclopedic', q: false, ctx: '', bridge: null })); Object.assign(hit.dataset, { way: t, fk: f.k, h: f.h });
}
/** what is pointed at, typed or picked is up there, if there is a picture of it; if not, the sky is dim meanwhile. null: nothing is @param {string | null} title */
export function skyFor(title) {
  const el = $('.sky'); if (!el || !UP_ONCE()) return; const i = SKY.findIndex(s => s.t === title); if (i >= 0 && i !== UP) sky(i); el.classList.toggle('dim', title !== null && i < 0);
}
/* once the heading has done naming them */
const UP_ONCE = () => UP >= 0 && !$('.lw[data-live]');
function skyOn() {
  const box = /** @type {HTMLTextAreaElement | null} */ ($('#seedIn')); if (!box) return;
  const busy = box.value.trim() || document.hidden || scrollY > innerHeight * .5 || $('.sky-hit:hover') || $('.globe-dot:hover') || $('.hero-cap a:hover');
  if (!busy) { sky((UP + 1) % SKY.length); lightBox('', null, SKY[UP].t); }
  turn = window.setTimeout(skyOn, busy ? 1500 : 12000);
}
function stopSky() { clearTimeout(turn); }
/** the heading names a topic, or '' when it has named them all @param {string} title */
export function tellFront(title) {
  if (frontNow() !== 'sky') return; if (title) { sky(SKY.findIndex(s => s.t === title)); return; }
  rest();
}
/* the globe comes round to the one that is up, and stays till the next */
function rest() { if (UP >= 0 && !$('#seedIn')?.value.trim()) { lightBox('', null, null); lightBox('', null, SKY[UP].t); } clearTimeout(turn); if (!reducedMotion()) turn = window.setTimeout(skyOn, 10500); }

/** where the globe is on this front page, or null for where it always was. `face`: how it is held to show a topic asked for;
    `sun`: where its light stands, and how far that leans after the pointer; `tilt`: how it is tipped, if not the usual way, and
    `yaw`: how it stands as a visit starts; `dawn`: the sun behind its edge: how wide its light lies along it, and how far it goes
    after what is lit @param {number} w @param {number} h @param {{ x: number, l: number, r: number, t: number, b: number }} box the composer
    @returns {{ R: number, cx: number, cy: number, face: { side: number, pitch: number }, sun?: number[], tilt?: number, yaw?: number, dawn?: { wide: number, after: number } } | null} */
export function globeSpot(w, h, box) {
  const front = frontNow(); if (!front || w < 1100) return null; const { x } = box;
  /* so held, a topic comes to rest `dx` to the side of the middle, `y` down the page */
  const face = (/** @type {number} */ R, /** @type {number} */ cy, /** @type {number} */ dx, /** @type {number} */ y) => { const up = cy - y, side = Math.asin(Math.min(.94, Math.min(dx, Math.sqrt(Math.max(0, R * R - up * up)) * .86) / R)); return { side, pitch: Math.asin(Math.min(1, up / (R * Math.cos(side)))) }; };
  /* so low only its crown shows, and that is bare: tipped back, its topics come over the horizon */
  const at = (/** @type {number} */ R, /** @type {number} */ top, /** @type {number} */ dx, /** @type {number} */ y) => ({ R, cx: x, cy: top + R, face: face(R, top + R, dx, y), sun: [0, .3], tilt: .85, yaw: .06 });
  if (front === 'light') return { ...at(w * 1.02, h * .6, w * .2, h * .76), dawn: { wide: w * .17, after: .2 } };
  if (front === 'crest') { const top = box.t + 3; return { ...at(w * .94, top, w * .22, h * .7), yaw: 3.76, dawn: { wide: (box.r - box.l) * .52, after: 0 } }; }
  if (front === 'still') return { ...at(w * 1.12, h * .68, 0, h * .8), dawn: { wide: w * .2, after: .2 } };
  if (front === 'sky') return { ...at(w * 1.02, h * .7, 0, h * .775), dawn: { wide: w * .2, after: 0 } };
  return at(w * .68, h * .6, w * .2, h * .76);
}
