/* ================= three candidate heroes for the front page (a prototype to choose from) =================
   `/?hero=a|b|c` shows one, `/?hero=now` today's; the choice holds for the tab, and a small switcher sits at the foot
   of the screen. Without it nothing here runs and the front page is as it was.
   a: read first. A paragraph of the encyclopedia is the headline, and every underline in it opens a page.
   b: one cover. A single cover, lit, with its hook as the headline and the composer on it.
   c: the map. The composer sits inside the front page's topics and the threads between them, and typing lights them. */
import { FRONT } from 'dorkhub:build';
import { capFirst } from '../shared/article.js';
import { cover } from '../shared/covers.js';
import { asksQuestion, routeOf, topicKey } from '../shared/world.js';
import { kattr } from './01-data.js';
import { $, $$, esc, reducedMotion } from './02-util.js';
import { ic } from './03-icons.js';
import { slugOfCard } from './13-landing.js';
import { tipAttrs } from './14-map-tips.js';

const NAMES = { now: 'Today', a: 'Read first', b: 'One cover', c: 'The map' };
/** which hero this tab is looking at: '' when the prototype isn't in play */
export function heroVariant() {
  const q = new URLSearchParams(location.search).get('hero');
  try { if (q && q in NAMES) sessionStorage.setItem('dh-hero', q); return sessionStorage.getItem('dh-hero') || ''; } catch (e) { return q && q in NAMES ? q : ''; }
}
const topic = t => FRONT.find(f => f.t === t);
const wayAttrs = f => `href="${esc(routeOf({ title: f.t, lens: 'encyclopedic', q: asksQuestion(f.t), ctx: '', bridge: null }))}" data-way="${esc(f.t)}" data-fk="${esc(f.k)}" data-h="${esc(f.h)}"`;

const told = f => `<b${kattr(f.k)}>${esc(f.t)}</b> ${esc(f.h)}`;

/* ---------- a: read first ----------
   Written by hand from the facts the front page already sources (lib/front.js). [words, topic] is a link */
const PARAS = [
  ['Time runs slow near a ', ['black hole', 'Black holes'], '. The metals that colour ', ['fireworks', 'Fireworks'], ' were forged in stars, and they glow the way an ', ['aurora', 'Northern lights'], ' does. Auroras ring ', ['Antarctica', 'Antarctica'], ' too, where rocks from the Moon turn up on the ice, kin to the ones ', ['Apollo 11', 'Apollo 11'], ' carried home.'],
  [['Octopuses', 'Octopuses'], ' think partly with their arms, sleep in two stages as we do when we ', ['dream', 'Dreams'], ', and some hunt beside fish on ', ['coral reefs', 'Coral reefs'], '. In the last ', ['ice age', 'Ice ages'], ' those seas stood 120 metres lower.'],
  ['Every telling of ', ['Atlantis', 'Atlantis'], ' goes back to Plato, and some think a ', ['volcano', 'Volcanoes'], ' inspired it. Another volcano buried ', ['Pompeii', 'Pompeii'], '. Others carried ', ['diamonds', 'Diamonds'], ' up from deep in the Earth, and their ash clouds can throw ', ['lightning', 'Lightning'], '.'],
];
let PARA = 0;
const HINT = 'Every underline is a page.';
function paraHTML() {
  let i = 0; const word = w => `<span class="ha-w" style="--i:${i++}">${w}</span>`;
  const words = s => s.split(/(\s+)/).map(w => (!w ? '' : /^\s+$/.test(w) ? ' ' : word(esc(w)))).join('');
  /* a link's words take their places in the count, and arrive together */
  const skip = s => { const at = i; i += s.split(' ').length; return at; };
  /* punctuation stays with the link before it, so a line never starts with it */
  const out = []; let tail = '';
  PARAS[PARA].forEach((seg, n) => {
    if (typeof seg === 'string') { out.push(words(n ? seg.slice(tail.length) : seg)); tail = ''; return; }
    const f = topic(seg[1]); if (!f) { out.push(words(seg[0])); return; }
    const next = PARAS[PARA][n + 1]; tail = typeof next === 'string' ? (/^[.,;:!?’]+/.exec(next) || [''])[0] : '';
    out.push(`<span class="ha-u"><a class="ha-l" style="--i:${skip(seg[0])}" ${wayAttrs(f)}${kattr(f.k)}>${esc(seg[0])}</a>${tail ? word(esc(tail)) : ''}</span>`);
  });
  return out.join('');
}
const htmlA = ({ composer, cont, status, intro }) => `<section class="hero ha${intro ? ' intro' : ''}" aria-labelledby="startH"><div class="ha-col"><h1 class="sr" id="startH" tabindex="-1">Learn about anything</h1><p class="ha-p${intro ? ' writing' : ''}" id="haP">${paraHTML()}</p><div class="ha-row rise" style="--i:1"><p class="ha-hint" id="haHint" aria-live="polite">${HINT}</p><button class="pr-shuf" type="button" data-hero="para"${tipAttrs('Another thread')}>${ic('shuffle')}</button></div>
    ${composer}
    <div class="ha-foot rise" style="--i:3">${cont}${status}</div></div>
</section>`;

