/* ================= the article page, three ways, to compare (trial) =================
   Will (2026-12-31): "let's proceed to finding our best article page design next", and then: "Everything can be rethought from the ground
   up, both for better experience and more efficient generation." So a page is made of other parts here (20-looks-pages.js): beats, each with
   a headline that says the thing and one number, date or name it hangs on; ways on taken from its own words; questions answered in place.
   The three looks lay out those same parts. ?look= shows one, and the switch goes between them where you stand; `now` is the page that is live.
   - sky: a page opens under its own horizon, is read in the light, and ends at dusk, in the reader's own world.
   - folio: the type leads. What each beat hangs on stands large beside it, across the whole width.
   - stage: one side holds still and shows what you are reading about; the other is the page.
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
import { PAGES } from './20-looks-pages.js';
import STYLES from '../looks.css';

const LOOKS = [['now', 'Now'], ['sky', 'Sky'], ['folio', 'Folio'], ['stage', 'Stage']];
/* pages to try them on: the first four are made the new way; the rest show how a page written before holds up in it */
const TRY = [...Object.keys(PAGES), 'Octopuses', 'Tobacco mosaic virus and Tulip mania', 'Whale falls'];
const KEY = 'dorkhub:look';
let LOOK = 'stage';
const root = document.documentElement, inLook = () => LOOK !== 'now';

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
const markHTML = (/** @type {any} */ b) => (b.mark ? `<b data-s="${size(b.mark, [6, 9, 13])}">${esc(typeset(b.mark))}</b><span>${esc(b.of)}</span>` : '');
/* wide, a beat that hangs on nothing has its headline there instead */
const beside = (/** @type {any} */ b) => LOOK === 'folio' && b.h && !b.mark && WIDE.matches;
const WIDE = matchMedia('(min-width:981px)'), ends = () => LOOK !== 'stage' || !WIDE.matches;
const PICIN = new Map();
function picOf(/** @type {any} */ p, /** @type {any} */ A, /** @type {boolean} */ live) {
  picFor(p, A); if (!p.pic) return null; if (!PICIN.has(p.id)) PICIN.set(p.id, !PICFRESH.has(p.id) || LOOK === 'stage' || (LOOK === 'folio' && scrollY < 240) || (live && A.blocks.length < 2)); return PICIN.get(p.id) ? p.pic : null;
}
const whole = (/** @type {any} */ p) => p.status === 'done' && !REV.has(p.id);

