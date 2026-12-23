/* ================= Your world, drawn =================
   The land is the graphics card's (11-map-land.js). Over it, on a canvas of its own, go the things that are read: each
   page's point in its kind's colour, the topics off the coast, and the names, which the land's points stand clear of.
   One thing is lit at a time, and its colour lies on the ground around it. Everything here draws one map's state (M, made
   in 11-map.js) and keeps nothing. */
import { eyeOf, smooth } from './11-map-eye.js';
import { KIND_HEX, kindOf } from './01-data.js';
import { isDark } from './02-util.js';
import { project } from './11-map-land.js';

const TAU = 6.283185307179586, FONT = 'Inter, system-ui, sans-serif';
/* the light stands behind and to the left, as over the front page's globe */
const SUN = [-.52, -.78, .34].map((v, _, a) => v / Math.hypot(...a));
/** the page's own colours, or the night's in either theme @param {boolean} [night] */
export function coloursOf(night = false) {
  if (night) return { dark: true, ink: '#ECECEE', base: '#000000', kinds: KIND_HEX.dark };
  const cs = getComputedStyle(document.documentElement), dark = isDark(); return { dark, ink: cs.getPropertyValue('--ink').trim(), base: getComputedStyle(document.body).backgroundColor, kinds: dark ? KIND_HEX.dark : KIND_HEX.light };
}
/** the colour a topic is lit in @param {any} M @param {{ kind: string }} p */
export const hueOf = (M, p) => M.colors.kinds[kindOf(p.kind) || 'concept'];
/** @type {Map<string, number[]>} */ const RGB = new Map();
/** @type {any} */ let SPOT = null;
/** a colour as the card takes it, however the page's styles put it @param {string} hue */
function rgbOf(hue) { let v = RGB.get(hue); if (!v) { const c = SPOT ||= Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true }); c.fillStyle = hue; c.fillRect(0, 0, 1, 1); v = Array.from(c.getImageData(0, 0, 1, 1).data.slice(0, 3), (/** @type {number} */ n) => n / 255); RGB.set(hue, v); } return v; }

