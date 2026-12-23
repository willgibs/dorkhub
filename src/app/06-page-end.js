/* ================= the end of a page: where to go next, then your own question ================= */
import { capFirst, cardsOf, clip, keyOf, plain, splitLink, typeset } from '../shared/article.js';
import { routeOf, topicKey } from '../shared/world.js';
import { LENSES, kattr, kindOf } from './01-data.js';
import { PROVIDERS, findModel, modelsFor, pageCost } from '../shared/models.js';
import { $, $$, auth, changed, errText, esc, fitWord, leftHTML, pagesLeft, reducedMotion, relTime, store, toast, tokenMs, write, writeError, writeList } from './02-util.js';
import { ic } from './03-icons.js';
import { waitHTML } from './03-orbs.js';
import { REV, ctxInput, curPage, pageOf, parsed } from './04-pages.js';
import { ACC, fromOf, inline, paint, patch, place, secFor, setHTML, touchWorld, worldIndex } from './05-render.js';
import { watchEnd } from './07-reading.js';
import { SPEAK, TTS } from './10-tools.js';
import { mountStrip, stripHTML } from './11-world.js';
import { syncFab } from './12-chrome.js';
import { DOORS } from './13-landing.js';
import { tipAttrs } from './14-map-tips.js';
import { BOOT, GUARD } from './16-router.js';
/** @param {{ mark: string, title: string, hook?: string, cls?: string, attrs?: string, markTip?: string, href?: string }} o */
function rowHTML({ mark, title, hook, cls = '', attrs = '', markTip = '', href = '' }) {
  const tag = href ? 'a' : 'button';
  return `<${tag} class="row${cls}"${href ? ` href="${esc(href)}"` : ' type="button"'} ${attrs}><span class="rk"${markTip ? ` data-tip="${esc(markTip)}"` : ' aria-hidden="true"'}>${mark}</span><span class="rt">${title}</span>${hook ? `<span class="rh">${hook}</span>` : ''}</${tag}>`;
}
function rowsBlock(el, heading, rows) {
  if (!el._built) { el.innerHTML = `<h2 class="eh"></h2><div class="rows"></div>`; el._built = true; }
  setHTML($('.eh', el), heading);
  patch($('.rows', el), rows);
}
/* ================= where it leads: the page as a point on its threads =================
   The six ways on, drawn as threads out of this page, the way the front page draws its map of threads and Your world
   draws what you have read: this page a solid point, each way on a ring at the end of its thread, named as the front
   page names its cards (its kind in small capitals, its title, its hook). The point goes unnamed: the page's title is
   in the top bar by the time you're here, and a name beside it would have to fit whatever the writer called the page
   (Will, 2026-10-19). A topic you've read is solid; one that your other pages lead to too says which. The threads draw
   in once, the first time the end of a page comes into view, and this page pings as it joins your world. On a phone
   the threads hang from one stem. */
export function fanBlock(el, items, p, complete) {
  if (!el._built) { el.innerHTML = `<h2 class="eh">Where it leads</h2><div class="fan"><svg class="fan-svg" aria-hidden="true"></svg><div class="fan-in" aria-hidden="true"></div><div class="fan-out"></div></div>`; el._built = true; watchFan(el, p); }
  patch($('.fan-out', el), items);
  /* the point and the threads wait until all six ways on are there, so nothing moves while they arrive */
  setHTML($('.fan-in', el), complete ? `<i class="fan-me"${kattr(p.kind || (ACC && ACC.kind) || '')}></i>` : '');
  el.classList.toggle('fan-ready', complete);
  /* while a page streams it is painted every frame: the threads are redrawn only when the ways on change */
  const sig = `${complete}|${items.map(it => it.k + it.cls).join()}`; if (el._fan !== sig) { el._fan = sig; requestAnimationFrame(() => drawFan(el)); }
}
const fanNarrow = () => matchMedia('(max-width: 560px)').matches;
/* the middle of a dot in the map, read from the layout: a card still rising into place must not bend its thread, as a
   reading off the screen would (it includes the rise, and a thread drawn mid-rise lands below its ring) */
