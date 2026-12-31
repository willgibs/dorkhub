/* ================= the article page, three ways, to compare (trial) =================
   Will (2026-12-31): "let's proceed to finding our best article page design next", and then: "Everything can be rethought from the ground
   up, both for better experience and more efficient generation." So a page is made of other parts here (20-looks-pages.js): beats, each with
   a headline that says the thing and one number, date or name it hangs on; ways on taken from its own words; questions answered in place.
   The three looks lay out those same parts. ?look= shows one, and the switch goes between them where you stand; `now` is the page that is live.
   - stage: one side holds still and shows what you are reading about: a number is drawn in points of light (20-looks-dots.js), which go on to
     the next as you read. The other side is the page.
   - sky: a page opens under its own horizon, which rises over its title; each part has a small dawn of its own, and it ends at dusk.
   - turn: one world, which turns as you read: it is under you at first, beside you while you read, and over you at the end.
   The one that stays becomes the page, and the rest go. */
import { cardsOf, capFirst, plain, typeset } from '../shared/article.js';
import { routeOf, topicKey } from '../shared/world.js';
import { KIND_HEX, kattr, kindOf } from './01-data.js';
import { $, $$, esc, reducedMotion, store } from './02-util.js';
import { ic } from './03-icons.js';
import { waitHTML } from './03-orbs.js';
import { CUR, REV, openTopic, pageOf, readAs } from './04-pages.js';
import { PICFRESH, inline, paint, panelItem, patch, picFor, picItem, refit, setHTML, setLooks } from './05-render.js';
import { stateOf } from './06-page-end.js';
import { lights } from './11-globe-light.js';
import { mountStrip, stripHTML } from './11-world.js';
import { GUARD, VIEW } from './16-router.js';
import { keyOf, placesOf, readMark, still, swarm } from './20-looks-dots.js';
import { PAGES } from './20-looks-pages.js';
import STYLES from '../looks.css';

const LOOKS = [['now', 'Now'], ['stage', 'Stage'], ['sky', 'Sky'], ['turn', 'Turn']];
/* pages to try them on: the first four are made the new way; the rest show how a page written before holds up in it */
const TRY = [...Object.keys(PAGES), 'Octopuses', 'Tobacco mosaic virus and Tulip mania', 'Whale falls'];
const KEY = 'dorkhub:look';
/* the look that was chosen, and the one laid out: a narrow page has no side for the world to turn to, so there Turn is Sky */
let WORN = 'stage', LOOK = 'stage';
const WIDE = matchMedia('(min-width:981px)'), laid = () => (WORN === 'turn' && !WIDE.matches ? 'sky' : WORN);
const root = document.documentElement, inLook = () => WORN !== 'now';

/* ---------- a page's text, as a look has it ---------- */
const byKey = new Map(Object.entries(PAGES).map(([t, v]) => [topicKey(t), v])), madeOf = (/** @type {any} */ p) => byKey.get(topicKey(p.req.title));
/** the questions answered so far on a page: which, and how much of the answer has come @type {WeakMap<any, { i: number, n: number }[]>} */
const MORE = new WeakMap();
const cut = (/** @type {string} */ t, /** @type {number} */ n) => { const s = t.slice(0, n), a = s.lastIndexOf('[['); return a > s.lastIndexOf(']]') ? s.slice(0, a) : s; };
function textAs(/** @type {any} */ p, /** @type {string} */ shown, /** @type {boolean} */ live) {
  const made = inLook() && madeOf(p); if (!made) return shown; if (live) return made.text.slice(0, shown.length);
  const at = made.text.indexOf('\n==='), qs = made.text.split('???\n')[1].split('\n');
  return `${made.text.slice(0, at)}${(MORE.get(p) || []).map(m => `\n\n## ${qs[m.i]} :: ?\n${m.n ? cut(made.more[m.i], m.n) : ''}`).join('')}\n${made.text.slice(at)}`;
}

