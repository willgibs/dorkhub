/* ================= utilities ================= */
import { TRIAL_PAGES } from 'dorkhub:build';
import { jsonLines } from '../shared/article.js';
import { PROVIDERS, modelsFor } from '../shared/models.js';
import { isNewer, mergeTrails, settled, textsToDrop } from '../shared/world.js';
import { LENSES } from './01-data.js';
import { ACTIVE, CUR } from './04-pages.js';
import { renderKeyBtn } from './15-keys.js';
import { count } from './18-count.js';
/** @param {string} s @param {any} [r] */
export const $ = (s, r = document) => r.querySelector(s);
/** @param {string} s @param {any} [r] */
export const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/* the width of an element's widest word: its narrowest width that breaks no word */
export function minWidth(el) {
  const { width, overflowWrap } = el.style; Object.assign(el.style, { width: 'min-content', overflowWrap: 'normal' });
  const x = el.getBoundingClientRect().width; Object.assign(el.style, { width, overflowWrap }); return x;
}
/* A word too wide for its box once its layout has made what room it can: a title or a name is set smaller until it
   fits, down to `floor` of its size (a smaller size draws its letters a little wider, so it is measured again, up to
   three times); past that, and a label or a value at once, it breaks at a syllable, with a hyphen ([data-hy]), never
   at any letter. A word that fits on a line of its own is left as it is. */
export function fitWord(el, floor = 1) {
  const room = el ? el.getBoundingClientRect().width : 0, sig = `${room}|${el && el.textContent}`; if (!room || el._fw === sig) return; el._fw = sig;
  el.style.fontSize = ''; el.removeAttribute('data-hy');
  const size = parseFloat(getComputedStyle(el).fontSize); let need = minWidth(el);
  for (let s = 1, i = 0; need > room + .01 && i < 3; i++) { s *= room / need; if (s < floor) break; el.style.fontSize = `${(size * s - .05).toFixed(2)}px`; need = minWidth(el); }
  if (need > room + .01) { el.style.fontSize = ''; el.setAttribute('data-hy', ''); }
}
export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export function relTime(ts) { const m = (Date.now() - ts) / 6e4; if (m < 1) return 'just now'; if (m < 60) return `${Math.round(m)} min ago`; const h = m / 60; if (h < 24) return `${Math.round(h)}h ago`; const d = h / 24; if (d < 2) return 'yesterday'; if (d < 30) return `${Math.round(d)} days ago`; return `${Math.round(d / 30)} months ago`; }
/** whether the page is dark, or would be in the theme `t`, where '' is the device's */
export const isDark = (t = document.documentElement.dataset.theme || '') => (t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches);

export function announce(msg) { const el = $('#srLive'); if (!el) return; el.textContent = ''; setTimeout(() => { el.textContent = msg; }, 60); }
export function toast(msg, ms = 3200) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; $('#toasts').appendChild(t); setTimeout(() => { t.classList.add('out'); afterMotion(t, () => t.remove()); }, ms); }

/* ================= motion: what opens, closes =================
   The stylesheet is the one source of every duration: script waits for an element's own animations and transitions to
   end, never for a number of its own. A raised surface leaves the way it came (its leaving class runs the move, and takes
   no clicks); one that opens again while it leaves stays; a route change ends every leave at once (settle). */
/** runs fn once el's animations and transitions (its own and its children's, finite ones) have ended; at once if none */
export function afterMotion(el, fn) {
  const runs = el.getAnimations({ subtree: true }).filter(a => a.playState === 'running' && Number.isFinite(Number(a.effect?.getComputedTiming().endTime)));
  if (!runs.length) { fn(); return; }
  Promise.allSettled(runs.map(a => a.finished)).then(() => fn());
}
/** a motion token's duration in ms, read from the stylesheet, for a wait that has no element to watch */
export function tokenMs(name) {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim(); const n = parseFloat(v);
  return Number.isFinite(n) ? (v.endsWith('ms') ? n : n * 1000) : 0;
}
const LEAVING = new Map();
/** el leaves: `cls` runs its exit, then `done` puts it away. Under reduced motion it goes at once.
    @param {HTMLElement} el @param {() => void} done */