export function fanAt(d, fan) { let x = d.offsetWidth / 2, y = d.offsetHeight / 2; for (let n = d; n && n !== fan; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; } return [x, y]; }
/* the threads are drawn once: when the last has landed (its delay and the draw, read from the tokens), a redraw no longer
   replays them */
export function settleFan(el) { const n = $$('.fan-t', el).length; setTimeout(() => el.classList.add('fan-settled'), tokenMs('--d-stagger') * (3 + n) + tokenMs('--d-draw')); }
function drawFan(el) {
  const fan = $('.fan', el); const svg = fan && $('.fan-svg', fan); const me = fan && $('.fan-me', fan);
  if (!svg) return; if (!me || fanNarrow()) { svg.innerHTML = ''; return; }
  const [mx, my] = fanAt(me, fan); const out = [];
  /* each thread leaves the point level, and arrives level at the edge of its ring */
  $$('.fan-door', fan).forEach((door, i) => {
    const dot = $('.fan-dot', door); const [cx, y] = fanAt(dot, fan); const x = cx - dot.offsetWidth / 2; const k = (x - mx) * .55;
    out.push(`<path class="fan-t${door.classList.contains('is-read') ? ' read' : ''}" data-n="${i + 1}"${door.dataset.kind ? ` data-kind="${door.dataset.kind}"` : ''} style="--i:${i + 1}" d="M${mx} ${my}C${mx + k} ${my},${x - k} ${y},${x} ${y}" pathLength="1"/>`);
  });
  svg.setAttribute('viewBox', `0 0 ${fan.offsetWidth} ${fan.offsetHeight}`); svg.innerHTML = out.join('');
}
/* redrawn when the column changes width; drawn in, once, the first time it comes into view */
const FAN_SEEN = new Set();
function watchFan(el, p) {
  if (typeof ResizeObserver === 'function') { const ro = new ResizeObserver(() => drawFan(el)); ro.observe(el); }
  if (reducedMotion() || FAN_SEEN.has(p.id) || typeof IntersectionObserver !== 'function') { el.classList.add('fan-drawn', 'fan-settled'); FAN_SEEN.add(p.id); return; }
  const io = new IntersectionObserver(es => {
    if (!es.some(e => e.isIntersecting) || !el.classList.contains('fan-ready')) return; io.disconnect(); FAN_SEEN.add(p.id);
    /* new to your world this visit: it pings as it joins */
    if ((p.first || 0) >= BOOT) el.classList.add('fan-new');
    el.classList.add('fan-drawn'); settleFan(el);
  }, { threshold: .35 });
  io.observe(el);
}
/* which of your other pages lead to a topic too (not this one, nor the one you came from, which says nothing new):
   the latest of them, and how many more */
function alsoOn(target, p) {
  const came = (fromOf(p) || {}).id;
  const ids = (worldIndex().back.get(topicKey(target)) || []).filter(id => id !== p.id && id !== came); if (!ids.length) return '';
  const pages = ids.map(pageOf).filter(Boolean).sort((a, b) => (b.last || 0) - (a.last || 0)); if (!pages.length) return '';
  return `Also on ${esc(clip(pages[0].title, 32))}${pages.length > 1 ? ` and ${pages.length - 1} more of your pages` : ''}`;
}
export const KEY_FIX = ['bad_key', 'key_limit', 'model_unavailable'];
/* three pages written ahead of time, the same three for a page every time it is painted */
function freeDoors(p) {
  const at = [...String(p.id)].reduce((a, c) => a + c.charCodeAt(0), 0) % DOORS.length;
  return [...DOORS.slice(at), ...DOORS.slice(0, at)].filter(d => topicKey(d.t) !== topicKey(p.title)).slice(0, 3);
}
/* ================= a state is a page (docs/vision.md, the kit) =================
   When a page can't simply be read (not written yet, paused, out of free pages, failed) it keeps a page's anatomy
   rather than turning into a notice: the state named in small capitals where a kind is named, the title the reader
   asked for, one sentence of what is true where the deck goes, readings of what the app already knows (free pages,
   what writing costs, the key it would use), one thing to do in ink, and ways on: pages written ahead of time, set
   as a page's end sets its cards, which open free whatever the state. The head's half is drawn by paintHead
   (05-render.js); stateBodyHTML is the rest. Nothing here guesses: a reset date isn't known, so none is shown. */
