/* ================= what you've read: one index over your world, rebuilt only when it changes ================= */
import { capFirst, cardsOf, clip, emphasis, hookOf, inlineHTML, keyOf, parseArticle, plain, quietRuns, splitLink, yearOf, typeset } from '../shared/article.js';
import { linksFrom, routeOf, topicKey } from '../shared/world.js';
import { placeKeyOf } from '../shared/atlas.js';
import { LENS_PHRASE, kattr, kindOf } from './01-data.js';
import { $, $$, KEPT, afterMotion, announce, become, changed, errText, esc, fitWord, leave, minWidth, reducedMotion, save, store, toast, tokenMs, write } from './02-util.js';
import { ic } from './03-icons.js';
import { orbHTML, waitHTML } from './03-orbs.js';
import { ACTIVE, CUR, REV, curTrail, isLive, pageInput, pageOf, parsed, shownTitle, titleLocked } from './04-pages.js';
import { codeOf, paintDoubt, paintEnd, paintTools, readingsHTML, stateOf, toolStateHTML } from './06-page-end.js';
import { renderSide } from './10-tools.js';
import { worldGrew } from './11-world.js';
import { renderWorldBtn, syncFab } from './12-chrome.js';
import { plateSlotHTML } from './13-landing.js';
import { tipAttrs } from './14-map-tips.js';
import { GUARD, VIEW, guardHTML } from './16-router.js';
export let WV = 0;                       // bumps whenever a page finishes, is saved or leaves
let WIDX = null;
export const touchWorld = () => { WV++; };
/* read topics by key (the page you'd open for each), and which of your pages link to each topic */
export function worldIndex() {
  if (WIDX && WIDX.v === WV) return WIDX;
  const read = new Map(), back = new Map();
  for (const p of Object.values(store.pages)) {
    if (p.status !== 'done' && p.status !== 'partial') continue;
    const k = placeKeyOf(p); const ex = read.get(k); if (!ex || (p.last || 0) > (ex.last || 0)) read.set(k, p);
    for (const [lk] of p.links || []) { let a = back.get(lk); if (!a) back.set(lk, a = []); if (!a.includes(p.id)) a.push(p.id); }
  }
  return (WIDX = { v: WV, read, back });
}
/* pages read before Dorkhub kept their links get them in the background, a few at a time */
export function backfillLinks() {
  const todo = Object.values(store.pages).filter(p => !p.links && p.text && (p.status === 'done' || p.status === 'partial'));
  if (!todo.length) return;
  const idle = window.requestIdleCallback || (f => setTimeout(() => f(/** @type {IdleDeadline} */ ({ timeRemaining: () => 8 })), 60));
  const run = d => { while (todo.length && d.timeRemaining() > 2) { const p = todo.shift(); p.links = linksFrom(parseArticle(p.text, false), p); } touchWorld(); if (todo.length) idle(run); else { save(); renderSide(); } };
  idle(run);
}
/* every topic a page links, by key, in the order they appear */
function linksOf(p) {
  const A = parsed(p); if (A._links) return A._links;
  const out = new Map(); const grab = s => { for (const m of String(s).matchAll(/\[\[([^\]]+)\]\]/g)) { const [, t] = splitLink(m[1]); const k = keyOf(t); if (k && !out.has(k)) out.set(k, t); } };
  A.blocks.forEach(b => grab(b.s)); A.notes.forEach(n => grab(n.s)); A.panels.forEach(x => [x.title, ...x.heads, ...x.rows.flat()].forEach(grab));
  cardsOf(A).forEach(c => { const k = keyOf(c.target); if (k && !out.has(k)) out.set(k, c.target); });
  A._links = out; return out;
}
/* everything you've met: the pages you've read and every topic they mention (the Index) */
export function buildIndex() {
  const idx = new Map();
  const touch = (k, name) => { let e = idx.get(k); if (!e) { e = { key: k, name, gloss: '', kind: '', mentions: new Set(), page: null }; idx.set(k, e); } return e; };
  const read = Object.values(store.pages).filter(p => p.text && (p.status === 'done' || p.status === 'partial'));
  for (const p of read) {
    const A = parsed(p); const own = new Set([keyOf(p.title), keyOf(p.req.title)]);
    for (const [k, t] of linksOf(p)) { if (own.has(k)) continue; touch(k, t).mentions.add(p.id); }
    for (const [k, g] of Object.entries(A.gloss)) { const e = touch(k, g.name || k); if (!e.gloss) e.gloss = hookOf(A, k); if (!e.kind) e.kind = g.kind; }
  }
  for (const p of read) {
    const k = keyOf(p.title); const e = touch(k, p.title); e.name = p.title; if (!e.page || p.last > e.page.last) e.page = p; if (p.deck && !e.gloss) e.gloss = plain(p.deck); if (p.kind && !e.kind) e.kind = p.kind;
    const k2 = keyOf(p.req.title); const o = k2 !== k && idx.get(k2); if (o) { o.mentions.forEach(m => e.mentions.add(m)); if (!e.gloss) e.gloss = o.gloss; if (!e.kind) e.kind = o.kind; idx.delete(k2); }
  }
  return [...idx.values()];
}
/* a link is a real address, so a middle click or ⌘-click opens it in a new tab; one to a topic you've read carries a quiet mark */
function holeHTML(disp, target, p) {
  const k = keyOf(target); if (!k || (p && (keyOf(p.req.title) === k || keyOf(p.title) === k))) return emphasis(esc(disp));
  const g = p && parsed(p).gloss[k]; const kind = (g && g.kind) || '';
  const read = worldIndex().read.has(topicKey(target));
  return `<a class="hole${read ? ' read' : ''}" href="${esc(routeOf({ title: target, lens: store.settings.lens }))}" data-t="${esc(target)}"${kattr(kind)}>${emphasis(esc(disp))}</a>`;
}
export const inline = (s, p) => inlineHTML(s, esc, (shown, target) => holeHTML(shown, target, p));
/* a page has finished: its title, deck and kind settle, and its links join your world */
function finalize(p) {
  const A = parseArticle(p.text || '', false);
  p.title = clip(shownTitle(p, A), 120);
  p.deck = A.deck || p.deck; if (A.kind) p.kind = A.kind;
  p.links = linksFrom(A, p); /* where it is in Your world, if whoever filed it has said */ p.shelf = A.shelf || p.shelf || ''; touchWorld();
  if (p.id === CUR) document.title = `${p.title}: dorkhub`;
}

/* ================= smooth reveal: text glides in at a steady pace =================
   Time-based, so a 120 Hz screen reads like a 60 Hz one. It keeps up with a live writer, whose sections arrive whole, so
   it is never what a reader waits for: a page that is all there is all shown in about two seconds. */
const REV_MIN = 84, REV_MAX = 3200;   // characters a second
let revRaf = 0, revLast = 0;
function reveal(p, from = 0) { if (reducedMotion()) return; REV.set(p.id, { node: p, shown: from, from }); if (!revRaf) { revLast = performance.now(); revRaf = requestAnimationFrame(revealLoop); } }
function revealLoop(now) {
  revRaf = 0; const dt = Math.min(.1, Math.max(0, (now - revLast) / 1000)); revLast = now;
  for (const [id, r] of REV) {
    const target = (r.node.text || '').length; const backlog = target - r.shown;
    if (backlog > 0) r.shown = pastQuiet(r, Math.min(target, r.shown + Math.max(REV_MIN, Math.min(REV_MAX, backlog * 5)) * dt), target);
    const finished = r.node.status !== 'digging' && r.shown >= target;
    if (finished) REV.delete(id);
    if (backlog > 0 || finished) paint(r.node, !finished);
    if (finished) pageDone(r.node);
  }
  if (REV.size) revRaf = requestAnimationFrame(revealLoop);
}

