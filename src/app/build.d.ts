/* What only the build knows, handed to the page as a module (scripts/build.mjs makes it). */
declare module 'dorkhub:build' {
  /** free pages a month per device (DH_TRIAL_PAGES when the page was built) */
  export const TRIAL_PAGES: number;
  /** the front page's topics: title, kind, hook, its field in Your world (f, of src/shared/fields.js), what its cover shows if it
      has a card (a), and the size of the drawing its page opens with, if it has one (c) */
  export const FRONT: { t: string, k: string, h: string, f?: number, a?: string, c?: string }[];
  /** the front page's cards, in their order: the topic, its size, its size on a tablet, and its size on a wide screen, if
      that shows it */
  export const CARDS: { t: string, size: string, tab?: string, desk?: 'large' | 'tall' | 'wide' | 'one' }[];
  /** the threads between topics: a pair, and why one leads to the other */
  export const THREADS: { a: string, b: string, l: string }[];
  /** where the topics to suggest are: ours, the most-read, and the rest */
  export const TOPICS: { own: string, first: string, rest: string };
  /** the pages written before the front page's topics */
  export const EARLIER: { t: string, k: string, h: string, f?: number }[];
  /** what the index at the front page's foot calls a topic, if not by its title; '' leaves it out */
  export const FOOT: Record<string, string>;
}
/* the drawings' styles, and Your world's, as words (scripts/build.mjs) */
declare module '*/plates.css' { const styles: string; export default styles; }
declare module '*/globe.css' { const styles: string; export default styles; }
declare module '*/looks.css' { const styles: string; export default styles; }
/** the article page's looks are in this build (a trial: 20-looks.js) */
declare const __LOOKS__: boolean;
