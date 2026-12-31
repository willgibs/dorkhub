/* ================= Your world: the globe at /world =================
   One planet, met at its horizon and drawn back from as you scroll, turned by hand, and gone down to: a field of it, a topic, or along a
   trail. Under it is everything you've read. Will (2026-12-30), of the four ways tried before it: "split between Orbit and Night. Orbit
   presents much more beautifully but isn't quite as functional. Night is more functional": so this is both.
   What is on it is 11-globe-world.js, how it is seen 11-globe-view.js, its light 11-globe-light.js. */
import { clip, plain, typeset } from '../shared/article.js';
import { meetings, placeKeyOf, unjoined } from '../shared/atlas.js';
import { routeOf, slugOf } from '../shared/world.js';
import { kattr, kindOf } from './01-data.js';
import { $, $$, announce, esc, reducedMotion, relTime, save, store, toast } from './02-util.js';
import { ic } from './03-icons.js';
import { canVT, openTopic, pageOf, trailPages } from './04-pages.js';
import { toggleSave } from './06-page-end.js';
import { saveFile, trailSheet } from './08-sheets.js';
import { bridgeSheet } from './10-tools.js';
import { picture } from './11-globe-still.js';
import { lights } from './11-globe-light.js';
import { globe } from './11-globe-view.js';
import { fielded, hueOf, over, seated } from './11-globe-world.js';
import { aheadRow, atlasNow, leads, metOn, openAt, part, s, worldSum } from './11-world.js';
import { tipAttrs } from './14-map-tips.js';
import { VIEW } from './16-router.js';
import STYLES from '../globe.css';

