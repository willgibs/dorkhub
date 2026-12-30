/* ================= the four looks of Your world, to compare (trial) =================
   Each is the first view of 11-yw.js drawn another way, from the same regions and the same points of light (11-yw-gl.js):
   orbit: the front page's own horizon, with one region at a time coming over it;
   night: the whole planet from space, lit where you've read;
   planets: a planet for each region, as big as what you know of it;
   sky: your topics as stars over the horizon, each region a constellation.
   A look says where its camera is for what is chosen (`view`), where a topic (`spot`) or a region's name (`middle`) then is, and
   what to draw (`parts`, `lines`). */
import { bell, noise, pen, reseed, rnd, web } from './11-yw-gl.js';

const { sin, cos, sqrt, hypot, exp, PI, min, max, abs } = Math;
const INK = [.925, .925, .933], COOL = [.62, .72, .93];
const lerp = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ t) => a + (b - a) * t, clamp = (/** @type {number} */ v, /** @type {number} */ a, /** @type {number} */ b) => max(a, min(b, v));
const mix3 = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number} */ t) => a.map((v, i) => lerp(v, b[i], t));
/** the ball turned so that this longitude and latitude face you: by columns, as WebGL takes it */
const facing = (/** @type {number} */ yaw, /** @type {number} */ pitch) => { const a = sin(yaw), b = cos(yaw), p = sin(pitch), q = cos(pitch); return [b, p * a, q * a, 0, q, -p, -a, p * b, q * b]; };
const rolled = (/** @type {number} */ r) => [cos(r), sin(r), 0, -sin(r), cos(r), 0, 0, 0, 1];
const through = (/** @type {number[]} */ m, /** @type {number[]} */ v) => [m[0] * v[0] + m[3] * v[1] + m[6] * v[2], m[1] * v[0] + m[4] * v[1] + m[7] * v[2], m[2] * v[0] + m[5] * v[1] + m[8] * v[2]];
/** east and north of the middle of the ball, in radians, as a direction: distances from the middle stay true */
const onBall = (/** @type {number} */ x, /** @type {number} */ y) => { const d = hypot(x, y) || 1e-6, s = sin(d) / d; return [x * s, y * s, cos(d)]; };

/** a region's topics within a square from -1 to 1, as they lie on the map @param {any} g */
function figure(g) {
  const pts = /** @type {number[][]} */ (g.pts); if (pts.length === 1) return [[0, 0]];
  const xs = pts.map((/** @type {number[]} */ p) => p[0]), ys = pts.map((/** @type {number[]} */ p) => p[1]), mx = (min(...xs) + max(...xs)) / 2, my = (min(...ys) + max(...ys)) / 2, w = max(.01, max(...xs) - mx), h = max(.01, max(...ys) - my), few = pts.length < 3 ? .6 : 1;
  return pts.map((/** @type {number[]} */ p) => [(p[0] - mx) / max(w, h * .5) * few, (p[1] - my) / max(h, w * .5) * few]);
}
/* A topic's town: thick at its middle, thinning along streets. `to` takes a place on the region's own ground to a point */
function town(/** @type {any} */ out, /** @type {(x: number, y: number) => number[]} */ to, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ r, /** @type {number} */ n, /** @type {number} */ g, /** @type {number} */ i, /** @type {number[]} */ c, bright = 1) {
  for (let k = 0; k < n; k++) { const d = rnd() ** 1.55 * r, a = rnd() * PI * 2, u = x + cos(a) * d, v = y + sin(a) * d, w = web(u / r * 1.3 + i * 7, v / r * 1.3, g * 3.1, 1, 5), core = exp(-d / r * 4.5); if (rnd() > .16 + .8 * w + core) continue; const p = to(u, v); out.put(p[0], p[1], p[2], (.12 + .75 * core + .3 * w * (1 - d / r) + .2 * rnd() ** 4) * bright, g, i, -1, c); }
}
/* the road between two: lights along a slight bend, in the colour of what is nearer */
function road(/** @type {any} */ out, /** @type {(x: number, y: number) => number[]} */ to, /** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number} */ n, /** @type {number} */ g, /** @type {number} */ i, /** @type {number} */ j, /** @type {number[]} */ c, /** @type {number[]} */ d, bend = .12, loose = .006, bright = 1) {
  const dx = b[0] - a[0], dy = b[1] - a[1], s = ((i * 7 + j * 3) % 2 ? 1 : -1) * bend; for (let k = 0; k < n; k++) { const t = (k + rnd()) / n, q = 4 * t * (1 - t) * s, near = 1 - min(t, 1 - t) * 2, stray = rnd() < .2 ? 5 : 1, p = to(a[0] + dx * t - dy * q + bell() * loose * stray, a[1] + dy * t + dx * q + bell() * loose * stray); out.put(p[0], p[1], p[2], (.13 + .3 * near * near + .16 * rnd()) / (stray > 1 ? 1.6 : 1) * bright, g, i, j, t < .5 ? c : d); }
}
const hueAt = (/** @type {any} */ S, /** @type {number[]} */ lv, /** @type {number[]} */ was) => { const of = (/** @type {number} */ g) => (g >= 0 && S.groups[g] ? S.tint(S.groups[g].hue) : COOL), a = lv[1], b = was[1]; return mix3(mix3(COOL, of(was[0]), b), of(lv[0]), a); };
const mates = (/** @type {any} */ S, /** @type {number} */ i) => { const { ties } = S.atlas, out = new Set([i]); for (const t of ties) if (t.a === i) out.add(t.b); else if (t.b === i) out.add(t.a); return [...out].filter(k => S.of[k] === S.of[i]); };
const hexed = new Map(); const tint = (/** @type {string} */ h) => { let c = hexed.get(h); if (!c) { c = [1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16) / 255); hexed.set(h, c); } return c; };
/** what is named: a region's topics when it is chosen, a topic and what it is tied to, and all of a small world */
const named = (/** @type {any} */ S, /** @type {any} */ on, few = 5) => (on.k === 'region' ? S.groups[on.i].places : on.k === 'place' ? mates(S, on.i) : S.atlas.places.length <= few ? S.atlas.places.map((/** @type {any} */ _, /** @type {number} */ i) => i) : []);
const mod = (/** @type {number} */ a, /** @type {number} */ n) => ((a % n) + n) % n;

