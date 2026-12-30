/* ================= Your world, to compare (trial) =================
   Will (2026-12-30), of the first four: "split between Orbit and Night. Orbit presents much more beautifully but isn't quite as functional.
   Night is more functional... a way to make the world a bit more interactive to balance both?" So `globe` is both: one planet, met at its
   horizon, drawn back from as you scroll, turned by hand, and laid out by ten fields that never change (11-yw-fields.js). `orbit` and
   `night` stay to compare it with, and `now` is the one that is live (11-world.js). All are one page: a first view that is only your world,
   its name and the one thing to read next, and under it every page you've read. The one that stays becomes Your world, and the rest go. */
import { clip, plain, typeset } from '../shared/article.js';
import { meetings } from '../shared/atlas.js';
import { routeOf, slugOf } from '../shared/world.js';
import { KIND_HEX, kattr, kindOf } from './01-data.js';
import { $, $$, announce, esc, reducedMotion, save, store } from './02-util.js';
import { ic } from './03-icons.js';
import { canVT, openTopic, pageOf, trailPages } from './04-pages.js';
import { toggleSave } from './06-page-end.js';
import { apart, atlasNow, leads, metOn, part, shoreRow, startIn, trailRow } from './11-world.js';
import { FIELDS, homes } from './11-yw-fields.js';
import { lights } from './11-yw-gl.js';
import { LOOKS } from './11-yw-looks.js';
import { openPage } from './12-chrome.js';
import { trailSheet } from './08-sheets.js';
import { tipAttrs } from './14-map-tips.js';
import { VIEW } from './16-router.js';
import STYLES from '../yw.css';

