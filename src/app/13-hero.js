/* ================= heroes built on the globe (a prototype to choose from) =================
   Will picked the map and then its globe (17 Dec): the box in the middle, the web of topics a visual behind it, and
   names that don't compete with the box. `/?hero=globe|journey|horizon|inside` shows one, `/?hero=now` today's; the
   choice holds for the tab, and a small switcher sits at the foot of the screen. Without it nothing here runs and the
   front page is as it was.
   In all of them the web is drawn on a canvas in plain ink, a kind's colour arrives only with attention, and every
   topic is still a link: an unseen anchor on its dot, named only while it has your attention.
   globe     the one he chose from: a wire globe turns behind the box.
   journey   the globe turns to follow one thread after another, and the ground you pass through lights up.
   horizon   a planet under the box, rolling towards you, with threads leaping into the sky.
   inside    you are at its centre: the topics are the stars around the box. */
import { asksQuestion, routeOf, topicKey } from '../shared/world.js';
import { kattr } from './01-data.js';
import { $, $$, esc, isDark, reducedMotion } from './02-util.js';

const NAMES = { now: 'Today', globe: 'Globe', journey: 'Journey', horizon: 'Horizon', inside: 'Inside' };
/** which hero this tab is looking at: '' when the prototype isn't in play */
export function heroVariant() {
  let v = new URLSearchParams(location.search).get('hero') || '';
  try { if (Object.hasOwn(NAMES, v)) sessionStorage.setItem('dh-hero', v); v = sessionStorage.getItem('dh-hero') || ''; } catch (e) { /* storage refused: the address alone decides */ }
  return Object.hasOwn(NAMES, v) ? v : '';
}
export const heroHTML = (v, { heading, composer, status, cont, intro }) => (!v || v === 'now' ? '' : `<section class="hero hx${intro ? ' intro' : ''}" aria-labelledby="startH"><div class="hx-stage" data-v="${v}"><canvas class="hx-sky" aria-hidden="true"></canvas><div class="hx-nodes" role="group" aria-label="Topics and their threads"></div><div class="hx-core"><div class="hx-top">${heading}</div><div class="hx-mid">${composer}</div><div class="hx-under"><p class="hx-cap" aria-live="polite"></p><div class="hx-foot rise" style="--i:3">${cont}${status}</div></div></div></div>
</section>`);

const TAU = 6.283185307179586;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const out = x => 1 - (1 - clamp(x)) ** 3;
const smooth = x => { const s = clamp(x); return s * s * (3 - 2 * s); };
/* the same "random" every visit, so a layout never reshuffles itself */
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const mix = (p, q, s) => ({ x: p.x + (q.x - p.x) * s, y: p.y + (q.y - p.y) * s });
/* a line drawn only as far as s of its way */
const upTo = (pts, s) => { const f = clamp(s) * (pts.length - 1), i = Math.min(pts.length - 2, f | 0); return [...pts.slice(0, i + 1), mix(pts[i], pts[i + 1], f - i)]; };
const wayAttrs = f => `href="${esc(routeOf({ title: f.t, lens: 'encyclopedic', q: asksQuestion(f.t), ctx: '', bridge: null }))}" data-way="${esc(f.t)}" data-fk="${esc(f.k)}" data-h="${esc(f.h)}"`;

