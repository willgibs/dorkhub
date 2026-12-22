/* ================= the front page: one composer to start from, and ways in below it =================
   Its job is to get a visitor into their first page. The globe behind the composer (13-globe.js) and the cards
   below it lead into the front page's topics, chosen and drawn by hand (lib/front.js; the build puts the
   topics in FRONT, the cards in CARDS). Each opens a page written ahead of time. Surprise me, and the doors a paused or used-up page offers, open only those, and the pages
   written before them (EARLIER): free and instant. */
import { CARDS, EARLIER, FRONT, THREADS } from 'dorkhub:build';
import { capFirst, clip } from '../shared/article.js';
import { asksQuestion, routeOf, topicKey } from '../shared/world.js';
import { cardCover, cover } from '../shared/covers.js';
import { localGraph, nodeKeyOf } from '../shared/graph.js';

import { KIND_LABEL, LENSES, kattr, kindOf } from './01-data.js';
import { $, $$, auth, esc, isDark, pagesLeft, reducedMotion, store } from './02-util.js';
import { ic } from './03-icons.js';
import { DEAL, lampBoard, rethemeLamps } from './03-lamps.js';
import { CUR, curMove, inView, onMove, openTopic, pageOf, worldCount } from './04-pages.js';
import { worldIndex } from './05-render.js';
import { renderVoice, trialLine } from './09-start.js';
import { globeName, mountGlobe, rethemeGlobe, stopGlobe } from './13-globe.js';
import { makeGraph, worldLabel } from './11-graph.js';
import { MINI_POS, oneClickAway, worldGraph } from './11-world.js';
import { tipAttrs } from './14-map-tips.js';
import { modelName, renderKeyBtn } from './15-keys.js';
import { FIRST } from './16-router.js';
export let DOORS;
/* Surprise me opens a page written ahead of time, so it's free and instant */
export function surprise() {
  /* the composer's lamps all come on: a page is asked for */
  $('#seedBox')?.classList.add('go');
  openTopic(DOORS[Math.floor(Math.random() * DOORS.length)].t, { via: 'start' });
}
/* the page you were last on waits under the composer, with a mark of its own: it reopens where you left off */
const contHTML = p => `<a class="door door-cont" href="${esc(routeOf(p.req))}" data-goto="${esc(p.id)}"${kattr(p.kind)} data-tip="Continue where you left off"><span class="dc-mark" aria-hidden="true">${ic('play')}</span><span class="sr">Continue </span><span class="dc-t">${esc(clip(p.title, 34))}</span></a>`;

/* ================= ways in: the cards, and a reader's world =================
   Each card is a cover (lib/front.js): a picture, edge to edge, that leads into one topic, with only its kind and its
   title, which links to the page (Will, 2026-10-16: the pictures are the point, and a visitor clicks in to find out
   what they show). A reader's own world takes the last slot. */
let WORLDCARD = null;
const slugOfCard = t => topicKey(t).replace(/[^a-z0-9]+/g, '-');
/* a card's light comes on once a visit, on its turn (see stage); without motion every card shows lit */
const PLAYED = new Set();
const motionOK = () => !reducedMotion() && typeof IntersectionObserver === 'function';
function wayHTML(c) {
  const href = routeOf({ title: c.t, lens: 'encyclopedic', q: asksQuestion(c.t), ctx: '', bridge: null });
  const slug = slugOfCard(c.t); const go = `href="${esc(href)}" data-way="${esc(c.t)}" data-fk="${esc(c.k)}" data-h="${esc(c.hook)}"`;
  /* the whole card opens its page; the arrow in its corner says so */
  return `<article class="wc wc-${c.size}${c.tab ? ` wc-tab-${c.tab}` : ''} wc-night${motionOK() && !PLAYED.has(slug) ? ' armed' : ''}" data-card="${slug}"${kattr(c.k)}>
  <div class="wc-art">${holdPics(cardCover(slug, c.size, c.tab, esc(c.alt)))}</div>
  <div class="wc-cap"><p class="wc-kind"><span class="kind"${kattr(c.k)}>${esc(capFirst(c.k))}</span></p><h2 class="wc-t"><a ${go}>${esc(c.t)}</a></h2></div>
  <span class="wc-open" aria-hidden="true">${ic('arrow')}</span>
</article>`;
}
/* ================= a front-page topic's page opens with its picture =================
   A card's cover carries into the page it leads to and becomes the page's plate, lit, above its title: clicked on the
   front page, the page transition moves it there; opened any other way, it is there from the first frame. Five topics
   open with a drawing instead (lib/front.js PLATES): its place is kept while it loads, so nothing moves under the
   reader, and it tells its story once, with its controls and readings. Questions and connecting pages are pages of
   their own, with no plate. */
