/* ================= the globe behind the composer =================
   Will (2026-12-17): the box in the middle, and the connected topics a quiet visual behind it that fills the hero and
   fades down into the cards. The front page's topics are dots on a globe that turns slowly, their threads arcs over it.
   Now and then a light runs one thread, then another from where it arrived, and says why the two belong together.
   It is all drawn on a canvas in the muted ink, so it never competes with the box: a kind's colour arrives only on the
   lit thread, or with attention. Every topic is still a link, an unseen anchor on its dot, named only while it has
   attention. */
import { asksQuestion, routeOf, topicKey } from '../shared/world.js';
import { kattr } from './01-data.js';
import { $, $$, esc, isDark, reducedMotion } from './02-util.js';

const TAU = 6.283185307179586, TILT = -.42;
/* a lit thread is drawn, held with its reason, then let fade to a trail; and a breath before the next (ms) */
const GO = 4200, HOLD = 4200, FADE = 1400, REST = 1200;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const out = x => 1 - (1 - clamp(x)) ** 3;
const smooth = x => { const s = clamp(x); return s * s * (3 - 2 * s); };
const wayAttrs = n => `href="${esc(routeOf({ title: n.t, lens: 'encyclopedic', q: asksQuestion(n.t), ctx: '', bridge: null }))}" data-way="${esc(n.t)}" data-fk="${esc(n.k)}" data-h="${esc(n.h)}"`;

/* ---------- a ball: x runs right, y down, z towards you ---------- */
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/* v turned about the axis k */
const turned = (v, k, th) => { const c = Math.cos(th), s = Math.sin(th), d = dot3(k, v) * (1 - c), x = cross(k, v); return [v[0] * c + x[0] * s + k[0] * d, v[1] * c + x[1] * s + k[1] * d, v[2] * c + x[2] * s + k[2] * d]; };
/* how the ball is held: where its three axes point, turned about the upright and then tipped */
const held = (yaw, pitch) => [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(v => turned(turned(v, [0, 1, 0], yaw), [1, 0, 0], pitch));
const see = (B, v) => [B[0][0] * v[0] + B[1][0] * v[1] + B[2][0] * v[2], B[0][1] * v[0] + B[1][1] * v[1] + B[2][1] * v[2], B[0][2] * v[0] + B[1][2] * v[1] + B[2][2] * v[2]];
/* the i-th of n points spread evenly between two heights, and the point at a latitude and longitude */
const fib = (n, i, lo = -1, hi = 1) => { const y = lo + (i + .5) * (hi - lo) / n, r = Math.sqrt(1 - y * y); return [Math.cos(i * 2.39996) * r, y, Math.sin(i * 2.39996) * r]; };
const ball = (lat, lon) => [Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)];

/* each topic's spot: swapped in pairs for as long as that draws tied topics nearer to each other */
function seat(tied, spots) {
  const at = tied.map((_, i) => i), far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const cost = i => tied[i].reduce((sum, j) => sum + far(spots[at[i]], spots[at[j]]), 0);
  for (let pass = 0; pass < 6; pass++) for (let i = 0; i < at.length; i++) for (let j = i + 1; j < at.length; j++) {
    const before = cost(i) + cost(j); [at[i], at[j]] = [at[j], at[i]]; if (cost(i) + cost(j) >= before - .01) [at[i], at[j]] = [at[j], at[i]];
  }
  return at.map(i => spots[i]);
}

/* where the globe was left, so a page's title can come home to the dot it left from */
let LEFT = null, LIVE = null;

