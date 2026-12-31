/* ================= model: pages by topic, the one on screen, and how you move between them ================= */
import { capFirst, clip, hookOf, keyOf, parseArticle, titleIsLocked, typeset } from '../shared/article.js';
import { addStep, asksQuestion, pageId, routeOf } from '../shared/world.js';
import { placeKeyOf } from '../shared/atlas.js';
import { LENSES } from './01-data.js';
import { KEPT, become, reducedMotion, save, store, turnsTo } from './02-util.js';
import { touchWorld } from './05-render.js';
import { homeAt } from './13-landing.js';
import { route } from './16-router.js';
export let CUR = '';                    // the page on screen
export const ACTIVE = new Map();        // pages being written: id -> AbortController
const PCACHE = new WeakMap();
export const REV = new Map();           // smooth reveal: page id -> { node, shown }
export const pageOf = id => (id && store.pages[id]) || null;
export const curPage = () => pageOf(CUR);
export const cleanTitle = t => clip(String(t || '').replace(/\s+/g, ' ').trim(), 160);
/* a page in your world for this request, made the first time it is asked for */
export function ensurePage(req, hint = null) {
  const id = pageId(req); let p = store.pages[id];
  if (!p) { const at = Date.now(); p = store.pages[id] = { id, req, title: clip(capFirst(req.bridge ? `${req.bridge[0]} and ${req.bridge[1]}` : req.title), 120), status: 'empty', text: '', deck: '', kind: '', hint: hint || null, first: at, last: at, saved: 0 }; }
  else if (hint && !p.hint) p.hint = hint;
  return p;
}
/* the article page's looks, while they are compared (20-looks.js): a page's text as a look has it, from the text shown so far */
let AS = /** @type {((p: any, shown: string, live: boolean) => string) | null} */ (null), ASKEY = 0;
export function readAs(/** @type {typeof AS} */ f) { AS = f; ASKEY++; }
const asRead = (p, t, live) => (AS ? AS(p, t, live) : t);
const displayText = p => { const r = REV.get(p.id); const t = p.text || ''; return asRead(p, r ? t.slice(0, Math.floor(r.shown)) : t, isLive(p)); };
export const isLive = p => p.status === 'digging' || p.status === 'empty' || REV.has(p.id);
export function parsed(p) {
  const t = displayText(p); const live = isLive(p); const c = PCACHE.get(p); const len = (p.text || '').length;
  if (c && c.len === t.length && c.live === live && c.src === len && c.as === ASKEY) return c.A;
  const A = parseArticle(t, live); PCACHE.set(p, { len: t.length, live, src: len, as: ASKEY, A }); return A;
}
/* Everything received so far, not just what has been revealed: hooks and kinds for link cards. */
const FCACHE = new WeakMap();
export function full(p) {
  const live = p.status === 'digging' || p.status === 'empty'; const c = FCACHE.get(p); const t = asRead(p, p.text || '', live);
  if (c && c.len === t.length && c.live === live && c.as === ASKEY) return c.A;
  const A = parseArticle(t, live); FCACHE.set(p, { len: t.length, live, as: ASKEY, A }); return A;
}
/* what a link on one page says about where it goes: its hook and its kind, so the next page arrives in colour */
function hintFor(p, target) {
  if (!p || !p.text) return null; const A = full(p); const k = keyOf(target); const g = A.gloss[k]; const hook = hookOf(A, k);
  const kind = (g && g.kind) || (A.tunnels.find(t => keyOf(t.target) === k) || {}).kind || '';
  return hook || kind ? { gloss: hook, kind } : null;
}
export const titleLocked = p => titleIsLocked({ title: p.req.title, q: p.req.q, bridge: p.req.bridge });
export const shownTitle = (p, A) => titleLocked(p) ? (A.title && keyOf(A.title) === keyOf(p.req.title) ? A.title : typeset(capFirst(p.req.title))) : (A.title || p.title);

