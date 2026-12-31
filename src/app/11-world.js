/* ================= Your world: a place that everything you read adds to =================
   It is one globe: at /world (11-globe.js) to hold and turn, and as a still of it at a page's end, beside a page, and on the
   front page's card (11-globe-still.js). All of it is worked out from the pages in this browser. Here is what those share, and
   what a page needs before any globe is wanted. */
import { clip, plain } from '../shared/article.js';
import { buildAtlas, isRead, leadsOf, meetings, placeKeyOf } from '../shared/atlas.js';
import { FIELDS } from '../shared/fields.js';
import { routeOf, slugOf, topicKey } from '../shared/world.js';
import { kattr } from './01-data.js';
import { $, esc, save, store, writeList } from './02-util.js';
import { ic } from './03-icons.js';
import { CUR, canVT, curPage, openTopic, pageOf } from './04-pages.js';
import { WV, touchWorld } from './05-render.js';
import { SIDE, sideClosed } from './10-tools.js';
import { openPage } from './12-chrome.js';
import { DOORS } from './13-landing.js';
import { BOOT, VIEW } from './16-router.js';

/** @typedef {import('../shared/atlas.js').Atlas} Atlas */

/* The globe comes when one is first wanted: a first visit has no world to draw. */
const once = (/** @type {() => Promise<any>} */ get) => { /** @type {Promise<any> | null} */ let had = null; return () => (had ||= get().catch(e => { had = null; throw e; })); };
const globes = /** @type {() => Promise<typeof import('./11-globe.js')>} */ (once(() => import('./11-globe.js'))), stills = /** @type {() => Promise<typeof import('./11-globe-still.js')>} */ (once(() => import('./11-globe-still.js')));
/** A place on screen for a still of it. What was in it goes first, and one that comes after the reader has moved on isn't kept. */
function slot() {
  let n = 0, leave = () => {}; return {
    leave() { n++; leave(); leave = () => {}; },
    /** @param {HTMLElement} host @param {Parameters<typeof import('./11-globe-still.js').still>[1]} o */
    async put(host, o) { this.leave(); const at = n; try { const { still } = await stills(); if (at === n && host.isConnected) leave = still(host, o); } catch { /* the words beside it say it too */ } },
  };
}
const STRIP = slot(), MINI = slot(), CARD = slot();

/* ================= the world as it stands now ================= */
let READY = /** @type {Map<string, number> | null} */ (null), NOW = { v: -1, cur: '', atlas: /** @type {Atlas | null} */ (null) };
/** @returns {Atlas} */
export function atlasNow() {
  const cur = CUR || store.current; if (NOW.atlas && NOW.v === WV && NOW.cur === cur) return NOW.atlas;
  READY ||= new Map(DOORS.flatMap(d => (d.f == null ? [] : [[topicKey(d.t), d.f]])));
  const atlas = buildAtlas(store.pages, store.trails, { current: cur, ready: READY }); NOW = { v: WV, cur, atlas }; return atlas;
}
/* ---------- a page's field ----------
   A page says where it belongs in its last line, put there as it was written. One read before that was so, or whose line came too
   late, is filed when Your world is looked at: its title and first line are sent, thirty at a time, and nothing else. Until then it
   goes by what it is tied to (src/shared/atlas.js). One that can't be filed is asked about once. */
let ASKED = 0;
/** Files what isn't yet, if it is time to: how many there were, and when it is done with. @returns {{ count: number, done: Promise<unknown> } | null} */
function fileRest() {
  const want = Object.values(store.pages).filter(p => isRead(p) && !p.shelf).slice(0, 90); if (!want.length || Date.now() - ASKED < 60e3) return null; ASKED = Date.now();
  const some = async (/** @type {any[]} */ list) => {
    for (const { n, at } of await writeList('shelves', { pages: list.map(p => ({ title: p.title, deck: plain(p.deck || '') })) })) if (list[n - 1]) list[n - 1].shelf = String(at || '');
    for (const p of list) p.shelf ||= '-'; save(); touchWorld();
  };
  return { count: want.length, done: Promise.allSettled([0, 30, 60].filter(n => n < want.length).map(n => some(want.slice(n, n + 30)))) };
}

