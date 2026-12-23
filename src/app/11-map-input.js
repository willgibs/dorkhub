/* ================= a map under a finger, a mouse and the keys =================
   Drag to move, pinch or scroll to go closer, point at a name to light it, press it to choose it. The arrow keys go from
   place to place, and Enter opens the one chosen. */
import { heightAt, stepFrom } from '../shared/atlas.js';
import { flyTo, wake, zoomBy } from './11-map.js';

/** what is at a point of the canvas: a place, a topic off the coast, a region's name or its land, or nothing
    @param {any} M @param {number} x @param {number} y @param {number} [reach] @returns {{ place?: number, shore?: string, region?: number, land?: boolean } | null} */
function hitAt(M, x, y, reach = 12) {
  let best = null, d = reach; const { places } = M.atlas;
  places.forEach((/** @type {any} */ p, /** @type {number} */ i) => { const e = Math.hypot(M.X(p.x) - x, M.Y(p.y) - y); if (e < d && M.v.place[i] > .1) { d = e; best = { place: i }; } });
  for (const [key, o] of M.shore) { const e = Math.hypot(M.X(o.x) - x, M.Y(o.y) - y); if (e < d && o.to) { d = e; best = { shore: key }; } } if (best) return best;
  for (const n of M.names) { const slack = reach > 12 ? 8 : 3; if (x > n.b[0] - slack && x < n.b[2] + slack && y > n.b[1] - slack && y < n.b[3] + slack) return n.place != null ? { place: n.place } : n.shore ? { shore: n.shore } : { region: n.region }; }
  const wx = (x - M.cx) / M.cam.k + M.cam.x, wy = (y - M.cy) / M.cam.k + M.cam.y, g = M.ground; if (!g || heightAt(g, wx, wy) <= 0) return null;
  const o = g.whose[(Math.round((wy - g.y0) / g.cell) * g.w + Math.round((wx - g.x0) / g.cell)) * 3]; return o >= 0 && M.atlas.regions[places[o].region].places.length > 2 ? { region: places[o].region, land: true } : null;
}
/** @param {any} M */
export function listen(M) {
  const cv = M.cv; /** @type {Map<number, number[]>} */ const down = new Map(); let gone = 0, pinch = /** @type {any} */ (null), lastTap = 0;
  const at = (/** @type {{ clientX: number, clientY: number }} */ e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const point = (/** @type {any} */ hit) => { const h = hit && hit.land ? null : hit; const was = JSON.stringify(M.point), now = JSON.stringify(h); cv.style.cursor = h ? 'pointer' : ''; if (was === now) return; M.point = h; M.onPoint(h); wake(M); };
  cv.addEventListener('pointerdown', (/** @type {PointerEvent} */ e) => { if (e.button) return; const p = at(e); down.set(e.pointerId, p); try { cv.setPointerCapture(e.pointerId); } catch { /* the pointer has gone already */ } if (down.size === 1) gone = 0; else { const [a, b] = [...down.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), k: M.cam.k }; gone = 99; } M.fly = null; });
  cv.addEventListener('pointermove', (/** @type {PointerEvent} */ e) => {
    const p = at(e), was = down.get(e.pointerId); if (!was) { if (e.pointerType === 'mouse') point(hitAt(M, p[0], p[1])); return; }
    if (down.size === 1) { gone += Math.hypot(p[0] - was[0], p[1] - was[1]); if (gone > 5) { cv.classList.add('held'); M.cam.x -= (p[0] - was[0]) / M.cam.k; M.cam.y -= (p[1] - was[1]) / M.cam.k; M.moved = true; wake(M); } }
    else if (pinch) {
      const [a0, b0] = [...down.values()], mx0 = (a0[0] + b0[0]) / 2, my0 = (a0[1] + b0[1]) / 2; down.set(e.pointerId, p); const [a, b] = [...down.values()], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      const c = M.cam, wx = (mx0 - M.cx) / c.k + c.x, wy = (my0 - M.cy) / c.k + c.y, k = Math.max(.14, Math.min(3.4, pinch.k * Math.hypot(a[0] - b[0], a[1] - b[1]) / Math.max(20, pinch.d))); M.cam = { k, x: wx - (mx - M.cx) / k, y: wy - (my - M.cy) / k }; M.moved = true; wake(M); return;
    }
    down.set(e.pointerId, p);
  });
  const up = (/** @type {PointerEvent} */ e) => {
    if (!down.delete(e.pointerId)) return; cv.classList.remove('held'); if (down.size) { pinch = null; return; } if (e.type === 'pointercancel' || gone > (e.pointerType === 'mouse' ? 5 : 12)) return;
    const [x, y] = at(e), hit = hitAt(M, x, y, e.pointerType === 'mouse' ? 12 : 24), twice = e.timeStamp - lastTap < 320; lastTap = e.timeStamp;
    if (twice && !(hit && (hit.place != null || hit.shore))) { zoomBy(M, 1.8, x, y); return; } M.onPick(hit, twice ? 'open' : 'press');
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('pointerleave', (/** @type {PointerEvent} */ e) => { if (e.pointerType === 'mouse' && !down.size) point(null); });
  cv.addEventListener('wheel', (/** @type {WheelEvent} */ e) => {
    /* a small map inside something that scrolls lets it */
    if (M.small && !e.ctrlKey) return; e.preventDefault(); const [x, y] = at(e), by = Math.exp(-Math.max(-80, Math.min(80, e.deltaY * (e.deltaMode ? 16 : 1))) * (e.ctrlKey ? .012 : .0042)); const c = M.cam, k = Math.max(.14, Math.min(3.4, c.k * by)), wx = (x - M.cx) / c.k + c.x, wy = (y - M.cy) / c.k + c.y;
    M.fly = null; M.cam = { k, x: wx - (x - M.cx) / k, y: wy - (y - M.cy) / k }; M.moved = true; wake(M);
  }, { passive: false });
  cv.addEventListener('keydown', (/** @type {KeyboardEvent} */ e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (/^Arrow|^Home$/.test(e.key)) {
      /* the places and the topics off the coast, as one field to walk */
      const shore = [...M.shore.values()].filter(o => o.to), pts = [...M.atlas.places, ...shore], on = M.kb?.shore ? M.atlas.places.length + shore.findIndex(o => o.key === M.kb.shore) : M.kb?.place ?? M.shown.place, i = stepFrom(pts, e.key === 'Home' ? -1 : on, e.key); if (i < 0) return; e.preventDefault();
      const hit = i < M.atlas.places.length ? { place: i } : { shore: shore[i - M.atlas.places.length].key }; M.kb = hit; M.point = hit; const x = M.X(pts[i].x), y = M.Y(pts[i].y); if (x < M.room.l + 60 || x > M.w - M.room.r - 60 || y < M.room.t + 40 || y > M.h - M.room.b - 40) flyTo(M, { ...M.cam, x: pts[i].x, y: pts[i].y }); M.onPoint(hit, true); wake(M);
    } else if (e.key === 'Enter' && M.kb) { e.preventDefault(); M.onPick(M.kb, 'open'); } else if (e.key === ' ' && M.kb) { e.preventDefault(); M.onPick(M.kb, 'press'); } else if (e.key === '+' || e.key === '=') zoomBy(M, 1.4); else if (e.key === '-') zoomBy(M, 1 / 1.4);
  });
  cv.addEventListener('blur', () => { M.kb = null; M.point = null; wake(M); });
}