const INK = [.925, .925, .933];
const s = (/** @type {number} */ n, /** @type {string} */ one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const ease = (/** @type {number} */ t) => (t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
export const rgb = (/** @type {string} */ c) => [1, 3, 5].map(k => parseInt(c.slice(k, k + 2), 16) / 255);
const hueOf = (/** @type {string} */ kind) => /** @type {any} */ (KIND_HEX.dark)[kindOf(kind)] || '#ECECEE';

/** what is chosen @type {{ k: 'all' | 'region' | 'place', i: number }} */ let ON = { k: 'all', i: -1 };
/** the page on screen @type {ReturnType<typeof stage> | null} */ let LIVE = null;

/* ---------- a region as a figure ----------
   Its topics, and the strongest tie each has into it: a tree. Laid out from its middle outwards, so no two of its lines ever cross, and
   then let find its ease. */
function drawn(/** @type {number[]} */ list, /** @type {any[]} */ places, /** @type {any[]} */ ties) {
  const n = list.length, weight = (/** @type {number} */ a, /** @type {number} */ b) => { const t = ties.find(x => (x.a === a && x.b === b) || (x.a === b && x.b === a)); return t ? 1 + t.w + (t.link || t.went ? 1 : 0) : .3 / (1 + Math.hypot(places[a].x - places[b].x, places[a].y - places[b].y) / 100); };
  const near = list.map(() => /** @type {number[]} */ ([])), into = new Set([0]), ways = /** @type {{ a: number, b: number }[]} */ ([]);
  while (into.size < n) { let best = { a: 0, b: 0, w: -1 }; for (const a of into) for (let b = 0; b < n; b++) if (!into.has(b)) { const w = weight(list[a], list[b]) / (1 + near[a].length * .35); if (w > best.w) best = { a, b, w }; } into.add(best.b); near[best.a].push(best.b); near[best.b].push(best.a); ways.push({ a: best.a, b: best.b }); }
  /* its middle is where no branch is long */
  const deep = (/** @type {number} */ i, from = -1) => /** @type {number} */ (1 + Math.max(0, ...near[i].filter(k => k !== from).map(k => deep(k, i)))), leaves = (/** @type {number} */ i, from = -1) => /** @type {number} */ (Math.max(1, near[i].filter(k => k !== from).reduce((t, k) => t + leaves(k, i), 0)));
  const root = list.map((_, i) => i).sort((a, b) => deep(a) - deep(b) || near[b].length - near[a].length)[0], at = list.map(() => [0, 0]), tilt = (places[list[root]].title.length * 1.7) % (Math.PI * 2);
  const put = (/** @type {number} */ i, /** @type {number} */ from, /** @type {number} */ a0, /** @type {number} */ a1, /** @type {number} */ d) => { let a = a0; const kids = near[i].filter(k => k !== from), all = kids.reduce((t, k) => t + leaves(k, i), 0); kids.forEach((k, m) => { const w = (a1 - a0) * leaves(k, i) / all, mid = a + w / 2, r = d + 1 + (m % 2 ? .22 : -.12); at[k] = [Math.cos(mid) * r, Math.sin(mid) * r]; put(k, i, a, a + w, r); a += w; }); };
  put(root, -1, tilt, tilt + Math.PI * 2, 0);
  const side = (/** @type {number[]} */ p, /** @type {number[]} */ q, /** @type {number[]} */ r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]), cross = (/** @type {number} */ i) => ways.some(u => (u.a === i || u.b === i) && ways.some(v => v !== u && v.a !== u.a && v.a !== u.b && v.b !== u.a && v.b !== u.b && side(at[u.a], at[u.b], at[v.a]) * side(at[u.a], at[u.b], at[v.b]) < 0 && side(at[v.a], at[v.b], at[u.a]) * side(at[v.a], at[v.b], at[u.b]) < 0));
  for (let q = 0; q < 220; q++) for (let i = 0; i < n; i++) {
    let fx = 0, fy = 0; for (let j = 0; j < n; j++) if (j !== i) { const dx = at[i][0] - at[j][0], dy = at[i][1] - at[j][1], d = Math.hypot(dx, dy) || .01, f = Math.max(0, 1.35 - d) / d * .22; fx += dx * f; fy += dy * f; } for (const j of near[i]) { const dx = at[j][0] - at[i][0], dy = at[j][1] - at[i][1], d = Math.hypot(dx, dy) || .01, f = (d - 1.1) / d * .12; fx += dx * f; fy += dy * f; } fx -= at[i][0] * .012; fy -= at[i][1] * .02;
    const was = at[i], m = Math.hypot(fx, fy), f = m > .12 ? .12 / m : 1; at[i] = [was[0] + fx * f, was[1] + fy * f]; if (cross(i)) at[i] = was;
  }
  return { pts: at, ways: ways.map(({ a, b }) => ({ a: list[a], b: list[b], true_: ties.some(t => (t.a === list[a] && t.b === list[b]) || (t.a === list[b] && t.b === list[a])) })) };
}

/* ---------- what there is to draw ----------
   The regions, and those pages that stand alone together as one; each with its places laid about its own middle, and the least roads that
   join them, so a region is a figure and not a tangle. */
function gathered(/** @type {string} */ id) {
  const atlas = atlasNow(), { places, regions, ties } = atlas; if (id === 'globe') return fielded(atlas); if (!places.length) startIn(atlas);
  const many = regions.map((r, i) => ({ r, i })).filter(({ r }) => r.places.length > 1), lone = regions.filter(r => r.places.length === 1).map(r => r.places[0]);
  const groups = many.map(({ r, i }) => ({ name: r.name, region: i, places: [...r.places], x: r.x, y: r.y, alone: false }));
  if (lone.length) groups.push({ name: lone.length > 1 ? 'On their own' : places[lone[0]].title, region: lone.length > 1 ? -1 : places[lone[0]].region, places: lone, x: lone.reduce((t, i) => t + places[i].x, 0) / lone.length, y: lone.reduce((t, i) => t + places[i].y, 0) / lone.length, alone: true });
  /* from the one read last, each beside the one nearest to it */
  const late = places.reduce((b, p, i) => (p.last > (places[b]?.last ?? -1) ? i : b), 0), left = [...groups], out = /** @type {typeof groups} */ ([]); let at = left.find(g => g.places.includes(late) && !g.alone) || left[0];
  while (at) { left.splice(left.indexOf(at), 1); out.push(at); const from = at; at = left.sort((a, b) => Number(a.alone) - Number(b.alone) || Math.hypot(a.x - from.x, a.y - from.y) - Math.hypot(b.x - from.x, b.y - from.y))[0]; }
  const of = places.map((_, i) => out.findIndex(g => g.places.includes(i)));
  return { atlas, of, groups: out.map(g => {
    const count = new Map(); for (const i of g.places) { const k = kindOf(places[i].kind) || 'concept'; count.set(k, (count.get(k) || 0) + 1); }
    const kind = [...count].sort((a, b) => b[1] - a[1])[0]?.[0] || 'concept', { pts, ways } = g.alone ? { pts: g.places.map((_, k) => [(k - (g.places.length - 1) / 2) * 1.3, k % 2 ? .4 : -.4]), ways: [] } : drawn(g.places, places, ties);
    return { ...g, pts, ways, kind, hue: hueOf(kind) };
  }) };
}

const most = (/** @type {number[]} */ list, /** @type {any[]} */ places) => { const count = new Map(); for (const i of list) { const k = kindOf(places[i].kind) || 'concept'; count.set(k, (count.get(k) || 0) + 1); } return [...count].sort((a, b) => b[1] - a[1])[0]?.[0] || ''; };
/** the same, by the ten fields: all of them, read in or not */
function fielded(/** @type {any} */ atlas) {
  const { places, ties } = atlas, of = homes(atlas); return { atlas, of, groups: FIELDS.map((f, g) => {
    const list = places.flatMap((/** @type {any} */ _, /** @type {number} */ i) => (of[i] === g ? [i] : [])), kind = most(list, places); return { name: f.name, first: f.first, region: -1, field: g, places: list, alone: false, kind, hue: kind ? hueOf(kind) : '#9FB4E6', ...(list.length ? drawn(list, places, ties) : { pts: [], ways: [] }) };
  }) };
}
/** what a field's pages lead to that isn't read, or in a dark one, where to start */
function onward(/** @type {any} */ G, /** @type {number} */ g) {
  const { atlas, groups } = G, mine = new Set(groups[g].places); if (!mine.size) return groups[g].first[0];
  const n = (/** @type {any} */ u) => u.from.filter((/** @type {number} */ i) => mine.has(i)).length; return [...atlas.ahead.values()].filter(n).sort((a, b) => n(b) - n(a) || b.last - a.last || a.rank - b.rank)[0];
}

/* ---------- words ---------- */
const lineOf = (/** @type {any} */ p) => p?.keep || typeset(plain(p?.deck || ''));
const next = (/** @type {any} */ u, /** @type {any} */ atlas, said = 'Next') => (u ? `<a class="door yw-next" href="${esc(routeOf({ title: u.title, lens: store.settings.lens }))}"${kattr(u.kind)} ${u.from ? ` data-tip="${metOn(atlas, u)}"` : ''}><i aria-hidden="true"></i><small>${said}</small><span>${esc(clip(u.title, 34))}</span></a>` : '');
function wordsHTML(/** @type {any} */ G) {
  const { atlas } = G, { places } = atlas;
  if (ON.k === 'region' && G.groups[ON.i].field != null) { const g = G.groups[ON.i], k = g.places.length; return `<h1 class="yw-t">${esc(g.name)}</h1><p class="yw-sum">${k ? s(k, 'topic') : 'Nothing here yet'}</p><div class="yw-a">${next(onward(G, ON.i), atlas, k ? 'Next' : 'Start with')}</div>`; }
  if (!places.length) return `<h1 class="yw-t">Your world</h1><p class="yw-sum">It’s dark until you read. Every page puts a light on it.</p>${G.groups[0]?.field != null ? `<div class="yw-a">${next(FIELDS[0].first[0], atlas, 'Start with')}</div>` : ''}`;
  if (ON.k === 'region') { const g = G.groups[ON.i], met = g.region >= 0 ? meetings(atlas, { region: g.region, count: 1 })[0] : null; return `<h1 class="yw-t">${esc(g.name)}</h1><p class="yw-sum">${s(g.places.length, 'topic')}</p><div class="yw-a">${next(met, atlas)}</div>`; }
  if (ON.k === 'place') {
    const p = places[ON.i], pg = pageOf(p.pid);
    return `<h1 class="yw-t">${esc(p.title)}</h1><p class="yw-sum">${esc(clip(lineOf(pg), 150))}</p><div class="yw-a"><a class="btn glow" data-yw="open" href="${esc(routeOf(pg?.req || { title: p.title }))}">Open page</a><button class="tool ib save" type="button" data-yw="save" aria-pressed="${!!p.saved}"${tipAttrs(p.saved ? 'Saved. Click to unsave' : 'Save this page')}>${ic('star')}</button></div>`;
  }
  const met = meetings(atlas, { count: 1 })[0] || [...atlas.ahead.values()].sort((a, b) => b.last - a.last || a.rank - b.rank)[0], fields = G.groups[0].field != null, big = fields ? G.groups.filter((/** @type {any} */ g) => g.places.length).length : atlas.regions.filter((/** @type {any} */ r) => r.places.length > 1).length;
  return `<h1 class="yw-t">Your world</h1><p class="yw-sum">${s(places.length, 'topic')}${big > 1 ? ` in ${fields && big === FIELDS.length ? 'all ten fields' : s(big, fields ? 'field' : 'region')}` : ''}</p><div class="yw-a">${next(met, atlas)}${places.length > 3 && !reducedMotion() ? `<button class="tool ib" type="button" data-yw="grow"${tipAttrs('Watch it grow')}>${ic('play')}</button>` : ''}</div>`;
}
const topic = (/** @type {any} */ p) => { const pg = pageOf(p.pid); return `<li><a href="${esc(routeOf(pg?.req || { title: p.title }))}"${kattr(p.kind)}>${esc(p.title)}</a>${p.saved ? `<span class="yw-star" aria-label="saved">${ic('star')}</span>` : ''}</li>`; };
/** everything read, under the first view */
function indexHTML(/** @type {any} */ G) {
  const { atlas, groups } = G, { places } = atlas; if (!places.length) return '';
  const met = meetings(atlas, { count: 3 }), trails = store.trails.filter((/** @type {any} */ t) => trailPages(t).length > 1).slice(0, 3);
  return `<section class="yw-all"><header><h2>${places.length > 1 ? `All ${places.length} topics` : 'One topic so far'}</h2>${places.length > 11 ? `<label class="wo-find"><span class="sr">Find a topic</span>${ic('search')}<input id="ywFind" type="search" placeholder="Find a topic" autocomplete="off"></label>` : ''}</header>
<div class="yw-cols">${groups.filter((/** @type {any} */ g) => g.places.length).map((/** @type {any} */ g) => `<section><h3>${g.field != null ? `<button type="button" data-field="${g.field}" data-tip="See it on the globe">${esc(g.name)}</button>` : esc(g.alone && g.places.length === 1 ? 'On its own' : g.name)}</h3><ul>${[...g.places].sort((a, b) => places[a].title.localeCompare(places[b].title)).map(i => topic(places[i])).join('')}</ul></section>`).join('')}</div><p class="yw-none" hidden></p>
<div class="yw-on">${part('Where your pages meet', met.map(u => shoreRow(u, metOn(atlas, u))))}${groups[0].field != null ? '' : apart(atlas)}${part('Trails', trails.map(trailRow))}</div></section>`;
}

/* ================= the first view ================= */
const box = (/** @type {number[]} */ a, /** @type {number[]} */ b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
/** where names stand: beside their points, clear of each other, the first asked for first
    @param {{ i: number, x: number, y: number, w: number, h: number, must?: boolean }[]} list @param {number[][]} taken @param {number[]} room @param {number} [off] how far from the point */
export function seated(list, taken, room, off = 12) {
  const out = new Map(), all = [...taken, ...list.map(o => [o.x - 7, o.y - 7, o.x + 7, o.y + 7])];
  list.forEach((o, n) => {
    const { x, y, w, h } = o, at = { r: [x + off, y - h / 2], l: [x - off - w, y - h / 2], b: [x - w / 2, y + off - 3], t: [x - w / 2, y - off + 3 - h] }; let best = null;
    for (const [side, [l, t]] of Object.entries(at)) { const b = [l - 3, t, l + w + 3, t + h]; let bad = b[0] < room[0] || b[2] > room[2] || b[1] < room[1] || b[3] > room[3] ? 40 : 0; all.forEach((a, k) => { if (k !== taken.length + n && box(a, b)) bad += k < taken.length ? 6 : 8; }); if (!best || bad < best.bad) best = { side, bad, b }; if (!bad) break; }
    if (best && (!best.bad || (o.must && best.bad < 30))) { out.set(o.i, best.side); all.push(best.b); }
  });
  return out;
}

function stage(/** @type {string} */ id, /** @type {any} */ G, /** @type {HTMLElement} */ root) {
  const host = /** @type {HTMLElement} */ ($('.yw-stage', root)), names = /** @type {HTMLElement} */ ($('.yw-names', root)), over = /** @type {HTMLCanvasElement} */ ($('.yw-ov', root)), ctx = /** @type {CanvasRenderingContext2D} */ (over.getContext('2d')), words = /** @type {HTMLElement} */ ($('.yw-words', root));
  const gl = lights(), { atlas, groups, of } = G, { places, ahead } = atlas, still = reducedMotion() || !!gl?.soft; if (gl) host.prepend(gl.canvas);
  names.innerHTML = groups.map((/** @type {any} */ g, /** @type {number} */ i) => `<button class="yw-g" type="button" data-g="${i}" data-kind="${g.kind}"><b>${esc(g.name)}</b>${g.places.length > 1 ? `<span>${s(g.places.length, 'topic')}</span>` : ''}</button>`).join('') + places.map((/** @type {any} */ p, /** @type {number} */ i) => `<a class="yw-p" data-i="${i}" tabindex="-1" href="${esc(routeOf(pageOf(p.pid)?.req || { title: p.title }))}"${kattr(p.kind)}><i></i><span>${esc(p.title)}</span></a>`).join('') + '<p class="yw-say" aria-hidden="true"></p>';
  const bar = /** @type {HTMLElement[]} */ ($$('.yw-row button', root));
  const els = /** @type {HTMLElement[]} */ ($$('.yw-p', names)), tags = /** @type {HTMLElement[]} */ ($$('.yw-g', names)), say = /** @type {HTMLElement} */ ($('.yw-say', names));
  const S = { W: 0, H: 0, D: 1, narrow: false, atlas, groups, of, names, tags, still, on: () => ON, over: ctx, scroll: 0, seeds: /** @type {any[]} */ ([]), widths: /** @type {number[]} */ ([]), bare: !gl, hot: -1, hotG: -1, rgb: (/** @type {number} */ i) => rgb(hueOf(places[i]?.kind)), hue: (/** @type {number} */ i) => hueOf(places[i]?.kind), now: 0, cam: /** @type {any} */ (null) };
  const look = LOOKS[id](S); let built = /** @type {boolean | null} */ (null);
  /* where to start in a field that is dark: a ring on its ground */
  for (const o of S.seeds) { o.el = document.createElement('a'); o.el.className = 'yw-p yw-u yw-seed'; o.el.href = routeOf({ title: o.u.title, lens: store.settings.lens }); o.el.tabIndex = -1; o.el.dataset.key = o.u.key; o.el.dataset.kind = kindOf(o.u.kind); o.el.dataset.side = 'r'; o.el.innerHTML = `<i></i><span>${esc(o.u.title)}</span>`; names.append(o.el); o.w = /** @type {HTMLElement} */ (o.el.lastChild).offsetWidth; }
  let alive = true, raf = 0, was = 0, fly = /** @type {any} */ (null), seen = true;
  const lv = { on: [-1, 0, -1, 0], was: [-1, 0, -1, 0] }; let upto = places.length, rise = /** @type {any} */ (null);
  /** the topics not read yet, about the one chosen @type {{ u: any, el: HTMLElement, x: number, y: number, a: number }[]} */ let off = [];

  const size = () => {
    const w = host.clientWidth, h = host.clientHeight, d = Math.min(2, devicePixelRatio || 1); if (!w || !h || (w === S.W && h === S.H && d === S.D)) return; Object.assign(S, { W: w, H: h, D: d, narrow: w < 760 });
    gl?.size(w, h, d); over.width = w * d; over.height = h * d; S.widths = els.map(el => /** @type {HTMLElement} */ (el.lastChild).offsetWidth); if (built !== S.narrow) { const pts = look.build(); if (pts) gl?.load(pts); built = S.narrow; } S.cam = look.view(ON, S.cam); fly = null; settle(); wake();
  };
  /* ---------- names, once what they name has come to rest ---------- */
  function settle() {
    const tagged = look.tagged(ON), list = (look.named(ON) || []).filter((/** @type {number} */ i) => !tagged || look.every || groups[of[i]].places.length > 1).map((/** @type {number} */ i, /** @type {number} */ n_) => { const [x, y, a] = look.spot(i, S.cam); return { i, x, y, a, w: S.widths[i], h: 20, must: ON.k !== 'all' && ON.i === i || (ON.k === 'region' && (!look.free || n_ < (S.narrow ? 6 : 14))), stay: els[i].classList.contains('on') ? els[i].dataset.side : '' }; }).filter((/** @type {any} */ o) => o.a > (o.stay ? .3 : .42) && o.x > 0 && o.x < S.W && o.y < S.H - (look.free ? 96 : 0) && (!look.free || ON.k !== 'region' || of[o.i] === ON.i)), few = look.most ? list.sort((/** @type {any} */ a, /** @type {any} */ b) => (look.free && tagged ? Number(!!b.stay) - Number(!!a.stay) : 0)).slice(0, look.most(ON, S.cam)) : list;
    const r = words.getBoundingClientRect(), h = host.getBoundingClientRect(), kept = [[r.left - h.left - 14, r.top - h.top - 6, r.right - h.left + 14, r.bottom - h.top + 6]];
    if (tagged) tags.forEach((el, g) => { const m = look.middle(g, S.cam); if (m[2] > .3 && m[3] !== 1) { const b = /** @type {HTMLElement} */ (el.firstChild), w = look.free ? b.offsetWidth - 14 : el.offsetWidth, x = m[0], y = m[1]; kept.push([x - w / 2 - 4, y - 14, x + w / 2 + 4, y + (look.free ? (el.classList.contains('dark') ? 12 : 30) : el.offsetHeight - 10)]); } });
    for (const o of S.seeds) { const [x, y, a] = look.seed(o, S.cam); if (a > .2) { const left = x + o.w + 40 > S.W; o.el.dataset.side = left ? 'l' : 'r'; kept.push(left ? [x - o.w - 18, y - 12, x + 8, y + 12] : [x - 8, y - 12, x + o.w + 18, y + 12]); } }
    if (bar.length) { const b = /** @type {HTMLElement} */ (bar[0].parentElement).getBoundingClientRect(); kept.push([b.left - h.left, b.top - h.top - 6, b.right - h.left, b.bottom - h.top]); }
    lay(kept, few); const at = seated(few, kept, [10, 66, S.W - 10, S.H - 14], look.off || 12); els.forEach((el, i) => { const side = at.get(i); el.classList.toggle('on', !!side); el.tabIndex = side ? 0 : -1; if (side) el.dataset.side = side; });
  }
  /* what the chosen page leads to, in the clear about it */
  function lay(/** @type {number[][]} */ kept, /** @type {any[]} */ list) {
    off.forEach(o => o.el.remove()); off = []; if (ON.k !== 'place' && (places.length || look.free)) return;
    /* and in the globe, the read ones in other fields that it is tied to, to go over to */
    const across = look.free ? atlas.ties.filter((/** @type {any} */ t) => (t.a === ON.i || t.b === ON.i) && (t.link || t.went) && of[t.a] !== of[t.b]).sort((/** @type {any} */ a, /** @type {any} */ b) => b.w - a.w).slice(0, S.narrow ? 2 : 3).map((/** @type {any} */ t) => { const go = t.a === ON.i ? t.b : t.a; return { key: places[go].key, title: places[go].title, kind: places[go].kind, go }; }) : [];
    const all = places.length ? [...across, ...leads(atlas, ON.i).slice(0, S.narrow ? 4 : 6)] : [...ahead.values()].slice(0, 5), [cx, cy] = places.length ? look.spot(ON.i, S.cam) : [0, 0], taken = [...kept, [cx - 70, cy - 24, cx + 90, cy + 24], ...list.map(o => [o.x - 8, o.y - 13, o.x + o.w + 18, o.y + 13])];
    /* and clear of the roads to what it is tied to */
    if (places.length) for (const w of groups[of[ON.i]].ways) if (w.a === ON.i || w.b === ON.i) { const [x, y] = look.spot(w.a === ON.i ? w.b : w.a, S.cam); for (let t = .15; t < 1; t += .1) { const a = cx + (x - cx) * t, b = cy + (y - cy) * t; taken.push([a - 13, b - 9, a + 13, b + 9]); } }
    for (const u of all) {
      const el = document.createElement('a'); el.className = 'yw-p yw-u'; el.href = routeOf({ title: u.title, lens: store.settings.lens }); const k = kindOf(u.kind); if (k) el.dataset.kind = k; el.dataset.key = u.key; if (u.go != null) { el.dataset.go = u.go; el.classList.add('yw-x'); el.href = routeOf(pageOf(places[u.go].pid)?.req || { title: u.title }); } el.innerHTML = `<i></i><span>${esc(clip(u.title, 30))}${u.go != null ? `<small>${esc(groups[of[u.go]].name)}</small>` : ''}</span>`; names.append(el); const w = /** @type {HTMLElement} */ (el.lastChild).offsetWidth;
      let spot = null; if (!places.length) { const [x, y, sx, sy] = look.start(), k = all.indexOf(u), [a, b] = S.narrow ? [[-.5, -1], [.35, -.55], [-.3, 0], [.4, .5], [-.45, 1]][k] : [[-1, -.35], [-.52, .7], [-.04, -.5], [.46, .8], [.86, -.3]][k]; spot = { x: x + a * sx, y: y + b * sy, left: S.narrow ? a > 0 && x + a * sx + w + 24 > S.W : false }; }
      for (let n = 5; n < 700 && !spot; n++) { const a = n * 2.399963 + .6, r = (S.narrow ? 15 : 27) * Math.sqrt(n), x = cx + Math.cos(a) * r * (S.narrow ? 1 : 1.75), y = cy + Math.sin(a) * r * .95, left = x < cx, b = left ? [x - w - 20, y - 15, x + 12, y + 15] : [x - 12, y - 15, x + w + 20, y + 15]; if (b[0] < 14 || b[2] > S.W - 14 || b[1] < 70 || b[3] > S.H - 20 || !look.ground(x, y, S.cam) || taken.some(t => box(t, b))) continue; spot = { x, y, left }; taken.push(b); }
      if (!spot) { el.remove(); continue; } el.dataset.side = spot.left ? 'l' : 'r'; el.style.transform = `translate(${spot.x}px,${spot.y}px)`; void el.offsetWidth; el.classList.add('on'); off.push({ u, el, x: spot.x, y: spot.y, a: 0 });
    }
  }
  function aim(/** @type {number} */ g, /** @type {number} */ p) { if (lv.on[0] === g && lv.on[2] === p) return; lv.was = [...lv.on]; lv.on = [g, g < 0 ? 0 : lv.was[0] === g ? lv.was[1] : 0, p, p < 0 ? 0 : 0]; if (lv.was[0] === g) lv.was[1] = 0; wake(); }
  const focus = () => { const p = S.hot >= 0 ? S.hot : ON.k === 'place' ? ON.i : -1; aim(S.hotG >= 0 ? S.hotG : ON.k === 'region' ? ON.i : ON.k === 'place' ? of[ON.i] : p >= 0 && look.dims ? of[p] : -1, p); };
  function wake() { if (!raf && alive) raf = requestAnimationFrame(frame); }
  function frame(/** @type {number} */ now) {
    raf = 0; if (!alive || !S.W) return; if (!seen || document.hidden) { was = 0; return; } const dt = Math.min(50, was ? now - was : 16); let busy = false; S.now = now;
    if (fly) { fly.t0 ||= now; const t = Math.min(1, (now - fly.t0) / fly.ms), e = ease(t), c = /** @type {any} */ ({}); for (const k of Object.keys(fly.to)) c[k] = fly.from[k] + (fly.to[k] - fly.from[k]) * (fly.way?.[k] ? fly.way[k](t) : e); S.cam = look.along ? look.along(c, fly, e) : c; if (t >= 1) { S.cam = { ...fly.to }; fly = null; settle(); } busy = true; }
    else if ((!still || look.free) && look.drift && look.drift(S.cam, dt, ON, S.hot >= 0 || S.hotG >= 0, !!hold?.moved)) { busy = true; if (look.free) { if (look.rush) { els.forEach(x => x.classList.remove('on')); settled = now - 620; } else if (now - settled > 800) { settled = now; settle(); } } }
    const k = still ? 1 : 1 - Math.exp(-dt / 140); for (const [a, n, to] of /** @type {[number[], number, number][]} */ ([[lv.on, 1, lv.on[0] < 0 ? 0 : 1], [lv.on, 3, lv.on[2] < 0 ? 0 : 1], [lv.was, 1, 0], [lv.was, 3, 0]])) { const d = to - a[n]; if (Math.abs(d) < .004) a[n] = to; else { a[n] += d * k; busy = true; } }
    if (rise) { rise.at += dt; const n = rise.from + Math.max(0, rise.at - 300) / rise.each; upto = Math.min(places.length, n); rise.tell?.(Math.min(places.length, Math.floor(n) + 1)); if (n >= places.length) { rise.tell?.(0); rise = null; settled = now; settle(); } busy = true; }
    for (const o of off) if (o.a < 1) { o.a = Math.min(1, o.a + dt / 420); busy = true; }
    draw(); was = busy ? now : 0; if (busy) wake();
  }
  let settled = 0, front = -1, back = -1;
  function draw() {
    const { W, H, D, cam } = S; gl?.draw({ all: { room: [W, H], dpr: D, ink: INK, hue: INK, upto, on: lv.on, was: lv.was, alpha: 1, tinted: .3, size: 1, flat_: 0, soft_: 0, near_: 0, cam: [0, 0], hush_: [-9e3, -9e3, 1, 1], air_: 1, land_: [0, 1, 0, 0], turn: [1, 0, 0, 0, 1, 0, 0, 0, 1] }, parts: look.parts(cam, lv) });
    ctx.setTransform(D, 0, 0, D, 0, 0); ctx.clearRect(0, 0, W, H); look.lines?.(ctx, cam, lv, upto);
    if (off.length && places.length) { const [x, y] = look.spot(ON.i, cam); for (const o of off) { const hot = o.el.matches(':hover,:focus-visible'); ctx.globalAlpha = o.a * (hot ? .9 : .34); ctx.strokeStyle = hueOf(o.u.kind); ctx.lineWidth = 1; ctx.setLineDash([1, 5]); ctx.lineCap = 'round'; const mx = (x + o.x) / 2, my = (y + o.y) / 2 - Math.abs(x - o.x) * .08; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(mx, my, x + (o.x - x) * o.a, y + (o.y - y) * o.a); ctx.stroke(); } ctx.setLineDash([]); ctx.globalAlpha = 1; }
    if (look.free) { const q = Math.round(cam.q * 200) / 200, g = ON.k === 'region' ? ON.i : ON.k === 'place' ? of[ON.i] : look.front(cam); if (q !== back) { back = q; root.style.setProperty('--q', String(q)); root.toggleAttribute('data-back', q > .5); } if (g !== front) { front = g; bar.forEach((b, k) => b.setAttribute('aria-current', String(k === g))); const b = bar[g], row = b?.parentElement; if (row && row.scrollWidth > row.clientWidth) row.scrollTo({ left: b.offsetLeft - (row.clientWidth - b.offsetWidth) / 2, behavior: still ? 'auto' : 'smooth' }); } }
    for (const o of S.seeds) { const [x, y, a] = look.seed(o, cam); put(o.el, x, y, a, 1); o.el.classList.toggle('on', a > .2); }
    const tagged = look.tagged(ON); places.forEach((/** @type {any} */ p, /** @type {number} */ i) => { const [x, y, a, big = 1] = look.spot(i, cam), el = els[i], up = i < upto ? 1 : 0, v = a * up; put(el, x, y, v < .04 ? 0 : v, big); });
    tags.forEach((el, g) => { const m = look.middle(g, cam); if (m[4] != null) el.classList.toggle('lft', m[4]); const lit = groups[g].places.some((/** @type {number} */ i) => i < upto); if (look.free) { el.classList.toggle('dark', !lit); bar[g]?.classList.toggle('dark', !lit); } put(el, m[0], m[1], tagged ? m[2] * (lit || look.free ? 1 : 0) : 0, 1); });
  }
  const PUT = new WeakMap(); function put(/** @type {HTMLElement} */ el, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ a, /** @type {number} */ big) { const k = `${x.toFixed(1)},${y.toFixed(1)}`, o = PUT.get(el) || {}, v = a.toFixed(2); if (o.k !== k) el.style.transform = `translate(${k.replace(',', 'px,')}px)`; if (o.v !== v) { el.style.opacity = v; el.style.visibility = a > 0 ? '' : 'hidden'; } if (o.b !== big) el.style.setProperty('--big', String(big)); PUT.set(el, { k, v, b: big }); }

  /* ---------- pointing ---------- */
  let telling = 0; const hush = () => { clearTimeout(telling); say.classList.remove('on'); };
  function tell(/** @type {HTMLElement} */ el) {
    hush(); if (S.narrow) return; const i = el.dataset.i, u = el.dataset.key ? ahead.get(el.dataset.key) : null, line = u ? typeset(u.hook || '') : lineOf(pageOf(places[+(el.dataset.go || i || -1)]?.pid)); if (!line || (i != null && ON.k === 'place' && +i === ON.i)) return;
    telling = window.setTimeout(() => { say.textContent = clip(line, 130); const r = /** @type {HTMLElement} */ (el.lastChild).getBoundingClientRect(), h = host.getBoundingClientRect(), left = el.dataset.side === 'l', w = say.offsetWidth, x = Math.max(12, Math.min(S.W - w - 12, left ? r.right - h.left - w : r.left - h.left)), y = r.bottom - h.top + 4, up = y + say.offsetHeight > S.H - 16; say.style.textAlign = left ? 'right' : 'left'; say.style.transform = `translate(${x}px,${up ? r.top - h.top - say.offsetHeight - 4 : y}px)`; say.classList.add('on'); }, 130);
  }
  const point = (/** @type {Event} */ e) => { const el = /** @type {HTMLElement | null} */ (/** @type {HTMLElement} */ (e.target).closest?.('.yw-p,.yw-g')); els.forEach(x => x.classList.toggle('hot', x === el)); const i = el?.dataset.i != null ? +el.dataset.i : -1, g = el?.dataset.g != null ? +el.dataset.g : -1; if (el && el.classList.contains('yw-p')) tell(el); else hush(); if (i !== S.hot || g !== S.hotG) { S.hot = i; S.hotG = g; focus(); } wake(); };
  host.style.setProperty('--off', `${look.off || 12}px`); host.addEventListener('pointerover', point); host.addEventListener('focusin', point); host.addEventListener('pointerleave', () => { S.hot = S.hotG = -1; els.forEach(x => x.classList.remove('hot')); hush(); focus(); wake(); });
  /* dragged, or swiped, it turns */
  let hold = /** @type {any} */ (null);
  host.addEventListener('pointerdown', e => { if (e.button || !look.pull || /** @type {HTMLElement} */ (e.target).closest('a,button')) return; fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size > 1) { hold = null; return; } hold = { x: e.clientX, y: e.clientY, cam: { ...S.cam }, moved: false, lx: e.clientX, lt: performance.now(), sp: 0 }; });
  /* two fingers, spread or drawn together, go down to it or back */
  const fingers = /** @type {Map<number, number[]>} */ (new Map()); let apart_ = 0;
  addEventListener('pointermove', move); addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
  function move(/** @type {PointerEvent} */ e) {
    if (fingers.has(e.pointerId)) { fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size === 2 && look.free) { const [a, b] = [...fingers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (!apart_) apart_ = d; else if (apart_ > 0 && (d / apart_ > 1.3 || d / apart_ < .75)) { zoom(d > apart_ ? 1 : -1, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); apart_ = -1; swallow = performance.now(); } return; } }
    if (!hold) return; const dx = e.clientX - hold.x, dy = e.clientY - hold.y; if (!hold.moved && (look.free && e.pointerType === 'mouse' ? Math.hypot(dx, dy) : Math.abs(dx)) < 6) return; if (!hold.moved) { hold.moved = true; host.classList.add('held'); hush(); } fly = null; els.forEach(x => x.classList.remove('on'));
    const now = performance.now(), dt = now - hold.lt; if (dt > 0) { hold.sp = hold.sp * .6 + (e.clientX - hold.lx) / Math.max(4, dt) * .4; hold.lx = e.clientX; hold.lt = now; } look.pull(S.cam, hold.cam, dx, dy, hold.sp); hold.v = dx; wake();
  }
  function drop(/** @type {PointerEvent} */ e) { fingers.delete(e.pointerId); if (!fingers.size) apart_ = 0; const h = hold; hold = null; host.classList.remove('held'); if (!h?.moved) return; swallow = performance.now(); if (look.free && performance.now() - h.lt > 90) look.turnBy(S.cam, 0); if (look.free && ON.k === 'all') { settled = 0; wake(); return; } const to = look.let?.(S.cam, h.v); if (to != null) turn('region', to); else { go(ON); } }
  let swallow = 0, wheel = 0, wheelAt = 0;
  /** closer to what is under a point, or further off */
  function zoom(/** @type {number} */ d, /** @type {number} */ x, /** @type {number} */ y) {
    const r = host.getBoundingClientRect(); x -= r.left; y -= r.top; if (d < 0) { if (ON.k !== 'all') lookOut(); else if (S.scroll < .5) drawBack(true); return; }
    if (ON.k === 'all') { const g = look.under(x, y, S.cam); turn('region', g < 0 ? look.front(S.cam) : g); } else if (ON.k === 'region' && groups[ON.i].places.length) turn('place', [...groups[ON.i].places].map(i => { const [a, b] = look.spot(i, S.cam); return { i, d: Math.hypot(a - x, b - y) }; }).sort((a, b) => a.d - b.d)[0].i);
  }
  /* how far the page is scrolled is how far back you stand, and to scroll is to come out of what was chosen */
  let left_ = 0, coming = 0; const reach = () => Math.max(1, /** @type {HTMLElement} */ (host.parentElement).offsetHeight - host.offsetHeight), scrolled = () => { S.scroll = Math.max(0, Math.min(1, scrollY / (reach() * .8))); if (ON.k !== 'all' && performance.now() > coming && Math.abs(scrollY - left_) > 30) turn('all'); inside(); wake(); };
  /* no line under the top bar while the planet is what is there */
  const inside = () => document.body.classList.toggle('yw-in', scrollY < reach() + S.H * .4);
  const drawBack = (/** @type {boolean} */ out) => scrollTo({ top: out ? reach() : 0, behavior: still ? 'auto' : 'smooth' });
  if (look.free) { addEventListener('scroll', scrolled, { passive: true }); S.scroll = Math.max(0, Math.min(1, scrollY / (reach() * .8))); inside(); }
  host.addEventListener('wheel', e => {
    if (!look.free) return; const now = performance.now(); if (e.ctrlKey) { e.preventDefault(); if (now < wheelAt) return; wheel -= e.deltaY; if (Math.abs(wheel) > 14) { zoom(wheel > 0 ? 1 : -1, e.clientX, e.clientY); wheel = 0; wheelAt = now + 900; } }
    else if (ON.k === 'all' && Math.abs(e.deltaX) > Math.abs(e.deltaY) * 1.2) { e.preventDefault(); if (!fly) { look.turnBy(S.cam, e.deltaX); wake(); } }
  }, { passive: false });
  host.addEventListener('wheel', e => { if (e.ctrlKey || (look.free && ON.k === 'all') || !look.pull || Math.abs(e.deltaX) < Math.abs(e.deltaY) * 1.2) return; e.preventDefault(); const now = performance.now(); if (now < wheelAt) return; wheel += e.deltaX; if (Math.abs(wheel) > 60) { step(wheel > 0 ? 1 : -1); wheel = 0; wheelAt = now + 700; } }, { passive: false });

  /* ---------- going from one to another ---------- */
  function go(/** @type {any} */ on, { instant = false } = {}) {
    left_ = scrollY; /* past the planet, on the way to the list, it is brought back whole */ if (look.free && on.k !== 'all' && scrollY > reach()) { left_ = reach(); coming = performance.now() + 1100; drawBack(true); }
    els.forEach(x => { x.classList.remove('on', 'hot'); }); els.forEach((x, i) => x.classList.toggle('chosen', on.k === 'place' && on.i === i)); { const gone = off; off = []; gone.forEach(o => o.el.classList.remove('on')); setTimeout(() => gone.forEach(o => o.el.remove()), still ? 0 : 320); } hush(); S.hot = S.hotG = -1; focus();
    const to = look.view(on, S.cam); if (instant || still || !S.cam) { S.cam = to; fly = null; settle(); } else { fly = { from: { ...S.cam }, to, t0: 0, ms: look.ms?.(S.cam, to) || 1150 }; } wake();
  }
  function step(/** @type {number} */ d) { const n = groups.length; if (!n) return; const g = ON.k === 'region' ? ON.i : ON.k === 'place' ? of[ON.i] : -1; turn('region', g < 0 ? (look.front?.(S.cam) ?? line()[d > 0 ? 0 : n - 1]) : by(g, d)); }
  /* the regions in the order they stand */
  const line = () => /** @type {number[]} */ (look.order?.() || groups.map((/** @type {any} */ _, /** @type {number} */ i) => i)), by = (/** @type {number} */ g, /** @type {number} */ d) => { const l = line(); return l[(l.indexOf(g) + d + l.length) % l.length]; };
  const ro = new ResizeObserver(size); ro.observe(host); const io = new IntersectionObserver(es => { seen = es[es.length - 1].isIntersecting; if (seen) wake(); }); io.observe(host); size();
  return {
    S, go, step, by, drawBack, under: (/** @type {number} */ x, /** @type {number} */ y) => { const r = host.getBoundingClientRect(); return look.under ? look.under(x - r.left, y - r.top, S.cam) : -1; }, get swallowed() { return performance.now() - swallow < 60; },
    grow(/** @type {number} */ from, /** @type {(n: number) => void} */ tell) { if (still || !places.length) return; settled = performance.now() + 60000; els.forEach(x => x.classList.remove('on')); upto = from; rise = { at: 0, from, each: Math.max(70, Math.min(420, 6500 / places.length)), tell }; wake(); },
    leave() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); hush(); removeEventListener('pointermove', move); removeEventListener('pointerup', drop); removeEventListener('pointercancel', drop); removeEventListener('scroll', scrolled); document.body.classList.remove('yw-in'); },
  };
}

