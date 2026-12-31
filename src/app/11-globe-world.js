/* ================= what there is to draw of Your world =================
   The fields (src/shared/fields.js) and what has been read in each, laid out as a figure: its topics, and the strongest tie each has
   into it. And where names stand beside their points. No DOM here. */
import { FIELDS } from '../shared/fields.js';
import { subjectsOf } from '../shared/atlas.js';
import { topicKey } from '../shared/world.js';
import { KIND_HEX, kindOf } from './01-data.js';
import { DOORS } from './13-landing.js';

/** @typedef {import('../shared/atlas.js').Atlas} Atlas */
/** @typedef {{ key: string, title: string, kind: string, hook: string }} Start  a page kept ready, to start a field with */
/** @typedef {{ name: string, places: number[], first: Start[], subjects: { name: string, places: number[] }[], kind: string, hue: string, pts: number[][], ways: { a: number, b: number }[] }} Field
    pts: where each place is about the field's middle. ways: the ties its figure is drawn with */

/** the colour of a kind, as it is on the dark */
export const hueOf = (/** @type {string} */ kind) => /** @type {any} */ (KIND_HEX.dark)[kindOf(kind)] || '#ECECEE';
/** a field's own is that of most of what is in it; one with nothing in it has the sky's */
const most = (/** @type {number[]} */ list, /** @type {any[]} */ places) => { const count = new Map(); for (const i of list) { const k = kindOf(places[i].kind) || 'concept'; count.set(k, (count.get(k) || 0) + 1); } return [...count].sort((a, b) => b[1] - a[1])[0]?.[0] || ''; };

/** @param {Atlas} atlas @returns {{ atlas: Atlas, groups: Field[], of: number[] }} */
export function fielded(atlas) {
  const { places, fields } = atlas; return { atlas, of: places.map(p => p.field), groups: FIELDS.map((f, g) => {
    const list = fields[g], kind = most(list, places); return { name: f.name, places: list, kind, hue: kind ? hueOf(kind) : '#9FB4E6', subjects: subjectsOf(atlas, g),
      first: DOORS.filter(d => d.f === g).slice(0, 3).map(d => ({ key: topicKey(d.t), title: d.t, kind: d.k, hook: d.h })), ...(list.length ? figureOf(atlas, list, subjectsOf(atlas, g)) : { pts: [], ways: [] }) };
  }) };
}

/* A field as a figure: a tree, laid out from its middle outwards, so no two of its lines ever cross, and then let find its ease.
   Topics of one subject keep near each other, the more so when it is one that shows (subjectsOf), but what ties them comes first. */
function figureOf(/** @type {Atlas} */ { places, ties }, /** @type {number[]} */ list, /** @type {{ places: number[] }[]} */ subjects) {
  const mine = new Map(subjects.flatMap((s, k) => s.places.map(i => [i, k])));
  const n = list.length, tie = (/** @type {number} */ a, /** @type {number} */ b) => ties.find(x => (x.a === a && x.b === b) || (x.a === b && x.b === a));
  const weight = (/** @type {number} */ a, /** @type {number} */ b) => { const t = tie(a, b); return (t ? 1 + t.w + (t.link || t.went ? 1 : 0) : .3) + (mine.has(a) && mine.get(a) === mine.get(b) ? 2.4 : !!places[a].subject && places[a].subject === places[b].subject ? .9 : 0); };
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
  /* only a tie there is is drawn as one */
  return { pts: square(at), ways: ways.map(({ a, b }) => ({ a: list[a], b: list[b] })).filter(w => tie(w.a, w.b)) };
}
/** fitted in a square from -1 to 1 @param {number[][]} pts */
function square(pts) {
  if (pts.length === 1) return [[0, 0]]; const { min, max } = Math, xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), mx = (min(...xs) + max(...xs)) / 2, my = (min(...ys) + max(...ys)) / 2, w = max(.01, max(...xs) - mx), h = max(.01, max(...ys) - my), few = pts.length < 3 ? .6 : 1;
  return pts.map(p => [(p[0] - mx) / max(w, h * .5) * few, (p[1] - my) / max(h, w * .5) * few]);
}

/* ---------- names ---------- */
export const over = (/** @type {number[]} */ a, /** @type {number[]} */ b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
/** Where names stand: beside their points, clear of each other and of what is taken, the first asked for first. One with no room is left out,
    unless it must be there. @param {{ i: number, x: number, y: number, w: number, h: number, must?: boolean }[]} list @param {number[][]} taken
    @param {number[]} room @param {number} [off] how far from the point @returns {Map<number, string>} the side each is on: r, l, b or t */
export function seated(list, taken, room, off = 12) {
  const out = new Map(), all = [...taken, ...list.map(o => [o.x - 7, o.y - 7, o.x + 7, o.y + 7])];
  list.forEach((o, n) => {
    const { x, y, w, h } = o, at = { r: [x + off, y - h / 2], l: [x - off - w, y - h / 2], b: [x - w / 2, y + off - 3], t: [x - w / 2, y - off + 3 - h] }; let best = null;
    for (const [side, [l, t]] of Object.entries(at)) { const b = [l - 3, t, l + w + 3, t + h]; let bad = b[0] < room[0] || b[2] > room[2] || b[1] < room[1] || b[3] > room[3] ? 40 : 0; all.forEach((a, k) => { if (k !== taken.length + n && over(a, b)) bad += k < taken.length ? 6 : 8; }); if (!best || bad < best.bad) best = { side, bad, b }; if (!bad) break; }
    if (best && (!best.bad || (o.must && best.bad < 30))) { out.set(o.i, best.side); all.push(best.b); }
  });
  return out;
}
