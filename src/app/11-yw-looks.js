/* ================= the looks of Your world, to compare (trial) =================
   Each is the first view of 11-yw.js drawn another way, from the same points of light (11-yw-gl.js):
   globe: one planet to hold. You arrive at its horizon, draw back until all of it is before you, and go down to a field of it;
   orbit: the horizon alone, with one region at a time coming over it;
   night: the whole planet from space, lit where you've read.
   A look says where its camera is for what is chosen (`view`), where a topic (`spot`) or a region's name (`middle`) then is, and
   what to draw (`parts`, `lines`). Planets and Sky were two more (c. 7c1ac98). */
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

/* ================= globe =================
   The ten fields (11-yw-fields.js) stand about its waist, always in the same places. The camera is where the planet is turned to (`yaw`,
   `pitch`), how big it is and where its top is; `q` is how far you have drawn back: 0 at the horizon, 1 with all of it in view. */
function globe(/** @type {any} */ S) {
  S.tint = tint; const { groups, of, atlas } = S, { places } = atlas, n = groups.length, STEP = PI * 2 / n, IN = .47, DOWN = PI / 2 - IN, figs = groups.map((/** @type {any} */ g) => (g.places.length ? figure(g) : []));
  /* one north of the waist, the next south; and the way round goes by the middle of each */ const NORTH = .17, lon = (/** @type {number} */ g) => g * STEP, lat = (/** @type {number} */ g) => (g % 2 ? -NORTH : NORTH), way = (/** @type {number} */ yaw) => cos(yaw * n / 2) * NORTH, point = (/** @type {number} */ l, /** @type {number} */ f, r = 1) => [sin(l) * cos(f) * r, -sin(f) * r, cos(l) * cos(f) * r], ground = (/** @type {number} */ l, /** @type {number} */ f) => point(l, f);
  const wrap = (/** @type {number} */ a) => mod(a + PI, PI * 2) - PI, near = (/** @type {number} */ l, /** @type {any} */ cam) => (cam ? cam.yaw + wrap(l - cam.yaw) : l), step = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  /** where each topic is, in longitude and latitude, and as a direction @type {number[][]} */ let at = [], /** @type {number[][]} */ dir = [];
  const seat = () => groups.forEach((/** @type {any} */ g, /** @type {number} */ k) => g.places.forEach((/** @type {number} */ i, /** @type {number} */ j) => { const [x, y] = figs[k][j], many = min(1, .42 + g.places.length * .075); at[i] = S.narrow ? [lon(k) + x * .155 * max(.8, many), lat(k) - y * .23 * many] : [lon(k) + x * .29 * many, lat(k) - y * .23 * many]; dir[i] = point(at[i][0], at[i][1]); }));
  const south = (/** @type {number} */ k) => (groups[k].places.length ? min(...groups[k].places.map((/** @type {number} */ i) => at[i][1])) : lat(k)); /** @type {number[]} */ let foot = [];
  /* somewhere to start in each field that is dark */
  S.seeds = groups.flatMap((/** @type {any} */ g, /** @type {number} */ k) => (g.places.length ? [] : g.first.slice(0, 3).map((/** @type {any} */ u, /** @type {number} */ m) => ({ g: k, n: m, u, dir: point(lon(k) + [0, -.13, .12][m], lat(k) + [0, .11, -.1][m]) }))));
  let runs = /** @type {{ from: number, count: number }[]} */ ([]), land = 0, over = { from: 0, count: 0 }, vel = 0, spin = 1, held_ = false;
  const late = places.reduce((/** @type {number} */ b, /** @type {any} */ p, /** @type {number} */ i) => (p.last > (places[b]?.last ?? -1) ? i : b), 0), home = places.length ? lon(of[late]) : 0;
  /* one turn of the matrix a frame */
  let key = '', T = /** @type {number[]} */ ([]); const turned = (/** @type {any} */ c) => { const k = `${c.yaw},${c.pitch},${c.roll}`; if (k !== key) { key = k; T = facing(c.yaw, c.pitch); if (c.roll) { const a = cos(c.roll), b = sin(c.roll); T = [0, 3, 6].flatMap(i => [T[i] * a - T[i + 1] * b, T[i] * b + T[i + 1] * a, T[i + 2]]); } } return T; }, mid = (/** @type {any} */ c) => [S.W / 2, c.top + c.R], see = (/** @type {number[]} */ d, /** @type {any} */ c) => { const v = through(turned(c), d), [x, y] = mid(c); return [x + v[0] * c.R, y + v[1] * c.R, v[2], v[0], v[1]]; };
  /** the camera for all of it, so far drawn back */
  function all(/** @type {any} */ c) {
    const { W, H, narrow } = S, e = c.q * c.q * (3 - 2 * c.q), high = clamp(H * .218, 188, 260), R1 = narrow ? min(W * .44, H * .25) : min((H - high - 104) / 2, W * .3), room = narrow ? max(H * .24, H * .525 - R1) : high, R0 = W * (narrow ? 1.5 : .54);
    c.R = exp(lerp(Math.log(R0), Math.log(R1), e)); c.top = lerp(H * (narrow ? .43 : H < 800 ? .475 : .455), room, e); c.pitch = lerp(way(c.yaw) * .86 - DOWN + (narrow ? .06 : 0), .02, e) + c.nod; c.roll = .3 * e; return c;
  }
  const edge = (/** @type {number} */ x) => clamp((min(x, S.W - x) - (S.narrow ? 46 : 80)) / 60, 0, 1);
  return {
    dims: true, off: 20, free: true, every: true,
    build() {
      at = []; dir = []; seat(); foot = groups.map((/** @type {any} */ _, /** @type {number} */ k) => south(k)); reseed(7); const out = pen(140000), small = S.narrow ? .5 : 1;
      /* its ground: lights strung thinly over all of it, and more about its waist, where you come close */
      for (let k = 0; k < 210000 * small; k++) { const f = k % 5 < 2 ? Math.asin(rnd() * 2 - 1) : bell() * .5, p = point(rnd() * PI * 2, f), big = web(p[0], p[1], p[2], 11, 8), fine = web(p[0], p[1], p[2], 31, 6), where = clamp((noise(p[0] * 2.9 + 9, p[1] * 2.9 + 4, p[2] * 2.9) - .37) * 3.6, 0, 1); if (rnd() > where * (.045 + .75 * big + .4 * fine * (.3 + big))) continue; out.put(p[0], p[1], p[2], .1 + .2 * big * rnd() + .2 * rnd() ** 8, -1, -1, -1, INK); }
      land = out.n; runs = groups.map((/** @type {any} */ g, /** @type {number} */ k) => {
        const from = out.n; g.places.forEach((/** @type {number} */ i) => { const [u, t] = at[i]; town(out, ground, u, t, .062, 1400 * small, k, i, S.rgb(i)); town(out, ground, u, t, .15, 640 * small, k, i, S.rgb(i), .5); });
        for (const w of g.ways) if (w.true_) road(out, ground, at[w.a], at[w.b], 320 * small, k, w.a, w.b, S.rgb(w.a), S.rgb(w.b), .1, .0016); return { from, count: out.n - from };
      });
      /* and where a page led from one field into another, a stream of light over the ground between */
      const from = out.n, ties = atlas.ties.filter((/** @type {any} */ t) => (t.link || t.went) && of[t.a] !== of[t.b]).sort((/** @type {any} */ a, /** @type {any} */ b) => b.w - a.w).slice(0, 48);
      for (const { a, b } of ties) {
        const p = dir[a], q = dir[b], w = Math.acos(clamp(p[0] * q[0] + p[1] * q[1] + p[2] * q[2], -1, 1)); if (w < .02) continue; /* one that goes most of the way round keeps to the ground between, over the north */ const long = w > 2.3, l0 = at[a][0], dl = wrap(at[b][0] - l0); const m = Math.round((90 + 190 * w) * small), up = .012 + .075 * w, cut = sin(w);
        for (let k = 0; k < m; k++) { const t = (k + rnd()) / m; if (long) { const f = point(l0 + dl * t, lerp(at[a][1], at[b][1], t) + sin(PI * t) * .75, 1 + up * 4 * t * (1 - t)); out.put(f[0], f[1], f[2], .14 + .26 * abs(2 * t - 1) ** 4 + .12 * rnd(), -1, a, b, t < .5 ? S.rgb(a) : S.rgb(b)); continue; } const x = sin((1 - t) * w) / cut, y = sin(t * w) / cut, r = 1 + up * 4 * t * (1 - t) + bell() * .0012, end = abs(2 * t - 1); out.put((p[0] * x + q[0] * y) * r + bell() * .0009, (p[1] * x + q[1] * y) * r + bell() * .0009, (p[2] * x + q[2] * y) * r, .14 + .26 * end ** 4 + .12 * rnd(), -1, a, b, t < .5 ? S.rgb(a) : S.rgb(b)); }
      }
      over = { from, count: out.n - from }; return out.data;
    },
    view(/** @type {any} */ on, /** @type {any} */ cam) {
      const { W, H, narrow } = S, wide = narrow ? 2.6 : 1; if (on.k === 'all') return all({ yaw: cam ? cam.yaw : home, nod: 0, q: S.scroll, f: 0, R: 0, top: 0, pitch: 0, roll: 0 });
      const t = narrow ? .53 : IN; if (on.k === 'region') return { yaw: near(lon(on.i), cam), pitch: lat(on.i) - PI / 2 + t, roll: 0, R: W * 1.08 * wide, top: H * .42, nod: 0, q: 0, f: 1 };
      const R = W * 1.5 * wide, y = H * .66; return { yaw: near(at[on.i][0], cam), pitch: at[on.i][1] - PI / 2 + t, roll: 0, R, top: clamp(y - R * (1 - cos(t)), max(H * .39, S.narrow ? 0 : 308), H * .52), nod: 0, q: 0, f: 1 };
    },
    /* from far off, it comes at you evenly */
    along(/** @type {any} */ c, /** @type {any} */ fly, /** @type {number} */ e) { c.R = exp(lerp(Math.log(fly.from.R), Math.log(fly.to.R), e)); return c; },
    ms: (/** @type {any} */ a, /** @type {any} */ b) => 1000 + min(3.2, abs(b.yaw - a.yaw)) * 330 + abs(a.q - b.q) * 350,
    spot(/** @type {number} */ i, /** @type {any} */ cam) { const [x, y, z] = see(dir[i], cam), on = S.on(), mine = on.k !== 'place' || on.i === i || mates(S, on.i).includes(i); return [x, y, step(.03, .22, z) * (mine ? on.k === 'region' && of[i] !== on.i ? .5 : .95 : .35), on.k === 'place' && on.i === i ? 1.7 : on.k === 'region' ? 1.15 : lerp(.8, .55, cam.q)]; },
    seed(/** @type {any} */ o, /** @type {any} */ cam) { const [x, y, z] = see(o.dir, cam), on = S.on(); return [x, y, on.k === 'all' && !o.n ? step(.12, .4, z) : on.k === 'region' && on.i === o.g ? 1 : 0]; },
    /** a field's name: on the horizon over it, and as you draw back, on its own ground */
    middle(/** @type {number} */ g, /** @type {any} */ cam) {
      const v = see(point(lon(g), lat(g)), cam), a = Math.atan2(v[3], -v[4]), [cx, cy] = mid(cam), k = cam.R + (S.narrow ? 40 : 56), hx = cx + sin(a) * k, hy = cy - cos(a) * k, w = see(point(lon(g), foot[g]), cam), e = step(.12, .8, cam.q);
      w[1] += S.narrow ? 23 : 27; return [lerp(hx, w[0], e), lerp(hy, w[1], e), clamp((S.H - (S.narrow ? 190 : 112) - lerp(hy, w[1], e)) / 24, 0, 1) * (1 - cam.f) * lerp(abs(a) < 1.2 && v[2] > 0 ? edge(hx) : 0, step(.25, .6, w[2]), e)];
    },
    named(/** @type {any} */ on) { if (on.k !== 'all') return on.k === 'region' ? [...groups[on.i].places].sort((a, b) => places[b].deg - places[a].deg) : mates(S, on.i); return places.map((/** @type {any} */ _, /** @type {number} */ i) => i).sort((/** @type {number} */ a, /** @type {number} */ b) => places[b].deg - places[a].deg); },
    most: (/** @type {any} */ on, /** @type {any} */ cam) => (on.k !== 'all' ? 18 : places.length < 13 ? 12 : S.narrow ? 4 : cam.q > .5 ? 7 : 9),
    tagged: (/** @type {any} */ on) => on.k === 'all', start: () => [0, 0, 0, 0], ground: (/** @type {number} */ x, /** @type {number} */ y, /** @type {any} */ cam) => { const [a, b] = mid(cam); return hypot(x - a, y - b) < cam.R - 34; },
    front: (/** @type {any} */ cam) => mod(Math.round(cam.yaw / STEP), n),
    /** the field under a point, if one is */
    under(/** @type {number} */ x, /** @type {number} */ y, /** @type {any} */ cam) { let best = -1, far = .4; for (let g = 0; g < n; g++) { const v = see(point(lon(g), lat(g)), cam); if (v[2] < .1) continue; const d = hypot(x - v[0], (y - v[1]) / max(.45, v[2])) / cam.R; if (d < far) { far = d; best = g; } } return best; },
    drift(/** @type {any} */ cam, /** @type {number} */ dt, /** @type {any} */ on, /** @type {boolean} */ held, /** @type {boolean} */ holding) {
      if (on.k !== 'all') { vel = 0; return false; } const was = cam.q; cam.q = S.still || abs(S.scroll - cam.q) < .0006 ? S.scroll : lerp(cam.q, S.scroll, 1 - exp(-dt / 95));
      if (!holding && !S.still) { cam.yaw += vel * dt; vel *= exp(-dt / 620); if (abs(vel) < 2e-6) vel = 0; spin = lerp(spin, held ? 0 : 1, 1 - exp(-dt / 500)); cam.yaw += dt * .0000136 * spin; cam.nod *= exp(-dt / (cam.q < .4 ? 900 : 5000)); } held_ = holding; all(cam); return !S.still || cam.q !== was;
    },
    /** how fast it goes round, past which its names can't be read */
    get rush() { return held_ || abs(vel) > .00022; },
    pull(/** @type {any} */ cam, /** @type {any} */ from, /** @type {number} */ dx, /** @type {number} */ dy, /** @type {number} */ v) { const r = cam.roll || 0; [dx, dy] = [dx * cos(r) + dy * sin(r), dy * cos(r) - dx * sin(r)]; cam.yaw = from.yaw - dx / cam.R; vel = clamp(-v / cam.R, -.006, .006); const up = dy / cam.R; if (S.on().k === 'all') { cam.nod = S.narrow ? 0 : clamp(from.nod + up, lerp(-.12, -.8, cam.q), lerp(.3, .8, cam.q)); all(cam); } },
    turnBy(/** @type {any} */ cam, /** @type {number} */ dx) { cam.yaw += dx / cam.R; vel = 0; },
    let(/** @type {any} */ cam) { return mod(Math.round((cam.yaw + clamp(vel * 260, -STEP, STEP)) / STEP), n); },
    lines(/** @type {CanvasRenderingContext2D} */ c, /** @type {any} */ cam) {
      const [x, y] = mid(cam); /* where there is no light to draw with, its edge alone */ if (S.bare) { c.globalAlpha = .5; c.strokeStyle = '#ECECEE'; c.lineWidth = 1; c.beginPath(); c.arc(x, y, cam.R, 0, PI * 2); c.stroke(); c.globalAlpha = 1; }
      const a = (1 - cam.f) * clamp(1 - cam.q * 3.2, 0, 1); if (a < .02) return;
      groups.forEach((/** @type {any} */ g, /** @type {number} */ k) => { const v = see(point(lon(k), lat(k)), cam), r = Math.atan2(v[3], -v[4]), s = sin(r), o = cos(r), e = edge(x + s * (cam.R + 56)) * a * (g.places.length ? 1 : .4); if (abs(r) > 1.2 || v[2] < 0 || !e) return; const f = cam.R - 30, t = cam.R + (S.narrow ? 12 : 16), l = c.createLinearGradient(x + s * t, y - o * t, x + s * f, y - o * f); l.addColorStop(0, 'rgba(236,236,238,.5)'); l.addColorStop(1, 'rgba(236,236,238,0)'); c.globalAlpha = e; c.strokeStyle = l; c.lineWidth = 1; c.beginPath(); c.moveTo(x + s * t, y - o * t); c.lineTo(x + s * f, y - o * f); c.stroke(); }); c.globalAlpha = 1;
    },
    parts(/** @type {any} */ cam, /** @type {any} */ lv) {
      const [x, y] = mid(cam), ball = [x, y, cam.R], hue = S.on().k === 'place' ? mix3(hueAt(S, lv.on, lv.was), S.rgb(S.on().i), lv.on[3]) : hueAt(S, lv.on, lv.was), read = places.length, e = cam.q * cam.q * (3 - 2 * cam.q), turn = turned(cam), wide = (S.narrow ? .3 : .21) * S.W / cam.R + .02;
      const out = [{ ball, hue, sun: [lerp(0, -.62, e), lerp(wide, .95, e), lerp(read ? .82 + .12 * cam.f : .5, read ? .74 : .5, e), clamp(cam.q * 4, 0, 1)], air_: lerp(1, .82, e), turn, land_: [lerp(read ? .3 : .22, read ? .26 : .22, e), .84, 0, 0] }, { ball, from: 0, count: land, turn, alpha: lerp(.8, .5, e), on: [-1, 0, -1, 0], was: [-1, 0, -1, 0], size: lerp(.82, .72, e) }];
      if (over.count) out.push(/** @type {any} */ ({ ball, ...over, turn, size: lerp(.85, .72, e), tinted: .55, alpha: lerp(.9, 1.15, e) }));
      groups.forEach((/** @type {any} */ g, /** @type {number} */ k) => { if (g.places.length && see(point(lon(k), lat(k)), cam)[2] > -.35) out.push(/** @type {any} */ ({ ball, ...runs[k], turn, size: lerp(.95 + .2 * cam.f, .8, e), alpha: lerp(1, .8, e), tinted: lerp(.42, .55, e) })); }); return out;
    },
  };
}

export const LOOKS = /** @type {Record<string, (S: any) => any>} */ ({ globe, orbit, night });
