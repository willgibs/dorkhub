/* ================= the front page: one composer to start from, and ways in below it =================
   Its job is to get a visitor into their first page. The globe behind the composer (13-globe.js) and the cards
   below it lead into the front page's topics, chosen and drawn by hand (lib/front.js; the build puts the
   topics in FRONT, the cards in CARDS). Each opens a page written ahead of time. Surprise me, and the doors a paused or used-up page offers, open only those, and the pages
   written before them (EARLIER): free and instant. */
import { CARDS as SIZES, EARLIER, FOOT, FRONT, THREADS } from 'dorkhub:build';
import { capFirst, clip } from '../shared/article.js';
import { asksQuestion, routeOf, topicKey } from '../shared/world.js';
import { cardCover, cover } from '../shared/covers.js';

import { LENSES, kattr, kindOf } from './01-data.js';
import { $, $$, esc, isDark, reducedMotion, store } from './02-util.js';
import { ic } from './03-icons.js';
import { CUR, curMove, inView, onMove, openTopic, pageOf, worldCount } from './04-pages.js';
import { worldIndex } from './05-render.js';
import { renderVoice, trialLine } from './09-start.js';
import { globeName, mountGlobe, stopGlobe, tellGlobe } from './13-globe.js';
import { closeOffers } from './13-suggest.js';
import { leaveCard, mountWorldCard, worldSum } from './11-world.js';
import { tipAttrs } from './14-map-tips.js';
import { renderKeyBtn } from './15-keys.js';
import { FIRST } from './16-router.js';
export const DOORS = [...FRONT, ...EARLIER];
/* the cards: each is a topic, with its picture's words, at its size in each layout */
const CARDS = SIZES.map(c => ({ ...FRONT.find(f => f.t === c.t), ...c }));
/* Surprise me opens a page written ahead of time, so it's free and instant */
export function surprise() {
  /* the composer's whole edge lights: a page is asked for */
  $('#seedBox')?.classList.add('go');
  openTopic(DOORS[Math.floor(Math.random() * DOORS.length)].t, { via: 'start' });
}
/* the page you were last on waits under the composer, with a mark of its own: it reopens where you left off */
const contHTML = p => `<a class="door door-cont" href="${esc(routeOf(p.req))}" data-goto="${esc(p.id)}"${kattr(p.kind)} data-tip="Continue where you left off"><span class="dc-mark" aria-hidden="true">${ic('play')}</span><span class="sr">Continue </span><span class="dc-t">${esc(clip(p.title, 34))}</span></a>`;

/* ================= ways in: the cards, and a reader's world =================
   Each card is a cover (lib/front.js): a picture, edge to edge, that leads into one topic, with only its kind and its
   title, which links to the page (Will, 2026-10-16: the pictures are the point, and a visitor clicks in to find out
   what they show). A reader's own world takes the last slot. */
const slugOfCard = t => topicKey(t).replace(/[^a-z0-9]+/g, '-');
/* a card's light comes on once a visit, on its turn (see stage); without motion every card shows lit */
const PLAYED = new Set();
const motionOK = () => !reducedMotion() && typeof IntersectionObserver === 'function';
/* a card's size in each layout, and what a wide screen's says under its title */
const sizes = c => `wc-${c.size}${c.tab ? ` wc-tab-${c.tab}` : ''} ${c.desk ? `wc-desk-${c.desk}` : 'wc-extra'}`;
const hook = text => `<p class="wc-hook">${esc(text)}</p>`;
function wayHTML(c) {
  const href = routeOf({ title: c.t, lens: 'encyclopedic', q: asksQuestion(c.t), ctx: '', bridge: null });
  const slug = slugOfCard(c.t); const go = `href="${esc(href)}" data-way="${esc(c.t)}"`;
  /* the whole card opens its page; the arrow in its corner says so */
  return `<article class="wc ${sizes(c)} wc-night${PLAYED.has(slug) ? '' : ' armed'}" data-card="${slug}"${kattr(c.k)}>
  <div class="wc-art">${holdPics(cardCover(slug, c.size, c.tab, c.desk, esc(c.a)))}</div>
  <div class="wc-cap"><p class="wc-kind"><span class="kind"${kattr(c.k)}>${esc(capFirst(c.k))}</span></p><h2 class="wc-t"><a ${go}>${esc(c.t)}</a></h2>${c.desk ? hook(c.h) : ''}</div>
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
function cardOf(t) {
  const el = $(`#ways .wc[data-card="${slugOfCard(t)}"]`); if (el?.offsetParent) return { plate: el, hero: $('.wc-t a', el) };
  const name = $$('.lf-more a').find(a => topicKey(a.dataset.way) === topicKey(t)); return name ? { hero: name } : null;
}
/* ---------- a move runs both ways from the front page's other ways in ----------
   A page opened from the composer or the globe keeps that on the entry it left (04-pages.js go), so Back lands its title
   there: in the composer, on what was typed, which stays to change and send again; on the topic's name on the globe. Forward makes the same move out. Any other page, its card (16-router.js). */
