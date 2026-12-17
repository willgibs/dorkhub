/* ================= three heroes built on the map (a prototype to choose from) =================
   Will picked the map (17 Dec) and asked for three more ideas from it: the box in the middle, the web of topics a
   visual behind it, and names that don't compete with the box. `/?hero=trail|branches|globe` shows one, `/?hero=now`
   today's; the choice holds for the tab, and a small switcher sits at the foot of the screen. Without it nothing here
   runs and the front page is as it was.
   In all three the web is drawn on a canvas in plain ink, a kind's colour arrives only with attention, and every
   topic is still a link: an unseen anchor on its dot, named only while it has your attention.
   trail     one thread at a time is followed to the next, with why the two belong together written along it.
   branches  every line starts at the box; a signal runs out along one branch at a time.
   globe     the topics turn slowly behind the box; the faint points are pages nobody has opened yet. */
import { asksQuestion, routeOf, topicKey } from '../shared/world.js';
import { kattr } from './01-data.js';
import { $, $$, esc, isDark, reducedMotion } from './02-util.js';

const NAMES = { now: 'Today', trail: 'Trail', branches: 'Branches', globe: 'Globe' };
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
/* the same "random" every visit, so a layout never reshuffles itself */
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const mix = (p, q, s) => ({ x: p.x + (q.x - p.x) * s, y: p.y + (q.y - p.y) * s });
/* a line drawn only as far as s of its way */
const upTo = (pts, s) => { const f = clamp(s) * (pts.length - 1), i = Math.min(pts.length - 2, f | 0); return [...pts.slice(0, i + 1), mix(pts[i], pts[i + 1], f - i)]; };
const bezier = (p, a, b, q, n = 18) => Array.from({ length: n + 1 }, (_, i) => { const s = i / n, r = 1 - s, w = r * r * r, x = 3 * r * r * s, y = 3 * r * s * s, z = s * s * s; return { x: w * p.x + x * a.x + y * b.x + z * q.x, y: w * p.y + x * a.y + y * b.y + z * q.y }; });
const wayAttrs = f => `href="${esc(routeOf({ title: f.t, lens: 'encyclopedic', q: asksQuestion(f.t), ctx: '', bridge: null }))}" data-way="${esc(f.t)}" data-fk="${esc(f.k)}" data-h="${esc(f.h)}"`;

