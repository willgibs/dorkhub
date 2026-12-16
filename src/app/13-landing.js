/* ================= the front page: one composer to start from, and ways in below it =================
   Its job is to get a visitor into their first page. The suggestions under the composer and the cards
   below it lead into the front page's topics, chosen and drawn by hand (lib/front.js; the build puts the
   list in FRONT and the cards in /front.json). Each opens a page written ahead of time, or its placeholder
   until it is. Surprise me, and the doors a paused or used-up page offers, open only those, and the pages
   written before them (EARLIER): free and instant. */
import { EARLIER, FRONT } from 'dorkhub:build';
import { capFirst, clip } from '../shared/article.js';
import { asksQuestion, routeOf, topicKey } from '../shared/world.js';
import { localGraph, nodeKeyOf } from '../shared/graph.js';
import { EN_WIRE, enigma, enigmaWay, wired } from '../shared/enigma.js';
import { BAR, FOLD, TRAP, barField, filings, foldHand, foldLight, foldView, trapView } from '../shared/plates.js';
import { KIND_LABEL, LENSES, kattr, kindOf } from './01-data.js';
import { $, $$, afterMotion, auth, esc, isDark, pagesLeft, reducedMotion, store } from './02-util.js';
import { ic } from './03-icons.js';
import { DEAL, lampBoard, rethemeLamps } from './03-lamps.js';
import { CUR, curMove, inView, onMove, openTopic, pageOf, worldCount } from './04-pages.js';
import { worldIndex } from './05-render.js';
import { renderVoice, trialLine } from './09-start.js';
import { makeGraph, worldLabel } from './11-graph.js';
import { MINI_POS, oneClickAway, worldGraph } from './11-world.js';
import { tipAttrs } from './14-map-tips.js';
import { modelName, renderKeyBtn } from './15-keys.js';
import { VIEW } from './16-router.js';
export let DOORS;
/* Surprise me opens a page that isn't on screen: written ahead of time, so it's free and instant */
export function surprise() {
  const shown = new Set($$('.door[data-seed]').map(b => b.dataset.seed));
  const pool = DOORS.filter(d => !shown.has(d.t));
  /* the composer's lamps all come on: a page is asked for */
  $('#seedBox')?.classList.add('go');
  openTopic((pool[Math.floor(Math.random() * pool.length)] || DOORS[0]).t, { via: 'start' });
}
export const doorHTML = d => `<button class="door" type="button" data-seed="${esc(d.t)}" data-tip="${esc(d.h)}">${esc(d.t)}</button>`;
/* the page you were last on leads the suggestions, with a mark of its own: it reopens where you left off, and
   shuffling leaves it be */
const contHTML = p => `<a class="door door-cont" href="${esc(routeOf(p.req))}" data-goto="${esc(p.id)}"${kattr(p.kind)} data-tip="Continue where you left off"><span class="dc-mark" aria-hidden="true">${ic('play')}</span><span class="sr">Continue </span><span class="dc-t">${esc(clip(p.title, 34))}</span></a>`;
/* days turn over at the reader's own midnight */
const dayN = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
/* the suggestions: four of the planned topics, the same four all day, re-rolled as a set by shuffle; never the page
   Continue already offers */