/** the body and the end of a page; false where the page has a state of its own to show @param {any} p @param {HTMLElement} sec @param {any} A @param {boolean} live */
function body(p, sec, A, live) {
  const own = inLook() && !GUARD.has(p.id) && !stateOf(p), into = $('.a-body', sec), end = $('.a-end', sec);
  if (sec.dataset.own !== String(own)) { sec.dataset.own = String(own); for (const el of [into, end]) { el.innerHTML = ''; el._h = null; } $$('.lk-stage,.lk-marks,.lk-toc,.lk-globe,.lk-sky,.lk-dusk', sec).forEach(el => el.remove()); }
  if (!own) return false;
  const plate = !!$('.a-plate', sec), writing = live && !A.bodyDone, beats = beatsOf(A, writing), pic = picOf(p, A, live), more = MORE.get(p) || [], coming = more.some(m => m.n < (madeOf(p)?.more[m.i].length || 0));
  sec.dataset.marks = String(beats.some(b => b.mark)); sec.toggleAttribute('data-pic', !!pic); sec.toggleAttribute('data-plate', plate);
  /* where there is no picture, a wide page opens with its headlines: the whole of it at a glance */
  const glance = beats.filter(b => b.h && !b.ask).map((b, i) => `<li><button type="button" data-beat="${i + 1}">${inline(b.h, p).replace(/<\/?a[^>]*>/g, '')}</button></li>`).join('');
  patch(into, beats.map((b, i) => ({ k: b.k, tag: 'section', cls: `bt${b.open ? ' op' : ''}${b.ask ? ' an' : ''}`, fill: (/** @type {any} */ el) => {
    if (!el._built) { el.innerHTML = '<div class="bt-m"></div><div class="bt-t"></div>'; el._built = true; }
    const side = $('.bt-m', el), text = $('.bt-t', el), last = i === beats.length - 1;
    if (b.open && LOOK === 'folio') patch(side, pic && !plate ? [picItem(pic, false)] : glance && !live && !plate ? [{ k: 'glance', tag: 'ol', cls: 'lk-glance', html: glance }] : []); else setHTML(side, beside(b) ? `<h2>${inline(b.h, p)}</h2>` : markHTML(b));
    /** @type {any[]} */ const items = b.h && !beside(b) ? [{ k: 'h', tag: 'h2', cls: '', html: inline(b.h, p) }] : [];
    for (const it of b.items) {
      if (it.panel) items.push(panelItem(it.panel, it.j, p)); else if (it.li) items.push({ k: it.k, tag: 'ul', html: it.li.map((/** @type {string} */ x) => `<li>${inline(x, p)}</li>`).join(''), ink: it.tip });
      else if (it.note) items.push({ k: it.k, tag: 'aside', cls: 'mnote', html: inline(it.note, p) }); else items.push({ k: it.k, tag: 'p', html: inline(it.s, p), ink: it.tip || (b.ask && last && coming && it === b.items[b.items.length - 1]) });
    }
    if (!b.items.length && ((b.open && p.status === 'digging') || b.ask)) items.push({ k: 'wait', tag: 'p', cls: 'lk-wait', html: waitHTML('composing', b.open ? 'Writing this page' : 'Finding out') });
    /* a photograph comes once the words it follows are all there; beside a cover, with the first beat */
    if (pic && !last && (plate ? i === 1 : b.open && LOOK === 'sky')) items.splice(plate ? items.length : 1, 0, picItem(pic, false));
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
  if (LOOK === 'stage') stage(sec, beats, pic);
  return true;
}
/* a question asked of the page: its answer is written under what has been read, at the live writer's pace */
function goOn(/** @type {number} */ i) {
  const p = pageOf(CUR), made = p && madeOf(p); if (!made) return; const list = MORE.get(p) || [], m = { i, n: 0 }, all = made.more[i].length; MORE.set(p, [...list, m]); again(); paint(p, true);
  const at = $$('.bt.an').pop(); if (at) scrollTo({ top: scrollY + at.getBoundingClientRect().top - innerHeight * .3, behavior: reducedMotion() ? 'auto' : 'smooth' });
  const step = () => { if (LOOK === 'now' || CUR !== p.id) { m.n = all; return; } m.n = Math.min(all, m.n + 11); again(); paint(p, true); if (m.n < all) setTimeout(step, 36); }; setTimeout(step, reducedMotion() ? 0 : 900);
}
const again = () => readAs(textAs);

/* ---------- the stage ---------- */
/** what the side that holds still can show: the page's title, then what each beat hangs on @param {HTMLElement} sec @param {any[]} beats @param {any} pic */
function stage(sec, beats, pic) {
  const head = $('.a-head', sec), at = $(':scope > .lk-stage', head) || add(head, 'lk-stage'); let marks = $(':scope > .lk-marks', head), toc = $(':scope > .lk-toc', head);
  if (!marks) { marks = document.createElement('div'); marks.className = 'lk-marks'; marks.setAttribute('aria-hidden', 'true'); head.append(marks); toc = document.createElement('ol'); toc.className = 'lk-toc'; head.append(toc); }
  const told = beats.filter(b => b.h), row = (/** @type {string} */ h) => esc(plain(h));
  patch(marks, told.map((b, i) => ({ k: b.k, cls: `lk-mark${b.mark ? '' : ' words'}${marks.dataset.at === String(i + 1) ? ' on' : ''}`, html: b.mark ? markHTML(b) : `<b data-s="4">${row(b.h)}</b>` })), false);
  patch(toc, told.map((b, i) => ({ k: b.k, tag: 'li', cls: toc.dataset.at === String(i + 1) ? 'on' : '', html: `<button type="button" data-beat="${i + 1}">${row(b.h)}</button>` })));
  if (pic && !$('.a-plate', head)) { if (!$('.lk-pic', at)) { const el = document.createElement('div'); el.className = 'lk-pic'; el.innerHTML = `<img src="${esc(pic.src)}" alt="${esc(pic.alt)}"><a href="${esc(pic.file)}" target="_blank" rel="noopener noreferrer">${esc([pic.credit || 'Wikimedia Commons', pic.license].filter(Boolean).join(' · '))}</a>`; at.append(el); } }
  /* a cover is cut for a wide card; here it stands upright */
  for (const im of $$('.a-plate img', head)) if (!im.dataset.up) { im.dataset.up = '1'; im.removeAttribute('srcset'); im.src = im.getAttribute('src').replace('-wide-', '-square-'); }
  spy();
}
/* which beat is being read */
let AT = -1;
function spy() {
  const sec = $('.chamber'), head = sec && $('.a-head', sec); if (!head || LOOK !== 'stage' || VIEW !== 'page') return;
  const tops = $$('.a-body > .bt', sec).map(el => el.getBoundingClientRect().top), over = $('.a-end', sec).firstElementChild && $('.a-end', sec).getBoundingClientRect().top < innerHeight * .42; let at = 0; tops.forEach((t, i) => { if (t < innerHeight * .46) at = i; }); if (over) at = 99;
  const marks = $('.lk-marks', head), toc = $('.lk-toc', head); if (!marks || marks.dataset.at === String(at)) return; marks.dataset.at = toc.dataset.at = String(at); head.dataset.at = String(at);
  /* read to the end, the stage is the reader's world, and this page's light comes on in it */
  const p = pageOf(CUR); if (over && p && whole(p) && WIDE.matches) { if (!$(':scope > .lk-globe', head)) { const g = document.createElement('div'); g.className = 'lk-globe'; g.innerHTML = stripHTML(); $('.lk-stage', head).after(g); mountStrip(p, g); } head.dataset.at = 'end'; }
  [...marks.children].forEach((el, i) => el.classList.toggle('on', i + 1 === at)); [...toc.children].forEach((el, i) => el.classList.toggle('on', i + 1 === at)); AT = Math.min(at, tops.length); swing(AT / Math.max(1, tops.length));
}

/* ---------- light ---------- */
const rgb = (/** @type {string} */ c) => [1, 3, 5].map(k => parseInt(c.slice(k, k + 2), 16) / 255), nightHex = () => /** @type {any} */ (KIND_HEX.dark)[kindOf(root.dataset.accent || '') || 'concept'] || '#93B4FF';
/* over a cover the light is nearly white: the picture has the colour */
const pale = () => rgb(nightHex()).map(v => v * .3 + .7);
const NONE = new Float32Array(10), ALL = { on: [-1, 0, -1, 0], was: [-1, 0, -1, 0] };
/* how the land under it is turned */
const TURN = (() => { const a = .7, b = .42, [ca, sa, cb, sb] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b)]; return [ca, sa * sb, -sa * cb, 0, cb, sb, sa, -ca * sb, ca * cb]; })();
/** the edge of a world, lit from behind it, on a canvas of its own @param {HTMLCanvasElement} cv @param {number} W @param {number} H @param {any} part */
function rim(cv, W, H, part) {
  const gl = lights(), D = Math.min(2, devicePixelRatio || 1), w = Math.round(W * D), h = Math.round(H * D); if (!gl || !w || !h) return;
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
    sky.style.height = `${e + sag}px`; sec.style.setProperty('--edge', `${e}px`); sec.style.setProperty('--R', `${R}px`); sec.style.setProperty('--sag', `${sag}px`); sky._o = { W, H: e + sag, ball: [W / 2, e + R, R], sun: [0, .36, 1, 0], ...(sec.hasAttribute('data-plate') ? { hue: pale() } : {}) };
    const on = end.childElementCount > 0, d = Math.round(end.getBoundingClientRect().top - top); dusk.hidden = !on; dusk.style.top = `${d}px`; dusk._o = on ? { W, H: sag + 420, ball: [W / 2, sag - R, R], sun: [Math.PI, .3, .85, 0] } : null;
  } else if (LOOK === 'folio') {
    /* a picture beside the opening starts level with the line under the title */
    const under = $('.a-title', head).getBoundingClientRect().bottom + Math.min(44, Math.max(22, innerHeight * .04)); sec.style.setProperty('--deck', `${Math.round(head.getBoundingClientRect().bottom - under)}px`);
  } else if (LOOK === 'stage') {
    const toc = $('.lk-toc', head); if (toc) sec.style.setProperty('--toc', `${toc.offsetHeight + 34}px`);
    const el = $(':scope > .lk-stage', head) || add(head, 'lk-stage'), w = head.clientWidth, h = head.clientHeight, wide = getComputedStyle(head).position === 'sticky', R = Math.max(w * 1.3, h);
    el._o = { W: w, H: h, ball: [w * .5, h * (wide ? .4 : .36) + R, R], sun: [0, .3, 1, .4], land_: [.95, 1.15, 3.1, 0], swing: .5 }; root.style.setProperty('--split', `${wide ? Math.round(head.getBoundingClientRect().right) : 0}px`);
  }
}
function light() {
  for (const el of $$('.lk-sky,.lk-dusk,.lk-stage')) {
    const o = /** @type {any} */ (el)._o, cv = $('canvas', el); if (!o || (LOOK === 'stage' && el.closest('[data-plate],[data-pic]'))) { cv.width = 0; continue; }
    const low = el.classList.contains('lk-dusk') ? 1 : UP; rim(cv, o.W, o.H, { ...o, sun: [o.sun[0] - (1 - low) * .34 + (o.swing ? (SWING - .5) * o.swing : 0), o.sun[1] * (.55 + .45 * low), o.sun[2] * (.16 + .84 * low), o.sun[3]] });
  }
}
/* the bar is over the night while the night is under it */
function bar() {
  const sec = $('.chamber'), mine = VIEW === 'page' && sec?.dataset.own === 'true', on = mine && LOOK === 'sky', edge = on ? (parseFloat(sec.style.getPropertyValue('--edge')) || 0) - 28 > scrollY : mine && LOOK === 'stage' && !WIDE.matches && $('.a-head', sec).getBoundingClientRect().bottom > 28, end = on && !!$('.a-end', sec).childElementCount && $('.a-end', sec).getBoundingClientRect().top < -40;
  document.body.classList.toggle('lk-over', edge || end); document.body.classList.toggle('lk-late', end); document.body.classList.toggle('lk-split', mine && LOOK === 'stage' && WIDE.matches);
}

let WAS = '';
function after(/** @type {any} */ p, /** @type {HTMLElement} */ sec) {
  if (!inLook() || sec.dataset.own !== 'true') { bar(); return; } root.style.setProperty('--nacc', nightHex());
  if (!sec.dataset.dressed) { sec.dataset.dressed = '1'; WAS = ''; const ro = new ResizeObserver(redraw); for (const s of ['.a-head', '.a-body', '.a-end']) ro.observe($(s, sec)); UP = p.status === 'done' ? 1 : 0; SWING = TO = 0; }
  const busy = p.status === 'digging', goal = !busy ? 1 : $('.bt p:not(.lk-wait)', sec) ? .8 : $('.deck', sec) ? .42 : .2, sig = `${LOOK}${goal}${root.dataset.accent}`; if (sig === WAS) return; WAS = sig; lay(sec); light(); GOAL = goal; run(); bar();
}
let Q = 0;
const redraw = () => { if (!Q) Q = requestAnimationFrame(() => { Q = 0; const sec = $('.chamber'); if (VIEW !== 'page' || !sec || !inLook()) { bar(); return; } lay(sec); light(); bar(); spy(); }); };

/* ---------- the switch ---------- */
function wear(/** @type {string} */ look) {
  const from = LOOK; LOOK = look; root.dataset.look = look; try { sessionStorage.setItem(KEY, look); } catch (e) { /* fine */ }
  for (const b of $$('.lk-b [data-look]')) b.setAttribute('aria-pressed', String(b.dataset.look === look)); root.style.removeProperty('--split'); again();
  const p = pageOf(CUR), sec = $('.chamber'); if (!p || !sec || VIEW !== 'page') { bar(); return; }
  /* the whole page is drawn again, in the look now worn */
  if (from !== look) { sec.dataset.own = ''; for (const im of $$('.a-plate img[data-up]', sec)) { delete im.dataset.up; im.src = im.getAttribute('src').replace('-square-', '-wide-'); } PICIN.clear(); if (p.pic) PICIN.set(p.id, true); scrollTo(0, 0); } WAS = ''; AT = -1; TO = 0; paint(p); refit(); redraw(); dispatchEvent(new Event('scroll'));
}

/* What this module does when the page starts. */
export function init() {
  const asked = new URLSearchParams(location.search).get('look'); let kept = ''; try { kept = sessionStorage.getItem(KEY) || ''; } catch (e) { /* fine */ }
  /* at home it waits to be asked for, so the tests walk the page that is live */
  if (location.hostname === 'localhost' && !asked && !kept) return;
  const style = document.createElement('style'); style.textContent = STYLES; document.head.append(style); setLooks({ body, after });
  const el = document.createElement('div'); el.className = 'lk-b'; el.setAttribute('role', 'group'); el.setAttribute('aria-label', 'Article page designs to compare');
  el.innerHTML = `${LOOKS.map(([k, n]) => `<button type="button" data-look="${k}">${n}</button>`).join('')}<button type="button" data-try>Next page</button>`; document.body.append(el);
  el.addEventListener('click', e => { const b = /** @type {HTMLElement} */ (e.target).closest('button'); if (!b) return; if (b.dataset.look) wear(b.dataset.look); else openTopic(TRY[(TRY.indexOf(pageOf(CUR)?.req.title) + 1) % TRY.length], { via: 'start' }); });
  document.addEventListener('click', e => {
    const t = /** @type {HTMLElement} */ (e.target), m = /** @type {HTMLElement} */ (t.closest('[data-more]')), b = /** @type {HTMLElement} */ (t.closest('[data-beat]')); if (m) goOn(+(m.dataset.more || 0));
    if (b) { const to = $$('.chamber .a-body > .bt')[+(b.dataset.beat || 0)]; if (to) scrollTo({ top: scrollY + to.getBoundingClientRect().top - innerHeight * (LOOK === 'stage' ? .3 : .16), behavior: reducedMotion() ? 'auto' : 'smooth' }); }
  });
  const known = (/** @type {string | null} */ k) => (LOOKS.some(l => l[0] === k) ? String(k) : ''); wear(known(asked) || known(kept) || LOOK);
  addEventListener('scroll', () => { bar(); spy(); }, { passive: true }); addEventListener('resize', redraw);
  WIDE.addEventListener('change', () => { const p = pageOf(CUR); if (p && VIEW === 'page') paint(p); redraw(); });
  new MutationObserver(redraw).observe(root, { attributes: true, attributeFilter: ['data-theme', 'data-accent'] }); new MutationObserver(bar).observe(document.body, { attributes: true, attributeFilter: ['class'] });
}
