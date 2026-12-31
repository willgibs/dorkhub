/* ================= a number, drawn in points of light (trial, for the Stage: 20-looks.js) =================
   A page's marks are words ("20 Suns", "90 minutes", "1947"). What they say can be drawn from the words alone, so a drawing costs the
   writer nothing: so many of a thing, a time on a dial, a length on a rule, the years since, a part of a whole. A mark that says none
   of these ("Water", "Photo 51") is left to its letters: nothing is drawn that the words do not say. */

const WORDS = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, dozen: 12, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, hundred: 100 };
const TIMES = { thousand: 1e3, million: 1e6, billion: 1e9, trillion: 1e12 };
const PARTS = { half: .5, 'a half': .5, 'one half': .5, 'a third': 1 / 3, 'one third': 1 / 3, 'two thirds': 2 / 3, 'a quarter': .25, 'one quarter': .25, 'three quarters': .75, 'a fifth': .2, 'one in five': .2, 'one in ten': .1, 'a tenth': .1 };
const LONG = /^(mm|cm|m|km|millimet(?:re|er)s?|centimet(?:re|er)s?|met(?:re|er)s?|kilomet(?:re|er)s?|miles?|foot|feet|ft|inch(?:es)?|yards?|light[- ]years?)$/i;
/* what is weighed or measured another way is no count of things */
const NOT = /^(°|degrees?|kelvin|[ck]$|kg|kilos?|kilograms?|grams?|g$|mg|tonnes?|tons?|pounds?|lbs?|ounces?|lit(?:re|er)s?|ml|volts?|watts?|k?w$|hz|khz|mhz|ghz|km\/h|mph|m\/s|bc|bce|ad|ce|am|pm|percent$|per |to |by |x )/i;
const NOW = new Date().getFullYear();

/** what a mark says, where it can be drawn @param {string} mark @param {string} [of] what follows it
    @returns {{ is: 'years', years: number[] } | { is: 'dial', n: number, turn: number, once: string } | { is: 'long', n: number, unit: string, round: boolean } | { is: 'part', n: number } | { is: 'count', n: number, unit: string } | null} */