function suggestions(n = 4, not = '') { const a = FRONT.filter(d => topicKey(d.t) !== topicKey(not)); let s = dayN(); for (let i = a.length - 1; i > 0; i--) { s = (s * 9301 + 49297) % 233280; const j = Math.floor(s / 233280 * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, n); }
/* the presets re-roll as a set: the shown ones step back quickly, the new ones rise in a beat apart, and none repeats */
export function shufflePresets() {
  const list = $('#presetList'); if (!list || list.dataset.busy) return;
  const shown = new Set($$('.door', list).map(b => b.dataset.seed)); const cont = (pageOf($('.door-cont')?.dataset.goto) || {}).title || '';
  const pool = FRONT.filter(d => !shown.has(d.t) && topicKey(d.t) !== topicKey(cont)).sort(() => Math.random() - .5).slice(0, shown.size || 4);
  const swap = () => { list.innerHTML = pool.map(doorHTML).join(''); $$('.door', list).forEach((b, i) => b.style.setProperty('--i', String(i))); list.classList.remove('out'); list.classList.add('in'); };
  if (reducedMotion()) { swap(); return; }
  list.dataset.busy = '1'; list.classList.remove('in'); list.classList.add('out');
  afterMotion(list, () => { swap(); afterMotion(list, () => { delete list.dataset.busy; }); });
}

/* ================= ways in: the cards, the map of threads, and a reader's world =================
   Each card is its own piece (lib/front.js): a drawing, edge to edge, that leads into one topic, with only its kind
   and its title, which links to the page (Will, 2026-10-16: the drawings are the point, and a visitor clicks in to
   find out what they show). Between the two groups of cards, a map of every planned topic and the threads that tie
   them, labelled when you point at one. A reader's own world takes the last slot. */
let FRONTD = null, FRONTP = null, THREADMAP = null, WORLDCARD = null; const THREAD_POS = new Map();
/* the cards' look comes with them: only the front page loads /front.css, so reading pages never carry it */
const frontCss = () => new Promise(done => { if ($('#frontCss')) { done(); return; } const l = document.createElement('link'); l.id = 'frontCss'; l.rel = 'stylesheet'; l.href = '/front.css'; l.onload = l.onerror = () => done(); document.head.appendChild(l); });
function loadFront() {
  FRONTP = FRONTP || Promise.all([fetch('/front.json').then(r => (r.ok ? r.json() : null)), frontCss()]).then(([j]) => (FRONTD = j && Array.isArray(j.cards) ? j : { cards: [], threads: [] }), () => { FRONTP = null; return null; });
  return FRONTP;
}
const slugOfCard = t => topicKey(t).replace(/[^a-z0-9]+/g, '-');
/* a card tells its story once a visit, on its turn (see stage); without motion every card shows finished */
const PLAYED = new Set(); let LIVE;
const motionOK = () => !reducedMotion() && typeof IntersectionObserver === 'function';
function wayHTML(c) {
  const href = routeOf({ title: c.t, lens: 'encyclopedic', q: asksQuestion(c.t), ctx: '', bridge: null });
  const slug = slugOfCard(c.t), live = LIVE.has(c.fx); const go = `href="${esc(href)}" data-way="${esc(c.t)}" data-fk="${esc(c.k)}" data-h="${esc(c.hook)}"`;
  /* every card opens its page from the arrow in its corner; one without controls of its own opens from anywhere on it */
  const open = live ? `<a class="wc-open" ${go}${tipAttrs('Open the page')}>${ic('arrow')}</a>` : `<span class="wc-open" aria-hidden="true">${ic('arrow')}</span>`;
  return `<article class="wc wc-${c.size}${c.tab ? ` wc-tab-${c.tab}` : ''}${c.night ? ' wc-night' : ''}${live ? ' wc-live' : ''}${motionOK() && !PLAYED.has(slug) ? ' armed' : ''}" data-card="${slug}"${kattr(c.k)}${c.fx ? ` data-fx="${c.fx}"` : ''}${c.beat ? ` data-beat="${c.beat}"` : ''}>
  <div class="wc-art">${c.art}</div>
  <div class="wc-cap"><p class="wc-kind"><span class="kind"${kattr(c.k)}>${esc(capFirst(c.k))}</span></p><h2 class="wc-t"><a ${go}>${esc(c.t)}</a></h2></div>
  ${c.more || ''}${c.credit ? `<p class="wc-cr">${esc(c.credit)}</p>` : ''}${open}
</article>`;
}
/* ================= a front-page topic's page opens with its card's drawing =================
   The drawing carries into the page it leads to and becomes the page's plate, above its title: clicked on the front
   page, the page transition moves it there; opened any other way, its place is kept from the first frame while the
   drawing loads, so nothing moves under the reader, and it tells its story once. Its controls and readings work as
   they do on the card. Questions and connecting pages are pages of their own, with no plate. */
const cardFor = p => { if (!p || p.req.bridge || p.req.q) return null; const k = topicKey(p.req.title); return FRONT.find(f => f.c && topicKey(f.t) === k) || null; };
function plateCardHTML(c, play) {
  return `<div class="wc wc-plate wc-${c.size}${c.night ? ' wc-night' : ''}${LIVE.has(c.fx) ? ' wc-live' : ''}${play ? ' armed' : ' seen'}" data-card="${slugOfCard(c.t)}"${kattr(c.k)}${c.fx ? ` data-fx="${c.fx}"` : ''}${c.beat ? ` data-beat="${c.beat}"` : ''}><div class="wc-art">${c.art}</div>${c.more || ''}${c.credit ? `<p class="wc-cr">${esc(c.credit)}</p>` : ''}</div>`;
}
/* the plate's place in the head: the card at its own shape, on a mat as wide as the column */
export function plateSlotHTML(p) {
  const f = cardFor(p); if (!f) return '';
  const c = FRONTD && FRONTD.cards.find(x => x.t === f.t);
  return `<div class="a-plate pl-${f.c}${f.n ? ' night' : ''}" data-plate="${esc(f.t)}">${c ? plateCardHTML(c, false) : `<div class="wc wc-plate wc-${f.c}${f.n ? ' wc-night' : ''}" aria-hidden="true"></div>`}</div>`;
}
/* a move runs both ways: Back from a card's page lands on its card, its title on the card's title (16-router.js),
   once the front page's cards are made (startLanding makes them first, so this settles after) */
export const frontShown = () => loadFront().then(() => {});
function cardOf(t) { const el = $(`#ways .wc[data-card="${slugOfCard(t)}"]`); return el ? { plate: el, hero: $('.wc-t a', el) } : null; }
/* ---------- a move runs both ways from the front page's other ways in ----------
   A page opened from the composer, a suggestion, the map of threads (a name on it, or the panel beside it) or the world
   card keeps that on the entry it left (04-pages.js go), so Back lands its title there: in the composer, on what was
   typed, which stays to change and send again; on the suggestion, or Continue once it has become that; on the topic's
   name on its map, the panel showing it again. Forward makes the same move out. Any other page, its card (16-router.js). */
const FROM = [['#seedBox', 'seed'], ['.door', 'door'], ['.th-body', 'panel'], ['#threads', 'threads'], ['.wc-world', 'world']];
/** @param {HTMLElement} el */
export const homeAt = el => { const f = el.isConnected && FROM.find(([s]) => el.closest(s)); return f ? { k: f[1] } : null; };
let AT = null, THPANEL = null;
/** @param {any} p the page coming home (land) or about to be left for @param {string} title @param {boolean} land */
export function homeEnd(p, title, land) {
  const u = p && routeOf(p.req), k = AT && AT.u === u ? AT.k : '', key = topicKey(title);
  if (k === 'seed') {
    const i = $('#seedIn'); if (!i || !inView(i) || topicKey(i.value) !== key) return null;
    const m = seedMirror(i.value); onMove(curMove(), 'finish', () => { m.remove(); i.style.color = ''; }); return { hero: m };
  }
  if (k === 'door') { const d = $$('#view .door').find(b => b.getAttribute('href') === u || topicKey(b.dataset.seed || '') === key); return d ? { hero: $('.dc-t', d) || d } : null; }
  if (k === 'world') return WORLDCARD ? { hero: WORLDCARD.lift(nodeKeyOf(p), { land }) } : null;
  if (k && THREADMAP) {
    const n = THREADMAP.graph.nodes.find(x => x.key === key); if (land && n && THPANEL) THPANEL(n);
    return { hero: (k === 'panel' && $('#threads .th-body')?.dataset.at === key && $('#threads .th-t')) || THREADMAP.lift(key, { land }) };
  }
  return cardOf(title);
}
export function stopPlate() { FX_STOP.splice(0).forEach(f => f()); }
export function mountPlate(p) {
  const slot = $('.a-plate'); if (!slot || slot.dataset.mounted) return; slot.dataset.mounted = '1';
  const wire = el => {
    if (el.dataset.fx === 'flytrap') flytrapFx(el); else if (el.dataset.fx === 'enigma') enigmaFx(el); else if (el.dataset.fx === 'origami') origamiFx(el); else if (el.dataset.fx === 'magnets') magnetsFx(el);
    if ($('[data-read]', el)) readoutFx(el);
  };
  const ready = $('.wc[data-card]', slot); if (ready) { wire(ready); return; }
  loadFront().then(() => {
    const c = FRONTD && FRONTD.cards.find(x => x.t === slot.dataset.plate);
    if (CUR !== p.id || !slot.isConnected) return; if (!c) { slot.remove(); return; }
    const slug = slugOfCard(c.t), play = motionOK() && !PLAYED.has(slug);
    slot.innerHTML = plateCardHTML(c, play); const el = $('.wc', slot); wire(el);
    if (play) setTimeout(() => { if (!el.isConnected) return; el.classList.add('seen'); PLAYED.add(slug); beatFx(el); }, 450);
  });
}
/* the cards need no heading: they say what they are (Will, 2026-10-17) */
const frontShellHTML = () => `<section class="ways" id="ways" aria-label="Ways in">
  <div class="bento" id="bentoA"></div>
  <div class="threads" id="threads"></div>
  <div class="bento" id="bentoB"></div>
</section>`;
function renderFront() {
  const A = $('#bentoA'), B = $('#bentoB'); if (!A || !B || !FRONTD) return;
  if (!FRONTD.cards.length) { $('#ways').hidden = true; return; }
  const cards = FRONTD.cards; const cut = cards.findIndex(c => c.t === 'Fireworks'); const split = cut > 0 ? cut : Math.ceil(cards.length / 2);
  /* a reader's world takes the last card's place, at its size */
  const mine = worldCount() > 0; const last = cards[cards.length - 1]; const later = cards.slice(split).filter(c => !(mine && c === last));
  A.innerHTML = cards.slice(0, split).map(c => wayHTML(c)).join('');
  B.innerHTML = later.map(c => wayHTML(c)).join('') + (mine ? worldCardHTML(last) : '');
  renderThreads(); if (mine) mountWorldCard(); startFx();
}
/* the map of threads: every planned topic, and why each one leads to the next */
function renderThreads() {
  const el = $('#threads'); if (!el) return;
  el.innerHTML = `<div class="th-side"><h2 class="th-h">Pull a thread</h2><div class="th-body"><p class="th-p">Every topic here is tied to others. Point at one to see why.</p><p class="th-stats"><b>${FRONT.length}</b> topics · <b>${FRONTD.threads.length}</b> threads</p></div></div><div class="th-stage" id="threadStage"></div>`;
  /* the topic you point at, and every thread it has, beside the map (it stays until you point at another) */
  const body = $('.th-body', el);
  const panel = n => {
    if (!n || body.dataset.at === n.key) return; body.dataset.at = n.key;
    const mine = FRONTD.threads.filter(t => t.a === n.title || t.b === n.title);
    const href = routeOf({ title: n.title, lens: 'encyclopedic', q: asksQuestion(n.title), ctx: '', bridge: null });
    body.innerHTML = `<p class="th-k"><span class="kind"${kattr(n.kind)}>${esc(capFirst(n.kind))}</span><span>${mine.length} thread${mine.length === 1 ? '' : 's'}</span></p><h3 class="th-t">${esc(n.title)}</h3><p class="th-p">${esc(n.hook)}</p><ul class="th-list">${mine.map(t => `<li><b>${esc(t.a === n.title ? t.b : t.a)}</b><span>${esc(t.l)}</span></li>`).join('')}</ul><a class="wc-go" href="${esc(href)}" data-way="${esc(n.title)}" data-fk="${esc(n.kind)}" data-h="${esc(n.hook)}">Open the page ${ic('right')}</a>`;
  }; THPANEL = panel;
  const nodes = FRONT.map(f => ({ key: topicKey(f.t), pid: '', title: f.t, kind: f.k, read: true, saved: 0, first: 0, last: 0, hook: f.h, count: 0, deg: 0, cur: false, x: 0, y: 0, vx: 0, vy: 0, fx: null, fy: null }));
  const at = new Map(nodes.map((n, i) => [n.title, i])); const edges = [];
  for (const th of FRONTD.threads) { const a = at.get(th.a), b = at.get(th.b); if (a == null || b == null) continue; edges.push({ a, b, move: false, unread: false, len: 96, label: th.l }); nodes[a].deg++; nodes[b].deg++; }
  if (THREADMAP) THREADMAP.destroy();
  /* the map traces in on its turn among the cards, once a visit */
  const hold = motionOK() && !PLAYED.has('threads'); el.classList.toggle('armed', hold); el.dataset.beat = '1300';
  THREADMAP = makeGraph($('#threadStage'), {
    still: true, hold, positions: THREAD_POS, panel, open: (n, src) => openTopic(n.title, { via: 'start', src, hint: { gloss: n.hook, kind: n.kind } }),
    label: g => `A map of the front page's ${g.nodes.length} topics and the ${g.edges.length} threads between them. Arrow keys move between topics, Enter opens one.`,
    speak: n => `${n.title}, ${n.kind}, ${n.deg} thread${n.deg === 1 ? '' : 's'}`,
  });
  THREADMAP.setData({ nodes, edges });
}
/* a reader's world, in the last slot: the neighbourhood of the last page read, edge to edge, and how far it reaches */
function worldCardHTML(slot) {
  const n = worldCount();
  return `<article class="wc wc-${slot.size}${slot.tab ? ` wc-tab-${slot.tab}` : ''} wc-world wc-live"><div class="wc-art"><div class="ww-stage" id="worldStage"></div></div><div class="wc-cap"><p class="wc-kind"><span class="ww-you">You</span></p><h2 class="wc-t"><a href="/world">Your world</a></h2></div><p class="ww-stats"><b>${n}</b> topic${n === 1 ? '' : 's'} read · <b>${oneClickAway()}</b> one click away</p><a class="wc-open" href="/world"${tipAttrs('Open Your world')}>${ic('arrow')}</a></article>`;
}
function mountWorldCard() {
  const host = $('#worldStage'); if (!host) return; if (WORLDCARD) WORLDCARD.destroy();
  const full = worldGraph(); const last = pageOf(store.current);
  const start = last && (last.status === 'done' || last.status === 'partial') ? nodeKeyOf(last) : (full.nodes.find(n => n.read) || {}).key || '';
  WORLDCARD = makeGraph(host, { mini: true, still: true, positions: MINI_POS, label: g => worldLabel(g, 'Your world around your last page') });
  WORLDCARD.setData(start ? localGraph(full, start, 24, 6) : { nodes: [], edges: [] }, { center: start });
}
/* ---------- one card at a time ----------
   Will (2026-10-16): when everything moves at once, nothing is seen. So a card tells its story (its entrance) once a
   visit, and only when it is mostly in view, the page has stopped being flung, and no other card is telling one. The
   rest wait, still, in their first frames, and go in reading order: a screenful reached in one fling plays left to
   right, top to bottom, each card starting as the one before it settles. The map of threads takes its turn too. Without motion every card
   simply shows finished, and the cards' controls and readings work either way. */
let STAGE = null; const FX_STOP = [];
function startFx() {
  stopStage(); FX_STOP.splice(0).forEach(f => f());
  const cards = $$('#ways .wc');
  $$('.wc[data-fx="flytrap"]').forEach(flytrapFx); $$('.wc[data-fx="enigma"]').forEach(enigmaFx); $$('.wc[data-fx="origami"]').forEach(origamiFx); $$('.wc[data-fx="magnets"]').forEach(magnetsFx);
  cards.forEach(el => { if ($('[data-read]', el)) readoutFx(el); });
  if (!motionOK()) { cards.forEach(el => el.classList.add('seen')); if (THREADMAP) THREADMAP.play(); return; }
  cards.forEach(el => { if (!el.classList.contains('armed')) el.classList.add('seen'); });
  const map = $('#threads.armed');
  stage([...cards.filter(el => el.classList.contains('armed')), ...(map ? [map] : [])]);
}
/* what a card does as its story starts, beyond what its stylesheet plays */
const FX_PLAY = new WeakMap();
function beatFx(el) {
  const n = $('[data-fx="odometer"]', el); if (n && !n.dataset.done) odometer(n);
  if (el.dataset.fx === 'enigma') enigmaDemo(el);
  const play = FX_PLAY.get(el); if (play) play();
}
/* the stage: the cards still waiting, played one at a time. A card counts as in view once 60% of it (or of the
   screen, for one taller than the screen) shows, and is ready once it has stayed in view for a moment, so one a
   fling only carries past never starts; a scroll faster than about 1.4 px/ms is a fling, and nothing starts until it
   has been still for a moment. A card scrolled away mid-story ends its turn: the eye has moved on, to the next. */
const DWELL = 150;
function stage(waiting) {
  const S = { left: new Set(waiting), since: new Map(), cur: null, busy: 0, fling: 0, raf: 0, wait: 0, ready: false, y: scrollY, t: performance.now(), io: null, stop: () => {} };
  STAGE = S;
  const shown = el => { const r = el.getBoundingClientRect(), h = innerHeight; return Math.max(0, Math.min(r.bottom, h) - Math.max(r.top, 0)) / Math.min(r.height, h); };
  const done = () => { clearTimeout(S.busy); S.busy = 0; if (S.cur) S.cur.classList.remove('playing'); S.cur = null; };
  const next = () => {
    if (STAGE !== S) return;
    const t = performance.now();
    if (S.cur && shown(S.cur) < .25) done();
    S.left.forEach(el => { if (shown(el) < .6) S.since.delete(el); else if (!S.since.has(el)) S.since.set(el, t); });
    if (S.busy || S.fling || !S.ready) return;
    const now = [...S.since].filter(([, t0]) => t - t0 >= DWELL).map(([el]) => ({ el, r: el.getBoundingClientRect() })).sort((a, b) => (Math.abs(a.r.top - b.r.top) > 48 ? a.r.top - b.r.top : a.r.left - b.r.left));
    if (!now.length) { if (S.since.size) { clearTimeout(S.wait); S.wait = setTimeout(soon, Math.min(...S.since.values()) + DWELL - t); } return; }
    const { el } = now[0]; S.left.delete(el); S.since.delete(el); S.io.unobserve(el);
    S.cur = el; el.classList.add('seen', 'playing'); PLAYED.add(el.dataset.card || el.id);
    if (el.id === 'threads') { if (THREADMAP) THREADMAP.play(); } else beatFx(el);
    /* the next one starts as this one settles: one card leads at a time, and the eye moves on with it */
    S.busy = setTimeout(() => { done(); next(); }, Math.max(600, (Number(el.dataset.beat) || 1200) * .7));
  };
  const soon = () => { if (!S.raf) S.raf = requestAnimationFrame(() => { S.raf = 0; next(); }); };
  const onScroll = () => {
    const t = performance.now(), v = Math.abs(scrollY - S.y) / Math.max(8, t - S.t); S.y = scrollY; S.t = t;
    if (v > 1.4 || S.fling) { clearTimeout(S.fling); S.fling = setTimeout(() => { S.fling = 0; soon(); }, 180); } else soon();
  };
  S.io = new IntersectionObserver(soon, { threshold: [0, .3, .6, .9] }); S.left.forEach(el => S.io.observe(el));
  addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', soon);
  /* the first story waits for the composer to finish rising */
  const go = setTimeout(() => { S.ready = true; soon(); }, 700);
  S.stop = () => { clearTimeout(S.busy); clearTimeout(S.fling); clearTimeout(S.wait); clearTimeout(go); cancelAnimationFrame(S.raf); S.io.disconnect(); removeEventListener('scroll', onScroll); removeEventListener('resize', soon); $$('#ways .playing').forEach(el => el.classList.remove('playing')); };
}
function stopStage() { if (STAGE) { STAGE.stop(); STAGE = null; } }
/* a drawing answers the pointer: whatever part carries a reading (data-read) is named in a small label beside the
   pointer. The card's link lies over the drawing, so the parts are found by position rather than by events of their
   own; touch has no pointer to follow, so the drawings say what they must without it */
function readoutFx(card) {
  if (card.dataset.reads) return; card.dataset.reads = '1';
  const out = document.createElement('p'); out.className = 'wc-read'; out.setAttribute('aria-hidden', 'true'); card.appendChild(out);
  let on = null;
  const show = (hit, x, y) => {
    if (hit !== on) { if (on) on.classList.remove('on'); on = hit; if (on) { on.classList.add('on'); out.textContent = on.dataset.read; } card.classList.toggle('reading', !!on); }
    if (!on) return;
    const r = card.getBoundingClientRect(), w = out.offsetWidth, h = out.offsetHeight;
    const left = Math.min(Math.max(8, x - r.left + 14), r.width - w - 8), top = y - r.top + 18 + h > r.height - 8 ? y - r.top - h - 12 : y - r.top + 18;
    out.style.transform = `translate(${Math.round(left)}px,${Math.round(top)}px)`;
  };
  card.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; show(/** @type {HTMLElement[]} */ (document.elementsFromPoint(e.clientX, e.clientY)).find(el => el.dataset && el.dataset.read && card.contains(el)) || null, e.clientX, e.clientY); });
  card.addEventListener('pointerleave', () => show(null, 0, 0));
}
/* Origami: the sheet moves as Miura's fold does, in one motion. Waiting its turn, it lies folded to a packet; on its
   turn it pulls open to rest; after that the pointer, or a thumb dragged across the card, takes its free corner along
   the way that corner goes, from packet to open sheet, and the whole sheet follows; let go, it settles back to rest.
   With the keyboard its corner is a slider: the arrows pull, and moving on lets go. Drawn on a canvas: the light on
   its four kinds of face is worked out for the fold as it stands (foldLight) and laid on every face of that kind */