/* ================= the page ================= */
function turn(/** @type {'all' | 'region' | 'place'} */ k, i = -1, { instant = false } = {}) {
  ON = { k, i }; const root = $('.yw'), w = $('.yw-words'); if (!root || !w || !LIVE) return; root.setAttribute('data-on', k); const G = LIVE.G; w.innerHTML = wordsHTML(G); w.classList.remove('come'); if (!instant) { void w.offsetWidth; w.classList.add('come'); announce($('.yw-t')?.textContent || ''); }
  const hue = k === 'region' ? G.groups[i].hue : k === 'place' ? LIVE.S.hue(i) : ''; root.style.setProperty('--hue', hue || 'var(--ink)');
  const g = k === 'region' ? i : -1, n = G.groups.length; for (const [sel, d] of /** @type {[string, number][]} */ ([['.yw-turn.l', -1], ['.yw-turn.r', 1]])) { const b = $(sel); if (b) { b.hidden = k === 'place' || n < 2 || (n === 2 && d < 0); $('span', b).textContent = g >= 0 && n > 1 ? G.groups[LIVE.by(g, d)].name : ''; b.setAttribute('aria-label', g >= 0 ? $('span', b).textContent : d < 0 ? 'The region before' : 'The next region'); } }
  LIVE.go(ON, { instant }); keepAddress();
}
function keepAddress() {
  const { places } = atlasNow(), qs = new URLSearchParams(location.search); qs.delete('at'); qs.delete('region'); qs.set('look', lookNow()); if (ON.k === 'place') qs.set('at', slugOf(places[ON.i].title)); else if (ON.k === 'region' && LIVE) qs.set('region', slugOf(LIVE.G.groups[ON.i].name));
  const url = `/world?${qs}`; if (location.pathname + location.search !== url) history.replaceState(history.state, '', url);
}
const KEY = 'yw-look', TITLES = /** @type {Record<string, string>} */ ({ globe: 'Globe', orbit: 'Orbit', night: 'Night', now: 'Now' });
/** the one shown: the address's, or this visit's, or the first */
export function lookNow() { const q = new URLSearchParams(location.search).get('look') || ''; let was = ''; try { was = sessionStorage.getItem(KEY) || ''; } catch (e) { /* then the first */ } const id = TITLES[q] ? q : TITLES[was] ? was : 'globe'; try { sessionStorage.setItem(KEY, id); } catch (e) { /* the address holds it */ } return id; }