/* lines a reader never sees are passed over at once (quietRuns), so a page that arrives whole shows its first words with
   its head, not half a second after it, and a page being written never falls behind on them */
function pastQuiet(r, at, max) {
  const t = r.node.text || ''; if (!r.q || r.q.len !== t.length) r.q = { len: t.length, runs: quietRuns(t) };
  for (const [a, b] of r.q.runs) if (at >= a && at < b) return Math.min(max, b);
  return at;
}

/* ================= writing a page ================= */
export const secFor = id => { const s = $('.chamber'); return s && s.dataset.pid === id ? s : null; };
/* text that arrived whole (written ahead of time, or already written for someone) still reveals the way a live page does,
   from under its title and deck when the page arrived with those drawn */
export function fill(p, text, drawn = false) {
  p.text = text; p.status = 'done'; p.error = null; p.errorCode = null; finalize(p); changed(p);
  reveal(p, drawn ? /^(?:#.*\n)?(?:>.*\n)?/.exec(text)[0].length : 0); paint(p); if (!REV.has(p.id)) pageDone(p);
}
export async function generate(p, { fresh = false } = {}) {
  if (ACTIVE.has(p.id)) return;
  /* a page written again keeps what it had until the new one is in: running out of free pages, a dropped connection or
     Stop leaves the reader the page they were reading */
  const had = p.text ? { ...p } : null; if (had) KEPT.set(p.id, had);
  p.status = 'digging'; p.text = ''; p.error = null; p.errorCode = null; p.doubts = null; p.keep = ''; p.peeks = []; p.unfolds = {}; p.reveals = null;
  reveal(p, 0); paint(p);
  const ctl = new AbortController(); ACTIVE.set(p.id, ctl);
  if (ACTIVE.size > 2) { const [oldId, oldCtl] = ACTIVE.entries().next().value; if (oldId !== p.id) oldCtl.abort(); }
  let queued = false, whole = false;
  try {
    const input = pageInput(p); p.wlens = input.lens; /* the voice this text is in */
    const res = await write('page', input, {
      signal: ctl.signal, fresh,
      onText: ({ text }) => { p.text = text; if (!REV.has(p.id) && !queued) { queued = true; requestAnimationFrame(() => { queued = false; paint(p, true); }); } },
    });
    p.text = res.text; p.status = res.truncated ? 'partial' : 'done'; whole = true; finalize(p);
  } catch (e) {
    const code = (e && e.code) || 'upstream_error';
    p.text = typeof e?.text === 'string' ? e.text : '';
    if (code === 'refused') p.text = '';
    if (code === 'cancelled') p.status = p.text ? 'partial' : 'empty';
    else { p.status = p.text ? 'partial' : 'error'; p.error = errText(code); p.errorCode = code; }
    const kept = KEPT.get(p.id);   /* what it was, or what another tab has written since */
    if (kept) { become(p, kept); if (had && code !== 'cancelled') toast(`${errText(code)} The page you had is still here.`, 6000); }
    else if (p.text) finalize(p);
    REV.delete(p.id);
  } finally {
    ACTIVE.delete(p.id); if (KEPT.delete(p.id) && !whole) save(); else changed(p);
    if (!REV.has(p.id)) { paint(p); pageDone(p); }
  }
}
/* a page finished revealing: Your world grows (quietly: only its count moves while you read) */
function pageDone(p) {
  if (p.status !== 'done' && p.status !== 'partial') return;
  touchWorld(); renderWorldBtn(true); if (VIEW === 'page') syncFab(); worldGrew(p);
}

/* ================= keyed rendering: elements are created once, then only updated ================= */
export function setHTML(el, h) { if (el._h !== h) { el.innerHTML = h; el._h = h; } }
export function place(parent, el, prev) { const want = prev ? prev.nextSibling : parent.firstChild; if (want !== el) parent.insertBefore(el, want); }
export function patch(container, items, animate = true) {
  const existing = new Map(); for (const el of container.children) if (el.dataset.k) existing.set(el.dataset.k, el);
  let prev = null;
  for (const it of items) {
    let el = existing.get(it.k);
    if (!el) { el = document.createElement(it.tag || 'div'); el.dataset.k = it.k; el.className = ((it.cls || '') + (animate && !reducedMotion() ? ' enter' : '')).trim(); }
    else { existing.delete(it.k); const want = ((it.cls || '') + (el.classList.contains('enter') ? ' enter' : '') + (el.classList.contains('leaving') ? ' leaving' : '')).trim(); if (el.className !== want) el.className = want; }
    if (it.role && el.getAttribute('role') !== it.role) el.setAttribute('role', it.role);
    if (it.attrs) for (const [a, v] of Object.entries(it.attrs)) if (el.getAttribute(a) !== v) el.setAttribute(a, v);
    if (it.fill) it.fill(el); else if (it.ink != null) inkHTML(el, it.html, it.ink); else setHTML(el, it.html);
    place(container, el, prev); prev = el;
  }
  existing.forEach(el => el.remove());
}
const UF_LABEL = { simpler: 'In plainer words', deeper: 'One level deeper', example: 'For example', counter: 'The counterpoint' };
/** a page's own part of the view. `first` is a head already written (19-first.js) @param {any} p @param {{ where: string, main: any[] }} [first] */
export function chamberHTML(p, first = { where: '', main: [] }) {
  return `<section class="chamber" data-pid="${esc(p.id)}" aria-label="${esc(p.title)}">
  <article class="article">
    <header class="a-head">${plateSlotHTML(p)}<div class="h-row"><p class="where">${first.where}</p><div class="tools" role="toolbar" aria-label="Page tools"></div></div><div class="h-main">${first.main.map(m => `<${m.tag} data-k="${m.k}" class="${m.cls} enter"${m.k === 'title' ? ' tabindex="-1"' : ''}>${m.html}</${m.tag}>`).join('')}</div></header>
    <div class="a-body body"></div>
    <section class="a-doubt"></section>
    <div class="a-end"></div>
  </article>
</section>`;
}
export const columnHTML = (p, first) => `<div class="column" id="column">${chamberHTML(p, first)}</div><p class="colfoot">Written by AI for this topic. It can make mistakes, so <button type="button" data-act="doubt">check it against Wikipedia</button> before you repeat it.</p>`;
/* The page's colour is its kind. A new page opens in the colour of the link you followed and takes its
   own kind from its title line, at the latest in the painting that brings its first words (a slow machine can paint both
   at once); from then on the colour holds for the visit, so it never changes while you read. */
export let ACC = null;
function accentFor(p, A) {
  if (!ACC || ACC.id !== p.id) ACC = { id: p.id, kind: (p.status === 'done' && p.kind) || (p.hint && p.hint.kind) || p.kind || '', settled: p.status === 'done' };
  if (!ACC.settled && A.kind) { ACC.kind = A.kind; ACC.settled = true; }
  if (A.blocks.length) ACC.settled = true;
  return kindOf(ACC.kind) || 'concept';
}
/* the article page's looks, while they are compared (20-looks.js): it draws the body and the end, and is told after each painting */
let LOOKS = /** @type {{ body: (p: any, sec: HTMLElement, A: any, live: boolean) => boolean, after: (p: any, sec: HTMLElement) => void } | null} */ (null);
export const setLooks = (/** @type {typeof LOOKS} */ l) => { LOOKS = l; };
export function paint(p, streamOnly) { draw(p, streamOnly); const sec = secFor(p.id); if (sec && LOOKS) LOOKS.after(p, sec); }
function draw(p, streamOnly) {
  const sec = secFor(p.id); if (!sec) return;
  const A = parsed(p); const live = isLive(p);
  /* a page arrived at from outside waits for the reader's word (guard in 16-router.js) */
  if (GUARD.has(p.id)) {
    sec._guard = true; const acc = accentFor(p, A); document.documentElement.dataset.accent = acc;
    const waits = GUARD.get(p.id) === 'checking' ? [] : liftWaits(sec); const body = $('.a-body', sec); const was = body._h;
    paintHead(p, sec, A, true); setHTML(body, guardHTML(p)); setHTML($('.a-end', sec), ''); setHTML($('.tools', sec), '');
    if (waits.length) { if (body._h !== was && body.firstElementChild) body.firstElementChild.classList.add('enter'); body.append(...waits); letGo(waits); }
    return;
  }
  if (sec._guard) { sec._guard = false; for (const s of ['.a-body', '.a-end', '.tools']) { const el = $(s, sec); el.innerHTML = ''; el._h = null; } }
  /* a page that has stopped waiting (it failed, or was paused) lets its wait go before its state arrives */
  if (!live) letGo(liftWaits(sec));
  const art = $('.article', sec); if (art.getAttribute('aria-busy') !== String(live)) { art.setAttribute('aria-busy', String(live)); if (!live && p.status === 'done' && p.id === CUR) announce(`${shownTitle(p, A)}: page ready.`); }
  const acc = accentFor(p, A); if (document.documentElement.dataset.accent !== acc) document.documentElement.dataset.accent = acc;
  paintHead(p, sec, A, live); if (!LOOKS?.body(p, sec, A, live)) { paintBody(p, sec, A, live); paintEnd(p, sec, A, live); }

  if (!streamOnly) {
    paintTools(p, sec); paintDoubt(p, sec);
  }
}
/* the page you came here from, by following one of its links, its cards or its questions; nothing when you started here */
let FROM_VIA;
export function fromOf(p) {
  const t = curTrail(); if (!t) return null;
  for (let i = t.steps.length - 1; i >= 0; i--) { const [pid, , from, via] = t.steps[i]; if (pid !== p.id) continue; const f = from && from !== p.id && FROM_VIA.has(via) ? pageOf(from) : null; return f && f.title ? f : null; }
  return null;
}
/* A state arrives as text does: the wait leaves where it stood, lifted out of the flow before anything else moves, while
   the state's sentence and readings enter; nothing snaps. A guard takes the lifted lines out while it replaces the body,
   then puts them back and lets them go. */
function liftWaits(sec) {
  const waits = $$('.a-body > .status-line:not(.lifted)', sec);
  for (const el of waits) if (!lift(el)) el.remove();
  return waits.filter(el => el.classList.contains('lifted'));
}
/* a wait, out of the flow where it stands, so it can leave without moving anything; false when it can only go at once,
   as a page's own wait does if the page's words came before it had faded in (it waits for the page to land) */
function lift(el) {
  if (reducedMotion() || !el.offsetParent || (el._born && performance.now() - el._born < tokenMs('--d-slow'))) return false;
  const r0 = el.getBoundingClientRect();
  Object.assign(el.style, { position: 'absolute', top: '0px', left: '0px', width: `${r0.width}px`, margin: '0' });
  const r1 = el.getBoundingClientRect(); el.style.top = `${r0.top - r1.top}px`; el.style.left = `${r0.left - r1.left}px`;
  delete el.dataset.k; el.removeAttribute('role'); el.setAttribute('aria-hidden', 'true'); el.classList.add('lifted');
  return true;
}
const letGo = waits => waits.forEach(el => leave(el, () => el.remove()));
/* The head: what kind of topic this is and the page's tools on one quiet row, then the title (already
   there, from the link you clicked) and the deck. */
export function headParts(p, A, live) {
  /* a page that can't simply be read names its state beside its kind, and says what is true where the deck goes; its
     title is what the reader asked for, whole (a page's own title, shortened to keep, is the writer's to give) */
  const st = stateOf(p);
  /* in the designs being compared, what was asked stands until the writer's own title is whole, so it never grows by a line */
  const unnamed = !!LOOKS && live && !A.deck && !A.blocks.length && !REV.get(p.id)?.from && !titleLocked(p);
  const title = (st && !A.title) || unnamed ? capFirst(p.req.title) : shownTitle(p, A);
  const kind = unnamed ? '' : A.kind || (ACC && ACC.id === p.id && ACC.kind) || p.kind || '';
  const lens = p.req.lens !== 'encyclopedic' && LENS_PHRASE[p.req.lens] ? LENS_PHRASE[p.req.lens] : '';
  const from = fromOf(p);
  const where = `${kind ? `<span class="kind"${kattr(kind)}>${esc(capFirst(kind))}</span>` : ''}${st ? `<span class="lbl st-l">${esc(st.label)}</span>` : ''}${p.req.bridge ? '<span class="kind plain">A connecting page</span>' : ''}${lens ? `<span class="kind lens">${esc(lens)}</span>` : ''}${from ? `<a class="from" href="${esc(routeOf(from.req))}" data-goto="${esc(from.id)}"${kattr(from.kind)}><span>From</span><b>${esc(clip(from.title, 44))}</b></a>` : ''}`;
  /** @type {any[]} */ const main = []; const head0 = live && !A.blocks.length && !REV.get(p.id)?.from;
  main.push({ k: 'title', tag: 'h1', cls: `a-title${titleSize(title)}`, html: esc(title) });
  /* a state's own sentence and readings stand where the deck and the key facts go */
  if (st) {
    main.push({ k: 'st-deck', tag: 'p', cls: 'deck st-deck', html: esc(st.deck) });
    if (st.readings.length) main.push({ k: 'st-r', tag: 'dl', cls: 'readings st-r', html: readingsHTML(st.readings) });
  } else {
    /* the link's hook stands in for the deck until the real deck has caught up with it, so it never shrinks and regrows */
    const seedDeck = live && p.hint && p.hint.gloss ? p.hint.gloss : '';
    const deckDone = !!(A.wait || A.blocks.length || Object.keys(A.gloss).length || A.keyFacts.length);
    if (A.deck && !(seedDeck && plain(A.deck).length < seedDeck.length && !deckDone)) main.push({ k: 'deck', tag: 'p', cls: 'deck', html: inline(A.deck, p), ink: head0 });
    else if (seedDeck) main.push({ k: 'deck', tag: 'p', cls: 'deck seed', html: esc(capFirst(seedDeck)) });
    /* the line of key facts under the deck, shown once its three are in (or the plan has begun), so it never reflows */
    const factsIn = A.keyFacts.length >= 3 || (A.keyFacts.length >= 2 && (!live || A.blocks.length > 0 || Object.keys(A.gloss).length > 0));
    if (factsIn) main.push({ k: 'keyfacts', tag: 'dl', cls: 'keyfacts', html: A.keyFacts.map(f => `<div><dt>${esc(f.label)}</dt><dd>${esc(capFirst(plain(f.value)))}</dd></div>`).join('') });
  }
  return { where, main };
}
function paintHead(p, sec, A, live) {
  const head = $('.a-head', sec), { where, main } = headParts(p, A, live);
  setHTML($('.where', head), where); patch($('.h-main', head), main);
  const h1 = $('.a-title', head); if (h1 && !h1.hasAttribute('tabindex')) h1.setAttribute('tabindex', '-1');
  watchHead(head); fitHead(head);
}
/* The head is designed for whatever the writer sends, not for the lengths a prompt asks for (Will, 2026-10-19: rules
   in a prompt are fickle across models; the design has to hold the outliers). A title is set by its length, so a long
   one (a question, say) takes two or three lines at a smaller size rather than four or five large. */
const titleSize = t => { const n = [...t].length; return n > 90 ? ' t-xl' : n > 44 ? ' t-l' : n > 24 ? ' t-m' : ''; };
/* No word is broken where a layout can make room for it whole (Will, 2026-11-18: in pages made of generated words,
   "any medium-length word or longer" must never break the layout). The page you came from stands whole beside the
   tools, or takes a line of its own under them; a title whose longest word is wider than the column is set smaller
   until that word fits, by up to a third, and past that keeps its size and breaks the word at a syllable; the key
   facts sit side by side when every value fits on one line, as rows of label and value when one doesn't, and each
   label over its value when a word in either is too wide for its side of the row. All are measured before the frame
   is painted, and again when the column changes width or the fonts arrive. */
function fitHead(head) {
  const w = head.clientWidth, row = $('.h-row', head), where = $('.where', head), h1 = $('.a-title', head);
  const sig = `${w}|${where ? where.textContent : ''}|${h1 ? h1.textContent + h1.className : ''}`;
  if (w && head._fit !== sig) {
    head._fit = sig;
    if (row && where) {
      const b = $('.from b', row); delete row.dataset.fit; if (b) { b.removeAttribute('data-hy'); b._fw = ''; }
      if (where.scrollWidth > where.clientWidth + 1) { row.dataset.fit = 'below'; if (b) fitWord(b); }
    }
    if (h1) fitTitle(h1);
  }
  const kf = $('.keyfacts', head); if (kf) fitFacts(kf);
}
/* a title's widest word first takes the column's width, past the title's own measure, then fitWord */
function fitTitle(h1) {
  delete h1.dataset.fit; h1._fw = ''; h1.style.fontSize = ''; h1.removeAttribute('data-hy');
  if (minWidth(h1) > h1.getBoundingClientRect().width + .01) h1.dataset.fit = 'wide';
  fitWord(h1, .66);
}
function fitFacts(dl) {
  const w = dl.clientWidth; const sig = `${dl._h}|${w}`; if (!w || dl._fit === sig) return; dl._fit = sig;
  const cells = $$('dt, dd', dl); for (const c of cells) { c.removeAttribute('data-hy'); c._fw = ''; } dl.removeAttribute('data-stack');
  dl.dataset.fit = 'across'; if (dl.scrollWidth <= w + 1) return;
  dl.dataset.fit = 'down'; if (dl.scrollWidth <= w + 1 && !(cells[0] && cells[0].offsetWidth > w * .4)) return;
  dl.setAttribute('data-stack', ''); for (const c of cells) fitWord(c);
}
/* While a page waits for its first words, its head grows above the wait (the writer's deck, then the key facts): the
   wait glides down to its new place on the motion scale, instead of jumping there. */
function watchHead(head) {
  if (head._ro || typeof ResizeObserver !== 'function') return;
  head._ro = new ResizeObserver(([e]) => {
    const w = Math.round(e.contentRect.width), h = Math.round(e.contentRect.height), dh = w === head._w && head._hh ? h - head._hh : 0; head._hh = h;
    const st = dh && !reducedMotion() ? $('.a-body > .status-line.first:not(.lifted)', head.closest('.chamber')) : null;
    if (st) st.animate([{ transform: `translateY(${-dh}px)` }, { transform: 'none' }], { duration: tokenMs('--d-medium'), easing: getComputedStyle(st).getPropertyValue('--ease-out').trim() || 'ease-out', composite: 'add' });
    if (w === head._w) return; head._w = w; requestAnimationFrame(() => { fitHead(head); for (const t of $$('.a-end .cd-t', head.closest('.chamber') || head)) fitWord(t, .66); });
  });
  head._ro.observe(head);
}

/* ================= the soft frontier: the newest words resolve in, then settle into plain text =================
   While a block is being written, each new stretch of text is wrapped in a span that fades in from the
   moment it arrived (a negative animation-delay keeps the fade going across rebuilds). Arrivals are
   grouped into 70 ms beats, so a block carries at most a handful of spans; older text is plain. */
const INK_MS = 420, INK_BEAT = 70;
function inkHTML(el, html, tip) {
  const now = performance.now(); const st = el._ink;
  if (st && !tip && now - st.last < INK_MS) tip = true;
  if (!tip || reducedMotion()) { if (st) { el._ink = null; el._h = null; } setHTML(el, html); return; }
  if (el._h === html) return;
  el.innerHTML = html; el._h = html;
  const len = el.textContent.length; const s = st || (el._ink = { len: 0, marks: [], last: 0 });
  const beat = Math.floor(now / INK_BEAT) * INK_BEAT;
  if (len < s.len) s.marks = [];
  else if (len > s.len && (!s.marks.length || s.marks[s.marks.length - 1][1] !== beat)) { s.marks.push([s.len, beat]); s.last = now; }
  s.len = len; s.marks = s.marks.filter(([, b]) => now - b < INK_MS);
  if (!s.marks.length) return;
  /** @type {[Text, number][]} */
  const texts = []; const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let t, pos = 0;
  while ((t = /** @type {Text} */ (walk.nextNode()))) { texts.push([t, pos]); pos += t.data.length; }
  for (let r = s.marks.length - 1; r >= 0; r--) {
    const [from0, born] = s.marks[r]; const to0 = r + 1 < s.marks.length ? s.marks[r + 1][0] : len;
    for (let x = texts.length - 1; x >= 0; x--) {
      const [tn, at] = texts[x]; const end = at + tn.data.length; if (end <= from0 || at >= to0) continue;
      const a = Math.max(from0, at) - at, b = Math.min(to0, end) - at;
      const mid = a > 0 ? tn.splitText(a) : tn; if (b - a < mid.data.length) mid.splitText(b - a);
      const span = document.createElement('span'); span.className = 'ink'; span.style.animationDelay = `-${Math.round(now - born)}ms`;
      mid.parentNode.insertBefore(span, mid); span.appendChild(mid);
    }
  }
}

/* ================= panels: information the writer chose to lay out, drawn by us =================
   Each panel streams in like the text: its frame appears with the opener, rows rise in as they are
   finished, and the label shimmers until the panel is done. A guess keeps its answer until asked. */
const VERDICT = { accepted: 'Accepted', partly: 'Partly right', disputed: 'Disputed', rejected: 'Rejected', open: 'Open' };
const verdictOf = v => { const w = String(v || '').toLowerCase(); return Object.keys(VERDICT).find(k => w.startsWith(k.slice(0, 5))) || (/part/.test(w) ? 'partly' : /unsettled|debat|unknown/.test(w) ? 'open' : ''); };
const digitsHTML = s => esc(s).replace(/[0-9]/g, (d, i) => `<span class="dg" style="--i:${i % 12}">${d}</span>`);
/* a figure's number and its unit: "17,400 tonnes" draws 17,400 large and "tonnes" small beside it */
const FIGURE = /^((?:[~≈<>±]\s?)?(?:[$£€¥]\s?)?[−-]?\d(?:[\d,.]*\d)?(?:\s?(?:%|‰|°[CF]?|×))?\+?)\s+(\S.*)$/;
const numHTML = s => { const m = FIGURE.exec(String(s).trim()); return m ? `${digitsHTML(m[1])}<small>${esc(m[2])}</small>` : digitsHTML(s); };
/* a guess's answer leads with its number when it has one ("About 29, …" → about 29), whose digits
   roll in like an odometer when the reader asks; the reel lives in CSS. The reels are for the eye and hidden
   from screen readers, which hear the phrase once, whole, from hidden text (digits in boxes of their own are
   read one by one, "about 2 9") */
const ANSWER = /^(?:(about|around|roughly|nearly|almost|over|under|more than|less than|fewer than|only|just|some|exactly)\s+)?([−-]?\d(?:[\d,.]*\d)?(?:\s?(?:%|‰|×))?)(?:\s(million|billion|trillion|thousand|hundred|percent|per cent))?(?=$|[\s,.;:)])/i;
const reelHTML = s => { let i = 0; return esc(s).replace(/[0-9]/g, d => `<span class="odo" style="--d:${d};--i:${i++}">${d}</span>`); };
const row = (k, html, extra = {}) => ({ k, cls: 'pn-r', html, ...extra });
const PANEL_UI = {
  /* once the panel is whole, a skip far longer than its usual step (and a century at least) dashes the rail
     there, so even spacing never pretends the years ran evenly; it changes paint only, never the layout */
  timeline: { label: 'Timeline', tag: 'ol', rows: (p, n) => {
    const ys = p.rows.map(r => yearOf(r[0])); const gap = i => (p.done && ys[i] != null && ys[i + 1] != null ? Math.abs(ys[i + 1] - ys[i]) : null);
    const gs = p.rows.map((_, i) => gap(i)).filter(g => g != null).sort((a, b) => a - b); const usual = gs.length ? gs[(gs.length - 1) >> 1] : 0;
    return p.rows.map((r, i) => { const g = gap(i); return row('r' + i, `<b class="pn-k">${esc(r[0])}</b><span>${inline(r[1] || '', n)}</span>`, { tag: 'li', cls: g != null && g >= 100 && g >= 4 * Math.max(usual, 1) ? 'pn-r pn-gap' : 'pn-r' }); });
  } },
  facts: { label: 'At a glance', tag: 'dl', rows: (p, n) => p.rows.map((r, i) => row('r' + i, `<dt>${inline(r[0], n)}</dt><dd>${inline(r.slice(1).join(' · '), n)}</dd>`)) },
  steps: { label: 'How it works', tag: 'ol', rows: (p, n) => p.rows.map((r, i) => row('r' + i, `<b>${inline(r[0], n)}</b>${r[1] ? `<span>${inline(r.slice(1).join(' · '), n)}</span>` : ''}`, { tag: 'li' })) },
  compare: { label: 'Side by side', tag: 'div', role: 'table', rows: (p, n) => {
    const cols = Math.min(3, Math.max(p.heads.length, ...p.rows.map(r => r.length - 1), 2)); const cell = (h, role) => `<span role="${role}">${h}</span>`;
    const heads = Array.from({ length: cols }, (_, i) => cell(inline(p.heads[i] || '', n), 'columnheader'));
    return [row('hd', cell('', 'columnheader') + heads.join(''), { cls: 'pn-r pn-hd', role: 'row' }), ...p.rows.map((r, i) => row('r' + i, cell(inline(r[0], n), 'rowheader') + Array.from({ length: cols }, (_, c) => cell(inline(r[c + 1] || '', n), 'cell')).join(''), { role: 'row' }))];
  } },
  theories: { label: 'The explanations', tag: 'ul', rows: (p, n) => p.rows.map((r, i) => { const v = verdictOf(r[2]); return row('r' + i, `<p class="pn-th"><b>${inline(r[0], n)}</b>${v ? `<em class="pn-v" data-v="${v}">${VERDICT[v]}</em>` : ''}</p><span>${inline(r[1] || '', n)}</span>`, { tag: 'li', cls: v === 'rejected' ? 'pn-r is-out' : 'pn-r' }); }) },
  figures: { label: 'By the numbers', tag: 'dl', rows: (p, n) => p.rows.map((r, i) => row('r' + i, `<dt class="pn-num">${numHTML(r[0])}</dt><dd>${inline(r.slice(1).join(' · '), n)}</dd>`)) },
  myth: { label: 'Myth and fact', tag: 'div', rows: (p, n) => p.rows.map((r, i) => { const fact = /^(actually|fact|truth|in fact|reality)/i.test(r[0]) || (i > 0 && !/^myth/i.test(r[0])); return row('r' + i, `<b>${esc(r[0])}</b><span>${inline(r.slice(1).join(' · '), n)}</span>`, { cls: `pn-r ${fact ? 'is-fact' : 'is-myth'}` }); }) },
  formula: { label: 'The equation', tag: 'div', rows: (p, n) => p.rows.map((r, i) => /^(equation|formula|law)$/i.test(r[0]) ? row('r' + i, `<code class="pn-eq">${esc(r.slice(1).join(' :: '))}</code>`, { cls: 'pn-r pn-eqr' }) : row('r' + i, `<b class="pn-sym">${esc(r[0])}</b><span>${inline(r.slice(1).join(' · '), n)}</span>`)) },
  guess: { label: 'Guess first', tag: 'div', rows: (p, n, j) => {
    const get = re => p.rows.find(r => re.test(r[0])); const q = get(/^q/i) || p.rows[0]; const a = get(/^a/i); const why = get(/^(why|because)/i);
    const open = !!(n.reveals && n.reveals[j]); const out = [];
    if (q) out.push(row('q', `<p class="pn-q">${inline(q.slice(1).join(' ') || q[0], n)}</p>`));
    if (a && !open) out.push(row('btn', `<button class="pn-reveal" type="button" data-guess="${j}" aria-expanded="false">Reveal the answer</button>`));
    if (a && open) {
      const said = a.slice(1).join(' ').trim(); const m = ANSWER.exec(said);
      const big = m ? `<span class="sr">${esc([m[1], m[2], m[3]].filter(Boolean).join(' ').toLowerCase())}</span><span aria-hidden="true">${m[1] ? `<small>${esc(m[1].toLowerCase())}</small>` : ''}${reelHTML(m[2])}${m[3] ? `<small class="after">${esc(m[3].toLowerCase())}</small>` : ''}</span>` : '';
      const rest = m ? said.slice(m[0].length) : said;
      out.push(row('a', `<div class="pn-a">${big ? `<p class="pn-big">${big}</p>` : ''}${/[\p{L}\p{N}]/u.test(rest) ? `<p class="pn-said">${inline(said, n)}</p>` : ''}</div>`));
    }
    if (why && open) out.push(row('why', `<p class="pn-why">${inline(why.slice(1).join(' '), n)}</p>`));
    return out;
  } },
  list: { label: '', tag: 'dl', rows: (p, n) => p.rows.map((r, i) => row('r' + i, `<dt>${inline(r[0], n)}</dt><dd>${inline(r.slice(1).join(' · '), n)}</dd>`)) },
};
function paintPanel(el, p, node, j) {
  const ui = PANEL_UI[p.type] || PANEL_UI.list;
  if (!el._built) { el.innerHTML = `<p class="pn-h"></p><${ui.tag} class="pn-rows"${ui.role ? ` role="${ui.role}"` : ''}></${ui.tag}>`; el._built = true; el.dataset.type = PANEL_UI[p.type] ? p.type : 'list'; }
  if (p.type === 'compare') el.style.setProperty('--n', String(Math.min(3, Math.max(p.heads.length, ...p.rows.map(r => r.length - 1), 2))));
  el.toggleAttribute('data-live', !p.done);
  const label = p.title ? inline(p.title, node) : esc(ui.label || capFirst(p.type.replace(/-/g, ' ')));
  setHTML($('.pn-h', el), `<span data-text="${esc(plain(p.title) || ui.label || p.type)}">${label}</span>`);
  patch($('.pn-rows', el), ui.rows(p, node, j));
}
export const panelItem = (p, j, node) => ({ k: 'pn' + j, tag: 'section', cls: 'panel', fill: el => paintPanel(el, p, node, j) });

/* a note that points at a topic you've read says so, quietly */
function noteItem(n, p, j) {
  const known = [...n.s.matchAll(/\[\[([^\]]+)\]\]/g)].some(m => { const k = topicKey(splitLink(m[1])[1]); return k !== placeKeyOf(p) && worldIndex().read.has(k); });
  return { k: 'n' + j, tag: 'aside', cls: 'mnote' + (known ? ' cb' : ''), html: `${known ? `<span class="ml" data-tip="Links to a topic you’ve read">${ic('loop')}</span>` : ''}${inline(n.s, p)}` };
}
/* a paragraph's expansion or a peek opens under it as one of the page's sections does: its name in small capitals on a
   rule, with a bare close at the rule's end; a peek names its topic as a card does, then the text, then the way on. One
   that didn't come through says so there, as a state (toolStateHTML). */