/** @typedef {import('./11-globe-view.js').On} On */
const ease = (/** @type {number} */ t) => (t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/** what is chosen @type {On} */ let ON = { k: 'all', i: -1 };
/** the globe on screen, and the world it is of @type {(ReturnType<typeof stage> & { G: ReturnType<typeof fielded> }) | null} */ let LIVE = null;
const mostly = (/** @type {On} */ on) => (on.k === 'all' || on.k === 'trail');

/** what a field's pages lead to that isn't read, or in a dark one, where to start @param {ReturnType<typeof fielded>} G @param {number} g @returns {any} */
function onward({ atlas, groups }, g) {
  const mine = new Set(groups[g].places); if (!mine.size) return groups[g].first[0];
  const n = (/** @type {any} */ u) => u.from.filter((/** @type {number} */ i) => mine.has(i)).length; return [...atlas.ahead.values()].filter(n).sort((a, b) => n(b) - n(a) || b.last - a.last || a.rank - b.rank)[0];
}

/* ---------- words ---------- */
const lineOf = (/** @type {any} */ p) => p?.keep || typeset(plain(p?.deck || ''));
const next = (/** @type {any} */ u, /** @type {any} */ atlas, said = 'Next') => (u ? `<a class="door yw-next" href="${esc(routeOf({ title: u.title, lens: store.settings.lens }))}"${kattr(u.kind)} ${u.from ? ` data-tip="${metOn(atlas, u)}"` : ''}><i aria-hidden="true"></i><small>${said}</small><span>${esc(clip(u.title, 34))}</span></a>` : '');
const act = (/** @type {string} */ what, /** @type {string} */ icon, /** @type {string} */ name) => `<button class="tool ib" type="button" data-yw="${what}"${tipAttrs(name)}>${ic(icon)}</button>`;
const trailOf = (/** @type {string | undefined} */ id) => store.trails.find((/** @type {any} */ t) => t.id === id);
const trailName = (/** @type {any[]} */ ps, most = 40) => `${esc(clip(ps[0].title, most))}${ps.length > 1 ? ` <i class="wo-to">to</i> ${esc(clip(ps.at(-1).title, most))}` : ''}`;
/** the subjects of a field worth saying: not one that is all of it */
const shown = (/** @type {import('./11-globe-world.js').Field} */ g) => g.subjects.filter(x => x.places.length < g.places.length);
function wordsHTML(/** @type {ReturnType<typeof fielded>} */ G) {
  const { atlas } = G, { places } = atlas, say = (/** @type {string} */ title, /** @type {string} */ sum, /** @type {string} */ acts) => `<h1 class="yw-t">${title}</h1><p class="yw-sum">${sum}</p><div class="yw-a">${acts}</div>`;
  if (ON.k === 'field') { const g = G.groups[ON.i], k = g.places.length; return say(esc(g.name), k ? `${s(k, 'topic')}${shown(g).length ? `<span class="yw-subs">${shown(g).slice(0, 4).map((x, n) => `<button type="button" data-sub="${n}">${esc(x.name)}<small>${x.places.length}</small></button>`).join('')}</span>` : ''}` : 'Nothing here yet', next(onward(G, ON.i), atlas, k ? 'Next' : 'Start with')); }
  if (ON.k === 'trail') { const t = trailOf(ON.id), ps = trailPages(t); return say(trailName(ps), `${s(ps.length, 'topic')}, ${esc(relTime(t.steps.at(-1)[1]))}`, `<button class="btn glow" type="button" data-yw="steps">Step by step</button>${reducedMotion() ? '' : act('again', 'play', 'Go along it again')}`); }
  if (ON.k === 'place') {
    const p = places[ON.i], pg = pageOf(p.pid);
    return say(esc(p.title), esc(clip(lineOf(pg), 150)), `<a class="btn glow" data-yw="open" href="${esc(routeOf(pg?.req || { title: p.title }))}">Open page</a>${places.length > 1 && !p.pair ? act('link', 'connect', 'Connect to another topic') : ''}<button class="tool ib save" type="button" data-yw="save" aria-pressed="${!!p.saved}"${tipAttrs(p.saved ? 'Saved. Click to unsave' : 'Save this page')}>${ic('star')}</button>`);
  }
  if (!places.length) return say('Your world', 'It’s dark until you read. Every page puts a light on it.', next(G.groups[0].first[0], atlas, 'Start with'));
  const met = meetings(atlas, { count: 1 })[0] || [...atlas.ahead.values()].sort((a, b) => b.last - a.last || a.rank - b.rank)[0];
  return say('Your world', worldSum(atlas), `${next(met, atlas)}${places.length > 3 && !reducedMotion() ? act('grow', 'play', 'Watch it grow') : ''}${act('image', 'image', 'Save a picture of it')}`);
}
const topic = (/** @type {any} */ p) => `<li><a href="${esc(routeOf(pageOf(p.pid)?.req || { title: p.title }))}"${kattr(p.kind)}>${esc(p.title)}</a>${p.saved ? `<span class="yw-star" aria-label="saved">${ic('star')}</span>` : ''}</li>`;
const trailRow = (/** @type {any} */ t) => { const ps = trailPages(t); return `<li><button class="wo-r wo-g" type="button" data-trail="${esc(t.id)}"><b>${trailName(ps)}</b><span>${s(ps.length, 'topic')}, ${esc(relTime(t.steps.at(-1)[1]))}</span></button></li>`; };
/** two topics nothing joins yet, another two each day @param {import('../shared/atlas.js').Atlas} atlas */
function apart(atlas) {
  const two = atlas.places.length > 3 ? unjoined(atlas, Math.floor(Date.now() / 864e5)) : null; if (!two) return ''; const [a, b] = two.map(i => atlas.places[i].title);
  return part('Nothing joins these yet', [`<li><button class="wo-r wo-g" type="button" data-join="${two.join()}"><b>${esc(clip(a, 40))} <i class="wo-to">and</i> ${esc(clip(b, 40))}</b><span>Write the page that does.</span></button></li>`]);
}
/** everything read, under the globe: by field, and inside one by the subjects enough of it shares */
function indexHTML(/** @type {ReturnType<typeof fielded>} */ { atlas, groups }) {
  const { places } = atlas; if (!places.length) return ''; const met = meetings(atlas, { count: 3 }), trails = store.trails.filter((/** @type {any} */ t) => trailPages(t).length > 1).slice(0, 3);
  const list = (/** @type {number[]} */ of) => `<ul>${[...of].sort((a, b) => places[a].title.localeCompare(places[b].title)).map(i => topic(places[i])).join('')}</ul>`;
  const field = (/** @type {typeof groups[0]} */ g, /** @type {number} */ k) => {
    if (!g.places.length) return ''; const shared = shown(g), rest = g.places.filter(i => !shared.some(x => x.places.includes(i)));
    return `<section><h3><button type="button" data-field="${k}" data-tip="See it on the globe">${esc(g.name)}</button></h3>${rest.length ? list(rest) : ''}${shared.map(x => `<h4>${esc(x.name)}</h4>${list(x.places)}`).join('')}</section>`;
  };
  return `<section class="yw-all"><header><h2>${places.length > 1 ? `All ${places.length} topics` : 'One topic so far'}</h2>${places.length > 11 ? `<label class="wo-find"><span class="sr">Find a topic</span>${ic('search')}<input id="ywFind" type="search" placeholder="Find a topic" autocomplete="off"></label>` : ''}</header>
<div class="yw-cols">${groups.map(field).join('')}</div><p class="yw-none" hidden></p>
<div class="yw-on">${part('Where your pages meet', met.map(u => aheadRow(u, metOn(atlas, u))))}${apart(atlas)}${part('Trails', trails.map(trailRow))}</div></section>`;
}

/* ================= the globe on screen ================= */
function stage(/** @type {ReturnType<typeof fielded>} */ G, /** @type {HTMLElement} */ root) {
  const host = /** @type {HTMLElement} */ ($('.yw-stage', root)), names = /** @type {HTMLElement} */ ($('.yw-names', root)), sheet = /** @type {HTMLCanvasElement} */ ($('.yw-ov', root)), ctx = /** @type {CanvasRenderingContext2D} */ (sheet.getContext('2d')), words = /** @type {HTMLElement} */ ($('.yw-words', root)), bar = /** @type {HTMLElement[]} */ ($$('.yw-row button', root));
  const gl = lights(), { atlas, groups, of } = G, { places, ahead } = atlas, still = reducedMotion() || !!gl?.soft, hue = (/** @type {number} */ i) => hueOf(places[i]?.kind); if (gl) host.prepend(gl.canvas);
  names.innerHTML = groups.map((g, i) => `<button class="yw-g" type="button" data-g="${i}" data-kind="${g.kind}"><b>${esc(g.name)}</b>${g.places.length > 1 ? `<span>${s(g.places.length, 'topic')}</span>` : ''}</button>`).join('') + places.map((p, i) => `<a class="yw-p" data-i="${i}" tabindex="-1" href="${esc(routeOf(pageOf(p.pid)?.req || { title: p.title }))}"${kattr(p.kind)}><i></i><span>${esc(p.title)}</span></a>`).join('') + '<p class="yw-say" aria-hidden="true"></p>';
  const els = /** @type {HTMLElement[]} */ ($$('.yw-p', names)), tags = /** @type {HTMLElement[]} */ ($$('.yw-g', names)), say = /** @type {HTMLElement} */ ($('.yw-say', names)), wide = (/** @type {HTMLElement} */ el) => /** @type {HTMLElement} */ (el.lastChild).offsetWidth;
  const S = { W: 0, H: 0, narrow: false, scroll: 0, still, atlas, groups, of, hue, on: () => ON }, look = globe(S);
  let D = 1, cam = /** @type {any} */ (null), widths = /** @type {number[]} */ ([]), hot = -1, hotG = -1, points = /** @type {Float32Array} */ (new Float32Array(0)), built = /** @type {boolean | null} */ (null);
  /** something to point at that isn't a page read: a ring, and its name */
  const ring = (/** @type {{ key: string, title: string, kind: string }} */ u, more = '') => { const el = document.createElement('a'); el.className = 'yw-p yw-u'; el.href = routeOf({ title: u.title, lens: store.settings.lens }); el.dataset.key = u.key; const k = kindOf(u.kind); if (k) el.dataset.kind = k; el.innerHTML = `<i></i><span>${esc(clip(u.title, 30))}${more}</span>`; names.append(el); return el; };
  /* where to start in a field that is dark */
  const seeds = look.seeds().map(o => { const el = ring(o.u); el.classList.add('yw-seed'); el.tabIndex = -1; el.dataset.side = 'r'; return { ...o, el, w: wide(el) }; });
  let alive = true, raf = 0, was = 0, fly = /** @type {any} */ (null), seen = true, upto = places.length, rise = /** @type {any} */ (null), gone = 0;
  /* which field and which place is lit, and was, and how far that has come */
  const lit = { on: [-1, 0, -1, 0], was: [-1, 0, -1, 0] };
  /** the topics not read yet, and those over the border, about the one chosen @type {{ u: any, el: HTMLElement, x: number, y: number, a: number }[]} */ let off = [];

  const size = () => {
    const w = host.clientWidth, h = host.clientHeight, d = Math.min(2, devicePixelRatio || 1); if (!w || !h || (w === S.W && h === S.H && d === D)) return; Object.assign(S, { W: w, H: h, narrow: w < 760 }); D = d;
    sheet.width = w * d; sheet.height = h * d; widths = els.map(wide); if (built !== S.narrow) { points = look.build(); built = S.narrow; } cam = look.view(ON, cam); fly = null; settle(); wake();
  };
  /* ---------- names, once what they name has come to rest ---------- */
  function settle() {
    const all = ON.k === 'all', must = (/** @type {number} */ i, /** @type {number} */ n) => (ON.k === 'place' ? ON.i === i : ON.k === 'trail' || (ON.k === 'field' && n < (S.narrow ? 6 : 14)));
    let list = look.named(ON, cam).map((i, n) => { const [x, y, a] = look.spot(i, cam), stay = els[i].classList.contains('on'); return { i, x, y, a, stay, w: widths[i], h: 20, must: must(i, n) }; }).filter(o => o.a > (o.stay ? .3 : .42) && o.x > 0 && o.x < S.W && o.y < S.H - 96 && (ON.k !== 'field' || of[o.i] === ON.i));
    if (all) list = list.sort((a, b) => Number(b.stay) - Number(a.stay)).slice(0, look.most(cam));
    const h = host.getBoundingClientRect(), r = words.getBoundingClientRect(), kept = [[r.left - h.left - 14, r.top - h.top - 6, r.right - h.left + 14, r.bottom - h.top + 6]];
    if (all) tags.forEach((el, g) => { const [x, y, a] = look.middle(g, cam); if (a > .3) { const w = /** @type {HTMLElement} */ (el.firstChild).offsetWidth - 14; kept.push([x - w / 2 - 4, y - 14, x + w / 2 + 4, y + (el.classList.contains('dark') || (S.H < 800 && cam.q > .5) ? 12 : 30)]); } });
    for (const o of seeds) { const [x, y, a] = look.seed(o, cam); if (a > .2) { const left = x + o.w + 40 > S.W; o.el.dataset.side = left ? 'l' : 'r'; kept.push(left ? [x - o.w - 18, y - 12, x + 8, y + 12] : [x - 8, y - 12, x + o.w + 18, y + 12]); } }
    if (bar.length) { const b = /** @type {HTMLElement} */ (bar[0].parentElement).getBoundingClientRect(); kept.push([b.left - h.left, b.top - h.top - 6, b.right - h.left, b.bottom - h.top]); }
    lay(kept, list); const at = seated(list, kept, [10, 66, S.W - 10, S.H - 14], 20); els.forEach((el, i) => { const side = at.get(i); el.classList.toggle('on', !!side); el.tabIndex = side ? 0 : -1; if (side) el.dataset.side = side; });
  }
  /* what the chosen page leads to, in the clear about it */
  function lay(/** @type {number[][]} */ kept, /** @type {{ x: number, y: number, w: number }[]} */ list) {
    off.forEach(o => o.el.remove()); off = []; if (ON.k !== 'place') return; const me = ON.i, [cx, cy] = look.spot(me, cam);
    /* and the read ones in other fields that it is tied to, to go over to */
    const across = atlas.ties.filter(t => (t.a === me || t.b === me) && (t.link || t.went) && of[t.a] !== of[t.b]).sort((a, b) => b.w - a.w).slice(0, S.narrow ? 2 : 3).map(t => { const go = t.a === me ? t.b : t.a; return { key: places[go].key, title: places[go].title, kind: places[go].kind, go }; });
    const taken = [...kept, [cx - 70, cy - 24, cx + 90, cy + 24], ...list.map(o => [o.x - 8, o.y - 13, o.x + o.w + 18, o.y + 13]), ...groups[of[me]].places.map(i => look.spot(i, cam)).map(([x, y]) => [x - 16, y - 12, x + 16, y + 12])];
    /* and clear of the roads to what it is tied to */
    for (const w of groups[of[me]].ways) if (w.a === me || w.b === me) { const [x, y] = look.spot(w.a === me ? w.b : w.a, cam); for (let t = .15; t < 1; t += .1) { const a = cx + (x - cx) * t, b = cy + (y - cy) * t; taken.push([a - 13, b - 9, a + 13, b + 9]); } }
    for (const u of /** @type {any[]} */ ([...across, ...leads(atlas, me).slice(0, S.narrow ? 4 : 6)])) {
      const el = ring(u, u.go == null ? '' : `<small>${esc(groups[of[u.go]].name)}</small>`), w = wide(el); if (u.go != null) { el.dataset.go = u.go; el.classList.add('yw-x'); el.href = routeOf(pageOf(places[u.go].pid)?.req || { title: u.title }); }
      let spot = null; for (let n = 5; n < 700 && !spot; n++) { const a = n * 2.399963 + .6, r = (S.narrow ? 15 : 27) * Math.sqrt(n), x = cx + Math.cos(a) * r * (S.narrow ? 1 : 1.75), y = cy + Math.sin(a) * r * .95, left = x < cx, b = left ? [x - w - 20, y - 15, x + 12, y + 15] : [x - 12, y - 15, x + w + 20, y + 15]; if (b[0] < 14 || b[2] > S.W - 14 || b[1] < 70 || b[3] > S.H - 92 || !look.ground(x, y, cam) || taken.some(t => over(t, b))) continue; spot = { x, y, left }; taken.push(b); }
      if (!spot) { el.remove(); continue; } el.dataset.side = spot.left ? 'l' : 'r'; el.style.transform = `translate(${spot.x}px,${spot.y}px)`; void el.offsetWidth; el.classList.add('on'); off.push({ u, el, x: spot.x, y: spot.y, a: 0 });
    }
  }
  function aim(/** @type {number} */ g, /** @type {number} */ p) { if (lit.on[0] === g && lit.on[2] === p) return; lit.was = [...lit.on]; lit.on = [g, g < 0 ? 0 : lit.was[0] === g ? lit.was[1] : 0, p, 0]; if (lit.was[0] === g) lit.was[1] = 0; wake(); }
  const focus = () => { const p = hot >= 0 ? hot : ON.k === 'place' ? ON.i : -1; aim(hotG >= 0 ? hotG : ON.k === 'field' ? ON.i : ON.k === 'place' ? of[ON.i] : ON.k === 'all' && p >= 0 ? of[p] : -1, p); };
  function wake() { if (!raf && alive) raf = requestAnimationFrame(frame); }
  let settled = 0, front = -1, back = -1;
  function frame(/** @type {number} */ now) {
    raf = 0; if (!alive || !S.W) return; if (!seen || document.hidden) { was = 0; return; } const dt = Math.min(50, was ? now - was : 16); let busy = false;
    if (fly) { fly.t0 ||= now; const t = Math.min(1, (now - fly.t0) / fly.ms), e = ease(t), c = /** @type {any} */ ({}); for (const k of Object.keys(fly.to)) c[k] = fly.from[k] + (fly.to[k] - fly.from[k]) * e; cam = look.along(c, fly, e); if (t >= 1) { cam = { ...fly.to }; fly = null; settle(); } busy = true; }
    else {
      /* along a trail, it comes round to each stop as the line gets there, and at the end to the middle of it all */
      const stops = ON.k === 'trail' ? ON.stops || [] : [], last = stops.length - 1; if (last > 0 && gone < last) { gone = still ? last : Math.min(last, gone + dt / Math.max(520, Math.min(1500, 9000 / last))); busy = true; }
      const to = !stops.length || hold || dragged ? null : gone < last ? look.at()[stops[Math.min(last, Math.ceil(gone))]][0] : look.amid(stops);
      if (look.drift(cam, dt, hot >= 0 || hotG >= 0, !!hold?.moved, to)) { busy = true; if (look.rush) { els.forEach(x => x.classList.remove('on')); settled = now - 620; } else if (now - settled > (gone < last ? 260 : 800)) { settled = now; settle(); } }
    }
    const k = still ? 1 : 1 - Math.exp(-dt / 140); for (const [a, n, to] of /** @type {[number[], number, number][]} */ ([[lit.on, 1, lit.on[0] < 0 ? 0 : 1], [lit.on, 3, lit.on[2] < 0 ? 0 : 1], [lit.was, 1, 0], [lit.was, 3, 0]])) { const d = to - a[n]; if (Math.abs(d) < .004) a[n] = to; else { a[n] += d * k; busy = true; } }
    if (rise) { rise.at += dt; const n = rise.from + Math.max(0, rise.at - 300) / rise.each; upto = Math.min(places.length, n); rise.tell?.(Math.min(places.length, Math.floor(n) + 1)); if (n >= places.length) { rise.tell?.(0); rise = null; settled = now; settle(); } busy = true; }
    for (const o of off) if (o.a < 1) { o.a = Math.min(1, o.a + dt / 420); busy = true; }
    draw(); was = busy ? now : 0; if (busy) wake();
  }
  function draw() {
    const { W, H } = S; gl?.draw({ W, H, D, points, upto, lit, parts: look.parts(cam, lit) }); ctx.setTransform(D, 0, 0, D, 0, 0); ctx.clearRect(0, 0, W, H); look.lines(ctx, cam, gone, !gl);
    if (off.length) { const [x, y] = look.spot(ON.i, cam); ctx.lineWidth = 1; ctx.setLineDash([1, 5]); ctx.lineCap = 'round'; for (const o of off) { ctx.globalAlpha = o.a * (o.el.matches(':hover,:focus-visible') ? .9 : .34); ctx.strokeStyle = hueOf(o.u.kind); ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo((x + o.x) / 2, (y + o.y) / 2 - Math.abs(x - o.x) * .08, x + (o.x - x) * o.a, y + (o.y - y) * o.a); ctx.stroke(); } ctx.setLineDash([]); ctx.globalAlpha = 1; }
    /* the words draw in as it is drawn back, and the row of fields says which one is before you */
    const q = Math.round(cam.q * 200) / 200, g = ON.k === 'field' ? ON.i : ON.k === 'place' ? of[ON.i] : ON.k === 'trail' ? -1 : look.front(cam); if (q !== back) { back = q; root.style.setProperty('--q', String(q)); }
    if (g !== front) { front = g; bar.forEach((b, k) => b.setAttribute('aria-current', String(k === g))); const b = bar[g], row = b?.parentElement; if (row && row.scrollWidth > row.clientWidth) row.scrollTo({ left: b.offsetLeft - (row.clientWidth - b.offsetWidth) / 2, behavior: still ? 'auto' : 'smooth' }); }
    for (const o of seeds) { const [x, y, a] = look.seed(o, cam); put(o.el, x, y, a); o.el.classList.toggle('on', a > .2); }
    places.forEach((_, i) => { const [x, y, a, big = 1] = look.spot(i, cam), v = i < upto ? a : 0; put(els[i], x, y, v < .04 ? 0 : v, big); });
    tags.forEach((el, g) => { const [x, y, a] = look.middle(g, cam), dark = !groups[g].places.some(i => i < upto); el.classList.toggle('dark', dark); bar[g]?.classList.toggle('dark', dark); put(el, x, y, a); });
  }
  const PUT = new WeakMap(); function put(/** @type {HTMLElement} */ el, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ a, big = 1) { const k = `${x.toFixed(1)}px,${y.toFixed(1)}px`, o = PUT.get(el) || {}, v = a.toFixed(2); if (o.k !== k) el.style.transform = `translate(${k})`; if (o.v !== v) { el.style.opacity = v; el.style.visibility = a > 0 ? '' : 'hidden'; } if (o.b !== big) el.style.setProperty('--big', String(big)); PUT.set(el, { k, v, b: big }); }

  /* ---------- pointing: what is pointed at says its one line ---------- */
  let telling = 0; const hush = () => { clearTimeout(telling); say.classList.remove('on'); };
  function tell(/** @type {HTMLElement} */ el) {
    hush(); if (S.narrow) return; const i = el.dataset.i, key = el.dataset.key || '', u = ahead.get(key) || seeds.find(o => o.u.key === key)?.u, line = u && el.dataset.go == null ? typeset(u.hook || '') : lineOf(pageOf(places[+(el.dataset.go || i || -1)]?.pid)); if (!line || (i != null && ON.k === 'place' && +i === ON.i)) return;
    telling = window.setTimeout(() => { say.textContent = clip(line, 130); const r = /** @type {HTMLElement} */ (el.lastChild).getBoundingClientRect(), h = host.getBoundingClientRect(), left = el.dataset.side === 'l', w = say.offsetWidth, x = Math.max(12, Math.min(S.W - w - 12, left ? r.right - h.left - w : r.left - h.left)), y = r.bottom - h.top + 4, up = y + say.offsetHeight > S.H - 16; say.style.textAlign = left ? 'right' : 'left'; say.style.transform = `translate(${x}px,${up ? r.top - h.top - say.offsetHeight - 4 : y}px)`; say.classList.add('on'); }, 130);
  }
  const at = (/** @type {number} */ i, /** @type {number} */ g) => { if (i !== hot || g !== hotG) { hot = i; hotG = g; focus(); } wake(); };
  /** a subject's topics, alone, while it is pointed at, or until it is pressed again */
  let kept = -1; const pick = (/** @type {number} */ n) => { const l = ON.k === 'field' && n >= 0 ? shown(groups[ON.i])[n]?.places || [] : []; names.classList.toggle('sub', !!l.length); els.forEach((x, i) => x.classList.toggle('pk', l.includes(i))); $$('.yw-subs button', root).forEach((/** @type {HTMLElement} */ b, k) => b.setAttribute('aria-pressed', String(k === n))); };
  const pointed = (/** @type {Event} */ e) => { const sub = /** @type {HTMLElement | null} */ (/** @type {HTMLElement} */ (e.target).closest?.('[data-sub]')); pick(sub ? +(sub.dataset.sub || 0) : kept); const el = /** @type {HTMLElement | null} */ (/** @type {HTMLElement} */ (e.target).closest?.('.yw-p,.yw-g')); els.forEach(x => x.classList.toggle('hot', x === el)); if (el?.classList.contains('yw-p')) tell(el); else hush(); at(+(el?.dataset.i ?? -1), +(el?.dataset.g ?? -1)); };
  host.addEventListener('pointerover', pointed); host.addEventListener('focusin', pointed); host.addEventListener('pointerleave', () => { els.forEach(x => x.classList.remove('hot')); hush(); at(-1, -1); pick(kept); });
  /* ---------- dragged, or swiped, it turns; two fingers spread or drawn together go down to it or back ---------- */
  let hold = /** @type {any} */ (null), dragged = false, swallow = 0, wheel = 0, wheelAt = 0, spread = 0; const fingers = /** @type {Map<number, number[]>} */ (new Map());
  host.addEventListener('pointerdown', e => { if (e.button || /** @type {HTMLElement} */ (e.target).closest('a,button')) return; fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size > 1) { hold = null; return; } hold = { x: e.clientX, y: e.clientY, cam: { ...cam }, moved: false, lx: e.clientX, lt: performance.now(), sp: 0 }; });
  function move(/** @type {PointerEvent} */ e) {
    if (fingers.has(e.pointerId)) { fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size === 2) { const [a, b] = [...fingers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (!spread) spread = d; else if (spread > 0 && (d / spread > 1.3 || d / spread < .75)) { zoom(d > spread ? 1 : -1, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); spread = -1; swallow = performance.now(); } return; } }
    if (!hold) return; const dx = e.clientX - hold.x, dy = e.clientY - hold.y; if (!hold.moved && (e.pointerType === 'mouse' ? Math.hypot(dx, dy) : Math.abs(dx)) < 6) return; if (!hold.moved) { hold.moved = dragged = true; host.classList.add('held'); hush(); } fly = null; els.forEach(x => x.classList.remove('on'));
    const now = performance.now(), dt = now - hold.lt; if (dt > 0) { hold.sp = hold.sp * .6 + (e.clientX - hold.lx) / Math.max(4, dt) * .4; hold.lx = e.clientX; hold.lt = now; } look.pull(cam, hold.cam, dx, dy, hold.sp); wake();
  }
  function drop(/** @type {PointerEvent} */ e) { fingers.delete(e.pointerId); if (!fingers.size) spread = 0; const h = hold; hold = null; host.classList.remove('held'); if (!h?.moved) return; swallow = performance.now(); if (performance.now() - h.lt > 90) look.turnBy(cam, 0); if (mostly(ON)) { settled = 0; wake(); } else turn('field', look.rest(cam)); }
  addEventListener('pointermove', move); addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
  /** closer to what is under a point, or further off */
  function zoom(/** @type {number} */ d, /** @type {number} */ x, /** @type {number} */ y) {
    const r = host.getBoundingClientRect(); x -= r.left; y -= r.top; if (d < 0) { if (ON.k !== 'all') stepBack(); else if (S.scroll < .5) drawBack(true); return; }
    if (mostly(ON)) { const g = look.under(x, y, cam); turn('field', g < 0 ? look.front(cam) : g); } else if (ON.k === 'field' && groups[ON.i].places.length) turn('place', [...groups[ON.i].places].map(i => { const [a, b] = look.spot(i, cam); return { i, d: Math.hypot(a - x, b - y) }; }).sort((a, b) => a.d - b.d)[0].i);
  }
  /* how far the page is scrolled is how far back you stand, and to scroll is to come out of what was chosen */
  let left = 0, coming = 0; const reach = () => Math.max(1, /** @type {HTMLElement} */ (host.parentElement).offsetHeight - host.offsetHeight), scrolled = () => { S.scroll = Math.max(0, Math.min(1, scrollY / (reach() * .8))); if (ON.k !== 'all' && performance.now() > coming && Math.abs(scrollY - left) > 30) turn('all'); inside(); wake(); };
  /* no line under the top bar while the planet is what is there */
  const inside = () => document.body.classList.toggle('yw-in', scrollY < reach() + S.H * .4);
  const drawBack = (/** @type {boolean} */ out) => scrollTo({ top: out ? reach() : 0, behavior: still ? 'auto' : 'smooth' });
  addEventListener('scroll', scrolled, { passive: true }); S.scroll = Math.max(0, Math.min(1, scrollY / (reach() * .8))); inside();
  host.addEventListener('wheel', e => {
    const now = performance.now(); if (e.ctrlKey) { e.preventDefault(); if (now < wheelAt) return; wheel -= e.deltaY; if (Math.abs(wheel) > 14) { zoom(wheel > 0 ? 1 : -1, e.clientX, e.clientY); wheel = 0; wheelAt = now + 900; } return; }
    if (Math.abs(e.deltaX) < Math.abs(e.deltaY) * 1.2) return; e.preventDefault(); if (mostly(ON)) { if (!fly) { dragged = true; look.turnBy(cam, e.deltaX); wake(); } return; }
    if (now < wheelAt) return; wheel += e.deltaX; if (Math.abs(wheel) > 60) { step(wheel > 0 ? 1 : -1); wheel = 0; wheelAt = now + 700; }
  }, { passive: false });

  /* ---------- going from one to another ---------- */
  function go(/** @type {On} */ on, { instant = false } = {}) {
    left = scrollY; dragged = false; gone = 0; kept = -1; pick(-1); /* a trail is seen from afar, and past the planet, on the way to the list, it is brought back whole */ if (on.k === 'trail' || (on.k !== 'all' && scrollY > reach())) { left = reach(); coming = performance.now() + 1400; drawBack(true); if (on.k === 'trail' && (still || instant)) { S.scroll = 1; } }
    els.forEach((x, i) => { x.classList.remove('on', 'hot'); x.classList.toggle('chosen', on.k === 'place' && on.i === i); }); { const old = off; off = []; old.forEach(o => o.el.classList.remove('on')); setTimeout(() => old.forEach(o => o.el.remove()), still ? 0 : 320); } hush(); hot = hotG = -1; focus();
    const to = look.view(on, cam); if (instant || still || !cam) { cam = to; fly = null; if (on.k === 'trail') gone = still ? 1e3 : 0; settle(); } else if (mostly(on) && cam.f === 0) { /* it is on its way there as it is */ fly = null; settle(); } else fly = { from: { ...cam }, to, t0: 0, ms: look.ms(cam, to) }; wake();
  }
  const step = (/** @type {number} */ d) => turn('field', mostly(ON) ? look.front(cam) : by(ON.k === 'field' ? ON.i : of[ON.i], d)), by = (/** @type {number} */ g, /** @type {number} */ d) => (g + d + groups.length) % groups.length;
  const ro = new ResizeObserver(size); ro.observe(host); const io = new IntersectionObserver(es => { seen = es[es.length - 1].isIntersecting; if (seen) wake(); }); io.observe(host); size();
  return {
    S, go, step, by, draw, keep: (/** @type {number} */ n) => { kept = kept === n ? -1 : n; pick(kept); }, drawBack, seeds, get cam() { return cam; }, under: (/** @type {number} */ x, /** @type {number} */ y) => { const r = host.getBoundingClientRect(); return look.under(x - r.left, y - r.top, cam); }, get swallowed() { return performance.now() - swallow < 60; },
    /** its lights come on in the order they were read, or wait to */
    grow(/** @type {number} */ from, /** @type {(n: number) => void} */ tell, hold = false) { if (still || !places.length) return; settled = performance.now() + 60000; els.forEach(x => x.classList.remove('on')); upto = from; if (hold) { wake(); return; } rise = { at: 0, from, each: Math.max(70, Math.min(420, 6500 / places.length)), tell }; wake(); },
    leave() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); hush(); removeEventListener('pointermove', move); removeEventListener('pointerup', drop); removeEventListener('pointercancel', drop); removeEventListener('scroll', scrolled); document.body.classList.remove('yw-in'); },
  };
}

