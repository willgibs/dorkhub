/* ================= the foot of the front page: dusk =================
   Will (2026-12-30): it brings the hero to its conclusion. The hero stands on the near side of the world; this is the far one. Every
   other page that is ready to read stands on it in columns, down to its lit edge, and under that is the sky, and everything that isn't
   written yet. The list is in the page already (13-landing.js footHTML); this sets it on the curve, and lights it. */
import { $, $$, reducedMotion } from './02-util.js';
import { held } from './13-globe.js';
import { comeNear, worldOn } from './13-globe-body.js';

const FADE = 420, INK = [.925, .925, .933];
const smooth = (/** @type {number} */ x) => { const s = Math.max(0, Math.min(1, x)); return s * s * (3 - 2 * s); };
const sum = (/** @type {number[]} */ all) => all.reduce((a, b) => a + b, 0);

/* The hero's own globe, drawn again while that one is out of sight: its edge, its lights, and the sun behind it. It is drawn once and
   then only faded, by the browser: its light comes up as the page comes to its end, and pointed at, a topic has it drawn again in its
   kind's colour on a second sheet, which the first gives way to */
function world(/** @type {HTMLElement} */ foot) {
  const sky = document.createElement('div'); sky.className = 'lf-world'; sky.setAttribute('aria-hidden', 'true'); foot.prepend(sky);
  const sheets = [0, 1].map(() => sky.appendChild(document.createElement('canvas'))), still = reducedMotion();
  let front = 0, c = '', x = 0, was = '', busy = 0, wait = 0, w = 0, h = 0, up = 0, R = 1, edge = 0;
  const paint = (/** @type {HTMLCanvasElement} */ to) => {
    const hue = c ? [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255) : INK, wide = w >= 1100;
    if (!worldOn(to, w, h, Math.min(2, devicePixelRatio || 1), {
      turn: held(.5, .85).flat(), ball: [w / 2, up + R, R], sun: [0, -.993, -.119], ink: INK, dawn: [...hue, c ? 1 : .72], rise: [x, w * .2, 1], come: 1, tail: 0,
      /* the ground is quiet behind the names */
      words: wide ? [w / 2, up + edge * .74, w * .74, edge * .72] : [w / 2, up + edge * .55, w * 1.4, edge * (w < 760 ? .7 : .8)], said: 1,
      calm: [-9e3, -9e3, 1, 1], spark: [0, 0, 0, 0], hue: [1, 1, 1, 90], wave: [0, 0], road: [-5, -5, 0, 0],
    })) return;
    /* it goes into the dark at its two ends */
    const g = /** @type {CanvasRenderingContext2D} */ (to.getContext('2d')), dim = g.createLinearGradient(0, 0, 0, to.height); [[0, 0], [.24, 1], [.78, 1], [1, 0]].forEach(([at, a]) => dim.addColorStop(at, `rgba(0,0,0,${a})`)); g.globalCompositeOperation = 'destination-in'; g.fillStyle = dim; g.fillRect(0, 0, to.width, to.height);
  };
  const turn = () => {
    const now = `${c} ${x | 0}`, left = busy - performance.now(); if (now === was) return; if (left > 0) { wait = window.setTimeout(turn, left + 10); return; }
    was = now; front = 1 - front; paint(sheets[front]); busy = still ? 0 : performance.now() + FADE; sheets.forEach((s, i) => { s.style.opacity = i === front ? '1' : '0'; });
  };
  return {
    /** as large as the foot now is, both sheets at once: the first time one is drawn takes a while, and nobody is waiting yet @param {number} e how far down it its edge is @param {number} r how round */
    lay(e, r) { w = foot.clientWidth; h = foot.offsetHeight; edge = e; R = r; up = h - e; sky.style.height = `${h}px`; sheets.forEach(paint); sheets[front].style.opacity = '1'; was = `${c} ${x | 0}`; },
    /** @param {string} [to] a colour, or none @param {number} [from] where, from the middle */
    light(to = '', from = 0) { c = to; x = from; clearTimeout(wait); wait = window.setTimeout(turn, 70); },
    /** how far the page has come to its end */
    rise() { sky.style.opacity = still ? '' : (.08 + .92 * smooth(1.1 - (document.documentElement.scrollHeight - innerHeight - scrollY) / (innerHeight * .7))).toFixed(3); },
  };
}