const xpHead = (label, close) => `<p class="xp-h"><span class="lbl">${label}</span><button class="tool ib xp-x" type="button" ${close}${tipAttrs('Close')}>${ic('x')}</button></p>`;
const xpBody = (h, node, wait) => h.status === 'error' ? toolStateHTML(codeOf(h.text)) : `<div class="xp-b">${h.text ? inline(h.text, node) : `<span class="digging">${wait}</span>`}</div>`;
function extrasItems(node, i) {
  const items = [];
  const u = node.unfolds && node.unfolds[i];
  if (u) items.push({ k: 'u', cls: 'xp', html: `${xpHead(esc(UF_LABEL[u.mode]), `data-fold="${i}"`)}${xpBody(u, node, waitHTML('composing', 'Expanding'))}` });
  (node.peeks || []).filter(p => p.after === i && p.open !== false).forEach(p => {
    items.push({ k: 'pk-' + p.key, cls: 'xp', html: `${xpHead('Peek', `data-peek-close="${esc(p.key)}"`)}<p class="xp-t">${esc(typeset(p.target))}</p>${xpBody(p, node, waitHTML('searching', 'Taking a look'))}${p.status === 'done' ? `<button class="btn ghost xp-go" type="button" data-peek-dig="${esc(p.target)}">Open the full page on ${esc(typeset(clip(p.target, 34)))}</button>` : ''}` });
  });
  return items;
}
/* ================= pictures: a page's lead picture, resolving out of dots =================
   Looked up by title (no model involved) while the page is written. As soon as the lookup says
   there is one, its slot is reserved at the picture's own shape (below the first paragraph) if the
   first paragraph is still being written; otherwise it waits for the next
   visit, so it never moves anything a reader has seen. While the picture loads, the slot holds a
   field of dots that breathe on their own clocks (transitions.dev's Pro image placeholder); once
   it has arrived, the dots take its colours and grow into a mosaic along a diagonal sweep (the
   reveal of libraries.dev's Image, MIT), and the photo itself fades in sharp over them. A picture
   seen on an earlier visit appears plainly. */