/* ---------- the page's parts ---------- */
/** @param {any} A @param {boolean} writing @returns {any[]} the opening, then its beats */
function beatsOf(A, writing) {
  /** @type {any[]} */ const beats = [{ k: 'b0', items: [], open: true }]; let pi = 0; const last = A.blocks.length - 1;
  const panels = (/** @type {number} */ i) => A.panels.forEach((/** @type {any} */ n, /** @type {number} */ j) => { if (n.at === i) beats[beats.length - 1].items.push({ panel: n, j }); });
  A.blocks.forEach((/** @type {any} */ b, /** @type {number} */ i) => {
    panels(i); const tip = writing && i === last;
    if (b.t === 'h') { if (tip) return; const [h, mark = '', of = ''] = b.s.split(/\s*::\s*/); beats.push({ k: `b${i}`, h, ask: mark === '?', mark: mark === '?' ? '' : mark, of, items: [] }); return; }
    const to = beats[beats.length - 1].items;
    if (b.t === 'li') { const l = to[to.length - 1]; if (l?.li) { l.li.push(b.s); l.tip = tip; } else to.push({ k: `u${i}`, li: [b.s], tip }); return; }
    pi++; to.push({ k: `p${i}`, s: b.s, tip }); A.notes.forEach((/** @type {any} */ n, /** @type {number} */ j) => { if (n.n === pi) to.push({ k: `n${j}`, note: n.s }); });
  });
  panels(A.blocks.length); return beats;
}
const size = (/** @type {string} */ s, /** @type {number[]} */ steps) => steps.filter(n => [...s].length > n).length;
const big = (/** @type {string} */ m) => `<b data-s="${size(m, [6, 9, 13, 20])}">${esc(typeset(m))}</b>`;
/** what a beat hangs on, in the page itself @param {any} b @param {number} from */
function markHTML(b, from) {
  if (!b.mark) return ''; if (LOOK === 'sky') return `<div class="lk-rise">${big(b.mark)}</div><span>${esc(b.of)}</span>`;
  const f = LOOK === 'stage' && !WIDE.matches ? readMark(b.mark, b.of) : null, key = keyOf(f);
  return `${f ? `<canvas class="lk-fig" data-from="${from}" data-mark="${esc(b.mark)}" data-of="${esc(b.of)}" aria-hidden="true"></canvas>` : ''}${big(b.mark)}<span>${esc(b.of)}</span>${key ? `<i>${esc(key)}</i>` : ''}`;
}
/** what the side that holds still shows for each beat. A page written before has key facts instead, and they take turns there @param {any[]} told @param {any} A @returns {{ k: string, mark: string, of: string, f: any }[]} */
function hung(told, A) {
  const facts = told.some(b => b.mark) ? [] : (A.keyFacts || []).map((/** @type {any} */ x) => [capFirst(plain(x.value)), plain(x.label)]).filter((/** @type {string[]} */ x) => x[0].length <= 26);
  return told.map(b => { const [mark, of] = b.mark ? [b.mark, b.of] : (!b.ask && facts.shift()) || ['', '']; return { k: b.k, mark, of, f: mark ? readMark(mark, of) : null }; });
}
/** the first year a page's marks speak of @param {any[]} marks */
const firstYear = marks => Math.min(9999, ...marks.flatMap(m => (m.f?.is === 'years' ? m.f.years : [])));
const ends = () => LOOK !== 'stage' || !WIDE.matches;
const PICIN = new Map();
function picOf(/** @type {any} */ p, /** @type {any} */ A, /** @type {boolean} */ live, /** @type {boolean} */ plate) {
  picFor(p, A); if (!p.pic) return null; if (!PICIN.has(p.id)) PICIN.set(p.id, !PICFRESH.has(p.id) || LOOK !== 'sky' || !plate || (live && A.blocks.length < 2)); return PICIN.get(p.id) ? p.pic : null;
}
const whole = (/** @type {any} */ p) => p.status === 'done' && !REV.has(p.id);

