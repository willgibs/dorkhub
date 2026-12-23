/* ================= a map of Your world =================
   One map on one canvas: the full page at /world, the strip at a page's end, the sidebar's and the front page's card.
   It holds what is shown (a place, a region, a trail, what is pointed at) and where it is looked at from, and moves between
   one and the next; then it rests, and draws nothing. Where things lie is src/shared/atlas.js, the drawing
   11-map-paint.js, fingers and keys 11-map-input.js. */
import { groundOf, offshore, viewOf } from '../shared/atlas.js';
import { reducedMotion } from './02-util.js';
import { listen } from './11-map-input.js';
import { coloursOf, hueOf, lightsOf, paint, roadOf, smooth } from './11-map-paint.js';

/** @typedef {{ place?: number, region?: number, ahead?: any[], trail?: { from: number, to: number }[] | null, find?: Set<number> | null, link?: number, shore?: string }} Shown
    place, region: the one chosen, or -1. ahead: the topics not read yet to show off the coast. find: the places that match.
    link: the place a connection is being drawn from. shore: the topic off the coast that is chosen */

/**
 * @param {HTMLElement} host
 * @param {{ still?: boolean, small?: boolean, night?: boolean, few?: boolean, room?: () => { l: number, t: number, r: number, b: number }, max?: number, pad?: number[], label?: string, onPick?: (hit: any, how: string) => void, onPoint?: (hit: any, byKey?: boolean) => void }} [o]
 *   still: a picture of it, not to be moved. small: scrolling over it is the page's. night: dark in either theme. few: only the regions are named, once they are. room: how much of each side is covered by something else. max: how close it comes by itself
 */
export function makeMap(host, { still = false, small = false, night = false, few = false, room = () => ({ l: 0, t: 0, r: 0, b: 0 }), max = 1.7, pad = [90, 60], label = 'Your world', onPick = () => {}, onPoint = () => {} } = {}) {
  const cv = document.createElement('canvas'); cv.className = 'mp'; host.prepend(cv); if (still) cv.setAttribute('aria-hidden', 'true'); else { cv.tabIndex = 0; cv.setAttribute('role', 'application'); cv.setAttribute('aria-label', label); }
  const none = () => ({ place: new Float32Array(0), lit: new Float32Array(0), road: new Float32Array(0), region: new Float32Array(0), up: new Float32Array(0) });
  /** @type {any} */
  const M = {
    host, cv, c: cv.getContext('2d'), still, onPick, onPoint, roomOf: room, room: room(), w: 0, h: 0, dpr: 1, cx: 0, cy: 0, max, pad,
    atlas: { places: [], ties: [], ahead: new Map(), regions: [], at: new Map() }, ground: null, lights: null, tiles: new Map(), order: [], names: [], sides: new Map(), said: new Map(),
    cam: { x: 0, y: 0, k: 1 }, fly: null, moved: false, colors: coloursOf(night), few, small,
    /** @type {Shown} */ shown: { place: -1, region: -1, ahead: [], trail: null, find: null, link: -1, shore: '' }, /** @type {any} */ point: null, pointer: null,
    /* what each thing is drawn at now, on its way to what it should be */
    v: none(), shore: new Map(), legs: [], lead: -1, leadShore: '', lone: 1, rising: null, film: null, walk: null,
    raf: 0, was: 0, alive: true, visible: true,
  };
  M.X = (/** @type {number} */ x) => (x - M.cam.x) * M.cam.k + M.cx; M.Y = (/** @type {number} */ y) => (y - M.cam.y) * M.cam.k + M.cy;
  const size = () => {
    const w = host.clientWidth, h = host.clientHeight, d = Math.min(3, devicePixelRatio || 1); if (!w || !h) return; const first = !M.w, same = w === M.w && h === M.h && d === M.dpr; settle(M); if (same) return;
    M.w = w; M.h = h; M.dpr = d; settle(M); cv.width = Math.round(w * d); cv.height = Math.round(h * d); if (first || !M.moved) look(M, true); draw(M);
  };
  const ro = new ResizeObserver(size); ro.observe(host);
  const io = new IntersectionObserver(es => { M.visible = es[es.length - 1].isIntersecting; if (M.visible) wake(M); }, { rootMargin: '80px' }); io.observe(cv);
  if (!still) listen(M); size();
  return {
    el: cv, M, get shown() { return M.shown; },
    set: (/** @type {any} */ atlas, /** @type {any} */ o) => set(M, atlas, o), show: (/** @type {Shown} */ s, /** @type {any} */ o) => show(M, s, o), point: (/** @type {any} */ hit) => pointAt(M, hit),
    look: (instant = false) => { M.moved = false; look(M, instant); }, zoom: (/** @type {number} */ by) => zoomBy(M, by), grow: (/** @type {(at: number) => void} */ tell) => film(M, tell), get growing() { return !!M.film; }, stop: () => stopFilm(M),
    picture: (/** @type {any} */ o) => picture(M, o), wake: () => wake(M), retheme() { M.colors = coloursOf(night); draw(M); }, resize: size,
    destroy() { M.alive = false; cancelAnimationFrame(M.raf); ro.disconnect(); io.disconnect(); cv.remove(); },
  };
}
/** what is covered, and so where the middle is; what is on the map stays where it was @param {any} M */
function settle(M) { M.room = M.roomOf(); const x = (M.room.l + M.w - M.room.r) / 2, y = (M.room.t + M.h - M.room.b) / 2; if (M.cx) { M.cam.x += (x - M.cx) / M.cam.k; M.cam.y += (y - M.cy) / M.cam.k; } M.cx = x; M.cy = y; }