/* ================= the page ================= */
function turn(/** @type {On['k']} */ k, i = -1, { instant = false, id = '' } = {}) {
  const root = $('.yw'), w = $('.yw-words'); if (!root || !w || !LIVE) return; const { G } = LIVE, { at } = G.atlas;
  ON = { k, i }; if (k === 'trail') { const stops = [...new Set(trailPages(trailOf(id)).map((/** @type {any} */ p) => at.get(placeKeyOf(p))).filter((/** @type {any} */ n) => n != null))]; if (stops.length) ON = { k, i: -1, id, stops: /** @type {number[]} */ (stops) }; else ON = { k: 'all', i: -1 }; }
  root.setAttribute('data-on', ON.k); w.innerHTML = wordsHTML(G); w.classList.remove('come'); if (!instant) { void w.offsetWidth; w.classList.add('come'); announce($('.yw-t')?.textContent || ''); }
  LIVE.go(ON, { instant }); keepAddress();
}
/* the address says what is chosen, so Back from a page, or a reload, comes back to it */
function keepAddress() {
  const qs = new URLSearchParams(); if (LIVE && ON.k === 'place') qs.set('at', slugOf(LIVE.G.atlas.places[ON.i].title)); else if (LIVE && ON.k === 'field') qs.set('field', slugOf(LIVE.G.groups[ON.i].name)); else if (ON.k === 'trail') qs.set('trail', ON.id || '');
  const url = `/world${qs.size ? `?${qs}` : ''}`; if (location.pathname + location.search !== url) history.replaceState(history.state, '', url);
}
let HEARD = false;
/** @param {{ all?: boolean, hold?: boolean }} [o] all: every light comes on, not only the new. hold: they wait, as this is shown again in a moment */
export function showGlobe({ all = false, hold = false } = {}) {
  if (!HEARD) { HEARD = true; document.head.insertAdjacentHTML('beforeend', `<style id="ywCss">${STYLES}</style>`); listen(); }
  const seen = store.settings.worldSeen || 0, G = fielded(atlasNow()), { places } = G.atlas, qs = new URLSearchParams(location.search); leaveGlobe();
  $('#view').innerHTML = `<section class="yw" data-on="all"><div class="yw-well"><div class="yw-stage"><canvas class="yw-ov" aria-hidden="true"></canvas><div class="yw-names"></div><div class="yw-words"></div><nav class="yw-row" aria-label="Fields">${G.groups.map((g, i) => `<button type="button" data-field="${i}">${esc(g.name)}${g.places.length ? `<small>${g.places.length}</small>` : ''}</button>`).join('')}</nav>${places.length ? '<button class="yw-cue" type="button" data-yw="down" aria-label="Everything you’ve read"><svg viewBox="0 0 26 10" aria-hidden="true"><path d="M1 1l12 7L25 1"/></svg></button>' : ''}</div></div>${indexHTML(G)}</section>`;
  LIVE = Object.assign(stage(G, /** @type {HTMLElement} */ ($('.yw'))), { G }); const one = (/** @type {string | null} */ word, /** @type {string[]} */ names) => (word ? names.findIndex(t => slugOf(t) === word) : -1), i = one(qs.get('at'), places.map(p => p.title)), g = one(qs.get('field'), G.groups.map(x => x.name)), trail = trailOf(qs.get('trail') || '');
  if (i >= 0) turn('place', i, { instant: true }); else if (g >= 0) turn('field', g, { instant: true }); else if (trail) turn('trail', -1, { id: trail.id, instant: true });
  else { turn('all', -1, { instant: true }); /* what is new since you last looked comes on, and the first time, all of it */ const from = all ? 0 : places.findIndex(p => p.first > seen); if (from >= 0) LIVE.grow(from, () => {}, hold); }
  if (!hold) { store.settings.worldSeen = Date.now(); save(); }
}
export function leaveGlobe() { LIVE?.leave(); LIVE = null; }
export const titleNow = () => (LIVE && ON.k === 'place' ? $('.yw-t') : null);
export function stepBack() { if (!LIVE || ON.k === 'all') return false; if (ON.k === 'place') { const g = LIVE.S.of[ON.i]; if (LIVE.G.groups[g].places.length > 1) turn('field', g); else turn('all'); } else turn('all'); return true; }

