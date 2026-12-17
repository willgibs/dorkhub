/* What only the build knows, handed to the page as a module (scripts/build.mjs makes it). */
declare module 'dorkhub:build' {
  /** free pages a month per device (DH_TRIAL_PAGES when the page was built) */
  export const TRIAL_PAGES: number;
  /** the front page's topics: title, kind, hook, what its cover shows if it has a card (a), and the size of the drawing
      its page opens with, if it has one (c) */
  export const FRONT: { t: string, k: string, h: string, a?: string, c?: string }[];
  /** the pages written before the front page's topics */
  export const EARLIER: { t: string, k: string, h: string }[];
}