/* ---------- what is on it ---------- */
/** @param {any} M @param {any} atlas @param {{ grow?: Set<string>, instant?: boolean }} [o] grow: the places that come up now */
function set(M, atlas, { grow = new Set(), instant = true } = {}) {
  M.atlas = atlas; M.ground = groundOf(atlas); M.lights = lightsOf(atlas); M.tiles = new Map(); M.shore = new Map(); M.legs = []; M.point = null; const n = atlas.places.length;
  M.order = atlas.places.map((/** @type {any} */ _, /** @type {number} */ i) => i).sort((/** @type {number} */ a, /** @type {number} */ b) => { const p = atlas.places[a], q = atlas.places[b]; return Number(q.cur) - Number(p.cur) || q.deg + (q.saved ? 3 : 0) - p.deg - (p.saved ? 3 : 0) || q.last - p.last; });
  M.v = { place: new Float32Array(n).fill(1), lit: new Float32Array(n), road: new Float32Array(atlas.ties.length), region: new Float32Array(atlas.regions.length).fill(1), up: new Float32Array(n).fill(1) };
  M.rising = null; const fresh = atlas.places.map((/** @type {any} */ p, /** @type {number} */ i) => i).filter((/** @type {number} */ i) => grow.has(atlas.places[i].key));
  if (fresh.length && !reducedMotion()) { M.rising = { at: new Map(fresh.map((/** @type {number} */ i, /** @type {number} */ k) => [i, 260 + k * Math.min(260, 2600 / fresh.length)])), since: 0 }; for (const i of fresh) M.v.up[i] = 0; }
  aim(M, 1); if (instant) for (const s of M.shore.values()) s.ink = s.to; wake(M);
}
/** @param {any} M @param {Shown} s @param {{ instant?: boolean, still?: boolean }} [o] still: the view stays where it is */
function show(M, s, { instant = false, still = false } = {}) {
  M.shown = { place: -1, region: -1, ahead: [], trail: null, find: null, link: -1, shore: '', ...s }; M.point = null; M.walk = s.trail && !reducedMotion() ? { t0: 0 } : null; M.leg = null;
  /* the topics off the coast: those that stay keep their place */
  const list = M.shown.ahead || [], own = M.shown.place ?? -1, reg = M.shown.region ?? -1, { places } = M.atlas, at = offshore(M.atlas, M.ground || groundOf(M.atlas), list, own >= 0 ? (/** @type {number} */ i) => i === own : reg >= 0 ? (/** @type {number} */ i) => places[i].region === reg : null);
  for (const o of M.shore.values()) o.to = 0;
  for (const u of list) { const p = at.get(u.key); if (!p) continue; const was = M.shore.get(u.key); if (was && was.ink > .02) Object.assign(was, u, { tx: p.x, ty: p.y, to: 1 }); else M.shore.set(u.key, { ...u, ...p, tx: p.x, ty: p.y, ink: 0, to: 1, lit: 0 }); }
  settle(M); if (!still) { M.moved = false; look(M, instant); } if (instant) ease(M, Infinity); wake(M);
}
/** @param {any} M @param {any} hit */
function pointAt(M, hit) { const same = (/** @type {any} */ a, /** @type {any} */ b) => a === b || (a && b && a.place === b.place && a.shore === b.shore && a.region === b.region); if (same(hit, M.point)) return; M.point = hit; wake(M); }