const FROM = [['#seedBox', 'seed'], ['.globe-dots', 'globe']];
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
const LAST = CARDS[CARDS.length - 1];
const frontShellHTML = () => `<section class="ways" id="ways" aria-label="Ways in">
  <div class="bento">${CARDS.map(c => c === LAST && worldCount() > 0 ? worldCardHTML(c) : wayHTML(c)).join('')}</div>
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
  const grid = $('.bento'); if (!grid) return;
  /* without motion every card is lit from the start, so its dark picture is never fetched */
  if (!motionOK()) $$('.armed', grid).forEach(el => el.classList.remove('armed'));
  for (const on of ['pointerover', 'focusin']) $('#ways').addEventListener(on, warm);
  nearPics();
  /* the globe, and what lies below the fold, wait on arriving at the top for the heading and the composer to be shown;
     coming back to a place further down, everything is there first */
  const after = () => { if (!grid.isConnected) return; mountGlobe($('#view .hero'), { topics: FRONT, threads: THREADS }, new Set(worldIndex().read.keys())); const wc = $('#worldStage'); if (wc) mountWorldCard(wc); startFx(); import('./13-foot.js').then(m => m.dressFoot(), () => $('.land-foot')?.classList.add('set')); };
  if (FIRST && !(history.state && history.state.y)) requestAnimationFrame(() => setTimeout(after)); else after();
}
/* a reader's world takes the last card's slot, at its size: all of it, edge to edge */
function worldCardHTML(slot) {
  return `<article class="wc ${sizes(slot)} wc-world wc-night"><div class="wc-art"><div class="ww-map" id="worldStage"></div></div><div class="wc-cap"><p class="wc-kind"><span class="ww-you">${esc(worldSum())}</span></p><h2 class="wc-t"><a href="/world">Your world</a></h2>${hook(worldSum())}</div><span class="wc-open" aria-hidden="true">${ic('arrow')}</span></article>`;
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
    S.left.forEach(el => { if (!(shown(el) >= .45) || !drawn(el)) S.since.delete(el); else if (!S.since.has(el)) S.since.set(el, t); });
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
/* the voice's button names the voice once it is one the reader chose */
export const voiceName = () => (store.settings.lens === 'encyclopedic' ? '' : LENSES[store.settings.lens][0]);
/* send doubles as Surprise me: a dice while the box is empty, an arrow once there is something to read about */
export function syncSend() {
  const b = $('#seedGo'), i = $('#seedIn'); if (!b || !i) return;
  const go = !!i.value.trim(); if (b.dataset.mode === (go ? 'go' : 'dice')) return;
  b.dataset.mode = go ? 'go' : 'dice'; b.type = go ? 'submit' : 'button';
  if (go) delete b.dataset.act; else b.dataset.act = 'surprise';
  const label = go ? 'Start reading' : 'Surprise me'; b.dataset.tip = label; b.setAttribute('aria-label', label);
  if (go) { b.dataset.key = '↵'; } else delete b.dataset.key;
}
export function growSeed() { const i = $('#seedIn'); if (!i) return; i.style.height = 'auto'; i.style.height = `${Math.min(i.scrollHeight, 168)}px`; }
/* what you typed becomes the page title: a copy of it takes the title's place in the page transition */
export function seedMirror(v) {
  const box = $('#seedBox'), i = $('#seedIn'); if (!box || !i) return null;
  const m = document.createElement('span'); m.className = 'cmirror'; m.textContent = v.replace(/\s+/g, ' ');
  box.appendChild(m); i.style.color = 'transparent'; return m;
}
/* the mark at the foot of a wide screen's first screen, which shows none of the cards: down to them */
export const toWays = () => $('#ways').scrollIntoView({ block: 'start', behavior: reducedMotion() ? 'auto' : 'smooth' });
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
  /* the globe behind it brings up the lights of the topic it names */
  const steps = [...LIVING.slice(1).map(([t, title]) => [t, livingKind(title), title]), ['anything', '', '']]; tellGlobe(LIVING[0][1]);
  slot.style.width = `${fit(w.textContent)}px`;
  /* each word holds long enough to read, steps out softly, and the line glides to the next word's width */
  steps.forEach(([t, k, title], i) => {
    const at = 1100 + i * 1300;
    LW_T.push(setTimeout(() => { w.classList.remove('in'); w.classList.add('out'); }, at));
    LW_T.push(setTimeout(() => {
      tellGlobe(title); w.textContent = t; if (k) w.setAttribute('data-kind', kindOf(k) || k); else w.removeAttribute('data-kind');
      slot.style.width = `${fit(t)}px`; w.classList.remove('out'); void w.offsetWidth; w.classList.add('in');
      if (i === steps.length - 1) LW_T.push(setTimeout(() => { slot.style.width = ''; slot.removeAttribute('data-live'); }, 600));
    }, at + 170));
  });
}
function stopLiving() { LW_T.forEach(clearTimeout); LW_T = []; tellGlobe(''); }
/* Continue reopens the last page you read */
function doorHTML() {
  const last = pageOf(store.current), cont = last && (last.status === 'done' || last.status === 'partial') ? last : [...worldIndex().read.values()].sort((a, b) => b.last - a.last)[0];
  return cont ? contHTML(cont) : '';
}
const headingHTML = live => `Learn about <span class="sr">anything</span>${livingHTML(live)}`;
/** the front page, as this reader has it. The first arrival of a visit rises in, line by line; coming back to it later doesn't
    replay that @param {boolean} intro */
export function viewStart(intro) {
  return `<section class="hero${intro ? ' intro' : ''}" aria-labelledby="startH">
  <div class="hero-core">
  <h1 class="s-h rise" style="--i:0" id="startH" tabindex="-1">${headingHTML(intro)}</h1>
  <form class="composer rise" style="--i:1" id="seedForm" autocomplete="off">
    <div class="cbox" id="seedBox">
      <textarea id="seedIn" rows="1" maxlength="160" autocorrect="off" spellcheck="false" aria-labelledby="startH" aria-autocomplete="list" placeholder="A topic, question, or idea…" enterkeyhint="go"></textarea>
      <details class="voice cvoice"><summary class="ctool"${tipAttrs('Voice')}>${ic('voice')}<b id="seedVoice">${esc(voiceName())}</b></summary><div class="pop voice-pop"></div></details>
      <button class="send" type="button" id="seedGo" data-mode="dice" data-act="surprise"${tipAttrs('Surprise me')}><span class="sw" data-icon="dice">${ic('dice')}</span><span class="sw" data-icon="go">${ic('send')}</span></button>
      <ul class="sug" id="seedSug" role="listbox" aria-label="Suggestions" hidden></ul>
      <span class="cglow" aria-hidden="true"><i class="cg-in"><b></b></i><i class="cg-edge"><b></b></i></span>
    </div>
    <p class="seed-err" id="seedErr" aria-live="polite"></p><p class="sr" id="seedSay" aria-live="polite"></p>
  </form>
  <div class="hero-foot rise" style="--i:2">${doorHTML()}<div id="statusSlot">${trialLine()}</div></div>
  </div>
  <canvas class="globe" aria-hidden="true"></canvas>
  <div class="globe-dots" role="group" aria-label="Topics and their threads"></div>
  <button class="hero-more" type="button" data-act="ways"${tipAttrs('More topics')}><svg viewBox="0 0 26 10" aria-hidden="true"><path d="M1.5 1.5 13 8l11.5-6.5"/></svg></button>