/** the body and the end of a page; false where the page has a state of its own to show @param {any} p @param {HTMLElement} sec @param {any} A @param {boolean} live */
function body(p, sec, A, live) {
  const own = inLook() && !GUARD.has(p.id) && !stateOf(p), into = $('.a-body', sec), end = $('.a-end', sec);
  if (sec.dataset.own !== String(own)) { sec.dataset.own = String(own); for (const el of [into, end]) { el.innerHTML = ''; el._h = null; } $$('.lk-stage,.lk-pic,.lk-by,.lk-dots,.lk-marks,.lk-toc,.lk-globe,.lk-sky,.lk-dusk,.lk-turn,.lk-ground', sec).forEach(el => el.remove()); }
  if (!own) return false;
  const plate = !!$('.a-plate', sec), writing = live && !A.bodyDone, beats = beatsOf(A, writing), pic = picOf(p, A, live, plate), more = MORE.get(p) || [], coming = more.some(m => m.n < (madeOf(p)?.more[m.i].length || 0));
  sec.dataset.marks = String(beats.some(b => b.mark) || ((LOOK === 'stage' || LOOK === 'turn') && WIDE.matches && beats.length > 1)); sec.toggleAttribute('data-pic', !!pic); sec.toggleAttribute('data-plate', plate);
  const told = beats.filter(b => b.h), marks = hung(told, A), from = firstYear(marks);
  patch(into, beats.map((b, i) => ({ k: b.k, tag: 'section', cls: `bt${b.open ? ' op' : ''}${b.ask ? ' an' : ''}`, fill: (/** @type {any} */ el) => {
    if (!el._built) { el.innerHTML = '<div class="bt-m"></div><div class="bt-t"></div>'; el._built = true; }
    const side = $('.bt-m', el), text = $('.bt-t', el), last = i === beats.length - 1;
    setHTML(side, markHTML(b, from));
    /** @type {any[]} */ const items = b.h ? [{ k: 'h', tag: 'h2', cls: '', html: inline(b.h, p) }] : [];
    for (const it of b.items) {
      if (it.panel) items.push(panelItem(it.panel, it.j, p)); else if (it.li) items.push({ k: it.k, tag: 'ul', html: it.li.map((/** @type {string} */ x) => `<li>${inline(x, p)}</li>`).join(''), ink: it.tip });
      else if (it.note) items.push({ k: it.k, tag: 'aside', cls: 'mnote', html: inline(it.note, p) }); else items.push({ k: it.k, tag: 'p', html: inline(it.s, p), ink: it.tip || (b.ask && last && coming && it === b.items[b.items.length - 1]) });
    }
    if (!b.items.length && ((b.open && p.status === 'digging') || b.ask)) items.push({ k: 'wait', tag: 'p', cls: 'lk-wait', html: waitHTML('composing', b.open ? 'Writing this page' : 'Finding out') });
    /* a page with a cover has its photograph among the words, after the first beat; one without has it for its sky */
    if (pic && !last && plate && i === 1) items.push(picItem(pic, false));
    patch(text, items);
  } })));
  /* a page goes on where it stands, then leads on */
  const made = madeOf(p), done = new Set(more.map(m => m.i)), qs = A.questions.map((/** @type {string} */ q, /** @type {number} */ i) => ({ q, i })).filter((/** @type {any} */ x) => !done.has(x.i));
  const go = qs.map((/** @type {any} */ x) => (made && !live ? `<button class="lk-q" type="button" data-more="${x.i}"><span class="rt">${esc(x.q)}</span>${ic('arrow')}</button>` : `<a class="lk-q" href="${esc(routeOf({ title: x.q, q: true, lens: store.settings.lens }))}" data-q="${esc(x.q)}"><span class="rt">${esc(x.q)}</span>${ic('arrow')}</a>`)).join('');
  const ways = cardsOf(A).map((/** @type {any} */ c, /** @type {number} */ i) => `<a class="card lk-way" href="${esc(routeOf({ title: c.target, lens: store.settings.lens }))}" data-t="${esc(c.target)}" data-n="${i + 1}"${kattr(c.kind || '')}><span class="cd-t">${esc(typeset(c.label))}</span><span class="cd-h">${esc(capFirst(plain(c.teaser || '')))}</span></a>`).join('');
  patch(end, [
    ...(A.questions.length ? [{ k: 'go', cls: 'lk-go', html: `<h2 class="lk-h">Go on</h2><div class="lk-qs">${go}</div>${live ? '' : '<form class="ask" autocomplete="off"><label class="sr" for="ask-in">Ask your own question</label><input id="ask-in" placeholder="Ask your own question" maxlength="160"><button class="ask-go" type="submit" aria-label="Open a page that answers it">↵</button></form>'}` }] : []),
    ...(ways ? [{ k: 'ways', cls: 'lk-ways', html: `<h2 class="lk-h">Where it leads</h2><div class="lk-list">${ways}</div>` }] : []),
    ...(whole(p) && ends() ? [{ k: 'world', cls: 'lk-world', html: stripHTML() }] : []),
  ]);
  if (whole(p) && ends()) mountStrip(p, end);
  if (LOOK === 'sky' && pic && !plate) hangs(pic, $('.a-head', sec), $('.a-head', sec));
  if (LOOK === 'stage') stage(sec, told, marks, pic); else if (LOOK === 'turn') turning(sec, marks, p, A, pic);
  if (LOOK === 'stage' && !WIDE.matches) requestAnimationFrame(() => figs(sec));
  return true;
}
/* a question asked of the page: its answer is written under what has been read, at the live writer's pace */
function goOn(/** @type {number} */ i) {
  const p = pageOf(CUR), made = p && madeOf(p); if (!made) return; const list = MORE.get(p) || [], m = { i, n: 0 }, all = made.more[i].length; MORE.set(p, [...list, m]); again(); paint(p, true);
  const at = $$('.bt.an').pop(); if (at) scrollTo({ top: scrollY + at.getBoundingClientRect().top - innerHeight * .3, behavior: reducedMotion() ? 'auto' : 'smooth' });
  const step = () => { if (WORN === 'now' || CUR !== p.id) { m.n = all; return; } m.n = Math.min(all, m.n + 11); again(); paint(p, true); if (m.n < all) setTimeout(step, 36); }; setTimeout(step, reducedMotion() ? 0 : 900);
}
const again = () => readAs(textAs);