function origamiFx(card) {
  const cv = $('.fd-cv', card), slide = $('.fd-pull', card); if (!cv || !slide || cv.dataset.wired) return; cv.dataset.wired = '1';
  const ctx = cv.getContext('2d'), N = 20, lit = document.createElement('canvas'), low = document.createElement('canvas'); lit.width = N * 4; lit.height = N; const sx = low.getContext('2d'), lx = lit.getContext('2d'), px = lx.createImageData(N * 4, N);
  let th = card.classList.contains('armed') && !card.classList.contains('seen') ? FOLD.shut : FOLD.rest, aim = th, raf = 0, tween = null, drag = null, from = null, dragged = 0;
  let v = /** @type {'w' | 'n'} */ ('w'), k = 1, ox = 0, oy = 0, d = 1, way = [], dark = false, ink = '', table = '';
  const size = () => {
    const r = card.getBoundingClientRect(), st = getComputedStyle(card); if (!r.width) return; dark = isDark(); ink = st.getPropertyValue('--ink'); table = st.getPropertyValue('--fd-table');
    v = $('.vz-n', card).getClientRects().length ? 'n' : 'w'; way = []; const C = FOLD.cams[v];
    d = Math.min(3, devicePixelRatio || 1); cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); low.width = Math.ceil(r.width); low.height = Math.ceil(r.height);
    k = Math.min(r.width / C.W, r.height / C.H); ox = (r.width - C.W * k) / 2; oy = (r.height - C.H * k) / 2; draw();
  };
  const trace = (c, pts, close) => { pts.forEach(([x, y], i) => { if (i) c.lineTo(x, y); else c.moveTo(x, y); }); if (close) c.closePath(); };
  const draw = () => {
    const faces = foldView(th, v), light = foldLight(th, N), C = FOLD.cams[v];
    /* paper takes the window's light and the room's: by day a bright room, at night a lamp and little else */
    const sun = dark ? [1, .95, .86] : [.78, .765, .74], back = [1, .95, .87], room = dark ? [.07, .075, .1] : [.42, .43, .46], tone = [0, 1, 2].map(c => e => 255 * Math.sqrt(Math.min(1, (light[e] + light[e + 1] * back[c]) * sun[c] + (light[e + 2] * .6 + .4) * room[c])));
    const mean = [0, 1, 2, 3].map(() => [0, 0, 0]);
    for (let o = 0; o < 4; o++) for (let b = 0; b < N; b++) for (let a = 0; a < N; a++) { const e = (o * N * N + b * N + a) * 3, q = (b * N * 4 + o * N + a) * 4; for (let c = 0; c < 3; c++) { const t = tone[c](e); px.data[q + c] = t; mean[o][c] += t / N / N; } px.data[q + 3] = 255; }
    lx.putImageData(px, 0, 0);
    /* its shadow on the table, every face's, sharp near the paper and soft further off: cast from well off the canvas, and
       at fewer points than the paper, since it is soft */
    sx.setTransform(1, 0, 0, 1, 0, 0); sx.clearRect(0, 0, low.width, low.height); sx.setTransform(k, 0, 0, k, ox - 4000, oy); sx.shadowOffsetX = 4000; sx.beginPath();
    /* all wound one way, so where two overlap they add up instead of cancelling out */
    for (const { shade: [A, B, E, F] } of faces) trace(sx, (B[0] - A[0]) * (F[1] - A[1]) > (B[1] - A[1]) * (F[0] - A[0]) ? [A, B, E, F] : [F, E, B, A], true);
    for (const [blur, shade] of dark ? [[3, 'rgba(0,0,0,.6)'], [14, 'rgba(0,0,0,.6)']] : [[2, 'rgba(58,64,88,.2)'], [12, 'rgba(58,64,88,.26)']]) { sx.shadowColor = String(shade); sx.shadowBlur = Number(blur) * k; sx.fill(); }
    const base = () => ctx.setTransform(d * k, 0, 0, d * k, d * ox, d * oy);
    ctx.setTransform(d, 0, 0, d, 0, 0); ctx.clearRect(0, 0, low.width, low.height); ctx.drawImage(low, 0, 0); base(); ctx.lineJoin = ctx.lineCap = 'round';
    /* a crease is a little round, so along a ridge some of it always faces the window */
    const crease = `rgb(${[0, 1, 2].map(c => Math.round(255 * Math.sqrt(Math.min(1, FOLD.light[2] * 1.3 * sun[c] + room[c]))))})`;
    for (const { o, q } of faces) {
      /* the face in its own tone first, a hair wider, so no table shows between two faces; then its light */
      ctx.fillStyle = ctx.strokeStyle = `rgb(${mean[o].map(Math.round)})`; ctx.lineWidth = .7; ctx.beginPath(); trace(ctx, q, true); ctx.fill(); ctx.stroke();
      const n = N - 1, [A, B, E, D] = q; ctx.transform((B[0] - A[0]) / n, (B[1] - A[1]) / n, (D[0] - A[0]) / n, (D[1] - A[1]) / n, A[0], A[1]); ctx.drawImage(lit, o * N + .5, .5, n, n, 0, 0, n, n); base();
      if (!(o & 1)) { ctx.strokeStyle = crease; ctx.lineWidth = .9; ctx.beginPath(); trace(ctx, [D, E]); ctx.stroke(); }
    }
    /* its free corner */
    const [x, y] = foldHand(th, v); ctx.beginPath(); ctx.arc(x, y, 6 / k, 0, 7); ctx.fillStyle = table; ctx.fill(); ctx.lineWidth = 1.3 / k; ctx.strokeStyle = ink; ctx.stroke();
    slide.style.transform = `translate(${ox + x * k}px,${oy + y * k}px)`;
  };
  const loop = now => {
    raf = 0;
    if (tween) { const t = Math.min(1, (now - tween.t0) / tween.ms), e = 1 - Math.pow(1 - t, 3); th = tween.from + (tween.to - tween.from) * e; if (t >= 1) { tween = null; aim = th; } }
    else th += (aim - th) * .16;
    draw(); if (tween || Math.abs(aim - th) > .002) raf = requestAnimationFrame(loop);
  };
  const go = () => { if (!raf) raf = requestAnimationFrame(loop); };
  size();
  FX_PLAY.set(card, () => { tween = { from: th, to: FOLD.rest, t0: performance.now(), ms: 1400 }; go(); });
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(size) : null; if (ro) ro.observe(card);
  const mo = new MutationObserver(size); mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  const mq = matchMedia('(prefers-color-scheme: dark)'); mq.addEventListener('change', size);
  FX_STOP.push(() => { if (ro) ro.disconnect(); mo.disconnect(); mq.removeEventListener('change', size); if (raf) cancelAnimationFrame(raf); raf = 0; });
  /* the corner goes to the point of its way nearest the pointer: its way, as the corner's place at some fifty openings */
  const STEPS = 48;
  const pull = e => {
    const r = card.getBoundingClientRect(), qx = (e.clientX - r.left - ox) / k, qy = (e.clientY - r.top - oy) / k; let at = 0, near = Infinity;
    if (!way.length) way = Array.from({ length: STEPS + 1 }, (_, i) => foldHand(FOLD.shut + (FOLD.open - FOLD.shut) * i / STEPS, v));
    for (let i = 0; i < STEPS; i++) {
      const [ax, ay] = way[i], dx = way[i + 1][0] - ax, dy = way[i + 1][1] - ay, t = Math.min(1, Math.max(0, ((qx - ax) * dx + (qy - ay) * dy) / (dx * dx + dy * dy || 1))), n = Math.hypot(qx - ax - dx * t, qy - ay - dy * t);
      if (n < near) { near = n; at = (i + t) / STEPS; }
    }
    tween = null; aim = FOLD.shut + (FOLD.open - FOLD.shut) * at; go();
  };
  const rest = () => { if (tween) return; aim = FOLD.rest; go(); };
  card.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') { drag = e.pointerId; from = [e.clientX, e.clientY]; } });
  card.addEventListener('pointermove', e => {
    if (!card.classList.contains('seen') || reducedMotion() || (e.pointerType !== 'mouse' && e.pointerId !== drag)) return;
    /* a thumb that only taps opens the page; one that travels pulls the sheet */
    if (from && Math.hypot(e.clientX - from[0], e.clientY - from[1]) < 8) return;
    if (from) { from = null; dragged = 1; }
    pull(e);
  });
  card.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') rest(); });
  for (const up of ['pointerup', 'pointercancel']) card.addEventListener(up, e => { if (e.pointerId !== drag) return; drag = from = null; rest(); });
  /* letting go after a pull is not a tap on the card */
  card.addEventListener('click', e => { if (!dragged) return; dragged = 0; e.preventDefault(); e.stopPropagation(); }, true);
  card.addEventListener('pointerdown', () => { dragged = 0; }, true);
  /* the keyboard's way to pull: how far open, in hundredths. Without motion the sheet is simply there */
  const span = FOLD.open - FOLD.shut, say = () => { slide.value = String(Math.round((aim - FOLD.shut) / span * 100)); slide.setAttribute('aria-valuetext', `${slide.value}% open`); };
  const to = a => { tween = null; aim = a; say(); if (reducedMotion()) { th = aim; draw(); } else go(); };
  aim = FOLD.rest; say(); aim = th;
  slide.addEventListener('input', () => to(FOLD.shut + span * Number(slide.value) / 100));
  slide.addEventListener('blur', () => to(FOLD.rest));
}
/* Magnets: about 1,800 filings on a canvas, each turned along the field where it lies (src/shared/plates.js). Waiting
   its turn they lie scattered; on its turn they swing into line, rippling out from the bar; the pointer, or a thumb
   dragged across the card, is a pole they turn toward, and when it leaves they settle back. Drawn in the theme's ink,
   again when the theme changes */