/* one set of listeners for the visit, which do nothing while there is no globe */
function listen() {
  document.addEventListener('click', e => {
    const t = /** @type {HTMLElement} */ (e.target); if (!LIVE || !t.closest('.yw') || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return; const live = LIVE, { places, ahead } = live.G.atlas;
    const stop = () => { e.preventDefault(); e.stopPropagation(); }, on = (/** @type {string} */ sel) => /** @type {HTMLElement | null} */ (t.closest(sel)), num = (/** @type {string | undefined} */ v) => +(v || 0); if (live.swallowed) { stop(); return; }
    const f = on('[data-field],.yw-g'), p = on('.yw-p[data-i]'), u = on('.yw-u'), join = on('[data-join]'), trail = on('[data-trail]'), sub = on('[data-sub]'), b = on('[data-yw]');
    if (f) { stop(); const i = num(f.dataset.field ?? f.dataset.g); if (ON.k === 'field' && ON.i === i && f.closest('.yw-row')) stepBack(); else turn('field', i); }
    else if (p) { stop(); const i = num(p.dataset.i); if (ON.k === 'place' && ON.i === i) open(i); else turn('place', i); }
    else if (u?.dataset.go) { stop(); turn('place', num(u.dataset.go)); }
    else if (u) { stop(); const x = ahead.get(u.dataset.key || '') || live.seeds.find(o => o.u.key === u.dataset.key)?.u; if (x) openTopic(x.title, { via: 'world', src: canVT() ? u.lastChild : null, hint: { gloss: x.hook, kind: x.kind } }); }
    else if (join) { stop(); const [x, y] = (join.dataset.join || '').split(',').map(i => places[+i].title); openTopic(`${x} and ${y}`, { via: 'connect', bridge: [x, y] }); }
    else if (trail) { stop(); turn('trail', -1, { id: trail.dataset.trail }); }
    else if (sub) { stop(); live.keep(num(sub.dataset.sub)); }
    else if (b) { stop(); act_(b.dataset.yw || '', live, places[ON.i]); }
    else if (t.closest('.yw-stage') && !t.closest('a,button') && !stepBack()) { const g = live.under(e.clientX, e.clientY); if (g >= 0) turn('field', g); }
  }, true);
  document.addEventListener('dblclick', e => { const p = /** @type {HTMLElement | null} */ (/** @type {HTMLElement} */ (e.target).closest?.('.yw-p[data-i]')); if (LIVE && p) open(+(p.dataset.i || 0)); });
  document.addEventListener('keydown', e => { if (!LIVE || VIEW !== 'world' || document.querySelector('dialog[open]') || e.metaKey || e.ctrlKey || e.altKey || /** @type {HTMLElement} */ (e.target).matches?.('input,textarea')) return; if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); LIVE.step(e.key === 'ArrowRight' ? 1 : -1); } }, true);
  document.addEventListener('input', e => {
    const box = /** @type {HTMLInputElement} */ (e.target); if (box.id !== 'ywFind') return; const q = box.value.trim().toLowerCase(); let any = false;
    for (const sec of $$('.yw-cols section')) { let n = 0; for (const ul of $$('ul', sec)) { let k = 0; for (const li of $$('li', ul)) { li.hidden = !!q && !(li.textContent || '').toLowerCase().includes(q); if (!li.hidden) k++; } ul.hidden = !k; if (ul.previousElementSibling?.tagName === 'H4') /** @type {HTMLElement} */ (ul.previousElementSibling).hidden = !k; n += k; } sec.hidden = !n; any ||= n > 0; }
    const none = $('.yw-none'); none.hidden = any; none.textContent = `Nothing you’ve read matches “${box.value.trim()}”.`;
  });
  document.addEventListener('keydown', e => { if (/** @type {HTMLElement} */ (e.target).id !== 'ywFind' || e.key !== 'Enter' || !LIVE) return; const a = /** @type {HTMLElement | undefined} */ ($$('.yw-cols li:not([hidden]) a')[0]), i = a ? LIVE.G.atlas.places.findIndex(p => p.title === a.textContent) : -1; if (i >= 0) { e.preventDefault(); /** @type {HTMLElement} */ (e.target).blur(); turn('place', i); } });
}
/** what a button in the words, or beside the globe, does */
function act_(/** @type {string} */ what, /** @type {NonNullable<typeof LIVE>} */ live, /** @type {any} */ place) {
  const page = place && pageOf(place.pid);
  if (what === 'open') open(ON.i);
  else if (what === 'save' && page) { toggleSave(page); place.saved = page.saved; $('.yw-words').innerHTML = wordsHTML(live.G); }
  else if (what === 'link' && page) bridgeSheet(page);
  else if (what === 'down') { if (live.S.scroll < .5) live.drawBack(true); else $('.yw-all')?.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth' }); }
  else if (what === 'grow') { const sum = $('.yw-sum'), was = sum.textContent; live.grow(0, n => { if (sum.isConnected) sum.textContent = n ? s(n, 'topic') : was; }); }
  else if (what === 'steps') trailSheet(trailOf(ON.id));
  else if (what === 'again') live.go(ON);
  else if (what === 'image') { const made = picture(live.G.atlas, { yaw: live.cam.yaw, title: 'My world', sub: worldSum(live.G.atlas) }); /* it was made with the same light */ live.draw(); made.then(blob => { if (blob) saveFile('my-dorkhub-world.png', blob); else toast('This browser couldn’t make the picture.'); }); }
}
const open = (/** @type {number} */ i) => { const p = LIVE?.G.atlas.places[i]; if (p) openAt(`p:${p.pid}`, $('.yw-t')); };