export const showStyles = () => { if (!$('#ywCss')) document.head.insertAdjacentHTML('beforeend', `<style id="ywCss">${STYLES}</style>`); };
export function showLook() {
  showStyles(); switchHTML(); const id = lookNow(), first = !Object.keys(store.map).length, seen = store.settings.worldSeen || 0, G = gathered(id), { places } = G.atlas; document.title = 'Your world: dorkhub';
  $('#view').innerHTML = `<section class="yw" data-look="${id}" data-on="all"><div class="yw-well"><div class="yw-stage"><canvas class="yw-ov" aria-hidden="true"></canvas><div class="yw-names"></div><div class="yw-words"></div>${['l', 'r'].map(d => `<button class="yw-turn ${d}" type="button" data-yw="${d === 'l' ? 'back' : 'on'}">${ic(d === 'l' ? 'left' : 'right')}<span></span></button>`).join('')}${id === 'globe' ? `<nav class="yw-row" aria-label="Fields">${G.groups.map((/** @type {any} */ g, /** @type {number} */ i) => `<button type="button" data-field="${i}">${esc(g.name)}${g.places.length ? `<small>${g.places.length}</small>` : ''}</button>`).join('')}</nav>` : ''}${places.length ? '<button class="yw-cue" type="button" data-yw="down" aria-label="Everything you’ve read"><svg viewBox="0 0 26 10" aria-hidden="true"><path d="M1 1l12 7L25 1"/></svg></button>' : ''}</div></div>${indexHTML(G)}</section>`;
  LIVE?.leave(); LIVE = Object.assign(stage(id, G, /** @type {HTMLElement} */ ($('.yw'))), { G });
  const qs = new URLSearchParams(location.search), at = qs.get('at'), rg = qs.get('region'), i = at ? places.findIndex((/** @type {any} */ p) => slugOf(p.title) === at) : -1, g = rg ? G.groups.findIndex((/** @type {any} */ x) => slugOf(x.name) === rg) : -1;
  if (i >= 0) turn('place', i, { instant: true }); else if (g >= 0) turn('region', g, { instant: true }); else { turn('all', -1, { instant: true }); /* what is new since you last looked comes on */ const from = places.findIndex((/** @type {any} */ p) => first || !seen || p.first > seen); if (from >= 0) LIVE.grow(from, () => {}); }
  store.settings.worldSeen = Date.now(); save();
}
export function leaveLook() { LIVE?.leave(); LIVE = null; $('.yw-sw')?.remove(); }
export const lookTitle = () => (VIEW === 'world' && ON.k === 'place' ? $('.yw-t') : null);
/** a step back out @returns {boolean} */
export function lookOut() { if (!LIVE) return false; if (ON.k === 'all') return false; if (ON.k === 'place') { const g = LIVE.S.of[ON.i]; turn(LIVE.G.groups[g].places.length > 1 ? 'region' : 'all', g); } else turn('all'); return true; }