function magnetsFx(card) {
  const cv = $('.mg-cv', card); if (!cv || cv.dataset.wired) return; cv.dataset.wired = '1';
  const ctx = cv.getContext('2d'), F = filings(), rand = F.map((_, i) => ((i * 7919) % 360) / 360 * Math.PI);
  const ang = new Float32Array(F.length), aim = new Float32Array(F.length);
  let W = 0, H = 0, s = 1, ox = 0, oy = 0, raf = 0, pole = null, pull = 0, play = 0, ink = '';
  const along = p => F.forEach((q, i) => { const [bx, by] = barField(q.x, q.y, p); aim[i] = Math.atan2(by, bx) + q.jit; });
  const size = () => { const r = card.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = Math.round(W * d); cv.height = Math.round(H * d); s = Math.max(W / BAR.W, H / BAR.H); ox = (W - BAR.W * s) / 2; oy = (H - BAR.H * s) / 2; ctx.setTransform(d, 0, 0, d, 0, 0); ink = getComputedStyle(card).getPropertyValue('--ink').trim() || '#18181B'; };
  const draw = () => {
    ctx.clearRect(0, 0, W, H); ctx.strokeStyle = ink; ctx.lineCap = 'round';
    /* fainter and finer away from the bar, where the field is weak */
    for (const a of [0, 1, 2]) for (const heavy of [false, true]) {
      ctx.globalAlpha = [.3, .5, .72][a] + (heavy ? .1 : 0); ctx.lineWidth = heavy ? 1.45 : 1.05; ctx.beginPath();
      F.forEach((q, i) => { if (q.a !== a || (q.w > 1.2) !== heavy) return; const c = Math.cos(ang[i]) * q.len / 2 * s, n = Math.sin(ang[i]) * q.len / 2 * s, x = ox + q.x * s, y = oy + q.y * s; ctx.moveTo(x - c, y - n); ctx.lineTo(x + c, y + n); });
      ctx.stroke();
    }
  };
  /* a filing has no ends to tell apart: it turns the short way to its line */
  const near = (a, b) => { let d = (b - a) % Math.PI; if (d > Math.PI / 2) d -= Math.PI; if (d < -Math.PI / 2) d += Math.PI; return d; };
  const loop = now => {
    raf = 0; let moving = false;
    if (play) { const t = now - play; F.forEach((q, i) => { const delay = Math.hypot(q.x - BAR.cx, (q.y - BAR.cy) * 1.4) / 260 * 650, k = Math.min(1, Math.max(0, (t - delay) / 520)); const e = 1 - Math.pow(1 - k, 3); ang[i] = rand[i] + near(rand[i], aim[i]) * e; }); if (t > 1300) { play = 0; } moving = true; }
    else { F.forEach((q, i) => { const d = near(ang[i], aim[i]); if (Math.abs(d) > .002) { ang[i] += d * .22; moving = true; } }); }
    draw(); if (moving) raf = requestAnimationFrame(loop);
  };
  const go = () => { if (!raf) raf = requestAnimationFrame(loop); };
  size(); along(null);
  const waiting = card.classList.contains('armed') && !card.classList.contains('seen');
  F.forEach((_, i) => { ang[i] = waiting ? rand[i] : aim[i]; }); draw();
  FX_PLAY.set(card, () => { play = performance.now(); go(); });
  /* the pointer is a pole, and so is a thumb once it has travelled across the card (one that only taps opens the page) */
  let drag = null, from = null, dragged = 0;
  const away = () => { if (!pole) return; pole = null; along(null); go(); };
  card.addEventListener('pointerdown', e => { dragged = 0; if (e.pointerType !== 'mouse') { drag = e.pointerId; from = [e.clientX, e.clientY]; } }, true);
  card.addEventListener('pointermove', e => {
    if (!card.classList.contains('seen') || play || (e.pointerType !== 'mouse' && (e.pointerId !== drag || (from && Math.hypot(e.clientX - from[0], e.clientY - from[1]) < 8)))) return;
    if (from) { from = null; dragged = 1; }
    const r = card.getBoundingClientRect(); pole = [(e.clientX - r.left - ox) / s, (e.clientY - r.top - oy) / s, 2.6]; along(pole); go();
  });
  card.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') away(); });
  for (const up of ['pointerup', 'pointercancel']) card.addEventListener(up, e => { if (e.pointerId !== drag) return; drag = from = null; away(); });
  /* letting go after a drag is not a tap on the card */
  card.addEventListener('click', e => { if (!dragged) return; dragged = 0; e.preventDefault(); e.stopPropagation(); }, true);
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => { size(); draw(); }) : null; if (ro) ro.observe(card);
  const mo = new MutationObserver(() => { size(); draw(); }); mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  const mq = matchMedia('(prefers-color-scheme: dark)'), re = () => { size(); draw(); }; mq.addEventListener('change', re);
  FX_STOP.push(() => { if (raf) cancelAnimationFrame(raf); if (ro) ro.disconnect(); mo.disconnect(); mq.removeEventListener('change', re); });
}
/* the cube's number rolls in, digit by digit, like a slot machine settling from the left. The reels are for the eye
   and hidden from screen readers, which read the number once, whole, from hidden text (a paragraph's aria-label is
   ignored, and digits in boxes of their own are read one by one) */