/* ---------- b: one cover ---------- */
const covered = () => FRONT.filter(f => f.a);
let LEAD = 'Venus flytraps', SHELF = 0;
const artHTML = f => cover(slugOfCard(f.t), 'wide', '', { dark: true, now: true }) + cover(slugOfCard(f.t), 'wide', esc(f.a), { now: true });
const copyHTML = f => `<p class="hb-k"><span class="kind"${kattr(f.k)}>${esc(capFirst(f.k))}</span><span>${esc(f.t)}</span></p><h2 class="hb-h">${esc(f.h)}</h2><a class="hb-read" ${wayAttrs(f)}>Read the page ${ic('right')}</a>`;
const shelfHTML = () => { const all = covered(); return Array.from({ length: 6 }, (_, n) => all[(SHELF + n) % all.length]).map(f => `<button class="hb-th" type="button" data-hero="lead" data-t="${esc(f.t)}"${tipAttrs(f.t)} aria-pressed="${f.t === LEAD}"${kattr(f.k)}><img src="/covers/${slugOfCard(f.t)}-square-lit.webp" alt="" width="48" height="48" decoding="async"></button>`).join(''); };
function htmlB({ composer, cont, status, intro }) {
  const f = topic(LEAD) || covered()[0];
  return `<section class="hero hb${intro ? ' intro' : ''}" aria-labelledby="startH"><h1 class="sr" id="startH" tabindex="-1">Learn about anything</h1><div class="hb-stage wc wc-night rise" style="--i:0" data-card="${slugOfCard(f.t)}"${kattr(f.k)}><div class="wc-art hb-art">${artHTML(f)}</div><a class="hb-hit" ${wayAttrs(f)} tabindex="-1" aria-hidden="true"></a><div class="hb-copy">${copyHTML(f)}</div><div class="hb-ask">${composer}</div><div class="hb-shelf" role="group" aria-label="Other covers"><span class="hb-ths">${shelfHTML()}</span><button class="pr-shuf" type="button" data-hero="shelf"${tipAttrs('More covers')}>${ic('shuffle')}</button></div></div><div class="hb-foot rise" style="--i:2">${cont}${status}</div>
</section>`;
}
function lightUp(art) {
  const lit = $('.cv-lit', art); if (!lit) return;
  const on = () => setTimeout(() => art.classList.add('on'), 120);
  if (lit.complete) on(); else lit.addEventListener('load', on, { once: true });
}
function lead(t) {
  const f = topic(t), stage = $('.hb-stage'); if (!f || !stage || t === LEAD) return; LEAD = t;
  const art = $('.hb-art', stage); art.classList.remove('on'); art.innerHTML = artHTML(f); lightUp(art);
  stage.dataset.card = slugOfCard(f.t); stage.dataset.kind = f.k;
  $('.hb-copy', stage).innerHTML = copyHTML(f);
  $('.hb-hit', stage).outerHTML = `<a class="hb-hit" ${wayAttrs(f)} tabindex="-1" aria-hidden="true"></a>`;
  $$('.hb-th', stage).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.t === t)));
}

/* ---------- c: the map ---------- */
const htmlC = ({ composer, cont, status, intro, heading }) => `<section class="hero hc${intro ? ' intro' : ''}" aria-labelledby="startH"><div class="hc-stage" id="hcStage"><svg class="hc-lines" aria-hidden="true"></svg><div class="hc-core">
      ${heading}
      ${composer}
      <p class="hc-cap rise" style="--i:2" id="hcCap" aria-live="polite"></p><div class="hc-foot rise" style="--i:3">${cont}${status}</div></div><div class="hc-nodes" role="group" aria-label="Topics and their threads"></div></div>
</section>`;
const REST = 'Every dot is a page. Type, and the map answers.';
let MAP = null;
/* which topic takes which slot: swap pairs while it shortens the threads, counting one that crosses the clearing
   as far longer than it is */