/** @param {HTMLElement | null} stage the front page's hero @param {any} front what /front.json holds, or a promise of it @param {Set<string>} read */
export function mountGlobe(stage, front, read) {
  stopGlobe(); if (!stage) return;
  let gone = false;
  LIVE = { stop: () => { gone = true; } };
  const start = d => { if (!gone && d && d.topics) LIVE = globe(stage, d, read); };
  const lettered = d => { if (document.fonts.status === 'loaded') start(d); else document.fonts.ready.then(() => start(d)); };
  /* with the list already here the globe is drawn at once, so a title on its way home has its dot to land on */
  if (front.then) front.then(lettered); else lettered(front);
}
export function stopGlobe() { if (LIVE) LIVE.stop(); LIVE = null; }
export function rethemeGlobe() { if (LIVE && LIVE.retheme) LIVE.retheme(); }
/** the name on the globe that a page's title travels to or from (16-router.js) @param {string} title */
export const globeName = title => (LIVE && LIVE.name ? LIVE.name(title) : null);

function globe(stage, data, read) {
  const canvas = /** @type {HTMLCanvasElement} */ ($('.globe', stage)), ctx = canvas.getContext('2d'), host = $('.globe-dots', stage), cap = $('.hero-cap', stage), box = /** @type {HTMLTextAreaElement} */ ($('#seedIn'));
  const nodes = data.topics.map(f => ({ t: f.t, k: f.k, h: f.h, read: read.has(topicKey(f.t)), x: 0, y: 0, d: 0, a: 0, want: 0, was: 0, back: false, flip: false, el: null, tag: null, c: '' }));
  const at = new Map(nodes.map((n, i) => [n.t, i]));
  const edges = data.threads.filter(e => at.has(e.a) && at.has(e.b)).map(e => ({ a: at.get(e.a), b: at.get(e.b), l: e.l, arc: [], pts: [] }));
  const touching = i => edges.filter(e => e.a === i || e.b === i);
  const home = seat(nodes.map((_, i) => touching(i).map(e => (e.a === i ? e.b : e.a))), nodes.map((_, i) => fib(nodes.length, i, -.93, .25)));
  /* each thread is an arc over the surface, lifted a little in the middle */
  edges.forEach(e => { e.arc = Array.from({ length: 21 }, (_, i) => { const s = i / 20, v = home[e.a].map((p, k) => p * (1 - s) + home[e.b][k] * s), l = (1 + Math.sin(s * Math.PI) * .07) / (Math.hypot(v[0], v[1], v[2]) || 1); return v.map(p => p * l); }); });
  const dust = Array.from({ length: 520 }, (_, i) => fib(520, i));
  const grid = [...Array.from({ length: 12 }, (_, m) => Array.from({ length: 37 }, (_, i) => ball((i / 36 - .5) * Math.PI, m * Math.PI / 6))), ...[-2, -1, 0, 1, 2].map(l => Array.from({ length: 73 }, (_, i) => ball(l * Math.PI / 6, i / 72 * TAU)))];
  host.innerHTML = nodes.map((n, i) => `<a class="globe-dot" ${wayAttrs(n)}${kattr(n.k)} tabindex="${i ? -1 : 0}"><span>${esc(n.t)}</span></a>`).join('');
  $$('.globe-dot', host).forEach((el, i) => { nodes[i].el = el; nodes[i].tag = el.firstChild; });

  const motion = !reducedMotion();
  let W = 0, H = 0, narrow = false, core = { x: 0, y: 0, rx: 1, ry: 1 }, R = 0, cx = 0, cy = 0;
  let ink = '', bright = '', bg = '', font = '', gain = 1;
  let { yaw, pitch } = LEFT || { yaw: .6, pitch: TILT }, spin = 0, B = held(yaw, pitch), drag = null;
  let hover = -1, seek = -1, near = -1, hits = [], mouse = null, kept = -1, keptTill = 0;
  let alive = true, seen = true, raf = 0, last = 0;

  const project = (v, basis = B) => { const p = see(basis, v); return { x: cx + p[0] * R, y: cy + p[1] * R, z: p[2], d: clamp((p[2] + 1) / 2) }; };
  /* how far out of the box's clearing a point is: under 1 is inside it */
  const q = p => Math.hypot((p.x - core.x) / core.rx, (p.y - core.y) / core.ry);

  /* ---------- the pen ---------- */
  const set = (c, a, w) => { ctx.globalAlpha = clamp(c === ink ? a * gain : a); ctx.strokeStyle = ctx.fillStyle = c; ctx.lineWidth = w || 1; };
  const path = (pts, c, a, w) => { set(c, a, w); ctx.beginPath(); pts.forEach((p, i) => (i && !p.gap ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.stroke(); };
  const dot = (p, r, c, a) => { set(c, a); ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); ctx.fill(); };
  /* the dust on its surface, fainter the further round it is: a few passes, not hundreds of dots drawn one by one */
  const specks = points => {
    const seen = points.map(v => project(v)).filter(p => p.z > -.35);
    for (let shade = 0; shade < 4; shade++) {
      set(ink, .06 + .16 * ((shade + .5) / 4) ** 2); ctx.beginPath();
      seen.forEach(p => { if (Math.min(3, p.d * 4 | 0) === shade) ctx.rect(p.x - 1, p.y - 1, 2, 2); });
      ctx.fill();
    }
  };
  /* the globe's edge: a hairline and a little shade just inside it */
  const rim = () => {
    set(ink, .08); ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.stroke();
    const g = ctx.createRadialGradient(cx, cy, R * .72, cx, cy, R); g.addColorStop(0, 'transparent'); g.addColorStop(1, ink);
    ctx.globalAlpha = .045 * gain; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.fill();
  };
  /* a name reads outward from the box, unless that would run off the page */
  const flips = n => (n.x < core.x && n.x > 150) || n.x > W - 150;
  /* what words already cover, so that no others are written over them */
  const taken = [];
  const named = n => { ctx.font = `500 12px ${font}`; const w = ctx.measureText(n.t).width + 8, x = flips(n) ? n.x - 8 - w : n.x + 8; taken.push([x, n.y - 9, x + w, n.y + 9]); };
  /* why two topics belong together: written along their line, always upright, at its middle or a little to either
     side, above it or below; a line too short or too steep for that has the words set level beside its middle, away
     from the box. Never over other words or the box: with nowhere clear, they are left unsaid */
  const clear = spots => !spots.some(([x, y]) => x < 8 || x > W - 8 || y < 8 || taken.some(o => x > o[0] - 4 && x < o[2] + 4 && y > o[1] - 6 && y < o[3] + 6) || q({ x, y }) < 1.22);
  const write = (text, c, a, x, y, turn, rise, align) => {
    ctx.save(); ctx.globalAlpha = clamp(a); ctx.translate(x, y); ctx.rotate(turn); ctx.textAlign = align; ctx.lineJoin = 'round'; ctx.lineWidth = 5; ctx.strokeStyle = bg; ctx.strokeText(text, 0, rise); ctx.fillStyle = c; ctx.fillText(text, 0, rise); ctx.restore();
  };
  /* the points words would cover: nine along them */
  const row = (x, y, w, turn, rise) => Array.from({ length: 9 }, (_, i) => { const u = x + (i / 8 - .5) * w * Math.cos(turn) - rise * Math.sin(turn), v = y + (i / 8 - .5) * w * Math.sin(turn) + rise * Math.cos(turn); return [u, v]; });
  const cover = spots => spots.forEach(([x, y]) => taken.push([x - 7, y - 7, x + 7, y + 7]));
  const along = (pts, text, c, a) => {
    if (a <= 0) return;
    ctx.font = `450 12px ${font}`; const w = ctx.measureText(text).width, end = pts[pts.length - 1], long = w < Math.hypot(end.x - pts[0].x, end.y - pts[0].y) - 12;
    const tries = long ? [[.5, -7], [.68, -7], [.32, -7], [.5, 15], [.68, 15], [.32, 15]] : [];
    for (const [where, rise] of tries) {
      const m = Math.round((pts.length - 1) * where), here = pts[m], p = pts[m - 1], n = pts[m + 1]; let turn = Math.atan2(n.y - p.y, n.x - p.x);
      if (turn > Math.PI / 2) turn -= Math.PI; if (turn < -Math.PI / 2) turn += Math.PI;
      const spots = row(here.x, here.y, w, turn, rise - 4);
      if (Math.abs(turn) > .9 || !clear(spots)) continue;
      cover(spots); write(text, c, a, here.x, here.y, turn, rise, 'center');
      return;
    }
    /* level: on the far side from the box first, then between the line and the box */
    const away = pts[pts.length >> 1].x > core.x ? 1 : -1;
    for (const side of [away, -away]) for (const where of [.5, .65, .35]) {
      const by = pts[Math.round((pts.length - 1) * where)], x = by.x + side * 14, spots = row(x + side * w / 2, by.y, w, 0, 0);
      if (!clear(spots)) continue;
      cover(spots); write(text, c, a, x, by.y, 0, 4, side > 0 ? 'left' : 'right');
      return;
    }
  };

  /* ---------- the lit path: one thread, then another from where it arrived ---------- */
  let leg = null, trail = [], recent = [], t = 0, rest = 1800, from = -1;
  /* a phone's box takes most of its width, so an end may sit closer to it, and to the screen's edges */
  const inSight = (i, basis) => { const p = project(home[i], basis); return p.z > (narrow ? 0 : .08) && p.x > (narrow ? 16 : 40) && p.x < W - (narrow ? 16 : 40) && p.y > 24 && p.y < H * (narrow ? .93 : .8) && q(p) > (narrow ? 1 : 1.15); };
  /* merely turned your way and on the screen: the far end may run behind the box, where its line fades out */
  const faces = (i, basis) => { const p = project(home[i], basis); return p.z > .05 && p.x > 8 && p.x < W - 8 && p.y > 16 && p.y < H * .93; };
  function next() {
    /* a thread is worth lighting if its ends will still face you when it has been read: both clear of the box, or,
       where a narrow screen has no such pair, the one it starts from */
    const soon = held(yaw + (motion ? .35 : 0), pitch), stays = (i, seen) => seen(i, B) && seen(i, soon);
    const ways = (i, seen) => touching(i).map(e => ({ e, to: e.a === i ? e.b : e.a })).filter(o => !recent.includes(o.to) && stays(o.to, seen));
    for (const far of [inSight, faces]) {
      const starts = nodes.map((_, i) => i).filter(i => stays(i, inSight) && ways(i, far).length);
      if (!starts.length) continue;
      if (!starts.includes(from)) from = starts[(Math.random() * starts.length) | 0];
      const open = ways(from, far), o = open[(Math.random() * open.length) | 0];
      return { e: o.e, from, to: o.to };
    }
    recent = []; return null;
  }
  const run = l => (l.e.a === l.from ? l.e.pts : [...l.e.pts].reverse());
  function lightPath(dt, paused) {
    if (!leg) {
      if (motion && rest > 0) { if (!paused) rest -= dt; return; }
      leg = next(); if (!leg) { rest = 900; return; }
      t = motion ? 0 : GO;
    }
    if (motion && !paused) t += dt;
    const pts = run(leg), to = nodes[leg.to], going = out((t - GO - HOLD) / FADE), s = motion ? smooth(t / GO) : 1;
    const f = s * (pts.length - 1), i = Math.min(pts.length - 2, f | 0), head = { x: pts[i].x + (pts[i + 1].x - pts[i].x) * (f - i), y: pts[i].y + (pts[i + 1].y - pts[i].y) * (f - i) };
    path([...pts.slice(0, i + 1), head], to.c, .6 - .42 * going, 1.4);
    if (s < .995) { dot(head, 2.4, to.c, .8); dot(head, 9, to.c, .1); }
    if (!narrow) { named(nodes[leg.from]); named(to); along(pts, leg.e.l, bright, motion ? .62 * out((t - GO + 900) / 900) * (1 - out((t - GO - HOLD) / 700)) : .62); }
    nodes[leg.from].want = .42 * (1 - going);
    if (s > .85) to.want = .72 * (1 - going);
    if (motion && t > GO + HOLD + FADE) { trail = [leg, ...trail].slice(0, 3); recent = [...recent, leg.from].slice(-6); from = leg.to; leg = null; rest = REST; }
  }

  function draw(dt) {
    const found = hits.length ? hits[0] : seek, goal = home[found];
    if (goal) {
      /* bring it up above the box, where it can be seen */
      const k = motion ? .08 : 1, turn = Math.atan2(-goal[0], goal[2]) - yaw;
      yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * k; pitch += (Math.atan2(goal[1], Math.hypot(goal[0], goal[2])) + .86 - pitch) * k;
    } else if (!drag && motion && performance.now() > keptTill) {
      /* it holds still as the pointer closes on a dot, so that one can be caught (and, above, while a title is on its
         way out of a dot or home to it) */
      if (hover < 0 && near < 0) { yaw += dt * .000035 + spin; pitch += (TILT - pitch) * .01; }
      spin *= .93;
    }
    B = held(yaw, pitch);
    taken.length = 0;
    rim();
    grid.forEach(line => { const pts = line.map(v => project(v)); path(pts, ink, .022); path(pts.map((p, i) => ({ x: p.x, y: p.y, gap: p.z <= 0 || !i || pts[i - 1].z <= 0 })), ink, .045); });
    specks(dust);
    edges.forEach(e => { e.pts = e.arc.map(v => project(v)); const d = e.pts[10].d; path(e.pts, ink, .03 + .24 * d * d * d); });
    /* a topic's link sits on its dot; one behind the ball, or off the stage, is out of the pointer's reach */
    const edge = narrow ? 10 : 40;
    nodes.forEach((n, i) => {
      const p = project(home[i]); n.x = p.x; n.y = p.y; n.d = p.d;
      n.back = p.z < -.05 || p.x < edge || p.x > W - edge || p.y < 16 || p.y > (narrow ? H - 14 : H * .9);
      n.el.style.transform = `translate(${clamp(n.x, 0, W).toFixed(1)}px,${clamp(n.y, 0, H).toFixed(1)}px)`;
    });
    /* what you are on, or typing, has the stage to itself: its threads light, each with why */
    const ids = hover >= 0 ? [hover] : hits;
    if (ids.length) {
      const shown = new Set(hover >= 0 ? [hover, ...touching(hover).flatMap(e => [e.a, e.b])] : hits);
      shown.forEach(i => named(nodes[i]));
      edges.forEach(e => {
        const a = ids.includes(e.a), b = ids.includes(e.b); if (ids.length === 1 ? !(a || b) : !(a && b)) return;
        path(e.pts, nodes[a ? e.b : e.a].c, .8, 1.4); if (ids.length === 1) along(e.pts, e.l, bright, .72);
      });
    } else {
      trail.forEach((l, i) => path(run(l), nodes[l.to].c, .18 - i * .05));
      lightPath(dt, !!drag || near >= 0);
    }
    /* a dot for every topic: ink until it has attention or has been read */
    nodes.forEach((n, i) => {
      const on = i === hover || hits.includes(i), lit = n.a > .3, r = 1.9 + 2.4 * n.d * n.d, a = .12 + .55 * n.d * n.d * n.d;
      dot(n, on ? r + 1.6 : lit ? r + .8 : r, on || lit || n.read ? n.c : ink, on ? 1 : lit ? .75 : n.read ? Math.min(.8, a * 2) : a);
      if (on || lit) dot(n, r + 7, n.c, on ? .16 : .09);
    });
  }
  /* the web thins to nothing behind the box, its heading and the line under it */
  const clearAway = () => {
    ctx.save(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'destination-out'; ctx.translate(core.x, core.y); ctx.scale(core.rx * 1.38, core.ry * 1.42);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, '#000'); g.addColorStop(.64, 'rgba(0,0,0,.92)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(-1, -1, 2, 2); ctx.restore();
  };
  /* names: only for what has attention, what sits under the pointer, and the two ends of the lit thread */
  const names = (now, dt) => {
    let closest = -1, best = 56;
    if (mouse) nodes.forEach((n, i) => { const d = Math.hypot(n.x - mouse.x, n.y - mouse.y); if (!n.back && d < best) { best = d; closest = i; } });
    near = closest;
    const tied = hover >= 0 ? new Set(touching(hover).flatMap(e => [e.a, e.b])) : null;
    nodes.forEach((n, i) => {
      const held = i === kept && now < keptTill, on = held || i === hover || hits.includes(i), with_ = !on && tied?.has(i);
      let w = on ? 1 : with_ ? .72 : i === near ? .8 : n.want;
      if (!on && !with_) w *= clamp((q(n) - .95) / .3);
      if (n.back && !on) w = 0;
      n.a += (w - n.a) * (motion ? Math.min(1, dt / 160) : 1);
      const a = n.a < .02 ? 0 : n.a;
      if (a !== n.was && (a === 0 || Math.abs(a - n.was) > .015)) { n.was = a; n.tag.style.opacity = a.toFixed(2); }
      const flip = flips(n);
      if (flip !== n.flip) n.el.classList.toggle('flip', (n.flip = flip));
      /* a dot nobody can see (behind the ball, or cleared away from the box) isn't there for the pointer either */
      n.el.classList.toggle('on', on); n.el.classList.toggle('shown', a > .4); n.el.classList.toggle('back', n.back || (!on && !with_ && q(n) < 1));
    });
  };

  const frame = now => {
    raf = 0; if (!alive) return;
    /* left alone it moves slowly enough for thirty frames a second, which spares the battery; under a hand, sixty */
    const tended = drag || hover >= 0 || near >= 0 || seek >= 0 || hits.length;
    if (last && now - last < (tended ? 15 : 32)) { raf = requestAnimationFrame(frame); return; }
    const dt = Math.min(64, last ? now - last : 16); last = now;
    ctx.clearRect(0, 0, W, H); nodes.forEach(n => { n.want = 0; });
    draw(dt); ctx.globalAlpha = 1; clearAway(); names(now, dt);
    if (motion && seen && !document.hidden) raf = requestAnimationFrame(frame); else last = 0;
  };
  const wake = () => { if (!raf && alive) raf = requestAnimationFrame(frame); };
  const paint = () => {
    const cs = getComputedStyle(stage); ink = cs.getPropertyValue('--mute').trim(); bright = cs.getPropertyValue('--ink').trim(); bg = getComputedStyle(document.body).backgroundColor; gain = isDark() ? 2.1 : 1.15; font = cs.fontFamily;
    nodes.forEach(n => { n.c = getComputedStyle(n.el).getPropertyValue('--kc').trim() || ink; });
  };
  const size = () => {
    const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
    const s = stage.getBoundingClientRect(), head = $('h1', stage).getBoundingClientRect(), form = $('.composer', stage).getBoundingClientRect(), under = $('.hero-under', stage).getBoundingClientRect();
    const top = head.top - s.top, foot = Math.max(under.bottom, form.bottom) - s.top;
    core = { x: form.left - s.left + form.width / 2, y: (top + foot) / 2, rx: form.width / 2, ry: (foot - top) / 2 };
    if (w !== W || h !== H) {
      W = w; H = h; narrow = w < 700; const d = Math.min(2, devicePixelRatio || 1);
      canvas.width = w * d; canvas.height = h * d; ctx.setTransform(d, 0, 0, d, 0, 0);
      /* a world bigger than the screen on a wide page: its top rises behind the box */
      R = narrow ? W * .8 : Math.min(W * .47, H * .86); cx = core.x; cy = (narrow ? 20 : H * .07) + R; leg = null;
    }
    wake();
  };

  /* ---------- attention ---------- */
  const off = [];
  const listen = (el, ev, fn) => { el.addEventListener(ev, fn); off.push(() => el.removeEventListener(ev, fn)); };
  /* the hook under the box stays a moment once the pointer has left its dot: long enough to get to its link */
  let lapse = 0;
  const told = i => { clearTimeout(lapse); const n = nodes[i]; cap.innerHTML = n ? `<a ${wayAttrs(n)}${kattr(n.k)}>${esc(n.t)}</a> ${esc(n.h)}` : ''; };
  const quiet = () => told(hits.length === 1 ? hits[0] : -1);
  const linger = () => { clearTimeout(lapse); lapse = setTimeout(quiet, 2600); };
  const which = e => { const a = e.target.closest('.globe-dot'); return a ? at.get(a.dataset.way) : -1; };
  let touch = false, tapped = -1;
  const over = e => { const i = which(e); if (i < 0) return; hover = i; if (e.type === 'focusin' && e.target.matches(':focus-visible')) seek = i; told(i); wake(); };
  const away = e => { if (which(e) >= 0 && !touch) { hover = seek = -1; linger(); wake(); } };
  listen(host, 'pointerover', over); listen(host, 'focusin', over); listen(host, 'pointerout', away); listen(host, 'focusout', away);
  listen(cap, 'pointerenter', () => clearTimeout(lapse)); listen(cap, 'focusin', () => clearTimeout(lapse)); listen(cap, 'pointerleave', linger);
  listen(host, 'pointerdown', e => { touch = e.pointerType === 'touch'; });
  /* a finger has no hover: the first tap names a dot, the second opens it */
  listen(host, 'click', e => {
    const i = which(e); if (i < 0) return;
    if (touch && tapped !== i) { e.preventDefault(); e.stopPropagation(); tapped = i; hover = i; told(i); wake(); return; }
    /* opening: nothing moves from here, so the title leaves from where the dot was clicked, and comes home to it */
    kept = i; keptTill = performance.now() + 2500;
  });
  listen(host, 'keydown', e => {
    const d = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key], i = which(e); if (!d || i < 0) return;
    e.preventDefault(); e.stopPropagation();
    const to = nodes[(i + d + nodes.length) % nodes.length];
    nodes[i].el.tabIndex = -1; to.el.tabIndex = 0; to.el.focus({ preventScroll: true });
  });
  /* a drag turns the globe */
  const drop = () => { drag = null; };
  listen(stage, 'pointerdown', e => { if (e.target !== canvas) return; if (tapped >= 0) { tapped = -1; hover = -1; quiet(); } drag = e; spin = 0; wake(); });
  listen(stage, 'pointermove', e => {
    if (drag) { const dx = e.clientX - drag.clientX, dy = e.clientY - drag.clientY; drag = e; yaw += dx / R; pitch = clamp(pitch - dy / R, -1.1, .6); spin = dx / R; leg = null; rest = REST; wake(); }
    if (e.pointerType === 'touch') return; const s = stage.getBoundingClientRect(); mouse = { x: e.clientX - s.left, y: e.clientY - s.top }; kept = -1; wake();
  });
  listen(stage, 'pointerleave', () => { mouse = null; drop(); wake(); });
  listen(window, 'pointerup', drop); listen(window, 'pointercancel', drop);
  listen(box, 'input', () => {
    const typed = topicKey(box.value); hits = typed.length < 3 ? [] : nodes.map((n, i) => [topicKey(n.t), i]).filter(([k]) => k.includes(typed) || typed.includes(k)).map(([, i]) => i);
    hover = seek = -1; quiet(); wake();
  });
  listen(document, 'visibilitychange', wake);
  const ro = new ResizeObserver(size); ro.observe(stage); ro.observe($('.composer', stage));
  const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); }); io.observe(stage);
  paint(); size();
  if (W) { cancelAnimationFrame(raf); frame(performance.now()); }

  return {
    stop() { alive = false; LEFT = { yaw, pitch }; clearTimeout(lapse); cancelAnimationFrame(raf); off.forEach(f => f()); ro.disconnect(); io.disconnect(); },
    retheme() { paint(); wake(); },
    name(title) {
      const i = nodes.findIndex(n => topicKey(n.t) === topicKey(title)); if (i < 0) return null;
      kept = i; keptTill = performance.now() + 2500; const n = nodes[i]; n.a = n.was = 1; n.tag.style.opacity = '1'; n.el.classList.add('shown');
      return { hero: n.tag };
    },
  };
}