/* ---------- what holds still ---------- */
const KEEP = new WeakMap();
/** the marks, one over the other: the one that is on is the one being read @param {HTMLElement} at @param {{ k: string, mark: string, of: string, f: any }[]} marks */
function laysMarks(at, marks) {
  let el = $(':scope > .lk-marks', at); if (!el) { el = document.createElement('div'); el.className = 'lk-marks'; el.setAttribute('aria-hidden', 'true'); at.append(el); } const on = el.dataset.at; KEEP.set(at, marks);
  patch(el, marks.map((m, i) => ({ k: m.k, cls: `lk-mark${m.f ? ' drawn' : ''}${on === String(i + 1) ? ' on' : ''}`, html: m.mark ? `${big(m.mark)}<span>${esc(m.of)}</span>${LOOK === 'stage' && keyOf(m.f) ? `<i>${esc(keyOf(m.f))}</i>` : ''}` : '' })), false); return el;
}
const byOf = (/** @type {any} */ pic) => `<a class="lk-by" href="${esc(pic.file)}" target="_blank" rel="noopener noreferrer">${esc([pic.credit || 'Wikimedia Commons', pic.license].filter(Boolean).join(' · '))}</a>`, imgOf = (/** @type {any} */ pic) => `<img src="${esc(pic.src)}" alt="${esc(pic.alt)}">`;
/** the page's photograph, behind its title, with its credit @param {any} pic @param {HTMLElement} at @param {HTMLElement} head */
function hangs(pic, at, head) { if ($('.lk-pic', head)) return; const el = document.createElement('div'); el.className = 'lk-pic'; el.innerHTML = imgOf(pic); at.append(el); if (!$('.lk-by', head)) head.insertAdjacentHTML('beforeend', byOf(pic)); }
/** the side that holds still: the page's title, then what each beat hangs on @param {HTMLElement} sec @param {any[]} told @param {any[]} marks @param {any} pic */
function stage(sec, told, marks, pic) {
  const head = $('.a-head', sec), at = $(':scope > .lk-stage', head) || add(head, 'lk-stage'); let toc = $(':scope > .lk-toc', head);
  if (!toc) { const cv = document.createElement('canvas'); cv.className = 'lk-dots'; cv.setAttribute('aria-hidden', 'true'); head.append(cv); laysMarks(head, marks); toc = document.createElement('ol'); toc.className = 'lk-toc'; head.append(toc); } else laysMarks(head, marks);
  patch(toc, told.map((b, i) => ({ k: b.k, tag: 'li', cls: toc.dataset.at === String(i + 1) ? 'on' : '', html: `<button type="button" data-beat="${i + 1}">${esc(plain(b.h))}</button>` })));
  if (pic && !$('.a-plate', head)) hangs(pic, at, head);
  /* a cover is cut for a wide card; here it stands upright */
  for (const im of $$('.a-plate img', head)) if (!im.dataset.up) { im.dataset.up = '1'; im.removeAttribute('srcset'); im.src = im.getAttribute('src').replace('-wide-', '-square-'); }
  spy();
}
/* where the picture is looked at while each beat is read: near, and from another side each time */
const VIEWS = [[1, 0, 0], [1.34, 7, 5], [1.5, -9, -3], [1.3, 5, -7], [1.6, -5, 8], [1.4, 9, 0]];
/* which beat is being read */
let AT = -1;
function spy() {
  const sec = $('.chamber'); if (!sec || VIEW !== 'page' || sec.dataset.own !== 'true') return; if (LOOK !== 'stage') sec.style.setProperty('--s', `${Math.round(Math.min(scrollY, 1400))}px`); if (LOOK === 'sky') { const e = parseFloat(sec.style.getPropertyValue('--edge')) || 600; sec.style.setProperty('--title', Math.min(1, Math.max(0, 1 - (scrollY - e * .62) / (e * .26))).toFixed(3)); return; }
  if (LOOK === 'turn') turn(sec); const head = LOOK === 'stage' ? $('.a-head', sec) : LOOK === 'turn' ? $(':scope > .lk-turn', sec) : null, held = head && $(':scope > .lk-marks', head); if (!held) return;
  const tops = $$('.a-body > .bt', sec).map(el => el.getBoundingClientRect().top), over = $('.a-end', sec).firstElementChild && $('.a-end', sec).getBoundingClientRect().top < innerHeight * .42; let at = 0; tops.forEach((t, i) => { if (t < innerHeight * .46) at = i; }); if (over && LOOK === 'stage') at = 99;
  if (held.dataset.at === String(at)) return; held.dataset.at = String(at); const m = (KEEP.get(head) || [])[at - 1]; [...held.children].forEach((el, i) => el.classList.toggle('on', i + 1 === at));
  AT = Math.min(at, tops.length); if (LOOK === 'turn') return;
  /* read to the end, the stage is the reader's world, and this page's light comes on in it */
  const p = pageOf(CUR), end = over && p && whole(p) && WIDE.matches; if (end && !$(':scope > .lk-globe', head)) { const g = document.createElement('div'); g.className = 'lk-globe'; g.innerHTML = stripHTML(); $('.lk-stage', head).after(g); mountStrip(p, g); }
  head.dataset.show = end ? 'end' : m?.f ? 'drawn' : m?.mark ? 'mark' : 'title'; const [z, x, y] = VIEWS[m?.mark ? at % VIEWS.length : 0]; head.style.setProperty('--look', `scale(${z}) translate(${x}%,${y}%)`);
  const toc = $('.lk-toc', head); toc.dataset.at = String(at); [...toc.children].forEach((el, i) => el.classList.toggle('on', i + 1 === at)); swing(AT / Math.max(1, tops.length)); gather(head);
}
/** the lights go to what is being read @param {HTMLElement} head @param {boolean} [now] */
function gather(head, now = false) {
  const cv = $(':scope > .lk-dots', head), held = $(':scope > .lk-marks', head), i = +(held?.dataset.at || 0) - 1, marks = KEEP.get(head) || [], m = marks[i], el = held?.children[i]; if (!cv || !WIDE.matches) return;
  const w = head.clientWidth, h = head.clientHeight, pad = parseFloat(getComputedStyle(head).paddingLeft), top = 132, base = el ? held.offsetTop + el.offsetTop - Math.max(30, h * .045) : 0, bw = w - 2 * pad, bh = Math.min(base - top, bw * .74); cv._s ||= swarm(cv);
  cv._s.show(m?.f && bh > 90 ? placesOf(m.f, bw, bh, firstYear(marks)) : null, { w, h, x: pad, y: base - bh, hue: nightHex(), still: now || reducedMotion() });
}
/* on a phone each drawing stands in the page, over its number */
function figs(/** @type {HTMLElement} */ sec) { const dark = root.dataset.theme !== 'light'; for (const cv of $$('.lk-fig', sec)) { const w = Math.min(cv.parentElement.clientWidth, 520), f = readMark(cv.dataset.mark, cv.dataset.of), h = Math.round(f?.is === 'count' || f?.is === 'dial' || (f?.is === 'long' && f.round) ? w * .5 : w * .36), sig = `${w}${dark}${nightHex()}`; if (w && f && cv._w !== sig) { cv._w = sig; still(cv, f, w, h, +cv.dataset.from, nightHex()); } } }