function untangle(n, edges, slots, box) {
  const at = Array.from({ length: n }, (_, i) => i); const mine = Array.from({ length: n }, () => []);
  edges.forEach(([a, b]) => { mine[a].push(b); mine[b].push(a); });
  const crosses = (p, q) => { for (let s = 1; s < 8; s++) { const x = p.x + ((q.x - p.x) * s) / 8, y = p.y + ((q.y - p.y) * s) / 8; if (x > box.l && x < box.r && y > box.t && y < box.b) return true; } return false; };
  const cost = i => mine[i].reduce((sum, j) => { const p = slots[at[i]], q = slots[at[j]]; return sum + Math.hypot(q.x - p.x, q.y - p.y) + (crosses(p, q) ? 900 : 0); }, 0);
  for (let pass = 0; pass < 6; pass++) {
    let moved = false;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const before = cost(i) + cost(j); [at[i], at[j]] = [at[j], at[i]];
      if (cost(i) + cost(j) < before - 1) moved = true; else [at[i], at[j]] = [at[j], at[i]];
    }
    if (!moved) break;
  }
  return at;
}
/* a layout with a clearing for the composer: start on an oval in an order that keeps tied topics near each other, then
   let the labels push apart, the threads pull gently, and everything stay outside the clearing and inside the stage */
