/* ================= the globe of Your world, as it is seen =================
   The fields stand about its waist, always in the same places, one a little north of it and the next a little south. From the pages in
   them it makes the points of light (11-globe-light.js), and it says, for what is chosen, where the camera is (`view`), where on screen
   a topic is (`spot`), or a field's name (`middle`), and what to draw (`parts`, `lines`).
   The camera is where the planet is turned to (`yaw`, `pitch`, `roll`), how big it is (`R`) and where its top is; `q` is how far you have
   drawn back: 0 at the horizon, 1 with all of it in view. What is chosen is all of it, a field, a place, or a trail. */
import { bell, noise, pen, reseed, rnd, web } from './11-globe-light.js';

const { sin, cos, hypot, exp, PI, min, max, abs } = Math;
const INK = [.925, .925, .933], COOL = [.62, .72, .93];
const lerp = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ t) => a + (b - a) * t, clamp = (/** @type {number} */ v, /** @type {number} */ a, /** @type {number} */ b) => max(a, min(b, v)), mod = (/** @type {number} */ a, /** @type {number} */ n) => ((a % n) + n) % n;
const smooth = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, wrap = (/** @type {number} */ a) => mod(a + PI, PI * 2) - PI;
const mix3 = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number} */ t) => a.map((v, i) => lerp(v, b[i], t));
const HEXED = new Map(), rgb = (/** @type {string} */ h) => { let c = HEXED.get(h); if (!c) { c = [1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16) / 255); HEXED.set(h, c); } return c; };
/** the ball turned so that this longitude and latitude face you: by columns, as WebGL takes it */
const facing = (/** @type {number} */ yaw, /** @type {number} */ pitch) => { const a = sin(yaw), b = cos(yaw), p = sin(pitch), q = cos(pitch); return [b, p * a, q * a, 0, q, -p, -a, p * b, q * b]; };
const through = (/** @type {number[]} */ m, /** @type {number[]} */ v) => [m[0] * v[0] + m[3] * v[1] + m[6] * v[2], m[1] * v[0] + m[4] * v[1] + m[7] * v[2], m[2] * v[0] + m[5] * v[1] + m[8] * v[2]];
/** a longitude and a latitude, as a direction from the middle of the ball */
const point = (/** @type {number} */ l, /** @type {number} */ f, r = 1) => [sin(l) * cos(f) * r, -sin(f) * r, cos(l) * cos(f) * r];

/* A topic's town: thick at its middle, thinning along streets */
function town(/** @type {any} */ out, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ r, /** @type {number} */ n, /** @type {number} */ g, /** @type {number} */ i, /** @type {number[]} */ c, bright = 1) {
  for (let k = 0; k < n; k++) { const d = rnd() ** 1.55 * r, a = rnd() * PI * 2, u = x + cos(a) * d, v = y + sin(a) * d, w = web(u / r * 1.3 + i * 7, v / r * 1.3, g * 3.1, 1, 5), core = exp(-d / r * 4.5); if (rnd() > .16 + .8 * w + core) continue; const p = point(u, v); out.put(p[0], p[1], p[2], (.12 + .75 * core + .3 * w * (1 - d / r) + .2 * rnd() ** 4) * bright, g, i, -1, c); }
}
/* the road between two: lights along a slight bend, in the colour of what is nearer */
function road(/** @type {any} */ out, /** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number} */ n, /** @type {number} */ g, /** @type {number} */ i, /** @type {number} */ j, /** @type {number[]} */ c, /** @type {number[]} */ d) {
  const dx = b[0] - a[0], dy = b[1] - a[1], s = ((i * 7 + j * 3) % 2 ? 1 : -1) * .1; for (let k = 0; k < n; k++) { const t = (k + rnd()) / n, q = 4 * t * (1 - t) * s, near = 1 - min(t, 1 - t) * 2, stray = rnd() < .2 ? 5 : 1, p = point(a[0] + dx * t - dy * q + bell() * .0013 * stray, a[1] + dy * t + dx * q + bell() * .0013 * stray); out.put(p[0], p[1], p[2], (.13 + .3 * near * near + .16 * rnd()) / (stray > 1 ? 1.6 : 1), g, i, j, t < .5 ? c : d); }
}

