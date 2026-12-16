/* ================= the front page's moving drawings: geometry shared by the build and the page =================
   lib/front.js draws each card's finished state with these; the page (src/app/13-landing.js) moves the same
   drawing, so what moves and what rests never disagree. Small on purpose: the page carries it. */

/** A Miura-folded sheet (Miura's fold, as on the Space Flyer Unit's solar array): m × n parallelograms with sides a
    and b at angle gam, folded to angle th (0 flat, π/2 folded flat). After Schenk & Guest (2013): one degree of
    freedom, every face stays flat. Vertex (i, j) of the folded sheet is at
    x = i·S, y = j·L + (i odd ? V : 0), z = (j odd ? H : 0).
    @param {number} m @param {number} n @param {number} th @returns {number[][]} the vertices, (n + 1) per column */
export function miura(m, n, th, a = 1, b = 1, gam = Math.PI / 3) {
  const c = Math.cos(th), s = Math.sin(th), t = Math.tan(gam), k = Math.sqrt(1 + c * c * t * t);
  const H = a * s * Math.sin(gam), S = b * c * t / k, L = a * Math.sqrt(1 - s * s * Math.sin(gam) ** 2), V = b / k;
  /** @type {number[][]} */ const p = [];
  for (let i = 0; i <= m; i++) for (let j = 0; j <= n; j++) p.push([i * S, j * L + (i % 2 ? V : 0), j % 2 ? H : 0]);
  return p;
}

/** A camera in front of a point (on the −y side), turned by an azimuth and raised by an elevation (radians), at a
    distance (a mild perspective), onto a picture of scale k centred at (ox, oy); z is up. Returns the projection and
    the depth of a point (bigger is nearer).
    @param {{ at: number[], az: number, el: number, dist: number, k: number, ox: number, oy: number }} o */
export function camera({ at, az, el, dist, k, ox, oy }) {
  const ca = Math.cos(az), sa = Math.sin(az), ce = Math.cos(el), se = Math.sin(el);
  /** @param {number[]} q @returns {[number, number, number]} */
  const look = q => { const x = q[0] - at[0], y = q[1] - at[1], z = q[2] - at[2]; const u = x * ca - y * sa, w = x * sa + y * ca; return [u, w * se + z * ce, z * se - w * ce]; };
  return {
    /** @param {number[]} q @returns {[number, number]} */
    to: q => { const [u, v, d] = look(q), f = dist / (dist - d); return [ox + u * k * f, oy - v * k * f]; },
    /** @param {number[]} q */
    depth: q => look(q)[2],
  };
}

/** The Origami card's sheet: its size (a phone's has fewer columns, so its faces stay as big), the angles it rests at,
    arrives from and opens to, its one light (the way to it, and how wide it is: a window, not a point), and a camera
    for a wide card and for a phone's, each set so the open sheet fills its card below the title. */
export const FOLD = { m: 18, n: 6, gam: 66 * Math.PI / 180, rest: 44 * Math.PI / 180, shut: 85 * Math.PI / 180, open: 10 * Math.PI / 180, light: [-.76, .14, .63], wide: .1, cams: { w: { W: 745, H: 350, m: 18, az: -.24, el: .86, dist: 40, k: 30.8, ox: 187.8, oy: 152 }, n: { W: 360, H: 344, m: 8, az: -.34, el: .95, dist: 34, k: 35.1, ox: 65.9, oy: 162.3 } } };
/** The sheet folded to th, held by the middle of its left edge so that it opens to the right, as one of FOLD's cameras
    sees it: where a corner (i, j) of it is, and where a point lands in the picture. @param {number} th @param {'w' | 'n'} v */
function foldAt(th, v) {
  const F = FOLD, C = F.cams[v], p = miura(C.m, F.n, th, 1, 1, F.gam), mid = (p[0][1] + p[F.n][1]) / 2;
  const cam = camera({ at: [0, 0, 0], az: C.az, el: C.el, dist: C.dist, k: C.k, ox: C.ox, oy: C.oy });
  const at = (/** @type {number} */ i, /** @type {number} */ j) => { const q = p[i * (F.n + 1) + j]; return [q[0], q[1] - mid, q[2]]; };
  return { m: C.m, n: F.n, at, cam };
}
/** Where the sheet's free corner is, the near one at its right: the corner a reader pulls. @param {number} th
    @param {'w' | 'n'} v */
