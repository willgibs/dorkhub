/* ================= Your world as a place =================
   What you have read, laid out as a map. Each page is a place on land; pages that belong together, because one links the
   other, you went from one to the other, or both lead to the same things, make a region; and the topics your pages lead to
   that you haven't read lie off the coast, nearest the pages that lead there. No DOM here, so it can be tested: what is
   where, and how high the ground is. The drawing is src/app/11-map.js. */
import { topicKey } from './world.js';

/**
 * @typedef {[string, string, string, string?]} Link  topic key, name, kind, hook
 * @typedef {{ key: string, pid: string, title: string, kind: string, saved: number, first: number, last: number, cur: boolean,
 *   pair: string[] | null, region: number, deg: number, x: number, y: number }} Place
 * @typedef {{ a: number, b: number, w: number, link: boolean, went: boolean, from: number }} Tie
 * @typedef {{ key: string, title: string, kind: string, hook: string, from: number[], last: number, rank: number }} Ahead
 * @typedef {{ name: string, hub: number, places: number[], named: Named | null, x: number, y: number }} Region
 * @typedef {{ name: string, keys: string[], n?: number }} Named  n: how many places it had when it was named
 * @typedef {{ places: Place[], ties: Tie[], ahead: Map<string, Ahead>, regions: Region[], at: Map<string, number> }} Atlas
 */

/* A page's place in the world: its topic, or for a connecting page, its pair. */
/** @param {any} p */
export const placeKeyOf = p => (p.req && p.req.bridge && p.req.bridge.length === 2 ? `c:${p.req.bridge.map(topicKey).sort().join('|')}` : topicKey(p.title));
/** @param {any} p */
export const isRead = p => !!p && (p.status === 'done' || p.status === 'partial');

/**
 * The places, how they are tied, and what they lead to.
 * @param {Record<string, any>} pages @param {{ steps: [string, number, string | null, string][] }[]} trails
 * @param {{ current?: string, max?: number }} [o] max: the most places drawn, the latest read
 * @returns {Atlas}
 */