/** what is chosen @typedef {{ k: 'all' | 'field' | 'place' | 'trail', i: number, id?: string, stops?: number[] }} On */
/** @typedef {{ yaw: number, pitch: number, roll: number, R: number, top: number, q: number, nod: number, f: number }} Cam  f: 1 when something is gone down to */
/** What it is drawn for: how much room there is, what is in it, and what is chosen. scroll: how far back the reader stands. still: nothing glides.
    thin: how much of its light is made, for a small one
    @typedef {{ W: number, H: number, narrow: boolean, scroll: number, still: boolean, thin?: number, atlas: import('../shared/atlas.js').Atlas, groups: import('./11-globe-world.js').Field[], of: number[], hue: (i: number) => string, on: () => On }} Scene */

/** @param {Scene} S */
export function globe(S) {
  const { groups, of, atlas } = S, { places, ties } = atlas, n = groups.length, STEP = PI * 2 / n, IN = .47, DOWN = PI / 2 - IN, NORTH = .19;
  /* the way round goes by the middle of each field */
  const lon = (/** @type {number} */ g) => g * STEP, lat = (/** @type {number} */ g) => (g % 2 ? -NORTH : NORTH), way = (/** @type {number} */ yaw) => cos(yaw * n / 2) * NORTH, near = (/** @type {number} */ l, /** @type {Cam | null} */ cam) => (cam ? cam.yaw + wrap(l - cam.yaw) : l), tint = (/** @type {number} */ i) => rgb(S.hue(i));
  const mates = (/** @type {number} */ i) => { const out = new Set([i]); for (const t of ties) if (t.a === i) out.add(t.b); else if (t.b === i) out.add(t.a); return [...out].filter(k => of[k] === of[i]); };
  /** where each topic is, in longitude and latitude, and as a direction @type {number[][]} */ let at = [], /** @type {number[][]} */ dir = [], /** the south of each field @type {number[]} */ foot = [];
  function seat() {
    at = []; dir = []; const wide = S.narrow ? .125 : STEP * .47, tall = .25;
    groups.forEach((g, k) => { const many = min(1, .42 + g.places.length * .075); g.places.forEach((i, j) => { const [x, y] = g.pts[j]; at[i] = [lon(k) + x * wide * max(S.narrow ? .8 : 0, many), lat(k) - y * tall * many]; dir[i] = point(at[i][0], at[i][1]); }); foot[k] = g.places.length ? min(...g.places.map(i => at[i][1])) : lat(k); });
  }
  let runs = /** @type {{ from: number, count: number }[]} */ ([]), land = 0, streams = { from: 0, count: 0 }, vel = 0, spin = 1, holding = false;
  const late = places.reduce((b, p, i) => (p.last > (places[b]?.last ?? -1) ? i : b), 0), home = places.length ? lon(of[late]) : 0;
  /* one turn of the matrix a frame */
  let key = '', T = /** @type {number[]} */ ([]); const turned = (/** @type {Cam} */ c) => { const k = `${c.yaw},${c.pitch},${c.roll}`; if (k !== key) { key = k; T = facing(c.yaw, c.pitch); if (c.roll) { const a = cos(c.roll), b = sin(c.roll); T = [0, 3, 6].flatMap(i => [T[i] * a - T[i + 1] * b, T[i] * b + T[i + 1] * a, T[i + 2]]); } } return T; };
  const mid = (/** @type {Cam} */ c) => [S.W / 2, c.top + c.R], see = (/** @type {number[]} */ d, /** @type {Cam} */ c) => { const v = through(turned(c), d), [x, y] = mid(c); return [x + v[0] * c.R, y + v[1] * c.R, v[2], v[0], v[1]]; };
  const whole = (/** @type {On} */ on) => on.k === 'all' || on.k === 'trail', edge = (/** @type {number} */ x) => clamp((min(x, S.W - x) - (S.narrow ? 46 : 80)) / 60, 0, 1);
  /** the camera for all of it, so far drawn back @param {Cam} c */
  function all(c) {
    const { W, H, narrow } = S, e = c.q * c.q * (3 - 2 * c.q), high = clamp(H * .218, 188, 260), R1 = narrow ? min(W * .44, H * .25) : min((H - high - 104) / 2, W * .3), room = narrow ? max(H * .24, H * .525 - R1) : high, R0 = W * (narrow ? 1.5 : .56);
    c.R = exp(lerp(Math.log(R0), Math.log(R1), e)); c.top = lerp(H * (narrow ? .43 : H < 800 ? .475 : .455), room, e); c.pitch = lerp(way(c.yaw) * .86 - DOWN + (narrow ? .06 : 0), .02, e) + c.nod; c.roll = .3 * e; return c;
  }
  /** the middle of what a trail goes by */
  const amid = (/** @type {number[]} */ list) => Math.atan2(list.reduce((t, i) => t + sin(at[i][0]), 0), list.reduce((t, i) => t + cos(at[i][0]), 0));
  const hueAt = (/** @type {number[]} */ on, /** @type {number[]} */ was) => { const c = (/** @type {number} */ g) => (g >= 0 && groups[g] ? rgb(groups[g].hue) : COOL); return mix3(mix3(COOL, c(was[0]), was[1]), c(on[0]), on[1]); };
  return {
    lon, lat, near, mates, mid, see, all, at: () => at, dir: () => dir,
    /** its points of light, made for the room there is @returns {Float32Array} */
    build() {
      seat(); reseed(7); const out = pen(140000), small = S.thin ?? (S.narrow ? .5 : 1);
      /* its ground: lights strung thinly over all of it, and more about its waist, where you come close */
      for (let k = 0; k < 210000 * small; k++) { const f = k % 5 < 2 ? Math.asin(rnd() * 2 - 1) : bell() * .5, p = point(rnd() * PI * 2, f), big = web(p[0], p[1], p[2], 11, 8), fine = web(p[0], p[1], p[2], 31, 6), where = clamp((noise(p[0] * 2.9 + 9, p[1] * 2.9 + 4, p[2] * 2.9) - .37) * 3.6, 0, 1); if (rnd() > where * (.045 + .75 * big + .4 * fine * (.3 + big))) continue; out.put(p[0], p[1], p[2], .1 + .2 * big * rnd() + .2 * rnd() ** 8, -1, -1, -1, INK); }
      land = out.n; runs = groups.map((g, k) => {
        const from = out.n; for (const i of g.places) { const [u, t] = at[i]; town(out, u, t, .05, 1400 * small, k, i, tint(i)); town(out, u, t, .12, 640 * small, k, i, tint(i), .5); }
        for (const w of g.ways) road(out, at[w.a], at[w.b], 320 * small, k, w.a, w.b, tint(w.a), tint(w.b)); return { from, count: out.n - from };
      });
      /* and where a page led from one field into another, a stream of light over the ground between */
      const from = out.n; for (const { a, b } of ties.filter(t => (t.link || t.went) && of[t.a] !== of[t.b]).sort((a, b) => b.w - a.w).slice(0, 48)) { const m = Math.round((90 + 190 * angle(a, b)) * small); for (let k = 0; k < m; k++) { const t = (k + rnd()) / m, f = arc(a, b, t); out.put(f[0] * (1 + bell() * .0012) + bell() * .0009, f[1] * (1 + bell() * .0012) + bell() * .0009, f[2], .14 + .26 * abs(2 * t - 1) ** 4 + .12 * rnd(), -1, a, b, tint(t < .5 ? a : b)); } }
      streams = { from, count: out.n - from }; return out.data;
    },
    /** where to look from @param {On} on @param {Cam | null} cam @returns {Cam} */
    view(on, cam) {
      const { W, H, narrow } = S, wide = narrow ? 2.6 : 1; if (whole(on)) return all({ yaw: on.stops?.length ? near(at[on.stops[0]][0], cam) : cam ? cam.yaw : home, nod: 0, q: S.scroll, f: 0, R: 0, top: 0, pitch: 0, roll: 0 });
      const t = narrow ? .53 : IN; if (on.k === 'field') return { yaw: near(lon(on.i), cam), pitch: lat(on.i) - PI / 2 + t, roll: 0, R: W * (narrow ? 1.25 : 1.42) * wide, top: H * .42, nod: 0, q: 0, f: 1 };
      const R = W * (narrow ? 1.6 : 1.8) * wide, y = H * .66; return { yaw: near(at[on.i][0], cam), pitch: at[on.i][1] - PI / 2 + t, roll: 0, R, top: clamp(y - R * (1 - cos(t)), max(H * .39, narrow ? 0 : 308), H * .52), nod: 0, q: 0, f: 1 };
    },
    /* from far off, it comes at you evenly */
    along(/** @type {Cam} */ c, /** @type {{ from: Cam, to: Cam }} */ fly, /** @type {number} */ e) { c.R = exp(lerp(Math.log(fly.from.R), Math.log(fly.to.R), e)); return c; },
    ms: (/** @type {Cam} */ a, /** @type {Cam} */ b) => 1000 + min(3.2, abs(b.yaw - a.yaw)) * 330 + abs(a.q - b.q) * 350,
    /** a topic: where, how plain to see, and how big its point @returns {number[]} */
    spot(/** @type {number} */ i, /** @type {Cam} */ cam) {
      const [x, y, z] = see(dir[i], cam), on = S.on(), mine = on.k === 'place' ? on.i === i || mates(on.i).includes(i) : on.k === 'trail' ? !!on.stops?.includes(i) : true;
      return [x, y, smooth(.03, .22, z) * (mine ? on.k === 'field' && of[i] !== on.i ? .5 : .95 : on.k === 'trail' ? .2 : .35), on.k === 'place' && on.i === i ? 1.7 : on.k === 'field' ? 1.15 : lerp(.8, .55, cam.q)];
    },
    /** a start in a dark field: its first shows from afar, the rest once you are there @param {{ g: number, n: number, dir: number[] }} o @param {Cam} cam */
    seed(o, cam) { const [x, y, z] = see(o.dir, cam), on = S.on(); return [x, y, on.k === 'all' && !o.n ? smooth(.12, .4, z) : on.k === 'field' && on.i === o.g ? 1 : 0]; },
    seeds: () => groups.flatMap((g, k) => (g.places.length ? [] : g.first.map((u, m) => ({ g: k, n: m, u, dir: point(lon(k) + [0, -.1, .1][m], lat(k) + [0, .1, -.09][m]) })))),
    /** a field's name: on the horizon over it, and as you draw back, on its own ground @param {number} g @param {Cam} cam */
    middle(g, cam) {
      const v = see(point(lon(g), lat(g)), cam), a = Math.atan2(v[3], -v[4]), [cx, cy] = mid(cam), k = cam.R + (S.narrow ? 40 : 56), hx = cx + sin(a) * k, hy = cy - cos(a) * k, w = see(point(lon(g), foot[g]), cam), e = smooth(.12, .8, cam.q), y = lerp(hy, w[1] + (S.narrow ? 23 : 27), e);
      return [lerp(hx, w[0], e), y, S.on().k === 'all' ? clamp((S.H - (S.narrow ? 128 : 112) - y) / 24, 0, 1) * (1 - cam.f) * lerp(abs(a) < 1.2 && v[2] > 0 ? edge(hx) : 0, smooth(.25, .6, w[2]), e) : 0];
    },
    /** the topics to name, the first asked for first, and how many of them @param {On} on @param {Cam} cam */
    named(on, cam) {
      const by = (/** @type {number[]} */ l) => [...l].sort((a, b) => places[b].deg - places[a].deg); if (on.k === 'place') return mates(on.i).slice(0, 18); if (on.k === 'trail') return on.stops || []; if (on.k === 'field') return by(groups[on.i].places).slice(0, 18);
      /* the whole of it in view, only what faces you: at its edge they would lie over one another */ return by(places.map((_, i) => i)).filter(i => cam.q < .5 || see(dir[i], cam)[2] > .55);
    },
    most: (/** @type {Cam} */ cam) => (places.length < 13 ? 12 : S.narrow ? 4 : cam.q > .5 ? (S.H < 800 ? 4 : 7) : 9),
    /** whether there is ground here to stand on */ ground: (/** @type {number} */ x, /** @type {number} */ y, /** @type {Cam} */ cam) => { const [a, b] = mid(cam); return hypot(x - a, y - b) < cam.R - 34; },
    /** the field it is turned to */ front: (/** @type {Cam} */ cam) => mod(Math.round(cam.yaw / STEP), n),
    /** the field under a point, if one is */
    under(/** @type {number} */ x, /** @type {number} */ y, /** @type {Cam} */ cam) { let best = -1, far = STEP * .62; for (let g = 0; g < n; g++) { const v = see(point(lon(g), lat(g)), cam); if (v[2] < .1) continue; const d = hypot(x - v[0], (y - v[1]) / max(.45, v[2])) / cam.R; if (d < far) { far = d; best = g; } } return best; },
    /** what it does by itself: drawn back as far as the page is scrolled, turning as it was let go, and else very slowly. `to`: the stop of a
        trail it is to come round to @returns {boolean} whether there is more to come */
    drift(/** @type {Cam} */ cam, /** @type {number} */ dt, /** @type {boolean} */ pointed, /** @type {boolean} */ held, /** @type {number | null} */ to = null) {
      if (!whole(S.on())) { vel = 0; return false; } const was = cam.q; cam.q = S.still || abs(S.scroll - cam.q) < .0006 ? S.scroll : lerp(cam.q, S.scroll, 1 - exp(-dt / 95));
      if (!held && !S.still) { cam.yaw += vel * dt; vel *= exp(-dt / 620); if (abs(vel) < 2e-6) vel = 0; if (to != null) cam.yaw += wrap(to - cam.yaw) * (1 - exp(-dt / 700)); spin = lerp(spin, pointed || S.on().k === 'trail' ? 0 : 1, 1 - exp(-dt / 500)); cam.yaw += dt * .0000136 * spin; cam.nod *= exp(-dt / (cam.q < .4 ? 900 : 5000)); } holding = held; all(cam); return !S.still || cam.q !== was;
    },
    /** whether it goes round too fast for its names to be read */ get rush() { return holding || abs(vel) > .00022; },
    pull(/** @type {Cam} */ cam, /** @type {Cam} */ from, /** @type {number} */ dx, /** @type {number} */ dy, /** @type {number} */ v) { const r = cam.roll || 0; [dx, dy] = [dx * cos(r) + dy * sin(r), dy * cos(r) - dx * sin(r)]; cam.yaw = from.yaw - dx / cam.R; vel = clamp(-v / cam.R, -.006, .006); if (whole(S.on())) { cam.nod = S.narrow ? 0 : clamp(from.nod + dy / cam.R, lerp(-.12, -.8, cam.q), lerp(.3, .8, cam.q)); all(cam); } },
    turnBy(/** @type {Cam} */ cam, /** @type {number} */ dx) { cam.yaw += dx / cam.R; vel = 0; },
    /** let go of while down in a field, the field it comes to rest at */ rest: (/** @type {Cam} */ cam) => mod(Math.round((cam.yaw + clamp(vel * 260, -STEP, STEP)) / STEP), n),
    amid,
    /** what is drawn as lines, over the lights: at the horizon, from each field's name to its ground; and a trail, as far as it has come
        @param {CanvasRenderingContext2D} c @param {Cam} cam @param {number} [gone] how many of its steps @param {boolean} [bare] there is no light to draw with, so the ball's edge too */
    lines(c, cam, gone = 0, bare = false) {
      const [x, y] = mid(cam), on = S.on(); c.lineWidth = 1; if (bare) { c.globalAlpha = .5; c.strokeStyle = '#ECECEE'; c.beginPath(); c.arc(x, y, cam.R, 0, PI * 2); c.stroke(); c.globalAlpha = 1; }
      if (on.k === 'trail' && on.stops) for (let k = 0; k < on.stops.length - 1 && k < gone; k++) {
        const a = on.stops[k], b = on.stops[k + 1], to = min(1, gone - k); c.lineCap = 'round'; c.lineWidth = 1.5; for (let m = 0; m < 40 * to; m++) { const p = see(arc(a, b, m / 40), cam), q = see(arc(a, b, min(to, (m + 1) / 40)), cam), v = smooth(-.02, .2, min(p[2], q[2])); if (!v) continue; c.globalAlpha = v * .9; c.strokeStyle = S.hue(m < 20 ? a : b); c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.stroke(); }
      }
      const a = on.k === 'all' ? (1 - cam.f) * clamp(1 - cam.q * 3.2, 0, 1) : 0; c.lineWidth = 1;
      if (a > .02) groups.forEach((g, k) => { const v = see(point(lon(k), lat(k)), cam), r = Math.atan2(v[3], -v[4]), s = sin(r), o = cos(r), e = edge(x + s * (cam.R + 56)) * a * (g.places.length ? 1 : .4); if (abs(r) > 1.2 || v[2] < 0 || !e) return; const f = cam.R - 30, t = cam.R + (S.narrow ? 12 : 16), l = c.createLinearGradient(x + s * t, y - o * t, x + s * f, y - o * f); l.addColorStop(0, 'rgba(236,236,238,.5)'); l.addColorStop(1, 'rgba(236,236,238,0)'); c.globalAlpha = e; c.strokeStyle = l; c.beginPath(); c.moveTo(x + s * t, y - o * t); c.lineTo(x + s * f, y - o * f); c.stroke(); });
      c.globalAlpha = 1;
    },
    /** what is drawn as light. lit: which field and which place is lit, and was, and how far that has come @param {Cam} cam @param {{ on: number[], was: number[] }} lit */
    parts(cam, lit) {
      const on = S.on(), hue = on.k === 'place' ? mix3(hueAt(lit.on, lit.was), tint(on.i), lit.on[3]) : hueAt(lit.on, lit.was), read = places.length, e = cam.q * cam.q * (3 - 2 * cam.q), turn = turned(cam), ball = [...mid(cam), cam.R], wide = (S.narrow ? .3 : .21) * S.W / cam.R + .02, dim = on.k === 'trail' ? .5 : 1;
      const out = /** @type {any[]} */ ([{ ball, hue, sun: [lerp(0, -.62, e), lerp(wide, .95, e), lerp(read ? .82 + .12 * cam.f : .5, read ? .74 : .5, e), clamp(cam.q * 4, 0, 1)], air_: lerp(1, .82, e), turn, land_: [lerp(read ? .3 : .22, read ? .26 : .22, e), .84, 0, 0] }, { ball, from: 0, count: land, turn, alpha: lerp(.8, .5, e), on: [-1, 0, -1, 0], was: [-1, 0, -1, 0], size: lerp(.82, .72, e) }]);
      if (streams.count) out.push({ ball, ...streams, turn, size: lerp(.85, .72, e), tinted: .55, alpha: lerp(.9, .85, e) * dim * dim });
      groups.forEach((g, k) => { if (g.places.length && see(point(lon(k), lat(k)), cam)[2] > -.35) out.push({ ball, ...runs[k], turn, size: lerp(.95 + .2 * cam.f, .8, e), alpha: lerp(1, .8, e) * dim, tinted: lerp(.42, .55, e) }); }); return out;
    },
  };
  /** how far round it is from one topic to another */
  function angle(/** @type {number} */ a, /** @type {number} */ b) { const p = dir[a], q = dir[b]; return Math.acos(clamp(p[0] * q[0] + p[1] * q[1] + p[2] * q[2], -1, 1)); }
  /** a point on the way over the ground from one to the other. One that goes most of the way round keeps to the ground between, over the north */
  function arc(/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ t) {
    const p = dir[a], q = dir[b], w = angle(a, b), up = 1 + (.012 + .05 * w) * 4 * t * (1 - t); if (w < .02) return p;
    if (w > 2.3) return point(at[a][0] + wrap(at[b][0] - at[a][0]) * t, lerp(at[a][1], at[b][1], t) + sin(PI * t) * .75, up); const x = sin((1 - t) * w) / sin(w), y = sin(t * w) / sin(w); return [0, 1, 2].map(k => (p[k] * x + q[k] * y) * up);
  }
}