function odometer(el) {
  el.dataset.done = '1'; const text = el.textContent; let k = 0;
  const reels = [...text].map(ch => (/\d/.test(ch) ? `<span class="od" style="--d:${ch};--k:${k++}"><span>0<br>1<br>2<br>3<br>4<br>5<br>6<br>7<br>8<br>9</span></span>` : esc(ch) + (ch === ',' ? '<wbr>' : ''))).join('');
  el.innerHTML = `<span class="sr">${esc(text)}</span><span aria-hidden="true">${reels}</span>`;
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('rolled')));
}
/* a flytrap you can touch: a touch bends the trigger hair nearest it, which flicks, and fires a signal that lights the
   next place on the record. The first the trap remembers for 20 seconds (the bracket burns down; left alone, it
   forgets); a second in time shuts it in about a tenth of a second (the page turns its lobes about the midrib,
   src/shared/plates.js, overshooting a little, so the cilia cross); at five it seals to digest. A while after the
   last touch it opens again. Nothing runs between touches but the trap's own clocks */
function flytrapFx(card) {
  const art = $('.wc-art', card), sv = $('.vz.ft', card); if (!art || !sv || art.dataset.wired) return; art.dataset.wired = '1';
  art.insertAdjacentHTML('beforeend', '<button class="ft-btn" type="button" aria-label="Touch a trigger hair"></button><p class="sr" aria-live="polite"></p>');
  let n = 0, timer = 0, rest = 0, phi = TRAP.open, raf = 0, snapping = false, v = trapView(phi, TRAP);
  const ks = $$('.ft-k', sv), ats = $$('.ft-at', sv), hairs = $$('.ft-h', sv), live = $('p.sr', art);
  /* the trap at an opening: each lobe's shell, face, rim band, glands, cilia and hairs, and the line its colour follows */
  const draw = () => {
    v = trapView(phi, TRAP, snapping ? 0 : undefined);
    v.lobes.forEach((l, i) => {
      const g = $(`.ft-l${i}`, sv), gr = $(`#ft-g${i}`, sv); if (!g) return;
      for (const [c, d] of [['shell', l.shell], ['face', l.face], ['band', l.band], ['gl', l.glands], ['teeth', l.teeth], ['hsh', l.hairs.map(h => h.d).join('')]]) $(`.ft-${c}`, g).setAttribute('d', d);
      /* shut, the inside is closed away, hairs and all */
      for (const c of ['face', 'band', 'gl', 'hsh']) $(`.ft-${c}`, g).classList.toggle('ft-hid', !l.inside);
      $$('.ft-h', g).forEach((h, j) => { h.setAttribute('d', l.hairs[j].d); h.classList.toggle('ft-hid', !l.inside); });
      if (gr) ['x1', 'y1', 'x2', 'y2'].forEach((a, j) => gr.setAttribute(a, String(l.across[j])));
    });
  };
  /* close (or open) over ms, overshooting a little when it snaps */
  const move = (to, ms, snap) => {
    if (raf) cancelAnimationFrame(raf); const from = phi, t0 = performance.now(); snapping = !!snap;
    if (reducedMotion()) { phi = to; snapping = false; draw(); return; }
    /* a snap overshoots past shut for a moment: that is not sealing, so the cilia stay crossed through it */
    const step = now => { const t = Math.min(1, (now - t0) / ms), e = snap ? 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2) : 1 - Math.pow(1 - t, 3); phi = from + (to - from) * e; if (t >= 1) snapping = false; draw(); raf = t < 1 ? requestAnimationFrame(step) : 0; };
    raf = requestAnimationFrame(step);
  };
  const say = (c, t) => { ks.forEach((k, i) => k.classList.toggle('lit', i < c)); ats.forEach(a => a.classList.toggle('lit', c >= Number(a.dataset.at))); live.textContent = t; };
  const reset = () => { n = 0; card.dataset.state = ''; say(0, ''); if (phi !== TRAP.open) move(TRAP.open, 900, false); };
  /* the hair a touch bends: the one nearest the pointer, or from the keyboard the next in turn. It flicks, and the
     signal it fires spreads from it across the trap */
  const flick = e => {
    const m = sv.getScreenCTM(), tips = v.lobes.flatMap(l => l.hairs.map(h => h.tip)); let k = n % tips.length;
    if (m && e.detail) { const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()), d = t => Math.hypot(t[0] - q.x, t[1] - q.y); k = tips.reduce((b, t, i) => (d(t) < d(tips[b]) ? i : b), 0); }
    const replay = el => { el.classList.remove('zap'); void el.getBoundingClientRect(); el.classList.add('zap'); };
    const p = $('.ft-ping', sv); if (p && tips[k]) { p.setAttribute('cx', String(tips[k][0])); p.setAttribute('cy', String(tips[k][1])); replay(p); }
    if (hairs[k]) replay(hairs[k]);
  };
  $('.ft-btn', art).addEventListener('click', e => {
    clearTimeout(rest); if (phi === TRAP.open) flick(e);
    n = Math.min(n + 1, 5); clearTimeout(timer);
    if (n === 1) { card.dataset.state = 'armed'; say(1, 'One touch: the trap remembers it for 20 seconds'); timer = setTimeout(reset, 20000); return; }
    if (n < 5) { if (card.dataset.state !== 'shut') move(TRAP.shut, 140, true); card.dataset.state = 'shut'; say(n, n === 2 ? 'Two touches within 20 seconds: it shut' : `${n} touches`); }
    else { card.dataset.state = 'digest'; move(TRAP.shut * .2, 300, false); say(5, 'Five touches: it seals and starts to digest'); }
    rest = setTimeout(reset, 9000);
  });
  FX_STOP.push(() => { if (raf) cancelAnimationFrame(raf); clearTimeout(timer); clearTimeout(rest); });
}
/* an Enigma you can type into or tap: rotors I, II, III and reflector B from AAA. Each letter steps the rotors (their
   windows roll on, and the wires under them move up with them), goes in through all three, round the reflector and out
   by another way (the diagram draws it), lights the lamp it becomes and joins the tape; the tally counts the letters
   that lit themselves, which never happens. A full tape rolls on, so the machine never stops taking letters. First
   seen, it types WETTER by itself, once */
const EN_DEMO = new WeakMap();
const enigmaStop = card => { const t = EN_DEMO.get(card); if (t) { clearInterval(t); EN_DEMO.delete(card); card.classList.remove('demo'); } };
function enigmaPress(card, c) {
  const input = $('.en-in input', card); if (!input) return;
  const k = $(`.en-keys [data-k="${c}"]`, card); if (k) { k.classList.add('down'); setTimeout(() => k.classList.remove('down'), 140); }
  /* a full tape rolls on: its first letter leaves, and the rotors stay where they have got to */
  if (input.value.length >= 16) { input.dataset.roll = '1'; input.value = input.value.slice(1); }
  input.value += c; input.dispatchEvent(new Event('input', { bubbles: true }));
}
/* The lit lamp's light on the machine's top, worked out from where everything on it stands. The lamp is a disc of light
   just over the board, so it lies on the board brightest beside the lamp; every key and every lamp's rim in its way
   throws a shadow straight away from it, long from a key, short from a rim, its edge soft because the lamp is wide (the
   same light, from a ring of points across it, added up); and every edge and stem that faces it takes it, less the
   further off and the more it is turned away. Drawn once for a letter, at rest after that: the stylesheet fades it */