export function buildAtlas(pages, trails, { current = '', max = 600 } = {}) {
  /** @type {Map<string, Place>} */ const read = new Map();
  /* one place a topic: read in two voices it is one place, which opens its latest page */
  const all = Object.values(pages).filter(isRead);
  for (const p of all) {
    const key = placeKeyOf(p); if (!key) continue; const last = p.last || 0, first = p.first || last;
    let n = read.get(key); if (!n) { n = { key, pid: p.id, title: p.title, kind: '', saved: 0, first, last: -1, cur: false, pair: key.startsWith('c:') ? key.slice(2).split('|') : null, region: 0, deg: 0, x: 0, y: 0 }; read.set(key, n); }
    if (last >= n.last) Object.assign(n, { last, pid: p.id, title: p.title, kind: p.kind || p.hint?.kind || n.kind });
    n.first = Math.min(n.first, first); n.saved = Math.max(n.saved, p.saved || 0); n.cur ||= p.id === current;
  }
  const places = [...read.values()].sort((a, b) => b.last - a.last).slice(0, max).sort((a, b) => a.first - b.first || (a.key < b.key ? -1 : 1));
  const at = new Map(places.map((n, i) => [n.key, i]));
  /** @type {Map<string, Tie>} */ const ties = new Map();
  const tie = (/** @type {number} */ i, /** @type {number} */ j) => { const a = Math.min(i, j), b = Math.max(i, j), k = `${a},${b}`; let t = ties.get(k); if (!t) ties.set(k, t = { a, b, w: 0, link: false, went: false, from: a }); return t; };
  /** @type {Map<string, Ahead>} */ const ahead = new Map();
  for (const p of all) {
    const i = at.get(placeKeyOf(p)); if (i == null) continue; let rank = 0;
    for (const [k, name, kind, hook] of /** @type {Link[]} */ (p.links || [])) {
      const j = at.get(k); if (j === i || !k) continue;
      if (j != null) { const t = tie(i, j); t.w += t.link ? .4 : 1; t.link = true; continue; }
      if (read.has(k)) continue;
      let u = ahead.get(k); if (!u) ahead.set(k, u = { key: k, title: name, kind: kind || '', hook: '', from: [], last: 0, rank: 99 });
      if (!u.from.includes(i)) u.from.push(i);
      u.last = Math.max(u.last, p.last || 0); u.rank = Math.min(u.rank, rank++); u.kind ||= kind || ''; /* a word alone is a label, not a reason to go */ u.hook ||= hook && /\s/.test(hook) ? hook : '';
    }
    /* a connecting page is tied to the two it connects */
    for (const k of places[i].pair || []) { const j = at.get(k); if (j != null && j !== i) { const t = tie(i, j); t.w += 2; t.link = true; } }
  }
  /* two pages that lead to the same thing are near each other, the more so the fewer others lead there */
  for (const u of ahead.values()) if (u.from.length > 1 && u.from.length < 9) for (const [n, i] of u.from.entries()) for (const j of u.from.slice(n + 1)) tie(i, j).w += .55 / u.from.length;
  /* the ways you went, the first time you went them */
  const idAt = new Map(all.map(p => [p.id, at.get(placeKeyOf(p))]));
  for (const t of [...(trails || [])].reverse()) for (const [pid, , from] of t.steps || []) {
    const i = from ? idAt.get(from) : null, j = idAt.get(pid); if (i == null || j == null || i === j) continue;
    const e = tie(i, j); if (!e.went) { e.went = true; e.from = i; e.w += .5; }
  }
  const list = [...ties.values()].filter(t => t.link || t.went || t.w > .25);
  for (const t of list) if (t.link || t.went) { places[t.a].deg++; places[t.b].deg++; }
  return { places, ties: list, ahead, regions: [], at };
}

/* ---------- regions: the pages that belong together ----------
   Groups with more ties inside them than chance would give (Louvain's method), started from the regions the map had
   before, so a new page joins a region rather than redrawing the borders. */
/** @param {number} n @param {{ a: number, b: number, w: number }[]} ties @param {number[]} start @param {number} tight
    @param {((i: number, c: number) => number)} [stay] what holds one where it was @returns {number[]} */
function gather(n, ties, start, tight, stay = () => 0) {
  /** @type {Map<number, number>[]} */ const near = Array.from({ length: n }, () => new Map()); const deg = new Float64Array(n); let m2 = 0;
  for (const { a, b, w } of ties) { m2 += 2 * w; deg[a] += w; deg[b] += w; if (a === b) continue; near[a].set(b, (near[a].get(b) || 0) + w); near[b].set(a, (near[b].get(a) || 0) + w); }
  const of = [...start]; if (!m2) return of; const sum = new Float64Array(n); for (let i = 0; i < n; i++) sum[of[i]] += deg[i];
  for (let moved = true, pass = 0; moved && pass < 20; pass++) {
    moved = false;
    for (let i = 0; i < n; i++) {
      const was = of[i]; sum[was] -= deg[i]; /** @type {Map<number, number>} */ const to = new Map([[was, 0]]);
      for (const [j, w] of near[i]) to.set(of[j], (to.get(of[j]) || 0) + w);
      let best = was, gain = /** @type {number} */ (to.get(was)) - tight * sum[was] * deg[i] / m2 + stay(i, was) + 1e-9;
      for (const [c, w] of to) { const g = w - tight * sum[c] * deg[i] / m2 + stay(i, c); if (g > gain) { gain = g; best = c; } }
      sum[best] += deg[i]; if (best !== was) { of[i] = best; moved = true; }
    }
  }
  return of;
}
const BIG = 14;
/** A region that has grown past BIG becomes two or more where there is a seam in it: parts of at least four, each more tied to
    itself than to the rest. @param {number[]} of @param {Tie[]} ties @returns {number[]} */