export function leave(el, done, cls = 'leaving') {
  if (LEAVING.has(el)) return;
  if (reducedMotion()) { done(); return; }
  const finish = () => { if (LEAVING.get(el)?.finish !== finish) return; LEAVING.delete(el); el.classList.remove(cls); done(); };
  LEAVING.set(el, { finish, cls }); el.classList.add(cls);
  afterMotion(el, finish);
}
/** el opens again while it leaves: it stays, and its way in runs again */
export function stay(el) { const l = LEAVING.get(el); if (!l) return; LEAVING.delete(el); el.classList.remove(l.cls); }
export const isLeaving = el => LEAVING.has(el);
/** a popover (a <details>: the voice, More) closes the way it opened
    @param {HTMLDetailsElement} d */
export function shut(d) { if (d.open) leave(d, () => { d.open = false; }); }
/** every leave (or only el's) ends now: a route change leaves no ghost over the new view */
export function settle(el) { for (const [e, l] of [...LEAVING]) if (!el || e === el) l.finish(); }

/* ================= storage: your world, kept in this browser =================
   Pages by id (pageId: topic, voice, question, sense, pair), the trails you took between them, where
   each topic sits in Your world, and settings. */
export const WORLD_KEY = 'dorkhub:world:v1';
/** a world nothing has been read in */
function newWorld() { return { v: 1, pages: {}, trails: [], map: {}, regions: [], current: '', settings: readSettings(null) }; }
/** @type {any} */ export let store = newWorld();
let saveTimer = 0;
/* What is saved for a page in place of what this tab shows: the page being written again, as it was (put back unless the
   rewrite comes through), and a newer copy from another tab, which waits until the reader leaves the one on screen */
export const KEPT = new Map();
/* the world as this tab last read or wrote it, and its settings then */
let seen = null, set = '';
/* Saving drops the oldest page texts first when the browser runs out of room: never a saved page or
   the one being read. A dropped page stays in Your world and is fetched again when it's opened. */
export function save(now) {
  clearTimeout(saveTimer);
  const doSave = () => {
    takeIn(true); saveTimer = 0;
    const protect = [CUR, store.current].filter(Boolean);
    for (const id of textsToDrop(store.pages, { keep: 200, protect })) store.pages[id].text = null;
    for (let keep = 160; keep >= 0; keep -= 40) {
      try { const json = JSON.stringify(KEPT.size ? { ...store, pages: { ...store.pages, ...Object.fromEntries(KEPT) } } : store); localStorage.setItem(WORLD_KEY, json); seen = json; return; }
      catch (e) { for (const id of textsToDrop(store.pages, { keep, protect })) store.pages[id].text = null; }
    }
  };
  if (now) doSave(); else saveTimer = setTimeout(doSave, 400);
}
/** this page changed here (its words, its star, what a tool made of it), so it is the copy to keep @param {any} p */
export function changed(p) {
  p.at = Date.now(); const k = KEPT.get(p.id);
  if (k && k.text === p.text) KEPT.delete(p.id); else if (k) Object.assign(k, { saved: p.saved, at: p.at });
  save();
}
/** a page becomes another copy of itself, in place @param {any} p @param {any} copy */
export function become(p, copy) { for (const k of Object.keys(p)) if (!(k in copy)) delete p[k]; Object.assign(p, copy); }
/* Every tab saves the whole world, so each takes in what another has saved, before it saves and when it hears of it. Else
   the last to save would undo what the others did. A page being written is left to the tab writing it. */
