/* ================= the drawings five topics' pages open with =================
   Each is computed from its subject where it can be, coloured through the theme or by the subject itself (src/plates.css),
   and tells its story once as its page opens: a path classed dr draws itself in, parts classed fade or vpop come in after
   it. The finished drawing is what shows without motion. A wide one also draws a phone version (vz-n). They load only on
   their own pages (src/app/13-plates.js). */
import { BAR, FOLD, foldRim, hull } from './plates.js';

const esc = (/** @type {unknown} */ s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const f = (/** @type {number} */ n) => Math.round(n * 10) / 10;
/** @param {number} w @param {number} h @param {string} label @param {string} body */
const svg = (w, h, label, body, cls = '', fit = '') => `<svg class="vz${cls ? ` ${cls}` : ''}" viewBox="0 0 ${w} ${h}"${fit ? ` preserveAspectRatio="${fit}"` : ''} role="img" aria-label="${esc(label)}">${body}</svg>`;
/** @param {number} x1 @param {number} y1 @param {number} x2 @param {number} y2 */
const L = (x1, y1, x2, y2, c = 'h') => `<line class="${c}" x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}"/>`;
/** @param {number} x @param {number} y @param {string} s */
const T = (x, y, s, c = '', a = 'start') => `<text${c ? ` class="${c}"` : ''} x="${f(x)}" y="${f(y)}"${a === 'start' ? '' : ` text-anchor="${a}"`}>${esc(s)}</text>`;
const G = (/** @type {string} */ c, /** @type {string} */ body) => `<g class="${c}">${body}</g>`;
/** the same random-looking numbers every build, so a drawing never changes unless its code does */
const rng = (/** @type {number} */ seed) => () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };

/** dots as zero-length strokes, each a short move from the last (a drawing's biggest part, so kept terse)
    @param {number[][]} p */
const dotPath = p => { let d = '', x0 = 0, y0 = 0; for (const [x, y] of p) { const X = Math.round(x), Y = Math.round(y); d += d ? `m${X - x0}${Y - y0 < 0 ? '' : ' '}${Y - y0}h0` : `M${X} ${Y}h0`; x0 = X; y0 = Y; } return d; };
/** dots, terse, in a path of their own class @param {[number, number][]} p @param {string} c */
const dotsPath = (p, c) => `<path class="${c}" d="${dotPath(p)}"/>`;

/* Rubik's Cube: the cube taken apart, as an exploded drawing: its 8 corners, 12 edges and 6 centres, each piece where it
   sits, in the stickers you see from above one corner (white on top, green and red at the sides). Its pieces fit back
   together 43,252,003,274,489,856,000 ways (8! × 3⁷ for the corners, 12!/2 × 2¹¹ for the edges), the count under it. On
   its turn the solid cube comes apart into its pieces, centres first, and the count rolls in. Pointing at a piece reads
   its share of the count. */
/** where the cube's pieces sit, apart or together, and how far apart they float (half-pixel steps are plenty) */
const CUBE = { cx: 182.5, cy: 160, s: 28.5, gap: .58 };
/** a point of the cube (x right-front, y up, z left-front) seen from above one corner, isometric
    @param {number[]} q @returns {[number, number]} */