export function readMark(mark, of = '') {
  const s = mark.replace(/[’']/g, '’').replace(/\s+/g, ' ').trim().replace(/^(about|around|over|under|nearly|almost|some|up to|more than|less than|only|just|a(?= dozen)|c\.|~|≈)\s*/i, ''), low = s.toLowerCase().replace(/-/g, ' ');
  const of_ = /^(\w+) (?:in|out of) (\w+)$/.exec(low), num = (/** @type {string} */ w) => (/^\d+$/.test(w) ? +w : /** @type {any} */ (WORDS)[w]);
  if (of_ && num(of_[1]) < num(of_[2])) return { is: 'part', n: num(of_[1]) / num(of_[2]) };
  if (low in PARTS) return { is: 'part', n: /** @type {any} */ (PARTS)[low] };
  /* a year, or two; with a place or a month beside it at most */
  const years = [...s.matchAll(/(?<![\d,.])(1[0-9]{3}|20[0-9]{2})(?![\d,.%]|s\b)/g)].map(m => +m[1]).filter(y => y <= NOW);
  if (years.length && !/[a-z]/.test(s.replace(/\b(and|to|or)\b/g, '').replace(/(?<![\p{L}])\p{Lu}[\p{L}’.]*/gu, ''))) return { is: 'years', years };
  const m = /^([\d][\d,]*(?:\.\d+)?|[a-z]+)\s*(thousand|million|billion|trillion)?\s*(%|\p{L}.*)?$/iu.exec(s); if (!m) return null;
  const digits = /^\d/.test(m[1]), word = /** @type {any} */ (WORDS)[m[1].toLowerCase()]; if (!digits && !word) return null;
  /* a letter run onto the figures is part of a name (51st, 3D) */
  if (digits && !m[2] && m[3] && m[3] !== '%' && !/\s/.test(s[m[1].length]) && !LONG.test(m[3])) return null;
  const n = (digits ? +m[1].replace(/,/g, '') : word) * (m[2] ? /** @type {any} */ (TIMES)[m[2].toLowerCase()] : 1), unit = (m[3] || '').trim(); if (!(n > 0) || !unit) return null;
  if (unit === '%' || /^per ?cent/i.test(unit)) return n <= 100 ? { is: 'part', n: n / 100 } : null;
  const time = /^(second|minute|hour)s?$/i.exec(unit)?.[1].toLowerCase();
  if (time === 'second' && n <= 240) return { is: 'dial', n, turn: 60, once: 'a minute' }; if (time === 'minute' && n <= 240) return { is: 'dial', n, turn: 60, once: 'an hour' };
  if (time === 'hour' && n <= 96) return n <= 4 ? { is: 'dial', n: n * 60, turn: 60, once: 'an hour' } : { is: 'dial', n, turn: 24, once: 'a day' };
  if (LONG.test(unit)) return { is: 'long', n, unit, round: /\b(across|wide|round|diameter)\b/i.test(of) };
  /* "a few", "a week": no number was given; and a unit is one or two words, not a sentence */
  if (NOT.test(unit) || (!digits && m[1].length < 3) || unit.split(' ').length > 3) return null;
  return n >= 2 ? { is: 'count', n, unit } : null;
}

const words = (/** @type {number} */ n) => (n >= 1e12 ? `${n / 1e12} trillion` : n >= 1e9 ? `${n / 1e9} billion` : n >= 1e6 ? `${n / 1e6} million` : n.toLocaleString('en-US'));
const step = (/** @type {number} */ n, /** @type {number} */ most) => (n <= most ? 1 : 10 ** Math.ceil(Math.log10(n / most)));
/** what a reader needs to be told to read the drawing @param {any} f @returns {string} */
export function keyOf(f) {
  if (!f) return ''; if (f.is === 'years') { const n = NOW - Math.max(...f.years); return f.years.length > 1 ? `${Math.abs(f.years[1] - f.years[0])} years apart` : n > 1 ? `${n} years ago` : ''; }
  if (f.is === 'dial') return `Once round is ${f.once}`; if (f.is === 'part') return '';
  const each = step(f.n, f.is === 'long' ? 120 : 1000); return each > 1 ? `Each ${f.is === 'long' ? 'mark' : 'point'} is ${words(each)} ${f.unit}` : '';
}

/** @typedef {[number, number, number, number]} Dot across, down, how big, and how lit (0 to 1) */
/** where the points stand for what a mark says, in a box @param {any} f @param {number} W @param {number} H @param {number} from the first year its page speaks of @returns {Dot[]} */
export function placesOf(f, W, H, from) {
  /** @type {Dot[]} */ const out = [], TAU = Math.PI * 2;
  if (f.is === 'count') {
    const each = step(f.n, 1000), n = Math.max(1, Math.round(f.n / each));
    if (n <= 24 && each === 1) {
      /* few enough to be things: each is a light, with a little dust around it */
      let cols = 1, d = 0; for (let c = 1; c <= n; c++) { const s = Math.min(W / (c * 1.28 - .28), H / (Math.ceil(n / c) * 1.28 - .28)); if (s > d + .5) { d = s; cols = c; } } d = Math.min(d, H * .82, W * .5); const gap = d * 1.28, rows = Math.ceil(n / cols), k = Math.min(170, Math.floor(1150 / n)), y0 = H - (rows * 1.28 - .28) * d;
      for (let i = 0; i < n; i++) { const x = (i % cols) * gap + d / 2, y = y0 + Math.floor(i / cols) * gap + d / 2; for (let j = 0; j < k; j++) { const r = j < 3 ? 0 : Math.sqrt(.34 + .66 * (j - 2.5) / (k - 3)), a = j * 2.39996 + i; out.push([x + Math.cos(a) * r * d / 2, y + Math.sin(a) * r * d / 2, j < 3 ? d * [.23, .11, .055][j] : Math.max(.8, d * .011), j < 3 ? [.31, .5, .95][j] : .3 - .22 * r]); } }
      return out;
    }
    let cols = Math.max(1, Math.round(Math.sqrt(n * W / H))); let s = Math.min(W / cols, H / Math.ceil(n / cols)); if (Math.ceil(n / cols) * s > H) cols++; s = Math.min(26, W / cols, H / Math.ceil(n / cols)); if (s === 26) cols = Math.min(n, Math.floor(W / s)); const rows = Math.ceil(n / cols);
    for (let i = 0; i < n; i++) out.push([(i % cols + .5) * s, H - rows * s + (Math.floor(i / cols) + .5) * s, Math.min(4.2, s * .22), .9]); return out;
  }
  if (f.is === 'part') { const s = Math.min(30, W / 20, H / 5), lit = Math.round(f.n * 100); for (let i = 0; i < 100; i++) out.push([(i % 20 + .5) * s, H - 5 * s + (Math.floor(i / 20) + .5) * s, s * .24, i < lit ? 1 : .08]); return out; }
  if (f.is === 'dial') {
    const R = Math.min(H, W) / 2, rings = Math.max(1, Math.ceil(f.n / f.turn - 1e-6)), thick = Math.min(R * .3, R * .72 / rings), per = 6, u = Math.min(1, .3 + R / 270);
    for (let r = 0; r < rings; r++) for (let i = 0; i < f.turn; i++) { const on = f.n - r * f.turn - i, a = i / f.turn * TAU - Math.PI / 2, big = i % (f.turn === 24 ? 6 : 5) === 0; for (let j = 0; j < per; j++) { const lit = on > j / per, q = R - r * thick - 3 - j * thick * (big ? .13 : .1); out.push([R + Math.cos(a) * q, H - R + Math.sin(a) * q, (lit ? 2.3 : 1.3) * u, lit ? 1 - j * .1 : .1]); } }
    return out;
  }
  if (f.is === 'long') {
    const each = step(f.n, 120), n = Math.max(1, f.n / each), sub = n > 12 ? 1 : /^(foot|feet|ft)$/i.test(f.unit) ? 12 : 10, all = Math.round(n * sub), rule = 34, w = f.round ? Math.min(W, H - rule) : W, u = Math.min(1, .4 + w / 500), disc = Math.round(Math.min(640, Math.max(220, w * 2.4)));
    for (let i = 0; i <= all; i++) { const tall = sub > 1 ? i % sub === 0 : i % 10 === 0, half = sub > 1 ? i % (sub / 2) === 0 : i % 5 === 0, k = tall ? 6 : half ? 4 : 2; for (let j = 0; j < k; j++) out.push([i / all * w, H - 2 - j * 4.6, (tall ? 1.9 : 1.5) * u, tall ? .95 : .5]); }
    const y = H - rule - (f.round ? w / 2 : 16);
    if (f.round) for (let j = 0; j < disc; j++) { const r = Math.sqrt((j + .5) / disc), a = j * 2.39996; out.push([w / 2 + Math.cos(a) * r * w / 2, y + Math.sin(a) * r * w / 2 - 8, (1.5 + 1.3 * r) * u, .1 + .9 * r ** 5]); }
    else for (let i = 0, k = Math.min(260, Math.round(w / 4)); i <= k; i++) out.push([i / k * w, y, 2.4, 1]);
    return out;
  }
  /* the years, one after another, up to this one; those since are lit */
  const first = Math.min(from, ...f.years), span = Math.max(1, NOW - first), each = step(span, 200), n = Math.ceil(span / each), at = Math.min(...f.years), mid = H - 26, u = Math.min(1, .3 + H / 400);
  for (let i = 0; i <= n; i++) { const y = NOW - (n - i) * each, k = y % (10 * each) === 0 ? 5 : 2, x = n ? i / n * (W - 40) + 20 : 20, since = y >= at; for (let j = 0; j < k; j++) out.push([x, mid + j * 5, (since ? 2 : 1.5) * u, since ? .62 : .12]); }
  for (const y of f.years) { const x = (y - first) / span * (W - 40) + 20, tall = Math.min(H - 60, 230); for (let j = 0; j < 46; j++) out.push([x, mid - j / 45 * tall, (1.6 + j / 45 * 1.2) * u, .35 + .65 * j / 45]); for (let j = 0; j < 90; j++) { const r = Math.sqrt((j + .5) / 90), a = j * 2.39996; out.push([x + Math.cos(a) * r * 17 * u, mid - tall + Math.sin(a) * r * 17 * u, (2.6 - r) * u, 1 - .5 * r]); } }
  return out;
}

const sprite = (/** @type {string} */ core, /** @type {string} */ glow) => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d')), r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, core); r.addColorStop(.3, core); r.addColorStop(.42, glow); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); return c; };
const LIGHT = new Map();
const lightOf = (/** @type {string} */ hue) => { if (!LIGHT.has(hue)) LIGHT.set(hue, sprite('#fff', `${hue}66`)); return LIGHT.get(hue); };
function paintDots(/** @type {CanvasRenderingContext2D} */ g, /** @type {Float32Array} */ P, /** @type {number} */ n, /** @type {string} */ hue) {
  const lit = lightOf(hue); g.globalCompositeOperation = 'lighter'; g.fillStyle = '#C9CDD6';
  for (let i = 0; i < n; i++) { const o = i * 8, a = P[o + 3]; if (a < .02) continue; const r = P[o + 2], x = P[o], y = P[o + 1]; if (a > .3) { g.globalAlpha = Math.min(1, a); const s = r * 3.4; g.drawImage(lit, x - s, y - s, s * 2, s * 2); } else { g.globalAlpha = Math.min(1, a * 1.9); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } }
  g.globalAlpha = 1;
}
const fit = (/** @type {HTMLCanvasElement} */ cv, /** @type {number} */ W, /** @type {number} */ H) => { const D = Math.min(2, devicePixelRatio || 1), w = Math.round(W * D), h = Math.round(H * D), g = /** @type {CanvasRenderingContext2D} */ (cv.getContext('2d')); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; cv.style.width = `${W}px`; cv.style.height = `${H}px`; } g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H); return g; };