/* ================= rows: a topic as it is listed beside a globe ================= */
export const s = (/** @type {number} */ n, /** @type {string} */ one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const listed = (/** @type {string[]} */ names, most = 3) => { const n = names.slice(0, most).map(t => esc(clip(t, 34))), more = names.length - n.length; if (more > 0) return `${n.join(', ')} and ${more} more`; return n.length > 1 ? `${n.slice(0, -1).join(', ')} and ${n.at(-1)}` : n[0] || ''; };
/** what a page leads to that isn't read, nearest first @param {Atlas} atlas @param {number} i */
export const leads = (atlas, i) => leadsOf(atlas, i, pageOf(atlas.places[i]?.pid)?.links || []);
/** how much has been read, in how many fields */
export const worldSum = (/** @type {Atlas} */ { places, fields } = atlasNow()) => { const n = fields.filter(f => f.length).length; return `${s(places.length, 'topic')}${n < 2 ? '' : n === FIELDS.length ? ` in all ${n} fields` : ` in ${n} fields`}`; };
/** a real address, and what it stands for @param {{ title: string, kind?: string, sub?: string, href: string, at: string, read?: boolean }} o */
const row = ({ title, kind = '', sub = '', href, at, read = true }) => `<li><a class="wo-r" href="${esc(href)}" data-at="${esc(at)}"${kattr(kind)}><i class="wo-d${read ? '' : ' off'}" aria-hidden="true"></i><b>${esc(title)}</b>${sub ? `<span>${sub}</span>` : ''}</a></li>`;
const placeRow = (/** @type {Atlas} */ atlas, /** @type {number} */ i) => { const p = atlas.places[i]; return row({ title: p.title, kind: p.kind, href: routeOf(pageOf(p.pid)?.req || { title: p.title }), at: `p:${p.pid}` }); };
export const aheadRow = (/** @type {any} */ u, /** @type {string} */ sub) => row({ title: u.title, kind: u.kind, sub, href: routeOf({ title: u.title, lens: store.settings.lens }), at: `u:${u.key}`, read: false });
export const part = (/** @type {string} */ name, /** @type {string[]} */ rows) => (rows.length ? `<section class="wo-s"><h2 class="lbl">${name}</h2><ul>${rows.join('')}</ul></section>` : '');
export const metOn = (/** @type {Atlas} */ { places }, /** @type {any} */ u) => `On ${listed(u.from.map((/** @type {number} */ i) => places[i].title))}`;

/* ================= the full page: /world ================= */
let GLOBE = /** @type {typeof import('./11-globe.js') | null} */ (null), SHOWN = 0;
/** how long the lights wait for pages to be filed, so that none comes on in one place and jumps to another (ms) */ const FILING = 2000;
export function showWorld() {
  document.title = 'Your world: dorkhub'; const draw = (/** @type {typeof import('./11-globe.js')} */ g) => { GLOBE = g; if (VIEW !== 'world') return; const mine = ++SHOWN, filing = fileRest(); if (!filing) { g.showGlobe(); return; }
    /* where much of it had no place yet, all of it comes on */ const all = filing.count > 3; g.showGlobe({ all, hold: true }); Promise.race([filing.done, new Promise(yes => { setTimeout(yes, FILING); })]).then(() => { if (VIEW === 'world' && mine === SHOWN) g.showGlobe({ all }); }); };
  /* once it has come it is there at once, so a page's title can travel to it */ if (GLOBE) { draw(GLOBE); return; }
  $('#view').innerHTML = '<section class="yw" aria-busy="true"></section>'; globes().then(draw, () => { if (VIEW === 'world') $('#view').innerHTML = '<section class="yw yw-off"><h1>Your world</h1><p>It didn’t load. Check your connection, then open it again.</p></section>'; });
}
export const leaveWorld = () => GLOBE?.leaveGlobe();
/** the title of the topic chosen, which a page's own title travels to and from @returns {HTMLElement | null} */
export const worldTitle = () => (VIEW === 'world' && GLOBE?.titleNow()) || null;
/** a step back out: from a topic to its field, from a field to all of it @returns {boolean} whether there was one */
export const stepOut = () => VIEW === 'world' && !!GLOBE?.stepBack();
/** where a page is in Your world */
export const worldRoute = (/** @type {any} */ p) => (p && atlasNow().at.has(placeKeyOf(p)) ? `/world?at=${encodeURIComponent(slugOf(p.title))}` : '/world');
/** opens what a row stands for, or a place on the globe @param {string} at @param {HTMLElement | null} [src] what travels to be the page's title */
export function openAt(at, src = null) {
  const [k, v] = [at[0], at.slice(2)], from = canVT() ? src : null; if (k === 'p') { const p = pageOf(v); if (p) openPage(p, 'world', from); return; }
  const u = atlasNow().ahead.get(v); if (u) openTopic(u.title, { via: 'world', src: from, hint: { gloss: u.hook, kind: u.kind } });
}

/* ================= at a page's end: where it is =================
   The page has been read, so its place in Your world is there: the pages it is beside, and, the first time, its own light coming on. */
const LIT = new Set();
export const stripHTML = () => `<a class="ws" href="/world"><span class="ws-map" aria-hidden="true"></span><span class="ws-cap"><b></b><span></span></span>${ic('arrow')}</a>`;
/** @param {any} p @param {HTMLElement} el */
export function mountStrip(p, el) {
  const a = /** @type {HTMLAnchorElement} */ ($('.ws', el)); if (!a || a.dataset.pid === p.id) return; a.dataset.pid = p.id; STRIP.leave(); stills().catch(() => {}); const fresh = (p.first || 0) >= BOOT && !LIT.has(p.id);
  const io = new IntersectionObserver(es => {
    if (!es.some(e => e.isIntersecting)) return; io.disconnect(); if (!a.isConnected) return; const atlas = atlasNow(), i = atlas.at.get(placeKeyOf(p)); if (i == null) { a.hidden = true; return; }
    captionOf(a, p, atlas, i); LIT.add(p.id); STRIP.put($('.ws-map', a), { atlas, shape: 'place', at: i, fresh });
  }, { threshold: .3 });
  io.observe(a);
}
function captionOf(/** @type {HTMLAnchorElement} */ a, /** @type {any} */ p, /** @type {Atlas} */ atlas, /** @type {number} */ i) {
  const { places, fields } = atlas, f = places[i].field, others = beside(atlas, i).map(x => places[x].title); a.href = worldRoute(p); $('b', a).textContent = places.length === 1 ? 'Your world starts here' : `Your world: ${FIELDS[f].name}`;
  $('.ws-cap > span', a).innerHTML = places.length === 1 ? 'Every page you read puts a light on it.' : others.length ? `Beside ${listed(others, 2)}` : fields[f].length > 1 ? `One of ${fields[f].length} topics there` : 'The first light there';
}
/** the read topics nearest to one: those it is tied to, the closest tie first, then the rest of its field */
function beside(/** @type {Atlas} */ { places, ties, fields }, /** @type {number} */ i) {
  const tied = ties.filter(t => (t.a === i || t.b === i) && (t.link || t.went)).sort((a, b) => b.w - a.w).map(t => (t.a === i ? t.b : t.a)); return [...new Set([...tied, ...[...fields[places[i].field]].sort((a, b) => places[b].deg - places[a].deg)])].filter(x => x !== i);
}
export const leaveStrip = () => STRIP.leave();

/* ================= beside a page: the sidebar's ================= */
let MINIAT = '';
export function sleepMini() { MINIAT = ''; MINI.leave(); }
export function renderMini(fresh = false) {
  const pane = $('#worldPane'); if (!pane) return; const atlas = atlasNow(), { places } = atlas, p = curPage(), i = p ? atlas.at.get(placeKeyOf(p)) ?? -1 : -1, id = `${WV},${CUR}`;
  $('#sideStats').textContent = places.length ? worldSum(atlas) : 'Your world starts with this page'; if (MINIAT === id && !fresh) return; MINIAT = id;
  const near = i >= 0 ? beside(atlas, i).slice(0, 7) : [], met = i >= 0 ? meetings(atlas, { field: places[i].field, count: 4 }).filter(u => u.from.length > 1) : [];
  pane.innerHTML = places.length ? `<div class="mini"><a class="mini-map" href="${esc(worldRoute(i >= 0 ? p : null))}" aria-label="Open Your world"></a><div class="mini-in">${part('Beside it', near.map(x => placeRow(atlas, x)))}${part('Where your pages meet', met.map(u => aheadRow(u, metOn(atlas, u))))}</div></div>` : '<p class="side-none">Every page you finish puts a light on it.</p>';
  if (places.length) MINI.put($('.mini-map', pane), { atlas, shape: 'whole', at: i, fresh });
}
/* a page finished: its light comes on beside it, if that is open; otherwise only the count moves */
export function worldGrew(/** @type {any} */ p) { if (VIEW === 'page' && !sideClosed() && SIDE === 'world' && p.id === CUR) renderMini(true); }

/* ================= on the front page: the last card ================= */
export function mountWorldCard(/** @type {HTMLElement} */ host) { const atlas = atlasNow(); if (atlas.places.length) CARD.put(host, { atlas, shape: 'card' }); }
export const leaveCard = () => CARD.leave();

/* What this module does when the page starts. main.js runs these in order, after every module has loaded. */
export function init() {
/* a reader with a world will want a globe soon */
if (Object.keys(store.pages).length) setTimeout(() => { stills().catch(() => {}); globes().catch(() => {}); }, 1200);
document.addEventListener('click', e => {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button > 0) return; const el = /** @type {HTMLElement | null} */ (/** @type {HTMLElement} */ (e.target).closest('a.wo-r[data-at]'));
  if (el) { e.preventDefault(); e.stopPropagation(); openAt(el.dataset.at || '', $('b', el)); }
}, true);
}
