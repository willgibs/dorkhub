/* ================= Your world, drawn =================
   The front page's globe seen from close by: the same scattered points of light, gathered into land. The points are fixed
   to the ground and come in levels, each four times finer than the last, so going closer brings up new ones between those
   already there and nothing jumps. One light stands above and to the left, so the land has its slopes and the shore is
   where it is brightest; around each place its own lights crowd, and the ways you went are roads of them. It is all in the
   page's ink. Colour is a topic's kind: at its point, and on the ground around whatever is lit.
   Everything here draws one map's state (M, made in 11-map.js) and keeps nothing but its points. */
import { heightAt, reachOf } from '../shared/atlas.js';
import { KIND_HEX, kindOf } from './01-data.js';
import { isDark } from './02-util.js';

const TOP = 128, TILE = 8, TAU = 6.283185307179586, FONT = 'Inter, system-ui, sans-serif';
export const clamp01 = (/** @type {number} */ v) => Math.max(0, Math.min(1, v));
export const smooth = (/** @type {number} */ v) => { const s = clamp01(v); return s * s * (3 - 2 * s); };
/** a number from 0 to 1 that is always the same for the same three @param {number} a @param {number} b @param {number} c */
const hash = (a, b, c) => { let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ Math.imul(c, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const bell = (/** @type {number} */ a, /** @type {number} */ b) => (hash(a, b, 1) + hash(a, b, 2) + hash(a, b, 3) - 1.5) * 1.4;
/** the page's own colours, or the night's in either theme @param {boolean} [night] */
export function coloursOf(night = false) {
  if (night) return { dark: true, ink: '#ECECEE', base: '#000', kinds: KIND_HEX.dark };
  const cs = getComputedStyle(document.documentElement), dark = isDark(); return { dark, ink: cs.getPropertyValue('--ink').trim(), base: getComputedStyle(document.body).backgroundColor, kinds: dark ? KIND_HEX.dark : KIND_HEX.light };
}
/** the colour a topic is lit in @param {any} M @param {{ kind: string }} p */
export const hueOf = (M, p) => M.colors.kinds[kindOf(p.kind) || 'concept'];

/* ---------- the points ----------
   At each level a square of ground has one point, somewhere in it. The next level cuts it in four: the quarter that holds
   the point keeps it, and the others get their own. */
/** the point of a square @param {number} L @param {number} i @param {number} j @param {number[]} out x, y, and the level it came in at */
function pointOf(L, i, j, out) {
  let x = 0, y = 0, since = 0;
  for (let l = 0; l <= L; l++) {
    const s = TOP / 2 ** l, ci = i >> (L - l), cj = j >> (L - l);
    if (l && Math.floor(x / s) === ci && Math.floor(y / s) === cj) continue;
    x = (ci + .04 + .92 * hash(ci, cj, l * 2 + 1)) * s; y = (cj + .04 + .92 * hash(ci, cj, l * 2 + 2)) * s; since = l;
  }
  out[0] = x; out[1] = y; out[2] = since;
}
const PER = 10;
/** a tile of points at one level: x, y, how bright at rest, whether it is new at this level, then the three places it is
    nearest and how far it is from each @param {any} M @param {number} L @param {number} ti @param {number} tj @returns {Float32Array} */
function tileOf(M, L, ti, tj) {
  const id = `${L},${ti},${tj}`; const kept = M.tiles.get(id); if (kept) return kept; const g = M.ground, { places } = M.atlas;
  const out = new Float32Array(TILE * TILE * PER), p = [0, 0, 0]; let n = 0;
  for (let j = 0; j < TILE; j++) for (let i = 0; i < TILE; i++) {
    const ci = ti * TILE + i, cj = tj * TILE + j; pointOf(L, ci, cj, p); const [x, y] = p, e = heightAt(g, x, y); if (e <= -.42) continue; const r = hash(ci, cj, 77), q = hash(ci, cj, 78); let a = 0;
    /* the sea: a few faint points that give out from the shore */
    if (e <= 0) { const near = Math.exp(e * 9); if (q < .1 + .7 * near) a = .03 + .17 * near * r; }
    else {
      const sx = heightAt(g, x + 5, y) - e, sy = heightAt(g, x, y + 5) - e, sun = (sx * .55 + sy * .84) * 7, shore = Math.exp(-e * 13);
      a = .1 + .2 * r + Math.max(-.12, Math.min(.5, sun)) * (.45 + .55 * r) + shore * (.1 + .3 * r); if (q > .8 + shore) a *= .5;
    }
    if (a < .03) continue; const at = (Math.min(g.h - 1, Math.max(0, Math.round((y - g.y0) / g.cell + r - .5))) * g.w + Math.min(g.w - 1, Math.max(0, Math.round((x - g.x0) / g.cell + q - .5)))) * 3;
    out[n++] = x; out[n++] = y; out[n++] = Math.min(1, a); out[n++] = p[2] === L ? 1 : 0; for (let k = 0; k < 3; k++) { const o = g.whose[at + k]; out[n++] = o; out[n++] = o < 0 ? 9 : reachOf(places[o], x, y); }
  }
  const t = out.slice(0, n); if (M.tiles.size > 5000) M.tiles.clear(); M.tiles.set(id, t); return t;
}
/** a road's points between two places: along a slight bend, most of them on it and a few beside it
    @param {{ x: number, y: number }} p @param {{ x: number, y: number }} q @param {number} seed */
export function roadOf(p, q, seed) {
  const d = Math.hypot(q.x - p.x, q.y - p.y), n = Math.max(2, Math.round(d / 2.6)), out = new Float32Array(n * 3), bend = (hash(seed, n, 5) - .5) * .34, nx = -(q.y - p.y) * bend, ny = (q.x - p.x) * bend;
  for (let k = 0; k < n; k++) { const s = (k + hash(seed, k, 4)) / n, b = 2 * s * (1 - s), off = hash(seed, k, 6) < .16 ? 4 : .7; out[k * 3] = p.x + (q.x - p.x) * s + nx * b + bell(seed, k) * off; out[k * 3 + 1] = p.y + (q.y - p.y) * s + ny * b + bell(k, seed) * off; out[k * 3 + 2] = .12 + .34 * hash(seed, k, 7) ** 2; }
  return out;
}
/** the lights crowded at each place, and along each road: made once for a layout @param {any} atlas */
export function lightsOf({ places, ties }) {
  const homes = places.map((/** @type {any} */ p, /** @type {number} */ i) => { const n = 30 + Math.min(p.deg, 10) * 6, out = new Float32Array(n * 3); for (let k = 0; k < n; k++) { const s = 4 + 18 * hash(i, k, 9) ** 1.5; out[k * 3] = bell(i, k * 2) * s; out[k * 3 + 1] = bell(i, k * 2 + 1) * s; out[k * 3 + 2] = (.25 + .6 * hash(i, k, 8) ** 2) * (1 - s / 34); } return out; });
  return { homes, roads: ties.map((/** @type {any} */ t, /** @type {number} */ i) => roadOf(places[t.a], places[t.b], i + 1)) };
}

/* ---------- names ---------- */
const meet = (/** @type {number[]} */ a, /** @type {number[]} */ b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
const spaced = (/** @type {any} */ c, /** @type {string} */ v) => { if ('letterSpacing' in c) c.letterSpacing = v; };
const short = (/** @type {string} */ t) => (t.length > 34 ? `${t.slice(0, 32).trim()}…` : t);
/** Where every name goes this frame: a region's wide over its land, as an atlas sets one, then each place's beside its
    point, where there is room, what is lit first. @param {any} c @param {any} M */
function namesOf(c, M) {
  const { atlas, w, h, v } = M; const { places, regions } = atlas, k = M.cam.k, X = M.X, Y = M.Y, scale = M.scale || 1, small = w / scale < 560;
  /** @type {any[]} */ const out = []; const at = places.map((/** @type {any} */ p) => [X(p.x), Y(p.y)]);
  /** @type {number[][]} */ const taken = places.map((/** @type {any} */ _, /** @type {number} */ i) => (v.place[i] < .05 ? [0, 0, 0, 0] : [at[i][0] - 5 * scale, at[i][1] - 5 * scale, at[i][0] + 5 * scale, at[i][1] + 5 * scale]));
  const shore = [...M.shore.values()].filter(s => s.ink > .02).map(s => ({ s, x: X(s.x), y: Y(s.y) })); for (const o of shore) taken.push([o.x - 6 * scale, o.y - 6 * scale, o.x + 6 * scale, o.y + 6 * scale]);
  const { l, t, r, b } = M.room; const free = (/** @type {number[]} */ q, own = -1) => q[0] > l + 4 && q[2] < w - r - 4 && q[1] > t && q[3] < h - b && !taken.some((o, i) => i !== own && meet(o, q));
  const size = (small ? 11.5 : 12.5) * scale, lead = M.lead;
  /** whether a region's name put here would be read as its own: nearer to its places than to any other's @param {number} x @param {number} y @param {number} i */
  const onOwn = (x, y, i) => { let best = -1, d = Infinity; for (let n = 0; n < at.length; n++) { const e = ((at[n][0] - x) / 1.6) ** 2 + (at[n][1] - y) ** 2; if (e < d) { d = e; best = n; } } return places[best]?.region === i; };
  const beside = (/** @type {string} */ id, /** @type {string} */ text, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ fs, /** @type {number} */ own, /** @type {boolean} */ must) => {
    const tw = c.measureText(text).width, g = 10 * scale, hh = fs * .74, dy = 17 * scale; const spots = [[x + g, y, 0], [x - g - tw, y, 1], [x - tw / 2, y + dy, 2], [x - tw / 2, y - dy, 3]], was = spots[M.sides.get(id) ?? 0];
    /* it stays on the side it was on while there is room there, so nothing jumps about as the view moves */
    const s = [was, ...spots].find(([sx, sy]) => free([sx - 3, sy - hh, sx + tw + 3, sy + hh], own)) || (must ? spots.find(([sx]) => sx > l + 4 && sx + tw < w - r - 4) || spots[0] : null); if (!s) return null;
    const q = [s[0] - 3, s[1] - hh, s[0] + tw + 3, s[1] + hh]; taken.push(q); M.sides.set(id, s[2]); return { id, text, x: s[0], y: s[1], fs, b: q };
  };
  const place = (/** @type {number} */ i) => {
    const p = places[i], [x, y] = at[i], lit = v.lit[i]; if (x < -40 || y < -20 || x > w + 40 || y > h + 20 || v.place[i] < .4) return; const bold = lit > .5 || p.cur;
    c.font = `${bold ? 600 : 500} ${size}px ${FONT}`; const n = beside(p.key, short(p.title), x, y, size, i, i === lead); /* what has stepped back keeps its point and lets go of its name */ if (n) out.push({ ...n, place: i, a: v.place[i] * smooth((v.place[i] - .4) / .25) * smooth(v.up[i] * 2 - .6) * (bold ? 1 : .84), bold });
  };
  /* a small map, or a very big world from far off, names its regions and leaves the places to be gone closer to */
  const few = M.few || (places.length > 90 && k / scale < .52);
  /* what is pointed at or chosen is named before anything else */
  if (lead >= 0) place(lead);
  for (const o of shore) if (o.s.key === M.leadShore) { c.font = `600 ${size}px ${FONT}`; const n = beside(o.s.key, short(o.s.title), o.x, o.y, size, places.length + shore.indexOf(o), true); if (n) out.push({ ...n, shore: o.s.key, a: o.s.ink, bold: true }); }
  const far = smooth((1.95 - k / scale) / .5);
  if (few) regions.forEach((/** @type {any} */ g, /** @type {number} */ i) => {
    if (g.places.length < 3 || !g.named || v.region[i] < .06) return; const fs = (M.few ? 11.5 : Math.min(13, 9.5 + Math.sqrt(g.places.length))) * scale, wide = M.few ? 0 : fs * .16; c.font = `600 ${fs}px ${FONT}`; spaced(c, `${wide}px`);
    const text = M.few ? g.name : g.name.toUpperCase(), tw = c.measureText(text).width - wide, on = g.places.map((/** @type {number} */ p) => at[p]), xs = on.map((/** @type {number[]} */ q) => q[0]), ys = on.map((/** @type {number[]} */ q) => q[1]), left = Math.min(...xs), right = Math.max(...xs), top = Math.min(...ys), low = Math.max(...ys), cx = X(g.x), cy = Y(g.y), u = scale;
    for (const [x, y] of [[cx - tw / 2, top - 17 * u], [cx - tw / 2, low + 18 * u], [left - 4 * u, top - 17 * u], [right - tw, top - 17 * u], [left, low + 18 * u], [right - tw, low + 18 * u], [right + 14 * u, cy], [left - tw - 14 * u, cy]]) { const q = [x - 4, y - fs * .74, x + tw + 4, y + fs * .74]; if (!free(q) || !onOwn(x + tw / 2, y, i)) continue; taken.push(q); out.push({ id: `g:${places[g.hub].key}`, region: i, text, x, y, fs, b: q, a: (.2 + .8 * v.region[i]) * v.up[g.hub] * .8, wide, bold: true }); return; }
  });
  else if (far > 0) regions.forEach((/** @type {any} */ g, /** @type {number} */ i) => {
    if (g.places.length < 3 || !g.named || v.region[i] < .06) return; const fs = Math.min(small ? 11.5 : 15, 9.5 + Math.sqrt(g.places.length) * 1.2) * scale, wide = fs * .3; c.font = `600 ${fs}px ${FONT}`; spaced(c, `${wide}px`);
    const text = g.name.toUpperCase(), tw = c.measureText(text).width - wide, ys = g.places.map((/** @type {number} */ p) => at[p][1]), top = Math.min(...ys), low = Math.max(...ys), cx = X(g.x), cy = Y(g.y), u = scale;
    /* across the middle of its land if there is room, then a little off it, then by whichever of its places has some */
    const spots = [cy, cy - 20 * u, cy + 20 * u, cy - 38 * u, cy + 38 * u, top - 26 * u, low + 28 * u, cy - 58 * u, cy + 58 * u, top - 44 * u].flatMap(y => [[cx, y], [cx - 34 * u, y], [cx + 34 * u, y]]), by = g.places.flatMap((/** @type {number} */ p) => [[at[p][0], at[p][1] - 24 * u], [at[p][0], at[p][1] + 26 * u]]);
    for (const [x, y] of [...spots, ...by]) { const dx = x - cx, q = [x - tw / 2 - 6, y - fs * .85, x + tw / 2 + 6, y + fs * .85]; if (!free(q) || !onOwn(x, y, i)) continue; taken.push(q); out.push({ id: `g:${places[g.hub].key}`, region: i, text, x: cx - tw / 2 + dx, y, fs, b: q, a: far * (.2 + .8 * v.region[i]) * v.up[g.hub] * .66, wide }); return; }
  });
  spaced(c, '0px');
  /* one with no name yet goes by the place it is around, and what is lit is always named */
  for (const i of M.order) if (i !== lead && (!few || places.length < 7 || v.lit[i] > .5 || (i === regions[places[i].region].hub && !regions[places[i].region].named))) place(i);
  for (const o of shore) { if (o.s.key === M.leadShore) continue; c.font = `500 ${size}px ${FONT}`; const n = beside(o.s.key, short(o.s.title), o.x, o.y, size, places.length + shore.indexOf(o), false); if (n) out.push({ ...n, shore: o.s.key, a: o.s.ink * .6 }); }
  return out;
}

/* ---------- points, as pixels ----------
   A frame has some twenty thousand of them. Asked for one at a time they are slow to draw, in some browsers very slow, so
   they are written into one picture, each with its edges worked out, and that is put down whole. */
/** @type {Map<string, number>} */ const INKS = new Map();
/** a colour as a pixel's lower three bytes @param {any} c @param {string} hue */
function inkOf(c, hue) { let v = INKS.get(hue); if (v == null) { const was = c.fillStyle; c.fillStyle = hue; const h = parseInt(String(c.fillStyle).slice(1), 16) || 0; c.fillStyle = was; INKS.set(hue, v = (h & 255) << 16 | (h & 0xff00) | h >> 16); } return v; }
/** The picture a map's points are written to, cleared of the last ones. @param {any} c @param {any} M */
function sheetOf(c, M) {
  const w = c.canvas.width, h = c.canvas.height; let s = M.sheet; if (!s || s.w !== w || s.h !== h) { const img = c.createImageData(w, h); s = M.sheet = { img, px: new Uint32Array(img.data.buffer), w, h, top: h, low: 0 }; }
  if (s.low > s.top) s.px.fill(0, s.top * w, s.low * w); s.top = h; s.low = 0; return s;
}
/** one point: a square about x, y, in the picture's own pixels @param {any} s @param {number} x @param {number} y @param {number} size @param {number} a @param {number} ink */
function point({ px, w, h }, x, y, size, a, ink) {
  const x0 = x - size / 2, y0 = y - size / 2, x1 = x0 + size, y1 = y0 + size, i1 = Math.min(w, Math.ceil(x1)), j1 = Math.min(h, Math.ceil(y1)), i0 = Math.max(0, Math.floor(x0));
  for (let j = Math.max(0, Math.floor(y0)); j < j1; j++) { const v = (Math.min(y1, j + 1) - Math.max(y0, j)) * a * 255; for (let i = i0; i < i1; i++) { const t = (Math.min(x1, i + 1) - Math.max(x0, i)) * v | 0, o = j * w + i; if (t > px[o] >>> 24) px[o] = t << 24 | ink; } }
}

/* ---------- the picture ---------- */
/** @param {any} c @param {any} M @returns {boolean} whether some of its points are still to be made */
export function paint(c, M) {
  const { cam, w, h, colors, atlas, dpr, v } = M; const { places, ties } = atlas, { dark, ink } = colors, k = cam.k, X = M.X, Y = M.Y, u = M.scale || 1;
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
  const names = M.names = namesOf(c, M); for (const n of names) n.a *= M.whole ? 1 : M.said.get(n.id) || 0;
  /* what is lit, and the colour it lights the ground in */
  /** @type {{ x: number, y: number, a: number, hue: string, ink?: number }[]} */ const lamps = []; places.forEach((/** @type {any} */ p, /** @type {number} */ i) => { if (v.lit[i] > .01) lamps.push({ x: X(p.x), y: Y(p.y), a: v.lit[i], hue: hueOf(M, p) }); });
  for (const s of M.shore.values()) if (s.lit > .01) lamps.push({ x: X(s.x), y: Y(s.y), a: s.lit * .34, hue: hueOf(M, s) });
  /* the points stand clear of a place's name, and are faint behind a region's, which lies on its land */
  const mw = (w >> 2) + 2, mh = (h >> 2) + 2, mask = new Uint8Array(mw * mh);
  for (const { b, a, wide } of names) if (a > .12) for (let j = Math.max(0, b[1] >> 2); j <= Math.min(mh - 1, b[3] >> 2); j++) mask.fill(wide ? 1 : 2, j * mw + Math.max(0, b[0] >> 2), j * mw + Math.max(0, Math.min(mw, (b[2] >> 2) + 1)));
  const sheet = sheetOf(c, M), plain = inkOf(c, ink); for (const l of lamps) l.ink = inkOf(c, l.hue);
  const put = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ a, /** @type {number} */ s, hue = '') => {
    if (x < 0 || y < 0 || x > w || y > h) return; const under = mask[(y >> 2) * mw + (x >> 2)]; if (under > 1) return; if (under) a *= .3; let of = hue ? inkOf(c, hue) : plain;
    /* the colour gives out from a lamp point by point, as everything here does */
    for (const l of lamps) { const dx = x - l.x, dy = y - l.y, near = l.a * Math.exp(-(dx * dx + dy * dy) / (6400 * u * u)); if (near < .04) continue; a += near * (.1 + a); if (near > .08 + .4 * hash(x | 0, y | 0, 3)) of = /** @type {number} */ (l.ink); }
    if (a < .03) return; const top = Math.max(0, Math.floor((y - s * u) * dpr)), low = Math.min(sheet.h, Math.ceil((y + s * u) * dpr) + 1); if (top < sheet.top) sheet.top = top; if (low > sheet.low) sheet.low = low; point(sheet, x * dpr, y * dpr, s * u * dpr, Math.min(1, a), of);
  };
  const gain = dark ? 1 : 1.4, up = M.rising, seen = v.region, lone = M.lone;
  /** how bright the ground is, by whose it is and how far the places by it have come up @param {Float32Array} t @param {number} n */
  const groundInk = (t, n) => { const o = t[n]; if (o < 0) return lone; const dim = .3 + .7 * seen[places[o].region]; if (!up) return dim; let a = 0; for (let k = 0; k < 6; k += 2) if (t[n + k] >= 0) a = Math.max(a, smooth((v.up[t[n + k]] * 1.62 - t[n + k + 1]) / .5)); return dim * a; };
  /* a very big world seen whole has more ground on screen than a frame has time for: its points stand a little further apart */
  const gap = (w / u < 560 ? 3.6 : 4) * (1 + .3 * smooth((places.length - 90) / 200) * smooth((.62 - k / u) / .2)) * u / k, level = Math.max(0, Math.floor(Math.log2(TOP / gap))), into = TOP / gap / 2 ** level - 1, fine = into >= .02, L = fine ? level + 1 : level, s = TOP / 2 ** L * TILE;
  /* new points are made a few at a time, those of the level above standing in for them until the next frame */
  let budget = M.whole ? Infinity : 90, owed = false;
  const x0 = cam.x - M.cx / k, y0 = cam.y - M.cy / k, i0 = Math.floor(x0 / s), i1 = Math.floor((x0 + w / k) / s), j0 = Math.floor(y0 / s), j1 = Math.floor((y0 + h / k) / s);
  const g = M.ground; if (places.length) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    if ((i + 1) * s < g.x0 || (j + 1) * s < g.y0 || i * s > g.x0 + g.w * g.cell || j * s > g.y0 + g.h * g.cell) continue;
    let t = M.tiles.get(`${L},${i},${j}`), part = fine ? into : 1, old = false;
    if (!t) { if (budget > 0) { budget--; t = tileOf(M, L, i, j); } else { owed = true; t = M.tiles.get(`${L - 1},${i >> 1},${j >> 1}`); old = true; } } if (!t) continue;
    for (let n = 0; n < t.length; n += PER) { if (old && (Math.floor(t[n] / s) !== i || Math.floor(t[n + 1] / s) !== j)) continue; put(X(t[n]), Y(t[n + 1]), t[n + 2] * gain * (!old && fine && t[n + 3] ? part : 1) * groundInk(t, n + 4), 1.15); }
  }
  const step = 3 * Math.max(1, Math.round(1.1 * u / k));
  const road = (/** @type {Float32Array} */ r, /** @type {number} */ a, hue = '', from = 0, to = 1) => { for (let n = Math.floor(from * r.length / step) * step; n < r.length * to; n += step) { const b = r[n + 2] * a; put(X(r[n]), Y(r[n + 1]), Math.min(1, hue ? b * 2.4 : b), hue ? 1.45 : 1.2, hue); } };
  ties.forEach((/** @type {any} */ t, /** @type {number} */ i) => { const a = v.road[i] * Math.min(v.up[t.a], v.up[t.b]); if (a > .01) road(M.lights.roads[i], a); });
  for (const r of M.legs) if (r.a > .01) road(r.pts, r.a, r.hue, r.from, r.to);
  const spread = Math.max(.62, Math.min(1.5, k / u)) * u;
  places.forEach((/** @type {any} */ p, /** @type {number} */ i) => { const x = X(p.x), y = Y(p.y), a = v.place[i] * v.up[i]; if (x < -60 || y < -60 || x > w + 60 || y > h + 60 || a < .03) return; const m = M.lights.homes[i]; for (let n = 0; n < m.length; n += 3) put(x + m[n] * spread, y + m[n + 1] * spread, m[n + 2] * a, 1.3); });
  if (sheet.low > sheet.top) c.putImageData(sheet.img, 0, 0, 0, sheet.top, sheet.w, sheet.low - sheet.top);
  /* a place, a point in its kind's colour. A ring says it is saved; where you are wears one in ink */
  const dot = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ r, /** @type {string} */ fill) => { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r * u, 0, TAU); c.fill(); }, ring = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ r, /** @type {string} */ hue, wide = 1) => { c.strokeStyle = hue; c.lineWidth = wide * u; c.beginPath(); c.arc(x, y, r * u, 0, TAU); c.stroke(); };
  places.forEach((/** @type {any} */ p, /** @type {number} */ i) => {
    const x = X(p.x), y = Y(p.y), a = v.place[i] * smooth(v.up[i] * 2.4); if (x < -30 || y < -30 || x > w + 30 || y > h + 30 || a < .02) return; const hue = hueOf(M, p), r = ((p.pair ? 2.3 : 2.9) + Math.min(p.deg, 10) * .1) * (M.few ? .66 : 1) + v.lit[i] * 1.5;
    c.globalAlpha = a; dot(x, y, r + 1.7, colors.base); dot(x, y, r, hue);
    if ((p.cur || p.saved) && !M.few) { c.globalAlpha = a * (p.cur ? .9 : .5); ring(x, y, r + 3.6, p.cur ? ink : hue); }
    /* land coming up sends one ring out */
    if (up && v.up[i] > .02 && v.up[i] < .7) { const t = v.up[i] / .7; c.globalAlpha = a * (1 - t) ** 1.6 * .8; ring(x, y, r + 26 * Math.min(1, k / u) * (1 - (1 - t) ** 2), hue); }
  });
  /* a topic not read yet is a ring with nothing in it */
  for (const o of M.shore.values()) { const x = X(o.x), y = Y(o.y); if (o.ink < .02) continue; c.globalAlpha = o.ink; dot(x, y, 4.6 + o.lit, colors.base); ring(x, y, 3.1 + o.lit, hueOf(M, o), 1.25); }
  c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = ink;
  for (const n of names) { const { a } = n; if (a < .02) continue; c.font = `${n.wide || n.bold ? 600 : 500} ${n.fs}px ${FONT}`; spaced(c, n.wide ? `${n.wide}px` : '0px'); c.globalAlpha = a; c.fillText(n.text, n.x, n.y); }
  spaced(c, '0px'); c.globalAlpha = 1; return owed;
}
