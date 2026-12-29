/* ================= the globe behind the composer =================
   Will (2026-12-17): the box in the middle, and the connected topics a quiet visual behind it that fills the hero and
   fades down into the cards. A world at night (13-globe-body.js), which turns slowly. The front page's topics are its
   towns, their threads the roads between them. As a visit starts, each topic the heading names has its lights come up; then
   a light runs one road and lands, and where it lands the topic is named, with what ties it to the one it left. Then on,
   from there; with no road in view to light, the globe turns to the nearest. One at a time, well clear of the box, and the
   words always in one place and one form: a name, and a line under it. Every topic is a link, an unseen anchor on its point;
   with attention it is named the same way, with its hook for the line, and light runs out along all its roads.
   On a wide screen (Will, 2026-12-29, of eleven he compared: "Still is more beautiful as a single view") it is a horizon:
   the world from close to (13-globe-near.js), low on the page, with a sun behind its edge in the colour of whatever is lit.
   There the sky is the composer's, and one line on the ground says all there is to say: the thread that is lit, whole, or a
   topic and its hook. */
import { asksQuestion, routeOf, topicKey } from '../shared/world.js';
import { kattr } from './01-data.js';
import { $, $$, esc, reducedMotion } from './02-util.js';
import { comeNear, globeBody } from './13-globe-body.js';

const TAU = 6.283185307179586, TILT = -.42, PLACES = 41, SUN = -.58;
/* a thread's light runs, is held with its words, and lets go; then a breath before the next (ms) */
const RUN = 2400, HOLD = 4600, FADE = 1100, REST = 1500, TURN = .000024;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const smooth = x => { const s = clamp(x); return s * s * (3 - 2 * s); };
const out = x => 1 - (1 - clamp(x)) ** 3;
const wayAttrs = n => `href="${esc(routeOf({ title: n.t, lens: 'encyclopedic', q: asksQuestion(n.t), ctx: '', bridge: null }))}" data-way="${esc(n.t)}"`;

/* ---------- a ball: x runs right, y down, z towards you ---------- */
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return v.map(x => x / l); };
/* v turned about the axis k */
const turned = (v, k, th) => { const c = Math.cos(th), s = Math.sin(th), d = dot3(k, v) * (1 - c), x = cross(k, v); return [v[0] * c + x[0] * s + k[0] * d, v[1] * c + x[1] * s + k[1] * d, v[2] * c + x[2] * s + k[2] * d]; };
/* how the ball is held: where its three axes point, turned about the upright and then tipped */
const held = (yaw, pitch) => [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(v => turned(turned(v, [0, 1, 0], yaw), [1, 0, 0], pitch));
const see = (B, v) => [B[0][0] * v[0] + B[1][0] * v[1] + B[2][0] * v[2], B[0][1] * v[0] + B[1][1] * v[1] + B[2][1] * v[2], B[0][2] * v[0] + B[1][2] * v[1] + B[2][2] * v[2]];
/* the i-th of n points spread evenly between two heights */
const fib = (n, i, lo = -1, hi = 1) => { const y = lo + (i + .5) * (hi - lo) / n, r = Math.sqrt(1 - y * y); return [Math.cos(i * 2.39996) * r, y, Math.sin(i * 2.39996) * r]; };

/* the topics the heading names as a visit starts (13-landing.js), and the spots they take: all four face the reader then,
   clear of the box, the first and the last on a phone too */
const seats = (/** @type {number} */ of, /** @type {number[]} */ spots) => Object.fromEntries(['Black holes', 'Atlantis', 'Time travel', 'DNA'].map((n, i) => [n, fib(of, spots[i], -.93, .25)]));
const FIRST_YAW = 2.8, NAMED = seats(34, [0, 9, 10, 1]);
/* and on a horizon, which shows so little of the ball that they have places of their own: one low by the middle, one to
   each side, and one on the crest. It is tipped back, since its crown is bare */
const WIDE = '(min-width:1100px)', OVER = { yaw: .06, tilt: .85, seats: seats(76, [40, 32, 27, 19]) };
/* each other topic's spot: swapped in pairs for as long as that draws tied topics nearer to each other */
function seat(names, tied, spots, SEATS) {
  const at = names.map((_, i) => i), far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), swap = (i, j) => { [at[i], at[j]] = [at[j], at[i]]; };
  /* the spot nearest to where each of the four should be, however many topics there are */
  const taken = new Set(); for (const [n, v] of Object.entries(SEATS)) { const i = names.indexOf(n); if (i < 0) continue; const s = spots.map((p, k) => [taken.has(k) ? 9 : far(p, v), k]).sort((a, b) => a[0] - b[0])[0][1]; taken.add(s); swap(i, at.indexOf(s)); }
  const cost = i => tied[i].reduce((sum, j) => sum + far(spots[at[i]], spots[at[j]]), 0), free = at.map((_, i) => i).filter(i => !(names[i] in SEATS));
  for (let pass = 0; pass < 6; pass++) for (const i of free) for (const j of free) {
    if (j <= i) continue; const before = cost(i) + cost(j); swap(i, j); if (cost(i) + cost(j) >= before - .01) swap(i, j);
  }
  return at.map(i => spots[i]);
}
/* the shortest way over the ball between two places */
function arcOf(a, b) {
  const span = Math.acos(clamp(dot3(a, b), -1, 1));
  return Array.from({ length: PLACES }, (_, i) => { const s = i / (PLACES - 1); return unit(a.map((p, k) => (p * Math.sin((1 - s) * span) + b[k] * Math.sin(s * span)))); });
}

/* where the globe was left, so a page's title can come home to the point it left from */
let LEFT = null, LIVE = null, RISEN = false;
/* the topic the heading is naming; '' once it has named them all; null where it names none */
let TOLD = /** @type {string | null} */ (null);
/** @param {string} title the topic the heading has come to, or '' */
export const tellGlobe = title => { TOLD = title; };

