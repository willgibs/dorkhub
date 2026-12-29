/* A cover: our own render of a topic in the dark, its light on. The front page's cards are covers, and each opens its
   topic's page as a plate above the title (src/app/13-landing.js, lib/front.js). Every cover comes in two states, lit and
   dark, and in the shapes it is asked for: square on a phone, wide on a page, its card's own in between, and
   another where a wide screen gives the card another size. The files are src/static/covers/<topic>-<shape>-<state>.webp; the
   screen loads the one shape it shows, as the card comes near (the landing page holds the address until then). */

/** The shapes, at the size they are served. @type {Record<string, [number, number]>} */
export const SHAPES = { square: [1200, 1143], wide: [1788, 841], hero: [1600, 1143], tall: [960, 1400], strip: [1788, 536] };
/** @param {string} slug @param {string} shape on a large screen @param {string} alt what the lit picture shows
    @param {{ tab?: string, desk?: string, dark?: boolean, now?: boolean }} [how] tab: another shape on a tablet; desk: another
    on a wide screen; dark: the picture with its light out; now: load it at once, for the head of a page */
export function cover(slug, shape, alt, { tab = '', desk = '', dark = false, now = false } = {}) {
  const s = dark ? 'dark' : 'lit', [w, h] = SHAPES[shape], src = (/** @type {string} */ sh) => `/covers/${slug}-${sh}-${s}.webp`;
  const on = (/** @type {number} */ max, /** @type {string} */ sh) => `<source media="(max-width:${max}px)" srcset="${src(sh)}">`, over = desk && desk !== shape ? `<source media="(min-width:1100px)" srcset="${src(desk)}">` : '';
  return `<picture>${shape !== 'square' || tab ? on(760, 'square') : ''}${tab ? on(960, tab) : ''}${over}<img class="cv cv-${s}" src="${src(shape)}" alt="${alt}" width="${w}" height="${h}" decoding="async" ${now ? 'fetchpriority="high"' : 'loading="lazy" fetchpriority="low"'}></picture>`;
}
/* a cover's shape for each size of card, and for each size on a wide screen */
const SHAPE_OF = { hero: 'hero', tall: 'tall', big: 'wide', wide: 'strip', sq: 'square' }, DESK_SHAPE = { large: 'hero', tall: 'tall', wide: 'wide', one: 'square' };
/** A card's pictures: lit, and the same with its light out, which lies over it only while the card waits.
    @param {string} slug @param {string} size @param {string | undefined} tab another size on a tablet
    @param {keyof typeof DESK_SHAPE | undefined} desk its size on a wide screen, if that shows it @param {string} alt */
export function cardCover(slug, size, tab, desk, alt) {
  const shape = (/** @type {string} */ s) => SHAPE_OF[/** @type {keyof typeof SHAPE_OF} */ (s)], how = { tab: tab ? shape(tab) : '', desk: desk ? DESK_SHAPE[desk] : '' };
  return cover(slug, shape(size), alt, how) + cover(slug, shape(size), '', { ...how, dark: true });
}