/** one drawing, still @param {HTMLCanvasElement} cv @param {any} f @param {number} W @param {number} H @param {number} from @param {string} hue */
export function still(cv, f, W, H, from, hue) { const at = placesOf(f, W - 12, H - 12, from), P = new Float32Array(at.length * 8); at.forEach((d, i) => P.set([d[0] + 6, d[1] + 6, d[2], d[3]], i * 8)); paintDots(fit(cv, W, H), P, at.length, hue); }

/** points that go from one drawing to the next: the same lights, standing elsewhere @param {HTMLCanvasElement} cv */
export function swarm(cv) {
  const N = 1300, P = new Float32Array(N * 8); let W = 0, H = 0, hue = '#93B4FF', raf = 0, last = 0, fresh = true;
  const draw = () => paintDots(fit(cv, W, H), P, N, hue);
  /* each goes at its own pace, so a drawing gathers instead of sliding over */
  const move = (/** @type {number} */ now) => {
    const dt = Math.min(.04, (now - last) / 1000 || .016); last = now; let far = 0;
    for (let i = 0; i < N; i++) { const o = i * 8, k = 1 - Math.exp(-dt * (4.6 + (i * 7 % 13) * .42)); for (let j = 0; j < 4; j++) { const d = P[o + 4 + j] - P[o + j]; P[o + j] += d * k; if (j < 2 ? P[o + 7] > .01 && Math.abs(d) > .3 : Math.abs(d) > .012) far++; } }
    draw(); raf = far ? requestAnimationFrame(move) : 0;
  };
  return {
    /** @param {Dot[] | null} at @param {{ w: number, h: number, x: number, y: number, hue: string, still: boolean }} o the canvas, and where in it the drawing stands */
    show(at, o) {
      W = o.w; H = o.h; hue = o.hue; const n = at ? Math.min(N, at.length) : 0;
      for (let i = 0; i < N; i++) {
        const q = i * 8; if (n && at) { const d = at[i < n ? i : (i * 31) % n]; P[q + 4] = d[0] + o.x; P[q + 5] = d[1] + o.y; P[q + 6] = d[2]; P[q + 7] = i < n ? d[3] : 0; if (fresh) { const a = i * 2.39996, r = 60 + (i * 53 % 97) * 4; P[q] = P[q + 4] + Math.cos(a) * r; P[q + 1] = P[q + 5] + Math.sin(a) * r; P[q + 2] = d[2]; } } else { P[q + 7] = 0; P[q + 5] = P[q + 1] - 26 - (i * 17 % 40); }
      }
      if (n) fresh = false;
      if (o.still) { for (let i = 0; i < N; i++) for (let j = 0; j < 4; j++) P[i * 8 + j] = P[i * 8 + 4 + j]; draw(); return; }
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(move); }
    },
  };
}
