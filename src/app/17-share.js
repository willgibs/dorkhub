/* ================= sharing: a page, or the trail that led to it, as a link =================
   A page's address is clean (dorkhub.com/black-holes), and its head says what it is (lib/share.js), so sharing just
   hands the address on: to the phone's share sheet where there is one, else to the clipboard. Nothing is reported.
   A trail travels as /trail/<a>/<b>/<c> (trailRouteOf in src/shared/world.js). Opened, it is drawn the way a page's end
   draws its threads, and each of its pages opens like a link from outside: free and at once when it is written,
   otherwise only once the reader asks for it to be written (the router's guard).

   Your own trail's page is its recap: the one thing to keep from each page, set along the thread as it is written, then
   where your pages lead that you haven't been. A report on the journey, its five facts and its "strangest connection" said
   nothing a reader would keep (2026-12-23). A line belongs to its page, so a longer trail only asks for the new ones. */
import { capFirst, cardsOf, clip, keyOf, panelLines, plain, typeset } from '../shared/article.js';
import { placeKeyOf } from '../shared/atlas.js';
import { addStep, pageId, routeOf, topicKey, trailRouteOf } from '../shared/world.js';
import { kattr, kindOf } from './01-data.js';
import { $, $$, announce, changed, esc, reducedMotion, save, store, toast, writeList } from './02-util.js';
import { ic } from './03-icons.js';
import { waitHTML } from './03-orbs.js';
import { CUR, curPage, curTrail, go, openTopic, pageOf, parsed, setCUR, trailPages } from './04-pages.js';
import { buildIndex, chamberHTML, patch, setHTML, worldIndex } from './05-render.js';
import { fanAt, fanBlock, settleFan, toolStateHTML } from './06-page-end.js';
import { updateProg } from './07-reading.js';
import { sheetTrail } from './08-sheets.js';
import { renderWorldBtn } from './12-chrome.js';
import { DOORS } from './13-landing.js';
import { tipAttrs } from './14-map-tips.js';
import { FIRST, VIEW } from './16-router.js';

/** the trail on screen, and the step of a trail being walked to */
let TRAIL = null, WALK = null;
/** the recap being written: whose, how far down the trail it has come, and why it stopped if it did
    @type {{ path: string, heard: number, code: string } | null} */
let KEEPING = null;
/** the trail a recap was asked for, until its page is there */
let ASKED = '';

async function shareLink(path, title, text = '') {
  const url = location.origin + path;
  if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ title, url, ...(text ? { text } : {}) }); } catch (e) { /* closed, or not allowed */ } return; }
  try { await navigator.clipboard.writeText(url); toast('Link copied.'); } catch (e) { toast('Copying isn’t allowed here. The address is in the bar above.'); }
}
export function shareHere() { const p = VIEW === 'page' && curPage(); if (p) shareLink(routeOf(p.req), p.title); else if (VIEW === 'trail' && TRAIL) shareLink(TRAIL.path, TRAIL.title, recapText()); }
const trailTitle = names => names.length > 1 ? `From ${names[0]} to ${names[names.length - 1]}` : names[0];
/* how you got here: the trail you're on, up to the page you're on; an older trail whole */
function shareTrail(t = sheetTrail()) {
  const ps = trailPages(t); const i = t === curTrail() ? ps.findIndex(p => p.id === CUR) : -1; const at = i < 0 ? ps : ps.slice(0, i + 1);
  if (at.length) shareLink(trailRouteOf(at.map(p => p.req)), trailTitle(at.map(p => p.title)));
}