function divided(of, ties) {
  const out = [...of]; let next = Math.max(-1, ...of) + 1; const count = new Map(); for (const c of of) count.set(c, (count.get(c) || 0) + 1);
  for (const [c, n] of count) {
    if (n <= BIG) continue; const mine = of.flatMap((g, i) => (g === c ? [i] : [])), at = new Map(mine.map((i, k) => [i, k])), within = ties.filter(t => of[t.a] === c && of[t.b] === c).map(t => ({ a: at.get(t.a) ?? 0, b: at.get(t.b) ?? 0, w: t.w }));
    let part = gather(n, within, mine.map((_, k) => k), 1.15); for (let round = 0; round < 6; round++) { const up = gather(n, within.map(t => ({ a: part[t.a], b: part[t.b], w: t.w })), Array.from({ length: n }, (_, i) => i), 1.15), was = new Set(part).size; part = part.map(g => up[g]); if (new Set(part).size === was) break; }
    /* a few that hang together loosely go with the part they are tied to most */
    const size = new Map(); for (const g of part) size.set(g, (size.get(g) || 0) + 1); const whole = [...size].filter(([, k]) => k >= 4).map(([g]) => g); if (whole.length < 2) continue;
    part = part.map((g, k) => { if (whole.includes(g)) return g; const to = new Map(whole.map(x => [x, 0])); for (const t of within) { const o = t.a === k ? t.b : t.b === k ? t.a : -1; if (o >= 0 && to.has(part[o])) to.set(part[o], (to.get(part[o]) || 0) + t.w); } return [...to].sort((a, b) => b[1] - a[1])[0][0]; });
    const ids = new Map(whole.map((g, i) => [g, i ? next++ : c])); mine.forEach((i, k) => { out[i] = /** @type {number} */ (ids.get(part[k])); });
  }
  return out;
}
/** Groups an atlas into regions, in place. `named` are the regions it had: their names, and what was in them.
    @param {Atlas} atlas @param {Named[]} [named] */
export function findRegions(atlas, named = []) {
  const { places, ties } = atlas; const n = places.length; const before = new Map(named.flatMap((r, i) => r.keys.map(k => [k, n + i])));
  let of = places.map((p, i) => before.get(p.key) ?? i); const pack = (/** @type {number[]} */ list) => { const ids = new Map(); return list.map(c => { if (!ids.has(c)) ids.set(c, ids.size); return /** @type {number} */ (ids.get(c)); }); };
  /* a page that had a region stays in it unless it plainly belongs in another: the one most of its region's pages are in now */
  const held = (/** @type {number[]} */ now) => { /** @type {Map<number, Map<number, number>>} */ const went = new Map(); places.forEach((p, i) => { const r = before.get(p.key); if (r == null) return; const m = went.get(r) || new Map(); m.set(now[i], (m.get(now[i]) || 0) + 1); went.set(r, m); }); const home = new Map([...went].map(([r, m]) => [r, [...m].sort((a, b) => b[1] - a[1])[0][0]])); return (/** @type {number} */ i, /** @type {number} */ c) => (home.get(before.get(places[i].key) ?? -1) === c ? .8 : 0); };
  of = pack(of); of = pack(gather(n, ties, of, 1.15, held(of)));
  /* then the groups are gathered as the pages were, until nothing more belongs together */
  for (let round = 0; round < 6; round++) {
    const size = Math.max(0, ...of) + 1; const up = pack(gather(size, ties.map(t => ({ a: of[t.a], b: of[t.b], w: t.w })), Array.from({ length: size }, (_, i) => i), 1.15));
    const same = new Set(up).size === size; if (!same) of = of.map(c => up[c]);
    /* and each page once more, now that the groups are what they are: so the same pages always make the same regions */
    const next = pack(gather(n, ties, of, 1.15, held(of))); const still = next.every((c, i) => c === of[i]); of = next; if (same && still) break;
  }
  of = divided(of, ties);
  /** @type {Map<number, number[]>} */ const groups = new Map(); of.forEach((c, i) => groups.set(c, [...(groups.get(c) || []), i]));
  const pull = places.map((_, i) => ties.reduce((s, t) => (t.a === i || t.b === i) && of[t.a] === of[t.b] ? s + t.w : s, 0));
  const regions = [...groups.values()].sort((a, b) => b.length - a.length || a[0] - b[0]).map(list => ({ name: '', hub: [...list].sort((a, b) => pull[b] - pull[a] || a - b)[0], places: list, named: /** @type {Named | null} */ (null), x: 0, y: 0 }));
  /* each keeps the name of the region it mostly was */
  const claims = regions.flatMap((r, i) => named.map((o, j) => { const both = r.places.filter(p => o.keys.includes(places[p].key)).length; return { i, j, s: both / (r.places.length + o.keys.length - both) }; })).filter(c => c.s >= .34).sort((a, b) => b.s - a.s);
  const taken = new Set(); for (const c of claims) if (!regions[c.i].named && !taken.has(c.j)) { taken.add(c.j); regions[c.i].name = named[c.j].name; regions[c.i].named = named[c.j]; }
  regions.forEach((r, i) => { r.name ||= r.places.length > 2 ? `Around ${places[r.hub].title}` : r.places.map(p => places[p].title).join(' and '); for (const p of r.places) places[p].region = i; });
  atlas.regions = regions; return atlas;
}