export const PICLOAD = new Set(), PICASKED = new Set(), PICAT = new Map(), PICFRESH = new Set(), PICREADY = new Map(), PICS = new Set(), PICFAIL = new Set();
export function picFor(node, A) {
  if (node.pic !== undefined || PICLOAD.has(node.id) || PICFAIL.has(node.id)) return;
  const title = titleLocked(node) ? node.title : A.deck ? shownTitle(node, A) : ''; if (!title) return;
  PICLOAD.add(node.id); PICASKED.add(node.id);
  fetch(`/api/picture?t=${encodeURIComponent(clip(title, 120))}`, { signal: AbortSignal.timeout(8000) })
    /* only an answer settles that a page has no picture: a failed ask (offline, Wikimedia busy) is made again on another visit */
    .then(r => (r.status === 200 ? r.json() : r.status < 500 && r.status !== 429 ? null : undefined)).catch(() => undefined)
    .then(p => {
      PICLOAD.delete(node.id); if (p === undefined) { PICFAIL.add(node.id); return; }
      if (!p || typeof p.src !== 'string' || !p.src.startsWith('/api/picture?')) { node.pic = null; save(); return; }
      node.pic = { src: p.src, w: +p.w || 0, h: +p.h || 0, alt: String(p.alt || ''), desc: clip(String(p.desc || ''), 200), credit: String(p.credit || ''), license: String(p.license || ''), file: String(p.file || '') };
      PICFRESH.add(node.id); save(); if (secFor(node.id)) paint(node, true);
      const img = new Image(); img.src = p.src;
      img.decode().then(() => revealPic(node, img), () => dropPic(node));
    });
}
/* The plate's shape. A landscape picture fills the column at its own shape (a 4:3 gives up a sliver top and bottom
   so the plate stays under half a screen); a tall or square one stands whole at the column's edge, with its caption beside its foot. */