/* ---------- light ---------- */
const rgb = (/** @type {string} */ c) => [1, 3, 5].map(k => parseInt(c.slice(k, k + 2), 16) / 255), nightHex = () => /** @type {any} */ (KIND_HEX.dark)[kindOf(root.dataset.accent || '') || 'concept'] || '#93B4FF';
/* over a cover the light is nearly white: the picture has the colour */
const pale = () => rgb(nightHex()).map(v => v * .3 + .7);
const NONE = new Float32Array(10), ALL = { on: [-1, 0, -1, 0], was: [-1, 0, -1, 0] };
/* how the land under it is turned */
const TURN = (() => { const a = .7, b = .42, [ca, sa, cb, sb] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b)]; return [ca, sa * sb, -sa * cb, 0, cb, sb, sa, -ca * sb, ca * cb]; })();
/** the edge of a world, lit from behind it, on a canvas of its own @param {HTMLCanvasElement} cv @param {number} W @param {number} H @param {any} part */
function rim(cv, W, H, part) {
  const gl = lights(), D = Math.min(part.up ? 1.3 : 2, devicePixelRatio || 1), w = Math.round(W * D), h = Math.round(H * D); if (!gl || !w || !h) return;
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } cv.style.width = `${W}px`; cv.style.height = `${H}px`;
  gl.draw({ W, H, D, points: NONE, upto: 0, lit: ALL, parts: [{ hue: rgb(nightHex()), turn: TURN, ...part }] });
  const c = /** @type {CanvasRenderingContext2D} */ (cv.getContext('2d')); c.globalCompositeOperation = 'copy'; c.drawImage(gl.canvas, 0, 0);
}
/* While a page is waited for, its light is low; it comes up as the words do. On the stage it then moves along the edge as you read. */
let UP = 1, GOAL = 1, TO = 0, SWING = 0, RAF = 0, LAST = 0;
function move(/** @type {number} */ now) {
  RAF = 0; const dt = Math.min(.05, (now - LAST) / 1000 || .016), k = 1 - Math.exp(-dt * 3); LAST = now; UP += (GOAL - UP) * k; SWING += (TO - SWING) * k; if (Math.abs(GOAL - UP) < .004) UP = GOAL; if (Math.abs(TO - SWING) < .002) SWING = TO;
  light(); if (UP !== GOAL || SWING !== TO) RAF = requestAnimationFrame(move);
}
const run = () => { if (reducedMotion() || lights()?.soft) { UP = GOAL; SWING = TO; light(); return; } if (!RAF && (UP !== GOAL || SWING !== TO)) { LAST = performance.now(); RAF = requestAnimationFrame(move); } };
const swing = (/** @type {number} */ to) => { TO = to; run(); };
const add = (/** @type {HTMLElement} */ to, /** @type {string} */ cls) => { const el = document.createElement('div'); el.className = cls; el.setAttribute('aria-hidden', 'true'); el.innerHTML = '<canvas></canvas>'; to.prepend(el); return el; };
/** the layers a look has behind the page, laid to what the page is now @param {HTMLElement} sec */
function lay(sec) {
  const W = sec.clientWidth, head = $('.a-head', sec), end = $('.a-end', sec); if (!W || sec.dataset.own !== 'true') return; const top = sec.getBoundingClientRect().top;
  if (LOOK === 'sky') {
    const sky = $(':scope > .lk-sky', sec) || add(sec, 'lk-sky'), dusk = $(':scope > .lk-dusk', sec) || add(sec, 'lk-dusk'), e = Math.round(head.getBoundingClientRect().bottom - top), R = Math.max(W * 1.16, 900), sag = Math.ceil(R - Math.sqrt(R * R - (W / 2) ** 2));
    sky.style.height = `${e + sag}px`; sec.style.setProperty('--edge', `${e}px`); sec.style.setProperty('--R', `${R}px`); sec.style.setProperty('--sag', `${sag}px`); sky._o = { W, H: e + sag, ball: [W / 2, e + R, R], sun: [0, .36, 1, 0], ...(sec.hasAttribute('data-plate') || sec.hasAttribute('data-pic') ? { hue: pale() } : {}) };
    const on = end.childElementCount > 0, d = Math.round(end.getBoundingClientRect().top - top); dusk.hidden = !on; dusk.style.top = `${d}px`; dusk._o = on ? { W, H: sag + 420, ball: [W / 2, sag - R, R], sun: [Math.PI, .3, .85, 0] } : null;
  } else if (LOOK === 'turn') {
    layTurn(sec, W);
  } else if (LOOK === 'stage') {
    const toc = $('.lk-toc', head); if (toc) sec.style.setProperty('--toc', `${toc.offsetHeight + 34}px`);
    const el = $(':scope > .lk-stage', head) || add(head, 'lk-stage'), w = head.clientWidth, h = head.clientHeight, wide = getComputedStyle(head).position === 'sticky', R = Math.max(w * 1.3, h);
    el._o = { W: w, H: h, ball: [w * .5, h * (wide ? .4 : .36) + R, R], sun: [0, .3, 1, .4], land_: [.95, 1.15, 3.1, 0], swing: .5 }; root.style.setProperty('--split', `${wide ? Math.round(head.getBoundingClientRect().right) : 0}px`);
  }
}
function light() {
  for (const el of $$('.lk-sky,.lk-dusk,.lk-stage,.lk-lit')) {
    const o = /** @type {any} */ (el)._o, cv = $('canvas', el); if (!o || (LOOK === 'stage' && el.closest('[data-plate],[data-pic]'))) { cv.width = 0; continue; }
    const low = el.classList.contains('lk-dusk') ? 1 : UP; rim(cv, o.W, o.H, { ...o, sun: [o.sun[0] - (1 - low) * .34 + (o.swing ? (SWING - .5) * o.swing : 0), o.sun[1] * (.55 + .45 * low), o.sun[2] * (.16 + .84 * low), o.sun[3]] });
  }
}
/* ---------- the world that turns ---------- */
/** the window's own layers: the night, its picture and its light, then the ground, which covers them @param {HTMLElement} sec @param {any[]} marks @param {any} p @param {any} A @param {any} pic */
function turning(sec, marks, p, A, pic) {
  let night = $(':scope > .lk-turn', sec); if (!night) { const g = document.createElement('div'); g.className = 'lk-ground'; g.setAttribute('aria-hidden', 'true'); g.innerHTML = '<div></div>'; sec.prepend(g); night = document.createElement('div'); night.className = 'lk-turn'; night.innerHTML = '<div class="lk-view"></div><div class="lk-lit" aria-hidden="true"><canvas></canvas></div>'; sec.prepend(night); }
  const cover = $('.a-plate:not([data-plate]) img', sec), view = $('.lk-view', night), html = cover ? `<img src="${esc(cover.getAttribute('src'))}" alt="">` : pic && !$('.a-plate', sec) ? imgOf(pic) : ''; if (pic && html && !cover && !$('.lk-by', night)) night.insertAdjacentHTML('beforeend', byOf(pic)); if (view._h !== html) setHTML(view, html); view.toggleAttribute('data-side', !cover); night.toggleAttribute('data-pic', !!html);
  /* where a beat hangs on nothing, the sky has the page's name */
  const title = $('.a-title', sec).textContent; laysMarks(night, marks.map(m => (m.mark ? m : { ...m, mark: title, of: plain(A.deck || ''), f: null }))); spy();
}
/** the first turn is over before its edge could cross a word: the longest one that leaves the first words on the ground all the way @param {any} sec @param {number} W @param {number} H @param {number} R @param {number} e @param {number} want @param {number} top */
function keeps(sec, W, H, R, e, want, top) {
  const box = ($('.bt.op .bt-t', sec) || $('.a-body', sec)).getBoundingClientRect(), l = box.left - sec.getBoundingClientRect().left - 22, t = box.top - top - 14;
  const on = (/** @type {number} */ s1) => { for (let s = 0; s <= s1; s += 24) { const x = soft(mid((s - H * .05) / (s1 - H * .05))), a = x * Math.PI / 2, cx = mix(W * .64, W * .425, x) + Math.sin(a) * R, cy = mix(e - s, H / 2, x) + Math.cos(a) * R; for (const y of [Math.max(0, t - s), Math.min(H, Math.max(t - s, H * .8))]) if (y < H && (l - cx) ** 2 + (y - cy) ** 2 > R * R) return false; } return true; };
  let s1 = want; while (s1 > H * .3 && !on(s1)) s1 -= 30; return s1;
}
/** where the turns are: from the first words to the first beat, and from the last question to the ways on @param {any} sec @param {number} W */
function layTurn(sec, W) {
  const H = innerHeight, top = sec.getBoundingClientRect().top, y = (/** @type {Element | null | undefined} */ el, /** @type {'top' | 'bottom'} */ side) => (el ? el.getBoundingClientRect()[side] - top : 0), beats = $$('.a-body > .bt', sec), lit = $('.lk-lit', sec), R = W * 1.1, e = y($('.a-head', sec), 'bottom'), go = $('.lk-go', sec), ways = $('.lk-ways', sec);
  const last = y(go || $('.a-body', sec), 'bottom'), d = ways ? y(ways, 'top') - H * .16 : 1e7, one = beats[1] ? y(beats[1], 'top') - H * .5 : y(beats[0], 'bottom') - H * .3; sec._t = { W, H, R, e, d, s1: keeps(sec, W, H, R, e, Math.max(H * .34, one), top), s2: ways ? last - H * .72 : 1e7, s3: ways ? d - H * .52 : 2e7, from: beats[1] ? y(beats[1], 'top') : 0, to: last };
  const half = W * .74, up = Math.round(Math.max(H, 860)), sag = Math.ceil(R - Math.sqrt(R * R - half * half)); if (lit) lit._o = { W: Math.round(half * 2), H: up + sag, up, ball: [half, up + R, R], sun: [0, .36, 1, 0], ...($('.lk-turn', sec)?.hasAttribute('data-pic') ? { hue: pale() } : {}) };
  turn(sec);
}
let U1 = 0, U2 = 0, TRAF = 0, TLAST = 0;
const mid = (/** @type {number} */ v) => Math.min(1, Math.max(0, v)), soft = (/** @type {number} */ v) => v * v * (3 - 2 * v), mix = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ t) => a + (b - a) * t;
/** the world, turned to where the reader is @param {any} sec @param {number} [now] */
function turn(sec, now) {
  const t = sec._t, lit = $('.lk-lit', sec), o = lit?._o, ground = $('.lk-ground > div', sec); if (!t || !o || !ground) return; const s = scrollY, a1 = mid((s - t.H * .05) / (t.s1 - t.H * .05)), a2 = mid((s - t.s2) / (t.s3 - t.s2));
  /* it has weight: it follows, a little after */
  const k = now === undefined ? 0 : 1 - Math.exp(-Math.min(.05, (now - TLAST) / 1000) * 9); if (reducedMotion() || AT < 0) { U1 = a1; U2 = a2; } else { U1 += (a1 - U1) * k; U2 += (a2 - U2) * k; } if (Math.abs(a1 - U1) < .0008) U1 = a1; if (Math.abs(a2 - U2) < .0008) U2 = a2;
  const x = soft(U1), z = soft(U2), a = (x + z) * Math.PI / 2, split = t.W * .425, P = z > 0 ? [mix(split, t.W / 2, z), mix(t.H / 2, t.d - s, z)] : [mix(t.W * .64, split, x), mix(t.e - s, t.H / 2, x)], C = [P[0] + Math.sin(a) * t.R, P[1] + Math.cos(a) * t.R];
  /* the light goes down its edge as the page is read */
  const read = mid((s + t.H * .5 - t.from) / Math.max(1, t.to - t.from)), sun = -(x * (74 + read * 32) + z * 74);
  ground.style.clipPath = `circle(${t.R - .5}px at ${C[0].toFixed(1)}px ${C[1].toFixed(1)}px)`; const cv = /** @type {HTMLCanvasElement} */ ($('canvas', lit)); cv.style.transformOrigin = `${o.ball[0]}px ${o.ball[1]}px`; cv.style.transform = `translate(${(C[0] - o.ball[0]).toFixed(1)}px,${(C[1] - o.ball[1]).toFixed(1)}px) rotate(${sun.toFixed(2)}deg)`;
  const night = $('.lk-turn', sec), show = (/** @type {number} */ v) => mid(v).toFixed(3); night.style.setProperty('--marks', show(Math.min((U1 - .72) / .28, 1 - U2 / .4))); night.style.setProperty('--view', show(mix(1, .26, x) * (1 - z))); night.style.setProperty('--swing', x.toFixed(3)); night.style.setProperty('--drift', `${(-mid(s / Math.max(1, t.to)) * t.H * .1).toFixed(1)}px`); sec.style.setProperty('--title', show(1.25 - U1 * 1.7));
  /* where the edge crosses the bar: -1 while the night is under all of it, -2 while the ground is */
  const dy = 28 - C[1], w = Math.abs(dy) < t.R ? Math.sqrt(t.R * t.R - dy * dy) : 0, l = C[0] - w; sec._x = w && C[0] + w > t.W - 60 && l < t.W - 330 ? (l < 110 ? -2 : l) : -1;
  if (U1 !== a1 || U2 !== a2) { if (!TRAF) { if (now === undefined) TLAST = performance.now(); TRAF = requestAnimationFrame(n => { TRAF = 0; const at = $('.chamber'); if (at && LOOK === 'turn' && at._t) turn(at, n); TLAST = n; bar(); }); } }
}

