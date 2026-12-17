/* ================= the front page, by hand =================
   Will's call (2026-10-15): while the front page is updated by hand, every card is its own piece.
   The thirty-two topics planned as pages written ahead of time (and Bioluminescence, and Optical illusions) are here
   with a hook each; a dozen lead in as cards, each a cover of our own (Will, 2026-12-16); the rest turn up as
   suggestions; and the threads between them make the map. Every claim carries its source, checked before it went in.
   No model writes any of it. `scripts/build.mjs` turns this into public/front.json, which only the front page fetches,
   and public/plates.json, the drawings five topics still open with. Until a topic's page is written, it opens a
   placeholder made from its hook and threads (lib/placeholder.js). */
import { cover } from '../src/shared/covers.js';
import { BAR, FOLD, foldRim, hull } from '../src/shared/plates.js';
import { topicKey } from '../src/shared/world.js';

/** @typedef {{ t: string, k: string, h: string, src: string }} FrontTopic */
/** @type {FrontTopic[]} */
export const FRONT = [
  { t: 'Black holes', k: 'phenomenon', h: 'Squeeze Earth into an 18 mm marble and it would become one.', src: 'https://en.wikipedia.org/wiki/Schwarzschild_radius' },
  { t: 'Northern lights', k: 'phenomenon', h: 'The green and the red are the same oxygen, glowing at different heights.', src: 'https://science.nasa.gov/earth/earth-observatory/auroras-dancing-in-the-night' },
  { t: 'Venus flytraps', k: 'creature', h: 'It counts: two touches within 20 seconds shut it, five start digestion.', src: 'https://en.wikipedia.org/wiki/Venus_flytrap' },
  { t: 'Quicksand', k: 'phenomenon', h: 'You can’t sink past your waist, but pulling a foot out takes the force to lift a car.', src: 'https://en.wikipedia.org/wiki/Quicksand' },
  { t: 'Stonehenge', k: 'place', h: 'Its Altar Stone came from the north of Scotland, about 750 km away.', src: 'https://www.ucl.ac.uk/news/2024/aug/stonehenge-altar-stone-came-scotland-not-wales' },
  { t: 'Supernovas', k: 'phenomenon', h: 'In 1054 one shone in daylight for 23 days. Its wreck is the Crab Nebula.', src: 'https://en.wikipedia.org/wiki/SN_1054' },
  { t: 'Diamonds', k: 'thing', h: 'Most natural diamonds are between 1 and 3.5 billion years old.', src: 'https://en.wikipedia.org/wiki/Diamond' },
  { t: 'Volcanoes', k: 'phenomenon', h: 'Three-quarters of Earth’s magma comes out unseen, along ridges on the ocean floor.', src: 'https://en.wikipedia.org/wiki/Submarine_volcano' },
  { t: 'Coral reefs', k: 'place', h: 'Under 1% of the sea floor, home to an estimated quarter of all marine species.', src: 'https://floridakeys.noaa.gov/corals/biodiversity.html' },
  { t: 'Dreams', k: 'phenomenon', h: 'The longest dream of the night comes just before you wake.', src: 'https://en.wikipedia.org/wiki/Rapid_eye_movement_sleep' },
  { t: 'Fingerprints', k: 'thing', h: 'Their ridges may be for touch more than grip: they amplify what a fingertip feels.', src: 'https://en.wikipedia.org/wiki/Fingerprint' },
  { t: 'Terracotta Army', k: 'work', h: 'Some 8,000 soldiers, found in 1974 by farmers digging a well.', src: 'https://en.wikipedia.org/wiki/Terracotta_Army' },
  { t: 'Atlantis', k: 'mystery', h: 'Every telling of it goes back to two dialogues Plato wrote around 360 BC.', src: 'https://en.wikipedia.org/wiki/Atlantis' },
  { t: 'Magnets', k: 'thing', h: 'Cut a magnet in half and you get two magnets, never a lone pole.', src: 'https://en.wikipedia.org/wiki/Magnetic_monopole' },
  { t: 'Infinity', k: 'concept', h: 'Some infinities are bigger than others.', src: 'https://en.wikipedia.org/wiki/Cantor%27s_diagonal_argument' },
  { t: 'Time travel', k: 'idea', h: 'Travel into the future is real: a year in orbit leaves you a few milliseconds younger.', src: 'https://en.wikipedia.org/wiki/Time_travel' },
  { t: 'Ice ages', k: 'era', h: 'We are living in one: there is still ice at both poles.', src: 'https://en.wikipedia.org/wiki/Ice_age' },
  { t: 'Fireworks', k: 'thing', h: 'Every colour is a metal, and blue is the hardest to make.', src: 'https://www.aps.org/apsnews/2026/06/the-showy-science-of-fireworks' },
  { t: 'Rubik’s Cube', k: 'thing', h: '43 quintillion positions, and every one can be solved in 20 moves.', src: 'https://www.cube20.org/' },
  { t: 'Pompeii', k: 'place', h: 'Two-thirds of the town has been dug out of the ash. The rest is still buried.', src: 'https://en.wikipedia.org/wiki/Pompeii' },
  { t: 'Mona Lisa', k: 'work', h: 'Its fame took off when it was stolen from the Louvre in 1911.', src: 'https://en.wikipedia.org/wiki/Mona_Lisa' },
  { t: 'Lightning', k: 'phenomenon', h: 'A bolt heats the air to 30,000 °C, five times hotter than the Sun’s surface.', src: 'https://www.weather.gov/safety/lightning-science-thunder' },
  { t: 'Octopuses', k: 'creature', h: 'Two-thirds of an octopus’s neurons are in its arms.', src: 'https://www.sciencealert.com/here-s-how-octopus-arms-make-decisions-without-input-from-the-brain' },
  { t: 'Hieroglyphs', k: 'concept', h: 'For some 1,400 years nobody could read them, until Champollion in 1822.', src: 'https://en.wikipedia.org/wiki/Egyptian_hieroglyphs' },
  { t: 'Giant squid', k: 'creature', h: 'Its eyes reach 27 cm across, as big as any animal’s.', src: 'https://en.wikipedia.org/wiki/Giant_squid' },
  { t: 'DNA', k: 'thing', h: 'Unwound, the DNA in one of your cells would stretch about 2 metres.', src: 'https://en.wikipedia.org/wiki/DNA' },
  { t: 'Antarctica', k: 'place', h: 'If all its ice melted, the seas would rise about 58 metres.', src: 'https://en.wikipedia.org/wiki/Antarctic_ice_sheet' },
  { t: 'Origami', k: 'technique', h: 'A big enough sheet can be folded into any flat-sided shape, without a single cut.', src: 'https://en.wikipedia.org/wiki/Mathematics_of_paper_folding' },
  { t: 'Boomerangs', k: 'thing', h: 'Most boomerangs were never meant to come back.', src: 'https://en.wikipedia.org/wiki/Boomerang' },
  { t: 'Enigma machine', k: 'thing', h: 'It never turned a letter into itself, and that flaw helped break it.', src: 'https://en.wikipedia.org/wiki/Cryptanalysis_of_the_Enigma' },
  { t: 'Apollo 11', k: 'event', h: 'Armstrong steered past a boulder field and landed with under a minute of fuel to spare.', src: 'https://en.wikipedia.org/wiki/Apollo_11' },
  { t: 'Holograms', k: 'thing', h: 'Cut one in half and each piece still shows the whole scene.', src: 'https://en.wikipedia.org/wiki/Holography' },
  { t: 'Bioluminescence', k: 'phenomenon', h: 'Most animals in the deep ocean make their own light.', src: 'https://en.wikipedia.org/wiki/Bioluminescence' },
  { t: 'Optical illusions', k: 'phenomenon', h: 'Your brain guesses what it sees. An illusion is that guess, caught out.', src: 'https://en.wikipedia.org/wiki/Optical_illusion' },
];