/* ---------- names ---------- */
/** how much of something is in sight: all of it, but at the horizon @param {number[]} at */
const seen = at => smooth((at[2] - .015) / .1);
const meet = (/** @type {number[]} */ a, /** @type {number[]} */ b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
const spaced = (/** @type {any} */ c, /** @type {string} */ v) => { if ('letterSpacing' in c) c.letterSpacing = v; };
const short = (/** @type {string} */ t) => (t.length > 34 ? `${t.slice(0, 32).trim()}…` : t);
/** Where every name goes this frame: a region's wide over its land, as an atlas sets one, then each place's beside its
    point, where there is room, what is lit first. @param {any} c @param {any} M */
function namesOf(c, M) {
  const { atlas, w, h, v, spots } = M; const { places, regions } = atlas, k = M.cam.k, scale = M.scale || 1, small = w / scale < 560;
  /** @type {any[]} */ const out = []; const at = spots, mid = regions.map((/** @type {any} */ g) => project(M.eye, g.x, g.y, 0));
  /** @type {number[][]} */ const taken = places.map((/** @type {any} */ _, /** @type {number} */ i) => (v.place[i] < .05 ? [0, 0, 0, 0] : [at[i][0] - 5 * scale, at[i][1] - 5 * scale, at[i][0] + 5 * scale, at[i][1] + 5 * scale]));
  const shore = [...M.shore.values()].filter(s => s.ink > .02 && s.at[2] > .02).map(s => ({ s, x: s.at[0], y: s.at[1] })); for (const o of shore) taken.push([o.x - 6 * scale, o.y - 6 * scale, o.x + 6 * scale, o.y + 6 * scale]);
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
    const p = places[i], [x, y] = at[i], lit = v.lit[i]; if (x < -40 || y < -20 || x > w + 40 || y > h + 20 || v.place[i] < .4 || seen(at[i]) < .5) return; const bold = lit > .5 || p.cur;
    c.font = `${bold ? 600 : 500} ${size}px ${FONT}`; const n = beside(p.key, short(p.title), x, y, size, i, i === lead); /* what has stepped back keeps its point and lets go of its name */ if (n) out.push({ ...n, place: i, a: v.place[i] * smooth((v.place[i] - .4) / .25) * smooth(v.up[i] * 2 - .6) * (bold ? 1 : .84), bold });
  };
  /* a small map, or a very big world from far off, names its regions and leaves the places to be gone closer to */
  const few = M.few || (places.length > 90 && k / scale < .52);
  /* what is pointed at or chosen is named before anything else */
  if (lead >= 0) place(lead);
  for (const o of shore) if (o.s.key === M.leadShore) { c.font = `600 ${size}px ${FONT}`; const n = beside(o.s.key, short(o.s.title), o.x, o.y, size, places.length + shore.indexOf(o), true); if (n) out.push({ ...n, shore: o.s.key, a: o.s.ink, bold: true }); }
  const far = smooth((1.95 - k / scale) / .5);
  if (few) regions.forEach((/** @type {any} */ g, /** @type {number} */ i) => {
    if (g.places.length < 3 || !g.named || v.region[i] < .06 || mid[i][2] < .1) return; const fs = (M.few ? 11.5 : Math.min(13, 9.5 + Math.sqrt(g.places.length))) * scale, wide = M.few ? 0 : fs * .16; c.font = `600 ${fs}px ${FONT}`; spaced(c, `${wide}px`);
    const text = M.few ? g.name : g.name.toUpperCase(), tw = c.measureText(text).width - wide, on = g.places.map((/** @type {number} */ p) => at[p]), xs = on.map((/** @type {number[]} */ q) => q[0]), ys = on.map((/** @type {number[]} */ q) => q[1]), left = Math.min(...xs), right = Math.max(...xs), top = Math.min(...ys), low = Math.max(...ys), [cx, cy] = mid[i], u = scale;
    for (const [x, y] of [[cx - tw / 2, top - 17 * u], [cx - tw / 2, low + 18 * u], [left - 4 * u, top - 17 * u], [right - tw, top - 17 * u], [left, low + 18 * u], [right - tw, low + 18 * u], [right + 14 * u, cy], [left - tw - 14 * u, cy]]) { const q = [x - 4, y - fs * .74, x + tw + 4, y + fs * .74]; if (!free(q) || !onOwn(x + tw / 2, y, i)) continue; taken.push(q); out.push({ id: `g:${places[g.hub].key}`, region: i, text, x, y, fs, b: q, a: (.2 + .8 * v.region[i]) * v.up[g.hub] * .8, wide, bold: true }); return; }
  });
  else if (far > 0) regions.forEach((/** @type {any} */ g, /** @type {number} */ i) => {
    if (g.places.length < 3 || !g.named || v.region[i] < .06 || mid[i][2] < .1) return; const fs = Math.min(small ? 11.5 : 15, 9.5 + Math.sqrt(g.places.length) * 1.2) * scale, wide = fs * .3; c.font = `600 ${fs}px ${FONT}`; spaced(c, `${wide}px`);
    const text = g.name.toUpperCase(), tw = c.measureText(text).width - wide, ys = g.places.map((/** @type {number} */ p) => at[p][1]), top = Math.min(...ys), low = Math.max(...ys), [cx, cy] = mid[i], u = scale;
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

/* ---------- the picture ---------- */
/** @param {any} c @param {any} M */
export function paint(c, M) {
  const { w, h, colors, atlas, dpr, v } = M; const { places } = atlas, { dark, ink } = colors, u = M.scale || 1, eye = M.eye = eyeOf(M), up = M.rising || M.film || M.back, tops = M.data.tops;
  M.spots = places.map((/** @type {any} */ p, /** @type {number} */ i) => project(eye, p.x, p.y, tops[i] * eye.rise * v.up[i] + 1, [0, 0, 0])); for (const o of M.shore.values()) o.at = project(eye, o.x, o.y, 0, [0, 0, 0]);
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
  const names = M.names = namesOf(c, M); for (const n of names) n.a *= M.whole ? 1 : M.said.get(n.id) || 0;
  if (M.land?.ready) {
    /* the points stand clear of a place's name, and are faint behind a region's, which lies on its land */
    const mw = (w >> 2) + 2, mh = (h >> 2) + 2, mask = new Uint8Array(mw * mh);
    for (const { b, a, wide } of names) {
      if (a < .06) continue; const top = Math.min(1, a * 1.6) * (wide ? 185 : 235), x0 = b[0] / 4 + 1, x1 = b[2] / 4 - 1, y0 = b[1] / 4 + 1, y1 = b[3] / 4 - 1;
      /* and come back softly around it */
      for (let j = Math.max(0, Math.floor(y0 - 4)); j <= Math.min(mh - 1, y1 + 4); j++) for (let i = Math.max(0, Math.floor(x0 - 5)); i <= Math.min(mw - 1, x1 + 5); i++) { const f = 1 - Math.hypot(Math.max(0, x0 - i, i - x1) / 5, Math.max(0, y0 - j, j - y1) / 4), o = j * mw + i; if (f > 0 && top * f > mask[o]) mask[o] = top * smooth(f * 1.3); }
    }
    const n = places.length, P = M.P?.length === n * 12 ? M.P : (M.P = new Float32Array(n * 12)), lone = M.lone; places.forEach((/** @type {any} */ p, /** @type {number} */ i) => {
      const hue = rgbOf(hueOf(M, p)), lit = v.lit[i]; P[i * 4] = p.x; P[i * 4 + 1] = p.y; P[i * 4 + 2] = v.up[i]; P[i * 4 + 3] = lone * (.24 + .76 * v.region[p.region]);
      const b = (n + i) * 4; P[b] = hue[0]; P[b + 1] = hue[1]; P[b + 2] = hue[2]; P[b + 3] = lit * .9; const d = (2 * n + i) * 4; P[d] = v.place[i] * (1 + .7 * lit); P[d + 1] = .8; });
    M.land.draw({ eye, w, h, dpr: M.fine, fat: M.whole ? 1.7 : 1, places: P, words: { w: mw, h: mh, at: mask }, ink: rgbOf(ink), base: rgbOf(colors.base), sun: SUN, paper: dark ? 0 : 1, come: M.come, gain: dark ? 1 : 1.2, gap: (M.land.soft ? 5.5 : w / u < 560 ? 2.5 : 2.7) * u, close: Math.max(.62, Math.min(1.5, 1 / eye.k)) * u,
      roads: Array.from(v.road, (a, i) => a * Math.min(v.up[atlas.ties[i].a], v.up[atlas.ties[i].b])), lines: M.legs.filter((/** @type {any} */ l) => l.a > .01).map((/** @type {any} */ l) => ({ ...l, a: Math.min(1.6, l.a * 2.2), hue: rgbOf(l.hue || ink) })) });
    if (M.whole) c.drawImage(M.land.canvas, 0, 0, w, h);
  }
  /* a place, a point in its kind's colour. A ring says it is saved; where you are wears one in ink */
  const dot = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ r, /** @type {string} */ fill) => { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r * u, 0, TAU); c.fill(); }, ring = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ r, /** @type {string} */ hue, wide = 1) => { c.strokeStyle = hue; c.lineWidth = wide * u; c.beginPath(); c.arc(x, y, r * u, 0, TAU); c.stroke(); };
  places.forEach((/** @type {any} */ p, /** @type {number} */ i) => {
    const at = M.spots[i], [x, y] = at, a = v.place[i] * smooth(v.up[i] * 2.4) * seen(at); if (x < -30 || y < -30 || x > w + 30 || y > h + 30 || a < .02) return; const hue = hueOf(M, p), r = ((p.pair ? 2.3 : 2.9) + Math.min(p.deg, 10) * .1) * (M.few ? .66 : 1) + v.lit[i] * 1.5;
    c.globalAlpha = a; dot(x, y, r + 1.7, colors.base); dot(x, y, r, hue);
    if ((p.cur || p.saved) && !M.few) { c.globalAlpha = a * (p.cur ? .9 : .5); ring(x, y, r + 3.6, p.cur ? ink : hue); }
    /* land coming up sends one ring out */
    if (up && v.up[i] > .02 && v.up[i] < .7) { const t = v.up[i] / .7; c.globalAlpha = a * (1 - t) ** 1.6 * .8; ring(x, y, r + 26 * Math.min(1, eye.k / u) * (1 - (1 - t) ** 2), hue); }
  });
  /* a topic not read yet is a ring with nothing in it */
  for (const o of M.shore.values()) { const [x, y] = o.at, a = o.ink * seen(o.at); if (a < .02) continue; c.globalAlpha = a; dot(x, y, 4.6 + o.lit, colors.base); ring(x, y, 3.1 + o.lit, hueOf(M, o), 1.25); }
  c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = ink;
  for (const n of names) { const { a } = n; if (a < .02) continue; c.font = `${n.wide || n.bold ? 600 : 500} ${n.fs}px ${FONT}`; spaced(c, n.wide ? `${n.wide}px` : '0px'); c.globalAlpha = a; c.fillText(n.text, n.x, n.y); }
  spaced(c, '0px'); c.globalAlpha = 1;
}