/* ================= orbit ================= */
function orbit(/** @type {any} */ S) {
  S.tint = tint; const { groups, of, atlas } = S, GAP = .62, n = groups.length, ring = n >= 4, figs = groups.map(figure);
  /** where each topic is: along the edge, and in from it @type {number[][]} */ const at = [];
  const seat = () => groups.forEach((/** @type {any} */ g, /** @type {number} */ k) => g.places.forEach((/** @type {number} */ i, /** @type {number} */ j) => { const [x, y] = figs[k][j], many = min(1, .45 + g.places.length * .08); at[i] = S.narrow ? [x * .15 * max(.8, many), .53 + y * .2 * many] : [x * .265 * many, .47 + y * .165 * many]; }));
  const to = (/** @type {number} */ u, /** @type {number} */ t) => [sin(u) * cos(t), -cos(u) * cos(t), sin(t)], rel = (/** @type {number} */ g, /** @type {number} */ c) => (ring ? mod(g - c + n / 2, n) - n / 2 : g - c);
  let runs = /** @type {{ from: number, count: number }[]} */ ([]), land = 0; const edge = (/** @type {number} */ x) => clamp((min(x, S.W - x) - (S.narrow ? 50 : 96)) / 60, 0, 1);
  const nearest = (/** @type {number} */ g, /** @type {any} */ cam) => (cam ? cam.at + rel(g, cam.at) : g);
  const mid = (/** @type {any} */ cam) => [S.W / 2, cam.top + cam.R], put = (/** @type {number} */ u, /** @type {number} */ t, /** @type {any} */ cam) => { const [x, y] = mid(cam); return [x + sin(u) * cos(t) * cam.R, y - cos(u) * cos(t) * cam.R]; };
  return {
    dims: false, off: 20,
    build() {
      seat(); reseed(7); const out = pen(120000), small = S.narrow ? .5 : 1;
      /* the ground: lights strung thinly round the whole of the edge */
      for (let k = 0; k < 150000 * small; k++) { const u = rnd() * PI * 2, t = rnd() ** .8 * .92, p = to(u, t), big = web(p[0], p[1], p[2], 13, 8), fine = web(p[0], p[1], p[2], 34, 6), where = clamp((noise(p[0] * 3.4 + 9, p[1] * 3.4, p[2] * 3.4) - .36) * 3.4, 0, 1); if (rnd() > where * (.05 + .8 * big + .4 * fine * (.3 + big))) continue; out.put(p[0], p[1], p[2], .1 + .22 * big * rnd() + .2 * rnd() ** 8, -1, -1, -1, INK); }
      land = out.n; runs = groups.map((/** @type {any} */ g, /** @type {number} */ k) => {
        const from = out.n; g.places.forEach((/** @type {number} */ i) => { const [u, t] = at[i]; town(out, to, u, t, .062, 1500 * small, k, i, S.rgb(i)); town(out, to, u, t, .15, 700 * small, k, i, S.rgb(i), .5); });
        for (const w of g.ways) road(out, to, at[w.a], at[w.b], 330 * small, k, w.a, w.b, S.rgb(w.a), S.rgb(w.b), .1, .0016); return { from, count: out.n - from };
      }); return out.data;
    },
    view(/** @type {any} */ on, /** @type {any} */ cam) {
      const { W, H, narrow } = S, wide = narrow ? 2.6 : 1; if (on.k === 'all' || !n) return { at: ring ? (cam ? cam.at : 0) : (n - 1) / 2, R: W * (narrow ? 2.35 : n < 2 ? 1.1 : .78), top: H * (narrow ? .47 : .475), f: 0 };
      if (on.k === 'region') return { at: nearest(on.i, cam), R: W * 1.12 * wide, top: H * (narrow ? .44 : .43), f: 1 };
      const [u, t] = at[on.i], R = W * 1.5 * wide, y = H * .67, top = clamp(y - R * (1 - cos(t)), H * .4, H * .5); return { at: nearest(of[on.i], cam) + u / GAP, R, top, f: 1 };
    },
    ms: (/** @type {any} */ a, /** @type {any} */ b) => 900 + min(3, abs(b.at - a.at)) * 420,
    spot(/** @type {number} */ i, /** @type {any} */ cam) { const g = of[i], r = rel(g, cam.at) * GAP, [u, t] = at[i], [x, y] = put(u + r, t, cam), on = S.on(); return [x, y, abs(r + u) > 1.2 ? 0 : on.k === 'all' || on.k === 'region' ? .95 : on.i === i || mates(S, on.i).includes(i) ? 1 : .35, on.k === 'place' && on.i === i ? 1.7 : on.k === 'region' ? 1.15 : .8]; },
    middle(/** @type {number} */ g, /** @type {any} */ cam) { const r = rel(g, cam.at) * GAP, [x, y] = mid(cam), k = cam.R + (S.narrow ? 46 : 58); const px = x + sin(r) * k; return [px, y - cos(r) * k, (1 - cam.f) * edge(px)]; },
    named: (/** @type {any} */ on) => named(S, on), tagged: (/** @type {any} */ on) => on.k === 'all' && n > 1,
    start: () => (S.narrow ? [S.W / 2, S.H * .72, S.W * .32, S.H * .13] : [S.W / 2, S.H * .66, S.W * .27, S.H * .075]), ground: (/** @type {number} */ x, /** @type {number} */ y, /** @type {any} */ cam) => { const [a, b] = mid(cam); return hypot(x - a, y - b) < cam.R - 34; },
    front: (/** @type {any} */ cam) => (n ? mod(Math.round(cam.at), n) : 0),
    drift(/** @type {any} */ cam, /** @type {number} */ dt, /** @type {any} */ on, /** @type {boolean} */ held) { if (!ring || on.k !== 'all') return false; cam.v = lerp(cam.v || 0, held ? 0 : 1, 1 - exp(-dt / 500)); cam.at += dt * .000022 * cam.v; return true; },
    pull(/** @type {any} */ cam, /** @type {any} */ from, /** @type {number} */ dx) { cam.at = from.at - dx / (cam.R * GAP * .9); if (!ring) cam.at = clamp(cam.at, -.4, n - .6); },
    let(/** @type {any} */ cam, /** @type {number} */ v) { if (S.on().k === 'all' && ring) return null; const g = Math.round(cam.at - Math.sign(v) * .3); return ring ? mod(g, n) : clamp(g, 0, n - 1); },
    lines(/** @type {CanvasRenderingContext2D} */ c, /** @type {any} */ cam) {
      /* each name stands on the horizon, over its region */
      const [x, y] = mid(cam), a = 1 - cam.f; if (a > .02 && n > 1) groups.forEach((/** @type {any} */ g, /** @type {number} */ k) => { const r = rel(k, cam.at) * GAP, s = sin(r), v = edge(x + s * (cam.R + 58)) * a; if (abs(r) > 1.3 || !v) return; const o = cos(r), f = cam.R - 30, t = cam.R + (S.narrow ? 14 : 18), l = c.createLinearGradient(x + s * t, y - o * t, x + s * f, y - o * f); l.addColorStop(0, 'rgba(236,236,238,.5)'); l.addColorStop(1, 'rgba(236,236,238,0)'); c.globalAlpha = v; c.strokeStyle = l; c.lineWidth = 1; c.beginPath(); c.moveTo(x + s * t, y - o * t); c.lineTo(x + s * f, y - o * f); c.stroke(); }); c.globalAlpha = 1;
    },
    parts(/** @type {any} */ cam, /** @type {any} */ lv) {
      const [x, y] = mid(cam), ball = [x, y, cam.R], hue = hueAt(S, lv.on, lv.was), read = atlas.places.length, out = [{ ball, hue, sun: [0, (S.narrow ? .3 : .21) * S.W / cam.R + .02, read ? .82 + .12 * cam.f : .34, 0], air_: 1, turn: rolled(-cam.at * GAP), land_: [read ? .3 : .16, 1, 0, 0] }, { ball, from: 0, count: land, turn: rolled(-cam.at * GAP), alpha: .8, on: [-1, 0, -1, 0], was: [-1, 0, -1, 0], size: .82 }];
      groups.forEach((/** @type {any} */ _, /** @type {number} */ g) => { const r = rel(g, cam.at) * GAP; if (abs(r) < 1.25) out.push(/** @type {any} */ ({ ball, ...runs[g], turn: rolled(r), size: .95 + .2 * cam.f, tinted: .42 })); }); return out;
    },
  };
}