/* ---------- where it is looked at from ---------- */
/** the view of what is shown @param {any} M */
function viewNow(M) {
  const { places, regions } = M.atlas, s = M.shown, w = M.w - M.room.l - M.room.r, h = M.h - M.room.t - M.room.b; const shore = [...M.shore.values()].filter(o => o.to > 0).map(o => ({ x: o.tx, y: o.ty })); let pts = places, max = M.max;
  if (s.place >= 0 && places[s.place]) { const p = places[s.place]; if (M.still) { const r = regions[p.region], near = [...places].sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y)).slice(0, 6); return viewOf(r.places.length > 2 ? r.places.map((/** @type {number} */ i) => places[i]) : near, w, h, { pad: M.pad, max }); }
    pts = [p, ...shore]; if (pts.length < 3) pts = [p, ...regions[p.region].places.map((/** @type {number} */ i) => places[i])]; max = Math.max(1.5, M.max); /* the place itself in the middle */ const dx = Math.max(150, ...pts.map((/** @type {any} */ q) => Math.abs(q.x - p.x))), dy = Math.max(80, ...pts.map((/** @type {any} */ q) => Math.abs(q.y - p.y))); pts = [{ x: p.x - dx, y: p.y - dy }, { x: p.x + dx, y: p.y + dy }]; }
  else if (s.shore && M.shore.get(s.shore)) { const o = M.shore.get(s.shore); pts = [{ x: o.tx, y: o.ty }, ...o.from.map((/** @type {number} */ i) => places[i])]; max = 1.5; }
  else if (s.region >= 0 && regions[s.region]) { pts = [...regions[s.region].places.map((/** @type {number} */ i) => places[i]), ...shore]; max = 1.6; }
  else if (s.find && s.find.size) { pts = [...s.find].map(i => places[i]); max = 1.5; }
  else if (s.trail) { const on = new Set(s.trail.flatMap((/** @type {any} */ l) => [l.from, l.to])); pts = [...on].map(i => places[i]); max = 1.5; }
  else if (shore.length && places.length < 14) pts = [...places, ...shore];
  const small = w < 560, view = viewOf(pts, w, h, { pad: small ? [44, 42] : M.pad, max });
  /* a big world on a small screen is more than it can show: close enough to read, about where you are */
  if (small && !M.still && pts === places && view.k < .62) {
    const at = places.find((/** @type {any} */ p) => p.cur) || places[places.length - 1], r = regions[at.region], k = .62; /* and never past the edge of it, so no more sea shows than there has to */
    const held = (/** @type {number} */ v, /** @type {number[]} */ all, /** @type {number} */ half) => { const lo = Math.min(...all) + half, hi = Math.max(...all) - half; return lo > hi ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, v)); };
    return { x: held(r.x, places.map((/** @type {any} */ p) => p.x), w / 2 / k - 90), y: held(r.y, places.map((/** @type {any} */ p) => p.y), h / 2 / k - 60), k };
  }
  return view;
}
/** @param {any} M @param {boolean} [instant] */
function look(M, instant = false) {
  if (!M.w || !M.atlas.places.length && !M.shore.size) return; const to = viewNow(M); if (instant || reducedMotion()) { M.fly = null; M.cam = to; wake(M); return; }
  flyTo(M, to);
}
/** the view goes there: out a little on the way when it is far, as a plane does @param {any} M @param {{ x: number, y: number, k: number }} to */
export function flyTo(M, to) {
  const from = { ...M.cam }, far = Math.hypot(to.x - from.x, to.y - from.y) * Math.min(from.k, to.k) / Math.max(300, M.w), near = Math.abs(Math.log(to.k / from.k)); if (far < .001 && near < .004) return;
  M.fly = { from, to, t0: 0, ms: Math.min(1100, 420 + far * 420 + near * 260), dip: Math.min(.55, far * .32) }; wake(M);
}
/** @param {any} M @param {number} by @param {number} [x] @param {number} [y] about this point of the canvas */
export function zoomBy(M, by, x = M.cx, y = M.cy) {
  const k = Math.max(.14, Math.min(3.4, (M.fly ? M.fly.to.k : M.cam.k) * by)), c = M.cam, wx = (x - M.cx) / c.k + c.x, wy = (y - M.cy) / c.k + c.y; M.moved = true; flyTo(M, { k, x: wx - (x - M.cx) / k, y: wy - (y - M.cy) / k });
}
/** @param {any} M @param {number} now */
function moveCam(M, now) {
  const f = M.fly; if (!f) return false; f.t0 ||= now; const t = Math.min(1, (now - f.t0) / f.ms), e = t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2, k = Math.exp(Math.log(f.from.k) + (Math.log(f.to.k) - Math.log(f.from.k)) * e - f.dip * Math.sin(Math.PI * e));
  M.cam = { x: f.from.x + (f.to.x - f.from.x) * e, y: f.from.y + (f.to.y - f.from.y) * e, k }; if (t >= 1) { M.fly = null; M.cam = { ...f.to }; } return true;
}

