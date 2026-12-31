/* ================= Your world, small =================
   The same globe (11-globe-view.js) seen once: at a page's end, close on where the page is; beside a page, whole and turned to it; on the
   front page's card, coming up; and as a picture to keep. A browser allows only so many places to draw light, so they take turns with
   one (11-globe-light.js) and keep what it drew. */
import { reducedMotion } from './02-util.js';
import { lights } from './11-globe-light.js';
import { globe } from './11-globe-view.js';
import { fielded, hueOf, seated } from './11-globe-world.js';

/** @typedef {import('../shared/atlas.js').Atlas} Atlas */
/** @typedef {import('./11-globe-view.js').Cam} Cam */
/** the globe of the world as it is, made once however many stills there are of it */
let KEPT = /** @type {{ atlas: Atlas, G: ReturnType<typeof fielded>, S: import('./11-globe-view.js').Scene, look: ReturnType<typeof globe>, points: Float32Array } | null} */ (null);
function globeOf(/** @type {Atlas} */ atlas) {
  if (KEPT?.atlas === atlas) return KEPT; const G = fielded(atlas), /** @type {import('./11-globe-view.js').Scene} */ S = { W: 0, H: 0, narrow: false, scroll: 1, still: true, thin: .6, ...G, hue: (/** @type {number} */ i) => hueOf(atlas.places[i]?.kind), on: () => ({ k: 'all', i: -1 }) };
  const look = globe(S); return (KEPT = { atlas, G, S, look, points: look.build() });
}
/** where each is seen from @param {ReturnType<typeof globeOf>} o @param {string} shape @param {number} i @param {number} W @param {number} H @returns {Cam} */
function eye({ look, atlas }, shape, i, W, H) {
  const at = look.at(), late = atlas.places.reduce((b, p, k) => (p.last > atlas.places[b].last ? k : b), 0), [l, f] = at[i < 0 ? late : i] || [0, 0];
  if (shape === 'place') { const R = Math.max(620, W * 1.05), t = Math.acos(Math.max(.2, 1 - H * .46 / R)); return { yaw: l, pitch: f - Math.PI / 2 + t, roll: 0, R, top: H * .16, q: 0, nod: 0, f: 1 }; }
  if (shape === 'card') { const R = Math.max(W * .62, H * .9); return { yaw: l, pitch: f - .62, roll: .12, R, top: H * .4, q: .22, nod: 0, f: 0 }; }
  const R = Math.min(W * .42, H * .43); return { yaw: l, pitch: .02, roll: .3, R, top: (H - R * 2) / 2, q: 1, nod: 0, f: 0 };
}
/** One view of it, on `cv`. How bright it is goes by its size: the same lights in less room are more light
    @param {ReturnType<typeof globeOf>} o @param {HTMLCanvasElement} cv @param {{ cam: Cam, i: number, shape: string, W: number, H: number, D: number, upto?: number }} v */
function take(o, cv, { cam, i, shape, W, H, D, upto = o.atlas.places.length }) {
  const { S, look, G, atlas } = o, c = /** @type {CanvasRenderingContext2D} */ (cv.getContext('2d')), gl = lights(), near = shape === 'place', g = i < 0 ? -1 : G.of[i], lit = { on: near ? [g, .5, i, 1] : [-1, 0, i, i < 0 ? 0 : 1], was: [-1, 0, -1, 0] }; Object.assign(S, { W, H, on: () => (near ? { k: 'place', i } : { k: 'all', i: -1 }) });
  const parts = look.parts(cam, lit), less = near ? 1 : Math.min(1, (cam.R / 330) ** 1.1); for (const p of parts) if (!p.sun) { p.alpha = (p.alpha ?? 1) * less; p.size = (p.size ?? 1) * Math.max(.62, less); }
  c.setTransform(D, 0, 0, D, 0, 0); c.clearRect(0, 0, W, H); if (gl) { gl.draw({ W, H, D, points: o.points, upto, lit, parts }); c.drawImage(gl.canvas, 0, 0, W, H); } else look.lines(c, cam, 0, true);
  /* and each topic's own point */
  atlas.places.forEach((_, k) => { if (k >= upto) return; const [x, y, z] = look.see(look.dir()[k], cam), a = Math.max(0, Math.min(1, (z - .04) / .2)); if (!a) return; const r = k === i ? 3.6 : near ? 2.6 : cam.R > 260 ? 1.9 : 1.35; c.globalAlpha = a * (near && k !== i ? .8 : .95); c.fillStyle = k === i ? '#fff' : mixed(S.hue(k)); c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); if (k === i && !near) { c.globalAlpha = a * .8; c.strokeStyle = '#fff'; c.lineWidth = 1; c.beginPath(); c.arc(x, y, 8, 0, 7); c.stroke(); } }); c.globalAlpha = 1;
}
const mixed = (/** @type {string} */ h) => `rgb(${[1, 3, 5].map(k => Math.round(parseInt(h.slice(k, k + 2), 16) * .32 + 255 * .68)).join()})`;