</section>
${frontShellHTML()}
${footHTML()}`;
}
/* ================= the footer: every other page that is ready to read, and the fine print =================
   The cards show a third of what is written ahead of time; the rest close the front page as an index, in order, each a
   way in as free and instant as a card. A wide screen shows fewer cards, so the rest of their topics are here too, there
   alone. One already read keeps a point in its kind's colour. What isn't written yet has the composer, so the page ends by
   asking for it. 13-foot.js sets all this on the far side of the hero's world. */
function footHTML() {
  const cards = new Map(CARDS.map(c => [c.t, c.desk])), read = worldIndex().read; if (worldCount() > 0) cards.delete(LAST.t);
  const rest = DOORS.map(d => ({ ...d, n: FOOT[d.t] ?? d.t })).filter(d => d.n && !cards.get(d.t)).sort((a, b) => a.n.localeCompare(b.n));
  const cls = (/** @type {(string | false)[]} */ ...c) => { const on = c.filter(Boolean).join(' '); return on ? ` class="${on}"` : ''; };
  const item = d => `<li${cls(cards.has(d.t) && 'lf-extra', read.has(topicKey(d.t)) && 'read')}${kattr(d.k)}><a href="${esc(routeOf({ title: d.t, lens: 'encyclopedic', q: asksQuestion(d.t), ctx: '', bridge: null }))}" data-way="${esc(d.t)}">${esc(d.n)}</a></li>`;
  return `<footer class="land-foot">
  <nav class="lf-more" aria-labelledby="footH"><h2 id="footH">More to read</h2><ul>${rest.map(item).join('')}</ul></nav>
  <button type="button" class="lf-ask">Anything else?<svg viewBox="0 0 26 10" aria-hidden="true"><path d="M1.5 8.5 13 2l11.5 6.5"/></svg></button>
  <div class="lf-base"><span class="lf-mark" aria-hidden="true">dorkhub</span><p class="credit">Every page is written by AI and can contain mistakes, so check anything you plan to repeat. Your world stays in this browser. Visits are counted, without cookies; what you read never is.</p><a class="lf-cr" href="/licenses.txt">Credits</a></div>