/* ---------- where things lie ----------
   Settled by pushes and pulls: ties draw places together, a region holds together, and every place needs room for its name,
   which is wide and low; between regions there is sea. A world that has been laid out before starts from there and hardly
   moves, so what was north is still north. */
export const ROOM = { x: 100, y: 54 };
const SEA = { x: 212, y: 156 };
/** @param {number} seed */
const chance = seed => { let s = seed >>> 0 || 1; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; };
/** Lays the places out, in place. @param {Atlas} atlas @param {Record<string, number[]>} [pos] where they were @returns {boolean} whether anything moved */
export function layOut(atlas, pos = {}) {
  const { places, ties, regions } = atlas; const n = places.length; if (!n) return false; const rnd = chance(9);
  const fresh = places.filter(p => { const o = pos[p.key]; if (!o || !Number.isFinite(o[0]) || !Number.isFinite(o[1])) return true; p.x = o[0]; p.y = o[1]; return false; });
  if (!fresh.length) { centre(atlas); return false; }
  /* a page whose region is somewhere else now goes there, as a new one would; all the rest stay where they were */
  const seen = new Set(fresh); if (fresh.length < n) for (const p of places) { const all = regions[p.region].places.filter(j => places[j] !== p && !seen.has(places[j])); if (!seen.has(p) && all.length && !all.some(j => Math.hypot((p.x - places[j].x) / ROOM.x, (p.y - places[j].y) / ROOM.y) < 1.7)) { seen.add(p); fresh.push(p); } }
  const loose = new Set(fresh), isNew = new Set(fresh), old = n - fresh.length;
  if (!old) {
    /* a first map: the biggest region in the middle, and each of the rest as near to those it is tied to as it can be with
       sea between, its places in a loose spiral about its own */
    const wide = regions.map(r => 40 * Math.sqrt(r.places.length) + 34), mid = regions.map(() => ({ x: 0, y: 0 })), pull = regions.map(() => new Map());
    for (const t of ties) { const a = places[t.a].region, b = places[t.b].region; if (a !== b) { pull[a].set(b, (pull[a].get(b) || 0) + t.w); pull[b].set(a, (pull[b].get(a) || 0) + t.w); } }
    regions.forEach((r, i) => {
      let x = 0, y = 0, all = 0; for (const [j, w] of pull[i]) if (j < i) { x += mid[j].x * w; y += mid[j].y * w; all += w; } if (all) { x /= all; y /= all; }
      for (let k = 0; k < 4000; k++) { const a = k * 2.399963, d = 9 * Math.sqrt(k), cx = x * .8 + Math.cos(a) * d * 1.5, cy = y * .8 + Math.sin(a) * d; if (mid.slice(0, i).some((m, j) => Math.hypot((cx - m.x) / 1.5, cy - m.y) < wide[i] + wide[j] + 52)) continue; mid[i] = { x: cx, y: cy }; break; }
      r.places.forEach((p, k) => { const b = k * 2.399963, e = 50 * Math.sqrt(k); places[p].x = mid[i].x + Math.cos(b) * e * 1.5; places[p].y = mid[i].y + Math.sin(b) * e; });
    });
  } else for (const p of fresh) {
    /* a new page comes up beside what it is tied to most, on the side with the most room */
    const i = places.indexOf(p); let best = null, w = 0; for (const t of ties) { const o = t.a === i ? t.b : t.b === i ? t.a : -1; const near = t.w * (o >= 0 && places[o].region === p.region ? 4 : 1); if (o >= 0 && !isNew.has(places[o]) && near > w) { w = near; best = places[o]; } }
    const home = best || places.find(o => !isNew.has(o)); let far = -1, reach = best ? 1.1 : 3.2; const from = best || { x: 0, y: 0 }, set = places.filter(o => o !== p && !isNew.has(o));
    if (!best && home) reach = Math.max(3.2, ...set.map(o => Math.hypot(o.x / ROOM.x, o.y / ROOM.y))) + 1.4;
    for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2 + rnd() * .2, x = from.x + Math.cos(a) * ROOM.x * reach, y = from.y + Math.sin(a) * ROOM.y * reach; const room = Math.min(...set.map(o => Math.hypot((x - o.x) / ROOM.x, (y - o.y) / ROOM.y))); if (room - Math.hypot(x / 9000, y / 9000) > far) { far = room - Math.hypot(x / 9000, y / 9000); p.x = x; p.y = y; } }
    isNew.delete(p);
  }
  const vx = new Float64Array(n), vy = new Float64Array(n), steps = old ? 90 : 420, held = places.map(p => (old && !loose.has(p) ? .12 : 1));
  const most = Math.max(1, ...ties.map(t => t.w));
  for (let s = 0; s < steps; s++) {
    const heat = (1 - s / steps) ** 1.4 * (old ? .5 : 1);
    for (const t of ties) {
      const p = places[t.a], q = places[t.b], same = p.region === q.region; const R = same ? ROOM : SEA, dx = (q.x - p.x) / R.x, dy = (q.y - p.y) / R.y, d = Math.hypot(dx, dy) || .01, want = same ? 1.12 : 1.2;
      const f = (d - want) / d * (same ? .11 : .01) * Math.min(1, .35 + t.w / most) * heat; vx[t.a] += dx * f * R.x; vy[t.a] += dy * f * R.y; vx[t.b] -= dx * f * R.x; vy[t.b] -= dy * f * R.y;
    }
    centre(atlas);
    for (let i = 0; i < n; i++) { const p = places[i], r = regions[p.region]; vx[i] += (r.x - p.x) * .045 * heat - p.x * .0075 * heat; vy[i] += (r.y - p.y) * .045 * heat - p.y * .0065 * heat; }
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const p = places[i], q = places[j], R = p.region === q.region ? ROOM : SEA; let dx = (q.x - p.x) / R.x, dy = (q.y - p.y) / R.y; if (Math.abs(dx) >= 1 || Math.abs(dy) >= 1) continue;
      if (!dx && !dy) { dx = rnd() - .5; dy = rnd() - .5; } const d = Math.hypot(dx, dy); if (d >= 1) continue;
      const f = (1 - d) / d * (R === ROOM ? .34 : .16); vx[i] -= dx * f * R.x; vy[i] -= dy * f * R.y; vx[j] += dx * f * R.x; vy[j] += dy * f * R.y;
    }
    for (let i = 0; i < n; i++) { places[i].x += vx[i] * held[i]; places[i].y += vy[i] * held[i]; vx[i] *= .52; vy[i] *= .52; }
  }
  for (const p of places) { p.x = Math.round(p.x * 10) / 10; p.y = Math.round(p.y * 10) / 10; }
  centre(atlas); return true;
}
/** the middle of each region @param {Atlas} atlas */
function centre({ places, regions }) { for (const r of regions) { r.x = r.y = 0; for (const i of r.places) { r.x += places[i].x / r.places.length; r.y += places[i].y / r.places.length; } } }