/* ================= night ================= */
function night(/** @type {any} */ S) {
  S.tint = tint; const { groups, of, atlas } = S, { places } = atlas, n = groups.length, figs = groups.map(figure), dir = /** @type {number[][]} */ ([]), home = /** @type {number[][]} */ ([]);
  /* the regions about the ball's front, and each one's topics about it, spread out so that no two are one light */
  const far = max(1, ...groups.map((/** @type {any} */ g) => abs(g.x))), high = max(1, ...groups.map((/** @type {any} */ g) => abs(g.y))), cx = groups.reduce((/** @type {number} */ t, /** @type {any} */ g) => t + g.x, 0) / max(1, n), cy = groups.reduce((/** @type {number} */ t, /** @type {any} */ g) => t + g.y, 0) / max(1, n);
  const reach = n < 2 ? 0 : n < 4 ? .5 : n < 6 ? .72 : .92, seat = groups.map((/** @type {any} */ g) => [clamp((g.x - cx) / far, -1, 1) * reach, clamp((g.y - cy) / high, -1, 1) * reach * .86]), size = groups.map((/** @type {any} */ g) => .1 + .055 * sqrt(g.places.length));
  for (let k = 0; k < 160; k++) for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) { const dx = seat[j][0] - seat[i][0], dy = seat[j][1] - seat[i][1], d = hypot(dx, dy) || .01, want = size[i] + size[j] + .05; if (d < want) { const f = (want - d) / d * .25; seat[i][0] -= dx * f; seat[i][1] -= dy * f; seat[j][0] += dx * f; seat[j][1] += dy * f; } }
  groups.forEach((/** @type {any} */ g, /** @type {number} */ k) => { home[k] = seat[k]; g.places.forEach((/** @type {number} */ i, /** @type {number} */ j) => { dir[i] = [seat[k][0] + figs[k][j][0] * size[k], seat[k][1] + figs[k][j][1] * size[k] * .82]; }); });
  let land = 0, all = 0, sway = 0; const flat = (/** @type {number} */ x, /** @type {number} */ y) => onBall(x, y), turn = (/** @type {any} */ c) => facing(c.x + sway, -c.y), see = (/** @type {number[]} */ d, /** @type {any} */ c) => { const v = through(turn(c), onBall(d[0], d[1])); return [c.cx + v[0] * c.R, c.cy + v[1] * c.R, v[2]]; };
  /* no margins to speak of: no names in them */ const tight = () => S.W < 1060, base = () => (S.narrow ? min(S.W * .43, S.H * .3) : min(S.H * .325, S.W * (tight() ? .42 : .27)));
  /* the regions' names in the black at either side, in the order they lie, level with them as far as there is room */
  let sides = /** @type {{ x: number, y: number, left: boolean }[]} */ ([]);
  function margins(/** @type {any} */ c) {
    const list = groups.map((/** @type {any} */ _, /** @type {number} */ g) => ({ g, p: see(home[g], c) })).sort((/** @type {any} */ a, /** @type {any} */ b) => a.p[0] - b.p[0]), half = Math.ceil(list.length / 2), out = /** @type {any[]} */ ([]);
    for (const [part, left] of /** @type {[any[], boolean][]} */ ([[list.slice(0, half), true], [list.slice(half), false]])) { part.sort((a, b) => a.p[1] - b.p[1]); const step = min(84, max(56, c.R * 1.9 / max(1, part.length))); let y = -1e9; const ys = part.map(o => (y = max(y + step, c.cy + (o.p[1] - c.cy) * 1.05))), slip = (ys[0] + ys[ys.length - 1]) / 2 - c.cy; part.forEach((o, k) => { const v = ys[k] - slip * .8; out[o.g] = { left, y: v, x: c.cx + (left ? -1 : 1) * (sqrt(max(0, (c.R + 74) ** 2 - (v - c.cy) ** 2)) * .35 + (c.R + 74) * .65 + 12) }; }); }
    return out;
  }
  return {
    dims: true, off: 17,
    build() {
      reseed(3); const out = pen(120000), small = S.narrow ? .55 : 1;
      for (let k = 0; k < 120000 * small; k++) { const z = rnd() * 2 - 1, a = rnd() * PI * 2, r = sqrt(1 - z * z), p = [r * cos(a), r * sin(a), z], big = web(p[0], p[1], p[2], 5.4, 7), fine = web(p[0], p[1], p[2], 15, 6), where = clamp((noise(p[0] * 1.9 + 3, p[1] * 1.9 + 7, p[2] * 1.9) - .4) * 4, 0, 1); if (rnd() > where * (.045 + .62 * big + .34 * fine * (.3 + big))) continue; out.put(p[0], p[1], p[2], .09 + .16 * big * rnd() + .18 * rnd() ** 8, -1, -1, -1, INK); }
      land = out.n;
      groups.forEach((/** @type {any} */ g, /** @type {number} */ k) => { g.places.forEach((/** @type {number} */ i) => { const [x, y] = dir[i]; town(out, flat, x, y, .058, 760 * small, k, i, S.rgb(i)); town(out, flat, x, y, .15, 520 * small, k, i, S.rgb(i), .45); }); for (const w of g.ways) road(out, flat, dir[w.a], dir[w.b], 170 * small, k, w.a, w.b, S.rgb(w.a), S.rgb(w.b), .12, .0022); });
      /* and thin ones from region to region, where a page led from one to the other */
      const far_ = new Set(); for (const t of atlas.ties) { const a = of[t.a], b = of[t.b], key = [min(a, b), max(a, b)].join(); if (a === b || far_.has(key)) continue; far_.add(key); road(out, flat, dir[t.a], dir[t.b], 210 * small, -1, t.a, t.b, INK, INK, .1, .002, .62); }
      all = out.n; return out.data;
    },
    view(/** @type {any} */ on) {
      const { W, H, narrow } = S, R = base(), cy = narrow ? H * .36 : 56 + (H - 56) * .04 + R; if (on.k === 'all' || !n) return { x: 0, y: 0, R, cx: W / 2, cy, f: 0 };
      const d = on.k === 'place' ? dir[on.i] : home[on.i], near = on.k === 'place' ? 3.3 : narrow ? 2.1 : clamp(H * .27 / (size[on.i] * R), 1.9, 3.1); return { x: d[0] * .98, y: d[1] * .98, R: R * near, cx: W / 2, cy: cy + (narrow ? 0 : 6), f: 1 };
    },
    spot(/** @type {number} */ i, /** @type {any} */ cam) { const [x, y, z] = see(dir[i], cam), on = S.on(), mine = on.k === 'all' || (on.k === 'region' ? of[i] === on.i : on.i === i || mates(S, on.i).includes(i)); return [x, y, z < .12 ? 0 : mine ? .95 : .16, on.k === 'place' && on.i === i ? 1.7 : on.k === 'all' ? .66 : 1.05]; },
    middle(/** @type {number} */ g, /** @type {any} */ cam) { if (tight()) return [0, 0, 0]; if (!g || !sides.length) sides = margins(cam); const m = sides[g]; return [m.x, m.y, 1 - cam.f * 1.6 < 0 ? 0 : 1 - cam.f * 1.6, 1, m.left]; },
    named: (/** @type {any} */ on) => named(S, on, S.narrow ? 5 : 4), tagged: (/** @type {any} */ on) => on.k === 'all' && n > 1 && !tight(),
    start: () => { const v = this_view(), R = base(); return [v[0] - (S.narrow ? 0 : R * .12), v[1], R * .66, R * .5]; }, ground: (/** @type {number} */ x, /** @type {number} */ y, /** @type {any} */ cam) => hypot(x - cam.cx, y - cam.cy) < cam.R - 26 && y < S.H * (S.narrow ? .62 : .74),
    drift(/** @type {any} */ cam, /** @type {number} */ dt, /** @type {any} */ on, /** @type {boolean} */ held) { if (on.k !== 'all' || !places.length) { if (abs(sway) > .0005) { sway *= exp(-dt / 400); return true; } return false; } cam.v = lerp(cam.v || 0, held ? 0 : 1, 1 - exp(-dt / 500)); cam.t = (cam.t || 0) + dt * cam.v; sway = sin(cam.t / 9000) * .085; return true; },
    pull(/** @type {any} */ cam, /** @type {any} */ from, /** @type {number} */ dx, /** @type {number} */ dy) { cam.x = clamp(from.x - dx / cam.R, -1.3, 1.3); if (!S.narrow) cam.y = clamp(from.y - dy / cam.R, -.9, .9); },
    let: () => null,
    lines(/** @type {CanvasRenderingContext2D} */ c, /** @type {any} */ cam, /** @type {any} */ lv, /** @type {number} */ upto) {
      const a = 1 - cam.f * 1.6; if (a <= .02 || n < 2 || tight() || !sides.length) return; c.lineWidth = 1;
      groups.forEach((/** @type {any} */ g, /** @type {number} */ k) => { if (!g.places.some((/** @type {number} */ i) => i < upto)) return; const [x, y, z] = see(home[k], cam), m = sides[k], hot = lv.on[0] === k ? lv.on[1] : 0, other = lv.on[0] >= 0 && !hot ? 1 - .7 * lv.on[1] : 1; if (z < .1) return; const e = m.x + (m.left ? 12 : -12), dx = x - e, dy = y - m.y, d = hypot(dx, dy), stop = 1 - (size[k] * cam.R * .55 + 6) / d, ex = e + dx * stop, ey = m.y + dy * stop, l = c.createLinearGradient(e, m.y, ex, ey); l.addColorStop(0, `rgba(236,236,238,${.42 + .4 * hot})`); l.addColorStop(1, `rgba(236,236,238,${.12 + .4 * hot})`); c.globalAlpha = a * other; c.strokeStyle = l; c.beginPath(); c.moveTo(e, m.y); c.lineTo(e + (m.left ? 26 : -26), m.y); c.lineTo(ex, ey); c.stroke(); }); c.globalAlpha = 1;
    },
    parts(/** @type {any} */ cam, /** @type {any} */ lv) {
      const ball = [cam.cx, cam.cy, cam.R], t = turn(cam), hue = hueAt(S, lv.on, lv.was), w = S.narrow ? [S.W / 2, S.H * .8, S.W * .6, 130] : [S.W / 2, S.H - 128, 420, 128], hush_ = cam.f > .01 ? [w[0], w[1], w[2], w[3] * cam.f + 1] : undefined;
      return [{ ball, hue, sun: [-.62 - .2 * cam.f, .95, places.length ? .72 : .35, 1], air_: .8, turn: t, land_: [places.length ? .26 : .15, .62, 0, 0], ...(hush_ ? { hush_ } : {}) }, { ball, turn: t, from: 0, count: land, alpha: .72, size: .74 + .16 * cam.f, on: [-1, 0, -1, 0], was: [-1, 0, -1, 0], ...(hush_ ? { hush_ } : {}) }, { ball, turn: t, from: land, count: all - land, size: .8 + .3 * cam.f, tinted: .45, ...(hush_ ? { hush_ } : {}) }];
    },
  };
  function this_view() { const R = base(); return [S.W / 2, S.narrow ? S.H * .36 : 56 + (S.H - 56) * .04 + R]; }
}