/* ---------- what each thing is on its way to ----------
   One thing at a time: what is chosen or pointed at is lit in its colour with its own roads, and the rest steps back. */
/** @param {any} M @param {number} rate how much of the way it goes now @returns {boolean} whether anything is still on its way */
function aim(M, rate) {
  const { places, ties, regions } = M.atlas, { v, shown: s, point } = M; let busy = false;
  const go = (/** @type {Float32Array} */ a, /** @type {number} */ i, /** @type {number} */ to) => { const d = to - a[i]; if (Math.abs(d) < .004) { a[i] = to; return; } a[i] += d * rate; busy = true; };
  const on = point?.place ?? -1, key = point?.shore || (on < 0 ? s.shore : ''), off = key ? M.shore.get(key) : null, chosen = s.place, walk = s.trail ? new Set(s.trail.flatMap((/** @type {any} */ l) => [l.from, l.to])) : null;
  const near = chosen >= 0 ? new Set(ties.flatMap((/** @type {any} */ t) => (t.a === chosen ? [t.b] : t.b === chosen ? [t.a] : []))) : null; const linking = s.link >= 0;
  const head = M.leg ? M.leg.to : -1;
  M.lead = on >= 0 ? on : chosen; M.leadShore = off ? key : ''; M.lone = s.region >= 0 || walk ? .5 : 1;
  places.forEach((/** @type {any} */ p, /** @type {number} */ i) => {
    const here = i === on || i === chosen || i === s.link || (off && off.from.includes(i)) || point?.region === p.region;
    const ink = here ? 1 : s.find ? (s.find.has(i) ? 1 : .12) : walk ? (walk.has(i) ? 1 : .16) : linking ? .8 : s.shore ? .34 : near ? (near.has(i) ? 1 : p.region === places[chosen].region ? .7 : .34) : s.region >= 0 ? (p.region === s.region ? 1 : .22) : 1;
    go(v.place, i, ink); go(v.lit, i, i === chosen || i === on || i === s.link ? 1 : off && off.from.includes(i) ? .62 : i === head ? 1 : s.find && s.find.size < 6 && s.find.has(i) ? .7 : 0);
  });
  regions.forEach((/** @type {any} */ r, /** @type {number} */ i) => go(v.region, i, point?.region === i ? 1 : s.region >= 0 ? (i === s.region ? 1 : .2) : walk ? .5 : s.shore ? .5 : s.find ? (r.places.some((/** @type {number} */ p) => s.find.has(p)) ? .9 : .3) : near ? (i === places[chosen].region ? 1 : .34) : 1));
  ties.forEach((/** @type {any} */ t, /** @type {number} */ i) => { const same = places[t.a].region === places[t.b].region, mine = t.a === chosen || t.b === chosen || t.a === on || t.b === on; go(v.road, i, walk ? .1 : linking ? (t.went ? .4 : 0) : mine && (t.link || t.went) ? 1.2 : t.went ? (same ? .85 : .5) : t.link && same ? .5 : 0); });
  for (const o of M.shore.values()) if (o.x !== o.tx || o.y !== o.ty) { busy = true; if (Math.hypot(o.tx - o.x, o.ty - o.y) < .5 || rate >= 1) { o.x = o.tx; o.y = o.ty; } else { o.x += (o.tx - o.x) * rate; o.y += (o.ty - o.y) * rate; } }
  for (const [id, o] of M.shore) { const lit = off === o ? 1 : 0; const d = o.to - o.ink, e = lit - o.lit; if (Math.abs(d) > .004 || Math.abs(e) > .004) busy = true; o.ink = Math.abs(d) < .004 ? o.to : o.ink + d * rate; o.lit = Math.abs(e) < .004 ? lit : o.lit + e * rate; if (!o.to && o.ink < .01) M.shore.delete(id); }
  /* a name comes in as it finds room, and one that has lost its room is gone */
  const now = new Map(); for (const { id } of M.names) { const a = M.said.get(id) || 0, to = a > .996 ? 1 : a + (1 - a) * rate; if (to < 1) busy = true; now.set(id, to); } M.said = now;
  roads(M); return busy;
}
const ease = (/** @type {any} */ M, /** @type {number} */ dt) => aim(M, reducedMotion() ? 1 : 1 - Math.exp(-dt / 95));
/** the lines drawn over the ground: from a topic not read to the pages that lead there, a trail, a connection being made @param {any} M */
function roads(M) {
  const { places } = M.atlas, s = M.shown; /** @type {any[]} */ const legs = []; const line = (/** @type {any} */ p, /** @type {any} */ q, /** @type {number} */ seed) => { const id = `${p.x},${p.y},${q.x},${q.y}`; let r = M.lines?.get(id); if (!r) { M.lines ||= new Map(); if (M.lines.size > 400) M.lines.clear(); M.lines.set(id, r = roadOf(p, q, seed)); } return r; };
  for (const o of M.shore.values()) for (const i of o.from) { if (!places[i]) continue; const a = i === s.place ? .7 : 0, lit = Math.max(o.lit, a) * o.ink; if (lit > .01) legs.push({ pts: line(places[i], o, i + 1), a: lit * (o.lit > a ? 1 : .8), hue: o.lit > .3 || i === s.place ? hueOf(M, o) : '', from: 0, to: 1 }); }
  if (s.trail) s.trail.forEach((/** @type {any} */ l, /** @type {number} */ n) => { const to = M.walk ? smooth(M.walk.on - n) : 1; if (to > 0) legs.push({ pts: line(places[l.from], places[l.to], n + 1), a: 1, hue: hueOf(M, places[l.to]), from: 0, to }); });
  if (s.link >= 0) { const at = M.point?.place >= 0 && M.point.place !== s.link ? places[M.point.place] : null; if (at) legs.push({ pts: line(places[s.link], at, 3), a: M.v.lit[M.point.place], hue: hueOf(M, at), from: 0, to: 1 }); }
  M.legs = legs;
}