export const foldHand = (th, v) => { const s = foldAt(th, v); return s.cam.to(s.at(s.m, 0)); };
/** The outline of the sheet folded to th. @param {number} th @param {'w' | 'n'} v */
export function foldRim(th, v) {
  const { m, n, at, cam } = foldAt(th, v), run = (/** @type {number} */ c, /** @type {(k: number) => number[]} */ q) => Array.from({ length: c + 1 }, (_, k) => cam.to(q(k)));
  return [...run(m, i => at(i, 0)), ...run(n, j => at(m, j)), ...run(m, i => at(m - i, n)), ...run(n, j => at(0, n - j))];
}
/** The sheet folded to th, to draw: its faces from back to front (their corners in the picture, round from (i, j), and
    which of the four ways each lies, 0 to 3), and for each the shadow it drops on the table, straight down the light.
    @param {number} th @param {'w' | 'n'} v */
export function foldView(th, v) {
  const { m, n, at, cam } = foldAt(th, v), L = FOLD.light, faces = [];
  const drop = (/** @type {number[]} */ c) => cam.to([c[0] - L[0] / L[2] * c[2], c[1] - L[1] / L[2] * c[2], 0]);
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) {
    const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
    faces.push({ i, j, o: (i % 2) * 2 + (j % 2), q: q.map(cam.to), shade: q.map(drop), z: q.reduce((t, c) => t + cam.depth(c), 0) });
  }
  return faces.sort((x, y) => x.z - y.z);
}
/** The light on the folded paper, worked out rather than drawn. The sheet repeats, so its four ways of lying, each a face
    beside its neighbours, stand for all of it. On every face a grid of N by N points (u along the fold, v from one fold
    to the next) takes three kinds of light, returned point by point, each 0 to 1:
    - the window's, by the face's own angle to it, and by how much of the window it sees past the folds between;
    - the paper's across the valley, as bright as that paper is itself (three bounces): why a face turned from the
      window still glows toward its valley;
    - the room's, where the paper leaves the face open to it. @param {number} th @param {number} N */