/* ---------- the switch, and how much has been read ---------- */
const SIZES = [0, 4, 12, 40, 80];
function switchHTML() {
  $('.yw-sw')?.remove(); const id = lookNow(), n = new URLSearchParams(location.search).get('read');
  document.body.insertAdjacentHTML('beforeend', `<nav class="yw-sw" aria-label="Your world, to compare"><span>${Object.entries(TITLES).map(([k, t]) => `<button type="button" data-look-to="${k}" aria-pressed="${k === id}">${t}</button>`).join('')}</span><span class="n" data-tip="Pages read">${SIZES.map(k => `<button type="button" data-read-to="${k}" aria-pressed="${String(k) === n}">${k}</button>`).join('')}</span></nav>`);
}
export const showSwitch = switchHTML;
/** as if this many pages had been read @param {string} n */
async function readThis(n) { if (n === '0') localStorage.removeItem('dorkhub:world:v1'); else { const r = await fetch(`/sample/${n}.json`); if (!r.ok) return; localStorage.setItem('dorkhub:world:v1', await r.text()); } const qs = new URLSearchParams(location.search); qs.set('read', n); qs.delete('at'); qs.delete('region'); location.replace(`/world?${qs}`); }

/** a link to this page with so many read, in a browser that has read nothing: it is given them @returns {boolean} */
export function filled() { const n = new URLSearchParams(location.search).get('read') || ''; if (!SIZES.includes(+n) || !+n || Object.keys(store.pages).length) return false; readThis(n); return true; }

