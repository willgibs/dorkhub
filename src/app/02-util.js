/* ================= utilities ================= */
import { TRIAL_PAGES } from 'dorkhub:build';
import { looseJSON } from '../shared/article.js';
import { PROVIDERS, modelsFor } from '../shared/models.js';
import { mergeTrails, textsToDrop } from '../shared/world.js';
import { LENSES } from './01-data.js';
import { ACTIVE, CUR } from './04-pages.js';
import { renderKeyBtn } from './15-keys.js';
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
export const isDark = () => { const t = document.documentElement.dataset.theme; if (t) return t === 'dark'; return matchMedia('(prefers-color-scheme: dark)').matches; };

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
export let store;
let saveTimer = 0;
/* pages being written again, as they were: what is saved, and put back, unless the rewrite comes through */
export const KEPT = new Map();
/* Saving drops the oldest page texts first when the browser runs out of room: never a saved page or
   the one being read. A dropped page stays in Your world and is fetched again when it's opened. */
export function save(now) {
  clearTimeout(saveTimer);
  const doSave = () => {
    const protect = [CUR, store.current].filter(Boolean);
    for (const id of textsToDrop(store.pages, { keep: 200, protect })) store.pages[id].text = null;
    saveTimer = 0;
    for (let keep = 160; keep >= 0; keep -= 40) {
      try { localStorage.setItem(WORLD_KEY, JSON.stringify(KEPT.size ? { ...store, pages: { ...store.pages, ...Object.fromEntries(KEPT) } } : store)); return; }
      catch (e) { for (const id of textsToDrop(store.pages, { keep, protect })) store.pages[id].text = null; }
    }
  };
  if (now) doSave(); else saveTimer = setTimeout(doSave, 400);
}
/* Every tab keeps the whole world and saves the whole of it, so each takes in what another has saved: else the last to
   save would drop what the others read. What this tab is writing, or showing, stays its own. */
/** @param {string | null} json the world as another tab saved it @returns {boolean} whether there was one to take in */
export function takeIn(json) {
  let j = null; try { j = JSON.parse(json || 'null'); } catch (e) { /* not ours */ }
  if (!j || j.v !== 1 || !j.pages) return false;
  for (const [id, theirs] of Object.entries(j.pages)) {
    const ours = store.pages[id];
    if (!ours) store.pages[id] = theirs;
    else if (ACTIVE.has(id)) continue;
    else if (id === CUR) { if (!saveTimer) ours.saved = theirs.saved; }
    else { for (const k of Object.keys(ours)) if (!(k in theirs)) delete ours[k]; Object.assign(ours, theirs); }
  }
  mergeTrails(store.trails, Array.isArray(j.trails) ? j.trails : []);
  store.pos = { ...store.pos, ...j.pos };
  if (!saveTimer) { store.settings = { ...store.settings, ...j.settings }; applyTheme(); }
  return true;
}

/* ================= writing: the server writes, this page streams it in =================
   Every page and tool calls one endpoint, /api/write, with a task name and structured input.
   Without a key, writing spends the free trial; with one, the reader's own key (kept in this
   browser only) rides along in headers. See lib/write.js for the protocol. */
export const AUTH_KEY = 'dorkhub:auth:v1';
export let auth;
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
export async function writeJSON(task, input, opts) { const { text } = await write(task, input, opts); const v = looseJSON(text); if (v == null) throw writeError('bad_output'); return v; }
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
    case 'offline': return 'You seem to be offline. Reconnect, then try again.';
    case 'bad_output': return 'That came back garbled. Try again.';
    case 'upstream_error': return 'The writer didn’t answer this time. Give it a moment, then try again.';
    default: return 'The connection dropped partway through. Try again.';
  }
}
/* the theme follows the device unless the reader picked one */
export function applyTheme() {
  const t = store.settings.theme; if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t; else delete document.documentElement.dataset.theme;
  /* the browser's own bar takes the theme the reader picked, not only the device's */
  $$('meta[name="theme-color"]').forEach(m => { const own = /dark/.test(m.getAttribute('media') || '') ? 'dark' : 'light'; m.setAttribute('content', THEME_BAR[t === 'light' || t === 'dark' ? t : own]); });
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
  const base = { v: 1, pages: {}, trails: [], pos: {}, current: '', settings: { lens: 'encyclopedic', side: 'rail' } };
  const settings = s => {
    if (!s || typeof s !== 'object') return;
    if (s.side === 'open' || s.side === 'rail') base.settings.side = s.side;
    if (s.tipped) base.settings.tipped = true;
    if (s.theme === 'light' || s.theme === 'dark') base.settings.theme = s.theme;
    if (LENSES[s.lens]) base.settings.lens = s.lens;
    /* when Your world was last looked at, so what grew since springs in: a time, never one still to come */
    if (Number.isFinite(s.worldSeen) && s.worldSeen > 0 && s.worldSeen <= Date.now()) base.settings.worldSeen = s.worldSeen;
  };
  try {
    const j = JSON.parse(localStorage.getItem(WORLD_KEY) || 'null');
    if (j && j.v === 1) {
      settings(j.settings);
      if (j.pages && typeof j.pages === 'object') base.pages = j.pages;
      if (Array.isArray(j.trails)) base.trails = j.trails.filter(t => t && t.id && Array.isArray(t.steps));
      if (j.pos && typeof j.pos === 'object') base.pos = j.pos;
      if (typeof j.current === 'string') base.current = j.current;
    }
  } catch (e) { /* start fresh */ }
  for (const [id, p] of Object.entries(base.pages)) {
    if (!p || !p.req || typeof p.title !== 'string') { delete base.pages[id]; continue; }
    p.id = id; if (p.status === 'digging') p.status = p.text ? 'partial' : 'empty';
    /* a page kept in a format from before 2026-10-15 is asked for again (they were all written ahead of time) */
    if (p.text && /^(?:>>>$|%%%$|@ drift)/m.test(p.text)) p.text = null;
  }
  return base;
})();
readAuth();
applyTheme();
/* a save still waiting (they gather for 400 ms) is made as the page goes, so a page that has just finished is never
   kept as one cut off mid-write by a reload or a closed tab */
addEventListener('pagehide', () => { if (saveTimer) save(true); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && saveTimer) save(true); });
}