export function foldLight(th, N) {
  const c = Math.cos(th), s = Math.sin(th), t = Math.tan(FOLD.gam), k = Math.hypot(1, c * t), H = s * Math.sin(FOLD.gam), S = c * t / k, L = Math.sqrt(1 - H * H), V = 1 / k;
  const [dx, dy, dz] = FOLD.light, W = FOLD.wide;
  /* the whole sheet as one height over the table: a zigzag across, along a zigzag (row: which fold a point is over) */
  const zig = (/** @type {number} */ q) => { const r = q - 2 * Math.floor(q / 2); return r > 1 ? 2 - r : r; }, row = (/** @type {number} */ x, /** @type {number} */ y) => (y - V * zig(x / S)) / L, high = (/** @type {number} */ x, /** @type {number} */ y) => H * zig(row(x, y));
  /* a point on each kind of face, and the way up from it */
  const on = (/** @type {number} */ o, /** @type {number} */ u, /** @type {number} */ v) => [S * ((o >> 1) + u), L * ((o & 1) + v) + V * (o > 1 ? 1 - u : u), H * (o & 1 ? 1 - v : v)];
  const up = [0, 1, 2, 3].map(o => { const a = o > 1 ? -V : V, b = o & 1 ? -H : H, n = [a * b, -S * b, S * L], l = Math.hypot(...n); return n.map(q => q / l); });
  const face = up.map(n => Math.max(0, n[0] * dx + n[1] * dy + n[2] * dz));
  /* the window's light at a point: the way to its middle comes nearest the paper at a ridge or where two columns meet,
     so those are the only places to look, and how near it comes there is how much of the window is hidden */
  const sun = (/** @type {number} */ o, /** @type {number[]} */ [x, y, z]) => {
    let open = face[o] && 1; const end = (H - z) / (dz - W), look = (/** @type {number} */ q) => { if (q > .02) open = Math.min(open, .5 + (z + dz * q - high(x + dx * q, y + dy * q)) / (q * 2 * W)); };
    for (let q = 0, col = Math.ceil(x / S - .001) - 1; open > 0 && q < end; col--) {
      const to = Math.min(end, (col * S - x) / dx), a = row(x + dx * (q + 1e-6), y + dy * (q + 1e-6)), b = row(x + dx * (to - 1e-6), y + dy * (to - 1e-6));
      for (let r = 2 * Math.ceil((Math.min(a, b) - 1) / 2) + 1; r < Math.max(a, b); r += 2) look(q + (to - q) * (r - a) / (b - a));
      look(to); q = to;
    }
    return face[o] * Math.max(0, open);
  };
  /* all round: 4 by 4 places on a face, 48 ways from each, spread about the way up as paper takes in light */
  const M = 4, G = 48, spots = Array.from({ length: 4 * M * M }, (_, q) => { const o = Math.floor(q / M / M), p = on(o, (q % M + .5) / M, (Math.floor(q / M) % M + .5) / M); return { o, p, e: sun(o, p), b: 0, open: 0 }; });
  const ways = Array.from({ length: G }, (_, g) => { const r = Math.sqrt((g + .5) / G), a = g * 2.39996; return [r * Math.cos(a), r * Math.sin(a), Math.sqrt(1 - r * r)]; });
  const meets = spots.map(({ o, p }) => ways.map(([a, b, w]) => {
    const n = up[o], l = Math.hypot(n[2], n[0]), ex = n[2] / l, ez = -n[0] / l, gx = n[0] * w + ex * a + n[1] * ez * b, gy = n[1] * w + (n[2] * ex - n[0] * ez) * b, gz = n[2] * w + ez * a - n[1] * ex * b;
    const far = gz > .06 ? Math.min(3, (H - p[2]) / gz) : 3;
    for (let q = 1; q <= 14; q++) {
      const f = far * q / 14, x = p[0] + gx * f, y = p[1] + gy * f; if (p[2] + gz * f > high(x, y) - .01) continue;
      const X = x / S, Y = row(x, y), at = (/** @type {number} */ q) => Math.min(M - 1, Math.floor((q - Math.floor(q)) * M));
      return ((Math.floor(X) & 1) * 2 + (Math.floor(Y) & 1)) * M * M + at(Y) * M + at(X);
    }
    return -1;
  }));
  spots.forEach((q, n) => { q.open = meets[n].filter(h => h < 0).length / G; });
  for (let bounce = 0; bounce < 3; bounce++) { const was = spots.map(q => (q.e + q.b) * .85); spots.forEach((q, n) => { q.b = meets[n].reduce((e, h) => e + (h < 0 ? 0 : was[h]), 0) / G; }); }
  const out = new Float32Array(12 * N * N);
  for (let o = 0, q = 0; o < 4; o++) for (let b = 0; b < N; b++) for (let a = 0; a < N; a++, q += 3) {
    const u = a / (N - 1), v = b / (N - 1); out[q] = sun(o, on(o, .01 + u * .98, .01 + v * .98));
    /* between those places, evenly */
    const x = Math.min(M - 1, Math.max(0, u * M - .5)), y = Math.min(M - 1, Math.max(0, v * M - .5)), i = Math.min(M - 2, Math.floor(x)), j = Math.min(M - 2, Math.floor(y)), f = x - i, g = y - j, P = [0, 1, M, M + 1].map(n => spots[(o * M + j) * M + i + n]);
    out[q + 1] = (P[0].b * (1 - f) + P[1].b * f) * (1 - g) + (P[2].b * (1 - f) + P[3].b * f) * g; out[q + 2] = (P[0].open * (1 - f) + P[1].open * f) * (1 - g) + (P[2].open * (1 - f) + P[3].open * f) * g;
  }
  return out;
}