/* ---------- the loop: it runs while something moves, then stops ---------- */
/** @param {any} M */
export function wake(M) { if (!M.raf && M.alive) M.raf = requestAnimationFrame(now => frame(M, now)); }
/** @param {any} M @param {number} now */
function frame(M, now) {
  M.raf = 0; if (!M.alive || !M.w) return; const dt = Math.min(64, M.was ? now - M.was : 16); let busy = false;
  if (!M.visible || document.hidden) { M.was = 0; return; }
  if (M.rising) { M.rising.since += dt; let left = false; for (const [i, t0] of M.rising.at) { M.v.up[i] = Math.max(0, Math.min(1, (M.rising.since - t0) / 1300)); if (M.v.up[i] < 1) left = true; } if (!left) M.rising = null; busy = true; }
  if (M.film) busy = stepFilm(M, dt) || busy;
  if (M.walk) { const n = M.shown.trail.length; M.walk.since = (M.walk.since || 0) + dt; M.walk.on = Math.min(n, Math.max(0, M.walk.since - 500) / 620); const at = Math.min(n - 1, Math.floor(M.walk.on)); M.leg = M.walk.on > 0 && M.walk.on < n ? M.shown.trail[at] : null; if (M.walk.on >= n) M.walk = null; busy = true; }
  if (moveCam(M, now)) busy = true; if (ease(M, dt)) busy = true;
  M.was = busy ? now : 0; if (draw(M)) busy = true; if (busy) wake(M);
}
/** @param {any} M */
function draw(M) { return M.w && M.lights ? paint(M.c, M) : false; }

/* ---------- the whole of it again, from the first page ----------
   Each place comes up in the order it was read, and the view draws back to keep all of it in sight. */