/* ================= moving: one topic per screen, at a clean address ================= */
/* a page transition needs frames to run in; a page in a hidden tab just changes */
export const canVT = () => typeof document.startViewTransition === 'function' && !reducedMotion() && document.visibilityState === 'visible';
export let HERO = false, PLATE = false;
/* A move names what travels and clears only what it named, so a move begun while another is still running (a second
   Back mid-flight) keeps its own names. A move is prepared (the old view's names, before its transition starts), then
   made (inside the transition's update: the new view's names; HERO and PLATE say what the move carries), then ends
   (landed, or skipped). It also holds what is left to do on 'update', once the old view has been captured, and on
   'finish', once it has ended: the composer's words in flight use these (13-landing.js homeEnd). */
/** @typedef {{ els: [HTMLElement, string][], update: (() => void)[], finish: (() => void)[], hero: boolean, plate: boolean }} Move */
/** @type {Move | null} */ let PREP = null; /** @type {Move | null} */ let MOVE = null;
/** the move being prepared @returns {Move} */
export const prepMove = () => (PREP = PREP || { els: [], update: [], finish: [], hero: false, plate: false });
/** the move being made, inside its update; outside one, the move being prepared */
export const curMove = () => MOVE || prepMove();
/** @param {Move} m */
function startMove(m) { if (PREP === m) PREP = null; MOVE = m; HERO = m.hero; PLATE = m.plate; due(m, 'update'); }
/* the move that named an element last owns it: an earlier move that ends later leaves it be */
const OWNER = new WeakMap();
/** @param {Move} m @param {HTMLElement} el @param {string} name */
export function nameFor(m, el, name) { el.style.viewTransitionName = name; m.els.push([el, name]); OWNER.set(el, m); }
/** @param {Move} m @param {'update' | 'finish'} when @param {() => void} fn */
export const onMove = (m, when, fn) => { m[when].push(fn); };
/** @param {Move} m @param {'update' | 'finish'} when */
function due(m, when) { for (const fn of m[when].splice(0)) { try { fn(); } catch (e) { /* the rest still run */ } } }
/** @param {Move | null} m */
function endMove(m) {
  if (!m) return; if (PREP === m) PREP = null;
  for (const [el, name] of m.els.splice(0)) if (OWNER.get(el) === m && el.style.viewTransitionName === name) { el.style.viewTransitionName = ''; OWNER.delete(el); }
  due(m, 'update'); due(m, 'finish');
  if (MOVE === m) { MOVE = null; HERO = PLATE = false; }
}
/** runs a prepared move as a view transition; run makes the new view, at `path` @param {Move} m @param {string} path @param {() => any} run */
export function startTransition(m, path, run) {
  const make = () => { startMove(m); return run(); }, turn = turnsTo(path);
  try { const t = turn ? relight(turn, make) : quiet(document.startViewTransition(make)); t.finished.finally(() => endMove(m)).catch(() => {}); }
  catch (e) { startMove(m); run(); endMove(m); }
}
/* what travels is one box the reader can see: a link broken over two lines is two boxes, and can't travel as one */
export const inView = el => { if (!el || !el.isConnected) return false; const r = el.getClientRects(); if (r.length !== 1) return false; const b = r[0]; return b.width > 0 && b.bottom > 0 && b.top < innerHeight && b.right > 0 && b.left < innerWidth; };
/* where a view stands in this visit's history, so Back and Forward can tell themselves apart (16-router.js) */
/** @type {number | null} null: this entry was made without a count (before Dorkhub kept one) */
export let STEP = null;
export const setSTEP = v => (STEP = v);
/* the thing you clicked becomes the next title; a front-page card's drawing becomes the page's plate. The entry left
   keeps where on the front page the move began (what was typed, when it was the composer), so Back lands there
   (13-landing.js homeEnd) */