</footer>`;
}
/* The front page is put in the view, or, when the page arrived with it drawn (19-first.js), kept as it stands, with what is
   this reader's added: nothing on screen is made twice, so what is already rising goes on rising, and what was typed stays */
export function drawStart() {
  const still = reducedMotion(), first = !LANDED; LANDED = true;
  if (!first || !$('#view > .hero')) { $('#view').innerHTML = viewStart(first && !still); return; }
  if (still) { $('#view > .hero').classList.remove('intro'); $('#startH').innerHTML = headingHTML(false); }
  $('.hero-foot').insertAdjacentHTML('afterbegin', doorHTML()); $('#seedVoice').textContent = voiceName();
  if (worldCount() > 0) { $('.bento').lastElementChild.outerHTML = worldCardHTML(LAST); $('.land-foot').outerHTML = footHTML(); }
}
/* with a mouse, the caret is already waiting in the composer; a phone keeps its keyboard down until asked */
/** @param {boolean} [popped] shown by Back or Forward: only then does the composer get the reader's words back */
export function startLanding(popped = false) {
  /* back from a page asked for here, what was typed is in the composer again (homeEnd); a fresh visit to the same
     entry (the wordmark, say) starts empty */
  AT = (history.state && history.state.at) || null; const i = $('#seedIn');
  if (popped && AT && AT.k === 'seed' && i) { i.value = AT.t; growSeed(); syncSend(); }
  if (i && innerWidth < 360) i.placeholder = 'Ask anything…';
  livingWord(); renderVoice(); renderKeyBtn(); syncSend(); renderFront(); if (matchMedia('(hover: hover) and (pointer: fine)').matches) $('#seedIn')?.focus({ preventScroll: true }); }
export function stopLanding() { closeOffers(); stopLiving(); stopStage(); stopGlobe(); leaveCard(); }

/* What this module does when the page starts. main.js runs these in order, after every module has loaded. */
export function init() {
document.addEventListener('input', e => { if (/** @type {HTMLElement} */ (e.target).id !== 'seedIn') return; growSeed(); syncSend(); const err = $('#seedErr'); if (err && err.textContent) err.textContent = ''; });
/* Enter starts reading, Shift+Enter breaks the line, and a word mid-composition (an IME) is left alone */
document.addEventListener('keydown', e => { if (/** @type {HTMLElement} */ (e.target).id === 'seedIn' && e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('#seedForm')?.requestSubmit(); } });
}