/* the bar is over the night while the night is under it */
function bar() {
  const sec = /** @type {any} */ ($('.chamber')), mine = VIEW === 'page' && sec?.dataset.own === 'true', on = mine && LOOK === 'sky', turns = mine && LOOK === 'turn' && sec._x !== undefined, side = turns && sec._x >= 0, low = !!sec && (on || turns) && !!$('.a-end', sec).childElementCount;
  const edge = on ? (parseFloat(sec.style.getPropertyValue('--edge')) || 0) - 28 > scrollY : turns ? sec._x === -1 : mine && LOOK === 'stage' && !WIDE.matches && $('.a-head', sec).getBoundingClientRect().bottom > 28, end = low && ($(on ? '.a-end' : '.lk-ways', sec)?.getBoundingClientRect().top ?? 1) < (on ? -40 : 90);
  if (side) root.style.setProperty('--split', `${Math.round(sec._x + sec.getBoundingClientRect().left)}px`);
  document.body.classList.toggle('lk-over', edge || end); document.body.classList.toggle('lk-late', end); document.body.classList.toggle('lk-split', side || (mine && LOOK === 'stage' && WIDE.matches));
}

let WAS = '';
function after(/** @type {any} */ p, /** @type {HTMLElement} */ sec) {
  if (!inLook() || sec.dataset.own !== 'true') { bar(); return; } root.style.setProperty('--nacc', nightHex());
  /* a drawing among the words has its height in the frame it comes in */
  if (LOOK === 'stage' && !WIDE.matches) figs(sec);
  if (!sec.dataset.dressed) { sec.dataset.dressed = '1'; WAS = ''; const ro = new ResizeObserver(redraw); for (const s of ['.a-head', '.a-body', '.a-end']) ro.observe($(s, sec)); UP = p.status === 'done' ? 1 : 0; SWING = TO = 0; }
  const busy = p.status === 'digging', goal = !busy ? 1 : $('.bt p:not(.lk-wait)', sec) ? .8 : $('.deck', sec) ? .42 : .2, sig = `${LOOK}${goal}${root.dataset.accent}`; if (sig === WAS) return; WAS = sig; lay(sec); light(); GOAL = goal; run(); bar();
}
let Q = 0;
const redraw = () => { if (!Q) Q = requestAnimationFrame(() => { Q = 0; const sec = $('.chamber'); if (VIEW !== 'page' || !sec || !inLook()) { bar(); return; } lay(sec); light(); bar(); spy(); if (LOOK === 'stage' && sec.dataset.own === 'true') { if (WIDE.matches) gather($('.a-head', sec)); else figs(sec); } }); };