/** @param {boolean} [mine] this tab has changes still to save, which stand @returns {boolean} whether there was anything new */
export function takeIn(mine = !!saveTimer) {
  if (JSON.stringify(store.settings) !== set) store.settings.at = Date.now();
  let j = null;
  try { const json = localStorage.getItem(WORLD_KEY); if (json !== seen) { seen = json; j = JSON.parse(json || 'null'); } } catch (e) { /* storage is off, or not ours */ }
  if (j && (j.v !== 1 || !j.pages)) j = null;
  for (const [id, theirs] of Object.entries(j ? j.pages : {})) {
    if (!theirs || !theirs.req || theirs.status === 'digging') continue;
    const ours = store.pages[id]; settled(theirs);
    if (!ours) { store.pages[id] = theirs; continue; }
    theirs.last = ours.last = Math.max(ours.last || 0, theirs.last || 0);
    if (!isNewer(theirs, KEPT.get(id) || ours)) continue;
    ours.saved = theirs.saved;
    if (ACTIVE.has(id) || (id === CUR && ours.text)) KEPT.set(id, theirs); else become(ours, theirs);
  }
  if (j) {
    mergeTrails(store.trails, Array.isArray(j.trails) ? j.trails : [], mine);
    Object.assign(store.map, mine ? { ...j.map, ...store.map } : j.map); if (Array.isArray(j.regions) && (!mine || !store.regions.length)) store.regions = j.regions;
    if ((j.settings?.at || 0) > (store.settings.at || 0)) { store.settings = readSettings(j.settings); applyTheme(); }
  }
  set = JSON.stringify(store.settings);
  return !!j;
}
/** the settings a world was saved with, or how they start @param {any} s */
function readSettings(s) {
  /** @type {Record<string, any>} */ const out = { lens: 'encyclopedic', side: 'rail' };
  if (!s || typeof s !== 'object') return out;
  if (s.side === 'open' || s.side === 'rail') out.side = s.side;
  if (s.theme === 'light' || s.theme === 'dark') out.theme = s.theme;
  if (LENSES[s.lens]) out.lens = s.lens;
  /* when Your world was last looked at, so what grew since springs in, and when these were last changed: times, never one
     still to come */
  for (const k of ['worldSeen', 'at']) if (Number.isFinite(s[k]) && s[k] > 0 && s[k] <= Date.now()) out[k] = s[k];
  return out;
}

/* ================= writing: the server writes, this page streams it in =================
   Every page and tool calls one endpoint, /api/write, with a task name and structured input.
   Without a key, writing spends the free trial; with one, the reader's own key (kept in this
   browser only) rides along in headers. See lib/write.js for the protocol. */
export const AUTH_KEY = 'dorkhub:auth:v1';
/** @type {any} */ export let auth = { byok: null, trial: null };
export function saveAuth() { try { localStorage.setItem(AUTH_KEY, JSON.stringify(auth)); } catch (e) { /* private mode: keys last for this visit */ } }
export const pagesLeft = () => (auth.trial ? auth.trial.pages : TRIAL_PAGES);
/** the free pages left, as a reading's value: the count, then a dot a page, lit while it is unspent. The keys sheet
    and every state show it, so it is made in one place @returns {string} */
export const leftHTML = () => { const n = pagesLeft(); return `<b>${n > 0 ? n : 'None'}</b> of ${TRIAL_PAGES}<span class="dots" aria-hidden="true">${Array.from({ length: TRIAL_PAGES }, (_, i) => `<i${i < n ? ' class="on"' : ''}></i>`).join('')}</span>`; };
export const writeError = (code, text = '') => Object.assign(new Error(code), { code, text });
function noteTrial(res) {
  const m = /pages=(\d+);\s*extras=(\d+)/.exec(res.headers.get('x-dh-trial') || ''); if (!m) return;
  auth.trial = { pages: +m[1], extras: +m[2], of: TRIAL_PAGES, at: Date.now() }; saveAuth(); renderKeyBtn();
}
/* Resolves { text, truncated, none }: none means a cachedOnly ask found nothing written yet. Rejects with
   { code, text } where text is whatever arrived first. */