const iso = ([x, y, z]) => [CUBE.cx + (x - z) * Math.cos(Math.PI / 6) * CUBE.s, CUBE.cy - y * CUBE.s + (x + z) * .5 * CUBE.s];
function rubik() {
  const pieces = [];
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) {
    const n = Math.abs(i) + Math.abs(j) + Math.abs(k); if (!n) continue;
    pieces.push({ i, j, k, kind: n === 3 ? 'corner' : n === 2 ? 'edge' : 'centre' });
  }
  /* back to front: the nearer a piece to the corner you look from, the later it's drawn */
  pieces.sort((p, q) => (p.i + p.j + p.k) - (q.i + q.j + q.k) || (p.j - q.j));
  const r = (/** @type {number} */ v) => Math.round(v * 10) / 10, pt = (/** @type {number[]} */ q) => iso(q).map(r).join(' ');
  /** a face of a piece: its four corners, and its sticker shrunk inside it */
  const face = (/** @type {number[][]} */ q, /** @type {string} */ plastic, /** @type {string} */ sticker) => {
    const c = [0, 1, 2].map(a => q.reduce((t, p) => t + p[a], 0) / 4), inner = q.map(p => p.map((v, a) => c[a] + (v - c[a]) * .8));
    return `<path class="${plastic}" d="M${q.map(pt).join('L')}Z"/>` + (sticker ? `<path class="${sticker}" d="M${inner.map(pt).join('L')}Z"/>` : '');
  };
  let b = '', hits = '';
  pieces.forEach(p => {
    const g = 1 + CUBE.gap, c = [p.i * g, p.j * g, p.k * g], h = .5, at = (/** @type {number[]} */ d) => [c[0] + d[0] * h, c[1] + d[1] * h, c[2] + d[2] * h];
    let body = '';
    body += face([at([-1, 1, -1]), at([1, 1, -1]), at([1, 1, 1]), at([-1, 1, 1])], 'rb-top', p.j === 1 ? 'rb-w' : '');
    body += face([at([1, 1, 1]), at([1, 1, -1]), at([1, -1, -1]), at([1, -1, 1])], 'rb-rt', p.i === 1 ? 'rb-r' : '');
    body += face([at([-1, 1, 1]), at([1, 1, 1]), at([1, -1, 1]), at([-1, -1, 1])], 'rb-lt', p.k === 1 ? 'rb-g' : '');
    /* together, a piece sits a gap's width nearer the middle: how far, for the stylesheet to join them */
    const [x0, y0] = iso([0, 0, 0]), [x1, y1] = iso([p.i * CUBE.gap, p.j * CUBE.gap, p.k * CUBE.gap]);
    b += `<g class="rb-q rb-${p.kind}" style="--x:${(x0 - x1).toFixed(1)}px;--y:${(y0 - y1).toFixed(1)}px">${body}</g>`;
    const read = p.kind === 'corner' ? 'A corner: 8 of them, 8! × 3⁷ = 88,179,840 ways to place them' : p.kind === 'edge' ? 'An edge: 12 of them, 12!/2 × 2¹¹ = 490,497,638,400 ways' : 'A centre: 6 of them, fixed, so each colour keeps its face';
    const shape = hull([[-1, 1, -1], [1, 1, -1], [1, 1, 1], [-1, 1, 1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]].map(d => iso(at(d))));
    hits += `<path class="hit" data-read="${read}" d="M${shape.map(q => q.map(r).join(' ')).join('L')}Z"/>`;
  });
  return svg(365, 350, 'A Rubik’s Cube taken apart: its 8 corners, 12 edges and 6 centres floating apart in their places, white on top, green and red at the sides', b + hits, 'rb', 'xMidYMid slice') + `<p class="rb-n" data-fx="odometer">43,252,003,<wbr>274,489,856,000</p><p class="rb-cap">ways its pieces fit together</p>`;
}
/* Giant squid: a close look at its head, the skin flecked with chromatophores, and its eye, 27 cm across, drawn to scale
   so it won't fit the card: a pupil like a dark well in a silvery iris. Yours, 2.4 cm, sits beside it to the same
   scale. Its skin and eye are in the squid's own colours, paler on paper and deeper at night. On its turn its eye
   grows from the size of yours until it runs off the card. */
