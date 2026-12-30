/* ================= Your world: a place that everything you read adds to =================
   Its map (11-map.js) at /world with a column beside it that says what is here and where to go from it; the strip at a
   page's end, where the page's own land comes up; the sidebar's; and the front page's card. All of it is worked out from
   the pages in this browser. Only a region's name is asked for: the writer is sent the titles in it, and nothing else. */
import { clip, plain, typeset } from '../shared/article.js';
import { buildAtlas, findRegions, layOut, leadsOf, meetings, placeKeyOf, unjoined } from '../shared/atlas.js';
import { routeOf, slugOf, topicKey } from '../shared/world.js';
import { kattr } from './01-data.js';
import { $, $$, announce, applyTheme, errText, esc, reducedMotion, relTime, save, store, toast, writeList } from './02-util.js';
import { ic } from './03-icons.js';
import { CUR, canVT, curPage, go, openTopic, pageOf, trailPages } from './04-pages.js';
import { WV } from './05-render.js';
import { toggleSave } from './06-page-end.js';
import { saveFile, trailSheet } from './08-sheets.js';
import { SIDE, sideClosed } from './10-tools.js';
import { openPage } from './12-chrome.js';
import { DOORS } from './13-landing.js';
import { tipAttrs } from './14-map-tips.js';
import { BOOT, VIEW } from './16-router.js';
import { askKeeps, recapTrail, wantsKeep } from './17-share.js';

/* The map itself comes when one is first wanted: a first visit has no world to draw. */
/** @type {Promise<typeof import('./11-map.js')> | null} */ let MAPS = null;
const maps = () => (MAPS ||= import('./11-map.js').catch(e => { MAPS = null; throw e; }));
/** A place on screen for one map. What was in it goes first, and one that comes after the reader has moved on isn't kept. */
function slot() {
  let n = 0; return {
    map: /** @type {ReturnType<typeof import('./11-map.js').makeMap> | null} */ (null), leave() { n++; this.map?.destroy(); this.map = null; },
    /** @param {HTMLElement} host @param {Parameters<typeof import('./11-map.js').makeMap>[1]} o */
    async put(host, o) { this.leave(); const at = n; try { const { makeMap } = await maps(); return at === n && host.isConnected ? (this.map = makeMap(host, o)) : null; } catch { return null; } },
  };
}
const WORLD = slot(), STRIP = slot(), MINI = slot(), CARD = slot();

/* ================= the atlas, as the world stands now ================= */
let NOW = { v: -1, cur: '', /** @type {import('../shared/atlas.js').Atlas | null} */ atlas: null };
export function atlasNow() {
  const cur = CUR || store.current; if (NOW.atlas && NOW.v === WV && NOW.cur === cur) return NOW.atlas;
  const atlas = findRegions(buildAtlas(store.pages, store.trails, { current: cur }), store.regions); const { places, regions } = atlas;
  if (layOut(atlas, store.map)) { store.map = Object.fromEntries(places.map(p => [p.key, [p.x, p.y]])); save(); }
  /* a name goes on with its region as that grows */
  const named = regions.flatMap(r => (r.named ? [{ ...r.named, keys: r.places.map(i => places[i].key) }] : [])); if (named.length && JSON.stringify(named) !== JSON.stringify(store.regions)) { store.regions = named; save(); }
  NOW = { v: WV, cur, atlas }; return atlas;
}
/** what a page leads to that isn't read, nearest first @param {import('../shared/atlas.js').Atlas} atlas @param {number} i */
export const leads = (atlas, i) => leadsOf(atlas, i, pageOf(atlas.places[i]?.pid)?.links || []);
/** the topics off the coast of the whole world: where pages meet, and while there are few of those, the first ways on
    @param {import('../shared/atlas.js').Atlas} atlas */
function offTheCoast(atlas) {
  const met = meetings(atlas, { count: 6 }), out = new Map(met.map(u => [u.key, /** @type {import('../shared/atlas.js').Ahead} */ (u)])), late = atlas.places.map((p, i) => i).sort((a, b) => atlas.places[b].last - atlas.places[a].last).slice(0, 6), want = atlas.places.length < 2 ? 6 : 7;
  for (let n = 0; n < 6 && out.size < want; n++) for (const i of late) { const u = leads(atlas, i)[n]; if (u && out.size < want && !out.has(u.key)) out.set(u.key, u); }
  return [...out.values()];
}

/* ---------- a region's name ----------
   Asked for once, when a region first has three places in it, and again only when it is twice what it was. Until then, or
   if none comes, it goes by the place it is around. */
let ASKED = 0;
/** @param {() => void} told */
async function nameRegions(told) {
  const { regions, places } = atlasNow(); const want = regions.filter(r => r.places.length > 2 && (!r.named || r.places.length >= (r.named.n || 3) * 2)).slice(0, 12); if (!want.length || Date.now() - ASKED < 60e3) return; ASKED = Date.now();
  const sets = want.map(r => r.places.map(i => places[i].key));
  const take = (/** @type {any[]} */ list) => {
    let more = false; for (const x of list) { const keys = sets[x?.n - 1], name = clip(String(x?.name || ''), 32); if (!keys || !name || store.regions.some(o => o.name === name)) continue; store.regions = [...store.regions.filter(o => o.keys.filter(k => keys.includes(k)).length * 2 < keys.length), { name, keys, n: keys.length }]; more = true; }
    if (more) { NOW.v = -1; save(); told(); }
  };
  try { take(await writeList('regions', { regions: want.map(r => ({ topics: r.places.map(i => places[i].title) })), taken: regions.filter(r => r.named && !want.includes(r)).map(r => r.name) })); } catch { /* they go by the place they are around */ }
}