/* ---------- the ground ----------
   A height for every point of the map: high at each place, a ridge along each tie within a region (and along a connecting
   page's, which is how two lands are joined), and a coast wherever chance puts it, the same on every visit. */
const CELL = 8;
/** @type {Float32Array | null} */ let TABLE = null;
/** smooth noise, 0 to 1, about .5 @param {number} x @param {number} y */
export function noise(x, y) {
  if (!TABLE) { const r = chance(23); TABLE = Float32Array.from({ length: 4096 }, r); } const T = TABLE;
  const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u *= u * (3 - 2 * u); v *= v * (3 - 2 * v);
  const g = (/** @type {number} */ a, /** @type {number} */ b) => T[(a & 63) | (b & 63) << 6]; const a = g(i, j), b = g(i + 1, j), c = g(i, j + 1), d = g(i + 1, j + 1);
  return a + (b - a) * u + (c + (d - c) * u - a - (b - a) * u) * v;
}
/** @typedef {{ x0: number, y0: number, w: number, h: number, cell: number, at: Float32Array, whose: Int16Array }} Ground  whose: the four nearest places to each stretch of it */
/** The ground under an atlas. @param {Atlas} atlas @returns {Ground} */
export function groundOf({ places, ties }) {
  const pad = 150; let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of places) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
  if (!places.length) x0 = y0 = x1 = y1 = 0; x0 = Math.floor((x0 - pad) / CELL) * CELL; y0 = Math.floor((y0 - pad) / CELL) * CELL;
  const w = Math.ceil((x1 + pad - x0) / CELL) + 1, h = Math.ceil((y1 + pad - y0) / CELL) + 1; const at = new Float32Array(w * h).fill(1), whose = new Int16Array(w * h * 4).fill(-1), near = new Float32Array(w * h * 4).fill(Infinity);
  /* `at` holds how much sea is left, so many low slopes add up to land and nothing rises above 1 */
  const raise = (/** @type {number} */ ax, /** @type {number} */ ay, /** @type {number} */ bx, /** @type {number} */ by, /** @type {number} */ rx, /** @type {number} */ ry, /** @type {number} */ top) => {
    if (top <= 0) return; const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - rx - x0) / CELL)), i1 = Math.min(w - 1, Math.ceil((Math.max(ax, bx) + rx - x0) / CELL)), j0 = Math.max(0, Math.floor((Math.min(ay, by) - ry - y0) / CELL)), j1 = Math.min(h - 1, Math.ceil((Math.max(ay, by) + ry - y0) / CELL));
    const lx = (bx - ax) / rx, ly = (by - ay) / ry, l2 = lx * lx + ly * ly;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const px = (x0 + i * CELL - ax) / rx, py = (y0 + j * CELL - ay) / ry; const s = l2 ? Math.max(0, Math.min(1, (px * lx + py * ly) / l2)) : 0; const dx = px - lx * s, dy = py - ly * s, d2 = dx * dx + dy * dy; if (d2 >= 1) continue;
      const f = 1 - d2; at[j * w + i] *= 1 - top * f * f;
    }
  };
  places.forEach((p, n) => {
    const big = p.pair ? .8 : 1 + Math.min(p.deg, 10) * .018; raise(p.x, p.y, p.x, p.y, 112 * big, 80 * big, .8);
    for (let j = Math.max(0, Math.floor((p.y - 210 - y0) / CELL)), j1 = Math.min(h - 1, Math.ceil((p.y + 210 - y0) / CELL)); j <= j1; j++) for (let i = Math.max(0, Math.floor((p.x - 300 - x0) / CELL)), i1 = Math.min(w - 1, Math.ceil((p.x + 300 - x0) / CELL)); i <= i1; i++) { const d = reachOf(p, x0 + i * CELL, y0 + j * CELL), o = (j * w + i) * 4; for (let k = 0; k < 4; k++) if (d < near[o + k]) { for (let m = 3; m > k; m--) { near[o + m] = near[o + m - 1]; whose[o + m] = whose[o + m - 1]; } near[o + k] = d; whose[o + k] = n; break; } }
  });
  for (const t of ties) { const p = places[t.a], q = places[t.b]; if (p.region !== q.region && !p.pair && !q.pair) continue; if (!t.link && !t.went && t.w < .5) continue; raise(p.x, p.y, q.x, q.y, 62, 48, .62); }
  for (let i = 0; i < at.length; i++) at[i] = 1 - at[i];
  return { x0, y0, w, h, cell: CELL, at, whose };
}
/** how far a point is from a place, 1 being about where its own land would end @param {{ x: number, y: number }} p @param {number} x @param {number} y */
export const reachOf = (p, x, y) => Math.hypot((x - p.x) / 112, (y - p.y) / 80);
/** how high the ground is above the sea: over 0 is land @param {Ground} g @param {number} x @param {number} y */
export function heightAt(g, x, y) {
  const u = (x - g.x0) / g.cell, v = (y - g.y0) / g.cell; if (u < 0 || v < 0 || u >= g.w - 1 || v >= g.h - 1) return -1;
  const i = u | 0, j = v | 0, a = u - i, b = v - j, o = j * g.w + i, A = g.at; const h = (A[o] * (1 - a) + A[o + 1] * a) * (1 - b) + (A[o + g.w] * (1 - a) + A[o + g.w + 1] * a) * b;
  if (h <= .02) return -1;
  return h - .47 + (noise(x / 66 + 40, y / 66 + 40) - .5) * .56 + (noise(x / 25 + 9, y / 25 + 9) - .5) * .3 + (noise(x / 9 + 70, y / 9 + 70) - .5) * .13;
}