function pen(ctx, S) {
  const set = (c, a, w) => { ctx.globalAlpha = clamp(c === S.ink ? a * S.gain : a); ctx.strokeStyle = ctx.fillStyle = c; ctx.lineWidth = w || 1; };
  const width = text => { ctx.font = `450 12px ${S.font}`; return ctx.measureText(text).width; };
  /* where words have been written on this frame */
  const said = [];
  return {
    width,
    fresh() { said.length = 0; },
    path(pts, c, a, w) { set(c, a, w); ctx.beginPath(); pts.forEach((p, i) => (i && !p.gap ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.stroke(); },
    /* a sphere's edge: a hairline, and a little shade just inside it */
    rim(x, y, r) {
      set(S.ink, .08); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
      const g = ctx.createRadialGradient(x, y, r * .72, x, y, r); g.addColorStop(0, 'transparent'); g.addColorStop(1, S.ink); ctx.globalAlpha = .045 * S.gain; ctx.fillStyle = g; ctx.fill();
    },
    dot(p, r, c, a) { set(c, a); ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); ctx.fill(); },
    /* why two topics belong together, written along their line, always upright: at its middle, or a little to either
       side, wherever it runs into neither other words nor the box. A line too short for its words goes without them */
    along(pts, text, a) {
      const end = pts[pts.length - 1], w = width(text);
      if (a <= 0 || w > Math.hypot(end.x - pts[0].x, end.y - pts[0].y) - 12) return;
      for (const where of [.5, .68, .32]) {
        const m = Math.round((pts.length - 1) * where), here = pts[m], p = pts[m - 1], q = pts[m + 1]; let turn = Math.atan2(q.y - p.y, q.x - p.x);
        if (turn > Math.PI / 2) turn -= Math.PI; if (turn < -Math.PI / 2) turn += Math.PI;
        const bw = Math.abs(w * Math.cos(turn)) + 14 * Math.abs(Math.sin(turn)), bh = Math.abs(w * Math.sin(turn)) + 14 * Math.abs(Math.cos(turn));
        if (S.q(here) < 1.2 || said.some(o => Math.abs(o.x - here.x) < (o.w + bw) / 2 && Math.abs(o.y - here.y) < (o.h + bh) / 2)) continue;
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
  return ids.length > 0;
}
/* a dot for every topic: ink until it has your attention or you have read it */
function dots(S, size = /** @type {(n: any) => number[]} */ (() => [2.4, .3])) {
  S.nodes.forEach((n, i) => {
    const [r, a] = size(n), on = i === S.hover || S.hits.includes(i) || n.a > .3;
    S.draw.dot(n, on ? r + 1.6 : r, on || n.read ? n.c : S.ink, on ? 1 : n.read ? Math.min(1, a * 2.4) : a);
    if (on) S.draw.dot(n, r + 7, n.c, .16);
  });
}

/* which topic takes which spot: swap pairs for as long as it makes the threads cheaper */
function settle(tied, price) {
  const at = tied.map((_, i) => i), cost = i => tied[i].reduce((sum, j) => sum + price(at[i], at[j]), 0);
  for (let pass = 0; pass < 6; pass++) for (let i = 0; i < at.length; i++) for (let j = i + 1; j < at.length; j++) {
    const before = cost(i) + cost(j); [at[i], at[j]] = [at[j], at[i]]; if (cost(i) + cost(j) >= before - .01) [at[i], at[j]] = [at[j], at[i]];
  }
  return at;
}
const tiesOf = S => S.nodes.map((_, i) => S.touching(i).map(e => (e.a === i ? e.b : e.a)));
/* a line that bows away from the box */
function bend(p, q, c) {
  const dx = q.x - p.x, dy = q.y - p.y, len = Math.hypot(dx, dy) || 1, side = ((p.x + q.x) / 2 - c.x) * -dy + ((p.y + q.y) / 2 - c.y) * dx < 0 ? -.13 : .13;
  const at = s => ({ x: p.x + dx * s - dy * side, y: p.y + dy * s + dx * side });
  return bezier(p, at(.28), at(.72), q);
}

/* ---------- a scatter round the box ---------- */
function scatter(S) {
  const { W, H, narrow, core: c } = S, N = S.nodes, rnd = seeded(11), pad = narrow ? 20 : 44;
  const inBox = p => Math.abs(p.x - c.x) < c.rx + 22 && Math.abs(p.y - c.y) < c.ry + 8;
  /* spread the spots evenly over what the box leaves free: each is the loneliest of a handful of tries */
  const spots = [];
  while (spots.length < N.length) {
    let best = { x: pad, y: pad }, far = -1;
    for (let k = 0; k < 70; k++) {
      const p = { x: pad + rnd() * (W - 2 * pad), y: 18 + rnd() * (H - 36) }; if (inBox(p)) continue;
      const d = spots.reduce((m, o) => Math.min(m, Math.hypot(p.x - o.x, (p.y - o.y) * 1.5)), 1e9); if (d > far) { far = d; best = p; }
    }
    spots.push(best);
  }
  /* tied topics want to be near, and their thread shouldn't run behind the box */
  const behind = (p, q) => [.3, .5, .7].some(s => inBox(mix(p, q, s)));
  const at = settle(tiesOf(S), (i, j) => Math.hypot(spots[j].x - spots[i].x, spots[j].y - spots[i].y) + (behind(spots[i], spots[j]) ? 900 : 0));
  N.forEach((n, i) => { n.bx = n.x = spots[at[i]].x; n.by = n.y = spots[at[i]].y; S.place(n); });
}

/* ---------- trail: one thread, then the next ---------- */
function trail(S) {
  const DRAW = 1200, HOLD = 2800;
  let cur = null, t = 0, past = [], from = -1, recent = [], clock = 0;
  const open = i => S.touching(i).map(e => ({ e, to: e.a === i ? e.b : e.a }));
  const curve = () => S.edges.forEach(e => { e.pts = bend(S.nodes[e.a], S.nodes[e.b], S.core); });
  const line = s => (s.e.a === s.from ? s.e.pts : [...s.e.pts].reverse());
  /* a step that can be read: not behind the box, and long enough, if it can be, for its reason */
  const clear = ({ e }) => S.q(e.pts[9]) > 1.25;
  const long = ({ e }) => { const dx = S.nodes[e.a].x - S.nodes[e.b].x, dy = S.nodes[e.a].y - S.nodes[e.b].y; return Math.hypot(dx, dy) > S.draw.width(e.l) + 34 && Math.abs(dy) < Math.abs(dx) * 1.8; };
  const best = ways => { const fit = ways.filter(long); return fit.length ? fit : ways; };
  function next() {
    let i = cur ? cur.to : from, ways = i >= 0 ? best(open(i).filter(o => !recent.includes(o.to) && clear(o))) : [];
    if (!ways.length) {
      const starts = S.nodes.map((_, j) => j).filter(j => !recent.includes(j) && open(j).some(o => clear(o) && long(o)));
      i = starts[(Math.random() * starts.length) | 0] ?? 0; ways = best(open(i).filter(clear)); past = []; recent = [];
    }
    const o = ways[(Math.random() * ways.length) | 0]; if (!o) return null;
    recent = [...recent, i, o.to].slice(-12);
    return { from: i, to: o.to, e: o.e };
  }
  return {
    layout() { scatter(S); curve(); cur = null; past = []; recent = []; },
    draw(dt) {
      /* the web floats a little */
      if (S.motion) { clock += dt; S.nodes.forEach((n, i) => { n.x = n.bx + Math.sin(clock / 3800 + i * 1.9) * 5; n.y = n.by + Math.cos(clock / 4600 + i * 1.3) * 5; S.place(n); }); curve(); }
      S.edges.forEach(e => S.draw.path(e.pts, S.ink, .085));
      /* attention stops the walk, and it sets off again from there */
      if (lit(S)) { from = S.hover >= 0 ? S.hover : S.hits[0]; cur = null; past = []; recent = []; dots(S); return; }
      t += S.motion ? dt : 0;
      if (!cur || t > DRAW + HOLD) { if (cur) past = [cur, ...past].slice(0, 5); cur = next(); t = S.motion ? 0 : DRAW; }
      past.forEach((s, i) => S.draw.path(line(s), S.nodes[s.to].c, .46 - i * .085, 1.4));
      if (cur) {
        const s = out(t / DRAW), pts = line(cur), drawn = upTo(pts, s), head = drawn[drawn.length - 1], to = S.nodes[cur.to];
        S.draw.path(drawn, to.c, .95, 2);
        if (s < .995) { S.draw.dot(head, 3.4, to.c, 1); S.draw.dot(head, 14, to.c, .18); }
        if (S.narrow) S.say(s > .9 ? `${S.nodes[cur.from].t} and ${to.t}: ${cur.e.l}` : '');
        else S.draw.along(pts, cur.e.l, .78 * out((t - DRAW * .6) / 600) * (S.motion ? 1 - out((t - DRAW - HOLD + 400) / 400) : 1));
        /* each name sits on the far side of its dot from the other, off the line */
        const a = S.nodes[cur.from]; a.want = .8; if (s > .9) to.want = .95;
        a.side = to.x > a.x ? -1 : 1; to.side = -a.side;
      }
      dots(S);
    },
  };
}

/* ---------- branches: everything starts at the box ---------- */
const HUBS = ['Black holes', 'Northern lights', 'Octopuses', 'DNA', 'Hieroglyphs', 'Mona Lisa', 'Volcanoes'];
function branches(S) {
  const N = S.nodes, parent = N.map(() => -2), depth = N.map(() => 0), kids = N.map(() => []);
  const hubs = HUBS.map(t => N.findIndex(n => n.t === t)).filter(i => i >= 0), queue = [...hubs];
  hubs.forEach(i => { parent[i] = -1; });
  while (queue.length) {
    const i = queue.shift();
    S.touching(i).forEach(e => { const j = e.a === i ? e.b : e.a; if (parent[j] === -2) { parent[j] = i; depth[j] = depth[i] + 1; kids[i].push(j); queue.push(j); } });
  }
  N.forEach((_, i) => { if (parent[i] === -2) { parent[i] = -1; hubs.push(i); } });
  const leaves = i => (kids[i].length ? kids[i].reduce((sum, j) => sum + leaves(j), 0) : 1);
  let roots = [], twigs = [], down = [], pulse = null, wait = 900;
  /* the way from the box to a topic, as one line */
  const route = i => (parent[i] < 0 ? roots[i] : [...route(parent[i]), ...down[i]]);
  return {
    layout() {
      const { W, H, core: c, narrow } = S, rnd = seeded(7);
      /* u goes once round the box and f runs from its edge to the page's; on a phone, a fan above and one below */
      const spot = (u, f) => {
        u = ((u % 1) + 1) % 1;
        if (narrow) return u < .5 ? { x: 18 + u * 2 * (W - 36), y: c.y - c.ry - f * (c.y - c.ry - 16) } : { x: W - 18 - (u - .5) * 2 * (W - 36), y: c.y + c.ry + f * (H - 16 - c.y - c.ry) };
        const th = u * TAU - Math.PI * .86, x = Math.cos(th), y = Math.sin(th);
        const inner = 1 / Math.hypot(x / (c.rx * 1.04), y / (c.ry * 1.04)), edge = 1 / Math.hypot(x / (W / 2 - 24), y / (H / 2 - 12)), r = inner + Math.max(0, edge - inner) * f;
        return { x: clamp(c.x + x * r, 14, W - 14), y: clamp(c.y + y * r, 14, H - 14) };
      };
      const where = [];
      const share = (i, a, b) => {
        const f = [.1, .46, .76, .96][Math.min(3, depth[i])] + (rnd() - .5) * .1; where[i] = { u: (a + b) / 2 + (rnd() - .5) * (b - a) * .3, f };
        Object.assign(N[i], spot(where[i].u, f)); let s = a;
        kids[i].forEach(j => { const w = ((b - a) * leaves(j)) / leaves(i); share(j, s, s + w); s += w; });
      };
      /* on a phone each tree is wholly above the box or wholly below it, so no limb has to reach round */
      const sides = narrow ? [[], []] : [[]], load = sides.map(() => 0);
      hubs.forEach(i => { const k = load[1] < load[0] ? 1 : 0; sides[k].push(i); load[k] += leaves(i) + .5; });
      sides.forEach((side, k) => { let u = k / sides.length; side.forEach(i => { const w = (leaves(i) + .5) / load[k] / sides.length; share(i, u, u + w); u += w; }); });
      const limb = (a, b) => { const mid = (a.f + b.f) / 2; return bezier(spot(a.u, a.f), spot(a.u, mid), spot(b.u, mid), spot(b.u, b.f)); };
      roots = []; down = []; twigs = [];
      N.forEach((_, i) => { if (parent[i] < 0) roots[i] = limb({ u: where[i].u, f: -.6 }, where[i]); else down[i] = limb(where[parent[i]], where[i]); });
      S.edges.forEach(e => {
        e.tree = parent[e.b] === e.a || parent[e.a] === e.b;
        e.pts = parent[e.b] === e.a ? down[e.b] : parent[e.a] === e.b ? [...down[e.a]].reverse() : limb(where[e.a], where[e.b]);
        e.across = narrow && !e.tree && (where[e.a].u < .5) !== (where[e.b].u < .5);
      });
      /* short shoots off each branch: every page opens more */
      N.forEach((_, i) => { const half = where[i].u < .5 ? 0 : .5; for (let k = 0; k < (kids[i].length ? 2 : 4); k++) { const u = where[i].u + (rnd() - .5) * .07; twigs.push(limb(where[i], { u: narrow ? clamp(u, half, half + .499) : u, f: where[i].f + .08 + rnd() * .26 })); } });
      N.forEach(S.place); pulse = null;
    },
    draw(dt) {
      const P = S.draw;
      twigs.forEach(t => { P.path(t, S.ink, .085); P.dot(t[t.length - 1], 1.3, S.ink, .22); });
      roots.forEach(r => r && P.path(r, S.ink, .14));
      S.edges.forEach(e => { if (!e.across) P.path(e.pts, S.ink, e.tree ? .14 : .03); });
      const ids = S.hover >= 0 ? [S.hover] : S.hits;
      if (ids.length) {
        ids.forEach(i => P.path(route(i), N[i].c, .9, 1.6)); lit(S); pulse = null; wait = 600;
      } else if (!pulse) {
        wait -= dt;
        if (wait <= 0 || !S.motion) { const far = N.map((n, i) => i).filter(i => depth[i] > 0 && S.q(N[i]) > 1.3); const i = far[(Math.random() * far.length) | 0]; if (i >= 0) pulse = { i, t: S.motion ? 0 : 1700 }; }
      } else {
        pulse.t += S.motion ? dt : 0;
        const n = N[pulse.i], s = out(pulse.t / 1700), gone = 1 - out((pulse.t - 3200) / 800), line = upTo(route(pulse.i), s), head = line[line.length - 1];
        P.path(line, n.c, .62 * gone, 1.4);
        if (s < .995) { P.dot(head, 2.8, n.c, 1); P.dot(head, 11, n.c, .2); }
        if (s > .92 && gone > .4) n.want = .9;
        if (pulse.t > 4000) { pulse = null; wait = 500; }
      }
      dots(S);
    },
  };
}

/* ---------- globe: the topics turn behind the box ---------- */
function globe(S) {
  const N = S.nodes;
  const fib = (n, i) => { const y = 1 - (2 * (i + .5)) / n, r = Math.sqrt(1 - y * y); return [Math.cos(i * 2.39996) * r, y, Math.sin(i * 2.39996) * r]; };
  const ball = (lat, lon) => [Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)];
  /* the topics take evenly spread points, tied ones near each other */
  const slots = N.map((_, i) => { const y = -.93 + (i + .5) * 1.18 / N.length, r = Math.sqrt(1 - y * y); return [Math.cos(i * 2.39996) * r, y, Math.sin(i * 2.39996) * r]; }), at = settle(tiesOf(S), (i, j) => Math.hypot(...slots[i].map((v, k) => v - slots[j][k])));
  const home = N.map((_, i) => slots[at[i]]);
  /* each thread is an arc over the surface, lifted a little in the middle */
  const arcs = S.edges.map(({ a, b }) => Array.from({ length: 21 }, (_, i) => { const s = i / 20, v = home[a].map((p, k) => p * (1 - s) + home[b][k] * s), l = (1 + Math.sin(s * Math.PI) * .07) / (Math.hypot(...v) || 1); return v.map(p => p * l); }));
  const dust = Array.from({ length: 520 }, (_, i) => fib(520, i));
  const grid = [...Array.from({ length: 12 }, (_, m) => Array.from({ length: 37 }, (_, i) => ball((i / 36 - .5) * Math.PI, m * Math.PI / 6))), ...[-2, -1, 0, 1, 2].map(l => Array.from({ length: 73 }, (_, i) => ball(l * Math.PI / 6, i / 72 * TAU)))];
  const TILT = -.42;
  let yaw = .6, pitch = TILT, spin = 0, held = null, named = -1, until = 0, R = 0, cx = 0, cy = 0;
  const project = v => {
    const c = Math.cos(yaw), s = Math.sin(yaw), x = v[0] * c + v[2] * s, z0 = v[2] * c - v[0] * s, cp = Math.cos(pitch), sp = Math.sin(pitch);
    const y = v[1] * cp - z0 * sp, z = v[1] * sp + z0 * cp;
    return { x: cx + x * R, y: cy + y * R, z, d: clamp((z + 1) / 2) };
  };
  const turn = a => Math.atan2(Math.sin(a), Math.cos(a));
  const inView = p => { const edge = S.narrow ? 10 : 60; return p.x > edge && p.x < S.W - edge && p.y > 14 && p.y < S.H - 14; };
  return {
    /* a world bigger than the screen on a wide page: its top rises behind the box */
    layout() { R = S.narrow ? S.W * .8 : Math.min(S.W * .47, S.H * .86); cx = S.core.x; cy = (S.narrow ? 20 : S.H * .07) + R; until = 0; },
    grab(e) { held = { x: e.clientX, y: e.clientY }; spin = 0; },
    drag(e) {
      if (!held) return false; const dx = e.clientX - held.x, dy = e.clientY - held.y; held = { x: e.clientX, y: e.clientY };
      yaw += dx / R; pitch = clamp(pitch - dy / R, -1.1, .6); spin = dx / R; return true;
    },
    drop() { held = null; },
    draw(dt) {
      const P = S.draw, to = S.hits.length ? home[S.hits[0]] : null;
      if (to) {
        /* bring the first match up above the box, where it can be seen */
        const k = S.motion ? .08 : 1;
        yaw += turn(Math.atan2(-to[0], to[2]) - yaw) * k; pitch += (Math.atan2(to[1], Math.hypot(to[0], to[2])) + .86 - pitch) * k;
      } else if (!held && S.motion) { if (S.hover < 0) { yaw += dt * .000035 + spin; pitch += (TILT - pitch) * .01; } spin *= .93; }
      P.rim(cx, cy, R);
      grid.forEach(line => { const pts = line.map(project); P.path(pts, S.ink, .022); P.path(pts.map((p, i) => ({ x: p.x, y: p.y, gap: p.z <= 0 || !i || pts[i - 1].z <= 0 })), S.ink, .045); });
      dust.forEach(v => { const p = project(v); if (p.z > -.35) P.dot(p, 1.1, S.ink, .05 + .16 * p.d * p.d); });
      S.edges.forEach((e, i) => { e.pts = arcs[i].map(project); const d = e.pts[10].d; P.path(e.pts, S.ink, .03 + .24 * d * d * d); });
      N.forEach((n, i) => { const p = project(home[i]); n.x = p.x; n.y = p.y; n.d = p.d; n.back = p.z < -.1 || !inView(p); S.place(n); });
      lit(S);
      /* one name at a time, faintly, among those facing you */
      until -= dt;
      if (until <= 0) { const front = N.map((_, i) => i).filter(i => i !== named && !N[i].back && N[i].d > .6 && S.q(N[i]) > 1.35); named = front.length ? front[(Math.random() * front.length) | 0] : -1; until = 3400; }
      if (N[named] && !held && S.hover < 0 && !S.hits.length && !N[named].back && until > 500) N[named].want = .72;
      dots(S, n => [1.9 + 2.4 * n.d * n.d, .12 + .55 * n.d * n.d * n.d]);
    },
  };
}

/* ---------- what the three share ---------- */
let STOP = [];
const listen = (el, ev, fn) => { el.addEventListener(ev, fn); STOP.push(() => el.removeEventListener(ev, fn)); };

function sky(stage, data, read, make) {
  const canvas = $('.hx-sky', stage), ctx = canvas.getContext('2d'), host = $('.hx-nodes', stage), cap = $('.hx-cap', stage), box = $('#seedIn');
  const nodes = data.topics.map(f => ({ t: f.t, k: f.k, h: f.h, x: 0, y: 0, a: 0, want: 0, read: read.has(topicKey(f.t)) }));
  const at = new Map(nodes.map((n, i) => [n.t, i]));
  const edges = data.threads.filter(e => at.has(e.a) && at.has(e.b)).map(e => ({ a: at.get(e.a), b: at.get(e.b), l: e.l, pts: [] }));
  const S = { nodes, edges, W: 0, H: 0, narrow: false, core: null, hover: -1, hits: [], mouse: null, motion: !reducedMotion(), ink: '', bg: '', font: '', gain: 1 };
  S.draw = pen(ctx, S);
  S.touching = i => edges.filter(e => e.a === i || e.b === i);
  /* how far out of the box's clearing a point is: under 1 is inside it */
  S.q = p => Math.hypot((p.x - S.core.x) / S.core.rx, (p.y - S.core.y) / S.core.ry);
  S.place = n => { n.el.style.transform = `translate(${n.x.toFixed(1)}px,${n.y.toFixed(1)}px)`; };
  host.innerHTML = nodes.map((n, i) => `<a class="hx-n" ${wayAttrs(n)}${kattr(n.k)} tabindex="${i ? -1 : 0}"><span>${esc(n.t)}</span></a>`).join('');
  $$('.hx-n', host).forEach((el, i) => { nodes[i].el = el; nodes[i].tag = el.firstChild; });
  const view = make(S);

  const paint = () => { const cs = getComputedStyle(stage); S.ink = cs.getPropertyValue('--ink').trim(); S.bg = getComputedStyle(document.body).backgroundColor; S.gain = isDark() ? 1.8 : 1; S.font = cs.fontFamily; nodes.forEach(n => { n.c = getComputedStyle(n.el).getPropertyValue('--kc').trim() || S.ink; }); };
  const clearing = () => {
    const s = stage.getBoundingClientRect(), head = $('.hx-top', stage).getBoundingClientRect(), form = $('.composer', stage).getBoundingClientRect(), under = $('.hx-under', stage).getBoundingClientRect();
    const t = head.top - s.top, b = Math.max(under.bottom, form.bottom) - s.top;
    S.core = { x: form.left - s.left + form.width / 2, y: (t + b) / 2, rx: form.width / 2, ry: (b - t) / 2 };
  };
  /* the web thins to nothing behind the box, its heading and the line under it */
  const clearAway = () => {
    const c = S.core; ctx.save(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'destination-out'; ctx.translate(c.x, c.y); ctx.scale(c.rx * 1.38, c.ry * 1.42);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, '#000'); g.addColorStop(.64, 'rgba(0,0,0,.92)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(-1, -1, 2, 2); ctx.restore();
  };
  /* names: only for what has your attention, what sits under the pointer, and what the view itself is showing */
  const names = dt => {
    let near = -1, best = 56;
    if (S.mouse) nodes.forEach((n, i) => { const d = Math.hypot(n.x - S.mouse.x, n.y - S.mouse.y); if (!n.back && d < best) { best = d; near = i; } });
    const with_ = S.hover >= 0 ? new Set(S.touching(S.hover).flatMap(e => [e.a, e.b])) : null;
    nodes.forEach((n, i) => {
      const on = i === S.hover || S.hits.includes(i), tie = !on && with_?.has(i);
      let w = on ? 1 : tie ? .72 : i === near ? .8 : n.want;
      if (!on && !tie) w *= clamp((S.q(n) - .95) / .3);
      n.a += (w - n.a) * (S.motion ? Math.min(1, dt / 130) : 1);
      const a = n.a < .02 ? 0 : n.a;
      if (a !== n.was && (a === 0 || Math.abs(a - (n.was || 0)) > .015)) { n.was = a; n.tag.style.opacity = a.toFixed(2); }
      /* a name reads outward from the box, unless that would run off the page */
      const flip = n.side ? (n.side < 0 ? n.x > 130 : n.x > S.W - 130) : (n.x < S.core.x && n.x > 150) || n.x > S.W - 150;
      if (flip !== n.flip) n.el.classList.toggle('flip', (n.flip = flip));
      /* a dot nobody can see (behind the globe, or cleared away from the box) isn't there for the pointer either */
      n.el.classList.toggle('on', on); n.el.classList.toggle('shown', a > .4); n.el.classList.toggle('back', !!n.back || (!on && !tie && S.q(n) < 1));
    });
  };

  let raf = 0, last = 0, seen = true, alive = true;
  const frame = now => {
    raf = 0; if (!alive || !S.core) return;
    const dt = Math.min(64, last ? now - last : 16); last = now;
    ctx.clearRect(0, 0, S.W, S.H); S.draw.fresh(); nodes.forEach(n => { n.want = 0; n.side = 0; });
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
  S.say = text => { if (cap.textContent !== text) cap.textContent = text; };
  const which = e => { const a = e.target.closest('.hx-n'); return a ? at.get(a.dataset.way) : -1; };
  let touch = false, tapped = -1;
  const over = e => { const i = which(e); if (i >= 0) { S.hover = i; told(i); wake(); } };
  const off = e => { if (which(e) >= 0 && !touch) { S.hover = -1; rest(); wake(); } };
  listen(host, 'pointerover', over); listen(host, 'focusin', over); listen(host, 'pointerout', off); listen(host, 'focusout', off);
  listen(host, 'pointerdown', e => { touch = e.pointerType === 'touch'; });
  /* a finger has no hover: the first tap names a dot, the second opens it */
  listen(host, 'click', e => { const i = which(e); if (touch && i >= 0 && tapped !== i) { e.preventDefault(); e.stopPropagation(); tapped = i; S.hover = i; told(i); wake(); } });
  listen(host, 'keydown', e => {
    const d = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key], i = which(e); if (!d || i < 0) return;
    e.preventDefault(); e.stopPropagation();
    const seq = [...nodes].sort((a, b) => a.y - b.y || a.x - b.x), to = seq[(seq.indexOf(nodes[i]) + d + seq.length) % seq.length];
    nodes[i].el.tabIndex = -1; to.el.tabIndex = 0; to.el.focus();
  });
  listen(stage, 'pointerdown', e => { if (e.target !== canvas) return; if (tapped >= 0) { tapped = -1; S.hover = -1; rest(); } view.grab?.(e); wake(); });
  listen(stage, 'pointermove', e => {
    if (view.drag?.(e)) wake();
    if (e.pointerType === 'touch') return; const s = stage.getBoundingClientRect(); S.mouse = { x: e.clientX - s.left, y: e.clientY - s.top }; wake();
  });
  listen(stage, 'pointerleave', () => { S.mouse = null; view.drop?.(); wake(); });
  listen(window, 'pointerup', () => view.drop?.()); listen(window, 'pointercancel', () => view.drop?.());
  if (box) listen(box, 'input', () => {
    const q = topicKey(box.value); S.hits = q.length < 3 ? [] : nodes.map((n, i) => [topicKey(n.t), i]).filter(([k]) => k.includes(q) || q.includes(k)).map(([, i]) => i);
    S.hover = -1; rest(); wake();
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
  front().then(d => d && document.fonts.ready.then(() => { if (!gone) sky(stage, d, read, { trail, branches, globe }[v]); }));
}
export function stopHero() { STOP.splice(0).forEach(f => f()); delete document.body.dataset.hero; }