/** the convex hull of points in the picture (Andrew's monotone chain) @param {number[][]} pts @returns {number[][]} */
export function hull(pts) {
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), cross = (/** @type {number[]} */ o, /** @type {number[]} */ a, /** @type {number[]} */ b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  /** @type {number[][]} */ const lo = [], up = [];
  for (const q of p) { while (lo.length > 1 && cross(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (const q of p.reverse()) { while (up.length > 1 && cross(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return [...lo.slice(0, -1), ...up.slice(0, -1)];
}

/** The Venus flytrap card's trap (Dionaea muscipula), seen from above and in front: a leaf blade of two lobes hinged on
    a midrib, each opened phi from upright (44° open, 3° shut). Each lobe is cupped; its inner face is red with
    anthocyanin and dotted with the glands that pour out enzymes, all but a band along its rim; long stiff cilia
    fringe the rim, leaning in; and three trigger hairs stand on it in a triangle. Pressed tighter than shut (phi under 3°), it is sealing to digest: the lobes flatten against
    each other and the cilia, crossed like bars while it was only shut, turn outward. Returns, back lobe first, each
    lobe's face (which side shows, and a line across it for its colour to follow), shell, rim band, glands, cilia and
    hairs (each hair's path and tip), and the stalk: a flat, winged leaf that narrows to a neck at the trap.
    seal (0 to 1) is how far it has sealed; by default it follows phi, but a snap that overshoots past 3° is not sealing.
    @param {number} phi @param {{ W: number, H: number, k: number, ox: number, oy: number, az: number, el: number }} C @param {number} [seal] */
export function trapView(phi, C, seal = Math.min(1, Math.max(0, 1 - phi * 60 / Math.PI))) {
  const cam = camera({ at: [0, 0, .35], az: C.az, el: C.el, dist: 30, k: C.k, ox: C.ox, oy: C.oy });
  /* to half a unit (at the card's size a unit is a pixel): smooth at twice the pixels, and the drawing much smaller */
  const r = (/** @type {number} */ q) => Math.round(q * 2) / 2, P = (/** @type {number[]} */ q) => cam.to(q).map(r).join(' ');
  const LH = 1.32, WL = 1.02, CUP = .3 * (1 - .5 * seal);
  /** the rim's distance from the midrib along the lobe, u from −1 (the stalk's end) to 1 (the tip) */
  const rim = (/** @type {number} */ u) => Math.pow(Math.max(0, 1 - u * u), .62) * (1 - .12 * u);
  /** one lobe: s = 1 leans back (away from you), −1 toward you */
  const lobe = (/** @type {number} */ s) => {
    const a = s * phi, w = [0, Math.sin(a), Math.cos(a)], n = [0, s * Math.cos(a), -s * Math.sin(a)];
    /** a point on the lobe: along the midrib u, out toward the rim v (0 to 1), cupped outward */
    const at = (/** @type {number} */ u, /** @type {number} */ v, out = 0) => { const vv = v * rim(u) * WL, c = CUP * v * (1 - v * .6) * (1 - u * u) + out; return [u * LH + w[0] * vv + n[0] * c, w[1] * vv + n[1] * c, w[2] * vv + n[2] * c]; };
    /** a point lifted off the inner face by h, toward the other lobe */
    const up = (/** @type {number[]} */ b, /** @type {number} */ h) => [b[0] - n[0] * h, b[1] - n[1] * h, b[2] - n[2] * h];
    const us = Array.from({ length: 33 }, (_, i) => -1 + i / 16);
    const edge = us.map(u => at(u, 1));
    /* which side faces you: the inside (red) or the outside (green) */
    const mid = at(0, .5), toCam = cam.depth([mid[0] + n[0], mid[1] + n[1], mid[2] + n[2]]) - cam.depth(mid);
    /* once the rims meet (shut, the lobes within a few degrees of upright) the inside is closed away */
    const inside = toCam < 0 && phi > 12 * Math.PI / 180;
    const face = `M${P(at(-1, 0))}${edge.map(q => `L${P(q)}`).join('')}L${P(at(1, 0))}Z`;
    /* its outside: the outline of the whole cupped lobe as you see it, so a bulge shows past the rim */
    const shell = `M${hull(us.flatMap(u => [0, .25, .5, .75, 1].map(v => cam.to(at(u, v))))).map(q => q.map(r).join(' ')).join('L')}Z`;
    /* the rim band, where there are no digestive glands: drawn along the rim */
    const band = `M${edge.map(P).join('L')}`;
    /* the digestive glands, scattered over the rest of the face (the same scatter every time) */
    let glands = '';
    for (let i = 0; i < 46; i++) { const u = -.9 + 1.8 * ((i * .618034 + .31) % 1), v = .1 + .7 * ((i * .754878 + .17) % 1), [x, y] = cam.to(at(u, v)); glands += `M${Math.round(x)} ${Math.round(y)}h0`; }
    /* the cilia: from the rim, carrying the lobe on outward, curving a little in toward the other lobe (out, once
       it seals), fanning toward the ends, longest mid-lobe */
    let teeth = ''; const lean = .25 - .75 * seal;
    for (let i = 0; i <= 17; i++) { const u = -.92 + 1.84 * i / 17, b = at(u, 1), len = .3 + .32 * (1 - u * u), d = [w[0] * .97 - n[0] * lean + u * .2, w[1] * .97 - n[1] * lean, w[2] * .97 - n[2] * lean], m = [b[0] + d[0] * len * .5, b[1] + w[1] * len * .55, b[2] + w[2] * len * .55], e = [b[0] + d[0] * len, b[1] + d[1] * len, b[2] + d[2] * len]; teeth += `M${P(b)}Q${P(m)} ${P(e)}`; }
    /* three trigger hairs in a triangle, each standing toward the other lobe */
    const hairs = [[-.44, .6], [.04, .34], [.46, .6]].map(([u, v]) => { const b = at(u, v), t = up(b, .28); return { d: `M${P(b)}L${P(t)}`, tip: cam.to(t).map(r) }; });
    /* a line across the lobe for its colour to follow: from the midrib to the rim's middle */
    const across = [...cam.to(at(0, 0)), ...cam.to(at(0, 1))].map(r);
    return { face, shell, inside, band, glands, teeth, hairs, across, z: cam.depth(mid) };
  };
  const lobes = [lobe(1), lobe(-1)].sort((p, q) => p.z - q.z);
  /* the stalk: a short neck from the hinge's end, then the flat leaf, broad at once and narrowing as it runs off,
     far enough to leave the card at its widest (a tablet centres the drawing in a wide card) */
  const st = [[-LH - .04, 0, 0], [-LH - .2, -.08, -.03], [-LH - .55, -.27, -.09], [-LH - 1.05, -.54, -.15], [-LH - 1.7, -.88, -.2], [-LH - 2.8, -1.45, -.28], [-LH - 4.6, -2.38, -.36]];
  const half = [.03, .1, .25, .27, .22, .16, .1];
  const wing = (/** @type {number} */ side) => st.map((q, i) => [q[0] - side * half[i] * .46, q[1] + side * half[i] * .89, q[2]]);
  const stalk = `M${wing(1).map(P).join('L')}L${wing(-1).reverse().map(P).join('L')}Z`, vein = `M${st.map(P).join('L')}`;
  return { lobes, stalk, vein, hinge: `M${P([-LH, 0, 0])}L${P([LH, 0, 0])}` };
}
/** The flytrap card's camera and its trap's two openings: waiting open, and snapped shut. */
export const TRAP = { W: 365, H: 350, k: 88, ox: 200, oy: 168, az: -.2, el: 1.1, open: 44 * Math.PI / 180, shut: 3 * Math.PI / 180 };

/** The Magnets card: a bar magnet in a 365 × 350 picture, its poles as two charges just inside its ends, and the iron
    filings round it, placed the same way every time. Each filing: where it lies, how long and heavy it is, and the
    small scatter it keeps where the field is weak. */
export const BAR = { W: 365, H: 350, cx: 182.5, cy: 196, len: 128, h: 32, q: 54 };
/** the field at (x, y) from the bar, and from a pole at the pointer if there is one (p: [x, y, strength])
    @param {number} x @param {number} y @param {number[] | null} p @returns {[number, number]} */
export function barField(x, y, p = null) {
  let bx = 0, by = 0;
  for (const [qx, s] of [[BAR.cx + BAR.q, 1], [BAR.cx - BAR.q, -1]]) { const dx = x - qx, dy = y - BAR.cy, r3 = Math.pow(dx * dx + dy * dy + 40, 1.5); bx += s * dx / r3; by += s * dy / r3; }
  if (p && p[2]) { const dx = x - p[0], dy = y - p[1], r3 = Math.pow(dx * dx + dy * dy + 60, 1.5); bx -= p[2] * dx / r3; by -= p[2] * dy / r3; }
  return [bx, by];
}
/** The filings, as iron settles: in chains along the field's lines, traced out from each pole, a few loose ones between,
    thinning away from the bar. @returns {{ x: number, y: number, len: number, w: number, a: number, jit: number }[]} */
export function filings() {
  let seed = 23; const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  /** @type {{ x: number, y: number, len: number, w: number, a: number, jit: number }[]} */ const out = [];
  const clear = (/** @type {number} */ x, /** @type {number} */ y) => (Math.abs(x - BAR.cx) < BAR.len / 2 + 4 && Math.abs(y - BAR.cy) < BAR.h / 2 + 4) || (x < 176 && y < 70) || (x > BAR.W - 46 && y < 46);
  const strength = (/** @type {number} */ x, /** @type {number} */ y) => { const [bx, by] = barField(x, y); return Math.hypot(bx, by) * 2500; };
  const add = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ len) => { if (clear(x, y)) return; const b = strength(x, y); out.push({ x, y, len, w: rnd() < .2 ? 1.5 : 1.1, a: b > 1.2 ? 2 : b > .35 ? 1 : 0, jit: (rnd() - .5) * 1.2 / (1 + b * 4) }); };
  /* chains: a line traced from each pole, iron laid along it in short pieces with gaps */
  for (const [px, dir] of [[BAR.cx + BAR.q, 1], [BAR.cx - BAR.q, -1]]) {
    for (let i = 0; i < 46; i++) {
      /* from a ring round the pole, wherever it is clear of the bar */
      const t = (i + rnd() * .6) / 46 * 2 * Math.PI; let x = px + Math.cos(t) * 26, y = BAR.cy + Math.sin(t) * 26;
      if (Math.abs(x - BAR.cx) < BAR.len / 2 + 3 && Math.abs(y - BAR.cy) < BAR.h / 2 + 3) continue;
      let gap = rnd() * 4, run = 0, travelled = 0;
      for (let n = 0; n < 900; n++) {
        const [bx, by] = barField(x, y), m = Math.hypot(bx, by) || 1, sx = dir * bx / m * 1.5, sy = dir * by / m * 1.5;
        const [cx2, cy2] = barField(x + sx / 2, y + sy / 2), m2 = Math.hypot(cx2, cy2) || 1;
        x += dir * cx2 / m2 * 1.5; y += dir * cy2 / m2 * 1.5; travelled += 1.5;
        if (x < -10 || y < -10 || x > BAR.W + 10 || y > BAR.H + 10 || (Math.abs(x - BAR.cx) < BAR.len / 2 && Math.abs(y - BAR.cy) < BAR.h / 2)) break;
        /* far out the lines spread apart, so the chain thins: pieces get rarer with distance */
        run += 1.5; if (run < gap) continue;
        const len = 3.4 + rnd() * 3.4, far = Math.hypot(x - BAR.cx, (y - BAR.cy) * 1.3);
        if (rnd() < Math.min(.8, far / 460)) { gap = run + len + 2 + rnd() * 4; continue; }
        add(x + (rnd() - .5) * 1.6, y + (rnd() - .5) * 1.6, len); gap = run + len + 1.8 + rnd() * 3.6;
      }
    }
  }
  /* and some lying loose between the chains */
  for (let i = 0; i < 260; i++) { const x = rnd() * BAR.W, y = rnd() * BAR.H; if (rnd() < .55 + .45 * Math.min(1, Math.pow(strength(x, y), .7))) add(x, y, 2.8 + rnd() * 3); }
  return out;
}