function squid() {
  const W = 365, H = 350, k = 17, ex = 312, ey = 205, R = 13.5 * k, r = rng(5);
  let b = `<defs><radialGradient id="sq-iris" cx="${ex}" cy="${ey}" r="${f(R * .62)}" gradientUnits="userSpaceOnUse"><stop class="sq-i0" offset=".5"/><stop class="sq-i1" offset=".8"/><stop class="sq-i2" offset="1"/></radialGradient><radialGradient id="sq-skin" cx="${ex / W}" cy="${ey / H}" r=".9"><stop class="sq-k0" offset=".55"/><stop class="sq-k1" offset="1"/></radialGradient><clipPath id="sq-c"><circle cx="${ex}" cy="${ey}" r="${f(R * .62)}"/></clipPath></defs>`;
  b += `<rect width="${W}" height="${H}" fill="url(#sq-skin)"/>`;
  /* the skin: chromatophores, the squid's colour cells, in three sizes, thinning toward the card's title */
  /** @type {[number, number][][]} */ const cells = [[], [], []];
  for (let i = 0; i < 1500; i++) { const x = r() * W, y = r() * H, d = Math.hypot(x - ex, y - ey); if (d < R + 6 || (x < 190 && y < 74 && r() < .85) || r() > .35 + .65 * Math.max(0, 1 - (d - R) / 160)) continue; cells[r() < .55 ? 0 : r() < .8 ? 1 : 2].push([x, y]); }
  b += cells.map((c, i) => dotsPath(c, `sq-cell sq-c${i}`)).join('');
  /* its eye: the socket's rim, the iris with its fibres, the pupil and a glint */
  let eye = `<circle class="sq-rim" cx="${ex}" cy="${ey}" r="${f(R)}"/><circle class="sq-white" cx="${ex}" cy="${ey}" r="${f(R * .9)}"/><circle fill="url(#sq-iris)" cx="${ex}" cy="${ey}" r="${f(R * .62)}"/>`;
  let fib = ''; for (let a = 0; a < 360; a += 2.5) { const t = a * Math.PI / 180, r1 = R * (.35 + r() * .04), r2 = R * (.56 + r() * .05); fib += `M${f(ex + Math.cos(t) * r1)} ${f(ey + Math.sin(t) * r1)}L${f(ex + Math.cos(t) * r2)} ${f(ey + Math.sin(t) * r2)}`; }
  eye += `<path class="sq-fib" clip-path="url(#sq-c)" d="${fib}"/><circle class="sq-pupil" cx="${ex}" cy="${ey}" r="${f(R * .34)}"/><ellipse class="sq-glint" cx="${f(ex - R * .13)}" cy="${f(ey - R * .14)}" rx="${f(R * .042)}" ry="${f(R * .028)}" transform="rotate(-30 ${f(ex - R * .13)} ${f(ey - R * .14)})"/><circle class="sq-glint sq-g2" cx="${f(ex - R * .2)}" cy="${f(ey - R * .05)}" r="${f(R * .012)}"/>`;
  b += `<g class="sq-eye">${eye}</g>`;
  /* its width, read off where it starts */
  const lx = ex - R;
  b += G('fade w12', L(lx + 2, ey, lx + 34, ey, 'sq-dim') + T(lx - 8, ey - 6, 'Its eye', 'sq-lt', 'end') + T(lx - 8, ey + 10, '27 cm', 'sq-lb', 'end'));
  /* yours, to the same scale, in a chip of its own */
  const yx = 46, yy = H - 62, yr = 1.2 * k;
  b += G('fade w12', `<circle class="sq-chip" cx="${yx}" cy="${yy}" r="${f(yr + 9)}"/><ellipse class="sq-you" cx="${yx}" cy="${yy}" rx="${f(yr)}" ry="${f(yr * .62)}"/><circle class="sq-youi" cx="${yx}" cy="${yy}" r="${f(yr * .5)}"/><circle class="sq-pupil" cx="${yx}" cy="${yy}" r="${f(yr * .22)}"/><circle class="sq-glint" cx="${f(yx - yr * .14)}" cy="${f(yy - yr * .14)}" r="${f(yr * .08)}"/>` + T(yx + yr + 18, yy - 2, 'Yours', 'sq-lt') + T(yx + yr + 18, yy + 13, '2.4 cm', 'sq-lb'));
  b += `<circle class="hit" data-read="Its eye: 27 cm across, as big as any animal’s" cx="${ex}" cy="${ey}" r="${f(R)}"/><circle class="hit" data-read="Yours: 2.4 cm, to the same scale" cx="${yx}" cy="${yy}" r="${f(yr + 9)}"/>`;
  return svg(W, H, 'A giant squid’s eye, 27 cm across, in its chromatophore-flecked skin, too big to fit on the card, beside a human eye, 2.4 cm across, at the same scale', b, 'sq', 'xMidYMid slice');
}