/** @param {any} M @param {(at: number) => void} tell when it has got to; 0 as it ends */
function film(M, tell) {
  const { places } = M.atlas; if (places.length < 2 || reducedMotion()) return false; const each = Math.max(110, Math.min(520, 9000 / places.length));
  settle(M); M.shown = { place: -1, region: -1, ahead: [], trail: null, find: null, link: -1, shore: '' }; for (const o of M.shore.values()) o.to = 0; M.point = null; M.v.up.fill(0); M.fly = null; M.moved = false;
  M.film = { since: 0, each, tell, said: 0 }; M.rising = null; const first = viewOf(places.slice(0, 1), M.w - M.room.l - M.room.r, M.h - M.room.t - M.room.b, { max: 1.7 }); M.cam = first; wake(M); return true;
}
/** @param {any} M @param {number} dt */
function stepFilm(M, dt) {
  const f = M.film, { places } = M.atlas; f.since += dt; let n = 0; places.forEach((/** @type {any} */ _, /** @type {number} */ i) => { const t = (f.since - 200 - i * f.each) / 1200; M.v.up[i] = Math.max(0, Math.min(1, t)); if (t > 0) n = i + 1; });
  if (n && n !== f.said) { f.said = n; f.tell(n); } M.rising ||= { at: new Map(), since: 0 };
  /* a little ahead of what is up, so new land comes up in view */
  const to = viewOf(places.slice(0, Math.min(places.length, n + 2)), M.w - M.room.l - M.room.r, M.h - M.room.t - M.room.b, { pad: M.pad, max: 1.7 }), r = 1 - Math.exp(-dt / 520); M.cam = { x: M.cam.x + (to.x - M.cam.x) * r, y: M.cam.y + (to.y - M.cam.y) * r, k: Math.exp(Math.log(M.cam.k) + (Math.log(to.k) - Math.log(M.cam.k)) * r) };
  if (f.since > 200 + places.length * f.each + 1500) { stopFilm(M); return true; } return true;
}
/** @param {any} M */
function stopFilm(M) { const f = M.film; if (!f) return; M.film = null; M.rising = null; M.v.up.fill(1); f.tell(0); }

/* ---------- a picture to keep, or to send ---------- */
/** @param {any} M @param {{ title: string, sub: string }} o @returns {Promise<Blob | null>} */
async function picture(M, { title, sub }) {
  const w = 2400, h = 1500, cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = /** @type {CanvasRenderingContext2D} */ (cv.getContext('2d')), u = 1.75, { places, ties, regions } = M.atlas;
  await Promise.all(['900 60px Doto', '600 40px Inter'].map(f => document.fonts.load(f).catch(() => {})));
  const N = { ...M, w, h, dpr: 1, scale: u, whole: true, tiles: new Map(), shore: new Map(), legs: [], lead: -1, leadShore: '', lone: 1, rising: null, room: { l: 30, t: 40, r: 30, b: 190 }, cx: w / 2, cy: (h - 150) / 2, names: [], sides: new Map(), sheet: null };
  N.v = { place: new Float32Array(places.length).fill(1), lit: new Float32Array(places.length), up: new Float32Array(places.length).fill(1), region: new Float32Array(regions.length).fill(1), road: Float32Array.from(ties, (/** @type {any} */ t) => (t.went ? (places[t.a].region === places[t.b].region ? .85 : .5) : t.link && places[t.a].region === places[t.b].region ? .5 : 0)) };
  N.cam = viewOf(places, w, h - 190, { pad: [190, 130], max: 2.6 }); N.X = (/** @type {number} */ x) => (x - N.cam.x) * N.cam.k + N.cx; N.Y = (/** @type {number} */ y) => (y - N.cam.y) * N.cam.k + N.cy;
  paint(c, N); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'destination-over'; c.globalAlpha = 1; c.fillStyle = M.colors.base; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'source-over';
  c.fillStyle = M.colors.ink; c.textBaseline = 'alphabetic'; c.font = '700 54px Inter, sans-serif'; c.fillText(title, 90, h - 104); c.globalAlpha = .62; c.font = '500 28px Inter, sans-serif'; c.fillText(sub, 90, h - 58);
  c.globalAlpha = 1; c.font = '900 58px Doto, monospace'; c.textAlign = 'right'; c.fillText('dorkhub', w - 90, h - 60); return new Promise(done => cv.toBlob(done, 'image/png'));
}