const written = p => !!p && !!p.text && (p.status === 'done' || p.status === 'partial');
/* A trail, drawn with the page end's own pieces. The router has set the view. */
export function showTrail(steps) {
  setCUR(''); document.documentElement.dataset.accent = 'concept';
  const path = trailRouteOf(steps), rows = steps.map(s => {
    /* the page as you read it, in whichever voice */
    const own = pageOf(pageId(s)), read = worldIndex().read.get(placeKeyOf({ req: s, title: s.title })), p = written(own) ? own : read || own; const d = DOORS.find(x => topicKey(x.t) === topicKey(s.title)) || { t: '', k: '', h: '' };
    return { s, p, read, title: (p && p.status !== 'empty' && p.title) || d.t || s.title, kind: (p && p.kind) || d.k || '', hook: d.h || plain((p && p.deck) || '') };
  });
  const title = trailTitle(rows.map(x => x.title)); TRAIL = { steps, title, path, rows }; document.title = `${title}: dorkhub`;
  $('#view').innerHTML = `<div class="column" id="column">${chamberHTML({ id: '', title, req: {} })}</div>`;
  setHTML($('.where'), '<span class="kind plain">A trail</span>');
  setHTML($('.a-end'), '<div class="eblock tr-way"><div class="fan tr"><svg class="fan-svg" aria-hidden="true"></svg><div class="fan-out"></div></div><div class="tr-wait"></div></div><div class="eblock tr-on"></div>');
  const asked = ASKED === path; ASKED = '';
  const el = $('#view .tr-way'); if (asked) keepOf(); else paintTrail(false);
  if (typeof ResizeObserver === 'function') new ResizeObserver(() => drawTrail(el)).observe(el);
  if (reducedMotion()) el.classList.add('fan-drawn', 'fan-settled'); else if (KEEPING?.path === path) el.classList.add('fan-drawn', 'fan-live'); else requestAnimationFrame(() => { el.classList.add('fan-drawn'); settleFan(el); });
  window.scrollTo(0, (history.state && history.state.y) || 0); updateProg(); renderWorldBtn();
  if (!FIRST) $('.a-title').focus({ preventScroll: true });
}
/* While a recap is written its pages come down the thread one by one, each with its line, so nothing moves that is there. */
function paintTrail(animate = true) {
  const el = $('#view .tr-way'); if (!el || !TRAIL) return;
  const { rows, title } = TRAIL, now = KEEPING?.path === TRAIL.path ? KEEPING : null, writing = !!now && !now.code;
  const kept = rows.some(x => x.p?.keep), recap = writing || kept, next = writing ? rows.findIndex((x, i) => i > now.heard && !x.p?.keep) : -1;
  setHTML($('.tools'), `${kept && !writing ? `<button class="tool ib" type="button" data-act="copy-recap"${tipAttrs('Copy it as text')}>${ic('copy')}</button>` : ''}<button class="tool ib" type="button" data-act="share"${tipAttrs('Share this trail')}>${ic('share')}</button>`);
  setHTML($('.h-main'), `<h1 class="a-title" tabindex="-1">${esc(title)}</h1><p class="deck">${rows.length < 2 ? 'One page, shared.' : `${rows.length} pages, ${recap ? 'and one thing to keep from each' : 'in the order they were read'}.`}</p>`);
  patch($('.fan-out', el), (next < 0 ? rows : rows.slice(0, next)).map((x, i) => ({ k: `t${i}`, tag: 'a', cls: `card fan-door${x.read ? ' is-read' : ''}${recap ? ' kept' : ''}`, attrs: { href: routeOf(x.s), 'data-walk': String(i), ...(kindOf(x.kind) ? { 'data-kind': kindOf(x.kind) } : {}) },
    html: `<i class="fan-dot" aria-hidden="true"></i><span class="cd-top">${x.kind ? `<span class="kind"${kattr(x.kind)}>${esc(capFirst(x.kind))}</span>` : '<span></span>'}${x.read && !recap && !now ? '<span class="cd-read">Read</span>' : ''}</span><span class="cd-t">${esc(x.title)}</span>${x.p?.keep ? `<span class="cd-k">${esc(x.p.keep)}</span>` : x.hook ? `<span class="cd-h">${esc(x.hook)}</span>` : ''}` })), animate);
  setHTML($('.tr-wait', el), writing ? `<p class="digging">${waitHTML('composing', `Finding what to keep from ${clip(next < 0 ? 'your trail' : rows[next].title, 48)}`)}</p>` : now ? toolStateHTML(now.code, { retry: 'recap-again' }) : '');
  drawTrail(el);
  const on = $('#view .tr-on'), ahead = (kept || now) && !writing ? aheadOf(rows) : []; if (ahead.length) fanBlock(on, ahead, { id: TRAIL.path, kind: rows.at(-1).kind }, true); on.hidden = !ahead.length;
}
/* a thread from each page of the trail to the next, bowed like a page's own threads; straight on a phone. A thread that is
   there keeps its place, so only a new one draws itself */