/* ---------- where to go next ----------
   No model and no profile: the topics more than one of your pages leads to, and most of all those that lie between two
   regions, since reading one of them is what joins the two. */
/** @typedef {Ahead & { regions: number[], score: number }} Meeting */
/** @param {Atlas} atlas @param {{ region?: number, count?: number }} [o] region: what that one leads to, met or not @returns {Meeting[]} */
export function meetings({ places, ahead }, { region = -1, count = 6 } = {}) {
  return [...ahead.values()].map(u => { const regions = [...new Set(u.from.map(i => places[i].region))]; return { ...u, regions, score: u.from.length + (regions.length - 1) * 1.6 - Math.min(u.rank, 12) * .06 }; })
    .filter(u => (region < 0 ? u.from.length > 1 : u.regions.includes(region))).sort((a, b) => b.score - a.score || b.last - a.last || (a.key < b.key ? -1 : 1)).slice(0, count);
}
/** Two pages in different regions that nothing joins yet: no page leads from one land to the other, and nobody went that way.
    Another two each day. @param {Atlas} atlas @param {number} [day] @returns {[number, number] | null} */
export function unjoined({ places, ties, regions }, day = 0) {
  const joined = new Set(ties.filter(t => t.link || t.went).map(t => [places[t.a].region, places[t.b].region].sort((a, b) => a - b).join())), all = regions.map((_, i) => i).filter(i => regions[i].places.some(p => !places[p].pair)), pairs = all.flatMap((a, n) => all.slice(n + 1).map(b => [a, b])).filter(p => !joined.has(p.join()));
  if (!pairs.length) return null; /* the best known of each */ const one = (/** @type {number} */ r, /** @type {number} */ turn) => { const list = regions[r].places.filter(p => !places[p].pair).sort((a, b) => places[b].deg - places[a].deg || a - b).slice(0, 3); return list[turn % list.length]; };
  const [a, b] = pairs[day * 7 % pairs.length]; return [one(a, day), one(b, day >> 1)];
}
/** what one place leads to that isn't read, in the order its page offers it @param {Atlas} atlas @param {number} i @param {any[]} links */
export const leadsOf = ({ ahead }, i, links) => /** @type {Ahead[]} */ ((links || []).map(l => ahead.get(l[0])).filter(u => u && u.from.includes(i)));
/** Where topics not read yet lie: in the water nearest the pages that lead to them, so one that several lead to is
    between them. @param {Atlas} atlas @param {Ground} ground @param {Ahead[]} list
    @param {((i: number) => boolean) | null} [by] the places it should be near, when only some of those are looked at @returns {Map<string, { x: number, y: number }>} */