/* ================= planets ================= */
function planets(/** @type {any} */ S) {
  S.tint = tint; const { groups, of } = S, n = groups.length, figs = groups.map(figure); let balls = /** @type {{ x: number, y: number, r: number }[]} */ ([]), runs = /** @type {{ from: number, count: number }[]} */ ([]); const loc = /** @type {number[][]} */ ([]); let t0 = 0, last = -1;
  groups.forEach((/** @type {any} */ g, /** @type {number} */ k) => g.places.forEach((/** @type {number} */ i, /** @type {number} */ j) => { const m = g.places.length, s = m < 3 ? .45 : m < 5 ? .64 : .86; loc[i] = [figs[k][j][0] * s, figs[k][j][1] * s * .92]; }));
  /** in rows, the biggest in the middle of each, on the front page's own curve: as many rows as let them be biggest */
  function pack() {
    const { W, H, narrow } = S, top = narrow ? H * .34 : H * .335, low = H - (narrow ? 96 : 50), side = narrow ? 14 : 84, tag = narrow ? 34 : 58, gap = narrow ? 12 : 40, order = groups.map((/** @type {any} */ _, /** @type {number} */ i) => i).sort((/** @type {number} */ a, /** @type {number} */ b) => groups[b].places.length - groups[a].places.length);
    const R = (/** @type {number} */ g, /** @type {number} */ u) => u * (groups[g].places.length > 1 ? .34 + .56 * sqrt(groups[g].places.length) : .52), wide = (/** @type {number} */ g, /** @type {number} */ u) => max(R(g, u), S.tags[g].firstElementChild.offsetWidth / 2 - (narrow ? 7 : 4)); let best = /** @type {any} */ (null);
    for (let rows = 1; rows <= (narrow ? 5 : 3) && rows <= n; rows++) {
      /* the first and biggest to the longest row, and the rows' ends to the smallest */
      const sets = Array.from({ length: rows }, () => /** @type {number[]} */ ([])); order.forEach((/** @type {number} */ g, /** @type {number} */ k) => { const turn_ = Math.floor(k / rows) % 2 ? rows - 1 - k % rows : k % rows; sets[turn_].push(g); }); sets.sort((a, b) => a.length - b.length);
      for (let u = narrow ? 70 : 118; u > 8; u *= .97) {
        const span = sets.map(s => s.reduce((t, g) => t + wide(g, u) * 2, 0) + gap * (s.length - 1)), tall = sets.map(s => 2 * max(...s.map(g => R(g, u))) + tag), sum = tall.reduce((t, v) => t + v, 0) + (rows - 1) * (narrow ? 10 : 18), dip = rows > 1 || narrow ? 0 : H * .085; if (max(...span) > W - side * 2 || sum + dip > low - top) continue;
        if (!best || u > best.u * 1.06) best = { u, sets, span, tall, sum, dip }; break;
      }
    }
    const out = /** @type {any[]} */ ([]), { u, sets, span, tall, sum, dip } = best; let y = (top + low - sum - dip) / 2 - (narrow ? 0 : 6);
    sets.forEach((/** @type {number[]} */ s, /** @type {number} */ k) => { const row = /** @type {number[]} */ ([]); s.forEach((g, j) => (j % 2 ? row.push(g) : row.unshift(g))); if (k % 2) row.reverse(); let x = W / 2 - span[k] / 2; for (const g of row) { const w = wide(g, u), cx = x + w; out[g] = { x: cx, y: y + (tall[k] - tag) / 2 + ((cx - W / 2) / (W / 2)) ** 2 * dip, r: R(g, u) }; x += w * 2 + gap; } y += tall[k] + (narrow ? 10 : 18); });
    return out;
  }
  const seeB = (/** @type {number} */ g, /** @type {any} */ c) => { const b = balls[g]; return [S.W / 2 + (b.x - c.x) * c.z, c.y0 + (b.y - c.y) * c.z, b.r * c.z]; }, spin = (/** @type {number} */ g, /** @type {any} */ c) => { const me = focused() === g ? 1 : 0; return facing(sin(t0 / 7000 + g * 1.7) * .13 * (1 - c.f) + c.sx * me, .04 * (1 - c.f) - c.sy * me); }, focused = () => { const on = S.on(); return on.k === 'region' ? on.i : on.k === 'place' ? of[on.i] : last; };
  return {
    dims: false, off: 17,
    order: () => groups.map((/** @type {any} */ _, /** @type {number} */ i) => i).sort((/** @type {number} */ a, /** @type {number} */ b) => (abs(balls[a].y - balls[b].y) > balls[a].r + balls[b].r ? balls[a].y - balls[b].y : balls[a].x - balls[b].x)),
    build() {
      balls = n ? pack() : [{ x: S.W / 2, y: S.H * .63, r: S.narrow ? S.W * .36 : S.H * .27 }]; reseed(5); const out = pen(120000);
      runs = groups.map((/** @type {any} */ g, /** @type {number} */ k) => {
        const from = out.n, much = 5200 + 1500 * g.places.length, o = k * 5.3, near = 1.35 / sqrt(g.places.length + 2);
        for (let q = 0; q < much; q++) { const z = rnd() * 1.25 - .25, a = rnd() * PI * 2, r = sqrt(max(0, 1 - z * z)), p = [r * cos(a), r * sin(a), z], big = web(p[0] + o, p[1], p[2], 3.2, 6), fine = web(p[0] + o, p[1], p[2], 9, 6), where = clamp((noise(p[0] * 1.6 + o, p[1] * 1.6, p[2] * 1.6) - .36) * 4, 0, 1); if (rnd() > where * (.08 + .7 * big + .4 * fine * (.3 + big))) continue; out.put(p[0], p[1], p[2], .1 + .24 * big * rnd() + .16 * rnd() ** 6, -1, -1, -1, INK); }
        g.places.forEach((/** @type {number} */ i) => { const [x, y] = loc[i]; town(out, onBall, x, y, .3 * near + .05, 620, k, i, S.rgb(i)); town(out, onBall, x, y, .7 * near + .08, 420, k, i, S.rgb(i), .45); });
        for (const w of g.ways) road(out, onBall, loc[w.a], loc[w.b], 170, k, w.a, w.b, S.rgb(w.a), S.rgb(w.b), .1, .005); return { from, count: out.n - from };
      }); return out.data;
    },
    view(/** @type {any} */ on) {
      const { W, H, narrow } = S; if (on.k === 'all' || !n) return { x: W / 2, y: H / 2, y0: H / 2, z: 1, f: 0, sx: 0, sy: 0 }; const g = last = on.k === 'region' ? on.i : of[on.i], b = balls[g], r = narrow ? min(W * .44, H * .27) : H * (H < 800 ? .285 : .302);
      /* a topic of it: the same planet, turned to bring that to the front */
      const at = on.k === 'place' ? loc[on.i] : [0, 0]; return { x: b.x, y: b.y, y0: narrow ? H * .62 : H - r - 40, z: r / b.r, f: 1, sx: at[0] * .85, sy: at[1] * .75 };
    },
    spot(/** @type {number} */ i, /** @type {any} */ cam) { const g = of[i], [x, y, r] = seeB(g, cam), v = through(spin(g, cam), onBall(loc[i][0], loc[i][1])), on = S.on(), h = on.k === 'region' ? on.i : on.k === 'place' ? of[on.i] : g; return [x + v[0] * r, y + v[1] * r, v[2] < .1 ? 0 : g !== h ? (S.narrow ? 0 : .1) : on.k === 'place' && on.i !== i && !mates(S, on.i).includes(i) ? .35 : .95, on.k === 'place' && on.i === i ? 1.7 : on.k === 'all' ? .7 : 1.1]; },
    middle(/** @type {number} */ g, /** @type {any} */ cam) { const [x, y, r] = seeB(g, cam); return [x, y + r + 26, clamp(1 - cam.f * 2, 0, 1)]; },
    named: (/** @type {any} */ on) => named(S, on, 1), tagged: (/** @type {any} */ on) => on.k === 'all' && n > 1,
    start: () => (S.narrow ? [S.W / 2, balls[0].y, S.W * .32, balls[0].r * .8] : [S.W / 2, balls[0].y, S.W * .27, balls[0].r * .5]), ground: (/** @type {number} */ x, /** @type {number} */ y) => y > S.H * .4,
    drift(/** @type {any} */ cam, /** @type {number} */ dt, /** @type {any} */ on, /** @type {boolean} */ held) { if (on.k !== 'all' || !n) return false; cam.v = lerp(cam.v || 0, held ? 0 : 1, 1 - exp(-dt / 500)); t0 += dt * cam.v; return true; },
    parts(/** @type {any} */ cam, /** @type {any} */ lv) {
      const out = /** @type {any[]} */ ([]), sx = S.W / 2, sy = -S.H * .1; if (!n) { const b = balls[0]; return [{ ball: [b.x, b.y, b.r], hue: COOL, sun: [0, .9, .4, 1], air_: .8, land_: [.16, .4, 0, 0] }]; }
      groups.forEach((/** @type {any} */ g, /** @type {number} */ k) => { const [x, y, r] = seeB(k, cam); if (x + r * 2 < 0 || x - r * 2 > S.W || y - r * 2 > S.H || y + r * 2 < 0) return; const me = lv.on[0] === k ? lv.on[1] : lv.was[0] === k ? lv.was[1] : 0, dim = lerp(1, lerp(S.narrow ? 0 : .28, 1, me), cam.f), h = mix3(tint(g.hue), INK, .06), lit = Math.atan2(sx - x, y - sy) * .85; out.push({ ball: [x, y, r], hue: h, sun: [lit, 1.02, .6 + .18 * me, 1], air_: 1.05, alpha: dim, turn: spin(k, cam), land_: [.34, clamp(r / 420, .22, .6), k * 5.3, 0] }); out.push({ ball: [x, y, r], ...runs[k], turn: spin(k, cam), alpha: dim, size: clamp(.5 + r / 420, .62, 1.15), tinted: .5, on: lv.on[2] >= 0 ? lv.on : [-1, 0, -1, 0], was: [-1, 0, -1, 0] }); }); return out;
    },
  };
}