function drawTrail(el) {
  const fan = $('.fan', el), svg = fan && $('.fan-svg', fan); if (!svg || !svg.isConnected) return; const bow = matchMedia('(max-width: 560px)').matches ? 0 : 30;
  const at = $$('.fan-dot', fan).map(d => [...fanAt(d, fan), d.parentNode]);
  svg.setAttribute('viewBox', `0 0 ${fan.offsetWidth} ${fan.offsetHeight}`); while (svg.children.length > Math.max(0, at.length - 1)) svg.lastChild.remove();
  at.slice(1).forEach(([x, y, d], i) => {
    const [a, b] = at[i], k = (y - b) / 3; let t = svg.children[i]; if (!t) { t = document.createElementNS('http://www.w3.org/2000/svg', 'path'); t.setAttribute('pathLength', '1'); t.setAttribute('style', `--i:${i}`); svg.append(t); }
    t.setAttribute('class', `fan-t${d.classList.contains('is-read') ? ' read' : ''}`); if (d.dataset.kind) t.setAttribute('data-kind', d.dataset.kind);
    t.setAttribute('d', `M${a} ${b}C${a - bow} ${b + k},${x - bow} ${y - k},${x} ${y}`);
  });
}

/* ---------- the recap ---------- */
/** the trail you're on (or the one its sheet is about), as its recap */
export function recapTrail(t = sheetTrail()) {
  const ps = trailPages(t).filter(p => p.status === 'done' && p.text);
  if (ps.length < 2) { toast('Read at least two pages first. A recap needs a trail.'); return; }
  const path = trailRouteOf(ps.map(p => p.req)); ASKED = path;
  if (VIEW === 'trail' && TRAIL?.path === path) showTrail(TRAIL.steps); else go(path);
}
/** Asks for the one thing to keep from each of these pages, which are ones without; `heard` is told of them as they come.
    @param {any[]} want @param {(ps: any[]) => void} heard */
export async function askKeeps(want, heard) {
  const said = p => { const A = parsed(p); return { title: p.title, text: [A.deck, ...panelLines(A), ...A.blocks.map(b => b.s)].map(plain).join('\n').slice(0, 3200) }; };
  const take = list => { const got = []; for (const x of list) { const p = want[x?.n - 1]; if (!p || p.keep || !x.line) continue; p.keep = typeset(clip(String(x.line), 260)); changed(p); got.push(p); } if (got.length) heard(got); };
  take(await writeList('recap', { pages: want.map(said) }, { onList: take }));
}
export const wantsKeep = p => written(p) && !p.keep;
/** asks for the one thing to keep from each page on screen that hasn't one, and goes on if the reader leaves */
export async function keepOf() {
  const { path, rows } = TRAIL, want = rows.map(x => x.p).filter(wantsKeep);
  if (!want.length || (KEEPING?.path === path && !KEEPING.code)) { paintTrail(false); return; }
  const now = KEEPING = { path, heard: -1, code: '' }, show = () => { if (VIEW === 'trail' && TRAIL?.path === path) paintTrail(); };
  paintTrail(false);
  try { await askKeeps(want, ps => { now.heard = Math.max(now.heard, ...ps.map(p => rows.findIndex(r => r.p === p))); show(); }); } catch (e) { now.code = e?.code || 'dropped'; }
  if (KEEPING === now && !now.code) KEEPING = null;
  show(); if (!now.code && VIEW === 'trail' && TRAIL?.path === path) announce('Your recap is ready.');
}
/* Where the trail leads that you haven't been: what two or more of its pages lead to first, then the first way on from
   each, the latest page's before the others'. */