const cents = x => (x < 0.01 ? `${(x * 100).toFixed(1).replace(/\.0$/, '')}¢` : `${Math.round(x * 100)}¢`);
const STATE_LABEL = { trial_paused: 'Paused', trial_over: 'Out of free pages', rate_limited: 'Busy', bad_key: 'Key turned down', key_limit: 'Key at its limit', model_unavailable: 'Model unavailable', refused: 'Declined', unknown_topic: 'Not known', no_source: 'Nothing to hold it to', offline: 'Offline', too_large: 'Too long to write' };
const leftOf = () => ({ html: leftHTML() });
/* what a page costs with the reader's own key, or from what it can cost with one */
/** a reading’s row: its name, then its value, as plain text or as markup the app made itself @typedef {[string, string | { html: string }]} Reading */
/** @returns {Reading[]} */
function keyReadings() {
  const k = auth.byok; const m = k && findModel(k.model); if (!k || !m) return [];
  return [['Writing with', `Your ${PROVIDERS[k.provider].name} key`], ['A page costs', `About ${cents(pageCost(m))} on ${m.name}`]];
}
const cheapest = () => Math.min(...Object.keys(PROVIDERS).flatMap(id => modelsFor(id).map(pageCost)));
/** The state a page is in when it can't simply be read, or null when it can (or is still being looked for).
 * @returns {{ code: string, label: string, deck: string, readings: Reading[], acts: { act?: string, href?: string, label: string, ink?: boolean }[] } | null} */
export function stateOf(p) {
  const g = GUARD.get(p.id);
  if (g === 'checking') return null;
  if (g) {
    const cleared = g === 'cleared'; const out = !auth.byok && pagesLeft() <= 0;
    const deck = cleared ? 'This page was cleared from your browser to make room. It can be written again.'
      : out ? 'No one has asked for this page yet, and you’ve read your free pages. With your own key, it’s written now, as you watch.'
        : 'No one has asked for this page yet. Say the word and it’s written now, as you watch.';
    /** @type {Reading[]} */ const readings = auth.byok ? keyReadings() : out ? [['Free pages left', leftOf()], ['With a key', `From about ${cents(cheapest())} a page`]] : [['Writing it uses', 'One free page'], ['Free pages left', leftOf()]];
    const acts = [out ? { act: 'keys', label: 'Add a key', ink: true } : { act: 'write-page', label: cleared ? 'Write it again' : 'Write this page', ink: true }, { href: '/', label: 'Start somewhere else' }];
    return { code: cleared ? 'cleared' : 'unwritten', label: cleared ? 'Cleared' : 'Not written yet', deck, readings, acts };
  }
  if (p.status !== 'error' && p.status !== 'offline') return null;
  const code = p.errorCode || (p.status === 'offline' ? 'offline' : 'upstream_error');
  /** @type {Reading[]} */ const trial = auth.byok ? keyReadings() : [['Free pages left', leftOf()]];
  /* nothing new can be written for free right now, but the pages written ahead of time still open */
  if (code === 'trial_paused') return { code, label: 'Paused', deck: 'Free pages are paused for a while, so nothing new can be written for free right now. Nothing was taken from yours, and pages already written still open.', readings: trial, acts: [{ act: 'retry', label: 'Try again', ink: true }, { act: 'keys', label: 'Use your own key' }] };
  if (code === 'trial_over') return { code, label: 'Out of free pages', deck: 'You’ve read this device’s free pages. Your own key keeps every page and tool going, billed by its provider; Dorkhub Pro, with no keys at all, is on its way.', readings: [['Free pages left', leftOf()], ['With a key', `From about ${cents(cheapest())} a page`]], acts: [{ act: 'keys', label: 'Add a key', ink: true }] };
  /* asking again would get the same answer */
  if (code === 'unknown_topic') return { code, label: STATE_LABEL[code], deck: errText(code), readings: trial, acts: [{ href: '/', label: 'Ask another way', ink: true }] };
  const key = KEY_FIX.includes(code);
  return { code, label: STATE_LABEL[code] || 'Didn’t come through', deck: p.error || errText(code), readings: key ? keyReadings() : trial, acts: key ? [{ act: 'keys', label: 'Open Keys', ink: true }, { act: 'retry', label: 'Try again' }] : [{ act: 'retry', label: 'Try again', ink: true }] };
}
const actsHTML = acts => `<div class="st-a">${acts.map(a => a.href ? `<a class="btn${a.ink ? ' glow' : ' ghost'}" href="${esc(a.href)}">${esc(a.label)}</a>` : `<button class="btn${a.ink ? ' glow' : ' ghost'}" type="button" data-act="${a.act}">${esc(a.label)}</button>`).join('')}</div>`;
/* ================= a quick tool that didn't come through =================
   Peek, expand, the check against Wikipedia, the quiz and the recap each say so in their own place, as a state does: the
   state named in small capitals, one sentence of what is true, readings of what the app knows (in a sheet, which has the
   room), and the way past it. A tool keeps only the sentence it was given, so its code is read back from that. */