/* Infinity: Cantor's diagonal, on a list that never ends. Any list of numbers between 0 and 1, numbered 1, 2, 3 and on
   (here a half, √2 − 1, e − 2, a third, a seventh, π − 3 and other old friends), set as a table whose rows run on down
   and whose digits run on to the right. Change digit n of row n, each one up by one, and the number you build differs
   from every row, so it is on no list: there are more numbers than there are counting numbers. The new number stands
   under the table with each digit under its own column, at the foot of the band that falls to it from its place on the
   diagonal. On its turn the diagonal lights row by row, and each digit drops to its place below. Pointing at a row
   says how the new number differs from it. */
const CANTOR = ['5000000000', '4142135623', '7182818284', '3333333333', '1428571428', '1415926535', '6180339887', '7320508075'];
function cantor() {
  const W = 365, H = 350, x0 = 71, dx = 24.5, y0 = 96, dy = 22, ny = H - 53, rows = CANTOR.length;
  const X = (/** @type {number} */ c) => x0 + (c - 1) * dx, Y = (/** @type {number} */ n) => f(y0 + (n - 1) * dy), xs = Array.from({ length: 11 }, (_, c) => X(c + 1)).join(' ');
  let b = '';
  CANTOR.forEach((row, i) => {
    /* the rows run on down: the last few a little fainter, each still plain to read */
    const n = i + 1, y = Y(n), d = +row[i], up = (d + 1) % 10, x = X(n), dim = n > 5 ? ` opacity="${f(1 - (n - 5) * .12)}"` : '', read = `Row ${n} has ${d} in place ${n}; the new number has ${up} there`;
    /* the band a diagonal digit falls down, behind the rows below it, to its place in the new number */
    let g = `<rect class="in-band w${n + 1}" x="${x - 9}" y="${f(y + 5)}" width="18" height="${f(ny - y + .5)}" rx="4"/>`;
    g += `<text class="in-n" x="24" y="${y}">${n}</text><text class="in-0" x="${x0 - 13}" y="${y}"${dim} text-anchor="end">0.</text><text class="in-g" x="${xs}" y="${y}"${dim} text-anchor="middle">${row}…</text>`;
    g += `<g class="in-c w${n}"><rect class="in-cell" x="${x - 9}" y="${f(y - 15)}" width="18" height="20" rx="4"/><text class="in-on" x="${x}" y="${y}" text-anchor="middle">${d}</text></g>`;
    g += `<text class="in-nd fade w${n + 3}" x="${x}" y="${ny}" text-anchor="middle">${up}</text>`;
    g += `<rect class="hit" data-read="${read}" y="${f(y - 15.5)}" width="${W}" height="${dy}"/><rect class="hit" data-read="${read}" x="${f(x - dx / 2)}" y="${ny - 22}" width="${dx}" height="30"/>`;
    b += `<g class="in-row">${g}</g>`;
  });
  b += `<text class="in-more" x="24" y="${f(Y(rows) + 17)}">⋮</text>`;
  /* the new number, built down the diagonal, each digit one up */
  b += L(18, ny - 27, W - 18, ny - 27, 'in-rule');
  b += `<text class="in-new" x="${x0 - 13}" y="${ny}" text-anchor="end">0.</text><text class="in-new" x="${X(rows + 1)}" y="${ny}" text-anchor="middle">…</text>` + T(W - 18, ny, 'On no list', 'in-tag fade w13', 'end');
  b += T(18, H - 16, 'Digit n differs from row n’s, for every n', 'in-note fade w14');
  return svg(W, H, 'Cantor’s diagonal: a list of numbers between 0 and 1, numbered 1, 2, 3 and running on, its diagonal digits lit, and below it a new number built from them, each digit one more and set under its own column, which differs from every row and so is on no list', b, 'in', 'xMidYMid slice');
}