/* ---------- the switch ---------- */
function wear(/** @type {string} */ look) {
  const from = WORN; WORN = look; LOOK = laid(); root.dataset.look = LOOK; try { sessionStorage.setItem(KEY, look); } catch (e) { /* fine */ }
  for (const b of $$('.lk-b [data-look]')) b.setAttribute('aria-pressed', String(b.dataset.look === look)); root.style.removeProperty('--split'); again();
  const p = pageOf(CUR), sec = $('.chamber'); if (!p || !sec || VIEW !== 'page') { bar(); return; }
  /* the whole page is drawn again, in the look now worn */
  if (from !== look) { sec.dataset.own = ''; for (const im of $$('.a-plate img[data-up]', sec)) { delete im.dataset.up; im.src = im.getAttribute('src').replace('-square-', '-wide-'); } PICIN.clear(); if (p.pic) PICIN.set(p.id, true); scrollTo(0, 0); } WAS = ''; AT = -1; TO = 0; U1 = U2 = 0; paint(p); refit(); redraw(); dispatchEvent(new Event('scroll'));
}

/* What this module does when the page starts. */
export function init() {
  const asked = new URLSearchParams(location.search).get('look'); let kept = ''; try { kept = sessionStorage.getItem(KEY) || ''; } catch (e) { /* fine */ }
  const style = document.createElement('style'); style.textContent = STYLES; document.head.append(style); setLooks({ body, after });
  const el = document.createElement('div'); el.className = 'lk-b'; el.setAttribute('role', 'group'); el.setAttribute('aria-label', 'Article page designs to compare');
  el.innerHTML = `${LOOKS.map(([k, n]) => `<button type="button" data-look="${k}">${n}</button>`).join('')}<button type="button" data-try>Next page</button>`; document.body.append(el);
  el.addEventListener('click', e => { const b = /** @type {HTMLElement} */ (e.target).closest('button'); if (!b) return; if (b.dataset.look) wear(b.dataset.look); else openTopic(TRY[(TRY.indexOf(pageOf(CUR)?.req.title) + 1) % TRY.length], { via: 'start' }); });
  document.addEventListener('click', e => {
    const t = /** @type {HTMLElement} */ (e.target), m = /** @type {HTMLElement} */ (t.closest('[data-more]')), b = /** @type {HTMLElement} */ (t.closest('[data-beat]')); if (m) goOn(+(m.dataset.more || 0));
    if (b) { const to = $$('.chamber .a-body > .bt')[+(b.dataset.beat || 0)]; if (to) scrollTo({ top: scrollY + to.getBoundingClientRect().top - innerHeight * (LOOK === 'stage' ? .3 : .16), behavior: reducedMotion() ? 'auto' : 'smooth' }); }
  });
  const known = (/** @type {string | null} */ k) => (LOOKS.some(l => l[0] === k) ? String(k) : ''); wear(known(asked) || known(kept) || WORN);
  addEventListener('scroll', () => { spy(); bar(); }, { passive: true }); addEventListener('resize', redraw);
  WIDE.addEventListener('change', () => { const sec = $('.chamber'); LOOK = laid(); root.dataset.look = LOOK; if (sec) sec.dataset.own = ''; WAS = ''; const p = pageOf(CUR); if (p && VIEW === 'page') paint(p); redraw(); });
  new MutationObserver(redraw).observe(root, { attributes: true, attributeFilter: ['data-theme', 'data-accent'] }); new MutationObserver(bar).observe(document.body, { attributes: true, attributeFilter: ['class'] });
}