/** @param {string} task @param {any} input @param {{ signal?: AbortSignal, onText?: (o: { text: string }) => void, fresh?: boolean, cachedOnly?: boolean, key?: any }} [opts] */
export async function write(task, input, { signal, onText, fresh = false, cachedOnly = false, key = auth.byok } = {}) {
  const headers = { 'content-type': 'application/json' };
  if (key) { headers['x-dh-provider'] = key.provider; headers['x-dh-model'] = key.model; headers['x-dh-key'] = key.key; }
  let res;
  try { res = await fetch('/api/write', { method: 'POST', headers, body: JSON.stringify({ task, input, fresh, ...(cachedOnly ? { cachedOnly: true } : {}) }), signal, credentials: 'same-origin' }); }
  catch (e) { throw writeError(signal && signal.aborted ? 'cancelled' : navigator.onLine === false ? 'offline' : 'dropped'); }
  noteTrial(res);
  if (res.status === 204) return { text: '', truncated: false, none: true };
  if (!res.ok || !res.body) { let code = ''; try { code = (await res.json()).error || ''; } catch (e) { /* not ours: the firewall or the platform */ } throw writeError(code || { 413: 'too_large', 429: 'rate_limited', 503: 'trial_paused' }[res.status] || 'upstream_error'); }
  if (task === 'page' && !cachedOnly) count(res.headers.has('x-dh-cache') ? '/page/ready' : '/page/new');
  const reader = res.body.getReader(); const dec = new TextDecoder(); let raw = '', text = '';
  const split = () => { const z = raw.indexOf('\u0000'); text = z < 0 ? raw : raw.slice(0, z); return z; };
  try {
    for (;;) { const { value, done } = await reader.read(); if (done) break; raw += dec.decode(value, { stream: true }); split(); if (onText) onText({ text }); }
  } catch (e) { throw writeError(signal && signal.aborted ? 'cancelled' : 'dropped', text); }
  raw += dec.decode(); const z = split();
  let tail = {}; if (z >= 0) { try { tail = JSON.parse(raw.slice(z + 1)); } catch (e) { /* ignore a garbled trailer */ } }
  if (tail.error) throw writeError(tail.error, text);
  return { text, truncated: !!tail.truncated, none: false };
}
/** an answer that is a list: `onList` has it as far as it has come @param {any} [o] */
export async function writeList(task, input, o = {}) {
  const { onList, ...opts } = o;
  const { text } = await write(task, input, { ...opts, ...(onList ? { onText: ({ text }) => onList(jsonLines(text)) } : {}) });
  const v = jsonLines(text, true); if (!v.length) throw writeError('bad_output'); return v;
}
export function errText(code) {
  switch (code) {
    case 'trial_over': return 'You’ve read your free pages on this device. Add your own key to keep going.';
    case 'tools_over': return 'You’ve used this device’s free quick tools. Your free pages still work, and your own key unlocks everything.';
    case 'trial_paused': return 'Free pages are paused for a moment. Try again later, or add your own key.';
    case 'bad_key': return 'Your API key was turned down. Check it in Keys.';
    case 'key_limit': return 'Your key has hit its rate or spending limit with its provider. Try again soon.';
    case 'model_unavailable': return 'That model isn’t available to your key right now. Pick another in Keys.';
    case 'rate_limited': return 'Lots of readers at once. Give it a minute, then try again.';
    case 'too_large': return 'That was too much to write about in one go. Try something shorter.';
    case 'refused': return 'The writer declined this page. Try a different link.';
    case 'unknown_topic': return 'The writer doesn’t know this one, and won’t make it up. Try another spelling, or a few more words on what it is.';
    case 'no_source': return 'Wikipedia has nothing on this topic, so there is nothing to hold the page to.';
    case 'offline': return 'You seem to be offline. Reconnect, then try again.';
    case 'bad_output': return 'That came back garbled. Try again.';
    case 'upstream_error': return 'The writer didn’t answer this time. Give it a moment, then try again.';
    default: return 'The connection dropped partway through. Try again.';
  }
}
/* changes the page's colours with no transition running: the page's own slow wash (a new accent) would leave the old
   theme's paper behind the new theme's ink for as long as it lasts */