const PIC_WIDE = 1.42;
function picShape(p) {
  const r = p.w && p.h ? p.w / p.h : 1.5;
  return { tall: r < 1.2, style: `--par:${(r < 1.2 ? r : Math.max(r, PIC_WIDE)).toFixed(4)}` };
}
export function picItem(p, fresh) {
  const by = [p.credit ? esc(p.credit) : 'Wikimedia Commons', esc(p.license)].filter(Boolean).join(' · ');
  const pl = picShape(p);
  return { k: 'pic', tag: 'figure', cls: `pic${pl.tall ? ' tall' : ''}`, html: `<div class="pic-box${fresh ? ' loading' : ''}" style="${pl.style}">${fresh ? '<canvas class="pic-field" aria-hidden="true"></canvas>' : ''}<img src="${esc(p.src)}" alt="${esc(p.alt)}" width="${p.w}" height="${p.h}" decoding="async"></div><figcaption>${p.desc ? `<span>${esc(p.desc)}</span>` : ''}<a href="${esc(p.file)}" target="_blank" rel="noopener noreferrer">${by}</a></figcaption>` };
}
/* the dot field: a lattice of dots, each breathing on its own tempo and phase, drawn on one canvas */
const PIC_PITCH = 5, PIC_CYCLE = 1400, PIC_SWEEP = 700;
function picField(box) {
  const cv = $('canvas', box); const w = box.clientWidth, h = box.clientHeight; if (!cv || !w || !h) return;
  const k = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(w * k); cv.height = Math.round(h * k);
  const cols = Math.max(1, Math.floor(w / PIC_PITCH)), rows = Math.max(1, Math.floor(h / PIC_PITCH));
  const ox = (w - (cols - 1) * PIC_PITCH) / 2, oy = (h - (rows - 1) * PIC_PITCH) / 2; const dots = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const x = ox + c * PIC_PITCH, y = oy + r * PIC_PITCH; dots.push({ x, y, c, r, k: .9 + Math.random() * .2, ph: Math.random() * 6000, d: Math.min(.65, .6 * (x / w + y / h) / 2 + Math.random() * .08), col: '' }); }
  const F = { box, cv, ctx: cv.getContext('2d'), k, w, h, cols, rows, dots, ink: picInk(box), t0: null, img: null };
  box._f = F; PICS.add(F); drawPic(F, reducedMotion() ? 0 : performance.now()); if (!reducedMotion()) { watchPic(F); wakePics(); }
  const pid = box.closest('.chamber')?.dataset.pid; if (pid && PICREADY.has(pid)) revealPic(null, PICREADY.get(pid), box);
}
function drawPic(F, now) {
  const { ctx, k, w, h, dots } = F; if (!ctx) return; ctx.setTransform(k, 0, 0, k, 0, 0); ctx.clearRect(0, 0, w, h);
  const rev = F.t0 == null ? -1 : (now - F.t0) / PIC_SWEEP;
  for (const d of dots) {
    const p = rev < 0 ? 0 : Math.max(0, Math.min(1, (rev - d.d) / .35));
    if (p > 0 && d.col) { const e = 1 - (1 - p) ** 3; const s = 1.6 + (PIC_PITCH + .6 - 1.6) * e; ctx.globalAlpha = .35 + .65 * e; ctx.fillStyle = d.col; ctx.fillRect(d.x - s / 2, d.y - s / 2, s, s); continue; }
    const cyc = PIC_CYCLE * d.k; const v = .5 - .5 * Math.cos(2 * Math.PI * (((now + d.ph) % cyc) / cyc));
    ctx.globalAlpha = .34 * v; ctx.fillStyle = `rgb(${F.ink})`; ctx.beginPath(); ctx.arc(d.x, d.y, .75 * v + .05, 0, 2 * Math.PI); ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (rev >= 1 && !F.handed) { F.handed = true; F.box.classList.add('reveal'); afterMotion(F.box, () => finishPic(F)); }
}
/* The loop runs only while a field is on screen: a picture waiting below the fold (or one scrolled past) asks
   for no frames until it comes back, and the dots, kept on the clock, pick up exactly where they would have been. */
let PIC_RAF = 0, PIC_IO = /** @type {IntersectionObserver | null} */ (null);
const PICSEEN = new Set();
function watchPic(F) {
  if (typeof IntersectionObserver !== 'function') { PICSEEN.add(F); return; }
  PIC_IO = PIC_IO || new IntersectionObserver(es => { for (const e of es) { const G = /** @type {any} */ (e.target)._f; if (!G) { PIC_IO?.unobserve(e.target); continue; } if (e.isIntersecting) PICSEEN.add(G); else PICSEEN.delete(G); } wakePics(); });
  PIC_IO.observe(F.box);
}
function picLoop(now) {
  PIC_RAF = 0;
  for (const F of PICS) { if (!F.box.isConnected) { PICS.delete(F); PICSEEN.delete(F); PIC_IO?.unobserve(F.box); continue; } if (!PICSEEN.has(F)) continue; const r = F.box.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight && !document.hidden) drawPic(F, now); }
  wakePics();
}
/* a field whose page has gone is let go here, so the router calls this on every move: left with its picture still
   arriving below the fold (or without motion, where nothing watches it), it would keep that whole page alive */