const plateFor = p => { if (!p || p.req.bridge || p.req.q) return null; const k = topicKey(p.req.title); return FRONT.find(f => (f.a || f.c) && topicKey(f.t) === k) || null; };
const plateCover = f => cover(slugOfCard(f.t), 'wide', esc(f.a), { now: true });

/* the plate's place in the head: a cover wide across the column, a drawing at its own shape on a mat */
export function plateSlotHTML(p) {
  const f = plateFor(p); if (!f) return '';
  if (f.a) return `<div class="a-plate pl-big night"><div class="a-cov">${plateCover(f)}</div></div>`;
  return `<div class="a-plate pl-${f.c}" data-plate="${esc(f.t)}"><div class="wc wc-plate wc-${f.c}" data-card="${slugOfCard(f.t)}"${kattr(f.k)}></div></div>`;
}
/* a move runs both ways: Back from a card's page lands on its card, its title on the card's title (16-router.js) */
function cardOf(t) { const el = $(`#ways .wc[data-card="${slugOfCard(t)}"]`); return el ? { plate: el, hero: $('.wc-t a', el) } : null; }
/* ---------- a move runs both ways from the front page's other ways in ----------
   A page opened from the composer, the globe or the world card keeps that on the entry it left (04-pages.js go), so
   Back lands its title there: in the composer, on what was typed, which stays to change and send again; on the topic's
   name on the globe or on the reader's map. Forward makes the same move out. Any other page, its card (16-router.js). */
const FROM = [['#seedBox', 'seed'], ['.globe-dots, .hero-cap', 'globe'], ['.wc-world', 'world']];
/** @param {HTMLElement} el */
export const homeAt = el => { const f = el.isConnected && FROM.find(([s]) => el.closest(s)); return f ? { k: f[1] } : null; };
let AT = null;
/** @param {any} p the page coming home (land) or about to be left for @param {string} title @param {boolean} land */
export function homeEnd(p, title, land) {
  const u = p && routeOf(p.req), k = AT && AT.u === u ? AT.k : '', key = topicKey(title);
  if (k === 'seed') {
    const i = $('#seedIn'); if (!i || !inView(i) || topicKey(i.value) !== key) return null;
    const m = seedMirror(i.value); onMove(curMove(), 'finish', () => { m.remove(); i.style.color = ''; }); return { hero: m };
  }
  if (k === 'globe') return globeName(title) || cardOf(title);
  if (k === 'world') return WORLDCARD ? { hero: WORLDCARD.lift(nodeKeyOf(p), { land }) } : null;
  return cardOf(title);
}
let PLATE_STOP = null;
export function stopPlate() { if (PLATE_STOP) PLATE_STOP(); PLATE_STOP = null; }
export function mountPlate(p) {
  const slot = $('.a-plate[data-plate]'); if (!slot || slot.dataset.mounted) return; slot.dataset.mounted = '1';
  import('./13-plates.js').then(({ drawPlate }) => { if (CUR === p.id && slot.isConnected) PLATE_STOP = drawPlate($('.wc', slot), slot.dataset.plate, { dark: isDark, still: reducedMotion }); }, () => slot.remove());
}
/* pointed at, a card asks for the picture its page opens with, so the cover that travels there lands on itself */
const WARM = new Set();
function warm(e) {
  const f = FRONT.find(x => x.a && slugOfCard(x.t) === /** @type {HTMLElement | null} */ (/** @type {HTMLElement} */ (e.target).closest('.wc[data-card]'))?.dataset.card);
  if (f && !WARM.has(f.t)) { WARM.add(f.t); document.createElement('div').innerHTML = plateCover(f); }
}
/* the cards need no heading: they say what they are (Will, 2026-10-17) */
const frontShellHTML = () => `<section class="ways" id="ways" aria-label="Ways in">
  <div class="bento" id="bentoA"></div>
  <div class="bento" id="bentoB"></div>
</section>`;
/* a card's pictures load when it is within three quarters of a screen, not before (the browser's own lazy loading
   reaches several screens ahead, so opening the page would fetch nearly every cover): until then each address waits in
   data-*. A card whose light has already come on keeps its dark picture hidden, and a hidden lazy picture never loads */