/** Puts one in `host`. shape: `place`, close on one topic, with the names about it; `whole`; or `card`. at: the topic it is turned to.
    fresh: it was read just now, so its light comes on @param {HTMLElement} host @param {{ atlas: Atlas, shape: 'place' | 'whole' | 'card', at?: number, fresh?: boolean }} o @returns {() => void} what ends it */
export function still(host, { atlas, shape, at = -1, fresh = false }) {
  const cv = document.createElement('canvas'), o = globeOf(atlas), n = atlas.places.length; let raf = 0, came = fresh && at === n - 1 && !reducedMotion() && !lights()?.soft ? 0 : 1, was = 0; cv.className = 'gs'; host.replaceChildren(cv);
  const draw = () => {
    const W = host.clientWidth, H = host.clientHeight, D = Math.min(2, devicePixelRatio || 1); if (!W || !H) return; if (cv.width !== Math.round(W * D) || cv.height !== Math.round(H * D)) { cv.width = Math.round(W * D); cv.height = Math.round(H * D); }
    const cam = eye(o, shape, at, W, H); take(o, cv, { cam, i: at, shape, W, H, D, upto: n - 1 + came }); return { cam, W, H };
  };
  const names = () => { const v = draw(); if (!v || shape !== 'place') return; host.querySelectorAll('.gs-n').forEach(e => e.remove()); label(host, o, at, v); };
  const step = (/** @type {number} */ now) => { was ||= now + 260; came = Math.max(0, Math.min(1, (now - was) / 1100)); draw(); if (came < 1) raf = requestAnimationFrame(step); };
  names(); if (came < 1) raf = requestAnimationFrame(step); let first = true; const ro = new ResizeObserver(() => { if (first) { first = false; return; } names(); }); ro.observe(host);
  return () => { cancelAnimationFrame(raf); ro.disconnect(); };
}
/** the topic's name and those about it, each beside its point */
function label(/** @type {HTMLElement} */ host, /** @type {ReturnType<typeof globeOf>} */ { look, atlas, G }, /** @type {number} */ at, /** @type {{ cam: Cam, W: number, H: number }} */ { cam, W, H }) {
  const f = G.groups[G.of[at]], own = new Set(look.mates(at)), list = [at, ...[...own].filter(i => i !== at), ...f.places.filter(i => !own.has(i))].map(i => {
    const [x, y, z] = look.see(look.dir()[i], cam), el = document.createElement('span'); el.className = `gs-n${i === at ? ' me' : ''}`; el.textContent = atlas.places[i].title; host.append(el); return { i, x, y, z, w: el.offsetWidth, h: 20, el, must: i === at };
  }), side = seated(list.filter(q => q.z > .1 && q.x > 0 && q.x < W && q.y > 0 && q.y < H).slice(0, W < 520 ? 5 : 9), [], [12, 8, W - 12, H - 6], 14);
  for (const { i, x, y, w, el } of list) { const s = side.get(i); if (!s) { el.remove(); continue; } const [l, t] = s === 'r' ? [x + 14, y - 10] : s === 'l' ? [x - 14 - w, y - 10] : s === 'b' ? [x - w / 2, y + 8] : [x - w / 2, y - 28]; el.style.transform = `translate(${l.toFixed(1)}px,${t.toFixed(1)}px)`; }
}
/** A picture to keep: the whole globe as it is turned, its fields named, what it is and whose. @param {Atlas} atlas @param {{ yaw: number, title: string, sub: string }} o @returns {Promise<Blob | null>} */
export function picture(atlas, { yaw, title, sub }) {
  const W = 1200, H = 1200, D = 2, o = globeOf(atlas), cv = document.createElement('canvas'), out = document.createElement('canvas'), R = 372, cam = { yaw, pitch: .02, roll: .3, R, top: 610 - R, q: 1, nod: 0, f: 0 }; for (const c of [cv, out]) { c.width = W * D; c.height = H * D; }
  take(o, cv, { cam, i: -1, shape: 'whole', W, H, D }); const c = /** @type {CanvasRenderingContext2D} */ (out.getContext('2d')); c.scale(D, D); c.fillStyle = '#050506'; c.fillRect(0, 0, W, H); c.drawImage(cv, 0, 0, W, H); const font = getComputedStyle(document.body).fontFamily, line = (/** @type {string} */ t, /** @type {number} */ x, /** @type {number} */ y, /** @type {string} */ f, a = 1) => { c.globalAlpha = a; c.font = `${f} ${font}`; c.fillStyle = '#ECECEE'; c.fillText(t, x, y); };
  c.textAlign = 'center'; line(title, W / 2, 108, '650 56px'); line(sub, W / 2, 150, '400 22px', .66);
  o.G.groups.forEach((g, k) => { if (!g.places.length) return; const [x, y, a] = o.look.middle(k, cam); if (a < .3) return; c.shadowColor = '#050506'; c.shadowBlur = 14; line(g.name, x, y + 5, '600 19px', a); c.shadowBlur = 0; });
  line('dorkhub.com', W / 2, H - 56, '500 20px', .6); return new Promise(done => out.toBlob(done, 'image/png'));
}