export function wakePics() { for (const F of PICS) if (!F.box.isConnected) { PICS.delete(F); PIC_IO?.unobserve(F.box); } for (const F of PICSEEN) if (!PICS.has(F)) PICSEEN.delete(F); if (!PIC_RAF && PICSEEN.size) PIC_RAF = requestAnimationFrame(picLoop); }
function picInk(box) { const m = /^#?([0-9a-f]{6})$/i.exec(getComputedStyle(box).getPropertyValue('--ink').trim()); const n = m ? parseInt(m[1], 16) : 0x18181b; return `${n >> 16 & 255},${n >> 8 & 255},${n & 255}`; }
/* the theme changed: a picture still arriving takes the new ink for its dots */
export function rethemePics() { for (const F of PICS) { F.ink = picInk(F.box); if (reducedMotion()) drawPic(F, 0); } }
/* the picture has arrived: its colours go to the dots, which grow into a mosaic, then the photo takes over */
function revealPic(node, img, box0) {
  if (node) PICREADY.set(node.id, img); /* kept, in case its slot is drawn after it arrives */
  const box = box0 || (node && secFor(node.id) && $('.pic-box.loading', secFor(node.id)));
  const F = box && box._f; if (!F || F.t0 != null) return;
  if (reducedMotion()) { finishPic(F); return; }
  try {
    /* each dot takes the colour of the picture where it lies */
    const oc = document.createElement('canvas'); oc.width = F.cols; oc.height = F.rows; const octx = oc.getContext('2d');
    const ir = (img.naturalWidth || 1) / (img.naturalHeight || 1), br = F.w / F.h;
    const [dw, dh] = (ir < br) ? [F.w, F.w / ir] : [F.h * ir, F.h]; const sx = F.cols / F.w, sy = F.rows / F.h;
    octx.drawImage(img, (F.w - dw) / 2 * sx, (F.h - dh) / 2 * sy, dw * sx, dh * sy);
    const px = octx.getImageData(0, 0, F.cols, F.rows).data; for (const d of F.dots) { const i = (d.r * F.cols + d.c) * 4; if (px[i + 3] > 127) d.col = `rgb(${px[i]},${px[i + 1]},${px[i + 2]})`; }
  } catch (e) { /* no colours to borrow: the dots simply give way to the picture */ }
  F.t0 = performance.now(); wakePics();
}
function finishPic(F) {
  const box = F.box; PICS.delete(F); PICSEEN.delete(F); PIC_IO?.unobserve(box); box._f = null; F.cv.remove(); box.classList.remove('loading', 'reveal'); box.classList.add('shown');
  /* the slot now looks exactly like a plain picture; tell the renderer so it doesn't redraw it */
  const fig = box.closest('figure'); const node = pageOf(box.closest('.chamber')?.dataset.pid); if (fig && node && node.pic) fig._h = picItem(node.pic, false).html;
  if (node) { PICFRESH.delete(node.id); PICREADY.delete(node.id); }
}
function dropPic(node) {
  node.pic = undefined; PICFAIL.add(node.id); save(); PICFRESH.delete(node.id); PICREADY.delete(node.id);
  const fig = secFor(node.id) && $('figure.pic', secFor(node.id)); if (fig) fig.remove();
}

/* ================= the wait for a page's first words: a row of lamps where they will be =================
   Between a click and the first words the writer plans the page: its head a line at a time, and beside it the 10 to 14
   topics it will link, sent together once the head is whole, then a pause while the body's own call begins (lib/split.js;
   medians straight to Anthropic, 2026-11-18: the deck at 1.0 s, the plan near 1.8 s, the first words at 2.6 s). Where
   the first line will be, the wait is the orb that says the writer is at work, and a row of lamps, unlit;
   each planned topic lights the next along the line, in its kind's colour, which passes through it and leaves it ink. When the words come, the row gives way to them along the same line. What is
   happening is said in words to a screen reader. A page that arrives whole has no wait. */
const LAMP_PITCH = 10;
/** @param {any} el the wait @param {string} text @param {string} orb @param {string[]} plan the planned topics' kinds @param {() => number} room its row's width */
function setStatus(el, text, orb, plan, room) {
  if (!el._built) { el.innerHTML = `<span class="wait">${orbHTML(orb)}<span class="sr"></span></span><span class="plan" aria-hidden="true"></span>`; el._built = true; }
  const c = $('canvas.orb', el); if (c.dataset.orb !== orb) c.dataset.orb = orb;
  const sr = $('.sr', el); if (sr.textContent !== text) sr.textContent = text;
  const row = $('.plan', el);
  if (!row._n) { row._n = Math.max(12, Math.floor(room() / LAMP_PITCH)); row.innerHTML = '<i></i>'.repeat(row._n); row._k = 0; row._at = 0; }
  /* topics that arrive together (the plan comes whole) light one after another, a stagger apart, as one sweep */
  const now = performance.now(), step = row._k < plan.length && !reducedMotion() ? tokenMs('--d-stagger') : 0;
  for (; row._k < Math.min(plan.length, row._n); row._k++) {
    const i = row.children[row._k], k = kindOf(plan[row._k]); row._at = Math.max(now, row._at + step);
    if (k) i.dataset.kind = k; if (row._at > now) i.style.animationDelay = `${Math.round(row._at - now)}ms`; i.className = 'on';
  }
}
function paintBody(node, sec, A, live) {
  const body = $('.a-body', sec);
  /** @type {Record<string, any>[]} */
  const want = []; let pi = 0, first = true; const lastIdx = A.blocks.length - 1;
  const writing = live && !A.bodyDone;
  picFor(node, A);
  /* known from an earlier visit: it's there from the start; found during this one: only while the first paragraph is still being written */
  if (node.pic && !PICAT.has(node.id)) { const p1 = A.blocks.findIndex(b => b.t === 'p'); PICAT.set(node.id, !PICASKED.has(node.id) || (live && !A.bodyDone && (p1 < 0 || p1 === lastIdx))); }
  const pic = node.pic && PICAT.get(node.id) ? node.pic : null;
  /* only a page being written waits: one that arrived whole has its first words a beat behind its head */
  if (node.status === 'digging' && !A.blocks.length) want.push({ k: 'status', type: 'status', text: A.wait ? 'Choosing what to link' : 'Writing this page', orb: A.wait ? 'connecting' : 'composing', plan: Object.values(A.gloss).map(g => g.kind) });
  /* a facts panel goes with its paragraph, below it with any aside; the rest where the writer put them */
  const side = new Map(), flow = [];
  A.panels.forEach((p, j) => { const b = A.blocks[p.at - 1]; if (p.type === 'facts' && b && b.t === 'p') { if (!side.has(p.at - 1)) side.set(p.at - 1, []); side.get(p.at - 1).push([p, j]); } else flow.push([p, j]); });
  const panelsAt = i => flow.filter(([p]) => p.at === i).forEach(([p, j]) => want.push({ k: 'pn' + j, type: 'panel', p, j }));
  A.blocks.forEach((b, i) => {
    panelsAt(i);
    const tip = writing && i === lastIdx;
    if (b.t === 'h') want.push({ k: 'h' + i, type: 'h', html: inline(b.s, node), tip });
    else if (b.t === 'li') { const last = want[want.length - 1]; if (last && last.type === 'ul') { last.items.push(inline(b.s, node)); last.tip = tip; } else want.push({ k: 'u' + i, type: 'ul', items: [inline(b.s, node)], tip }); }
    else {
      pi++; want.push({ k: 'p' + i, type: 'p', i, pi, html: inline(b.s, node), tip, lead: first, side: side.get(i) || [] }); first = false;
    }
  });
  panelsAt(A.blocks.length);
  const existing = new Map(); for (const el of body.children) if (el.dataset.k) existing.set(el.dataset.k, el);
  /* the first words take the wait's place: it is lifted out of the flow where it stood, before they are placed there,
     and gives way to them along the line */
  const wait = existing.get('status');
  if (wait && !want.some(w => w.type === 'status')) { existing.delete('status'); if (A.blocks.length && lift(wait)) leave(wait, () => wait.remove(), 'written'); else wait.remove(); }
  let prev = null; const anim = !reducedMotion();
  for (const w of want) {
    let el = existing.get(w.k);
    if (el) existing.delete(w.k);
    else {
      if (w.type === 'h') el = document.createElement('h2');
      else if (w.type === 'ul') el = document.createElement('ul');
      else if (w.type === 'p') { el = document.createElement('div'); el.className = 'pb'; el.innerHTML = `<div class="mcol"></div><div class="pcol"><button class="ptool" type="button" aria-label="Expand this paragraph" aria-haspopup="menu" aria-expanded="false">¶</button><p></p><div class="px"></div></div>`; }
      else if (w.type === 'panel') { el = document.createElement('section'); el.className = 'panel' + (anim ? ' enter' : ''); }
      else { el = document.createElement('p'); el.className = 'status-line first'; el.setAttribute('role', 'status'); el._born = performance.now(); }
      el.dataset.k = w.k;
    }
    if (w.type === 'h') inkHTML(el, w.html, w.tip);
    else if (w.type === 'ul') inkHTML(el, w.items.map(x => `<li>${x}</li>`).join(''), w.tip);
    else if (w.type === 'p') {
      el.dataset.i = w.i; $('.ptool', el).dataset.i = w.i;
      const p = $('.pcol > p', el); inkHTML(p, w.html, w.tip); p.classList.toggle('lead', w.lead);
      patch($('.px', el), extrasItems(node, w.i));
      /* this paragraph's asides and any facts panel, below it, in the order they were written */
      const notes = A.notes.map((n, g) => ({ n, g })).filter(x => x.n.n === w.pi); const items = []; const sp = [...w.side];
      notes.forEach((x, j) => { while (sp.length && sp[0][0].o <= x.g) { const [pp, pj] = sp.shift(); items.push(panelItem(pp, pj, node)); } items.push({ ...noteItem(x.n, node, j), ink: writing && x.g === A.notes.length - 1 }); });
      sp.forEach(([pp, pj]) => items.push(panelItem(pp, pj, node)));
      /* the picture is placed before the first paragraph is finished, so before that paragraph's notes: it goes first and nothing moves it */
      if (pic && w.pi === 1) items.unshift(picItem(pic, PICFRESH.has(node.id)));
      patch($('.mcol', el), items);
      const pb = pic && w.pi === 1 && $('.pic-box.loading', el); if (pb && !pb._f) picField(pb);
    }
    else if (w.type === 'panel') paintPanel(el, w.p, node, w.j);
    else setStatus(el, w.text, w.orb, w.plan, () => body.clientWidth - 32);
    place(body, el, prev); prev = el;
  }
  existing.forEach(el => el.remove());
}

/** the head and the ways on, measured again */
export function refit() { for (const h of $$('.a-head')) { h._fit = ''; const kf = $('.keyfacts', h); if (kf) kf._fit = ''; fitHead(h); } for (const t of $$('.cd-t')) { t._fw = ''; fitWord(t, .66); } }
/* written from other modules */
export function setACC(v) { return (ACC = v); }

/* What this module does when the page starts. main.js runs these in order, after every module has loaded. */
export function init() {
FROM_VIA = new Set(['link', 'card', 'question', 'select', 'peek', 'around', 'connect']);
document.fonts?.ready.then(refit);
/* A photo that fails to load never prints its alt text over the page (Will, 2026-10-19): a cover steps aside
   for the dark under it, and a page's lead picture that fails on a later visit is dropped, like one that failed to
   arrive the first time (the alt text is transparent meanwhile, so it never shows even for a moment). An image's error
   doesn't bubble, so one listener catches them all on the way down. */
document.addEventListener('error', e => {
  const img = e.target; if (!(img instanceof HTMLImageElement)) return;
  if (img.matches('.cv')) { img.classList.add('gone'); return; }
  const box = img.closest('.pic-box'); if (!box) return;
  const node = pageOf(/** @type {HTMLElement} */ (box.closest('.chamber'))?.dataset.pid);
  if (node && node.pic) dropPic(node); else box.closest('figure')?.remove();
}, true);
}