/** The threads between them: why two topics belong together, short enough to write along a line.
    @typedef {{ a: string, b: string, l: string, src: string }} Thread */
/** @type {Thread[]} */
export const THREADS = [
  { a: 'Black holes', b: 'Supernovas', l: 'a heavy star’s collapse', src: 'https://en.wikipedia.org/wiki/Stellar_black_hole' },
  { a: 'Black holes', b: 'Time travel', l: 'time slows near them', src: 'https://en.wikipedia.org/wiki/Gravitational_time_dilation' },
  { a: 'Black holes', b: 'Holograms', l: 'the holographic principle', src: 'https://en.wikipedia.org/wiki/Holographic_principle' },
  { a: 'Black holes', b: 'Infinity', l: 'a singularity', src: 'https://en.wikipedia.org/wiki/Gravitational_singularity' },
  { a: 'Northern lights', b: 'Magnets', l: 'Earth’s magnetic field', src: 'https://en.wikipedia.org/wiki/Aurora' },
  { a: 'Northern lights', b: 'Antarctica', l: 'the southern lights', src: 'https://en.wikipedia.org/wiki/Aurora' },
  { a: 'Northern lights', b: 'Fireworks', l: 'light from excited atoms', src: 'https://en.wikipedia.org/wiki/Emission_spectrum' },
  { a: 'Lightning', b: 'Volcanoes', l: 'volcanic lightning', src: 'https://en.wikipedia.org/wiki/Volcanic_lightning' },
  { a: 'Lightning', b: 'Venus flytraps', l: 'electrical signals', src: 'https://en.wikipedia.org/wiki/Venus_flytrap' },
  { a: 'Lightning', b: 'Quicksand', l: 'it fuses sand into glass', src: 'https://en.wikipedia.org/wiki/Fulgurite' },
  { a: 'Volcanoes', b: 'Pompeii', l: 'Vesuvius, AD 79', src: 'https://en.wikipedia.org/wiki/Eruption_of_Mount_Vesuvius_in_79_AD' },
  { a: 'Volcanoes', b: 'Atlantis', l: 'Thera’s eruption, maybe', src: 'https://en.wikipedia.org/wiki/Minoan_eruption' },
  { a: 'Volcanoes', b: 'Diamonds', l: 'eruptions carry them up', src: 'https://en.wikipedia.org/wiki/Kimberlite' },
  { a: 'Ice ages', b: 'Antarctica', l: 'ice cores 800,000 years deep', src: 'https://en.wikipedia.org/wiki/European_Project_for_Ice_Coring_in_Antarctica' },
  { a: 'Ice ages', b: 'Coral reefs', l: 'seas 120 m lower', src: 'https://en.wikipedia.org/wiki/Last_Glacial_Maximum' },
  { a: 'Octopuses', b: 'Giant squid', l: 'both cephalopods', src: 'https://en.wikipedia.org/wiki/Cephalopod' },
  { a: 'Octopuses', b: 'Dreams', l: 'two kinds of sleep, like ours', src: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10322707/' },
  { a: 'Octopuses', b: 'Coral reefs', l: 'they hunt with reef fish', src: 'https://www.nature.com/articles/s41559-024-02525-y' },
  { a: 'DNA', b: 'Fingerprints', l: 'twins share one, not the other', src: 'https://en.wikipedia.org/wiki/Fingerprint' },
  { a: 'DNA', b: 'Origami', l: 'DNA origami', src: 'https://en.wikipedia.org/wiki/DNA_origami' },
  { a: 'DNA', b: 'Stonehenge', l: 'ancient DNA of its builders', src: 'https://www.nature.com/articles/s41559-019-0871-9' },
  { a: 'Enigma machine', b: 'Hieroglyphs', l: 'cracked with known words', src: 'https://en.wikipedia.org/wiki/Known-plaintext_attack' },
  { a: 'Enigma machine', b: 'Rubik’s Cube', l: 'permutations', src: 'https://en.wikipedia.org/wiki/Rubik%27s_Cube_group' },
  { a: 'Rubik’s Cube', b: 'Infinity', l: 'huge, but finite', src: 'https://www.cube20.org/' },
  { a: 'Terracotta Army', b: 'Pompeii', l: 'found digging for water', src: 'https://en.wikipedia.org/wiki/Terracotta_Army' },
  { a: 'Terracotta Army', b: 'Mona Lisa', l: 'once far more colourful', src: 'https://en.wikipedia.org/wiki/Mona_Lisa' },
  { a: 'Atlantis', b: 'Hieroglyphs', l: 'Plato credited Egyptian priests', src: 'https://en.wikipedia.org/wiki/Atlantis' },
  { a: 'Apollo 11', b: 'Antarctica', l: 'Moon rocks in the ice', src: 'https://en.wikipedia.org/wiki/Allan_Hills_A81005' },
  { a: 'Boomerangs', b: 'Hieroglyphs', l: 'Tutankhamun’s boomerangs', src: 'https://australian.museum/learn/news/blog/aboriginal-boomerangs-tutankhamun/' },
  { a: 'Fireworks', b: 'Supernovas', l: 'metals forged in stars', src: 'https://en.wikipedia.org/wiki/Nucleosynthesis' },
  { a: 'Magnets', b: 'Venus flytraps', l: 'the trap’s own magnetic field', src: 'https://www.sci.news/biology/venus-flytraps-measurable-magnetic-fields-09313.html' },
  { a: 'Bioluminescence', b: 'Fireworks', l: 'cold light and hot light', src: 'https://en.wikipedia.org/wiki/Bioluminescence' },
  { a: 'Optical illusions', b: 'Mona Lisa', l: 'a smile that fades as you look', src: 'https://en.wikipedia.org/wiki/Mona_Lisa' },
  { a: 'Optical illusions', b: 'Infinity', l: 'stairs that climb forever', src: 'https://en.wikipedia.org/wiki/Penrose_stairs' },
];

/** The pages written before the front page was made by hand. They stay, free, for Surprise me and the
    pages a paused page offers. @type {{ t: string, k: string, h: string }[]} */
export const EARLIER = [
  { t: 'The Carrington Event', k: 'event', h: 'The 1859 solar storm that set telegraph offices sparking.' },
  { t: 'Tardigrades', k: 'creature', h: 'Animals that survive freezing, boiling and the vacuum of space.' },
  { t: 'Whale falls', k: 'phenomenon', h: 'One dead whale can feed a deep-sea ecosystem for decades.' },
  { t: 'The Antikythera mechanism', k: 'thing', h: 'A 2,000-year-old Greek computer, found in a shipwreck.' },
  { t: 'The Voynich manuscript', k: 'mystery', h: 'A 600-year-old book that nobody can read.' },
  { t: 'Umami', k: 'concept', h: 'The fifth taste, first identified in a bowl of seaweed broth.' },
  { t: 'Why is ice slippery?', k: 'mystery', h: 'Physicists have argued about it since Michael Faraday.' },
  { t: 'The Great Emu War', k: 'event', h: 'In 1932 Australia sent machine guns after emus. The emus won.' },
  { t: 'Kessler syndrome', k: 'concept', h: 'How one collision could lock us out of orbit for generations.' },
  { t: 'Fresnel lenses', k: 'thing', h: 'How lighthouses folded a giant lens into rings of glass.' },
  { t: 'Tulip mania', k: 'event', h: 'The 1630s bubble where a single bulb reportedly cost a house.' },
];
/** Every page written ahead of time, the front page's first: each opens free and instant (one of the
    front page's that isn't written yet opens its placeholder, lib/placeholder.js). */
export const DOORS = [...FRONT.map(({ t, k, h }) => ({ t, k, h })), ...EARLIER];

/* ---------- drawing: SVG plates, coloured through the theme or by the subject itself (see src/plates.css) ----------
   Five topics that had a card until 2026-12-16 (PLATES, below) still open with its drawing: edge to edge, composed for
   its own plate and computed from its subject where it can be. It tells its story once, as its page opens: a path
   classed dr draws itself in, and parts classed fade or vpop come in after it (src/plates.css sets when). The finished
   drawing is what shows without motion. A wide one also draws a phone version (vz-n). */
const esc = (/** @type {unknown} */ s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const f = (/** @type {number} */ n) => Math.round(n * 10) / 10;
/** @param {number} w @param {number} h @param {string} label @param {string} body */
const svg = (w, h, label, body, cls = '', fit = '') => `<svg class="vz${cls ? ` ${cls}` : ''}" viewBox="0 0 ${w} ${h}"${fit ? ` preserveAspectRatio="${fit}"` : ''} role="img" aria-label="${esc(label)}">${body}</svg>`;
/** @param {number} x1 @param {number} y1 @param {number} x2 @param {number} y2 */
const L = (x1, y1, x2, y2, c = 'h') => `<line class="${c}" x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}"/>`;
/** @param {number} x @param {number} y @param {string} s */
const T = (x, y, s, c = '', a = 'start') => `<text${c ? ` class="${c}"` : ''} x="${f(x)}" y="${f(y)}"${a === 'start' ? '' : ` text-anchor="${a}"`}>${esc(s)}</text>`;
/** @param {number} x @param {number} y @param {number} r */
const C = (x, y, r, c = 'h') => `<circle class="${c}" cx="${f(x)}" cy="${f(y)}" r="${f(r)}"/>`;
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
  pieces.forEach((p, n) => {
    const g = 1 + CUBE.gap, c = [p.i * g, p.j * g, p.k * g], h = .5, at = (/** @type {number[]} */ d) => [c[0] + d[0] * h, c[1] + d[1] * h, c[2] + d[2] * h];
    let body = '';
    body += face([at([-1, 1, -1]), at([1, 1, -1]), at([1, 1, 1]), at([-1, 1, 1])], 'rb-top', p.j === 1 ? 'rb-w' : '');
    body += face([at([1, 1, 1]), at([1, 1, -1]), at([1, -1, -1]), at([1, -1, 1])], 'rb-rt', p.i === 1 ? 'rb-r' : '');
    body += face([at([-1, 1, 1]), at([1, 1, 1]), at([1, -1, 1]), at([-1, -1, 1])], 'rb-lt', p.k === 1 ? 'rb-g' : '');
    /* together, a piece sits a gap's width nearer the middle: the build writes how far, so the page can join them */
    b += `<g class="rb-q rb-${p.kind} rb-q${n}">${body}</g>`;
    const read = p.kind === 'corner' ? 'A corner: 8 of them, 8! × 3⁷ = 88,179,840 ways to place them' : p.kind === 'edge' ? 'An edge: 12 of them, 12!/2 × 2¹¹ = 490,497,638,400 ways' : 'A centre: 6 of them, fixed, so each colour keeps its face';
    const shape = hull([[-1, 1, -1], [1, 1, -1], [1, 1, 1], [-1, 1, 1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]].map(d => iso(at(d))));
    hits += `<path class="hit" data-read="${read}" d="M${shape.map(q => q.map(r).join(' ')).join('L')}Z"/>`;
  });
  return svg(365, 350, 'A Rubik’s Cube taken apart: its 8 corners, 12 edges and 6 centres floating apart in their places, white on top, green and red at the sides', b + hits, 'rb', 'xMidYMid slice') + `<p class="rb-n" data-fx="odometer">43,252,003,<wbr>274,489,856,000</p><p class="rb-cap">ways its pieces fit together</p>`;
}
/** how far each of the cube's pieces moves to join the others, for the page's stylesheet */
function rubikCss() {
  const pieces = [];
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) if (Math.abs(i) + Math.abs(j) + Math.abs(k)) pieces.push({ i, j, k });
  pieces.sort((p, q) => (p.i + p.j + p.k) - (q.i + q.j + q.k) || (p.j - q.j));
  return pieces.map((p, n) => { const [x0, y0] = iso([0, 0, 0]), [x1, y1] = iso([p.i * CUBE.gap, p.j * CUBE.gap, p.k * CUBE.gap]); return `.wc.armed:not(.seen) .rb-q${n}{transform:translate(${(x0 - x1).toFixed(1)}px,${(y0 - y1).toFixed(1)}px)}`; }).join('');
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

/** @typedef {{ t: string, size: 'hero' | 'tall' | 'sq' | 'wide' | 'big', tab?: 'sq' | 'big', alt: string, hook?: string, src: string[] }} Card */
/** The cards, in the order the page lays them out (the map of threads sits before Fireworks). Each is a cover, our own
    render of its subject in the dark (src/shared/covers.js): its light is out until the card's turn, then comes on and
    stays. alt says what is in the picture, no more. A card's hook is its topic's unless it says otherwise; it goes with
    the card's link (and the placeholder and the writer's brief), not on the card, which shows only its picture, its kind
    and its title (Will, 2026-10-16). tab: another size on a tablet. @type {Card[]} */
export const CARDS = [
  { t: 'Black holes', size: 'hero', alt: 'A black hole in its glowing disk, the far side of the disk bent up and over the top', hook: 'Light bends so far round one that you see the far side of its disk, over the top.', src: ['https://en.wikipedia.org/wiki/Black_hole', 'https://blogs.nature.com/aviewfromthebridge/2017/03/'] },
  { t: 'Northern lights', size: 'tall', tab: 'sq', alt: 'Curtains of green light with crimson and violet tops, falling over a frozen lake that mirrors them', src: ['https://science.nasa.gov/earth/earth-observatory/auroras-dancing-in-the-night', 'https://en.wikipedia.org/wiki/Aurora'] },
  { t: 'Diamonds', size: 'big', alt: 'A round brilliant diamond standing in the dark, its facets split into white fire and flashes of colour', src: ['https://en.wikipedia.org/wiki/Diamond'] },
  { t: 'Atlantis', size: 'sq', alt: 'A ringed city lying whole on the sea floor, one shaft of sunlight falling on the temple at its centre', hook: 'Plato gave its rings in stadia: an island 5 across, then rings of sea and land 1, 2 and 3 wide.', src: ['https://www.gutenberg.org/files/1571/1571-h/1571-h.htm', 'https://en.wikipedia.org/wiki/Atlantis'] },
  { t: 'Venus flytraps', size: 'sq', alt: 'An open Venus flytrap lit from behind, its lobes glowing crimson between long teeth, a fly’s shadow on one of them', src: ['https://en.wikipedia.org/wiki/Venus_flytrap', 'https://doi.org/10.1016/j.cub.2015.11.057'] },
  { t: 'Optical illusions', size: 'sq', alt: 'A stone triangle whose three corners cannot all be right; its shadow gives the trick away', src: ['https://en.wikipedia.org/wiki/Optical_illusion', 'https://en.wikipedia.org/wiki/Penrose_triangle'] },
  { t: 'Apollo 11', size: 'sq', tab: 'big', alt: 'A boot print in grey Moon dust, its ridges cut by a low Sun, under a black sky', src: ['https://en.wikipedia.org/wiki/Apollo_11'] },
  { t: 'Fireworks', size: 'wide', alt: 'A golden burst seen from inside, its trails arcing over to red and blue tips', src: ['https://en.wikipedia.org/wiki/Pyrotechnic_colorant', 'https://www.aps.org/apsnews/2026/06/the-showy-science-of-fireworks', 'https://en.wikipedia.org/wiki/Fireworks'] },
  { t: 'Lightning', size: 'tall', tab: 'sq', alt: 'A storm cloud lit violet from inside by one forked bolt, its reflection on wet ground', src: ['https://en.wikipedia.org/wiki/Lightning', 'https://www.weather.gov/safety/lightning-science-thunder'] },
  { t: 'Octopuses', size: 'sq', alt: 'An octopus arm curled into a spiral in the dark, its suckers catching the light', src: ['https://en.wikipedia.org/wiki/Octopus'] },
  { t: 'Stonehenge', size: 'sq', alt: 'The sun coming through a trilithon at Stonehenge, long shadows on frosted grass', src: ['https://en.wikipedia.org/wiki/Stonehenge'] },
  { t: 'Enigma machine', size: 'big', alt: 'An Enigma machine in the dark, its lamps above its keys: the R key is held down, and the lamp that lights is T', src: ['https://en.wikipedia.org/wiki/Cryptanalysis_of_the_Enigma', 'https://en.wikipedia.org/wiki/Enigma_machine', 'https://www.pbs.org/wgbh/nova/article/how-enigma-works'] },
  { t: 'Pompeii', size: 'sq', alt: 'Vesuvius erupting at night at the end of Pompeii’s colonnaded Forum, ash lit red over the empty square', src: ['https://en.wikipedia.org/wiki/Pompeii', 'https://en.wikipedia.org/wiki/Forum_at_Pompeii'] },
];
/** A cover's shape for each size of card. */
const SHAPE = { hero: 'hero', tall: 'tall', big: 'wide', wide: 'strip', sq: 'square' };
/** A card's pictures: lit, and the same with its light out, which lies over it only while the card waits.
    @param {Card} c */
function coverArt(c) {
  const slug = topicKey(c.t).replace(/[^a-z0-9]+/g, '-'), tab = c.tab ? SHAPE[c.tab] : '';
  return cover(slug, SHAPE[c.size], c.alt, { tab }) + cover(slug, SHAPE[c.size], '', { tab, dark: true });
}

/** @typedef {{ t: string, size: 'sq' | 'big', art: () => string, fx?: string, hook?: string, src: string[] }} Plate */
/** The drawings that still open their topics' pages, though their cards left the front page on 2026-12-16 for the covers.
    @type {Plate[]} */
export const PLATES = [
  { t: 'Origami', size: 'big', fx: 'origami', hook: 'Miura’s fold opens a whole sheet with one pull on its ends, and shuts with one push.', art: origami, src: ['https://en.wikipedia.org/wiki/Miura_fold'] },
  { t: 'Magnets', size: 'sq', fx: 'magnets', art: magnets, src: ['https://en.wikipedia.org/wiki/Magnetic_field', 'https://en.wikipedia.org/wiki/Iron_filings'] },
  { t: 'Rubik’s Cube', size: 'sq', hook: 'Its pieces fit together in 43,252,003,274,489,856,000 ways, each at most 20 moves from solved.', art: rubik, src: ['https://en.wikipedia.org/wiki/Rubik%27s_Cube', 'https://www.cube20.org/'] },
  { t: 'Giant squid', size: 'sq', art: squid, src: ['https://en.wikipedia.org/wiki/Giant_squid'] },
  { t: 'Infinity', size: 'sq', hook: 'Some infinities are bigger than others, and Cantor’s diagonal shows why.', art: cantor, src: ['https://en.wikipedia.org/wiki/Cantor%27s_diagonal_argument'] },
];

/** Rules the build adds to /plates.css, computed from the drawings so they never disagree: how far each of the cube's
    pieces moves to join the others. */
export const plateCss = () => rubikCss();

const topicOf = (/** @type {string} */ t) => /** @type {FrontTopic} */ (FRONT.find(x => x.t === t));
/** What the front page fetches. */
export function frontData() {
  return {
    v: 1,
    topics: FRONT.map(({ t, k, h }) => ({ t, k, h })),
    threads: THREADS.map(({ a, b, l }) => ({ a, b, l })),
    cards: CARDS.map(c => ({ t: c.t, k: topicOf(c.t).k, size: c.size, ...(c.tab ? { tab: c.tab } : {}), hook: c.hook || topicOf(c.t).h, art: coverArt(c), night: true })),
  };
}
/** What the page of a topic with a drawing fetches. */
export const plateData = () => ({ v: 1, cards: PLATES.map(c => ({ t: c.t, k: topicOf(c.t).k, size: c.size, art: c.art(), ...(c.fx ? { fx: c.fx } : {}) })) });