function arrange(items, edges, W, H, box) {
  const cx = (box.l + box.r) / 2, cy = (box.t + box.b) / 2; const n = items.length;
  const narrow = W < 700; const rows = Math.ceil(n / 2);
  const slots = items.map((o, i) => {
    if (narrow) return { x: W * (i % 2 ? .72 : .28) + ((i * .618) % 1 - .5) * 36, y: box.b + 22 + (Math.floor(i / 2) + (i % 2) * .5) * ((H - box.b - 40) / rows) };
    const a = (i / n) * Math.PI * 2 - Math.PI * .92, ring = i % 2 ? .97 : .74;
    return { x: cx + Math.cos(a) * (W / 2 - 80) * ring, y: cy + Math.sin(a) * (H / 2 - 24) * ring };
  });
  untangle(items.length, edges, slots, box).forEach((slot, i) => { items[i].x = slots[slot].x; items[i].y = slots[slot].y; });
  for (let it = 0; it < 420; it++) {
    const cool = 1 - it / 520;
    for (const [a, b] of edges) {
      const p = items[a], q = items[b]; const dx = q.x - p.x, dy = q.y - p.y; const d = Math.hypot(dx, dy) || 1; const want = narrow ? 110 : 190;
      const f = ((d - want) / d) * .006 * cool; p.x += dx * f; p.y += dy * f; q.x -= dx * f; q.y -= dy * f;
    }
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const p = items[i], q = items[j]; const dx = q.x - p.x, dy = q.y - p.y;
      const ox = (p.w + q.w) / 2 + (narrow ? 8 : 34) - Math.abs(dx), oy = (p.h + q.h) / 2 + (narrow ? 6 : 26) - Math.abs(dy);
      if (ox <= 0 || oy <= 0) continue;
      if (ox / 3 < oy) { const s = (dx < 0 ? -1 : 1) * ox * .22; p.x -= s; q.x += s; } else { const s = (dy < 0 ? -1 : 1) * oy * .3; p.y -= s; q.y += s; }
    }
    for (const o of items) {
      const l = box.l - o.w / 2 - 18, r = box.r + o.w / 2 + 18, t = box.t - o.h / 2 - 8, b = box.b + o.h / 2 + 8;
      if (o.x > l && o.x < r && o.y > t && o.y < b) {
        const out = [[o.x - l, l, 'x'], [r - o.x, r, 'x'], [o.y - t, t, 'y'], [b - o.y, b, 'y']].filter(([, v, k]) => (k === 'x' ? v > o.w / 2 && v < W - o.w / 2 : v > o.h / 2 && v < H - o.h / 2)).sort((m, k) => m[0] - k[0])[0];
        if (out) o[out[2]] += (out[1] - o[out[2]]) * .5;
      }
      o.x = Math.max(o.w / 2 + 4, Math.min(W - o.w / 2 - 4, o.x)); o.y = Math.max(o.h / 2 + 4, Math.min(H - o.h / 2 - 4, o.y));
    }
  }
}
function drawMap(threads, read, play) {
  const stage = $('#hcStage'); if (!stage) return;
  const W = stage.clientWidth, H = stage.clientHeight, narrow = W < 700;
  const deg = new Map(); threads.forEach(t => { deg.set(t.a, (deg.get(t.a) || 0) + 1); deg.set(t.b, (deg.get(t.b) || 0) + 1); });
  /* breadth first through the threads from the best-tied topic, so neighbours in the graph start as neighbours on the
     oval, and a phone's first 14 are one connected piece */
  const order = [], seen = new Set();
  for (const root of [...FRONT.map(f => f.t)].sort((x, y) => (deg.get(y) || 0) - (deg.get(x) || 0))) {
    if (seen.has(root)) continue; const q = [root]; seen.add(root);
    while (q.length) { const t = q.shift(); order.push(t); threads.forEach(e => { const o = e.a === t ? e.b : e.b === t ? e.a : ''; if (o && !seen.has(o)) { seen.add(o); q.push(o); } }); }
  }
  const names = order.filter(t => topic(t)).slice(0, narrow ? 14 : order.length);
  const host = $('.hc-nodes', stage);
  host.innerHTML = names.map((t, i) => { const f = topic(t); return `<a class="hc-n${read.has(topicKey(t)) ? ' read' : ''}" ${wayAttrs(f)}${kattr(f.k)} tabindex="${i ? -1 : 0}"><i></i><span>${esc(t)}</span></a>`; }).join('');
  const els = $$('.hc-n', host);
  const items = els.map((el, i) => ({ t: names[i], el, x: 0, y: 0, w: el.offsetWidth, h: el.offsetHeight }));
  const at = new Map(names.map((t, i) => [t, i]));
  const edges = threads.filter(e => at.has(e.a) && at.has(e.b)).map(e => [at.get(e.a), at.get(e.b), e.l]);
  const s = stage.getBoundingClientRect(), c = $('.hc-core', stage).getBoundingClientRect();
  arrange(items, edges, W, H, { l: c.left - s.left, r: c.right - s.left, t: c.top - s.top, b: c.bottom - s.top });
  items.forEach((o, i) => { o.el.style.transform = `translate(${(o.x - o.w / 2) | 0}px,${(o.y - o.h / 2) | 0}px)`; o.el.style.setProperty('--d', `${i * 14}ms`); });
  const svg = $('.hc-lines', stage);
  svg.innerHTML = edges.map(([a, b]) => { const p = items[a], q = items[b]; return `<line x1="${(p.x - p.w / 2 + 9) | 0}" y1="${p.y | 0}" x2="${(q.x - q.w / 2 + 9) | 0}" y2="${q.y | 0}" pathLength="1"/>`; }).join('');
  stage.classList.toggle('play', play && !reducedMotion()); stage.classList.add('drawn');
  MAP = { stage, items, edges, lines: $$('line', svg), at };
}
/* light a set of topics and the threads among them (or, for one, every thread it has) */
function lightTopics(ids) {
  if (!MAP) return; const { stage, items, edges, lines } = MAP;
  const on = new Set(ids), near = new Set(ids);
  lines.forEach((l, i) => { const [a, b] = edges[i]; const lit = ids.length === 1 ? on.has(a) || on.has(b) : on.has(a) && on.has(b); l.classList.toggle('on', lit); if (lit) { near.add(a); near.add(b); } });
  items.forEach((o, i) => { o.el.classList.toggle('on', on.has(i)); o.el.classList.toggle('near', !on.has(i) && near.has(i)); });
  stage.classList.toggle('focus', on.size > 0);
}
function capFor(i) {
  const cap = $('#hcCap'); if (!cap || !MAP) return;
  if (i == null) { cap.textContent = REST; return; }
  const f = topic(MAP.items[i].t);
  cap.innerHTML = told(f);
}
function typed(v) {
  if (!MAP) return; const q = topicKey(v);
  const hits = q.length < 2 ? [] : MAP.items.map((o, i) => [topicKey(o.t), i]).filter(([k]) => k.includes(q) || q.includes(k)).map(([, i]) => i);
  lightTopics(hits); capFor(hits.length === 1 ? hits[0] : null);
}
function step(e) {
  const d = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key], el = e.target.closest('.hc-n'); if (!d || !el || !MAP) return;
  e.preventDefault(); e.stopPropagation();
  const seq = [...MAP.items].sort((a, b) => a.y - b.y || a.x - b.x).map(o => o.el); const to = seq[(seq.indexOf(el) + d + seq.length) % seq.length];
  el.tabIndex = -1; to.tabIndex = 0; to.focus();
}