function enigmaLight(card) {
  const top = $('.en-m', card), [A, B] = $$('.en-light', card), all = $$('.en-lamps i, .en-keys button', card), one = document.createElement('canvas'), sum = document.createElement('canvas'); let cv = A, now = ['', ''], w = 0, h = 0, spots = [];
  /* where everything stands, measured when the board's size changes and not on every letter */
  const size = () => {
    const r0 = A.getBoundingClientRect(); w = r0.width; h = r0.height;
    spots = all.map(e => { const q = e.getBoundingClientRect(), r = q.width / 2, k = e.dataset.k; return { c: e.dataset.l || k, k, r, x: q.left + r - r0.left, y: q.top + r - r0.top + r * (k ? .56 : .16) }; });
  };
  const draw = () => {
    const [lamp, key] = now, d = Math.min(3, devicePixelRatio || 1); if (!w) size(); if (!w || !lamp) return;
    cv.width = Math.round(w * d); cv.height = Math.round(h * d); one.width = sum.width = Math.ceil(w); one.height = sum.height = Math.ceil(h);
    const g = cv.getContext('2d'), s = one.getContext('2d'), add = sum.getContext('2d'), pink = a => `rgba(240,140,245,${Math.max(0, a).toFixed(3)})`;
    /* what stands on the board, and how high (as the stylesheet has it) */
    const things = spots.map(t => ({ ...t, up: t.r * (t.k && t.k !== key ? .56 : .16) }));
    const me = things.find(t => t.c === lamp && !t.k); if (!me) return; const { x: X, y: Y, r: R } = me, Z = R * .34, reach = R * 8.5;
    /* how bright at a distance from the lamp's middle */
    const at = q => Math.pow(1 + Math.max(0, q - R) / (R * .8), -1.75) * Math.max(0, 1 - q / reach);
    const N = 11, near = things.filter(t => t !== me && Math.hypot(t.x - X, t.y - Y) < reach); add.globalCompositeOperation = 'lighter'; add.globalAlpha = 1 / N;
    for (let i = 0; i < N; i++) {
      const a = i * 2.39996, q = R * .8 * Math.sqrt(i / N), x = X + q * Math.cos(a), y = Y + q * Math.sin(a), glow = s.createRadialGradient(x, y, 0, x, y, reach);
      for (let n = 0; n <= 12; n++) glow.addColorStop(n / 12, pink(.72 * at(reach * n / 12)));
      s.globalCompositeOperation = 'copy'; s.fillStyle = glow; s.fillRect(0, 0, w, h); s.globalCompositeOperation = 'destination-out'; s.fillStyle = '#000';
      for (const t of near) {
        const dx = t.x - x, dy = t.y - y, m = t.up < Z * .9 ? Z / (Z - t.up) : 9, to = Math.atan2(dy, dx);
        /* from its near side out to where its top's shadow falls */
        s.beginPath(); s.arc(t.x, t.y, t.r, to + Math.PI / 2, to - Math.PI / 2); s.arc(x + dx * m, y + dy * m, t.r * m, to - Math.PI / 2, to + Math.PI / 2); s.closePath(); s.fill();
      }
      add.drawImage(one, 0, 0);
    }
    /* soft light needs no more points than that: it is laid over the board once, at the screen's own */
    g.scale(d, d); g.drawImage(sum, 0, 0);
    /* nothing lies on top of what stands there but what its own edges take */
    for (const t of things) {
      const { x, y, r, up, k } = t, dx = X - x, dy = Y - y, far = Math.hypot(dx, dy) || 1, lx = dx / far, ly = dy / far, e = at(far - R) * 1.5;
      g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.beginPath(); g.arc(x, y, r, 0, Math.PI); g.arc(x, y - up, r, Math.PI, 0); g.closePath(); g.fill();
      if (t === me || e < .01) continue; g.globalCompositeOperation = 'source-over';
      /* its stem, each upright strip of it by the way that strip faces */
      const stem = g.createLinearGradient(x - r, 0, x + r, 0); for (let n = 0; n <= 8; n++) { const c = n / 4 - 1; stem.addColorStop(n / 8, pink(e * .9 * (c * lx + Math.sqrt(1 - c * c) * ly))); }
      g.fillStyle = stem; g.beginPath(); g.arc(x, y, r, 0, Math.PI); g.arc(x, y - up, r, Math.PI, 0, true); g.closePath(); g.fill();
      /* its edge, brightest where it faces the lamp */
      const rim = g.createLinearGradient(x + lx * r, y - up + ly * r, x - lx * r * .3, y - up - ly * r * .3); rim.addColorStop(0, pink(e * 1.5)); rim.addColorStop(.45, pink(e * .5)); rim.addColorStop(1, pink(0));
      g.strokeStyle = rim; g.lineWidth = r * .1; g.beginPath(); g.arc(x, y - up, r * .95, 0, 7); g.stroke();
      /* a lamp's glass is low enough to catch some of it too */
      if (!k) { g.fillStyle = rim; g.globalAlpha = .22; g.beginPath(); g.arc(x, y - up, r * .9, 0, 7); g.fill(); g.globalAlpha = 1; }
    }
  };
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => { size(); draw(); }) : null; if (ro) { ro.observe(top); FX_STOP.push(() => ro.disconnect()); }
  return (lamp, key) => {
    if (now[0] === lamp && now[1] === key) return; now = [lamp, key]; cv.classList.remove('on'); if (!lamp) return;
    cv = cv === A ? B : A; draw(); cv.classList.add('on');
  };
}
function enigmaFx(card) {
  const input = $('.en-in input', card); if (!input || input.dataset.wired) return; input.dataset.wired = '1';
  const pl = $('.en-pl', card), cy = $('.en-cy', card), lamps = new Map($$('.en-lamps i', card).map(i => [i.dataset.l, i])), keys = new Map($$('.en-keys button', card).map(k => [k.dataset.k, k]));
  const wheels = $$('.en-rw', card), meshes = $$('.en-mesh', card), ways = $$('.en-way', card), pins = $$('.en-pin', card), turn = $('linearGradient[gradientUnits]', card), at = [-1, -1, -1];
  const { H, top, step, ukw, faces, entry } = EN_WIRE, Y = c => top + c * step, light = enigmaLight(card);
  /* where a message starts from (AAA, until a rotor is turned by hand), where the tape now starts, how many letters
     have rolled off it (and how many of those lit themselves), and what it last held */
  let home = 'AAA', start = home, gone = 0, same = 0, was = '', typed = 0;
  $('.en-tape', card).insertAdjacentHTML('beforeend', `<button class="en-x" type="button"${tipAttrs('Clear')}>${ic('x')}</button>`);
  /* motion that plays again on every letter: off, then on again once the page has seen it off */
  const again = [];
  const replay = (el, cls) => { el.classList.remove(cls); again.push([el, cls]); };
  /* a rotor turns: its window rolls on to its letter (past Z, on to the ring's second A, then it sits back on the
     first), and its 26 wires, each from a contact on its right face to the one it is wired to on its left, are laid as
     they now stand, a step higher than they were */
  const sit = (w, i, snap) => { w.classList.toggle('snap', snap); w.style.setProperty('--i', String(i)); if (snap) { void w.offsetWidth; w.classList.remove('snap'); } };
  const roll = (w, i, to) => {
    const from = at[i]; if (to === from) return; at[i] = to; w.dataset.at = String.fromCharCode(65 + to); w.setAttribute('aria-label', `Turn the ${['left', 'middle', 'right'][i]} rotor, now at ${w.dataset.at}`);
    const span = faces[i][0] - faces[i][1]; let d = '';
    for (let c = 0; c < 26; c++) { const y0 = Y(c), y1 = Y(wired(i, to, c)); d += `M${span} ${y0}C${span / 2} ${y0} ${span / 2} ${y1} 0 ${y1}`; }
    meshes[i].setAttribute('d', d);
    if (w.style.getPropertyValue('--i') === '26') sit(w, 0, true);
    if (from < 0) { sit(w, to, true); return; }
    if ((to - from + 26) % 26 === 1) replay(meshes[i], 'step');
    if (to || from !== 25) { sit(w, to, false); return; }
    sit(w, 26, false); w.addEventListener('transitionend', () => { if (!at[i] && w.style.getPropertyValue('--i') === '26') sit(w, 0, true); }, { once: true });
  };
  const show = () => {
    const plain = input.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 16); if (input.value !== plain) input.value = plain;
    if (input.dataset.roll) { delete input.dataset.roll; const first = enigma(was[0], start); if (first.out === was[0]) same++; start = first.pos; gone++; was = was.slice(1); }
    /* anything but the last message a letter longer or shorter is a new message: the rotors go back to its start */
    if (!plain || !(plain.startsWith(was) || was.startsWith(plain))) { start = home; gone = same = 0; }
    was = plain;
    const { out, pos } = enigma(plain, start), p = [...pos].map(ch => ch.charCodeAt(0) - 65), key = plain.slice(-1), lamp = out.slice(-1);
    wheels.forEach((w, i) => roll(w, i, p[i]));
    for (const [c, l] of lamps) l.classList.toggle('on', c === lamp);
    /* the same letter again: its key comes up and goes down again */
    for (const [c, k] of keys) { if (c === key && k.classList.contains('last') && gone + plain.length > typed) replay(k, 'hit'); k.classList.toggle('last', c === key); }
    typed = gone + plain.length; light(lamp, key);
    if (key) {
      /* the last letter's way: in at its contact, through the right, middle and left rotors, round the reflector, and
         out through the three again to the lamp's contact */
      const way = enigmaWay(key.charCodeAt(0) - 65, p), y = way.map(Y), deep = 5 + Math.abs(way[3] - way[4]) * .85;
      let go = `M${entry} ${y[0]}`, back = `M${ukw} ${y[4]}`;
      [2, 1, 0].forEach((r, n) => { const [a, b] = faces[r], m = (a + b) / 2; go += `H${a}C${m} ${y[n]} ${m} ${y[n + 1]} ${b} ${y[n + 1]}`; });
      [0, 1, 2].forEach((r, n) => { const [a, b] = faces[r], m = (a + b) / 2; back += `H${b}C${m} ${y[4 + n]} ${m} ${y[5 + n]} ${a} ${y[5 + n]}`; });
      [`${go}H${ukw}`, `M${ukw} ${y[3]}C${ukw - deep} ${y[3]} ${ukw - deep} ${y[4]} ${ukw} ${y[4]}`, `${back}H${entry}`].forEach((d, n) => { ways[n].setAttribute('d', d); replay(ways[n], 'run'); });
      replay(pins[1], 'run');
      turn.setAttribute('y1', String(y[3])); turn.setAttribute('y2', String(y[4]));
      /* the two letters beside their contacts, kept clear of each other and of the edges */
      const up = y[0] < y[7] ? 0 : 1, hi = Math.min(Math.max(y[up ? 7 : 0] + 3.2, 8.5), H - 12.5), lo = Math.min(H - .5, Math.max(y[up ? 0 : 7] + 3.2, hi + 10));
      [[key, y[0], up ? lo : hi], [lamp, y[7], up ? hi : lo]].forEach(([ch, cy0, base], n) => { $('circle', pins[n]).setAttribute('cy', String(cy0)); const t = $('text', pins[n]); t.textContent = ch; t.setAttribute('y', String(base)); });
    }
    pl.innerHTML = [...plain].map(c => `<i>${c}</i>`).join(''); cy.innerHTML = [...out].map(c => `<i>${c}</i>`).join('');
    $('.en-n', card).textContent = String(same + [...plain].filter((c, i) => c === out[i]).length); $('.en-of', card).textContent = String(gone + plain.length); $('.en-w', card).textContent = gone + plain.length === 1 ? 'letter lit itself' : 'letters lit themselves';
    card.classList.toggle('typed', !!plain);
    if (again.length) { void card.offsetWidth; again.splice(0).forEach(([el, cls]) => el.classList.add(cls)); }
  };
  input.addEventListener('input', () => { if (!EN_DEMO.has(card) || input.dataset.demo !== '1') enigmaStop(card); show(); });
  card.addEventListener('click', e => {
    const k = e.target.closest('.en-keys button'); if (k) { enigmaStop(card); enigmaPress(card, k.dataset.k); return; }
    if (e.target.closest('.en-x')) { enigmaStop(card); input.value = ''; show(); return; }
    /* a rotor turned by hand: what is on the tape now starts a step on, and comes out as other letters */
    const i = wheels.indexOf(e.target.closest('.en-rw')); if (i < 0) return;
    enigmaStop(card); home = start = [...start].map((ch, n) => (n === i ? String.fromCharCode(65 + (ch.charCodeAt(0) - 64) % 26) : ch)).join(''); gone = same = 0; show();
  });
  /* with a key of the machine in focus the keyboard types too, and in the field once the tape is full */
  card.addEventListener('keydown', e => {
    const c = e.key.toUpperCase(); if (e.metaKey || e.ctrlKey || e.altKey || !/^[A-Z]$/.test(c) || !e.target.closest('.en') || (e.target === input && input.value.length < 16)) return;
    /* and it is typing, so no letter is one of the page's shortcuts (G opens Your world) */
    e.preventDefault(); e.stopPropagation(); enigmaStop(card); enigmaPress(card, c);
  });
  if (!motionOK()) input.value = 'WETTER';
  show();
}
function enigmaDemo(card) {
  const input = $('.en-in input', card); if (!input || input.value || EN_DEMO.has(card)) return;
  let i = 0; const t = setInterval(() => { if (i >= 6 || input.value.length !== i) { enigmaStop(card); delete input.dataset.demo; return; } input.dataset.demo = '1'; enigmaPress(card, 'WETTER'[i++]); input.dataset.demo = ''; }, 300);
  EN_DEMO.set(card, t); card.classList.add('demo'); FX_STOP.push(() => enigmaStop(card));
}
export const voiceChipHTML = () => store.settings.lens === 'encyclopedic' ? '' : `<button class="cchip" type="button" data-act="voice-clear"${tipAttrs('Back to the encyclopedic voice')}><span class="cchip-t">${esc(LENSES[store.settings.lens][0])}</span>${ic('x')}</button>`;
/* the key pill: free pages left, or the model a reader's own key writes with */
export const seedKeyHTML = () => auth.byok ? `${ic('key')}<b>${esc(modelName(auth.byok.model).replace(/^Claude /, ''))}</b>` : `${ic('key')}<b>${pagesLeft()}</b>`;
/* send doubles as Surprise me: a dice while the box is empty, an arrow once there is something to read about */
function syncSend() {
  const b = $('#seedGo'), i = $('#seedIn'); if (!b || !i) return;
  const go = !!i.value.trim(); if (b.dataset.mode === (go ? 'go' : 'dice')) return;
  b.dataset.mode = go ? 'go' : 'dice'; b.type = go ? 'submit' : 'button';
  if (go) delete b.dataset.act; else b.dataset.act = 'surprise';
  const label = go ? 'Start reading' : 'Surprise me'; b.dataset.tip = label; b.setAttribute('aria-label', label);
  if (go) { b.dataset.key = '↵'; } else delete b.dataset.key;
}
function growSeed() { const i = $('#seedIn'); if (!i) return; i.style.height = 'auto'; i.style.height = `${Math.min(i.scrollHeight, 168)}px`; }
/* ================= the composer: a glow on its edge, and a row of lamps =================
   The glow (.cglow) is the stylesheet's: a cone of light turning over the eight colours, brighter while the field has
   focus and brighter still as a page is asked for (.cbox.go). It moves only on the compositor, and pauses while the
   composer is off screen (watchGlow). The row of lamps says what the machine is doing: unlit at rest, awake while it
   listens, all lit as the page is asked for; the stylesheet does all three. Here, each key it hears flashes the next
   lamp along, and the lamps take a kind's colour only once the kind of what is typed is known: a topic of the front
   page's, or one this reader has read. */