/* ================= the full page: /world ================= */
/** what the column is on @type {{ k: 'all' | 'region' | 'place' | 'shore' | 'trail' | 'link', i?: number, key?: string, from?: string }} */ let ON = { k: 'all' };
let QUERY = '';
/** how far back in time the map is: how many pages had been read, or 0 for now */ let PAST = 0;
/** when Your world was last looked at, and what has been read since */ let NEWS = 0;
/** the pages being read back for the one thing to keep from each */ const KEEPS = new Set();
const wide = () => matchMedia('(min-width: 900px)').matches;
const s = (/** @type {number} */ n, /** @type {string} */ one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const day = (/** @type {number} */ t) => new Date(t).toLocaleDateString(undefined, { month: 'long', day: 'numeric', ...(new Date(t).getFullYear() === new Date().getFullYear() ? {} : { year: 'numeric' }) });
const listed = (/** @type {string[]} */ names, most = 3) => { const n = names.slice(0, most).map(t => esc(clip(t, 34))), more = names.length - n.length; if (more > 0) return `${n.join(', ')} and ${more} more`; return n.length > 1 ? `${n.slice(0, -1).join(', ')} and ${n.at(-1)}` : n[0] || ''; };
/** a topic in the column: a real address, lit on the map while it is pointed at
    @param {{ title: string, kind?: string, sub?: string, href: string, at: string, read?: boolean, end?: string }} o */
const row = ({ title, kind = '', sub = '', href, at, read = true, end = '' }) => `<li><a class="wo-r" href="${esc(href)}" data-at="${esc(at)}"${kattr(kind)}><i class="wo-d${read ? '' : ' off'}" aria-hidden="true"></i><b>${esc(title)}</b>${end ? `<em>${end}</em>` : ''}${sub ? `<span>${sub}</span>` : ''}</a></li>`;
const placeRow = (/** @type {import('../shared/atlas.js').Atlas} */ atlas, /** @type {number} */ i, sub = '', end = '') => { const p = atlas.places[i], pg = pageOf(p.pid); return row({ title: p.title, kind: p.kind, sub, end, href: routeOf(pg?.req || { title: p.title }), at: `p:${i}` }); };
export const shoreRow = (/** @type {any} */ u, /** @type {string} */ sub) => row({ title: u.title, kind: u.kind, sub, href: routeOf({ title: u.title, lens: store.settings.lens }), at: `u:${u.key}`, read: false });
const regionRow = (/** @type {import('../shared/atlas.js').Atlas} */ { regions, places }, /** @type {number} */ i) => { const r = regions[i]; return `<li><button class="wo-r wo-g" type="button" data-at="g:${i}"><b>${esc(r.name)}</b><em>${r.places.length}</em>${r.places.length > 2 || r.named ? `<span class="wo-one">${esc([...r.places].sort((a, b) => places[b].deg - places[a].deg).map(p => places[p].title).join(', '))}</span>` : ''}</button></li>`; };
export const trailRow = (/** @type {any} */ t) => { const ps = trailPages(t); return `<li><button class="wo-r wo-g" type="button" data-at="t:${esc(t.id)}"><b>${esc(clip(ps[0].title, 40))}${ps.length > 1 ? ` <i class="wo-to">to</i> ${esc(clip(ps.at(-1).title, 40))}` : ''}</b><em>${ic('play')}</em><span>${s(ps.length, 'topic')}, ${esc(relTime(t.steps.at(-1)[1]))}</span></button></li>`; };
export const part = (/** @type {string} */ name, /** @type {string[]} */ rows, more = '') => (rows.length ? `<section class="wo-s"><h2 class="lbl">${name}</h2><ul>${rows.join('')}</ul>${more}</section>` : '');
/** a list that shows its first few until asked for the rest */
const folded = (/** @type {string} */ name, /** @type {string[]} */ rows, /** @type {number} */ most) => (rows.length > most + 1 ? part(name, rows.map((r, i) => (i < most ? r : r.replace('<li>', '<li hidden>'))), `<button class="wo-more" type="button" data-wo="more">All ${rows.length}</button>`) : part(name, rows));
/** what to remember a page by: the one thing kept from it, or else its first line */
const lineOf = (/** @type {import('../shared/atlas.js').Atlas} */ atlas, /** @type {number} */ i) => { const p = pageOf(atlas.places[i]?.pid); return p?.keep || typeset(plain(p?.deck || '')); };
const kept = (/** @type {import('../shared/atlas.js').Atlas} */ atlas, /** @type {number} */ i) => !!pageOf(atlas.places[i]?.pid)?.keep;
/** two topics nothing joins yet, another two each day @param {import('../shared/atlas.js').Atlas} atlas */
export const apart = atlas => { const two = atlas.places.length > 3 ? unjoined(atlas, Math.floor(Date.now() / 864e5)) : null; if (!two) return ''; const [a, b] = two.map(i => atlas.places[i].title); return part('Nothing joins these yet', [`<li><button class="wo-r wo-g" type="button" data-at="b:${two.join()}"><b>${esc(clip(a, 40))} <i class="wo-to">and</i> ${esc(clip(b, 40))}</b><em>${ic('connect')}</em><span>Write the page that does, and land comes up between them.</span></button></li>`]); };
export const metOn = (/** @type {import('../shared/atlas.js').Atlas} */ { places }, /** @type {any} */ u) => `On ${listed(u.from.map((/** @type {number} */ i) => places[i].title))}`;
const backTo = (/** @type {string} */ at, /** @type {string} */ name) => `<button class="wo-back" type="button" data-at="${at}">${ic('left')}<span>${esc(name)}</span></button>`;

/** what the column says, for what is chosen on the map @returns {string} */
function columnHTML() {
  const atlas = atlasNow(), { places, regions } = atlas;
  if (ON.k === 'place') {
    const p = places[/** @type {number} */ (ON.i)], pg = pageOf(p.pid), r = regions[p.region], ways = leads(atlas, /** @type {number} */ (ON.i)).slice(0, 7), near = atlas.ties.filter(t => (t.a === ON.i || t.b === ON.i) && (t.link || t.went)).sort((a, b) => b.w - a.w).map(t => (t.a === ON.i ? t.b : t.a));
    return `${r.places.length > 2 ? backTo(`g:${p.region}`, r.name) : backTo('all', 'Your world')}
<header class="wo-h"><p class="where"><span class="kind"${kattr(p.kind)}>${esc(p.kind || 'topic')}</span></p><h1 class="wo-t">${esc(p.title)}</h1>${pg?.deck ? `<p class="wo-deck">${esc(typeset(plain(pg.deck)))}</p>` : ''}</header>
<div class="wo-a"><a class="btn glow" href="${esc(routeOf(pg?.req || { title: p.title }))}" data-wo="open">Open page</a>${places.length > 1 && !p.pair ? '<button class="btn" type="button" data-wo="link">Connect</button>' : ''}<button class="tool ib save" type="button" data-wo="save" aria-pressed="${!!p.saved}"${tipAttrs(p.saved ? 'Saved. Click to unsave' : 'Save this page')}>${ic('star')}</button></div>
${part('Leads to', ways.map(u => shoreRow(u, u.hook ? esc(typeset(u.hook)) : '')))}${part('Joined to', near.slice(0, 8).map(i => placeRow(atlas, i)))}<p class="wo-fine">Read ${esc(relTime(p.last))}${p.first < p.last - 864e5 ? `, first on ${esc(day(p.first))}` : ''}.</p>`;
  }
  if (ON.k === 'shore') {
    const u = atlas.ahead.get(ON.key || ''); if (u) return `${backTo(ON.from || 'all', ON.from?.startsWith('g:') ? regions[+ON.from.slice(2)].name : ON.from?.startsWith('p:') ? places[+ON.from.slice(2)].title : 'Your world')}
<header class="wo-h"><p class="where">${u.kind ? `<span class="kind"${kattr(u.kind)}>${esc(u.kind)}</span>` : ''}<span class="lbl">Not read yet</span></p><h1 class="wo-t">${esc(u.title)}</h1>${u.hook ? `<p class="wo-deck">${esc(typeset(u.hook))}</p>` : ''}</header>
<div class="wo-a"><a class="btn glow" href="${esc(routeOf({ title: u.title, lens: store.settings.lens }))}" data-wo="open">Open page</a></div>${part(u.from.length > 1 ? 'Where your pages meet' : 'Led here by', u.from.map(i => placeRow(atlas, i)))}`;
  }
  if (ON.k === 'region') {
    const i = /** @type {number} */ (ON.i), r = regions[i], ps = [...r.places].sort((a, b) => places[b].last - places[a].last), met = meetings(atlas, { region: i, count: 7 });
    return `${backTo('all', 'Your world')}<header class="wo-h"><h1 class="wo-t">${esc(r.name)}</h1><p class="wo-sum">${s(r.places.length, 'topic')}, begun ${esc(day(Math.min(...ps.map(p => places[p].first))))}</p></header>
${ps.length > 1 && ps.some(p => wantsKeep(pageOf(places[p].pid))) ? `<div class="wo-a"><button class="btn" type="button" data-wo="keep"${ps.some(p => KEEPS.has(places[p].pid)) ? ' disabled' : ''}>${ps.some(p => KEEPS.has(places[p].pid)) ? 'Reading them back…' : 'What to remember'}</button></div>` : ''}
${folded(ps.every(p => kept(atlas, p)) ? 'What to remember' : 'Topics', ps.map(p => placeRow(atlas, p, esc(lineOf(atlas, p)))), 8)}${part('One page away', met.map(u => shoreRow(u, u.from.length > 1 ? metOn(atlas, u) : u.hook ? esc(typeset(u.hook)) : metOn(atlas, u))))}`;
  }
  if (ON.k === 'trail') {
    const t = store.trails.find((/** @type {any} */ x) => x.id === ON.key), ps = t ? trailPages(t) : [];
    return `${backTo('all', 'Your world')}<header class="wo-h"><h1 class="wo-t">${esc(ps[0]?.title || 'A trail')}${ps.length > 1 ? ` <i class="wo-to">to</i> ${esc(ps.at(-1).title)}` : ''}</h1><p class="wo-sum">${s(ps.length, 'topic')}, ${esc(relTime(t.steps.at(-1)[1]))}</p></header>
<div class="wo-a">${ps.length > 1 ? `<button class="btn glow" type="button" data-wo="recap">Recap</button><button class="btn" type="button" data-wo="again">${ic('play')}Again</button>` : ''}<button class="btn" type="button" data-wo="steps">Step by step</button></div>${part('In the order you read them', ps.map(p => { const i = atlas.at.get(placeKeyOf(p)); return i == null ? '' : placeRow(atlas, i); }))}`;
  }
  if (ON.k === 'link') {
    const a = places[/** @type {number} */ (ON.i)]; const others = places.map((p, i) => i).filter(i => i !== ON.i && !places[i].pair).sort((x, y) => Number(places[y].region !== a.region) - Number(places[x].region !== a.region) || places[y].last - places[x].last);
    return `${backTo(`p:${ON.i}`, a.title)}<header class="wo-h"><h1 class="wo-t">Connect ${esc(a.title)} to…</h1><p class="wo-sum">Pick another topic, here or on the map. Dorkhub writes the page that joins the two, and the land between them comes up.</p></header>${findHTML('Filter your topics')}<div class="wo-body"><section class="wo-s"><ul>${others.map(i => placeRow(atlas, i, places[i].region === a.region ? '' : esc(regions[places[i].region].places.length > 2 ? regions[places[i].region].name : ''))).join('')}</ul></section></div>`;
  }
  if (!places.length) return `<header class="wo-h"><h1 class="wo-t">Your world</h1><p class="wo-deck">Every page you read comes up here as land, and the world grows to hold it. Nothing has yet, so start anywhere.</p></header>${part('Free to read now', [...atlas.ahead.values()].map(u => shoreRow(u, esc(typeset(u.hook)))))}`;
  const big = regions.filter(r => r.places.length > 1).length, alone = regions.map((r, i) => i).filter(i => regions[i].places.length === 1), since = Math.min(...places.map(p => p.first)), news = NEWS ? places.filter(p => p.first > NEWS).length : 0;
  return `<header class="wo-h"><h1 class="wo-t">Your world</h1><p class="wo-sum">${s(places.length, 'topic')}${big > 1 ? ` in ${s(big, 'region')}` : ''}, ${news && news < places.length ? `${news} new since you last looked` : `since ${esc(day(since))}`}</p></header>${places.length > 5 ? findHTML('Find a topic') : ''}<div class="wo-body">${bodyHTML(atlas, alone)}</div>`;
}
const findHTML = (/** @type {string} */ hint) => `<label class="wo-find"><span class="sr">${hint}</span>${ic('search')}<input id="woFind" type="search" placeholder="${hint}" autocomplete="off" value="${esc(QUERY)}"></label>`;
/** @param {import('../shared/atlas.js').Atlas} atlas @param {number[]} alone the places in no region */
function bodyHTML(atlas, alone) {
  const { places, regions } = atlas, met = meetings(atlas, { count: 3 }), saved = places.map((p, i) => i).filter(i => places[i].saved).sort((a, b) => places[b].saved - places[a].saved), trails = store.trails.filter((/** @type {any} */ t) => trailPages(t).length > 1);
  const first = met.length ? part('Where your pages meet', met.map(u => shoreRow(u, metOn(atlas, u)))) : part('One page away', offTheCoast(atlas).slice(0, 5).map(u => shoreRow(u, u.hook ? esc(typeset(u.hook)) : metOn(atlas, u))));
  const groups = regions.map((r, i) => i).filter(i => regions[i].places.length > 1);
  return `${first}${apart(atlas)}${part(groups.length > 1 || places.length > 8 ? 'Regions' : '', groups.length > 1 || places.length > 8 ? groups.map(i => regionRow(atlas, i)) : [])}${groups.length > 1 || places.length > 8 ? folded('On their own', alone.map(i => placeRow(atlas, regions[i].places[0])), 3) : part('Topics', places.map((p, i) => placeRow(atlas, i)).reverse())}${folded('Trails', trails.map(trailRow), 3)}${folded('Saved', saved.map(i => placeRow(atlas, i)), 4)}`;
}
const deckOf = (/** @type {import('../shared/atlas.js').Atlas} */ atlas, /** @type {number} */ i) => plain(pageOf(atlas.places[i].pid)?.deck || '');
/** what is typed, looked for in what you've read and then in what your pages mention */
function found() {
  const atlas = atlasNow(), q = QUERY.toLowerCase(), starts = new RegExp(`(^|[^\\p{L}\\p{N}])${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'iu'), has = (/** @type {string} */ t) => t.toLowerCase().includes(q); const rank = (/** @type {string} */ t) => (t.toLowerCase().startsWith(q) ? 0 : starts.test(t) ? 1 : has(t) ? 2 : 3);
  const read = atlas.places.map((p, i) => i).filter(i => has(atlas.places[i].title) || (q.length > 2 && starts.test(deckOf(atlas, i)))).sort((a, b) => rank(atlas.places[a].title) - rank(atlas.places[b].title) || atlas.places[b].last - atlas.places[a].last);
  const met = [...atlas.ahead.values()].filter(u => has(u.title)).sort((a, b) => rank(a.title) - rank(b.title) || b.from.length - a.from.length); return { atlas, read, met };
}
function foundHTML() {
  const { atlas, read, met } = found(); if (ON.k === 'link') return read.filter(i => i !== ON.i).length ? `<section class="wo-s"><ul>${read.filter(i => i !== ON.i).map(i => placeRow(atlas, i)).join('')}</ul></section>` : `<p class="wo-none">You haven’t read a page on “${esc(QUERY)}” yet.</p>`;
  return `${part('Read', read.slice(0, 12).map(i => placeRow(atlas, i, atlas.places[i].title.toLowerCase().includes(QUERY.toLowerCase()) ? '' : esc(typeset(deckOf(atlas, i))))))}${part('On your pages, not read', met.slice(0, 8).map(u => shoreRow(u, metOn(atlas, u))))}` || `<p class="wo-none">Nothing in your world matches “${esc(QUERY)}”.</p><div class="wo-a"><a class="btn" href="${esc(routeOf({ title: QUERY }))}">Open a page on it</a></div>`;
}

/** what the map shows for it */
function shownNow() {
  const atlas = atlasNow();
  if (ON.k === 'place') return { place: ON.i, ahead: leads(atlas, /** @type {number} */ (ON.i)).slice(0, 7) };
  if (ON.k === 'region') return { region: ON.i, ahead: meetings(atlas, { region: ON.i, count: 7 }) };
  if (ON.k === 'shore') { const u = atlas.ahead.get(ON.key || ''); return { shore: ON.key, ahead: u ? [u] : [] }; }
  if (ON.k === 'link') return { link: ON.i };
  if (ON.k === 'trail') return { trail: legsOf(store.trails.find((/** @type {any} */ t) => t.id === ON.key)) };
  return { ahead: atlas.places.length ? offTheCoast(atlas) : [...atlas.ahead.values()] };
}
/** a trail as the ground it covers: each step from the page it came from, or the one before @param {any} t */
function legsOf(t) {
  const { at } = atlasNow(), where = (/** @type {string} */ id) => { const p = pageOf(id); return p ? at.get(placeKeyOf(p)) : undefined; }; /** @type {{ from: number, to: number }[]} */ const out = []; let was = /** @type {number | undefined} */ (undefined); const seen = new Set();
  for (const [pid, , from] of t?.steps || []) { const to = where(pid), a = (from && where(from)) ?? was; if (to == null) continue; if (a != null && a !== to && !seen.has(to)) out.push({ from: a, to }); seen.add(to); was = to; }
  return out;
}
/** @param {string} at "all", "p:3" a place, "g:1" a region, "u:<key>" a topic off the coast, "t:<id>" a trail, "l:3" a connection from a place
    @param {{ instant?: boolean }} [o] */
function turnTo(at, { instant = false } = {}) {
  const [k, ...rest] = at.split(':'), v = rest.join(':'), before = ON; QUERY = ''; WORLD.map?.stop(); if (PAST) toTime(Infinity, true); hush();
  ON = k === 'p' ? { k: 'place', i: +v } : k === 'g' ? { k: 'region', i: +v } : k === 'u' ? { k: 'shore', key: v, from: before.k === 'place' ? `p:${before.i}` : before.k === 'region' ? `g:${before.i}` : before.k === 'shore' ? before.from : 'all' } : k === 't' ? { k: 'trail', key: v } : k === 'l' ? { k: 'link', i: +v } : { k: 'all' };
  drawColumn(!instant); WORLD.map?.show(shownNow(), { instant }); keepAddress();
  if (!instant) { const col = $('.wo-col'); if (col) col.scrollTop = 0; if (!wide() && scrollY > 0) window.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' }); announce($('.wo-t')?.textContent || ''); }
}
function drawColumn(come = false) { const el = $('.wo-in'); if (!el) return; el.innerHTML = columnHTML(); el.classList.remove('come'); if (come) { void el.offsetWidth; el.classList.add('come'); } $('.wo')?.setAttribute('data-on', ON.k); }
/* the address says what is chosen, so Back from a page, or a reload, comes back to it */
function keepAddress() {
  const { places, regions } = atlasNow(), qs = new URLSearchParams(); if (ON.k === 'place' || ON.k === 'link') qs.set('at', slugOf(places[/** @type {number} */ (ON.i)].title)); else if (ON.k === 'region') qs.set('region', slugOf(places[regions[/** @type {number} */ (ON.i)].hub].title)); else if (ON.k === 'trail') qs.set('trail', ON.key || '');
  const url = `/world${qs.size ? `?${qs}` : ''}`; if (location.pathname + location.search !== url) history.replaceState(history.state, '', url);
}
function fromAddress() {
  const { places } = atlasNow(), qs = new URLSearchParams(location.search), one = (/** @type {string | null} */ slug) => (slug ? places.findIndex(p => slugOf(p.title) === slug) : -1), at = one(qs.get('at')), g = one(qs.get('region')), t = qs.get('trail');
  return at >= 0 ? `p:${at}` : g >= 0 ? `g:${places[g].region}` : t && legsOf(store.trails.find((/** @type {any} */ x) => x.id === t)).length ? `t:${t}` : 'all';
}
/* nothing read yet: a bare little world, with somewhere to start lying in its water */
export function startIn(/** @type {import('../shared/atlas.js').Atlas} */ atlas) { DOORS.slice(0, 5).forEach((d, rank) => { const key = topicKey(d.t); atlas.ahead.set(key, { key, title: d.t, kind: d.k, hook: d.h, from: [], last: 0, rank }); }); }
/* the trial: four other ways, to compare (11-yw.js), where ?look= asks for one, or did on this visit. Not on dorkhub.com */
let YW = /** @type {typeof import('./11-yw.js') | null} */ (null), HEARD = false;
const trying = () => { const q = new URLSearchParams(location.search).get('look'); try { return !!q || !!sessionStorage.getItem('yw-look'); } catch { return !!q; } };
async function tryLook() {
  const ya = YW ||= await import('./11-yw.js'); if (VIEW !== 'world' || ya.filled()) return; if (!HEARD) { HEARD = true; ya.listenLooks(showWorld); }
  const live = ya.lookNow() === 'now'; ya.leaveLook(); document.body.classList.toggle('at-yw', !live); applyTheme(); if (live) { showNow(); ya.showStyles(); ya.showSwitch(); } else { WORLD.leave(); ya.showLook(); nameRegions(() => { if (VIEW === 'world' && document.body.classList.contains('at-yw')) ya.showLook(); }); }
}
export function showWorld() { if (trying()) { tryLook(); return; } showNow(); }
function showNow() {
  document.title = 'Your world: dorkhub'; const seen = store.settings.worldSeen || 0, first = !Object.keys(store.map).length, atlas = atlasNow(), { places } = atlas; QUERY = ''; PAST = 0; NEWS = first ? 0 : seen;
  if (!places.length) startIn(atlas);
  const act = (/** @type {string} */ w, /** @type {string} */ icon, /** @type {string} */ name) => `<button class="tool ib" type="button" data-wo="${w}"${tipAttrs(name)}>${ic(icon)}</button>`;
  $('#view').innerHTML = `<section class="wo"><div class="wo-map" id="woMap"><p class="wo-when" aria-hidden="true" hidden><b class="bignum"></b><span class="lbl"></span></p><div class="wo-acts" role="toolbar" aria-label="The map">${act('out', 'minus', 'Further out')}${act('in', 'plus', 'Closer')}${act('fit', 'fit', 'See all of it')}${places.length ? act('image', 'image', 'Save a picture of it') : ''}</div>${places.length > 3 ? railHTML(places) : ''}<p class="wo-say" aria-hidden="true"></p></div><div class="wo-col"><div class="wo-in"></div></div></section>`;
  const room = () => { if (!wide()) return { l: 0, t: 50, r: 0, b: places.length > 3 ? 84 : 62 }; const col = $('.wo-col'); return { l: col && !$('.wo.growing') ? col.offsetLeft + col.offsetWidth : 0, t: 56, r: 0, b: 44 }; };
  const map = WORLD.put($('#woMap'), { room, label: `A map of ${places.length ? `the ${s(places.length, 'topic')} you have read` : 'your world, with nothing on it yet'}. Arrow keys go between them, Enter opens one, and the column beside it lists them.`,
    onPick: (hit, how) => { if (!hit) { if (ON.k !== 'all') turnTo('all'); return; } if (ON.k === 'link') { if (hit.place != null && hit.place !== ON.i) connect(hit.place); return; } if (how === 'open') { openAt(hit); return; } if (hit.land && ON.k !== 'all') { if (!(ON.k === 'region' && ON.i === hit.region)) turnTo('all'); return; } turnTo(hit.place != null ? `p:${hit.place}` : hit.shore ? `u:${hit.shore}` : `g:${hit.region}`); },
    onPoint: (/** @type {any} */ hit, /** @type {boolean} */ byKey) => { say(hit); $$('.wo-r.on').forEach(el => el.classList.remove('on')); const at = hit?.place != null ? `p:${hit.place}` : hit?.shore ? `u:${hit.shore}` : hit?.region != null ? `g:${hit.region}` : ''; if (at) $(`.wo-in [data-at="${CSS.escape(at)}"]`)?.classList.add('on'); if (byKey && hit) { const t = hit.place != null ? places[hit.place].title : atlas.ahead.get(hit.shore)?.title; announce(`${t}, ${hit.place != null ? 'read' : 'not read yet'}`); } } });
  /* what has been read since you last looked comes up out of the sea; the first time, all of it does */
  const grow = new Set(places.filter(p => first || !seen || p.first > seen).map(p => p.key)), start = fromAddress(); ON = { k: 'all' }; turnTo(start, { instant: true }); map.then(m => { m?.set(atlasNow(), { grow }); m?.show(shownNow(), { instant: true }); m?.arrive(); }); paintRail();
  store.settings.worldSeen = Date.now(); save();
  nameRegions(() => { if (VIEW === 'world') again(); });
}
/** the world changed while it was being looked at: a name came, a page was saved */
function again() { WORLD.map?.set(atlasNow()); WORLD.map?.show(shownNow(), { still: true, instant: true }); if (!QUERY) drawColumn(); }
export const leaveWorld = () => { hush(); WORLD.leave(); YW?.leaveLook(); document.body.classList.remove('at-yw'); };
/** the column's title, which a page's own title travels to and from @returns {HTMLElement | null} */
export const worldTitle = () => YW?.lookTitle() || (VIEW === 'world' && ON.k === 'place' ? $('.wo-t') : null);
/** a step back out: from a topic to its region, from a region to the whole @returns {boolean} whether there was one */
export function stepOut() { if (document.body.classList.contains('at-yw')) return !!YW?.lookOut(); const m = WORLD.map; if (!m) return false; if (m.growing) { m.stop(); return true; } if (PAST) { toTime(Infinity); return true; } if (QUERY) { QUERY = ''; drawColumn(); m.show(shownNow()); return true; } if (ON.k === 'all') return false; turnTo(($('.wo-back')?.dataset.at) || 'all'); return true; }
/** where a page is in Your world */
export const worldRoute = (/** @type {any} */ p) => (p && atlasNow().at.has(placeKeyOf(p)) ? `/world?at=${encodeURIComponent(slugOf(p.title))}` : '/world');

/** opens what is at a place of the map, or off its coast @param {any} hit @param {HTMLElement | null} [src] what travels to be its title */
function openAt(hit, src = $('.wo-t')) {
  const atlas = atlasNow(); if (hit.place != null) { const p = pageOf(atlas.places[hit.place].pid); if (p) openPage(p, 'world', canVT() ? src : null); return; }
  const u = atlas.ahead.get(hit.shore); if (u) openTopic(u.title, { via: 'world', src: canVT() ? src : null, hint: { gloss: u.hook, kind: u.kind } });
}
function connect(/** @type {number} */ i) { const { places } = atlasNow(), a = places[/** @type {number} */ (ON.i)].title, b = places[i].title; openTopic(`${a} and ${b}`, { via: 'connect', bridge: [a, b] }); }

/* ---------- what is pointed at says something ----------
   Its name is on the map already; under it comes the one line to remember it by, or what a topic not read yet would open with. */
let SAYING = 0;
function hush() { clearTimeout(SAYING); $('.wo-say')?.classList.remove('on'); }
/** @param {any} hit */
function say(hit) {
  hush(); if (!hit || (hit.place == null && !hit.shore) || !wide()) return;
  const look = () => {
    const el = $('.wo-say'), m = WORLD.map, at = m?.spot(hit), atlas = atlasNow(); if (!el || !m || !at) return; if (m.M.fly) { SAYING = setTimeout(look, 90); return; }
    const u = hit.shore ? atlas.ahead.get(hit.shore) : null, line = u ? typeset(u.hook || '') : lineOf(atlas, hit.place), where = u?.from.length ? `Not read yet. ${metOn(atlas, u)}` : ''; if (!line && !where) return;
    el.innerHTML = `${line ? `<span>${esc(line)}</span>` : ''}${where ? `<small>${where}</small>` : ''}`; const w = el.offsetWidth, h = el.offsetHeight, x = Math.max(m.M.room.l + 8, Math.min(m.M.w - w - 16, at[0] - 16)), under = at[1] + 18 + h < m.M.h - 70;
    el.style.left = `${x}px`; el.style.top = `${under ? at[1] + 18 : at[1] - h - 18}px`; el.classList.add('on');
  };
  SAYING = setTimeout(look, 160);
}

/* ---------- the line of time ----------
   A tick for each page, in the order they were read, with a gap where you left off for the day. Dragged back, the map is what
   it was then; played, it comes up again from the first page. */
const onRail = (/** @type {any[]} */ places) => { let x = 0; const at = places.map((p, i) => (x += i ? 1 + (p.first - places[i - 1].first > 6 * 36e5 ? 1.5 : 0) : 0)); return at.map(v => v / (x || 1) * 100); };
const ticks = (/** @type {number[]} */ at) => at.map(x => `M${x.toFixed(2)} 0V1`).join('');
const railHTML = (/** @type {any[]} */ places) => `<div class="wo-time">${reducedMotion() ? '' : `<button class="tool ib" type="button" data-wo="grow"${tipAttrs('Watch it grow')}>${ic('play')}</button>`}<div class="wo-rail" style="max-width:${Math.min(560, 40 + places.length * 22)}px" role="slider" tabindex="0" aria-label="Your world over time" aria-valuemin="1" aria-valuemax="${places.length}"><svg viewBox="0 0 100 1" preserveAspectRatio="none" aria-hidden="true"><path d="${ticks(onRail(places))}"/><path class="now"/></svg><i></i><span aria-hidden="true"></span></div></div>`;
/** @param {number} [n] how many pages are up */
function paintRail(n = PAST || Infinity) {
  const el = $('.wo-rail'), when = $('.wo-when'), { places } = atlasNow(); if (!el) return; const all = places.length, k = Math.min(all, n), at = onRail(places), back = k < all, p = places[k - 1];
  $('.now', el).setAttribute('d', ticks(at.slice(0, k))); el.style.setProperty('--at', `${at[k - 1]}%`); el.classList.toggle('back', back); $('span', el).textContent = back ? clip(p.title, 40) : ''; el.setAttribute('aria-valuenow', String(k)); el.setAttribute('aria-valuetext', back ? `${day(p.first)}: ${s(k, 'topic')}, the last ${p.title}` : 'Now');
  if (when) { when.hidden = !back && !WORLD.map?.growing; $('b', when).textContent = String(k); $('span', when).textContent = day(p.first); }
}
/** the map as it was when this many pages had been read @param {number} n @param {boolean} [quiet] what is shown is about to change anyway */
function toTime(n, quiet = false) {
  const m = WORLD.map, all = atlasNow().places.length; if (!m) return; const k = Math.max(1, Math.min(all, n)), was = PAST; PAST = k < all ? k : 0; if (!quiet && !was && PAST) { if (ON.k !== 'all' || QUERY) turnTo('all'); PAST = k; } m.upTo(PAST || Infinity);
  if (!quiet && !!was !== !!PAST) { hush(); m.show(PAST ? {} : shownNow(), { still: true }); } paintRail();
}

/* ================= at a page's end: its own land comes up =================
   The page has been read, so its place in Your world is there: the land around it, the pages it is beside, and, the first
   time, the ground rising out of the sea. */
const RISEN = new Set();
export const stripHTML = () => `<a class="ws" href="/world"><span class="ws-map" aria-hidden="true"></span><span class="ws-cap"><b></b><span></span></span>${ic('arrow')}</a>`;
/** @param {any} p @param {HTMLElement} el */
export function mountStrip(p, el) {
  const a = /** @type {HTMLAnchorElement} */ ($('.ws', el)); if (!a || a.dataset.pid === p.id) return; a.dataset.pid = p.id; STRIP.leave(); maps().catch(() => {}); const fresh = (p.first || 0) >= BOOT && !RISEN.has(p.id);
  const io = new IntersectionObserver(es => { if (!es.some(e => e.isIntersecting)) return; io.disconnect(); if (!a.isConnected) return; const atlas = atlasNow(), i = atlas.at.get(placeKeyOf(p)); if (i == null) { a.hidden = true; return; } captionOf(a, p, atlas, i);
    STRIP.put($('.ws-map', a), { still: true, max: 1.3, pad: [110, 34], low: .7, room: () => ({ l: 0, t: 74, r: 0, b: 0 }) }).then(m => { if (!m) return; m.set(atlas); m.show({ place: i }, { instant: true }); if (fresh) { RISEN.add(p.id); m.set(atlas, { grow: new Set([atlas.places[i].key]) }); } }); }, { threshold: .4 });
  io.observe(a);
}
function captionOf(/** @type {HTMLAnchorElement} */ a, /** @type {any} */ p, /** @type {import('../shared/atlas.js').Atlas} */ atlas, /** @type {number} */ i) {
  const { places, regions } = atlas, r = regions[places[i].region], others = r.places.filter(x => x !== i).sort((x, y) => places[y].deg - places[x].deg).map(x => places[x].title), [b, sub] = [$('b', a), $('.ws-cap > span', a)]; a.href = worldRoute(p);
  b.textContent = places.length === 1 ? 'Your world starts here' : r.named ? r.name : 'Your world'; sub.innerHTML = places.length === 1 ? 'Every page you read adds to it.' : others.length ? `Beside ${listed(others, 2)}` : `${s(places.length, 'topic')} so far. This one stands on its own, for now.`;
}
export const leaveStrip = () => STRIP.leave();

/* ================= beside a page: the sidebar's map ================= */
let MINIAT = '';
export function sleepMini() { MINIAT = ''; }
/** @param {Set<string>} [grow] */
export function renderMini(grow) {
  const pane = $('#worldPane'); if (!pane) return; const atlas = atlasNow(), { places, regions } = atlas, p = curPage(), i = p ? atlas.at.get(placeKeyOf(p)) ?? -1 : -1, r = regions[places[i]?.region], id = `${WV},${CUR}`;
  if (!$('.mini', pane)) { pane.innerHTML = '<div class="mini"><div class="mini-map"></div><div class="mini-in"></div></div>'; MINIAT = ''; MINI.put($('.mini-map', pane), { small: true, max: 1.1, pad: [54, 34], label: 'Your world around this page', onPick: hit => { if (hit && hit.region == null) openAt(hit, null); else go(CUR ? worldRoute(pageOf(CUR)) : '/world'); } }).then(m => { if (m) { MINIAT = ''; renderMini(grow); } }); }
  $('#sideStats').textContent = places.length ? s(places.length, 'topic') : 'Your world starts with this page'; if (MINIAT === id && !grow) return; MINIAT = id;
  MINI.map?.set(atlas, { grow }); MINI.map?.show(i >= 0 ? { place: i } : {}, { instant: true }); const near = r ? r.places.filter(x => x !== i).sort((a, b) => places[b].deg - places[a].deg).slice(0, 7) : [], met = r ? meetings(atlas, { region: places[i].region, count: 4 }).filter(u => u.from.length > 1) : [];
  $('.mini-in', pane).innerHTML = places.length ? `${part(r && r.places.length > 2 ? esc(r.name) : near.length ? 'Beside it' : '', near.map(x => placeRow(atlas, x)))}${part('Where your pages meet', met.map(u => shoreRow(u, metOn(atlas, u))))}<a class="mini-open" href="/world">Open Your world ${ic('right')}</a>` : '<p class="side-none">Every page you finish adds land to it.</p>';
}
/* a page finished: its land comes up on the map beside it, if that is open; otherwise only the count moves */
export function worldGrew(/** @type {any} */ p) { if (VIEW === 'page' && !sideClosed() && SIDE === 'world' && MINI.map) renderMini(new Set([placeKeyOf(p)])); }

/* ================= on the front page: the last card ================= */
export function mountWorldCard(/** @type {HTMLElement} */ host) {
  leaveCard(); const atlas = atlasNow(); if (!atlas.places.length) return;
  CARD.put(host, { still: true, few: true, max: 1.05, pad: [30, 26], room: () => ({ l: 0, t: 70, r: 0, b: 8 }) }).then(m => { m?.set(atlas); m?.show({}, { instant: true }); });
}
export const leaveCard = () => CARD.leave();
export const worldSum = () => { const { places, regions } = atlasNow(), big = regions.filter(r => r.places.length > 1).length; return `${s(places.length, 'topic')}${big > 1 ? ` in ${s(big, 'region')}` : ''}`; };
/** the maps on screen draw again in the new theme's colours */
export function rethemeMaps() { for (const at of [WORLD, MINI, STRIP, CARD]) at.map?.retheme(); }

/* What this module does when the page starts. main.js runs these in order, after every module has loaded. */
export function init() {
/* a reader with a world to draw will want its map soon */
if (Object.keys(store.pages).length) setTimeout(() => maps().catch(() => {}), 1200);
const plainClick = (/** @type {MouseEvent} */ e) => !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button > 0);
/** what a row of the column stands for on the map */
const hitOf = (/** @type {string} */ at) => (at.startsWith('p:') ? { place: +at.slice(2) } : at.startsWith('u:') ? { shore: at.slice(2) } : at.startsWith('g:') ? { region: +at.slice(2) } : at.startsWith('b:') ? { pair: at.slice(2).split(',').map(Number) } : null);
document.addEventListener('click', e => {
  const t = /** @type {HTMLElement} */ (e.target), el = /** @type {HTMLElement | null} */ (t.closest('.wo [data-at], .wo [data-wo], .mini-in [data-at]')); if (!el || !plainClick(e)) return; const at = el.dataset.at, w = el.dataset.wo; e.preventDefault(); e.stopPropagation();
  if (at?.startsWith('b:')) { const [a, b] = at.slice(2).split(',').map(i => atlasNow().places[+i].title); openTopic(`${a} and ${b}`, { via: 'connect', bridge: [a, b] }); return; }
  if (at) { const hit = hitOf(at); if (el.tagName === 'A' && hit) { if (ON.k === 'link' && VIEW === 'world') { if (hit.place != null) connect(hit.place); } else openAt(hit, $('b', el)); } else turnTo(at); return; }
  const { places } = atlasNow(), p = ON.k === 'place' ? pageOf(places[/** @type {number} */ (ON.i)].pid) : null;
  if (w === 'open') openAt(ON.k === 'place' ? { place: ON.i } : { shore: ON.key });
  else if (w === 'link') { turnTo(`l:${ON.i}`); if (matchMedia('(hover: hover)').matches) $('#woFind')?.focus(); }
  else if (w === 'save' && p) { toggleSave(p); again(); if (p.saved && !reducedMotion()) $('.wo-a .save')?.classList.add('is-popping'); }
  else if (w === 'keep') keepRegion();
  else if (w === 'more') { $$('li[hidden]', el.parentElement).forEach(li => { li.hidden = false; }); el.remove(); }
  else if (w === 'in' || w === 'out') WORLD.map?.zoom(w === 'in' ? 1.6 : 1 / 1.6);
  else if (w === 'fit') { if (ON.k === 'all' && !QUERY) WORLD.map?.look(); else turnTo('all'); }
  else if (w === 'steps') trailSheet(store.trails.find((/** @type {any} */ x) => x.id === ON.key));
  else if (w === 'recap') recapTrail(store.trails.find((/** @type {any} */ x) => x.id === ON.key));
  else if (w === 'again') WORLD.map?.show(shownNow());
  else if (w === 'grow') grow();
  else if (w === 'image') WORLD.map?.picture({ title: 'My world', sub: `${worldSum()}, ${new Date().toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}` }).then(b => { if (b) saveFile('my-dorkhub-world.png', b); else toast('This browser couldn’t make the picture.'); });
}, true);
/* the one thing to keep from each page of a region, in the region itself, as they come */
async function keepRegion() {
  const { places, regions } = atlasNow(), r = regions[/** @type {number} */ (ON.i)], want = r.places.map(i => pageOf(places[i].pid)).filter(wantsKeep).slice(0, 12); if (!want.length) return; const told = () => { if (VIEW === 'world' && ON.k === 'region') drawColumn(); };
  want.forEach(p => KEEPS.add(p.id)); told(); try { await askKeeps(want, told); } catch (e) { toast(errText(/** @type {any} */ (e)?.code || 'dropped'), 5200); } want.forEach(p => KEEPS.delete(p.id)); told();
}
/* watching it grow: how many, and when, beside the map while it does */
function grow() {
  const m = WORLD.map; if (!m) return; if (m.growing) { m.stop(); return; } if (ON.k !== 'all' || QUERY || PAST) turnTo('all'); const root = $('.wo'); if (!wide()) window.scrollTo({ top: 0, behavior: 'smooth' });
  root.classList.add('growing');
  if (!m.grow(n => { if (!root.isConnected) return; root.classList.toggle('growing', !!n); paintRail(n || Infinity); if (!n && m === WORLD.map && ON.k === 'all' && !PAST) m.show(shownNow()); })) root.classList.remove('growing');
}
/* the line of time, under a finger, a mouse and the keys */
const nearest = (/** @type {HTMLElement} */ el, /** @type {number} */ x) => { const r = el.getBoundingClientRect(), v = (x - r.left) / r.width * 100, at = onRail(atlasNow().places); let best = 0; at.forEach((t, i) => { if (Math.abs(t - v) < Math.abs(at[best] - v)) best = i; }); return best + 1; };
document.addEventListener('pointerdown', e => {
  const el = /** @type {HTMLElement | null} */ (/** @type {HTMLElement} */ (e.target).closest?.('.wo-rail')); if (!el) { if (/** @type {HTMLElement} */ (e.target).closest?.('.wo-map')) hush(); return; } if (e.button) return; try { el.setPointerCapture(e.pointerId); } catch { /* the pointer has gone already */ } WORLD.map?.stop(); toTime(nearest(el, e.clientX));
  const move = (/** @type {PointerEvent} */ ev) => toTime(nearest(el, ev.clientX)), done = () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', done); el.removeEventListener('pointercancel', done); }; el.addEventListener('pointermove', move); el.addEventListener('pointerup', done); el.addEventListener('pointercancel', done);
});
document.addEventListener('keydown', e => { const el = /** @type {HTMLElement | null} */ (/** @type {HTMLElement} */ (e.target).closest?.('.wo-rail')); if (!el || e.metaKey || e.ctrlKey || e.altKey) return; const all = atlasNow().places.length, n = PAST || all, to = /** @type {Record<string, number>} */ ({ ArrowLeft: n - 1, ArrowDown: n - 1, ArrowRight: n + 1, ArrowUp: n + 1, PageDown: n - 5, PageUp: n + 5, Home: 1, End: all })[e.key]; if (to == null) return; e.preventDefault(); e.stopPropagation(); WORLD.map?.stop(); toTime(to); }, true);
document.addEventListener('wheel', e => { if (/** @type {HTMLElement} */ (e.target).closest?.('.wo-map')) hush(); }, { passive: true });
document.addEventListener('mouseover', e => { const map = WORLD.map || MINI.map; if (!map) return; const el = /** @type {HTMLElement | null} */ (/** @type {HTMLElement} */ (e.target).closest?.('.wo-in [data-at], .mini-in [data-at]')); const hit = el && !el.classList.contains('wo-back') ? hitOf(el.dataset.at || '') : null; if (hit || HELD) map.point(hit); HELD = !!hit; });
document.addEventListener('focusin', e => { if (!WORLD.map) return; const el = /** @type {HTMLElement | null} */ (/** @type {HTMLElement} */ (e.target).closest?.('.wo-in a[data-at], .wo-in .wo-g')); if (el && el.matches(':focus-visible')) WORLD.map.point(hitOf(el.dataset.at || '')); });
document.addEventListener('input', e => {
  const i = /** @type {HTMLInputElement} */ (e.target); if (i.id !== 'woFind') return; QUERY = i.value.trim(); const body = $('.wo-body'), atlas = atlasNow();
  if (!QUERY) { if (ON.k === 'link') { drawColumn(); $('#woFind')?.focus(); } else body.innerHTML = bodyHTML(atlas, atlas.regions.map((r, n) => n).filter(n => atlas.regions[n].places.length === 1)); WORLD.map?.show(shownNow()); return; }
  body.innerHTML = foundHTML(); const { read } = found(); WORLD.map?.show(ON.k === 'link' ? { link: ON.i, find: new Set([/** @type {number} */ (ON.i), ...read]) } : { find: new Set(read) }, { still: ON.k === 'link' || !read.length || read.length > 6 });
});
document.addEventListener('keydown', e => { if (/** @type {HTMLElement} */ (e.target).id !== 'woFind' || e.key !== 'Enter') return; e.preventDefault(); const { read } = found(); if (!QUERY) return; if (ON.k === 'link') { const i = read.find(x => x !== ON.i); if (i != null) connect(i); return; } if (read.length) turnTo(`p:${read[0]}`); else toast('That topic isn’t in your world yet.'); });
}
/** whether the column is pointing at something on the map */ let HELD = false;

