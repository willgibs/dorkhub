/* What only the build knows, handed to the page as a module (scripts/build.mjs makes it). */
declare module 'dorkhub:build' {
  /** free pages a month per device (DH_TRIAL_PAGES when the page was built) */
  export const TRIAL_PAGES: number;
  /** the front page's topics: title, kind, hook, what its cover shows if it has a card (a), and the size of the drawing
      its page opens with, if it has one (c) */
  export const FRONT: { t: string, k: string, h: string, a?: string, c?: string }[];
  /** the front page's cards, in their order: title, kind, size, its size on a tablet, whether a wide screen shows it, and
      the cover's alt text */
  export const CARDS: { t: string, k: string, size: string, tab?: string, wide?: boolean, alt: string }[];
  /** the threads between topics: a pair, and why one leads to the other */
  export const THREADS: { a: string, b: string, l: string }[];
  /** where the topics to suggest are: ours, the most-read, and the rest */
  export const TOPICS: { own: string, first: string, rest: string };
  /** the pages written before the front page's topics */
  export const EARLIER: { t: string, k: string, h: string }[];
}
