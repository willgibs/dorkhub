/* ================= the foot of the front page, three ways: a trial =================
   ?foot= shows one, and the switch goes between them. Each is the same list of links (13-landing.js footHTML), set another way.
   The one that stays becomes the footer, and the rest of this file goes with the other two. */
import { EARLIER, FRONT, THREADS } from 'dorkhub:build';
import { asksQuestion, routeOf, topicKey } from '../shared/world.js';
import CSS_TEXT from '../foot.css';
import { kattr } from './01-data.js';
import { $, $$, esc, reducedMotion } from './02-util.js';
import { worldIndex } from './05-render.js';
import { comeNear, worldOn } from './13-globe-body.js';

const NAMES = { dusk: 'Dusk', threads: 'Threads', wall: 'Wall' }, KEY = 'dorkhub:foot', FIRST = 'dusk';
const clamp = (/** @type {number} */ x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const smooth = (/** @type {number} */ x) => { const s = clamp(x); return s * s * (3 - 2 * s); };
const INK = [.925, .925, .933];
const rgb = (/** @type {string} */ c) => { const x = /** @type {CanvasRenderingContext2D} */ (rgb.x ||= document.createElement('canvas').getContext('2d', { willReadFrequently: true })); x.fillStyle = '#000'; x.fillStyle = c; x.fillRect(0, 0, 1, 1); return [...x.getImageData(0, 0, 1, 1).data].slice(0, 3).map(v => v / 255); };
/** @type {any} */ rgb.x = null;

/* how the world is held, as three axes (13-globe.js held) */
const held = (/** @type {number} */ yaw, /** @type {number} */ pitch) => { const c = Math.cos(yaw), s = Math.sin(yaw), u = Math.cos(pitch), t = Math.sin(pitch); return [c, s * t, -s * u, 0, u, t, s, -c * t, c * u]; };

/* ---------- the world at the foot ----------
   The hero's own globe, drawn again while that one is out of sight: its edge, its lights, and the sun behind it. It is drawn once and
   then only faded, by the browser: its light comes up as the page comes to its end, and pointed at, a topic has it drawn again in its
   own colour on a second sheet that the first gives way to. */
function world(/** @type {HTMLElement} */ foot, /** @type {(w: number) => { h: number, ball: number[], hush: number[], said: number, yaw: number, pitch: number }} */ place) {
  const sky = document.createElement('div'); sky.className = 'lf-world'; sky.setAttribute('aria-hidden', 'true'); foot.prepend(sky);
  const sheets = [0, 1].map(() => sky.appendChild(document.createElement('canvas'))), still = reducedMotion(), FADE = 420;
  let front = 0, c = '', x = 0, was = '', busy = 0, wait = 0, box = /** @type {any} */ (null);
  const paint = (/** @type {HTMLCanvasElement} */ to) => {
    const { w, h, d, ball, hush, said, yaw, pitch } = box;
    if (!worldOn(to, w, h, d, { turn: held(yaw, pitch), ball, sun: [0, -.993, -.119], ink: INK, calm: [-9e3, -9e3, 1, 1], words: hush, said, spark: [0, 0, 0, 0], hue: [1, 1, 1, 90], wave: [0, 0], road: [-5, -5, 0, 0], tail: 0, come: 1, dawn: [...(c ? rgb(c) : INK), c ? 1 : .72], rise: [x, w * .2, 1] })) return;
    /* it goes into the dark at its two ends */
    const g = to.getContext('2d'), dim = g.createLinearGradient(0, 0, 0, to.height); [[0, 0], [.24, 1], [.78, 1], [1, 0]].forEach(([at, a]) => dim.addColorStop(at, `rgba(0,0,0,${a})`)); g.globalCompositeOperation = 'destination-in'; g.fillStyle = dim; g.fillRect(0, 0, to.width, to.height);
  };
  const turn = () => {
    wait = 0; const now = `${c} ${x | 0}`; if (!box || now === was) return; if (busy > performance.now()) { wait = setTimeout(turn, busy - performance.now() + 10); return; }
    was = now; front = 1 - front; paint(sheets[front]); busy = still ? 0 : performance.now() + FADE; sheets.forEach((s, i) => { s.style.opacity = i === front ? '1' : '0'; });
  };
  return {
    lay() { const w = foot.clientWidth, o = place(w); box = { w, d: Math.min(2, devicePixelRatio || 1), ...o }; sky.style.height = `${o.h}px`; paint(sheets[front]); sheets[front].style.opacity = '1'; was = `${c} ${x | 0}`; },
    /** @param {string} to a colour, or none @param {number} [from] where, from the middle */
    light(to, from) { c = to; x = to && from !== undefined ? from : 0; clearTimeout(wait); wait = setTimeout(turn, 70); },
    /** how far the page has come to its end */
    rise() { sky.style.opacity = still ? '' : (.08 + .92 * smooth(1.1 - (document.documentElement.scrollHeight - innerHeight - scrollY) / (innerHeight * .7))).toFixed(3); },
    stop() { clearTimeout(wait); sky.remove(); },
  };
}

/** @typedef {{ lay: () => void, stop?: () => void, scroll?: () => void, on?: (a: HTMLElement | null, e?: PointerEvent) => void }} Look */
/** @type {Record<string, (foot: HTMLElement) => Look>} */
const LOOKS = {
  /* the far side of the world: the names stand on it, column by column, down to its lit edge. Under that is the sky, and everything
     that isn't written yet */
  dusk(foot) {
    const ul = /** @type {HTMLElement} */ ($('.lf-more ul', foot)), nav = /** @type {HTMLElement} */ ($('.lf-more', foot));
    const ask = document.createElement('button'); ask.type = 'button'; ask.className = 'lf-ask'; ask.innerHTML = 'Anything else?<svg viewBox="0 0 26 10" aria-hidden="true"><path d="M1.5 8.5 13 2l11.5 6.5"/></svg>'; nav.after(ask);
    ask.addEventListener('click', () => { scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' }); /** @type {HTMLElement} */ ($('#seedIn')).focus({ preventScroll: true }); });
    let edge = 0, R = 1;
    const place = (/** @type {number} */ w) => { const h = foot.offsetHeight, up = h - edge; return { h, ball: [w / 2, up + R, R], hush: w < 1100 ? [w / 2, up + edge * .55, w * 1.4, edge * (w < 760 ? .7 : .8)] : [w / 2, up + edge * .74, w * .74, edge * .72], said: 1, yaw: .5, pitch: .85 }; };
    const W = world(foot, place);
    return {
      lay() {
        const w = foot.clientWidth, box = getComputedStyle(foot), pad = parseFloat(box.paddingLeft), items = $$('li', ul).filter(li => li.offsetParent), cols = w >= 1500 ? 7 : w >= 1100 ? 6 : w >= 760 ? 4 : 2, row = w >= 1100 ? Math.round(Math.max(33, w * .0191)) : 32;
        R = Math.max(w * 1.12, 760); const cell = (w - 2 * pad) / cols, sag = (/** @type {number} */ x) => R - Math.sqrt(R * R - x * x);
        /* how far down the edge has to be for every name to have a place above it */
        const room = (/** @type {number} */ D) => Array.from({ length: cols }, (_, c) => { const l = (c - cols / 2) * cell, far = Math.max(Math.abs(l), Math.abs(l + cell * .72)); return Math.max(0, Math.floor((D - sag(far)) / row)); });
        let D = row * 3; while (room(D).reduce((a, b) => a + b, 0) < items.length) D += 4;
        const rows = room(D); let c = 0, r = 0; for (const li of items) { while (r >= rows[c]) { c++; r = 0; } li.style.gridArea = `${++r}/${c + 1}`; }
        ul.style.gridTemplateColumns = `repeat(${cols},minmax(0,1fr))`; ul.style.gridAutoRows = `${row}px`; if (w >= 1100) ul.style.fontSize = `${(row * .47).toFixed(1)}px`; else ul.style.fontSize = '15.5px'; nav.style.height = `${ul.offsetTop - nav.offsetTop + D + 26}px`;
        edge = nav.offsetTop + nav.offsetHeight; W.rise(); W.lay();
      },
      scroll: () => W.rise(),
      on(a) { const li = a?.closest('li'), r = a?.getBoundingClientRect(); W.light(li ? getComputedStyle(li).getPropertyValue('--kc') : '', r ? (r.left + r.width / 2 - foot.clientWidth / 2) * .8 : 0); },
      stop() { W.stop(); ask.remove(); nav.style.height = ''; ul.removeAttribute('style'); $$('li', ul).forEach(li => li.removeAttribute('style')); },
    };
  },

  /* every topic on one line, and over it what ties each to the others: the globe's own threads, all of them at once. Pointed at, a topic
     lights where it leads */
  threads(foot) {
    const ul = /** @type {HTMLElement} */ ($('.lf-more ul', foot)), nav = /** @type {HTMLElement} */ ($('.lf-more', foot)), was = ul.innerHTML, wide = innerWidth >= 1100, read = worldIndex().read;
    if (wide) ul.innerHTML = [...FRONT, ...EARLIER].sort((a, b) => a.t.localeCompare(b.t)).map(d => `<li${read.has(topicKey(d.t)) ? ' class="read"' : ''}${kattr(d.k)}><a href="${esc(routeOf({ title: d.t, lens: 'encyclopedic', q: asksQuestion(d.t), ctx: '', bridge: null }))}" data-way="${esc(d.t)}">${esc(d.t)}</a></li>`).join('');
    const say = document.createElement('div'); say.className = 'lf-say'; say.setAttribute('aria-hidden', 'true'); nav.prepend(say);
    const items = $$('li', ul).filter(li => li.offsetParent), at = new Map(items.map((li, i) => [li.firstElementChild.dataset.way, i])), ties = THREADS.filter(e => at.has(e.a) && at.has(e.b)).map(e => ({ a: Math.min(at.get(e.a), at.get(e.b)), b: Math.max(at.get(e.a), at.get(e.b)) }));
    ul.insertAdjacentHTML('beforebegin', `<svg class="lf-ties" aria-hidden="true"><defs><linearGradient id="lfT" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ECECEE" stop-opacity=".62"/><stop offset="1" stop-color="#ECECEE" stop-opacity=".1"/></linearGradient></defs>${ties.map(() => '<path pathLength="1"/>').join('')}</svg>`);
    const svg = /** @type {any} */ (nav.querySelector('.lf-ties')), paths = [...svg.querySelectorAll('path')];
    const come = () => { const left = document.documentElement.scrollHeight - innerHeight - scrollY; svg.style.setProperty('--k', reducedMotion() ? '1' : clamp(1.15 - left / (innerHeight * .8), 0, 1).toFixed(3)); };
    return {
      lay() {
        const w = nav.clientWidth, g = svg.querySelector('linearGradient');
        if (wide) {
          const step = w / items.length, tall = Math.min(380, w * .23), long = Math.max(...ties.map(e => e.b - e.a)); ul.style.setProperty('--n', String(items.length));
          svg.setAttribute('width', w); svg.setAttribute('height', tall + 2); svg.setAttribute('viewBox', `0 0 ${w} ${tall + 2}`); g.setAttribute('x1', 0); g.setAttribute('x2', 0); g.setAttribute('y1', 0); g.setAttribute('y2', tall);
          ties.forEach((e, i) => { const x = (e.a + .5) * step, z = (e.b + .5) * step, rx = (z - x) / 2, ry = tall * ((e.b - e.a) / long) ** .82; paths[i].setAttribute('d', `M${x.toFixed(1)} ${tall + 1}A${rx.toFixed(1)} ${ry.toFixed(1)} 0 0 1 ${z.toFixed(1)} ${tall + 1}`); });
        } else {
          const h = ul.offsetHeight, row = h / items.length, x = Math.ceil(Math.max(...items.map(li => li.firstElementChild.offsetWidth))) + 10, room = w - x - 2, long = Math.max(...ties.map(e => e.b - e.a)); ul.style.width = `${x - 10}px`; svg.setAttribute('width', w); svg.setAttribute('height', h); svg.setAttribute('viewBox', `0 0 ${w} ${h}`); g.setAttribute('x1', x + room); g.setAttribute('x2', x); g.setAttribute('y1', 0); g.setAttribute('y2', 0);
          ties.forEach((e, i) => { const a = (e.a + .5) * row, b = (e.b + .5) * row; paths[i].setAttribute('d', `M${x} ${a.toFixed(1)}A${(room * ((e.b - e.a) / long) ** .7).toFixed(1)} ${((b - a) / 2).toFixed(1)} 0 0 1 ${x} ${b.toFixed(1)}`); });
        }
        come();
      },
      scroll: come,
      on(a) {
        const i = a ? at.get(a.dataset.way) : -1; nav.classList.toggle('lit', i >= 0); const near = new Set([i]);
        ties.forEach((e, k) => { const on = i >= 0 && (e.a === i || e.b === i); paths[k].classList.toggle('on', on); if (on) { near.add(e.a); near.add(e.b); } });
        items.forEach((li, k) => { li.classList.toggle('on', k === i); li.classList.toggle('tied', i >= 0 && k !== i && near.has(k)); });
        if (i < 0) return; const f = [...FRONT, ...EARLIER].find(x => x.t === a.dataset.way); svg.style.setProperty('--kc', getComputedStyle(items[i]).getPropertyValue('--kc')); say.innerHTML = `<b>${esc(f.t)}</b><p>${esc(f.h)}</p>`;
      },
      stop() { ul.innerHTML = was; ul.removeAttribute('style'); svg.remove(); say.remove(); nav.classList.remove('lit'); },
    };
  },

  /* one long line of everything, large, in the dark: a light goes down it as the page comes to its end, and follows the pointer */
  wall(foot) {
    const ul = /** @type {HTMLElement} */ ($('.lf-more ul', foot)), li = document.createElement('li'); li.className = 'lf-any'; li.innerHTML = '<button type="button">or anything else</button>'; ul.append(li);
    li.addEventListener('click', () => { scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' }); /** @type {HTMLElement} */ ($('#seedIn')).focus({ preventScroll: true }); });
    let held_ = false; const at = (/** @type {number} */ x, /** @type {number} */ y) => { ul.style.setProperty('--x', `${x.toFixed(0)}px`); ul.style.setProperty('--y', `${y.toFixed(0)}px`); };
    const fall = () => { if (held_) return; const r = ul.getBoundingClientRect(), left = document.documentElement.scrollHeight - innerHeight - scrollY, k = 1 - clamp(left / (innerHeight * .9)); at(r.width * (.12 + .5 * k), r.height * k); };
    const move = (/** @type {PointerEvent} */ e) => { if (e.pointerType === 'touch') return; held_ = true; const r = ul.getBoundingClientRect(); at(e.clientX - r.left, e.clientY - r.top); }, leave = () => { held_ = false; fall(); };
    ul.addEventListener('pointermove', move); ul.addEventListener('pointerleave', leave);
    /* where each row ends, so that the space left in it is shared as evenly as it can be (a wide screen's rows run from edge to edge) */
    const even = () => {
      $$('.lf-br', ul).forEach(x => x.remove()); if (innerWidth <= 760) return;
      const items = $$('li', ul).filter(x => x.offsetParent), wide = items.map(x => x.getBoundingClientRect().width), W = ul.clientWidth, least = parseFloat(getComputedStyle(ul).fontSize) * .5, n = items.length, cost = Array(n + 1).fill(Infinity), next = Array(n + 1).fill(n); cost[n] = 0;
      for (let i = n - 1; i >= 0; i--) for (let j = i + 1, sum = wide[i]; j <= n && sum + (j - i - 1) * least <= W; sum += wide[j++]) { const gap = j - i > 1 ? (W - sum) / (j - i - 1) : W, c = (j === n ? 0 : (gap - least) ** 2) + cost[j]; if (c < cost[i]) { cost[i] = c; next[i] = j; } }
      for (let i = next[0]; i < n; i = next[i]) { const br = document.createElement('li'); br.className = 'lf-br'; br.setAttribute('aria-hidden', 'true'); items[i].before(br); }
    };
    return { lay() { even(); fall(); }, scroll: fall, on(a) { const l = a?.closest('li'); ul.style.setProperty('--lit', l ? getComputedStyle(l).getPropertyValue('--kc') : '#F4F4F5'); }, stop() { li.remove(); $$('.lf-br', ul).forEach(x => x.remove()); ul.removeEventListener('pointermove', move); ul.removeEventListener('pointerleave', leave); ul.removeAttribute('style'); } };
  },
};

let NOW = /** @type {Look | null} */ (null), WANT = '';
/* how tall it came out is kept, so that the page is as long at once when it is come back to, and Back finds its place */
const lay = () => { NOW?.lay(); const f = /** @type {HTMLElement | null} */ ($('.land-foot[data-foot]')); if (f) document.documentElement.style.setProperty('--foot-h', `${f.offsetHeight}px`); };
async function wear(/** @type {string} */ name) {
  const foot = /** @type {HTMLElement | null} */ ($('.land-foot')); if (!foot) return;
  foot.style.minHeight = 'var(--foot-h,0px)'; NOW?.stop?.(); NOW = null; foot.dataset.foot = name; for (const b of $$('.foot-sw button')) b.setAttribute('aria-pressed', String(b.dataset.footTo === name));
  if (name === 'dusk') await comeNear(); await document.fonts.ready; if (!foot.isConnected || foot.dataset.foot !== name || NOW) return;
  NOW = LOOKS[name](foot); NOW.lay(); foot.style.minHeight = ''; lay(); foot.classList.add('set');
}

export function dressFoot() {
  const foot = /** @type {HTMLElement | null} */ ($('.land-foot')); if (!foot || foot.dataset.foot) return; NOW = null;
  if (!$('#footCss')) {
    const css = document.createElement('style'); css.id = 'footCss'; css.textContent = CSS_TEXT; document.head.append(css);
    let raf = 0; addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; if ($('.land-foot')) NOW?.scroll?.(); }); }, { passive: true });
    let w = innerWidth; new ResizeObserver(() => { if (innerWidth === w || !$('.land-foot')) return; const over = (w >= 1100) !== (innerWidth >= 1100); w = innerWidth; if (over && NOW) wear(WANT); else lay(); }).observe(document.documentElement);
    let kept = ''; try { kept = sessionStorage.getItem(KEY) || ''; } catch (e) { /* none */ }
    const asked = new URLSearchParams(location.search).get('foot') || kept; WANT = asked in NAMES ? asked : FIRST;
  }
  const links = $('.lf-more', foot), on = (/** @type {Event} */ e) => NOW?.on?.(/** @type {HTMLElement} */ (e.target).closest('a'));
  for (const t of ['pointerover', 'focusin']) links.addEventListener(t, on); for (const t of ['pointerleave', 'focusout']) links.addEventListener(t, () => NOW?.on?.(null));
  const sw = document.createElement('nav'); sw.className = 'foot-sw'; sw.setAttribute('aria-label', 'Footers to compare');
  sw.innerHTML = Object.entries(NAMES).map(([id, n]) => `<button type="button" data-foot-to="${id}">${n}</button>`).join(''); foot.after(sw);
  sw.addEventListener('click', e => { const to = /** @type {HTMLElement} */ (e.target).closest('button')?.dataset.footTo; if (!to) return; WANT = to; try { sessionStorage.setItem(KEY, to); } catch (x) { /* then the page holds it */ } wear(to).then(() => scrollTo(0, 1e6)); });
  const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); wear(WANT); } }, { rootMargin: '90% 0px' }); io.observe(foot);
}