/* ================= sky ================= */
function sky(/** @type {any} */ S) {
  S.tint = tint; const { groups, of, atlas } = S, { places } = atlas, n = groups.length, figs = groups.map(figure), loc = /** @type {number[][]} */ ([]); let cells = /** @type {{ x: number, y: number, w: number, h: number, tag: number }[]} */ ([]), stars = 0, dust = 0, t0 = 0;
  /** each constellation has a part of the sky to itself, about where it lies on the map */
  function seat() {
    const { W, narrow } = S, top = narrow ? 84 : 92, low = crest() - (narrow ? 62 : 60), side = narrow ? 18 : 70, w = W - side * 2, h = low - top; if (!n) return;
    const xs = groups.map((/** @type {any} */ g) => g.x), ys = groups.map((/** @type {any} */ g) => g.y), x0 = min(...xs), x1 = max(...xs), y0 = min(...ys), y1 = max(...ys), tag = narrow ? 34 : 52, part = n < 2 ? 0 : n < 4 ? .5 : .8;
    const half = (/** @type {any} */ c) => max(c.w, c.tag) + (narrow ? 8 : 24);
    /* as large as they can be with none in another's way */
    for (let u = narrow ? 1 : 1.9; u > .2; u *= .93) {
      cells = groups.map((/** @type {any} */ g, /** @type {number} */ i) => { const m = sqrt(g.places.length), one = m > 1 ? u : 0; return { x: W / 2 + (g.x - (x0 + x1) / 2) / max(1, x1 - x0) * w * part, y: (top + low) / 2 + (g.y - (y0 + y1) / 2) / max(1, y1 - y0) * h * part, w: (30 + 40 * m) * one, h: (14 + 23 * m) * one, tag: S.tags[i].firstElementChild.offsetWidth / 2 }; }); let bad = 0;
      for (let q = 0; q < 260; q++) { bad = 0; for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) { const a = cells[i], b = cells[j], up = a.y < b.y ? a : b, ox = half(a) + half(b) - abs(a.x - b.x), oy = a.h + b.h + tag + (narrow ? 10 : 34) - abs(a.y - b.y); if (ox > 1 && oy > 1) { bad += min(ox, oy); if (ox / w < oy / h * .7) { const f = ox * .27 * (a.x < b.x ? -1 : 1); a.x += f; b.x -= f; } else { const f = oy * .27 * (a === up ? -1 : 1); a.y += f; b.y -= f; } } } for (const c of cells) { c.x = clamp(c.x, side + half(c), W - side - half(c)); c.y = clamp(c.y, top + c.h, low - c.h - tag * .4); } if (!bad) break; }
      if (bad < 4) break;
    }
    groups.forEach((/** @type {any} */ g, /** @type {number} */ c) => g.places.forEach((/** @type {number} */ i, /** @type {number} */ j) => { loc[i] = [cells[c].x + figs[c][j][0] * cells[c].w, cells[c].y + figs[c][j][1] * cells[c].h]; }));
  }
  const crest = () => (S.narrow ? S.H * .635 : min(S.H * .752, S.H - 236)), near = (/** @type {any} */ c) => clamp(min(S.W * (S.narrow ? .36 : .33) / max(1, c.w), S.H * (S.narrow ? .16 : .245) / max(1, c.h)), 1, 5), see = (/** @type {number} */ x, /** @type {number} */ y, /** @type {any} */ c) => [S.W / 2 + (x - c.x) * c.z, c.y0 + (y - c.y) * c.z];
  return {
    dims: true,
    build() {
      seat(); reseed(9); const out = pen(60000), { W, H } = S, d = hypot(W, H);
      /* the dust: thin everywhere, and thick along one band across it, broken as the real one is */
      for (let k = 0; k < 170000 * (S.narrow ? .4 : 1); k++) { const x = (rnd() * 1.5 - .25) * W, y = (rnd() * 1.4 - .3) * H, off = ((y - H * .36) * .9 + (x - W / 2) * .34) / d, band = exp(-off * off * 95), cloud = noise(x / d * 9, y / d * 9, 3), rift = clamp((noise(x / d * 13 + 5, y / d * 13, 8) - .3) * 3, 0, 1); if (rnd() > .035 + .62 * band * cloud * cloud * rift) continue; out.put(x, y, .3, .07 + .2 * band * rnd() + .6 * rnd() ** 14, -1, -1, -1, INK); }
      dust = out.n; places.forEach((/** @type {any} */ _, /** @type {number} */ i) => { const [x, y] = loc[i]; out.put(x, y, 1, 1, of[i], i, -1, S.rgb(i)); }); stars = out.n;
      return out.data;
    },
    view(/** @type {any} */ on) {
      const { W, H, narrow } = S; if (on.k === 'all' || !n) return { x: W / 2, y: H / 2, y0: H / 2, z: 1, f: 0 };
      if (on.k === 'region') { const c = cells[on.i]; return { x: c.x, y: c.y, y0: H * (narrow ? .33 : .395), z: near(c), f: 1 }; }
      const c = cells[of[on.i]], [x, y] = loc[on.i]; return { x, y, y0: H * (narrow ? .34 : .4), z: near(c) * 1.25, f: 1 };
    },
    spot(/** @type {number} */ i, /** @type {any} */ cam) { const [x, y] = see(loc[i][0], loc[i][1], cam), on = S.on(), mine = on.k === 'all' || (on.k === 'region' ? of[i] === on.i : on.i === i || mates(S, on.i).includes(i)); return [x, y, y > crest() - 14 ? 0 : mine ? 1 : on.k === 'place' && of[i] === of[on.i] ? .4 : .12, on.k === 'place' && on.i === i ? 1.7 : .7 + .45 * cam.f]; },
    middle(/** @type {number} */ g, /** @type {any} */ cam) { const c = cells[g], [x, y] = see(c.x, c.y + c.h * max(0, ...figs[g].map((/** @type {number[]} */ p) => p[1])), cam); return [x, y + 30, clamp(1 - cam.f * 2, 0, 1)]; },
    named: (/** @type {any} */ on) => named(S, on), tagged: (/** @type {any} */ on) => on.k === 'all' && n > 1,
    start: () => (S.narrow ? [S.W / 2, S.H * .32, S.W * .32, S.H * .15] : [S.W / 2, S.H * .37, S.W * .29, S.H * .15]), ground: (/** @type {number} */ x, /** @type {number} */ y) => y < crest() - 50,
    drift(/** @type {any} */ cam, /** @type {number} */ dt) { t0 += dt; if (t0 - (cam.last || 0) < 48) return true; cam.last = t0; return true; },
    lines(/** @type {CanvasRenderingContext2D} */ c, /** @type {any} */ cam, /** @type {any} */ lv, /** @type {number} */ upto) {
      const on = S.on(), h = crest() - 14; c.lineWidth = 1; groups.forEach((/** @type {any} */ g, /** @type {number} */ k) => { const me = lv.on[0] === k ? lv.on[1] : 0, away = lv.on[0] >= 0 && lv.on[0] !== k ? 1 - .82 * lv.on[1] : 1, a = (.17 + .2 * me) * away; for (const w of g.ways) { if (w.a >= upto || w.b >= upto) continue; const p = see(loc[w.a][0], loc[w.a][1], cam), q = see(loc[w.b][0], loc[w.b][1], cam); if (p[1] > h || q[1] > h) continue; const dx = q[0] - p[0], dy = q[1] - p[1], d = hypot(dx, dy) || 1, gap = min(d * .3, 8 + 4 * cam.f), hot = on.k === 'place' && (w.a === on.i || w.b === on.i); c.globalAlpha = hot ? .6 : a; c.strokeStyle = g.hue; c.beginPath(); c.moveTo(p[0] + dx / d * gap, p[1] + dy / d * gap); c.lineTo(q[0] - dx / d * gap, q[1] - dy / d * gap); c.stroke(); } }); c.globalAlpha = 1;
    },
    parts(/** @type {any} */ cam, /** @type {any} */ lv) {
      const { W, H, narrow } = S, R = W * (narrow ? 2.4 : 1.25), top = crest(), ball = [W / 2, cam.y0, cam.z], hue = hueAt(S, lv.on, lv.was);
      return [{ ball: [W / 2 + sin(t0 / 60000) * 14, cam.y0, 1 + (cam.z - 1) * .16], cam: [W / 2 + (cam.x - W / 2) * .1, cam.y * .1 + H / 2 * .9].map(v => v / .3), from: 0, count: dust, flat_: 1, size: .62, alpha: 1 - .3 * cam.f, on: [-1, 0, -1, 0], was: [-1, 0, -1, 0] },
        { ball, cam: [cam.x, cam.y], from: dust, count: stars - dust, flat_: 1, soft_: 1, size: 9 + 5 * cam.f, tinted: .85, alpha: .5 },
        { ball: [W / 2, top + R, R], hue, sun: [0, .26 * W / R, places.length ? .72 : .5, 1], air_: 1 }];
    },
  };
}
export const LOOKS = /** @type {Record<string, (S: any) => any>} */ ({ orbit, night, planets, sky });
