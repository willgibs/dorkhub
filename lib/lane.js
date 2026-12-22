/* ================= a turn for each request to the writer =================
   The account answers 25 requests at once, over all its keys, and refuses the rest (429, with nothing to say when to try
   again; measured 2026-12-22). One instance serves many readers, so requests wait here for a place rather than be
   refused: those of a page a reader is already reading go before a page not yet begun. Instances don't know of each
   other, so a request may still be refused, and is asked again (lib/split.js `say`). */
const PLACES = 22;

export class Lane {
  /** @param {number} [places] */
  constructor(places = PLACES) {
    this.free = places;
    /** those waiting, the pages already begun first @type {[(() => void)[], (() => void)[]]} */ this.waiting = [[], []];
  }
  /** Take a place, once there is one. @param {boolean} begun its page is already being read @param {AbortSignal} [signal]
      @returns {Promise<() => void>} what gives the place back */
  async enter(begun, signal) {
    signal?.throwIfAborted();
    if (this.free > 0) this.free--;
    else {
      const line = this.waiting[begun ? 0 : 1];
      await /** @type {Promise<void>} */ (new Promise((yes, no) => {
        const go = () => { signal?.removeEventListener('abort', gone); yes(); };
        const gone = () => { const i = line.indexOf(go); if (i >= 0) line.splice(i, 1); no(signal?.reason); };
        line.push(go); signal?.addEventListener('abort', gone, { once: true });
      }));
    }
    let left = false;
    return () => { if (left) return; left = true; const go = this.waiting[0].shift() || this.waiting[1].shift(); if (go) go(); else this.free++; };
  }
}
export const lane = new Lane();