export function go(url, { src = null, plate = null, replace = false, seed = '' } = {}) {
  const m = prepMove(); const at = seed ? { k: 'seed', t: seed } : src && homeAt(src);
  const run = () => { if (location.pathname + location.search !== url) { rememberScroll(at ? { ...at, u: url } : null); history[replace ? 'replaceState' : 'pushState']({ y: 0, n: replace ? STEP : (STEP ?? 0) + 1 }, '', url); } route(); };
  if (!canVT()) { startMove(m); run(); endMove(m); return; }
  if (src && inView(src)) { nameFor(m, src, 'hero'); m.hero = true; }
  if (plate && plate.isConnected) { nameFor(m, plate, 'plate'); m.plate = true; }
  startTransition(m, url.split('?')[0], run);
}
/** a transition in which the theme changes too (src/styles.css .theming); a second one takes over from the first
    @param {string} turn on a move, whether it is to 'day' or to 'night' @param {() => any} make */
export function relight(turn, make) {
  const el = document.documentElement; el.classList.add('theming'); el.dataset.turn = turn; const t = LIT = quiet(document.startViewTransition(make));
  t.finished.catch(() => {}).then(() => { if (LIT === t) { el.classList.remove('theming'); delete el.dataset.turn; } }); return t;
}
let LIT = /** @type {ViewTransition | null} */ (null);
/* a transition that is skipped (a hidden tab, a second click mid-flight) is fine: the page still changes */
export const quiet = t => { for (const k of ['ready', 'updateCallbackDone', 'finished']) if (t && t[k]) t[k].catch(() => {}); return t; };
/** @param {object | null} [at] where the move leaving this entry began (go) */
export function rememberScroll(at) { try { const s = { ...(history.state || {}), y: scrollY }; if (at !== undefined) s.at = at; history.replaceState(s, ''); } catch (e) { /* fine */ } }
/**
 * The one way to move: open a page on `target` (a topic, a question, a phrase you selected), from
 * the page you are on. It joins your trail; whatever you read becomes part of your world.
 * via: start | link | card | question | ask | select | search | world | connect | around | peek | index | trail
 */
export function openTopic(target, { via = 'link', src = null, plate = null, hint = null, lens = null, ctx = '', q = null, bridge = null, seed = '' } = {}) {
  const title = cleanTitle(target); if (!title && !bridge) return;
  const from = via === 'start' ? null : CUR || null;
  const req = { title: bridge ? cleanTitle(target || `${bridge[0]} and ${bridge[1]}`) : title, lens: LENSES[lens] ? lens : store.settings.lens, q: !bridge && (q == null ? asksQuestion(title) : !!q), ctx: bridge ? '' : cleanTitle(ctx), bridge: bridge ? bridge.map(cleanTitle) : null };
  const p = ensurePage(req, hint || hintFor(pageOf(from), title));
  if (p.id === CUR) { endMove(PREP); return; }
  addStep(store.trails, p.id, { from, via });
  p.last = Date.now(); OPENED.add(p.id); save();
  go(routeOf(req), { src, plate, seed });
}
/* pages opened in this visit by the reader's own hand: those are written without asking */
export const OPENED = new Set();
/* the request for a page, as the server reads it */
export const pageInput = p => ({ title: p.req.title, lens: p.req.lens, q: p.req.q, ctx: p.req.ctx, bridge: p.req.bridge });
/* the context the small tools share: which page they run on */
export const ctxInput = p => ({ title: p.title });

/* ================= the trail you're on ================= */
export const curTrail = () => store.trails[0] || null;
/* the pages of a trail, in the order you first opened them, each once */
export function trailPages(t = curTrail()) {
  if (!t) return []; const seen = new Set(); const out = [];
  for (const [pid] of t.steps) { if (seen.has(pid)) continue; seen.add(pid); const p = pageOf(pid); if (p) out.push(p); }
  return out;
}
/* how many topics are in your world: the count beside Your world */
export function worldCount() { const s = new Set(); for (const p of Object.values(store.pages)) if (p.status === 'done' || p.status === 'partial') s.add(placeKeyOf(p)); return s.size; }

/* written from other modules */
export function setCUR(v) {
  const was = CUR; CUR = v; if (was === v || ACTIVE.has(was) || !KEPT.has(was)) return;
  /* another tab wrote the page just left again: the newer one is there from now on */
  become(store.pages[was], KEPT.get(was)); KEPT.delete(was); touchWorld();
}