/* ---------- a ball of topics: x runs right, y down, z towards you ---------- */
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const apart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/* the i-th of n points spread evenly between two heights */
const fib = (n, i, lo = -1, hi = 1) => { const y = lo + (i + .5) * (hi - lo) / n, r = Math.sqrt(1 - y * y); return [Math.cos(i * 2.39996) * r, y, Math.sin(i * 2.39996) * r]; };
const ball = (lat, lon) => [Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)];
/* v turned about the axis k */
const turned = (v, k, th) => { const c = Math.cos(th), s = Math.sin(th), d = dot3(k, v) * (1 - c), x = cross(k, v); return [v[0] * c + x[0] * s + k[0] * d, v[1] * c + x[1] * s + k[1] * d, v[2] * c + x[2] * s + k[2] * d]; };
/* how a ball is held: where its three axes point now */
const upright = () => [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
const roll = (B, k, th) => { B[0] = turned(B[0], k, th); B[1] = turned(B[1], k, th); B[2] = turned(B[2], k, th); };
const see = (B, v) => [B[0][0] * v[0] + B[1][0] * v[1] + B[2][0] * v[2], B[0][1] * v[0] + B[1][1] * v[1] + B[2][1] * v[2], B[0][2] * v[0] + B[1][2] * v[1] + B[2][2] * v[2]];
/* the thread from a to b: a great circle, lifted off the surface in the middle by how far it goes */
const arc = (a, b, lift) => { const om = Math.acos(clamp(dot3(a, b), -1, 1)), so = Math.sin(om) || 1; return Array.from({ length: 25 }, (_, i) => { const s = i / 24, p = Math.sin((1 - s) * om) / so, q = Math.sin(s * om) / so, l = 1 + Math.sin(s * Math.PI) * lift * om; return [(a[0] * p + b[0] * q) * l, (a[1] * p + b[1] * q) * l, (a[2] * p + b[2] * q) * l]; }); };

function pen(ctx, S) {
  const set = (c, a, w) => { ctx.globalAlpha = clamp(c === S.ink ? a * S.gain : a); ctx.strokeStyle = ctx.fillStyle = c; ctx.lineWidth = w || 1; };
  const width = text => { ctx.font = `450 12px ${S.font}`; return ctx.measureText(text).width; };
  /* where words have been written on this frame */
  const said = [];
  return {
    fresh() { said.length = 0; },
    path(pts, c, a, w) { set(c, a, w); ctx.beginPath(); pts.forEach((p, i) => (i && !p.gap ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.stroke(); },
    /* a sphere's edge: a hairline, a little shade just inside it and, if asked, a breath of air outside */
    rim(x, y, r, air) {
      set(S.ink, .08); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
      const shade = (from, to, first, last, a) => { const g = ctx.createRadialGradient(x, y, from, x, y, to); g.addColorStop(0, first); g.addColorStop(1, last); ctx.globalAlpha = a * S.gain; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, Math.max(from, to), 0, TAU); if (from >= r) ctx.arc(x, y, r, 0, TAU, true); ctx.fill(); };
      shade(r * .72, r, 'transparent', S.ink, .045);
      if (air) shade(r, r * 1.07, S.ink, 'transparent', S.gain > 1.5 ? air : air * .55);
    },
    dot(p, r, c, a) { set(c, a); ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); ctx.fill(); },
    ring(x, y, r, a) { set(S.ink, a); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke(); },
    /* many small points at once, {x, y, a}: gathered into a few strengths so they go down in a few strokes */
    specks(pts, size, c = S.ink) {
      const bins = [[], [], [], [], [], [], [], []];
      pts.forEach(p => { if (p.a > .012) bins[Math.min(7, (p.a * 16) | 0)].push(p); });
      bins.forEach((bin, k) => { set(c, (k + .7) / 16); ctx.beginPath(); bin.forEach(p => ctx.rect(p.x - size / 2, p.y - size / 2, size, size)); ctx.fill(); });
    },
    /* why two topics belong together, written along their line, always upright: at its middle, or a little to either
       side, wherever it runs into neither other words nor the box. A line too short for its words goes without them */
    along(pts, text, a) {
      const end = pts[pts.length - 1], w = width(text);
      if (a <= 0 || w > Math.hypot(end.x - pts[0].x, end.y - pts[0].y) - 12) return;
      for (const where of [.5, .68, .32]) {
        const m = Math.round((pts.length - 1) * where), here = pts[m], p = pts[m - 1], q = pts[m + 1]; let turn = Math.atan2(q.y - p.y, q.x - p.x);
        if (turn > Math.PI / 2) turn -= Math.PI; if (turn < -Math.PI / 2) turn += Math.PI;
        const bw = Math.abs(w * Math.cos(turn)) + 14 * Math.abs(Math.sin(turn)), bh = Math.abs(w * Math.sin(turn)) + 14 * Math.abs(Math.cos(turn));
        if (Math.abs(turn) > .9 || here.gap || S.q(here) < 1.2 || said.some(o => Math.abs(o.x - here.x) < (o.w + bw) / 2 && Math.abs(o.y - here.y) < (o.h + bh) / 2)) continue;
        said.push({ x: here.x, y: here.y, w: bw, h: bh });
        set(S.ink, a); ctx.save(); ctx.translate(here.x, here.y); ctx.rotate(turn); ctx.font = `450 12px ${S.font}`; ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.lineWidth = 5; ctx.strokeStyle = S.bg; ctx.strokeText(text, 0, -7); ctx.fillText(text, 0, -7); ctx.restore();
        return;
      }
    },
  };
}
/* the threads of whatever has your attention, each with why */
function lit(S) {
  const ids = S.hover >= 0 ? [S.hover] : S.hits;
  S.edges.forEach(e => {
    const a = ids.includes(e.a), b = ids.includes(e.b); if (ids.length === 1 ? !(a || b) : !(a && b)) return;
    S.draw.path(e.pts, S.nodes[a ? e.b : e.a].c, .8, 1.4); if (ids.length === 1) S.draw.along(e.pts, e.l, .72);
  });
}
/* a dot for every topic in sight: ink until it has your attention or you have read it */
function dots(S, size = /** @type {(n: any) => number[]} */ (() => [2.4, .3])) {
  S.nodes.forEach((n, i) => {
    if (n.gone) return;
    const [r, a] = size(n), on = i === S.hover || S.hits.includes(i) || n.a > .3;
    S.draw.dot(n, on ? r + 1.6 : r, on || n.read ? n.c : S.ink, on ? 1 : n.read ? Math.min(1, a * 2.4) : a);
    if (on) S.draw.dot(n, r + 7, n.c, .16);
  });
}
/* puts a topic's link on its dot; one behind the ball, or off the stage, is out of the pointer's reach */
function stand(S, n, p, gone) {
  const edge = S.narrow ? 10 : 40;
  n.x = p.x; n.y = p.y; n.d = p.d; n.gone = gone;
  n.back = gone || p.z < -.05 || p.x < edge || p.x > S.W - edge || p.y < 16 || p.y > (S.narrow ? S.H - 14 : S.H * .9);
  S.place(n);
}

/* which topic takes which spot: swap pairs for as long as it makes the threads cheaper */
function settle(tied, price) {
  const at = tied.map((_, i) => i), cost = i => tied[i].reduce((sum, j) => sum + price(at[i], at[j]), 0);
  for (let pass = 0; pass < 6; pass++) for (let i = 0; i < at.length; i++) for (let j = i + 1; j < at.length; j++) {
    const before = cost(i) + cost(j); [at[i], at[j]] = [at[j], at[i]]; if (cost(i) + cost(j) >= before - .01) [at[i], at[j]] = [at[j], at[i]];
  }
  return at;
}
/* the topics on a set of spots, tied ones as near to `gap` of each other as they'll go */
function seat(S, slots, gap = 0) {
  const at = settle(S.nodes.map((_, i) => S.touching(i).map(e => (e.a === i ? e.b : e.a))), (i, j) => Math.abs(apart(slots[i], slots[j]) - gap));
  return S.nodes.map((_, i) => slots[at[i]]);
}
/* a drag: how far the pointer has come since it was last asked */
function hand() {
  let last = null;
  return {
    grab(e) { last = e; }, drop() { last = null; }, on: () => !!last,
    moved(e) { if (!last) return null; const d = [e.clientX - last.clientX, e.clientY - last.clientY]; last = e; return d; },
  };
}
/* what should be brought into sight: what's typed, or what the keyboard is on */
const wanted = S => (S.hits.length ? S.hits[0] : S.seek);
/* now and then a light runs one thread that can be seen, and the far end is named */
function hopper(S) {
  let hop = null, wait = 500;
  return {
    stop() { hop = null; },
    draw(dt) {
      if (S.hover >= 0 || S.hits.length) { hop = null; return; }
      if (!hop) {
        wait -= dt; if (wait > 0 && S.motion) return;
        const sight = i => !S.nodes[i].back && S.q(S.nodes[i]) > 1.15, open = S.edges.filter(e => sight(e.a) && sight(e.b) && S.q(e.pts[12]) > 1.15);
        const e = open[(Math.random() * open.length) | 0]; if (!e) { wait = 400; return; }
        hop = { e, flip: Math.random() < .5, t: S.motion ? 0 : 1700 };
      }
      hop.t += S.motion ? dt : 0;
      const P = S.draw, pts = hop.flip ? [...hop.e.pts].reverse() : hop.e.pts, from = S.nodes[hop.flip ? hop.e.b : hop.e.a], to = S.nodes[hop.flip ? hop.e.a : hop.e.b];
      const s = smooth(hop.t / 1700), fade = 1 - out((hop.t - 3100) / 900), line = upTo(pts, s), head = line[line.length - 1];
      P.path(line, to.c, .85 * fade, 1.6);
      if (s < .995) { P.dot(head, 3, to.c, 1); P.dot(head, 12, to.c, .2); }
      if (fade > .4) { from.want = .5; if (s > .9) to.want = .9; }
      if (hop.t > 4000) { hop = null; wait = 300; }
    },
  };
}

/* ---------- globe: the topics turn behind the box ---------- */
function globe(S) {
  const N = S.nodes, h = hand(), B = upright(), TILT = -.42;
  const home = seat(S, N.map((_, i) => fib(N.length, i, -.93, .25)));
  const dust = Array.from({ length: 520 }, (_, i) => fib(520, i));
  const grid = [...Array.from({ length: 12 }, (_, m) => Array.from({ length: 37 }, (_, i) => ball((i / 36 - .5) * Math.PI, m * Math.PI / 6))), ...[-2, -1, 0, 1, 2].map(l => Array.from({ length: 73 }, (_, i) => ball(l * Math.PI / 6, i / 72 * TAU)))];
  /* each thread is an arc over the surface, lifted a little in the middle */
  S.edges.forEach(e => { e.arc = Array.from({ length: 21 }, (_, i) => { const s = i / 20, v = home[e.a].map((p, k) => p * (1 - s) + home[e.b][k] * s), l = (1 + Math.sin(s * Math.PI) * .07) / (Math.hypot(v[0], v[1], v[2]) || 1); return v.map(p => p * l); }); });
  let yaw = .6, pitch = TILT, spin = 0, named = -1, until = 0, R = 0, cx = 0, cy = 0;
  const project = v => { const p = see(B, v); return { x: cx + p[0] * R, y: cy + p[1] * R, z: p[2], d: clamp((p[2] + 1) / 2) }; };
  const near = a => Math.atan2(Math.sin(a), Math.cos(a));
  return {
    /* a world bigger than the screen on a wide page: its top rises behind the box */
    layout() { R = S.narrow ? S.W * .8 : Math.min(S.W * .47, S.H * .86); cx = S.core.x; cy = (S.narrow ? 20 : S.H * .07) + R; until = 0; },
    grab(e) { h.grab(e); spin = 0; },
    drop: h.drop,
    drag(e) { const d = h.moved(e); if (!d) return false; yaw += d[0] / R; pitch = clamp(pitch - d[1] / R, -1.1, .6); spin = d[0] / R; return true; },
    draw(dt) {
      const P = S.draw, seek = wanted(S), to = home[seek];
      if (to) {
        /* bring it up above the box, where it can be seen */
        const k = S.motion ? .08 : 1;
        yaw += near(Math.atan2(-to[0], to[2]) - yaw) * k; pitch += (Math.atan2(to[1], Math.hypot(to[0], to[2])) + .86 - pitch) * k;
      } else if (!h.on() && S.motion) { if (S.hover < 0) { yaw += dt * .000035 + spin; pitch += (TILT - pitch) * .01; } spin *= .93; }
      B.splice(0, 3, ...upright()); roll(B, [0, 1, 0], yaw); roll(B, [1, 0, 0], pitch);
      P.rim(cx, cy, R);
      grid.forEach(line => { const pts = line.map(project); P.path(pts, S.ink, .022); P.path(pts.map((p, i) => ({ x: p.x, y: p.y, gap: p.z <= 0 || !i || pts[i - 1].z <= 0 })), S.ink, .045); });
      dust.forEach(v => { const p = project(v); if (p.z > -.35) P.dot(p, 1.1, S.ink, .05 + .16 * p.d * p.d); });
      S.edges.forEach(e => { e.pts = e.arc.map(project); const d = e.pts[10].d; P.path(e.pts, S.ink, .03 + .24 * d * d * d); });
      N.forEach((n, i) => stand(S, n, project(home[i]), false));
      lit(S);
      /* one name at a time, faintly, among those facing you */
      until -= dt;
      if (until <= 0) { const front = N.map((_, i) => i).filter(i => i !== named && !N[i].back && N[i].d > .6 && S.q(N[i]) > 1.35); named = front.length ? front[(Math.random() * front.length) | 0] : -1; until = 3400; }
      if (N[named] && !h.on() && S.hover < 0 && !S.hits.length && !N[named].back && until > 500) N[named].want = .72;
      dots(S, n => [1.9 + 2.4 * n.d * n.d, .12 + .55 * n.d * n.d * n.d]);
    },
  };
}

/* ---------- journey: the globe turns to follow one thread after another ---------- */
function journey(S) {
  const N = S.nodes, h = hand(), B = upright(), GO = 2100, HOLD = 2700;
  const home = seat(S, N.map((_, i) => fib(N.length, i)), 1.1);
  const skin = Array.from({ length: 2600 }, (_, i) => fib(2600, i));
  /* the ground round each topic: it lights in the topic's colour as you pass through */
  const land = home.map(c => skin.filter(v => dot3(v, c) > .972)), glow = N.map(n => (n.read ? .3 : 0));
  S.edges.forEach(e => { e.arc = arc(home[e.a], home[e.b], .1); });
  let R = 0, cx = 0, cy = 0, at = Math.max(0, N.findIndex(n => n.t === 'Black holes')), leg = null, past = [], recent = [], t = 0, turn = 0;
  const project = v => { const p = see(B, v); return { x: cx + p[0] * R, y: cy + p[1] * R, z: p[2], d: clamp((p[2] + 1) / 2) }; };
  /* the places round the box a topic is brought to, taken in turn */
  const place = () => { const [x, y] = (S.narrow ? [[.36, -.86], [-.36, .86], [-.36, -.86], [.36, .86]] : [[.78, -.4], [-.7, .57], [-.78, -.4], [.7, .57]])[turn++ % 4]; return [x, y, Math.sqrt(1 - x * x - y * y)]; };
  /* the turn that takes a topic from where it shows now to where it should */
  const toward = (i, to) => { const p = see(B, home[i]), k = cross(p, to); return { k: unit(k), th: Math.atan2(Math.hypot(k[0], k[1], k[2]), dot3(p, to)) }; };
  const line = l => { const pts = l.e.arc.map(project); return l.e.a === l.from ? pts : pts.reverse(); };
  function next() {
    const ways = i => S.touching(i).map(e => ({ e, to: e.a === i ? e.b : e.a })).filter(o => !recent.includes(o.to));
    let from = at, open = ways(from);
    if (!open.length) { recent = []; past = []; const starts = N.map((_, i) => i).filter(i => i !== at && ways(i).length > 1); from = starts[(Math.random() * starts.length) | 0] ?? 0; open = ways(from); }
    const far = open.filter(o => dot3(home[from], home[o.to]) < .72), pick = far.length ? far : open;
    const o = pick[(Math.random() * pick.length) | 0]; if (!o) return null;
    recent = [...recent, from, o.to].slice(-12); glow[from] = Math.max(glow[from], .8);
    return { from, to: o.to, e: o.e, ...toward(o.to, place()), done: 0 };
  }
  return {
    light: 1.25,
    clear: [1.2, 1.3],
    layout() { R = S.narrow ? S.W * .62 : Math.min(S.H * .485, S.W * .34); cx = S.core.x; cy = S.core.y; leg = null; past = []; recent = []; },
    grab: h.grab, drop: h.drop,
    /* a hand on the globe ends the leg it was on; the next sets off from where that one led */
    drag(e) { const d = h.moved(e); if (!d) return false; roll(B, [0, 1, 0], d[0] / R); roll(B, [1, 0, 0], -d[1] / R); leg = null; t = 0; return true; },
    draw(dt) {
      const P = S.draw, seek = wanted(S);
      if (seek >= 0) { const { k, th } = toward(seek, unit([0, -.83, .56])); roll(B, k, th * (S.motion ? .08 : 1)); leg = null; past = []; recent = []; at = seek; }
      /* it holds still as the pointer closes on a dot, so that one can be caught */
      else if (S.hover < 0 && S.near < 0 && !h.on()) {
        t += S.motion ? dt : 0;
        if (!leg || t > GO + HOLD) { if (leg) past = [leg, ...past].slice(0, 6); leg = next(); if (leg) at = leg.to; t = S.motion ? 0 : GO; }
        if (leg) { const s = smooth(t / GO); roll(B, leg.k, leg.th * (s - leg.done)); leg.done = s; }
      }
      P.rim(cx, cy, R, .05);
      const ground = [];
      skin.forEach(v => { const p = project(v); if (p.z > -.2) ground.push({ x: p.x, y: p.y, a: .09 + .32 * Math.max(0, p.z) }); });
      P.specks(ground, 1.8);
      N.forEach((n, i) => {
        glow[i] = Math.max(n.read ? .3 : 0, glow[i] - (S.motion ? dt / 24000 : 0));
        if (glow[i] > .03) P.specks(land[i].map(project).filter(p => p.z > -.05).map(p => ({ x: p.x, y: p.y, a: glow[i] * (.1 + .42 * Math.max(0, p.z)) })), 2.4, n.c);
      });
      S.edges.forEach(e => { e.pts = e.arc.map(project); const d = e.pts[12].d; P.path(e.pts, S.ink, .02 + .2 * d * d * d); });
      past.forEach((l, i) => P.path(line(l), N[l.to].c, .44 - i * .065, 1.2));
      N.forEach((n, i) => { const p = project(home[i]); stand(S, n, p, p.z < -.2); });
      if (leg) {
        const s = S.motion ? smooth(t / GO) : 1, pts = line(leg), drawn = upTo(pts, s), head = drawn[drawn.length - 1], to = N[leg.to];
        P.path(drawn, to.c, .95, 2);
        if (s < .995) { P.dot(head, 3.2, to.c, 1); P.dot(head, 13, to.c, .18); }
        if (!S.narrow) P.along(pts, leg.e.l, S.motion ? .68 * out((t - GO) / 600) * (1 - out((t - GO - HOLD + 500) / 500)) : .68);
        N[leg.from].want = .55;
        if (s > .9) { to.want = .95; glow[leg.to] = Math.min(1, glow[leg.to] + (S.motion ? dt / 600 : 1)); }
      }
      lit(S);
      dots(S, n => [1.8 + 2.4 * n.d * n.d, .14 + .55 * n.d * n.d * n.d]);
    },
  };
}

/* ---------- horizon: a planet under the box, rolling towards you ---------- */
function horizon(S) {
  const N = S.nodes, h = hand(), B = upright(), X = [1, 0, 0], hops = hopper(S), up = v => [v[0] * 1.06, v[1] * 1.06, v[2] * 1.06];
  let R = 0, cx = 0, cy = 0, home = [], moons = [], skin = [], stars = [], wheel = 0;
  /* a point of the sky: so far from the planet's centre, so far round from straight up */
  const aloft = (r, a) => ({ x: cx + Math.sin(a) * r, y: cy - Math.cos(a) * r });
  const project = v => { const p = see(B, v); return { x: cx + p[0] * R, y: cy + p[1] * R, z: p[2], d: clamp(p[2]) }; };
  /* out of sight: round the back, with the planet standing in front */
  const hidden = p => p.z < 0 && Math.hypot(p.x - cx, p.y - cy) < R;
  const solid = line => { let was = false; return line.map(v => { const p = project(v), gone = hidden(p), q = { x: p.x, y: p.y, z: p.z, gap: gone || was }; was = gone; return q; }); };
  return {
    light: 1.25,
    clear: [1.05, 1.18],
    layout() {
      const rnd = seeded(5), band = S.narrow ? .36 : .66, grains = S.narrow ? 7000 : 15000;
      R = S.narrow ? S.W * 1.02 : Math.max(620, S.W * .62); cx = S.core.x; cy = S.core.y + S.core.ry * (S.narrow ? 1.04 : .7) + R;
      /* the topics ride a belt round the way it rolls, so some are always coming over the top */
      home = seat(S, N.map((_, i) => { const x = (((i * .618034) % 1) * 2 - 1) * band, r = Math.sqrt(1 - x * x), th = i / N.length * TAU; return [x, -Math.cos(th) * r, Math.sin(th) * r]; }));
      S.edges.forEach(e => { e.arc = arc(home[e.a], home[e.b], .26).map(up); });
      /* the small pages round each topic: every page opens more */
      moons = []; home.forEach(c => { for (let k = 0; k < 5; k++) moons.push([c, unit([c[0] + (rnd() - .5) * .34, c[1] + (rnd() - .5) * .34, c[2] + (rnd() - .5) * .34])]); });
      /* the ground is thick near a topic and thin between */
      skin = []; for (let i = 0; i < grains; i++) { const v = fib(grains, i); if (Math.abs(v[0]) < band + .24) skin.push({ v, w: .34 + .66 * smooth((home.reduce((m, c) => Math.max(m, dot3(c, v)), -1) - .95) / .05) }); }
      stars = Array.from({ length: S.narrow ? 90 : 260 }, () => [R * (1.04 + .7 * rnd()), rnd() * 2, .08 + .3 * rnd() ** 2]);
      hops.stop();
    },
    grab: h.grab, drop: h.drop,
    drag(e) { const d = h.moved(e); if (!d) return false; roll(B, X, -(d[0] + d[1]) / R); hops.stop(); return true; },
    draw(dt) {
      const P = S.draw, seek = wanted(S);
      if (seek >= 0) {
        /* roll until it stands just under the box */
        const p = see(B, home[seek]), r = Math.hypot(p[1], p[2]), y = clamp((S.core.y + S.core.ry + 24 - cy) / R, -r * .995, r);
        const th = Math.atan2(Math.sqrt(r * r - y * y), y) - Math.atan2(p[2], p[1]);
        roll(B, X, Math.atan2(Math.sin(th), Math.cos(th)) * (S.motion ? .08 : 1));
      } else if (!h.on() && S.hover < 0 && S.near < 0 && S.motion) roll(B, X, -dt * .000028);
      /* the sky over it: a slow wheel of points, and the paths round the planet, each with something on it */
      wheel += S.motion ? dt * .000012 : 0;
      P.specks(stars.map(([r, at, a]) => ({ ...aloft(r, (at + wheel) % 2 - 1), a })), 1.6);
      [1.14, 1.31, 1.52].forEach((k, i) => { P.ring(cx, cy, R * k, .06 - i * .012); P.dot(aloft(R * k, (i * .77 + wheel * (7 - i * 2)) % 1.3 - .65), 2.2, S.ink, .3); });
      P.rim(cx, cy, R, .09);
      const ground = [];
      skin.forEach(({ v, w }) => { const p = project(v); if (p.z > -.02 && p.y < S.H + 4 && p.x > -4 && p.x < S.W + 4) ground.push({ x: p.x, y: p.y, a: (.17 + .24 * p.z) * w }); });
      P.specks(ground, 1.8);
      moons.forEach(([from, to]) => { const a = project(from), b = project(to); if (a.z > 0 && b.z > 0 && Math.min(a.y, b.y) < S.H) { P.path([a, b], S.ink, .1); P.dot(b, 1.5, S.ink, .34); } });
      S.edges.forEach(e => { e.pts = solid(e.arc); P.path(e.pts, S.ink, .07 + .14 * Math.max(0, e.pts[12].z)); });
      N.forEach((n, i) => { const p = project(up(home[i])), gone = hidden(p) || p.y > S.H - 4; stand(S, n, p, gone); n.back = gone || p.y > S.H * .9 || p.x < 10 || p.x > S.W - 10; });
      hops.draw(dt);
      lit(S);
      dots(S, n => [2.2 + 1.8 * n.d, .32 + .34 * n.d]);
    },
  };
}

/* ---------- inside: at the centre of it, the topics all around ---------- */
function inside(S) {
  const N = S.nodes, h = hand(), hops = hopper(S), rnd = seeded(3);
  const stars = Array.from({ length: 1700 }, (_, i) => ({ v: fib(1700, i), a: .16 + .34 * rnd() ** 2, at: rnd() * TAU }));
  const grid = [...Array.from({ length: 16 }, (_, m) => Array.from({ length: 33 }, (_, i) => ball((i / 32 - .5) * 2.6, m * Math.PI / 8))), ...[-2, -1, 0, 1, 2].map(l => Array.from({ length: 97 }, (_, i) => ball(l * Math.PI / 7, i / 96 * TAU)))];
  let home = [], moons = [];
  /* a tall screen sees a taller band of the sky, so the topics spread taller there */
  function hang(tall) {
    home = seat(S, N.map((_, i) => { const y = (((i * .618034) % 1) - .5) * tall, r = Math.sqrt(1 - y * y), th = i / N.length * TAU; return [Math.sin(th) * r, y, Math.cos(th) * r]; }));
    S.edges.forEach(e => { e.arc = arc(home[e.a], home[e.b], 0); });
    /* two short runs of small stars leave each topic, like the limbs of a constellation: every page opens more */
    const rnd = seeded(9);
    moons = home.flatMap(c => [0, 1].flatMap(side => {
      const way = unit(cross(c, [rnd() - .5, rnd() - .5, rnd() - .5])); let from = c;
      return Array.from({ length: 3 }, () => { const end = unit(from.map((v, k) => v + way[k] * (side ? -.09 : .11) + (rnd() - .5) * .15)), step = [from, end]; from = end; return step; });
    }));
  }
  let B = upright(), yaw = .4, pitch = 0, lean = 0, tip = 0, f = 0, cx = 0, cy = 0, clock = 0;
  /* a camera at the centre: what is behind it, or far round to a side, isn't drawn */
  const project = v => { const p = see(B, v), z = p[2], gone = z < .24; return { x: gone ? cx : cx + f * p[0] / z, y: gone ? cy : cy + f * p[1] / z, z, d: clamp(z), gone }; };
  const chart = line => { let was = false; return line.map(v => { const p = project(v), q = { x: p.x, y: p.y, gap: p.gone || was }; was = p.gone; return q; }); };
  return {
    light: 1.45,
    /* a phone is mostly box: the sky may come closer to it there */
    layout() { this.clear = S.narrow ? [1.12, 1.02] : [1.3, 1.36]; f = S.narrow ? S.W * .62 : S.W * .34; cx = S.core.x; cy = S.core.y; hang(S.narrow ? 1.6 : 1.1); hops.stop(); },
    grab: h.grab, drop: h.drop,
    drag(e) { const d = h.moved(e); if (!d) return false; yaw += d[0] / f; pitch = clamp(pitch - d[1] / f, -.6, .6); hops.stop(); return true; },
    draw(dt) {
      const P = S.draw, to = home[wanted(S)];
      clock += S.motion ? dt : 0;
      if (to) {
        /* turn to face it, a little above the box */
        const k = S.motion ? .08 : 1, turn = Math.atan2(-to[0], to[2]) - yaw;
        yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * k;
        pitch += (Math.atan2(1, (S.core.y - S.core.ry - 20 - cy) / f) - Math.atan2(Math.hypot(to[0], to[2]), to[1]) - pitch) * k;
      } else if (!h.on() && S.hover < 0 && S.near < 0 && S.motion) { yaw += dt * .000024; pitch *= .995; }
      /* the view leans a little towards the pointer, which gives the sky its depth */
      const still = !S.mouse || S.hover >= 0 || S.near >= 0 || !S.motion;
      lean += ((still ? lean : (S.mouse.x - cx) / S.W * .14) - lean) * .05; tip += ((still ? tip : (S.mouse.y - cy) / S.H * .1) - tip) * .05;
      B = upright(); roll(B, [0, 1, 0], yaw - lean); roll(B, [1, 0, 0], pitch + tip);
      grid.forEach(line => P.path(chart(line), S.ink, .065));
      const sky = [];
      stars.forEach(s => { const p = project(s.v); if (!p.gone) sky.push({ x: p.x, y: p.y, a: s.a * (1 + .4 * Math.sin(clock / 700 + s.at)) }); });
      P.specks(sky, 1.6);
      moons.forEach(([from, end]) => { const a = project(from), b = project(end); if (!a.gone && !b.gone) { P.path([a, b], S.ink, .17); P.dot(b, 1.6, S.ink, .42); } });
      S.edges.forEach(e => { e.pts = chart(e.arc); P.path(e.pts, S.ink, .13); });
      N.forEach((n, i) => { const p = project(home[i]); stand(S, n, p, p.gone); });
      hops.draw(dt);
      lit(S);
      /* each topic is a star with a little light round it */
      N.forEach(n => { if (!n.gone) P.dot(n, 9, S.ink, .035); });
      dots(S, n => [2.2 + 1.6 * n.d, .5]);
    },
  };
}

/* ---------- what they share ---------- */
let STOP = [];
const listen = (el, ev, fn) => { el.addEventListener(ev, fn); STOP.push(() => el.removeEventListener(ev, fn)); };

function sky(stage, data, read, make) {
  const canvas = $('.hx-sky', stage), ctx = canvas.getContext('2d'), host = $('.hx-nodes', stage), cap = $('.hx-cap', stage), box = $('#seedIn');
  const nodes = data.topics.map(f => ({ t: f.t, k: f.k, h: f.h, x: 0, y: 0, a: 0, want: 0, read: read.has(topicKey(f.t)) }));
  const at = new Map(nodes.map((n, i) => [n.t, i]));
  const edges = data.threads.filter(e => at.has(e.a) && at.has(e.b)).map(e => ({ a: at.get(e.a), b: at.get(e.b), l: e.l, pts: [] }));
  const S = { nodes, edges, W: 0, H: 0, narrow: false, core: null, hover: -1, seek: -1, near: -1, hits: [], mouse: null, motion: !reducedMotion(), ink: '', bg: '', font: '', gain: 1 };
  S.draw = pen(ctx, S);
  S.touching = i => edges.filter(e => e.a === i || e.b === i);
  /* how far out of the box's clearing a point is: under 1 is inside it */
  S.q = p => Math.hypot((p.x - S.core.x) / S.core.rx, (p.y - S.core.y) / S.core.ry);
  S.place = n => { n.el.style.transform = `translate(${clamp(n.x, 0, S.W).toFixed(1)}px,${clamp(n.y, 0, S.H).toFixed(1)}px)`; };
  host.innerHTML = nodes.map((n, i) => `<a class="hx-n" ${wayAttrs(n)}${kattr(n.k)} tabindex="${i ? -1 : 0}"><span>${esc(n.t)}</span></a>`).join('');
  $$('.hx-n', host).forEach((el, i) => { nodes[i].el = el; nodes[i].tag = el.firstChild; });
  const view = make(S);

  const paint = () => { const cs = getComputedStyle(stage); S.ink = cs.getPropertyValue('--ink').trim(); S.bg = getComputedStyle(document.body).backgroundColor; S.gain = isDark() ? 1.8 : view.light || 1; S.font = cs.fontFamily; nodes.forEach(n => { n.c = getComputedStyle(n.el).getPropertyValue('--kc').trim() || S.ink; }); };
  const clearing = () => {
    const s = stage.getBoundingClientRect(), head = $('.hx-top', stage).getBoundingClientRect(), form = $('.composer', stage).getBoundingClientRect(), under = $('.hx-under', stage).getBoundingClientRect();
    const t = head.top - s.top, b = Math.max(under.bottom, form.bottom) - s.top;
    S.core = { x: form.left - s.left + form.width / 2, y: (t + b) / 2, rx: form.width / 2, ry: (b - t) / 2 };
  };
  /* the web thins to nothing behind the box, its heading and the line under it */
  const clearAway = () => {
    const c = S.core, [kx, ky] = view.clear || [1.38, 1.42]; ctx.save(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'destination-out'; ctx.translate(c.x, c.y); ctx.scale(c.rx * kx, c.ry * ky);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, '#000'); g.addColorStop(.64, 'rgba(0,0,0,.92)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(-1, -1, 2, 2); ctx.restore();
  };
  /* names: only for what has your attention, what sits under the pointer, and what the view itself is showing */
  const names = dt => {
    let near = -1, best = 56;
    if (S.mouse) nodes.forEach((n, i) => { const d = Math.hypot(n.x - S.mouse.x, n.y - S.mouse.y); if (!n.back && d < best) { best = d; near = i; } });
    const with_ = S.hover >= 0 ? new Set(S.touching(S.hover).flatMap(e => [e.a, e.b])) : null;
    S.near = near;
    nodes.forEach((n, i) => {
      const on = i === S.hover || S.hits.includes(i), tie = !on && with_?.has(i);
      let w = on ? 1 : tie ? .72 : i === near ? .8 : n.want;
      if (!on && !tie) w *= clamp((S.q(n) - .95) / .3);
      if (n.gone || (n.back && !on)) w = 0;
      n.a += (w - n.a) * (S.motion ? Math.min(1, dt / 130) : 1);
      const a = n.a < .02 ? 0 : n.a;
      if (a !== n.was && (a === 0 || Math.abs(a - (n.was || 0)) > .015)) { n.was = a; n.tag.style.opacity = a.toFixed(2); }
      /* a name reads outward from the box, unless that would run off the page */
      const flip = (n.x < S.core.x && n.x > 150) || n.x > S.W - 150;
      if (flip !== n.flip) n.el.classList.toggle('flip', (n.flip = flip));
      /* a dot nobody can see (behind the ball, or cleared away from the box) isn't there for the pointer either */
      n.el.classList.toggle('on', on); n.el.classList.toggle('shown', a > .4); n.el.classList.toggle('back', !!n.back || (!on && !tie && S.q(n) < 1));
    });
  };

  let raf = 0, last = 0, seen = true, alive = true;
  const frame = now => {
    raf = 0; if (!alive || !S.core) return;
    /* sixty frames a second are plenty for motion this slow, and a faster screen is spared the rest */
    if (last && now - last < 15) { raf = requestAnimationFrame(frame); return; }
    const dt = Math.min(64, last ? now - last : 16); last = now;
    ctx.clearRect(0, 0, S.W, S.H); S.draw.fresh(); nodes.forEach(n => { n.want = 0; });
    view.draw(dt); ctx.globalAlpha = 1; clearAway(); names(dt);
    if (S.motion && seen && !document.hidden) raf = requestAnimationFrame(frame); else last = 0;
  };
  const wake = () => { if (!raf && alive) raf = requestAnimationFrame(frame); };
  const size = () => {
    const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
    clearing();
    if (w !== S.W || h !== S.H) {
      S.W = w; S.H = h; S.narrow = w < 700; const d = Math.min(2, devicePixelRatio || 1);
      canvas.width = w * d; canvas.height = h * d; ctx.setTransform(d, 0, 0, d, 0, 0); view.layout();
    }
    wake();
  };

  const told = i => { const n = nodes[i]; cap.innerHTML = n ? `<a ${wayAttrs(n)}${kattr(n.k)}>${esc(n.t)}</a> ${esc(n.h)}` : ''; };
  const rest = () => told(S.hits.length === 1 ? S.hits[0] : -1);
  const which = e => { const a = e.target.closest('.hx-n'); return a ? at.get(a.dataset.way) : -1; };
  let touch = false, tapped = -1;
  const over = e => { const i = which(e); if (i < 0) return; S.hover = i; if (e.type === 'focusin' && e.target.matches(':focus-visible')) S.seek = i; told(i); wake(); };
  const off = e => { if (which(e) >= 0 && !touch) { S.hover = S.seek = -1; rest(); wake(); } };
  listen(host, 'pointerover', over); listen(host, 'focusin', over); listen(host, 'pointerout', off); listen(host, 'focusout', off);
  listen(host, 'pointerdown', e => { touch = e.pointerType === 'touch'; });
  /* a finger has no hover: the first tap names a dot, the second opens it */
  listen(host, 'click', e => { const i = which(e); if (touch && i >= 0 && tapped !== i) { e.preventDefault(); e.stopPropagation(); tapped = i; S.hover = i; told(i); wake(); } });
  listen(host, 'keydown', e => {
    const d = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key], i = which(e); if (!d || i < 0) return;
    e.preventDefault(); e.stopPropagation();
    const to = nodes[(i + d + nodes.length) % nodes.length];
    nodes[i].el.tabIndex = -1; to.el.tabIndex = 0; to.el.focus({ preventScroll: true });
  });
  listen(stage, 'pointerdown', e => { if (e.target !== canvas) return; if (tapped >= 0) { tapped = -1; S.hover = -1; rest(); } view.grab(e); wake(); });
  listen(stage, 'pointermove', e => {
    if (view.drag(e)) wake();
    if (e.pointerType === 'touch') return; const s = stage.getBoundingClientRect(); S.mouse = { x: e.clientX - s.left, y: e.clientY - s.top }; wake();
  });
  listen(stage, 'pointerleave', () => { S.mouse = null; view.drop(); wake(); });
  listen(window, 'pointerup', () => view.drop()); listen(window, 'pointercancel', () => view.drop());
  if (box) listen(box, 'input', () => {
    const q = topicKey(box.value); S.hits = q.length < 3 ? [] : nodes.map((n, i) => [topicKey(n.t), i]).filter(([k]) => k.includes(q) || q.includes(k)).map(([, i]) => i);
    S.hover = S.seek = -1; rest(); wake();
  });
  listen(document, 'visibilitychange', wake);
  const themed = () => { paint(); wake(); };
  listen(matchMedia('(prefers-color-scheme: dark)'), 'change', themed);
  const mo = new MutationObserver(themed); mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  const ro = new ResizeObserver(size); ro.observe(stage); ro.observe($('.composer', stage));
  const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); }); io.observe(stage);
  STOP.push(() => { alive = false; cancelAnimationFrame(raf); mo.disconnect(); ro.disconnect(); io.disconnect(); });
  paint(); size();
}

/** @param {string} v @param {{ front: () => Promise<any>, read: Set<string> }} o */
export function mountHero(v, { front, read }) {
  stopHero(); if (!v) return;
  document.body.dataset.hero = v;
  const bar = document.createElement('nav'); bar.className = 'hero-switch'; bar.setAttribute('aria-label', 'Heroes');
  bar.innerHTML = Object.entries(NAMES).map(([k, n]) => `<a href="/?hero=${k}" aria-current="${k === v}">${n}</a>`).join('');
  document.body.appendChild(bar); STOP.push(() => bar.remove());
  /* a full load, so each hero arrives as a first visit would see it */
  listen(bar, 'click', e => { const a = e.target.closest('a'); if (a) { e.preventDefault(); e.stopPropagation(); location.assign(a.getAttribute('href')); } });
  const stage = $('#view .hx-stage'); if (!stage) return;
  let gone = false; STOP.push(() => { gone = true; });
  front().then(d => d && document.fonts.ready.then(() => { if (!gone) sky(stage, d, read, { globe, journey, horizon, inside }[v]); }));
}
export function stopHero() { STOP.splice(0).forEach(f => f()); delete document.body.dataset.hero; }