export function atOnce(change = () => {}) { const el = document.documentElement; el.classList.add('still'); change(); void getComputedStyle(document.body).backgroundColor; el.classList.remove('still'); }
/* the theme follows the device unless the reader picked one. The front page is dark in either (Will, 2026-12-28: "one-version dark
   homepage, with the ability to change on the article page itself"): it is a world at night */
const themeAt = (/** @type {string} */ path) => { const t = store.settings.theme; return path === '/' || (path === '/world' && document.body.classList.contains('at-yw')) ? 'dark' : t === 'light' || t === 'dark' ? t : ''; };
/** going to this address turns a light page dark, or a dark one light @param {string} path */
export const turnsTo = path => { const dark = isDark(themeAt(path)); return dark === isDark() ? '' : dark ? 'night' : 'day'; };
/** the page takes the theme of the address it is at */
export function applyTheme() {
  const el = document.documentElement, t = themeAt(location.pathname);
  if ((el.dataset.theme || '') !== t) atOnce(() => { if (t) el.dataset.theme = t; else delete el.dataset.theme; });
  /* the browser's own bar takes it too */
  $$('meta[name="theme-color"]').forEach(m => m.setAttribute('content', THEME_BAR[t || (/dark/.test(m.getAttribute('media') || '') ? 'dark' : 'light')]));
}
const THEME_BAR = { light: '#FCFCFB', dark: '#050506' };
/* the reader's key and what is left of the trial, as this browser has them */
export function readAuth() {
  auth = { byok: null, trial: null };
  try {
    const j = JSON.parse(localStorage.getItem(AUTH_KEY) || 'null') || {};
    const k = j.byok; if (k && PROVIDERS[k.provider] && PROVIDERS[k.provider].enabled && typeof k.key === 'string' && modelsFor(k.provider).some(m => m.id === k.model)) auth.byok = { provider: k.provider, model: k.model, key: k.key };
    /* a count saved under different trial settings, or over a month ago, is stale */
    const t = j.trial; if (t && typeof t.pages === 'number' && t.of === TRIAL_PAGES && typeof t.at === 'number' && Date.now() - t.at < 30 * 864e5) auth.trial = { pages: t.pages, extras: t.extras | 0, of: t.of, at: t.at };
  } catch (e) { /* start fresh */ }
}

/* What this module does when the page starts. main.js runs these in order, after every module has loaded. */
export function init() {
store = (() => {
  /** @type {any} */ const base = newWorld();
  try {
    seen = localStorage.getItem(WORLD_KEY); const j = JSON.parse(seen || 'null');
    if (j && j.v === 1) {
      base.settings = readSettings(j.settings);
      if (j.pages && typeof j.pages === 'object') base.pages = j.pages;
      if (Array.isArray(j.trails)) base.trails = j.trails.filter(t => t && t.id && Array.isArray(t.steps));
      if (j.map && typeof j.map === 'object') base.map = j.map;
      if (Array.isArray(j.regions)) base.regions = j.regions.filter(r => r && typeof r.name === 'string' && Array.isArray(r.keys));
      if (typeof j.current === 'string') base.current = j.current;
    }
  } catch (e) { /* start fresh */ }
  for (const [id, p] of Object.entries(base.pages)) {
    if (!p || !p.req || typeof p.title !== 'string') { delete base.pages[id]; continue; }
    settled(p).id = id;
    /* a page kept in a format from before 2026-10-15 is asked for again (they were all written ahead of time) */
    if (p.text && /^(?:>>>$|%%%$|@ drift)/m.test(p.text)) p.text = null;
  }
  return base;
})();
set = JSON.stringify(store.settings);
readAuth();
applyTheme();
/* a save still waiting (they gather for 400 ms) is made as the page goes, so a page that has just finished is never
   kept as one cut off mid-write by a reload or a closed tab */
addEventListener('pagehide', () => { if (saveTimer) save(true); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && saveTimer) save(true); });
}