const LAMPS = 5;
let SEED_KINDS = null;
function heard() {
  const box = $('#seedBox'), i = $('#seedIn'); if (!box || !i) return;
  const l = $$('.clamps i', box)[i.value.length % LAMPS]; if (l) { l.classList.remove('hit'); void l.offsetWidth; l.classList.add('hit'); }
  seedKind(box, i);
}
function seedKind(box, i) { const key = topicKey(i.value), k = SEED_KINDS.get(key) || kindOf((worldIndex().read.get(key) || {}).kind); if (k) box.dataset.kind = k; else delete box.dataset.kind; }
/* what you typed becomes the page title: a copy of it takes the title's place in the page transition */
export function seedMirror(v) {
  const box = $('#seedBox'), i = $('#seedIn'); if (!box || !i) return null;
  const m = document.createElement('span'); m.className = 'cmirror'; m.textContent = v.replace(/\s+/g, ' ');
  box.appendChild(m); i.style.color = 'transparent'; return m;
}
let LANDED = false;
/* the heading's last word steps once through a few of the front page's topics, each in its kind's colour, and comes
   to rest on "anything": the first arrival of a visit only, and never without motion. Screen readers hear the
   heading whole ("Learn about anything") from hidden text. Four corners of what there is to know (space, legend, an
   idea, life), and widths that alternate, so the line visibly shrinks and grows at every step (Will, 2026-10-19) */
const LIVING = [['black holes', 'Black holes'], ['Atlantis', 'Atlantis'], ['time travel', 'Time travel'], ['DNA', 'DNA']];
const livingKind = t => (FRONT.find(f => f.t === t) || {}).k || '';
const livingHTML = live => (live
  ? `<span class="lw" data-live aria-hidden="true"><span class="lw-w"${kattr(livingKind(LIVING[0][1]))}>${esc(LIVING[0][0])}</span></span><span class="lw-m" aria-hidden="true"></span>`
  : '<span class="lw" aria-hidden="true">anything</span>');
