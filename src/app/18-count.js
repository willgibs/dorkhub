/* ================= visits, counted =================
   How many people come, from which site, country and kind of device: Vercel Web Analytics, on the live site only. It sets
   no cookie and keeps nothing about a person past the day. What anyone reads is never sent: a page is counted as a page,
   by whether it was ready, was written for them or was theirs already, and never by its topic or its address. */
const LIVE = ['dorkhub.com', 'www.dorkhub.com'], SCRIPT = '/_vercel/insights/script.js';
/** what a view may be counted as @typedef {'/' | '/page/ready' | '/page/new' | '/page/again' | '/page/asked' | '/world' | '/trail'} Counted */
/** @type {Counted[]} */ const PLACES = ['/', '/page/ready', '/page/new', '/page/again', '/page/asked', '/world', '/trail'];
let on = false;

/** The last look at what is sent: one of those names and nothing after it, or nothing at all.
    @template {{ url: string }} E @param {E} event @returns {E | null} */
export function onlyPlace(event) {
  const { origin, pathname } = new URL(event.url);
  return PLACES.some(p => p === pathname) ? { ...event, url: origin + pathname } : null;
}
/** @param {Counted} place */
export function count(place) { if (on) /** @type {any} */ (window).va('pageview', { path: place, route: place }); }
export function init() {
  if (!LIVE.includes(location.hostname)) return;
  const w = /** @type {any} */ (window); on = true;
  w.va = w.va || ((/** @type {any[]} */ ...said) => { (w.vaq = w.vaq || []).push(said); });
  w.va('beforeSend', onlyPlace);
  const s = document.createElement('script'); s.src = SCRIPT; s.defer = true; s.dataset.disableAutoTrack = '1'; document.head.append(s);
}