/* The names, column by column, on the curve. The columns are as wide as the longest name and go from one side of the page to the
   other, so its two halves mirror each other, and each goes as far down as the edge of the world lets it */
function set(/** @type {HTMLElement} */ foot, /** @type {ReturnType<typeof world>} */ sky) {
  const nav = /** @type {HTMLElement} */ ($('.lf-more', foot)), ul = /** @type {HTMLElement} */ ($('ul', nav)), items = $$('li', ul).filter(li => li.offsetParent);
  const w = foot.clientWidth, cols = w >= 1500 ? 7 : w >= 1100 ? 6 : w >= 760 ? 4 : 2, row = w >= 1100 ? Math.round(Math.max(33, w * .0191)) : 32, R = Math.max(w * 1.12, 760);
  ul.style.fontSize = w >= 1100 ? `${(row * .47).toFixed(1)}px` : '';
  const long = Math.ceil(Math.max(...items.map(li => li.firstElementChild.offsetWidth))), room = ul.clientWidth, step = (room - long) / (cols - 1);
  /* how much higher the edge is at a column's outer corner than in the middle, and so how many names it has a place for */
  const sag = Array.from({ length: cols }, (_, c) => { const x = Math.abs(c * step + long / 2 - room / 2) + long / 2; return R - Math.sqrt(R * R - x * x); });
  const places = (/** @type {number} */ D) => sag.map(s => Math.max(0, Math.floor((D - s) / row)));
  let D = row * 3; while (sum(places(D)) < items.length) D++;
  /* a place too many is given up where the names come closest to the edge, on the right of two alike */
  const own = places(D), left = (/** @type {number} */ c) => D - sag[c] - own[c] * row;
  for (let over = sum(own) - items.length; over > 0; over--) { let at = cols - 1; for (let c = at; c >= 0; c--) if (left(c) < left(at) - .01) at = c; own[at]--; }
  let c = 0, r = 0; for (const li of items) { while (r >= own[c]) { c++; r = 0; } li.style.gridArea = `${++r}/${c + 1}`; }
  ul.style.gridTemplateColumns = `repeat(${cols},${long}px)`; ul.style.gridAutoRows = `${row}px`; nav.style.height = `${ul.offsetTop - nav.offsetTop + D + 26}px`;
  foot.classList.add('set'); sky.lay(nav.offsetTop + nav.offsetHeight, R); sky.rise();
  /* how tall it came out is kept, so that the page is as long at once when it is come back to, and Back finds its place */
  document.documentElement.style.setProperty('--foot-h', `${foot.offsetHeight}px`);
}

/* the page is scrolled, and given other sizes, for as long as it is open: the foot it has at the time answers */
let NOW = /** @type {{ foot: HTMLElement, sky: ReturnType<typeof world> } | null} */ (null), FOLLOWS = false;
function follow() {
  if (FOLLOWS) return; FOLLOWS = true;
  let raf = 0; addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; if (NOW?.foot.isConnected) NOW.sky.rise(); }); }, { passive: true });
  let w = innerWidth; new ResizeObserver(() => { if (innerWidth === w) return; w = innerWidth; if (NOW?.foot.isConnected) set(NOW.foot, NOW.sky); }).observe(document.documentElement);
}

/** the front page's foot, set and lit shortly before it is reached */
export function dressFoot() {
  const foot = /** @type {HTMLElement | null} */ ($('.land-foot')); if (!foot) return; NOW = null; follow();
  $('.lf-ask', foot).addEventListener('click', () => { scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' }); $('#seedIn').focus({ preventScroll: true }); });
  const io = new IntersectionObserver(async es => {
    if (!es.some(e => e.isIntersecting)) return; io.disconnect(); await comeNear(); await document.fonts.ready; if (!foot.isConnected) return;
    const sky = world(foot), names = $('.lf-more', foot); set(foot, sky); NOW = { foot, sky };
    const on = (/** @type {Event} */ e) => { const a = /** @type {HTMLElement} */ (e.target).closest('a'); if (!a) return sky.light(); const r = a.getBoundingClientRect(); sky.light(getComputedStyle(a).getPropertyValue('--kc').trim(), (r.left + r.width / 2 - foot.clientWidth / 2) * .8); };
    for (const t of ['pointerover', 'focusin']) names.addEventListener(t, on);
    for (const t of ['pointerleave', 'focusout']) names.addEventListener(t, () => sky.light());
  }, { rootMargin: '90% 0px' }); io.observe(foot);
}