function aheadOf(rows) {
  const ps = rows.map(x => x.p).filter(written), ids = ps.map(p => p.id), read = worldIndex().read, got = new Map();
  const add = (t, kind, hook, on) => { const k = topicKey(t); if (got.size < 4 && !got.has(k) && !read.has(k)) got.set(k, { t, kind, hook, on }); };
  const met = buildIndex().filter(e => !e.page && e.gloss).map(e => ({ e, on: ids.filter(id => e.mentions.has(id)) })).filter(x => x.on.length > 1).sort((a, b) => b.on.length - a.on.length);
  for (const { e, on } of met) add(e.name, e.kind, e.gloss, on);
  for (let i = 0; i < 6 && got.size < 4; i++) for (const p of [...ps].reverse()) { const c = cardsOf(parsed(p))[i]; if (c) add(c.target, c.kind || '', plain(c.teaser || ''), [p.id]); }
  return [...got.values()].map(({ t, kind, hook, on }, i) => ({ k: `o${topicKey(t)}`, tag: 'a', cls: 'card fan-door', attrs: { href: routeOf({ title: t, lens: store.settings.lens }), 'data-on': t, 'data-n': String(i + 1), 'data-hook': hook, ...(kindOf(kind) ? { 'data-kind': kindOf(kind) } : {}) },
    html: `<i class="fan-dot" aria-hidden="true"></i><span class="cd-top">${kindOf(kind) ? `<span class="kind"${kattr(kind)}>${esc(capFirst(kind))}</span>` : '<span></span>'}</span><span class="cd-t">${esc(typeset(capFirst(t)))}</span>${hook ? `<span class="cd-h">${esc(typeset(capFirst(hook)))}</span>` : ''}<span class="fan-also">From ${esc(clip(pageOf(on[0]).title, 32))}${on.length === 2 ? ` and ${esc(clip(pageOf(on[1]).title, 32))}` : on.length > 2 ? ` and ${on.length - 1} more of these pages` : ''}</span>` }));
}
/** the recap in words, for a message: a line that leaves its page's name to the page has it put before it @returns {string} */
const recapText = () => { const kept = TRAIL.rows.filter(x => x.p?.keep); return kept.length ? [TRAIL.title, ...kept.map(x => (keyOf(x.p.keep).includes(keyOf(x.title).replace(/s$/, '')) ? x.p.keep : `${x.title}: ${x.p.keep}`))].join('\n\n') : ''; };
async function copyRecap() { try { await navigator.clipboard.writeText(`${recapText()}\n\n${location.origin}${TRAIL.path}`); toast('Copied.'); } catch (e) { toast('Copying isn’t allowed here. Select the text instead.'); } }

/* a page of a shared trail opens as a link from outside does (the router's guard), and joins your own trail from the
   step before it, when you have that one; one you have read opens as you read it */
function walk(i) {
  const { s, p } = TRAIL.rows[i], prev = i > 0 && TRAIL.rows[i - 1].p;
  WALK = { id: p ? p.id : pageId(s), from: prev ? prev.id : null };
  if (p && p.text && p.status !== 'empty') { addStep(store.trails, p.id, { from: WALK.from, via: 'trail' }); p.last = Date.now(); save(); }
  go(routeOf(p ? p.req : s));
}
/** how a page arrived at from outside joins your trail: as a start, or from a shared trail's step before it */
export const walked = p => (WALK && WALK.id === p.id ? { from: WALK.from, via: 'trail' } : { from: null, via: 'start' });

const plainClick = e => !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button > 0);
/* What this module does when the page starts: it answers its own controls, a walk ahead of the router's catch-all for
   links (so it listens while the click comes down, and keeps it). */
export function init() {
  document.addEventListener('click', e => {
    const t = /** @type {HTMLElement} */ (e.target);
    const wk = /** @type {HTMLElement} */ (t.closest('a[data-walk]'));
    if (wk && TRAIL) { if (!plainClick(e)) return; e.preventDefault(); e.stopPropagation(); walk(+wk.dataset.walk); return; }
    const on = /** @type {HTMLElement} */ (t.closest('a[data-on]'));
    if (on) { if (!plainClick(e)) return; e.preventDefault(); e.stopPropagation(); openTopic(on.dataset.on, { via: 'trail', src: $('.cd-t', on), hint: { kind: on.dataset.kind || '', gloss: on.dataset.hook || '' } }); return; }
    const act = /** @type {HTMLElement} */ (t.closest('[data-act="share"],[data-act="share-trail"],[data-act="copy-recap"]'));
    if (act) { if (act.dataset.act === 'share') shareHere(); else if (act.dataset.act === 'copy-recap') copyRecap(); else shareTrail(); }
  }, true);
}