export function listenLooks(/** @type {() => void} */ again) {
  document.addEventListener('click', e => {
    const t = /** @type {HTMLElement} */ (e.target), sw = /** @type {HTMLElement | null} */ (t.closest('.yw-sw button'));
    if (sw) { if (sw.dataset.readTo != null) { readThis(sw.dataset.readTo); return; } const id = sw.dataset.lookTo || 'globe'; try { sessionStorage.setItem(KEY, id); } catch (err) { /* the address holds it */ } const qs = new URLSearchParams(location.search); qs.set('look', id); history.replaceState(history.state, '', `/world?${qs}`); again(); return; }
    if (!LIVE || !t.closest('.yw') || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return; if (LIVE.swallowed) { e.preventDefault(); e.stopPropagation(); return; }
    const f = /** @type {HTMLElement | null} */ (t.closest('[data-field]')); if (f) { e.preventDefault(); e.stopPropagation(); const i = +(f.dataset.field || 0); if (ON.k === 'region' && ON.i === i && f.closest('.yw-row')) lookOut(); else turn('region', i); return; }
    const g = /** @type {HTMLElement | null} */ (t.closest('.yw-g')), p = /** @type {HTMLElement | null} */ (t.closest('.yw-p[data-i]')), u = /** @type {HTMLElement | null} */ (t.closest('.yw-u')), b = /** @type {HTMLElement | null} */ (t.closest('[data-yw]')), row = /** @type {HTMLElement | null} */ (t.closest('.yw-on button[data-at]')), { places } = LIVE.G.atlas;
    const stop = () => { e.preventDefault(); e.stopPropagation(); };
    if (g) { stop(); turn('region', +(/** @type {string} */ (g.dataset.g))); }
    else if (p) { stop(); const i = +(/** @type {string} */ (p.dataset.i)); if (ON.k === 'place' && ON.i === i) open(i); else turn('place', i); }
    else if (u?.dataset.go) { stop(); turn('place', +u.dataset.go); }
    else if (u) { stop(); const x = LIVE.G.atlas.ahead.get(u.dataset.key) || LIVE.S.seeds.find((/** @type {any} */ o) => o.u.key === u.dataset.key)?.u; if (x) openTopic(x.title, { via: 'world', src: canVT() ? u.lastChild : null, hint: { gloss: x.hook, kind: x.kind } }); }
    else if (row) { stop(); const at = row.dataset.at || ''; if (at[0] === 'b') { const [x, y] = at.slice(2).split(',').map(i => places[+i].title); openTopic(`${x} and ${y}`, { via: 'connect', bridge: [x, y] }); } else if (at[0] === 't') trailSheet(store.trails.find((/** @type {any} */ x) => x.id === at.slice(2))); }
    else if (b) { const w = b.dataset.yw; stop(); if (w === 'open') open(ON.i); else if (w === 'save') { const pg = pageOf(places[ON.i].pid); if (pg) { toggleSave(pg); places[ON.i].saved = pg.saved; $('.yw-words').innerHTML = wordsHTML(LIVE.G); } } else if (w === 'back' || w === 'on') LIVE.step(w === 'on' ? 1 : -1); else if (w === 'down' && LIVE.S.scroll < .5 && $('.yw-row')) LIVE.drawBack(true); else if (w === 'down') $('.yw-all')?.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth' }); else if (w === 'grow') { const sum = $('.yw-sum'), was = sum.textContent; LIVE.grow(0, n => { if (sum.isConnected) sum.textContent = n ? s(n, 'topic') : was; }); } }
    else if (t.closest('.yw-stage') && !t.closest('a,button')) { if (!lookOut()) { const g = LIVE.under(e.clientX, e.clientY); if (g >= 0) turn('region', g); } }
  }, true);
  document.addEventListener('dblclick', e => { const p = /** @type {HTMLElement | null} */ (/** @type {HTMLElement} */ (e.target).closest?.('.yw-p[data-i]')); if (LIVE && p) open(+(/** @type {string} */ (p.dataset.i))); });
  document.addEventListener('keydown', e => { if (!LIVE || VIEW !== 'world' || e.metaKey || e.ctrlKey || e.altKey || /** @type {HTMLElement} */ (e.target).matches?.('input,textarea')) return; if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); LIVE.step(e.key === 'ArrowRight' ? 1 : -1); } }, true);
  document.addEventListener('input', e => { const i = /** @type {HTMLInputElement} */ (e.target); if (i.id !== 'ywFind') return; const q = i.value.trim().toLowerCase(); let any = false; for (const sec of $$('.yw-cols section')) { let n = 0; for (const li of $$('li', sec)) { li.hidden = !!q && !(li.textContent || '').toLowerCase().includes(q); if (!li.hidden) n++; } sec.hidden = !n; any ||= n > 0; } const none = $('.yw-none'); none.hidden = any; none.textContent = `Nothing you’ve read matches “${i.value.trim()}”.`; });
}
function open(/** @type {number} */ i) { const p = pageOf(atlasNow().places[i]?.pid); if (p) openPage(p, 'world', canVT() ? $('.yw-t') : null); }