export function offshore({ places, regions }, ground, list, by = null) {
  /** @type {Map<string, { x: number, y: number }>} */ const out = new Map();
  for (const u of list) {
    const some = by ? u.from.filter(by) : [], from = (some.length ? some : u.from).map(i => places[i]); let x = 0, y = 0; for (const p of from) { x += p.x / from.length; y += p.y / from.length; }
    /* what only one page leads to lies off its own side of the land */
    if (from.length === 1) { const r = regions[from[0].region], dx = (x - r.x) / ROOM.x, dy = (y - r.y) / ROOM.y, d = Math.hypot(dx, dy); if (d > .1) { x += dx / d * ROOM.x * .9; y += dy / d * ROOM.y * .9; } }
    for (let k = 0; k < 1600; k++) {
      const a = k * 2.399963, r = 12 * Math.sqrt(k), cx = x + Math.cos(a) * r * 1.4, cy = y + Math.sin(a) * r;
      if (heightAt(ground, cx, cy) > -.07 || places.some(p => Math.hypot((cx - p.x) / (ROOM.x * 1.05), (cy - p.y) / (ROOM.y * .9)) < 1) || [...out.values()].some(o => Math.hypot((cx - o.x) / (ROOM.x * (from.length ? 1.25 : 1.5)), (cy - o.y) / (ROOM.y * (from.length ? .62 : 1.9))) < 1)) continue;
      out.set(u.key, { x: Math.round(cx), y: Math.round(cy) }); break;
    }
  }
  return out;
}

/* ---------- going about it by the keys ---------- */
/** @type {Record<string, [number, number]>} */
const ARROWS = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] };
/** Where an arrow key goes from a place: the nearest in a quarter turn that way, one straight ahead counted nearer than one
    off to the side; with nothing that way it stays. With nowhere to start from, where you are, else the latest read.
    @param {{ x: number, y: number, cur?: boolean, last?: number }[]} pts @param {number} from @param {string} key @returns {number} */
export function stepFrom(pts, from, key) {
  if (!pts[from]) { const cur = pts.findIndex(p => p.cur); return cur >= 0 ? cur : pts.reduce((b, p, i) => (b < 0 || (p.last || 0) > (pts[b].last || 0) ? i : b), -1); }
  const d = ARROWS[key]; if (!d) return from; let best = from, score = Infinity; const o = pts[from];
  pts.forEach((p, i) => { const dx = p.x - o.x, dy = p.y - o.y, on = dx * d[0] + dy * d[1], off = Math.abs(dx * d[1] - dy * d[0]); if (i === from || on <= 0 || off > on) return; const s = Math.hypot(dx, dy) + off; if (s < score) { score = s; best = i; } });
  return best;
}