export const heroHTML = (v, parts) => ({ a: htmlA, b: htmlB, c: htmlC })[v]?.(parts) || '';

let STOP = [];
const listen = (el, ev, fn) => { el.addEventListener(ev, fn); STOP.push(() => el.removeEventListener(ev, fn)); };
/** @param {string} v @param {{ front: () => Promise<any>, read: Set<string>, intro: boolean }} o */
export function mountHero(v, { front, read, intro }) {
  stopHero(); if (!v) return;
  document.body.dataset.hero = v;
  const bar = document.createElement('nav'); bar.className = 'hero-switch'; bar.setAttribute('aria-label', 'Heroes');
  bar.innerHTML = Object.entries(NAMES).map(([k, n]) => `<a href="/?hero=${k}" data-hero-pick="${k}" data-tip="${n}" aria-current="${k === v}">${k === 'now' ? 'Now' : k.toUpperCase()}</a>`).join('');
  document.body.appendChild(bar); STOP.push(() => bar.remove());
  /* a full load, so each hero arrives as a first visit would see it */
  listen(bar, 'click', e => { const a = e.target.closest('a'); if (a) { e.preventDefault(); e.stopPropagation(); location.assign(a.getAttribute('href')); } });
  const hero = $('#view .hero'); if (!hero) return;
  listen(hero, 'click', e => {
    const b = e.target.closest('[data-hero]'); if (!b) return;
    if (b.dataset.hero === 'para') { PARA = (PARA + 1) % PARAS.length; const p = $('#haP'); p.classList.remove('writing'); void p.offsetWidth; p.innerHTML = paraHTML(); if (!reducedMotion()) p.classList.add('writing'); }
    else if (b.dataset.hero === 'lead') lead(b.dataset.t);
    else if (b.dataset.hero === 'shelf') { SHELF = (SHELF + 6) % covered().length; $('.hb-ths', hero).innerHTML = shelfHTML(); }
  });
  if (v === 'a') {
    const p = $('#haP');
    const tell = e => { const a = e.target.closest('.ha-l'), f = a && topic(a.dataset.way); if (f) $('#haHint').innerHTML = `<span>${told(f)}</span>`; };
    const hush = e => { if (e.target.closest('.ha-l')) $('#haHint').textContent = HINT; };
    listen(p, 'pointerover', tell); listen(p, 'focusin', tell); listen(p, 'pointerout', hush); listen(p, 'focusout', hush);
  }
  if (v === 'b') { lightUp($('.hb-art', hero)); const box = $('#seedIn'); if (box) box.placeholder = 'Or learn about anything…'; }
  if (v === 'c') {
    let width = 0, alive = true; STOP.push(() => { alive = false; MAP = null; });
    front().then(d => {
      if (!alive || !d) return;
      const draw = play => { width = innerWidth; drawMap(d.threads, read, play); const i = $('#seedIn'); capFor(null); if (i && i.value) typed(i.value); };
      document.fonts.ready.then(() => { if (alive) draw(intro); });
      let t = 0; listen(window, 'resize', () => { clearTimeout(t); t = setTimeout(() => { if (alive && innerWidth !== width) draw(false); }, 150); });
      const over = e => { const el = e.target.closest('.hc-n'); if (!el || !MAP) return; const i = MAP.items.findIndex(o => o.el === el); lightTopics([i]); capFor(i); };
      const out = e => { if (!e.target.closest('.hc-n') || (e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('.hc-n'))) return; typed($('#seedIn')?.value || ''); if (!($('#seedIn')?.value)) capFor(null); };
      const nodes = $('.hc-nodes', hero);
      listen(nodes, 'pointerover', over); listen(nodes, 'focusin', over); listen(nodes, 'pointerout', out); listen(nodes, 'focusout', out); listen(nodes, 'keydown', step);
      const box = $('#seedIn'); if (box) listen(box, 'input', () => typed(box.value));
    });
  }
}
export function stopHero() { STOP.splice(0).forEach(f => f()); delete document.body.dataset.hero; }