let LW_T = [];
function livingWord() {
  const slot = $('.lw[data-live]'), w = slot && $('.lw-w', slot), m = $('.lw-m'); if (!slot || !w || !m) return;
  const fit = t => { m.textContent = t; return m.getBoundingClientRect().width; };
  const steps = [...LIVING.slice(1).map(([t, title]) => [t, livingKind(title)]), ['anything', '']];
  slot.style.width = `${fit(w.textContent)}px`;
  /* the composer's lamps take each word's colour with it, while nothing is typed: this is where such a word goes */
  const lamps = k => { const box = $('#seedBox'); if (!box || $('#seedIn').value) return; if (kindOf(k)) box.dataset.kind = kindOf(k); else delete box.dataset.kind; };
  lamps(livingKind(LIVING[0][1]));
  /* each word holds long enough to read, steps out softly, and the line glides to the next word's width */
  steps.forEach(([t, k], i) => {
    const at = 1100 + i * 1300;
    LW_T.push(setTimeout(() => { w.classList.remove('in'); w.classList.add('out'); }, at));
    LW_T.push(setTimeout(() => {
      lamps(k);
      w.textContent = t; if (k) w.setAttribute('data-kind', kindOf(k) || k); else w.removeAttribute('data-kind');
      slot.style.width = `${fit(t)}px`; w.classList.remove('out'); void w.offsetWidth; w.classList.add('in');
      if (i === steps.length - 1) LW_T.push(setTimeout(() => { slot.style.width = ''; slot.removeAttribute('data-live'); }, 600));
    }, at + 170));
  });
}
function stopLiving() { LW_T.forEach(clearTimeout); LW_T = []; }
export function viewStart() {
  /* Continue reopens the last page you read */
  const last = pageOf(store.current); const cont = last && (last.status === 'done' || last.status === 'partial') ? last : [...worldIndex().read.values()].sort((a, b) => b.last - a.last)[0];
  const doors = suggestions(cont ? 3 : 4, cont ? cont.title : '');
  /* the first arrival of a visit rises in, line by line; coming back to it later doesn't replay that */
  const intro = !LANDED && !reducedMotion(); LANDED = true;
  return `<section class="hero${intro ? ' intro' : ''}" aria-labelledby="startH">
  <h1 class="s-h rise" style="--i:0" id="startH" tabindex="-1">Learn about <span class="sr">anything</span>${livingHTML(intro)}</h1>
  <form class="composer rise" style="--i:1" id="seedForm" autocomplete="off">
    <div class="cbox" id="seedBox">
      <textarea id="seedIn" rows="1" maxlength="160" aria-labelledby="startH" placeholder="A topic, question, or idea…" enterkeyhint="go"></textarea>
      <div class="ctools">
        <details class="voice cvoice"><summary class="ctool"${tipAttrs('Voice')}>${ic('voice')}</summary><div class="pop voice-pop"></div></details>
        <span id="seedChips">${voiceChipHTML()}</span>
        <span class="clamps" aria-hidden="true">${Array.from({ length: LAMPS }, (_, n) => `<i style="--i:${n}"></i>`).join('')}</span>
        <button class="ckey" type="button" id="seedKey" data-act="keys">${seedKeyHTML()}</button>
        <button class="send" type="button" id="seedGo" data-mode="dice" data-act="surprise"${tipAttrs('Surprise me')}><span class="sw" data-icon="dice">${ic('dice')}</span><span class="sw" data-icon="go">${ic('send')}</span></button>
      </div>
      <span class="cglow" aria-hidden="true"><i class="cg-in"><i class="cg-turn"><i class="cg-fix"></i></i></i><i class="cg-edge"><i class="cg-turn"><i class="cg-fix"></i></i><i class="cg-hl"></i></i><i class="cg-bloom"><i class="cg-blur"><i class="cg-bead"></i></i></i></span>
    </div>
    <p class="seed-err" id="seedErr" aria-live="polite"></p>
  </form>
  <div class="presets rise" style="--i:2" role="group" aria-label="Or start with one of these">
    ${cont ? contHTML(cont) : ''}<div class="pr-list" id="presetList">${doors.map(doorHTML).join('')}</div>
    <button class="pr-shuf" type="button" data-act="shuffle"${tipAttrs('Show other topics')}>${ic('shuffle')}</button>
  </div>
  <div id="statusSlot" class="rise" style="--i:3">${trialLine()}</div>
</section>
${frontShellHTML()}
${footHTML()}`;
}
/* ================= the footer: the fine print, the key to the eight colours, and the wordmark set in lamps =================
   The page ends on Dorkhub's mark, a board of lamps across its width (03-lamps.js). It is ink, and earns its colour:
   one lamp for each page this reader has read, in that page's kind, scattered; colour otherwise only passes through
   it, as it arrives and under the pointer. The key above it names the kinds, most read first, each with its count
   once there is one (a kind not read yet is unlit, like a lamp); pointing at one calls out its lamps, the reader's
   own once there are any, else the lamps that hold that kind, which is how a new reader learns the colours. */
let FOOT = null, FOOT_READ = null;
function footHTML() {
  const mix = {}; for (const p of worldIndex().read.values()) { const k = kindOf(p.kind) || 'concept'; mix[k] = (mix[k] || 0) + 1; }
  const mine = Object.keys(mix).length > 0; FOOT_READ = mine ? { ...mix } : null; if (!mine) for (const k of DEAL) mix[k] = 1;
  const kinds = mine ? [...DEAL].sort((a, b) => (mix[b] || 0) - (mix[a] || 0)) : DEAL;
  return `<footer class="land-foot">
  <p class="credit">Every page is written by AI for its topic, and pages can contain mistakes, so check anything you plan to repeat. Your world stays in this browser, and nothing you read is tracked. <a href="/licenses.txt">Credits</a></p>
  <p class="lf-key" id="footKey"><span class="lbl">${mine ? 'What you read' : 'Eight kinds of topic'}</span>${kinds.map(k => `<span class="lk" data-lk="${k}"${mix[k] ? ` data-kind="${k}" tabindex="0" role="button" aria-label="${KIND_LABEL[k]}${mine ? `, ${mix[k]} ${mix[k] === 1 ? 'page' : 'pages'} read` : ''}"` : ''}>${KIND_LABEL[k]}${mine && mix[k] ? ` <b>${mix[k]}</b>` : ''}</span>`).join('')}</p>
  <div class="lf-board" id="footBoard" role="img" aria-label="dorkhub"></div>
</footer>`;
}
function mountFoot() {
  const host = $('#footBoard'), key = $('#footKey'); if (!host || !key) return;
  if (FOOT) FOOT.destroy();
  FOOT = lampBoard(host, { read: FOOT_READ, arrive: true });
  key.addEventListener('pointerover', e => { const k = /** @type {HTMLElement} */ (/** @type {HTMLElement} */ (e.target).closest('[data-kind]')); if (FOOT) FOOT.only(k ? k.dataset.lk : ''); });
  key.addEventListener('pointerleave', () => { if (FOOT) FOOT.only(''); });
  /* by keyboard, a kind in focus is called out as pointing at it does, and let go when focus leaves it */
  key.addEventListener('focusin', e => { const k = /** @type {HTMLElement} */ (/** @type {HTMLElement} */ (e.target).closest('[data-kind]')); if (FOOT && k) FOOT.only(k.dataset.lk); });
  key.addEventListener('focusout', () => { if (FOOT) FOOT.only(''); });
}
/* the composer's glow turns only while someone can see it: off screen, its layers hold where they are */
let GLOW_IO = null, GLOW_T = 0;
/* the glow turns while the composer is on screen and someone is near it: a few turns as the page arrives, again when
   the pointer comes to it or the reader types, then it holds still where it is, still lit (a board rests: running on
   at idle it kept the compositor busy, ~45% of a core in a software-rendered audit) */
const GLOW_REST = 12000;
function watchGlow() {
  if (GLOW_IO) GLOW_IO.disconnect(); clearTimeout(GLOW_T);
  const g = $('#seedBox .cglow'), box = $('#seedBox'); if (!g || typeof IntersectionObserver !== 'function') return;
  GLOW_IO = new IntersectionObserver(([e]) => g.classList.toggle('off', !e.isIntersecting)); GLOW_IO.observe(g);
  const wake = () => { g.classList.remove('rest'); clearTimeout(GLOW_T); GLOW_T = setTimeout(() => g.classList.add('rest'), GLOW_REST); };
  if (box) for (const ev of ['pointerenter', 'input', 'focusin']) box.addEventListener(ev, wake);
  wake();
}
/* with a mouse, the caret is already waiting in the composer; a phone keeps its keyboard down until asked */
/** @param {boolean} [popped] shown by Back or Forward: only then does the composer get the reader's words back */
export function startLanding(popped = false) {
  /* back from a page asked for here, what was typed is in the composer again (homeEnd); a fresh visit to the same
     entry (the wordmark, say) starts empty */
  AT = (history.state && history.state.at) || null; const i = $('#seedIn');
  if (popped && AT && AT.k === 'seed' && i) { i.value = AT.t; growSeed(); syncSend(); seedKind($('#seedBox'), i); }
  watchGlow(); livingWord(); renderVoice(); renderKeyBtn(); syncSend(); mountFoot(); loadFront().then(() => { if (VIEW === 'home') renderFront(); }); if (matchMedia('(hover: hover) and (pointer: fine)').matches) $('#seedIn')?.focus({ preventScroll: true }); }
/* the theme changed: the front page's two maps redraw in its colours (the magnet's filings follow it themselves), and
   so does every board of lamps on screen */
export function rethemeLanding() { for (const m of [THREADMAP, WORLDCARD]) if (m) m.retheme(); rethemeLamps(); }
export function stopLanding() { stopLiving(); clearTimeout(GLOW_T); if (GLOW_IO) { GLOW_IO.disconnect(); GLOW_IO = null; } stopStage(); FX_STOP.splice(0).forEach(f => f()); for (const m of [THREADMAP, WORLDCARD]) if (m) m.destroy(); THREADMAP = WORLDCARD = null; if (FOOT) { FOOT.destroy(); FOOT = null; } }

/* What this module does when the page starts. main.js runs these in order, after every module has loaded. */
export function init() {
DOORS = [...FRONT, ...EARLIER];
LIVE = new Set(['flytrap', 'enigma']);
SEED_KINDS = new Map(DOORS.map(d => [topicKey(d.t), kindOf(d.k)]));
document.addEventListener('input', e => { if (/** @type {HTMLElement} */ (e.target).id !== 'seedIn') return; growSeed(); syncSend(); heard(); const err = $('#seedErr'); if (err && err.textContent) err.textContent = ''; });
/* Enter starts reading, Shift+Enter breaks the line, and a word mid-composition (an IME) is left alone */
document.addEventListener('keydown', e => { if (/** @type {HTMLElement} */ (e.target).id === 'seedIn' && e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('#seedForm')?.requestSubmit(); } });
}