/** @param {HTMLElement | null} stage the front page's hero @param {{ topics: { t: string, k: string, h: string }[], threads: { a: string, b: string, l: string }[] }} front @param {Set<string>} read topics read, by key */
export function mountGlobe(stage, front, read) {
  stopGlobe(); if (!stage) return; LIVE = globe(stage, front, read);
  /* a topic asked for before there was this globe: in a tab opened behind another, it is made only when that is looked at */
  if (PICKED.title) LIVE.heed();
}
export function stopGlobe() { if (LIVE) LIVE.stop(); LIVE = null; }
/** the name on the globe that a page's title travels to or from (16-router.js) @param {string} title */
export const globeName = title => (LIVE ? LIVE.name(title) : null);

/* the light the suggestions ask for (13-suggest.js): a kind, how far down the box the row that has it is, and its topic */
let PICKED = { kind: '', y: /** @type {number | null} */ (null), title: /** @type {string | null} */ (null) };
/** @param {string} kind @param {number | null} y @param {string | null} title */
export const lightBox = (kind, y, title) => { const was = PICKED.title; PICKED = { kind, y, title }; if (LIVE) { if (was !== title) LIVE.heed(); LIVE.wake(); } };

function globe(stage, data, read) {
  /* a horizon, or the whole ball: a window drawn wider or narrower than that gets the other, made anew */
  const wide = matchMedia(WIDE), horizon = wide.matches;
  const canvas = /** @type {HTMLCanvasElement} */ ($('.globe:not(.globe-body)', stage)), ctx = canvas.getContext('2d'), host = $('.globe-dots', stage), box = /** @type {HTMLTextAreaElement} */ ($('#seedIn'));
  const body = globeBody(stage);
  const nodes = data.topics.map(f => ({ t: f.t, k: f.k, h: f.h, read: read.has(topicKey(f.t)), x: 0, y: 0, z: 0, a: 0, want: 0, was: 0, back: false, flip: false, side: null, mute: false, dy: 0, w: 0, at: 0, el: null, tag: null, c: '' }));
  const at = new Map(nodes.map((n, i) => [n.t, i]));
  const edges = data.threads.filter(e => at.has(e.a) && at.has(e.b)).map(e => ({ a: at.get(e.a), b: at.get(e.b), l: e.l, arc: [] }));
  const touching = i => edges.filter(e => e.a === i || e.b === i);
  const home = seat(nodes.map(n => n.t), nodes.map((_, i) => touching(i).map(e => (e.a === i ? e.b : e.a))), nodes.map((_, i) => fib(nodes.length, i, -.93, .25)), horizon ? OVER.seats : NAMED);
  edges.forEach(e => { e.arc = arcOf(home[e.a], home[e.b]); });
  body?.world(home, edges);
  host.innerHTML = nodes.map((n, i) => `<a class="globe-dot" ${wayAttrs(n)}${kattr(n.k)} aria-label="${esc(n.t)}: ${esc(n.h)}" tabindex="${i ? -1 : 0}"><span>${esc(n.t)}</span></a>`).join('') + '<p class="globe-why" aria-hidden="true"></p>';
  $$('.globe-dot', host).forEach((el, i) => { nodes[i].el = el; nodes[i].tag = el.firstChild; });
  const why = $('.globe-why', host), line = { of: -1, text: '', a: 0, was: 0, want: 0, w: 0, h: 0 };

  /* `turns`: the ball itself moves, not only the light on its threads */
  const motion = !reducedMotion(), turns = motion && !body?.soft;
  let rim = { l: 0, r: 0, t: 0, b: 0 }, W = 0, H = 0, D = 1, narrow = false, core = { x: 0, y: 0, rx: 1, ry: 1 }, R = 0, cx = 0, cy = 0;
  /* how it is tipped; where its light stands, and how far that leans after the pointer */
  const tilt = horizon ? OVER.tilt : TILT, sunAt = horizon ? 0 : SUN, lean = horizon ? .3 : .8;
  let ink = '', tint = [1, 1, 1];
  /* the sun behind the horizon: its light takes the colour of what is lit, and keeps it, lower, till something else is */
  const day = { on: horizon && !!body && !body.soft, c: /** @type {number[] | null} */ (null), from: [1, 1, 1], to: [1, 1, 1], k: 1, s: 0, x: 0, v: 0, up: 0 };
  const cap = horizon ? $('.hero-cap', stage) : null; let told_ = '';
  /* what is lit on the ground (13-globe-body.js); where the body can't show it, the line drawn over it says it all */
  const ground = !!body && !body.soft, DARK = { spark: [0, 0, 0, 0], hue: [1, 1, 1, 90], wave: [0, 0], road: [-5, -5, 0, 0], tail: 0 }; let glow = DARK;
  const left = LEFT?.horizon === horizon ? LEFT : null;
  let { yaw, pitch } = left || { yaw: horizon ? OVER.yaw : FIRST_YAW, pitch: tilt }, spin = 0, B = held(yaw, pitch), drag = null;
  let hover = -1, seek = -1, near = -1, hits = [], mouse = null, kept = -1, keptTill = 0;
  let alive = true, seen = true, raf = 0, last = 0, beat = 0, drawn = '', sunX = sunAt, come = turns && !RISEN && stage.classList.contains('intro') ? 0 : 1; RISEN = true;
  /* a horizon rises once its looks are here */
  let here = !day.on; if (day.on) comeNear().then(() => { here = true; drawn = ''; wake(); });

  const project = (v, basis = B) => { const p = see(basis, v); return { x: cx + p[0] * R, y: cy + p[1] * R, z: p[2], r: Math.hypot(p[0], p[1]) }; };
  /* how far out of the box's clearing a point is: under 1 is inside it */
  const q = p => (((p.x - core.x) / core.rx) ** 4 + ((p.y - core.y) / core.ry) ** 4) ** .25;
  /* behind the ball, where it can't be seen */
  const hidden = p => p.z < 0 && p.r < 1;

  /* ---------- the pen ---------- */
  const set = (c, a, w) => { ctx.globalAlpha = clamp(a); ctx.strokeStyle = ctx.fillStyle = c; ctx.lineWidth = w || 1; };
  const dot = (p, r, c, a) => { set(c, a); ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); ctx.fill(); };
  /* a stretch of a thread, from one place along it to another, as strong at each as `a` says */
  const stretch = (pts, from, to, c, a, w) => {
    const n = pts.length - 1, spot = s => { const f = clamp(s) * n, i = Math.min(n - 1, f | 0), k = f - i, p = pts[i], o = pts[i + 1]; return { x: p.x + (o.x - p.x) * k, y: p.y + (o.y - p.y) * k, z: p.z, r: p.r }; };
    ctx.lineCap = 'butt';
    for (let s = from; s < to - .0001; s += 1 / n) {
      const p = spot(s), o = spot(Math.min(to, s + 1 / n)); if (hidden(p) || hidden(o)) continue;
      set(c, a(s) * clamp((q(p) - 1.02) / .38), w); ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(o.x, o.y); ctx.stroke();
    }
    return spot(to);
  };

  /* ---------- words ---------- */
  /* a name reads outward, away from the box, where there is room for it and its line; else inward */
  const ROOM = 226;
  const flips = p => (p.x < core.x ? p.x > ROOM : p.x > W - ROOM);
  /* inside the box's own ground: the heading, the composer and the line under it, and `m` around them */
  const inBox = (p, m) => Math.abs(p.x - core.x) < core.rx + m && Math.abs(p.y - core.y) < core.ry + m;
  /* the words a point has, `w` by `h`, stand where nothing runs through them: beside it, lifted over it or set under it,
     outward or in; whichever is off the page, on the box, on other words or crossed by a lit thread counts
     against it */
  const DROP = [0, -1, 1];
  /** @param {number[][][]} [turns] each way the ball will be held while they stand: they keep one place throughout @param {number[][][]} [taken] for each of those, where other words are */
  function place(i, threads, w, h, turns = [B], taken = turns.map(() => [])) {
    const seen = turns.map(b => ({ p: project(home[i], b), lines: threads.flatMap(e => e.arc.map(v => project(v, b)).filter(o => !hidden(o))) })), first = flips(seen[0].p); let best = null;
    for (const left of [first, !first]) for (const d of DROP) {
      const dy = d < 0 ? 4 - h : d > 0 ? 12 : 0; let worst = 0;
      const at = seen.map(({ p, lines }, k) => {
        const x0 = left ? p.x - 14 - w : p.x + 14, y0 = p.y - 9 + dy, x1 = x0 + w, y1 = y0 + h;
        let bad = lines.filter(o => o.x > x0 - 3 && o.x < x1 + 3 && o.y > y0 - 2 && o.y < y1 + 2).length * 2;
        if (x0 < 8 || x1 > W - 8 || y0 < 60) bad += 900;
        /* nor are they read against the sun */
        if (day.on && Math.max(Math.hypot(x0 - cx, y0 - cy), Math.hypot(x1 - cx, y0 - cy)) > R - 7) bad += 30;
        if (x1 > core.x - core.rx - 12 && x0 < core.x + core.rx + 12 && y1 > core.y - core.ry - 8 && y0 < core.y + core.ry + 8) bad += 900;
        if (taken[k].some(o => x0 < o[2] + 10 && x1 > o[0] - 10 && y0 < o[3] + 2 && y1 > o[1] - 2)) bad += 900;
        worst = Math.max(worst, bad); return [x0, y0, x1, y1];
      });
      const bad = worst + (left === first ? 0 : 1.5) + (d ? .5 : 0); if (!best || bad < best.bad) best = { bad, left, dy, at };
    }
    best.at.forEach((o, k) => taken[k].push(o));
    const n = nodes[i]; n.side = best.left; if (n.dy !== best.dy) { n.dy = best.dy; n.el.style.setProperty('--dy', `${n.dy}px`); }
    return best.bad;
  }
  const nameW = i => (nodes[i].w = nodes[i].tag.offsetWidth);
  /* a name of its own, or a name with a line under it */
  const placeName = (i, threads, turns, taken) => place(i, threads, nameW(i), 18, turns, taken);
  const placeSaid = (i, text, threads, turns, taken) => { say(i, text, 0); return place(i, threads, Math.max(nameW(i), line.w), 18 + line.h, turns, taken); };

  /* ---------- the lit path: one thread, then another from where it arrived ---------- */
  let leg = null, recent = [], t = 0, rest = motion ? 900 : 0, from = -1;
  /** @param {number} [y] with the globe turned so */
  function next(y = yaw) {
    /* worth lighting: both ends face you now and will once its words have been read, the line is long enough to watch,
       and it runs clear of the box. Told as a line it runs the way the words read */
    const both = [held(y, pitch), held(y + (turns ? TURN * (RUN + HOLD) : 0), turns ? tilt : pitch)];
    const good = o => both.every(b => {
      const a = project(o.e.arc[0], b), z = project(o.e.arc[PLACES - 1], b);
      return [a, z].every(p => p.z > .02 && p.y > 76 && p.y < H * (narrow ? .92 : cap ? .97 : .86) && p.x > 10 && p.x < W - 10) && Math.hypot(a.x - z.x, a.y - z.y) > (narrow ? 60 : 110) && !o.e.arc.some(v => inBox(project(v, b), 14));
    });
    const lit = edges.filter(e => good({ e })), ways = lit.flatMap(e => [{ e, from: e.a, to: e.b }, { e, from: e.b, to: e.a }]).filter(o => !recent.includes(o.to) && !(cap && o.from === o.e.b));
    const on = ways.filter(o => o.from === from), pool = (on.length ? on : ways).sort(() => Math.random() - .5);
    /* and its words have somewhere to stand, now and then */
    if (cap) return pool[0] || null;
    for (const o of pool) { const taken = [[], []]; if (placeSaid(o.to, o.e.l, [o.e], both, taken) < 9) { o.named = placeName(o.from, [o.e], both, taken) < 5; return o; } }
    return null;
  }
  /* with none to light from here but one it has just been along, the least turn, either way, that brings another round; `aim` is that turn on its way */
  let aim = null;
  const ready = () => { for (let k = 1; k < 24; k++) for (const y of [yaw + k * .13, yaw - k * .13]) if (next(y)) return y; return null; };
  const run = o => { const pts = o.e.arc.map(v => project(v)); return o.e.a === o.from ? pts : pts.reverse(); };
  /** @param {number} much how much of it shows, while a topic's attention comes or goes */
  function lightPath(dt, paused, much) {
    if (!leg) {
      /* and none sets off while there are words in the box */
      if (rest > 0 || box.value.trim()) { if (!paused) rest -= dt; return; }
      leg = come < .98 || aim ? null : next();
      if (!leg) { rest = 160; if (come < .98 || aim) return; const y = turns ? ready() : null; if (y === null) recent = recent.slice(1); if (y !== null) aim = { from: yaw, by: y - yaw, t: 0, of: 1100 + 900 * Math.abs(y - yaw) }; else rest = 900; return; }
      t = motion ? 0 : RUN + 900;
    }
    if (motion && !paused) t += dt;
    const pts = run(leg), to = nodes[leg.to], s = smooth(t / RUN), stay = (1 - smooth((t - RUN - HOLD) / FADE)) * much;
    /* it runs with a tail behind it, and once it has landed the whole of the road settles to an even light */
    const settled = smooth((t - RUN * .8) / 900), head = stretch(pts, 0, s, to.c, x => (.16 + .84 * clamp(1 - (s - x) / .42) ** 2 * (1 - settled) + .4 * settled) * stay * hair, 1.2);
    if (s < 1) { dot(head, 1.9, to.c, much); dot(head, 5.5, to.c, .16 * much); }
    /* the ground takes its light as it goes by; where it lands the topic's own lights come up, and a ripple goes out over the land */
    const land = smooth((t - RUN * .86) / 1000), ring = (t - RUN * .94) / 1700;
    glow = { spark: [...along(leg.e, leg.e.a === leg.from ? s : 1 - s), (.75 + .25 * land) * stay], hue: [...rgb(to.c), 700 - 590 * land], wave: ripple(ring, .5 * much), road: [leg.from, leg.to, s, (1 - .3 * settled) * stay], tail: 6 * (1 - settled) };
    if (cap) tell(`${leg.from}-${leg.to}`, `${link(leg.from)}<span>${esc(leg.e.l)}</span>${link(leg.to)}`, t > RUN + HOLD || much < .5 ? 0 : t < 300 ? 0 : s < .3 ? 1 : s < .86 ? 2 : 3);
    else {
      nodes[leg.from].want = leg.named ? .72 * stay * smooth(t / 500) : 0;
      if (s > .9) { to.want = stay; say(leg.to, leg.e.l, stay); }
    }
    if (motion && t > RUN + HOLD + FADE) { recent = [...recent, leg.from].slice(-5); from = leg.to; leg = null; rest = REST; }
  }
  /* a ripple over the land, `x` of the way through */
  const ripple = (x, a) => (x > 0 && x < 1 ? [.03 + .42 * out(x), a * (1 - x) ** 2] : [0, 0]);
  /* a topic with attention: its lights come up, and light runs out from it along every road it is on */
  let heat = 0, share = 1, since = 0, lit = [], naming = false;
  function lightTopic(dt) {
    since += dt; const s = motion ? smooth(since / 800) : 1, one = lit.length === 1 ? lit[0] : -1;
    if (!naming) edges.forEach(e => {
      const a = lit.includes(e.a), b = lit.includes(e.b); if (one >= 0 ? !(a || b) : !(a && b)) return;
      const pts = e.arc.map(v => project(v)); stretch(a ? pts : pts.reverse(), 0, one >= 0 ? s : 1, ground && one >= 0 ? nodes[one].c : nodes[a ? e.b : e.a].c, () => .62 * heat * (one >= 0 ? hair : 1), 1.2);
    });
    if (one >= 0) glow = { spark: [...see(B, home[one]), heat], hue: [...rgb(nodes[one].c), 110], wave: naming ? ripple(since / 1700, .4 * heat) : [0, 0], road: naming ? DARK.road : [one, -1, s, .8 * heat], tail: 2 * (1 - s) };
  }
  /* how strong a line over a road is: a hair, where the road's own lights light */
  const hair = ground ? .5 : 1;
  const rgb = c => [1, 3, 5].map(k => parseInt(c.slice(k, k + 2), 16) / 255);
  const along = (e, s) => { const f = clamp(s) * (PLACES - 1), i = Math.min(PLACES - 2, f | 0); return see(B, unit(e.arc[i].map((x, d) => x + (e.arc[i + 1][d] - x) * (f - i)))); };
  const say = (i, text, a) => { if (line.of !== i || line.text !== text) { line.of = i; line.text = text; why.textContent = text; line.a = 0; line.w = why.offsetWidth; line.h = why.offsetHeight; } line.want = a; };

  /* how the ball is held to show a topic: to one side of the box, over it on a phone, or under it on a horizon */
  const shows = i => { const g = home[i]; if (sideOf.i !== i) sideOf = { i, s: narrow || horizon ? 0 : .74 * (nodes[i].x < core.x ? -1 : 1) }; return { yaw: Math.atan2(-g[0], g[2]) + sideOf.s, pitch: Math.atan2(g[1], Math.hypot(g[0], g[2])) + (narrow ? .86 : horizon ? Math.asin((cy - H * .8) / R) : .62) }; };
  let sideOf = { i: -1, s: 0 }, away = 0;
  /* a topic has the reader's attention: its words, and the names it is tied to, find their places once, for where the
     ball will come to rest */
  const attend = () => {
    const i = hover >= 0 ? hover : hits.length ? hits[0] : -1; if (i < 0) return;
    const to = i === seek || hits.length ? shows(i) : null, basis = to ? held(to.yaw, to.pitch) : B, mine = touching(i);
    /* a name that finds no room of its own, among the ones it comes up with, stays out */
    const taken = [[]], also = (/** @type {number} */ j, threads) => { nodes[j].mute = placeName(j, threads, [basis], taken) >= 900; };
    if (hover < 0 && hits.length > 1) { hits.forEach(j => also(j, edges.filter(e => hits.includes(e.a) && hits.includes(e.b)))); return; }
    placeSaid(i, nodes[i].h, mine, [basis], taken); nodes[i].mute = false; mine.forEach(e => also(e.a === i ? e.b : e.a, mine));
  };
  /* takes what is drawn so far away behind something, softly: solid out to `solid`, nothing at its edge */
  const fade = ([x, y, rx, ry], much, solid) => {
    ctx.save(); ctx.globalAlpha = much; ctx.globalCompositeOperation = 'destination-out'; ctx.translate(x, y); ctx.scale(rx, ry);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, '#000'); g.addColorStop(solid, 'rgba(0,0,0,.92)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(-1, -1, 2, 2); ctx.restore();
  };
  /* where the words are, for the points to thin behind them */
  /** @returns {{ words: [number, number, number, number], said: number }} */
  const quiet = () => {
    const n = nodes[line.of]; if (!n || !line.a) return { words: [0, 0, 1, 1], said: 0 };
    const w = Math.max(line.w, n.w) / 2, p = project(home[line.of]);
    return { words: [p.x + (n.flip ? -1 : 1) * (14 + w), p.y + n.dy + line.h / 2, w + 22, 20 + line.h / 2], said: line.a };
  };

  /* its body is drawn again only when something about it has changed */
  const show = sun => {
    const veil = ground ? { ...quiet(), ...glow } : { words: [0, 0, 1, 1], said: 0, ...DARK }, sky = day.on && day.c ? { dawn: [...day.c, day.s * smooth(day.up)], rise: [day.x, W * .2 * (.4 + .6 * smooth(day.up)), day.up] } : {}, now = [yaw, pitch, sunX, ...(ground ? Object.values(glow).flat() : []), ...Object.values(sky).flat()].map(v => v.toFixed(4)).concat(String(come), ...veil.words.map(v => v.toFixed(1)), veil.said.toFixed(3), ink).join();
    if (body && (body.stale || now !== drawn)) { drawn = now; body.draw({ turn: B.flat(), ball: [cx, cy, R], sun, ink: tint, room: [W, H], calm: [core.x, core.y, core.rx, core.ry], ...veil, ...sky, dpr: D, come: smooth(come) }); }
  };

  /** @param {number} dt @param {number} who the topic that has the light, or -1 */
  function dawns(dt, who) {
    const typing = box.value.trim() && !hits.length, k = typing && PICKED.kind ? nodes.find(n => n.el.dataset.kind === PICKED.kind) : null, i = who >= 0 ? who : leg && t > RUN * .7 ? leg.to : -1;
    const c = k ? rgb(k.c) : typing ? tint : i >= 0 ? rgb(nodes[i].c) : null;
    /* from one colour to the next by way of white: straight across, it would go through mud */
    if (!day.c) { day.c = day.to = c || tint; } else if (c && c.join() !== day.to.join()) { day.from = day.c; day.to = c; day.k = 0; }
    if (day.k < 1) { day.k = motion ? Math.min(1, day.k + dt / 1300) : 1; const e = smooth(day.k), pale = .8 * Math.sin(Math.PI * e); day.c = day.from.map((v, j) => { const m = v + (day.to[j] - v) * e; return m + (tint[j] - m) * pale; }); }
    day.s += ((typing || c ? 1 : .62) - day.s) * (motion ? Math.min(1, dt / 900) : 1); day.up = motion ? Math.min(1, day.up + dt / 2600) : 1;
    /* it goes a little way along the edge after what is lit, and gets there with no hurry */
    const want = i >= 0 ? clamp(nodes[i].x - cx, -.28 * W, .28 * W) * .7 : day.x, w = 1.5, s = dt / 1000;
    if (!motion) { day.x = want; return; } const off = day.x - want, step = (day.v + w * off) * s, fall = Math.exp(-w * s); day.x = want + (off + step) * fall; day.v = (day.v - w * step) * fall;
  }
  /* the line: the topic the light left, what ties it to the next, and then the next, as the light gets there */
  const tell = (key, html, at) => { if (!cap) return; if (told_ !== key) { told_ = key; cap.innerHTML = html; } cap.dataset.at = String(at); };
  const link = i => `<a ${wayAttrs(nodes[i])}${kattr(nodes[i].k)} tabindex="-1">${esc(nodes[i].t)}</a>`;

  function draw(dt) {
    const found = hits.length ? hits[0] : seek, goal = home[found]; if (goal || drag || hover >= 0) aim = null;
    /* the globe is turned for it, so the road that was lit is no longer clear of the box: another is found afterwards */
    if (goal) { leg = null; rest = REST; from = found; }
    away = 0;
    if (goal) {
      /* bring it up above the box, a little to the side it is already on, where it and its words can be seen */
      const k = motion ? .08 : 1, to = shows(found), turn = to.yaw - yaw;
      yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * k; pitch += (to.pitch - pitch) * k; away = Math.hypot(Math.atan2(Math.sin(turn), Math.cos(turn)), to.pitch - pitch);
    } else if (!drag && motion && performance.now() > keptTill) {
      /* it holds still as the pointer closes on a point, so that one can be caught (and, above, while a title is on its
         way out of a point or home to it) */
      if (aim) { aim.t += dt; yaw = aim.from + aim.by * smooth(aim.t / aim.of); if (aim.t >= aim.of) aim = null; }
      else if (hover < 0 && near < 0) { yaw += (turns ? dt * TURN : 0) + spin; pitch += (tilt - pitch) * .01; }
      spin *= .93;
    }
    B = held(yaw, pitch);
    if (come < 1 && here) come = Math.min(1, come + dt / 1500);
    /* the light leans the way the pointer is */
    sunX += ((mouse && turns ? clamp(mouse.x / W * 2 - 1, -1, 1) * lean : sunAt) - sunX) * Math.min(1, dt / 700);
    const sun = unit([sunX, -1, -.12]);
    /* a topic's link sits on its point; one behind the ball, or off the stage, is out of the pointer's reach */
    const edge = narrow ? 10 : 24; beat++;
    nodes.forEach((n, i) => {
      Object.assign(n, project(home[i]));
      n.back = n.z < .02 || n.x < edge || n.x > W - edge || n.y < 60 || n.y > (narrow ? H - 14 : H * .9);
      /* its link keeps up while it is named or the pointer is close; the rest, which nobody sees, catch up now and then */
      if (n.a || n.want || n.at < beat || (mouse && Math.hypot(n.x - mouse.x, n.y - mouse.y) < 120)) { n.at = beat + 12; n.el.style.transform = `translate(${clamp(n.x, 0, W).toFixed(1)}px,${clamp(n.y, 0, H).toFixed(1)}px)`; }
    });
    line.want = 0;
    /* what you are on, or typing, has the stage to itself: its roads light, and its hook is its line. Whatever was lit
       gives way before it comes up, and the same when it is let go */
    const ids = hover >= 0 ? [hover] : hits, on = ids.length > 0, soon = ms => (motion ? Math.min(1, dt / ms) : 1);
    /* with nothing else to look at, the topic the heading names has its lights up while it is named, if it is in view; the
       first light to run leaves from the last of them */
    const told = TOLD ? at.get(TOLD) : -1; if (told >= 0) { from = told; rest = 200; }
    const want = on ? ids : told >= 0 && !nodes[told].back && q(nodes[told]) > 1.3 ? [told] : [], same = want.join() === lit.join();
    if (!same || !want.length) { heat = heat < .06 ? 0 : heat * (1 - soon(on || told >= 0 ? 45 : 90)); if (!heat) { lit = want; since = 0; naming = !on; } }
    else { share = share < .06 ? 0 : share * (1 - soon(60)); if (!share) heat += (1 - heat) * soon(150); }
    if (!heat && !want.length && told < 0) share += (1 - share) * soon(220);
    if (on && ids.length === 1) { if (cap) tell(`${ids[0]}`, `${link(ids[0])}<span>${esc(nodes[ids[0]].h)}</span>`, settled() > .5 ? 3 : 0); else say(ids[0], nodes[ids[0]].h, settled()); }
    else if (cap && !leg) cap.dataset.at = '0';
    glow = DARK; if (heat && lit.length) lightTopic(dt); else if (told < 0) lightPath(dt, on || !!drag || near >= 0, share);
    if (day.on) dawns(dt, on && lit.length === 1 ? lit[0] : told >= 0 ? told : -1);
    show(sun);
    /* no thread runs through the words */
    const { words, said } = quiet(); if (said) fade(words, said, .72);
    /* a point for every topic: ink until it has attention or has been read */
    nodes.forEach((n, i) => {
      if (n.z < 0) return;
      const on = i === hover || hits.includes(i), bright = n.a > .3 || (heat > .3 && lit.includes(i)), rise = smooth((come - .55) / .45), a = (.3 + .5 * n.z) * clamp((q(n) - .8) / .5) * rise;
      dot(n, (on ? 3.4 : bright ? 2.8 : 1.5 + .8 * n.z), on || bright || n.read ? n.c : ink, on || bright ? rise : a);
      if (on && !ground) dot(n, 9, n.c, .16);
    });
  }
  /* words wait until the globe has all but come round to them: on their way they would cross the heading. On a phone the
     suggestions are words enough */
  const settled = () => (narrow && $('.composer.open', stage) ? 0 : clamp((.16 - away) / .1));
  /* names: only for what has attention, what sits under the pointer, and the two ends of the lit thread */
  const names = (now, dt) => {
    let closest = -1, best = 44;
    /* a pointer left lying near a point lets go of it */
    if (mouse && now - mouse.at < 3000) nodes.forEach((n, i) => { const d = Math.hypot(n.x - mouse.x, n.y - mouse.y); if (!n.back && d < best) { best = d; closest = i; } });
    near = closest;
    const one = hover >= 0 ? hover : hits.length === 1 ? hits[0] : -1, tied = one >= 0 ? new Set(touching(one).flatMap(e => [e.a, e.b])) : null, ease = motion ? Math.min(1, dt / 170) : 1;
    nodes.forEach((n, i) => {
      const held = i === kept && now < keptTill, on = held || i === hover || hits.includes(i), with_ = !on && tied?.has(i);
      let w = on ? 1 : with_ ? .72 : i === near ? .9 : n.want;
      if (!on) w *= clamp((q(n) - .95) / .2);
      if (on || with_) w *= settled();
      if (n.back && !on) w = 0; if (n.mute && (with_ || hits.length > 1) && i !== hover) w = 0;
      if (cap && i !== hover) w = 0;
      n.a += (w - n.a) * ease;
      const a = n.a < .02 ? 0 : n.a > .985 ? 1 : n.a;
      if (a !== n.was && (a === 0 || a === 1 || Math.abs(a - n.was) > .015)) { n.was = a; n.tag.style.opacity = a.toFixed(2); }
      if (!a && !w && !n.want) n.side = null;
      const flip = n.side ?? flips(n);
      if (flip !== n.flip) n.el.classList.toggle('flip', (n.flip = flip));
      /* a point nobody can see (behind the ball, or cleared away from the box) isn't there for the pointer either */
      n.el.classList.toggle('on', on || (n.want > .8 && i === line.of)); n.el.classList.toggle('shown', a > .4); n.el.classList.toggle('back', n.back || (!on && !with_ && q(n) < 1));
    });
    /* the line under the name that has one */
    const n = nodes[line.of]; if (!n) return;
    line.a += (line.want - line.a) * ease; const a = line.a < .02 ? 0 : line.a > .985 ? 1 : line.a;
    why.style.transform = `translate(${n.x.toFixed(1)}px,${(n.y + n.dy).toFixed(1)}px)`; why.classList.toggle('flip', n.flip);
    if (a !== line.was) { line.was = a; why.style.opacity = a.toFixed(2); }
  };

  /* ---------- the composer stands in the light of whatever is lit ----------
     The edge nearest to it takes its colour. It is one light, and it never goes out to come on somewhere else (Will,
     2026-12-22: "a bit more fluid"): it glides round the edge to where it is wanted next, its colour turning on the way,
     and waits there, lower, between one road and the next. The heading's four topics take it once round, one way */
  const ROW = -2, lamp = $('.cglow', stage), pools = $$('b', lamp), cast = { of: -1, s: 0, v: 0, goal: 0, from: 0, all: 0, a: 0, k: 1, was: '' };
  /* the edge as one line, clockwise from where the top leaves its left corner: four sides and four quarter turns */
  const edgeOf = () => { const w = rim.r - rim.l, h = rim.b - rim.t, r = Math.min(31, w / 2, h / 2), q = r * Math.PI / 2, a = w - 2 * r, b = h - 2 * r; return { w, h, r, q, a, b, all: 2 * (a + b) + 4 * q }; };
  /* how far along it the nearest place to a point is */
  const nearest = ({ w, h, r, q, a, b }, x, y) => {
    const dx = x - clamp(x, r, w - r), dy = y - clamp(y, r, h - r), R2 = a + q, B = R2 + b + q, L = B + a + q;
    if (!dx) return dy < 0 || (!dy && y < h / 2) ? x - r : B + w - r - x;
    if (!dy) return dx > 0 ? R2 + y - r : L + h - r - y;
    return dx > 0 ? (dy < 0 ? a + r * Math.atan2(dx, -dy) : R2 + b + r * Math.atan2(dy, dx)) : dy > 0 ? B + a + r * Math.atan2(-dx, dy) : L + b + r * Math.atan2(-dy, -dx);
  };
  const placeOn = ({ w, h, r, q, a, b, all }, s) => {
    s = ((s % all) + all) % all; const turn = (cx, cy, from) => { const th = from + s / r; return [cx + r * Math.sin(th), cy - r * Math.cos(th)]; }, H = Math.PI / 2;
    if (s < a) return [r + s, 0]; s -= a; if (s < q) return turn(w - r, r, 0); s -= q; if (s < b) return [w, r + s]; s -= b; if (s < q) return turn(w - r, h - r, H); s -= q;
    if (s < a) return [w - r - s, h]; s -= a; if (s < q) return turn(r, h - r, 2 * H); s -= q; if (s < b) return [0, h - r - s]; s -= b; return turn(r, r, 3 * H);
  };
  const shine = dt => {
    const one = heat && lit.length === 1 ? lit[0] : TOLD ? at.get(TOLD) : -1, typing = box.value.trim() && !hits.length && hover < 0;
    const of = typing ? -1 : one >= 0 ? one : leg ? leg.to : -1, e = edgeOf(), wrap = d => ((d % e.all) + e.all) % e.all;
    /* the box grows as a question does: the light keeps its share of the way round */
    if (cast.all && cast.all !== e.all) for (const k of ['s', 'goal', 'from']) cast[k] *= e.all / cast.all; cast.all = e.all;
    let want = typing ? 0 : cast.of === -1 ? 0 : .34; const row = PICKED.kind && (PICKED.y !== null || typing);
    if (row) {
      /* a suggestion has it: beside the row that is picked, or where the words are */
      const to = nearest(e, 0, PICKED.y ?? e.h / 2); let d = wrap(to - (cast.of === ROW ? cast.from : cast.s)); if (d > e.all / 2) d -= e.all;
      if (cast.of === ROW) cast.goal += d; else if (cast.of === -1) { cast.s = cast.goal = to; cast.v = 0; } else cast.goal = cast.s + d;
      cast.of = ROW; cast.from = to; lamp.dataset.kind = PICKED.kind; want = 1;
    } else if (of >= 0) {
      const p = one >= 0 ? nodes[one] : { x: cx + glow.spark[0] * R, y: cy + glow.spark[1] * R }, x = p.x - rim.l, y = p.y - rim.t, to = nearest(e, x, y);
      if (of !== cast.of) {
        /* the shorter way round, but for the heading's topics always on, the way it was going */
        let d = wrap(to - cast.s); if (d > e.all * (TOLD && one >= 0 ? .85 : .5)) d -= e.all;
        if (cast.of === -1) { cast.s = cast.goal = to; cast.v = 0; } else cast.goal = cast.s + d;
        cast.of = of; lamp.dataset.kind = nodes[of].el.dataset.kind;
      } else { let d = wrap(to - cast.from); if (d > e.all / 2) d -= e.all; cast.goal += d; }
      cast.from = to;
      /* the nearer, the stronger */
      const [ex, ey] = placeOn(e, to); want = Math.max(want, 1 - .45 * clamp(Math.hypot(x - ex, y - ey) / 520));
    }
    if (motion) {
      /* it leaves and arrives softly: a spring with no bounce, a slow one for the heading, a quick one under a hand */
      const w = (row ? 11 : one >= 0 && !naming && !TOLD ? 6 : 2.7), s = dt / 1000, off = cast.s - cast.goal, step = (cast.v + w * off) * s, fall = Math.exp(-w * s);
      cast.s = cast.goal + (off + step) * fall; cast.v = (cast.v - w * step) * fall;
      cast.a += (want - cast.a) * Math.min(1, dt / (typing || row ? 140 : 320));
    } else { cast.s = cast.goal; cast.a = want; }
    const a = cast.a < .015 ? 0 : cast.a, [x, y] = placeOn(e, cast.s), now = a ? `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)|${a.toFixed(2)}` : '';
    if (now === cast.was) return; cast.was = now; const [move, much] = now.split('|');
    pools.forEach(b => { if (now) b.style.transform = move; b.style.opacity = now ? much : '0'; });
  };

  const picture = dt => { ctx.clearRect(0, 0, W, H); nodes.forEach(n => { n.want = 0; }); draw(dt); shine(dt); names(performance.now(), dt); };
  const frame = now => {
    raf = 0; if (!alive) return;
    /* left alone it moves slowly enough for thirty frames a second, which spares the battery; under a hand, sixty */
    const tended = drag || mouse || seek >= 0 || hits.length || come < 1 || (leg && t < RUN + 1200) || TOLD || (day.on && (day.up < 1 || day.k < 1 || Math.abs(day.v) > 6)) || Math.abs(cast.v) > 12;
    if (last && now - last < (tended ? 15 : 32)) { raf = requestAnimationFrame(frame); return; }
    const dt = Math.min(64, last ? now - last : 16); last = now;
    picture(dt);
    if (motion && seen && !document.hidden) raf = requestAnimationFrame(frame); else last = 0;
  };
  const wake = () => { if (!raf && alive) raf = requestAnimationFrame(frame); };
  const paint = () => {
    const cs = getComputedStyle(stage); ink = cs.getPropertyValue('--ink').trim();
    tint = [1, 3, 5].map(i => parseInt(ink.slice(i, i + 2), 16) / 255);
    nodes.forEach(n => { n.c = getComputedStyle(n.el).getPropertyValue('--kc').trim() || ink; });
  };
  const size = () => {
    const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
    const s = stage.getBoundingClientRect(), head = $('h1', stage).getBoundingClientRect(), form = $('.composer', stage).getBoundingClientRect(), under = $('.hero-foot', stage).getBoundingClientRect();
    const top = head.top - s.top, foot = Math.max(under.bottom, form.bottom) - s.top;
    const b = $('.cbox', stage).getBoundingClientRect(); rim = { l: b.left - s.left, r: b.right - s.left, t: b.top - s.top, b: b.bottom - s.top };
    core = { x: form.left - s.left + form.width / 2, y: (top + foot) / 2, rx: form.width / 2, ry: (foot - top) / 2 };
    if (w !== W || h !== H) {
      W = w; H = h; narrow = w < 700; D = Math.min(2, devicePixelRatio || 1);
      canvas.width = w * D; canvas.height = h * D; ctx.setTransform(D, 0, 0, D, 0, 0); body?.size(w, h, D);
      /* a world wider than the box by as much again: its crown rises over the heading, and its foot is under the cards. On
         an upright screen it is wider than the page */
      R = horizon ? W * 1.12 : Math.max(Math.min(W * .46, H * .8), H * .5); cx = core.x; cy = H * (horizon ? .68 : .15) + R; leg = null;
      /* a new size clears both canvases, so the picture is drawn at once, not a frame later */
      if (last || !raf) picture(0);
    }
    /* the box has opened or closed: the words find their places round it */
    if (hits.length) attend();
    wake();
  };

  /* ---------- attention ---------- */
  const off = [];
  const listen = (el, ev, fn) => { el.addEventListener(ev, fn); off.push(() => el.removeEventListener(ev, fn)); };
  const which = e => { const a = e.target.closest('.globe-dot'); return a ? at.get(a.dataset.way) : -1; };
  let touch = false, tapped = -1;
  const over = e => { const i = which(e); if (i < 0) return; hover = i; if (e.type === 'focusin' && e.target.matches(':focus-visible')) seek = i; attend(); wake(); };
  const leave = e => { if (which(e) >= 0 && !touch) { hover = seek = -1; wake(); } };
  listen(host, 'pointerover', over); listen(host, 'focusin', over); listen(host, 'pointerout', leave); listen(host, 'focusout', leave);
  listen(host, 'pointerdown', e => { touch = e.pointerType === 'touch'; });
  /* a finger has no hover: the first tap names a topic, the second opens it */
  listen(host, 'click', e => {
    const i = which(e); if (i < 0) return;
    if (touch && tapped !== i) { e.preventDefault(); e.stopPropagation(); tapped = i; hover = i; attend(); wake(); return; }
    /* opening: nothing moves from here, so the title leaves from where the point was clicked, and comes home to it */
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
  listen(stage, 'pointerdown', e => { if (e.target !== canvas) return; if (tapped >= 0) { tapped = -1; hover = -1; } drag = e; spin = 0; wake(); });
  listen(stage, 'pointermove', e => {
    if (drag) { const dx = e.clientX - drag.clientX, dy = e.clientY - drag.clientY; drag = e; yaw += dx / R; pitch = clamp(pitch - dy / R, -1.1, Math.max(.6, tilt + .2)); spin = dx / R; leg = null; rest = REST; wake(); }
    if (e.pointerType === 'touch') return; const s = stage.getBoundingClientRect(); mouse = { x: e.clientX - s.left, y: e.clientY - s.top, at: performance.now() }; kept = -1; wake();
  });
  listen(stage, 'pointerleave', () => { mouse = null; drop(); wake(); });
  listen(window, 'pointerup', drop); listen(window, 'pointercancel', drop);
  /* what is typed, or the suggestion that is picked, comes round if it is on the globe */
  const heed = () => {
    const typed = topicKey(PICKED.title ?? box.value); hits = PICKED.title !== null ? nodes.flatMap((n, i) => (topicKey(n.t) === typed ? [i] : [])) : typed.length < 3 ? [] : nodes.map((n, i) => [topicKey(n.t), i]).filter(([k]) => k.includes(typed) || typed.includes(k)).map(([, i]) => i);
    hover = seek = -1; attend(); wake();
  };
  listen(box, 'input', heed);
  listen(document, 'visibilitychange', wake); listen(wide, 'change', () => mountGlobe(stage, data, read));
  const ro = new ResizeObserver(size); ro.observe(stage); ro.observe($('.composer', stage));
  const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); }); io.observe(stage);
  paint(); size();
  /* a globe that can't turn to a thread starts where one is ready */
  if (!left && W && !turns && !next()) { yaw = ready() ?? yaw; B = held(yaw, pitch); picture(0); }

  return {
    stop() { alive = false; LEFT = { yaw, pitch, horizon }; cancelAnimationFrame(raf); off.forEach(f => f()); ro.disconnect(); io.disconnect(); },
    wake, heed,
    name(title) {
      const i = nodes.findIndex(n => topicKey(n.t) === topicKey(title)); if (i < 0) return null;
      kept = i; keptTill = performance.now() + 2500; const n = nodes[i]; n.a = n.was = 1; n.tag.style.opacity = '1'; n.el.classList.add('shown');
      return { hero: n.tag };
    },
  };
}
