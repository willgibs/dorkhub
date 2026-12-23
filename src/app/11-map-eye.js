/* ================= where Your world is looked at from =================
   A map keeps what is in the middle of it and how close it is (M.cam). The rest follows from those: seen whole, the ball
   is leaned back a little, so all of its land can be read; closer, it is leaned further and the land stands up, until you
   are among its summits with the horizon behind them. */
import { project, unproject } from './11-map-land.js';

export const clamp01 = (/** @type {number} */ v) => Math.max(0, Math.min(1, v));
export const smooth = (/** @type {number} */ v) => { const s = clamp01(v); return s * s * (3 - 2 * s); };
export const NEAR = 3.2;
/** how big a ball the land needs: a small world is a small planet, and it grows @param {any[]} places */
export function ballOf(places) { let far = 0; const [x, y] = middleOf(places); for (const p of places) far = Math.max(far, Math.hypot(p.x - x, p.y - y)); return Math.max(285, far * 1.2 + 80); }
/** @param {{ x: number, y: number }[]} pts @returns {[number, number]} */
const middleOf = pts => { let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const p of pts) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); } return pts.length ? [(x0 + x1) / 2, (y0 + y1) / 2] : [0, 0]; };
/** @param {any} M @param {{ x: number, y: number, k: number }} [cam] @returns {import('./11-map-land.js').Eye} */
export function eyeOf(M, cam = M.cam) { const near = smooth((cam.k / (M.home || cam.k) - 1.05) / .85), low = M.low ?? .5; return { x: cam.x, y: cam.y, k: cam.k, ball: M.ball, tilt: low + (.86 - low) * near, rise: 70 + 22 * near, cx: M.cx, cy: M.cy }; }
/** The view that holds these points in what is uncovered of the map; `crown`: with the top of the ball in it too.
    @param {any} M @param {{ x: number, y: number, up?: number }[]} pts @param {{ pad: number[], max: number, min?: number, crown?: boolean }} o @returns {{ x: number, y: number, k: number }} */
export function fitOf(M, pts, { pad, max, min = .14, crown = false }) {
  const [x, y] = middleOf(pts), cam = { x, y, k: M.home || max }, w = Math.max(60, M.w - M.room.l - M.room.r - pad[0] * 2), h = Math.max(60, M.h - M.room.t - M.room.b - pad[1] * 2); if (!pts.length) return { x: 0, y: 0, k: 1 };
  for (let n = 0; n < 9; n++) {
    const e = { ...eyeOf(M, cam), k: 1, cx: 0, cy: 0 }; let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const p of pts) { const [sx, sy] = project(e, p.x, p.y, (p.up || 0) * e.rise); x0 = Math.min(x0, sx); y0 = Math.min(y0, sy); x1 = Math.max(x1, sx); y1 = Math.max(y1, sy); }
    if (crown) y0 = Math.min(y0, (Math.sin(e.tilt) - 1) * e.ball + (pad[1] - 22) / cam.k);
    cam.k = Math.max(min, Math.min(max, w / Math.max(1, x1 - x0), h / Math.max(1, y1 - y0))); cam.x += (x0 + x1) / 2; cam.y += (y0 + y1) / 2 / Math.cos(e.tilt);
  }
  return cam;
}
/** keeps the ground at one point of the canvas under another, at this distance: a drag, a pinch, a scroll @param {any} M @param {number} k @param {number} x @param {number} y @param {number} [x1] @param {number} [y1] @param {any} [cam] @returns {{ x: number, y: number, k: number }} */
export function heldAt(M, k, x, y, x1 = x, y1 = y, cam = M.cam) {
  const [wx, wy] = unproject(eyeOf(M, cam), x, y), to = { x: cam.x, y: cam.y, k: Math.max(.14, Math.min(NEAR, k)) }; for (let n = 0; n < 4; n++) { const [qx, qy] = unproject(eyeOf(M, to), x1, y1); to.x += wx - qx; to.y += wy - qy; } return kept(M, to);
}
/** and never out to the empty side of the ball @param {any} M @param {{ x: number, y: number, k: number }} cam */
function kept(M, cam) { const { places } = M.atlas; if (!places.length) return cam; const [x, y] = middleOf(places); let fx = 0, fy = 0; for (const p of places) { fx = Math.max(fx, Math.abs(p.x - x)); fy = Math.max(fy, Math.abs(p.y - y)); } cam.x = Math.max(x - fx - 160, Math.min(x + fx + 160, cam.x)); cam.y = Math.max(y - fy - 130, Math.min(y + fy + 130, cam.y)); return cam; }