const holdPics = html => html.replace(/ (src|srcset)="\/covers\//g, ' data-$1="/covers/');
const showPics = el => $$('[data-src],[data-srcset]', el).forEach(x => ['srcset', 'src'].forEach(k => { const v = x.getAttribute(`data-${k}`); if (v) { x.removeAttribute(`data-${k}`); x.setAttribute(k, v); } }));
let NEAR = /** @type {IntersectionObserver | null} */ (null);
function nearPics() {
  if (NEAR) NEAR.disconnect(); const cards = $$('#ways .wc');
  if (typeof IntersectionObserver !== 'function') { cards.forEach(showPics); return; }
  const io = NEAR = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); showPics(e.target); } }), { rootMargin: '75% 0px' }); cards.forEach(el => io.observe(el));
}
function renderFront() {
  const A = $('#bentoA'), B = $('#bentoB'); if (!A || !B) return;
  const cards = CARDS; const cut = cards.findIndex(c => c.t === 'Fireworks'); const split = cut > 0 ? cut : Math.ceil(cards.length / 2);
  /* a reader's world takes the last card's place, at its size */
  const mine = worldCount() > 0; const last = cards[cards.length - 1]; const later = cards.slice(split).filter(c => !(mine && c === last));
  A.innerHTML = cards.slice(0, split).map(c => wayHTML(c)).join('');
  B.innerHTML = later.map(c => wayHTML(c)).join('') + (mine ? worldCardHTML(last) : '');
  for (const on of ['pointerover', 'focusin']) $('#ways').addEventListener(on, warm);
  nearPics();
  /* the globe, and what lies below the fold, wait on arriving at the top for the heading and the composer to be shown;
     coming back to a place further down, everything is there first */
  const after = () => { if (!A.isConnected) return; mountGlobe($('#view .hero'), { topics: FRONT, threads: THREADS }, new Set(worldIndex().read.keys())); mountFoot(); if (mine) mountWorldCard(); startFx(); };
  if (FIRST && !(history.state && history.state.y)) requestAnimationFrame(() => setTimeout(after)); else after();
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
   Will (2026-10-16): when everything moves at once, nothing is seen. So a card's light comes on once a
   visit, and only when much of it is in view, the page isn't being flung, and no other card's is just starting. The
   rest wait, dark, and go in reading order: a screenful reached in one fling lights left to right, top to bottom,
   each a moment after the one before it, so a reader scrolling steadily passes none still dark. Without motion every
   card simply shows lit. */
let STAGE = null;
function startFx() {
  stopStage();
  const cards = $$('#ways .wc');
  if (!motionOK()) { cards.forEach(el => el.classList.add('seen')); return; }
  cards.forEach(el => { if (!el.classList.contains('armed')) el.classList.add('seen'); });
  stage(cards.filter(el => el.classList.contains('armed')));
}

/* the stage: the cards still waiting, started one at a time. A card counts as in view once 45% of it (or of the
   screen, for one taller than the screen) shows, and is ready once it has stayed in view for a moment, so one a
   fling only carries past never starts; a scroll faster than about 2 px/ms is a fling, and nothing starts until it
   has been still for a moment. A card scrolled away mid-turn ends it: the eye has moved on, to the next. */
const DWELL = 80;
function stage(waiting) {
  const S = { left: new Set(waiting), since: new Map(), cur: null, busy: 0, fling: 0, raf: 0, wait: 0, ready: false, y: scrollY, t: performance.now(), io: null, stop: () => {} };
  STAGE = S;
  /* a card waits for its pictures too: its light can't come on over one that hasn't arrived */
  const drawn = el => $$('.cv', el).every(i => i.hasAttribute('src') && i.complete);
  const shown = el => { const r = el.getBoundingClientRect(), h = innerHeight; return Math.max(0, Math.min(r.bottom, h) - Math.max(r.top, 0)) / Math.min(r.height, h); };
  const done = () => { clearTimeout(S.busy); S.busy = 0; if (S.cur) S.cur.classList.remove('playing'); S.cur = null; };
  const next = () => {
    if (STAGE !== S) return;
    const t = performance.now();
    if (S.cur && shown(S.cur) < .25) done();
    S.left.forEach(el => { if (shown(el) < .45 || !drawn(el)) S.since.delete(el); else if (!S.since.has(el)) S.since.set(el, t); });
    if (S.busy || S.fling || !S.ready) return;
    const now = [...S.since].filter(([, t0]) => t - t0 >= DWELL).map(([el]) => ({ el, r: el.getBoundingClientRect() })).sort((a, b) => (Math.abs(a.r.top - b.r.top) > 48 ? a.r.top - b.r.top : a.r.left - b.r.left));
    if (!now.length) { if (S.since.size) { clearTimeout(S.wait); S.wait = setTimeout(soon, Math.min(...S.since.values()) + DWELL - t); } return; }
    const { el } = now[0]; S.left.delete(el); S.since.delete(el); S.io.unobserve(el);
    S.cur = el; el.classList.add('seen', 'playing'); PLAYED.add(el.dataset.card);
    /* a cover hands on its turn while its light is still rising, so the lights follow one another */
    S.busy = setTimeout(() => { done(); next(); }, 180);
  };
  const soon = () => { if (!S.raf) S.raf = requestAnimationFrame(() => { S.raf = 0; next(); }); };
  const onScroll = () => {
    const t = performance.now(), v = Math.abs(scrollY - S.y) / Math.max(8, t - S.t); S.y = scrollY; S.t = t;
    if (v > 2 || S.fling) { clearTimeout(S.fling); S.fling = setTimeout(() => { S.fling = 0; soon(); }, 180); } else soon();
  };
  S.io = new IntersectionObserver(soon, { threshold: [0, .3, .45, .6, .9] }); S.left.forEach(el => S.io.observe(el));
  addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', soon);
  for (const on of ['load', 'error']) $('#ways')?.addEventListener(on, soon, true);
  /* the first story waits for the composer to finish rising */
  const go = setTimeout(() => { S.ready = true; soon(); }, 700);
  S.stop = () => { clearTimeout(S.busy); clearTimeout(S.fling); clearTimeout(S.wait); clearTimeout(go); cancelAnimationFrame(S.raf); S.io.disconnect(); removeEventListener('scroll', onScroll); removeEventListener('resize', soon); $$('#ways .playing').forEach(el => el.classList.remove('playing')); };
}
function stopStage() { if (STAGE) { STAGE.stop(); STAGE = null; } }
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
  /* the first arrival of a visit rises in, line by line; coming back to it later doesn't replay that */
  const intro = !LANDED && !reducedMotion(); LANDED = true;
  return `<section class="hero${intro ? ' intro' : ''}" aria-labelledby="startH">
  <div class="hero-core">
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
  <div class="hero-under">
    <p class="hero-cap" aria-live="polite"></p>
    <div class="hero-foot rise" style="--i:2">${cont ? contHTML(cont) : ''}<div id="statusSlot">${trialLine()}</div></div>
  </div>
  </div>
  <canvas class="globe" aria-hidden="true"></canvas>
  <div class="globe-dots" role="group" aria-label="Topics and their threads"></div>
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
  watchGlow(); livingWord(); renderVoice(); renderKeyBtn(); syncSend(); renderFront(); if (matchMedia('(hover: hover) and (pointer: fine)').matches) $('#seedIn')?.focus({ preventScroll: true }); }
/* the theme changed: the globe and the world card redraw in its colours (the magnet's filings follow it themselves),
   and so does every board of lamps on screen */
export function rethemeLanding() { rethemeGlobe(); if (WORLDCARD) WORLDCARD.retheme(); rethemeLamps(); }
export function stopLanding() { stopLiving(); clearTimeout(GLOW_T); if (GLOW_IO) { GLOW_IO.disconnect(); GLOW_IO = null; } stopStage(); stopGlobe(); if (WORLDCARD) WORLDCARD.destroy(); WORLDCARD = null; if (FOOT) { FOOT.destroy(); FOOT = null; } }

/* What this module does when the page starts. main.js runs these in order, after every module has loaded. */
export function init() {
DOORS = [...FRONT, ...EARLIER];
SEED_KINDS = new Map(DOORS.map(d => [topicKey(d.t), kindOf(d.k)]));
document.addEventListener('input', e => { if (/** @type {HTMLElement} */ (e.target).id !== 'seedIn') return; growSeed(); syncSend(); heard(); const err = $('#seedErr'); if (err && err.textContent) err.textContent = ''; });
/* Enter starts reading, Shift+Enter breaks the line, and a word mid-composition (an IME) is left alone */
document.addEventListener('keydown', e => { if (/** @type {HTMLElement} */ (e.target).id === 'seedIn' && e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('#seedForm')?.requestSubmit(); } });
}