/* Origami: a sheet of paper in Miura's fold, the fold that opened the Space Flyer Unit's solar array in one pull. It is
   held by its left edge on a table, under one window up and to the left, with the outline of the whole sheet it opens
   to drawn round it, and a ring on its free corner: the one corner to pull. The page lays the sheet itself, since it
   moves (src/app/13-landing.js), from the fold's own geometry and the light worked out on it (src/shared/plates.js):
   on its turn the folded packet pulls open, and the pointer, a thumb dragged across the card, or the arrow keys take
   the corner along its way, the only motion it has. A phone gets a shorter sheet and its own camera. */
/** @param {'w' | 'n'} v */
function origamiPlate(v) {
  const C = FOLD.cams[v];
  /* the whole sheet's outline, flat on the table: how far it opens */
  const b = `<path class="fd-ghost" d="M${foldRim(0, v).map(q => q.map(f).join(' ')).join('L')}Z"/>`;
  return svg(C.W, C.H, 'A sheet of paper in Miura’s fold, a zigzag of parallelograms that opens and closes in a single motion: half open, inside the outline of the whole sheet', b, `vz-${v} fd`);
}
const origami = () => `${origamiPlate('w')}${origamiPlate('n')}<canvas class="fd-cv" aria-hidden="true"></canvas><b class="fd-l">Miura fold</b><input class="fd-pull" type="range" step="4" aria-label="Pull the sheet open or shut">`;

/* Magnets: iron filings round a bar magnet, each lying along the field where it fell (src/shared/plates.js: the bar's
   poles as two charges just inside its ends), gathered where the field is strong and a little scattered where it is
   weak. The page draws the filings on a canvas, since there are some 1,800 and they move: on its turn they swing from
   scattered into line, rippling out from the bar, and the pointer, or a thumb dragged across the card, is a pole they
   turn toward. */
function magnets() {
  const { W, H, cx, cy, len, h } = BAR, x0 = cx - len / 2;
  let b = `<rect class="mg-s" x="${f(x0)}" y="${f(cy - h / 2)}" width="${f(len / 2)}" height="${h}" rx="4"/><rect class="mg-n" x="${f(cx)}" y="${f(cy - h / 2)}" width="${f(len / 2)}" height="${h}" rx="4"/>`;
  b += `<rect class="mg-edge" x="${f(x0)}" y="${f(cy - h / 2)}" width="${len}" height="${h}" rx="4"/>`;
  b += T(x0 + len / 4, cy + 5, 'S', 'mg-l', 'middle') + T(cx + len / 4, cy + 5, 'N', 'mg-l', 'middle');
  return `<canvas class="mg-cv" aria-hidden="true"></canvas>` + svg(W, H, 'Iron filings round a bar magnet, lying along its field: looping from its north pole round to its south, crowded at the poles', b, 'mg', 'xMidYMid slice');
}

/** Each drawing by its topic, and what makes it move (src/app/13-plates.js). @type {Record<string, { art: () => string, fx?: 'origami' | 'magnets' }>} */
export const DRAWINGS = {
  'Origami': { art: origami, fx: 'origami' },
  'Magnets': { art: magnets, fx: 'magnets' },
  'Rubik’s Cube': { art: rubik },
  'Giant squid': { art: squid },
  'Infinity': { art: cantor },
};