const TOOL_CODES = ['tools_over', 'trial_over', 'trial_paused', 'bad_key', 'key_limit', 'model_unavailable', 'rate_limited', 'too_large', 'refused', 'no_source', 'offline', 'bad_output', 'upstream_error', 'dropped'];
/* the code behind a sentence a tool was given, or '' when it was an answer rather than a failure */
export const codeOf = (/** @type {string} */ text) => TOOL_CODES.find(c => errText(c) === text) || '';
/** @param {string} code @param {{ full?: boolean, retry?: string }} [o] full: with readings; retry: the act that asks again */
export function toolStateHTML(code, { full = false, retry = '' } = {}) {
  const over = code === 'tools_over' || code === 'trial_over', key = KEY_FIX.includes(code);
  const label = code === 'tools_over' ? 'Out of free quick tools' : STATE_LABEL[code] || 'Didn’t come through';
  /** @type {Reading[]} */ const readings = !full ? [] : code === 'tools_over' ? [['Free quick tools left', 'None'], ['Free pages left', leftOf()], ['With a key', `From about ${cents(cheapest())} a page`]] : key ? keyReadings() : [];
  const acts = over ? [{ act: 'keys', label: 'Add a key', ink: true }] : key ? [{ act: 'keys', label: 'Open Keys', ink: true }] : retry ? [{ act: retry, label: 'Try again', ink: true }] : [];
  return `<div class="tstate" data-state="${esc(code)}"><p class="lbl">${esc(label)}</p><p class="st-say">${esc(errText(code))}</p>${readings.length ? `<dl class="readings">${readingsHTML(readings)}</dl>` : ''}${acts.length ? actsHTML(acts) : ''}</div>`;
}
/* the ways on: the end's cards (kind, title, hook), each opening a page written ahead of time, free and at once */
/** @param {{ t: string, k?: string, h?: string }[]} doors */
export function waysOf(doors) {
  const ways = doors.map(d => `<a class="way" href="${esc(routeOf({ title: d.t }))}" data-way="${esc(d.t)}" data-fk="${esc(d.k || '')}" data-h="${esc(d.h || '')}"${kattr(d.k)}><span class="cd-top">${kindOf(d.k) ? `<span class="kind"${kattr(d.k)}>${esc(capFirst(d.k))}</span>` : '<span></span>'}</span><span class="cd-t">${esc(d.t)}</span>${d.h ? `<span class="cd-h">${esc(d.h)}</span>` : ''}</a>`);
  return ways.length ? `<section class="st-ways"><h2 class="eh">Free to read now</h2><div class="st-list">${ways.join('')}</div></section>` : '';
}
/** what follows a state's head: the one thing to do, then the ways on @param {any} p @param {NonNullable<ReturnType<typeof stateOf>>} st */
export const stateBodyHTML = (p, st) => `${actsHTML(st.acts)}${waysOf(freeDoors(p))}`;
/* the readings' rows, set as a page's key facts are when they run down the column */
/** a value is plain text, or markup the app made itself (the free pages' count and dots) @param {Reading[]} rows */
export const readingsHTML = rows => rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${typeof v === 'string' ? esc(v) : v.html}</dd></div>`).join('');
function statusNote(p) {
  const st = stateOf(p); if (st) return `<div class="state" data-state="${esc(st.code)}">${stateBodyHTML(p, st)}</div>`;
  /* a page cut off partway keeps what it has, and says so where its text stops, as one of the end's sections */
  if (p.status === 'partial') return `<div class="state st-part" data-state="partial"><h2 class="eh">Stopped partway</h2><p class="st-say">${esc(!p.errorCode || p.errorCode === 'upstream_error' ? 'The writer stopped before the end. Writing it again starts from the top.' : p.error)}</p>${actsHTML([{ act: 'retry', label: 'Write it again', ink: true }])}</div>`;
  return '';
}
/* a page that is all there has its place in Your world */
const whole = p => p.status === 'done' && !REV.has(p.id);
export function paintEnd(p, sec, A, live) {
  const end = $('.a-end', sec); const blocks = [];
  /* a page that didn't come through says so first, right where its text stops, and asks nothing of the reader */
  const failed = p.status === 'error' || p.status === 'offline';
  const st = statusNote(p); if (st) blocks.push({ k: 'status', html: st });
  const cards = cardsOf(A).map((c, i) => {
    const read = worldIndex().read.get(topicKey(c.target)); const kind = c.kind || (A.gloss[keyOf(c.target)] || {}).kind || '';
    const also = read ? '' : alsoOn(c.target, p);
    return { k: 'c' + keyOf(c.target), tag: 'a', cls: `card fan-door${read ? ' is-read' : ''}`, attrs: { href: routeOf({ title: c.target, lens: store.settings.lens }), 'data-t': c.target, 'data-n': String(i + 1), ...(kindOf(kind) ? { 'data-kind': kindOf(kind) } : {}) },
      html: `<i class="fan-dot" aria-hidden="true"></i><span class="cd-top">${kindOf(kind) ? `<span class="kind"${kattr(kind)}>${esc(capFirst(kind))}</span>` : '<span></span>'}${read ? `<span class="cd-read" data-tip="You read this ${esc(relTime(read.last))}">Read</span>` : matchMedia('(hover: hover)').matches ? `<kbd class="cd-n" data-tip="Press ${i + 1}">${i + 1}</kbd>` : ''}</span><span class="cd-t">${esc(typeset(c.label))}</span>${c.teaser ? `<span class="cd-h">${inline(capFirst(plain(c.teaser)), p)}</span>` : ''}${also ? `<span class="fan-also">${also}</span>` : ''}` };
  });
  if (cards.length) blocks.push({ k: 'cards', cards, complete: !live || A.questions.length > 0 || cards.length >= 6 });
  if (A.questions.length) blocks.push({ k: 'qs', rows: A.questions.map((q, i) => ({ k: 'q' + i, html: rowHTML({ mark: '?', markTip: 'Opens a page that answers it', title: esc(q), href: routeOf({ title: q, q: true, lens: store.settings.lens }), attrs: `data-q="${esc(q)}" data-kind="mystery"` }) })), heading: 'Open questions' });
  const own = !live && whole(p);
  if (!failed && (!live || A.bodyDone)) blocks.push({ k: 'ask', html: `<form class="ask" autocomplete="off"><label class="sr" for="ask-in">Ask your own question</label><span class="rk" aria-hidden="true">?</span><input id="ask-in" placeholder="Ask your own question" maxlength="160"><button class="ask-go" type="submit" aria-label="Open a page that answers it">↵</button></form>` });
  if (own) blocks.push({ k: 'world', html: stripHTML() });
  const existing = new Map(); for (const el of end.children) if (el.dataset.k) existing.set(el.dataset.k, el);
  let prev = null; const anim = !reducedMotion();
  for (const b of blocks) {
    let el = existing.get(b.k);
    if (el) existing.delete(b.k); else { el = document.createElement('div'); el.dataset.k = b.k; el.className = ((b.rows || b.cards ? 'eblock' : '') + (anim ? ' enter' : '')).trim(); }
    if (b.cards) fanBlock(el, b.cards, p, b.complete); else if (b.rows) rowsBlock(el, b.heading, b.rows); else setHTML(el, b.html);
    place(end, el, prev); prev = el;
  }
  existing.forEach(el => el.remove());
  for (const t of $$('.cd-t', end)) fitWord(t, .66);
  if (own) mountStrip(p, end);
  watchEnd(p, end);
}
/* the tools: Save first, then the ones that open something beside the page, then the rest in a menu */
export function paintTools(p, sec) {
  const t = []; const ready = p.status === 'done' && !REV.has(p.id);
  const b = (act, icon, label, key, on = true, extra = '', cls = '') => `<button class="tool ib${cls}" type="button" data-act="${act}"${tipAttrs(label, key)}${on ? '' : ' disabled'}${extra}>${ic(icon)}</button>`;
  const mi = (act, label, key, on = true, cls = '') => `<button class="mi${cls}" type="button" data-act="${act}"${on ? '' : ' disabled'}>${label}${key ? ` <kbd>${key}</kbd>` : ''}</button>`;
  if (p.status === 'digging') t.push(b('stop', 'stop', 'Stop writing', '', true, '', ' stop'));
  /* a page that didn't come through has nothing to save, hear or quiz */
  if (p.status === 'error' || p.status === 'offline') { setHTML($('.tools', sec), t.join('')); return; }
  t.push(b('save', 'star', p.saved ? 'Saved. Click to unsave' : 'Save this page', 'S', p.status !== 'empty', ` aria-pressed="${!!p.saved}"`, ' save'));
  t.push(b('share', 'share', 'Share this page', '', p.status !== 'empty'));
  const connect = worldIndex().read.size > 1;
  if (connect) t.push(b('bridge', 'connect', 'Connect to another topic you’ve read', 'C', ready, '', ' tw'));
  if (TTS) t.push(b('listen', SPEAK.id === p.id ? 'stop' : 'listen', SPEAK.id === p.id ? 'Stop listening' : 'Listen', 'P', ready, ` aria-pressed="${SPEAK.id === p.id}"`, ' tw'));
  const more = [];
  if (connect) more.push(mi('bridge', 'Connect to another topic', 'C', ready, ' tn'));
  if (TTS) more.push(mi('listen', SPEAK.id === p.id ? 'Stop listening' : 'Listen', 'P', ready, ' tn'));
  more.push(mi('trail', 'How did I get here?', 'T', true));
  more.push(mi('doubt', 'Check against Wikipedia', 'D', ready));
  more.push(mi('recap', 'Recap this trail', 'F', true));
  more.push(mi('recall', 'What stuck? A quick quiz', 'Q', true));
  more.push(mi('rewrite', `Rewrite as ${esc(LENSES[store.settings.lens][0].toLowerCase())}`, 'R', p.status !== 'digging'));
  more.push(`<button class="mi keys-mi" type="button" data-act="help">All shortcuts <kbd>?</kbd></button>`);
  t.push(`<details class="more"><summary class="tool ib"${tipAttrs('More')}>${ic('more')}</summary><div class="more-pop">${more.join('')}</div></details>`);
  const tools = $('.tools', sec); if ($('details.more[open]', tools)) return;
  setHTML(tools, t.join(''));
}
/* Save: one star. Saved pages keep their text in this browser and gather in Your world. */
export function toggleSave(p) {
  if (!p || p.status === 'empty') return;
  p.saved = p.saved ? 0 : Date.now(); changed(p); touchWorld();
  const sec = secFor(p.id); if (sec) paintTools(p, sec);
  const btn = sec && $('.tool.save', sec); if (btn && p.saved && !reducedMotion()) { btn.classList.remove('is-popping'); void btn.offsetWidth; btn.classList.add('is-popping'); }
  syncFab(); toast(p.saved ? 'Saved to Your world.' : 'Removed from saved.');
}
/* ================= the check: a page's claims beside Wikipedia's own words =================
   One of the page's sections, as the end's are: its name on a rule, then a row a claim, as each is found. Nobody's opinion is
   in it: the page's sentence, the sentence of Wikipedia's that speaks of the same fact, and whether both can be true
   (lib/evidence.js). A sentence that differs is marked in the text above. It is offered under every page, where the page says
   it can be wrong. */
const CLAIM = { same: 'Agrees', differs: 'Differs', silent: 'Not found' };
/** the claims found so far, for the page being held to Wikipedia now @type {{ id: string, claims: any[] } | null} */ let FINDING = null;
const wikiOf = title => `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}`;
const claimHTML = c => `<div data-r="${c.rating}"><dt>${CLAIM[c.rating]}</dt><dd><q>${esc(clip(c.quote, 260))}</q>${c.evidence ? `<blockquote>${esc(clip(typeset(c.evidence), 300))}</blockquote>` : ''}</dd></div>`;
/** the articles the rows are from, named once above them */
const sourcesHTML = claims => [...new Set(claims.map(c => c.from).filter(Boolean))].map(t => `<a href="${esc(wikiOf(t))}" target="_blank" rel="noopener noreferrer">${esc(t)}</a>`).join(' and ');
/** how all the claims it compared came out, the ones not shown too @param {any} t */
const tallyOf = t => { const all = t.same + t.differs + t.silent; if (all === t.silent) return ` None of its ${all} claims is there.`; const said = [t.same && `${t.same} agree${t.same === 1 ? 's' : ''}`, t.differs && `${t.differs} differ${t.differs === 1 ? 's' : ''}`, t.silent && `${t.silent} ${t.silent === 1 ? 'isn’t' : 'aren’t'} there`].filter(Boolean); return ` Of ${all} claims, ${said.length > 1 ? `${said.slice(0, -1).join(', ')} and ${said.at(-1)}` : said[0]}.`; };
/** @param {any[]} list */
const claimsIn = list => list.filter(c => c && c.quote && Object.hasOwn(CLAIM, c.rating)).slice(0, 8).map(c => ({ quote: String(c.quote), rating: c.rating, evidence: String(c.evidence || ''), from: String(c.from || '') }));
export function paintDoubt(p, sec) {
  const el = $('.a-doubt', sec); if (!el) return;
  const now = p.doubts === 'loading', claims = now ? (FINDING?.id === p.id ? FINDING.claims : []) : Array.isArray(p.doubts) && 'evidence' in (p.doubts[0] || {}) ? p.doubts.filter(c => c.quote) : [], tally = !now && Array.isArray(p.doubts) && p.doubts.at(-1)?.tally;
  markClaims(sec, claims);
  if (!p.doubts || (!now && typeof p.doubts !== 'string' && !claims.length)) { setHTML(el, ''); return; }
  if (!el.firstElementChild) el.innerHTML = '<section class="doubt enter"><h2 class="eh">Checked against Wikipedia</h2><p class="st-say"></p><dl class="readings dq-r"></dl><div class="dq-w"></div></section>';
  const failed = typeof p.doubts === 'string' && !now;
  const from = sourcesHTML(claims); setHTML($('.st-say', el), failed ? '' : `What this page says, beside ${from ? `Wikipedia on ${from}` : 'what Wikipedia says'}.${tally ? tallyOf(tally) : ''}`);
  const rows = $('.dq-r', el); rows.hidden = !claims.length; while (rows.children.length > claims.length) rows.lastElementChild.remove();
  claims.forEach((c, i) => { const html = claimHTML(c); const was = /** @type {any} */ (rows.children[i]); if (was?._h === html) return; const t = document.createElement('template'); t.innerHTML = html; const row = /** @type {any} */ (t.content.firstElementChild); row._h = html; if (now) row.classList.add('enter'); if (was) was.replaceWith(row); else rows.append(row); });
  setHTML($('.dq-w', el), now ? `<p class="digging">${waitHTML('searching', claims.length ? 'Checking' : 'Finding what Wikipedia says')}</p>` : failed ? toolStateHTML(codeOf(p.doubts) || 'dropped', { retry: codeOf(p.doubts) === 'no_source' ? '' : 'doubt' }) : '');
}
/* A sentence runs across links and emphasis, so it is marked as a range over them and the text itself is left alone. */
function markClaims(sec, claims) {
  if (!('highlights' in CSS)) return;
  const at = claims.filter(c => c.rating === 'differs').map(c => $$('.pb .pcol > p', sec).map(p => rangeOf(p, c.quote)).find(Boolean)).filter(Boolean);
  if (at.length) CSS.highlights.set('differs', new Highlight(...at)); else CSS.highlights.delete('differs');
}
function rangeOf(el, words) {
  const from = el.textContent.indexOf(words); if (from < 0) return null;
  const r = document.createRange(), walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let at = 0, begun = false;
  for (let t; (t = /** @type {Text} */ (walk.nextNode())); at += t.length) {
    if (!begun && from < at + t.length) { r.setStart(t, from - at); begun = true; }
    if (begun && from + words.length <= at + t.length) { r.setEnd(t, from + words.length - at); return r; }
  }
  return null;
}
export async function doubtPage(p = curPage()) {
  if (!p || p.status !== 'done') return;
  const show = () => { const sec = secFor(p.id); if (sec) $('.a-doubt', sec).scrollIntoView({ block: 'start', behavior: reducedMotion() ? 'auto' : 'smooth' }); };
  if (p.doubts === 'loading' || (Array.isArray(p.doubts) && 'evidence' in (p.doubts[0] || {}))) { show(); return; }
  const finding = FINDING = { id: p.id, claims: [] };
  p.doubts = 'loading'; paint(p); show();
  const page = parsed(p).blocks.filter(b => b.t === 'p').map(b => plain(b.s)).join('\n');
  try {
    const got = await writeList('doubt', { ...ctxInput(p), page: clip(page, 9000) }, { onList: l => { if (FINDING === finding && l.length > finding.claims.length) { finding.claims = claimsIn(l); paint(p); } } }), list = claimsIn(got), end = got.find(x => x && x.tally);
    if (!list.length) throw writeError('bad_output'); p.doubts = end ? [...list, { tally: end.tally }] : list;
  } catch (e) { p.doubts = errText(e?.code); }
  if (FINDING === finding) FINDING = null;
  changed(p); paint(p);
}

/* ================= peeks & paragraph expansions: small, on demand, kept with the page ================= */
function blockText(p, i) { const b = parsed(p).blocks[i]; return b ? plain(b.s) : ''; }
async function streamSmall(p, holder, task, input) {
  let q = false;
  try {
    const { text } = await write(task, input, { onText: ({ text }) => { holder.text = typeset(text); if (!q) { q = true; requestAnimationFrame(() => { q = false; paint(p, true); }); } } });
    holder.text = typeset(text.trim()); holder.status = 'done';
  } catch (e) { holder.text = errText(e?.code); holder.status = 'error'; }
  changed(p); paint(p);
}
export function peek(p, target, label, i) {
  if (!p) return;
  p.peeks = p.peeks || []; const key = keyOf(target);
  const ex = p.peeks.find(x => x.key === key);
  if (ex && ex.status !== 'error') { ex.open = true; ex.after = i; paint(p); return; }
  if (ex) p.peeks.splice(p.peeks.indexOf(ex), 1);
  const pk = { key, target, label, after: i, text: '', status: 'digging', open: true }; p.peeks.push(pk); paint(p);
  streamSmall(p, pk, 'peek', { ...ctxInput(p), passage: clip(blockText(p, i), 600), target });
}
export function unfold(p, i, mode) {
  if (!p) return;
  p.unfolds = p.unfolds || {}; p.unfolds[i] = { mode, text: '', status: 'digging' };
  const sec = secFor(p.id); const old = sec && $(`.pb[data-i="${i}"] .px [data-k="u"]`, sec); if (old) old.remove();
  paint(p);
  const links = [...parsed(p).blocks[i].s.matchAll(/\[\[([^\]]+)\]\]/g)].map(m => splitLink(m[1])[1]).slice(0, 2);
  streamSmall(p, p.unfolds[i], 'unfold', { ...ctxInput(p), paragraph: clip(blockText(p, i), 900), links, mode });
}
