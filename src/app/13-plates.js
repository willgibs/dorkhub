/* ================= the drawings five topics' pages open with =================
   Loaded only on those pages (13-landing.js mountPlate): the drawings (src/shared/drawings.js), their styles, and what makes
   them move and answer the pointer. What it needs of the page is handed to it, so it shares no code with the rest and stays one
   small file. */
import { DRAWINGS } from '../shared/drawings.js';
import STYLES from '../plates.css';
import { BAR, FOLD, barField, filings, foldHand, foldLight, foldView } from '../shared/plates.js';

/** @param {string} s @param {any} r */
const $ = (s, r) => r.querySelector(s);
/** @type {() => boolean} */ let isDark = () => false;
/** @type {() => boolean} */ let still = () => false;
/* a drawing tells its story once a visit */
const PLAYED = new Set();
const FX_PLAY = new WeakMap(); /** @type {(() => void)[]} */ const FX_STOP = [];
/**
 * @param {HTMLElement} el the plate, in the page's head @param {string} topic
 * @param {{ dark: () => boolean, still: () => boolean }} page
 * @returns {() => void} stops it, when the page is left
 */
export function drawPlate(el, topic, page) {
  isDark = page.dark; still = page.still;
  /* the first one brings the styles of all five, after the page's own */
  if (!$('#plateCss', document)) document.body.insertAdjacentHTML('beforeend', `<style id="plateCss">${STYLES}</style>`);
  const { art, fx } = DRAWINGS[topic], play = !still() && !PLAYED.has(topic);
  el.classList.add(play ? 'armed' : 'seen'); el.innerHTML = `<div class="wc-art">${art()}</div>`;
  if (fx === 'origami') origamiFx(el); else if (fx === 'magnets') magnetsFx(el);
  if ($('[data-read]', el)) readoutFx(el);
  if (play) setTimeout(() => { if (!el.isConnected) return; el.classList.add('seen'); PLAYED.add(topic); const n = $('[data-fx="odometer"]', el); if (n) odometer(n); FX_PLAY.get(el)?.(); }, 450);
  return () => FX_STOP.splice(0).forEach(f => f());
}
/* a drawing answers the pointer: whatever part carries a reading (data-read) is named in a small label beside the
   pointer. The card's link lies over the drawing, so the parts are found by position rather than by events of their
   own; touch has no pointer to follow, so the drawings say what they must without it */
function readoutFx(card) {
  if (card.dataset.reads) return; card.dataset.reads = '1';
  const out = document.createElement('p'); out.className = 'wc-read'; out.setAttribute('aria-hidden', 'true'); card.appendChild(out);
  let on = null;
  const show = (hit, x, y) => {
    if (hit !== on) { if (on) on.classList.remove('on'); on = hit; if (on) { on.classList.add('on'); out.textContent = on.dataset.read; } card.classList.toggle('reading', !!on); }
    if (!on) return;
    const r = card.getBoundingClientRect(), w = out.offsetWidth, h = out.offsetHeight;
    const left = Math.min(Math.max(8, x - r.left + 14), r.width - w - 8), top = y - r.top + 18 + h > r.height - 8 ? y - r.top - h - 12 : y - r.top + 18;
    out.style.transform = `translate(${Math.round(left)}px,${Math.round(top)}px)`;
  };
  card.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; show(/** @type {HTMLElement[]} */ (document.elementsFromPoint(e.clientX, e.clientY)).find(el => el.dataset && el.dataset.read && card.contains(el)) || null, e.clientX, e.clientY); });
  card.addEventListener('pointerleave', () => show(null, 0, 0));
}
/* Origami: the sheet moves as Miura's fold does, in one motion. Waiting its turn, it lies folded to a packet; on its
   turn it pulls open to rest; after that the pointer, or a thumb dragged across the card, takes its free corner along
   the way that corner goes, from packet to open sheet, and the whole sheet follows; let go, it settles back to rest.
   With the keyboard its corner is a slider: the arrows pull, and moving on lets go. Drawn on a canvas: the light on
   its four kinds of face is worked out for the fold as it stands (foldLight) and laid on every face of that kind */
function origamiFx(card) {
  const cv = $('.fd-cv', card), slide = $('.fd-pull', card); if (!cv || !slide || cv.dataset.wired) return; cv.dataset.wired = '1';
  const ctx = cv.getContext('2d'), N = 20, lit = document.createElement('canvas'), low = document.createElement('canvas'); lit.width = N * 4; lit.height = N; const sx = low.getContext('2d'), lx = lit.getContext('2d'), px = lx.createImageData(N * 4, N);
  let th = card.classList.contains('armed') && !card.classList.contains('seen') ? FOLD.shut : FOLD.rest, aim = th, raf = 0, tween = null, drag = null, from = null, dragged = 0;
  let v = /** @type {'w' | 'n'} */ ('w'), k = 1, ox = 0, oy = 0, d = 1, way = [], dark = false, ink = '', table = '';
  const size = () => {
    const r = card.getBoundingClientRect(), st = getComputedStyle(card); if (!r.width) return; dark = isDark(); ink = st.getPropertyValue('--ink'); table = st.getPropertyValue('--fd-table');
    v = $('.vz-n', card).getClientRects().length ? 'n' : 'w'; way = []; const C = FOLD.cams[v];
    d = Math.min(3, devicePixelRatio || 1); cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); low.width = Math.ceil(r.width); low.height = Math.ceil(r.height);
    k = Math.min(r.width / C.W, r.height / C.H); ox = (r.width - C.W * k) / 2; oy = (r.height - C.H * k) / 2; draw();
  };
  const trace = (c, pts, close) => { pts.forEach(([x, y], i) => { if (i) c.lineTo(x, y); else c.moveTo(x, y); }); if (close) c.closePath(); };
  const draw = () => {
    const faces = foldView(th, v), light = foldLight(th, N);
    /* paper takes the window's light and the room's: by day a bright room, at night a lamp and little else */
    const sun = dark ? [1, .95, .86] : [.78, .765, .74], back = [1, .95, .87], room = dark ? [.07, .075, .1] : [.42, .43, .46], tone = [0, 1, 2].map(c => e => 255 * Math.sqrt(Math.min(1, (light[e] + light[e + 1] * back[c]) * sun[c] + (light[e + 2] * .6 + .4) * room[c])));
    const mean = [0, 1, 2, 3].map(() => [0, 0, 0]);
    for (let o = 0; o < 4; o++) for (let b = 0; b < N; b++) for (let a = 0; a < N; a++) { const e = (o * N * N + b * N + a) * 3, q = (b * N * 4 + o * N + a) * 4; for (let c = 0; c < 3; c++) { const t = tone[c](e); px.data[q + c] = t; mean[o][c] += t / N / N; } px.data[q + 3] = 255; }
    lx.putImageData(px, 0, 0);
    /* its shadow on the table, every face's, sharp near the paper and soft further off: cast from well off the canvas, and
       at fewer points than the paper, since it is soft */
    sx.setTransform(1, 0, 0, 1, 0, 0); sx.clearRect(0, 0, low.width, low.height); sx.setTransform(k, 0, 0, k, ox - 4000, oy); sx.shadowOffsetX = 4000; sx.beginPath();
    /* all wound one way, so where two overlap they add up instead of cancelling out */
    for (const { shade: [A, B, E, F] } of faces) trace(sx, (B[0] - A[0]) * (F[1] - A[1]) > (B[1] - A[1]) * (F[0] - A[0]) ? [A, B, E, F] : [F, E, B, A], true);
    for (const [blur, shade] of dark ? [[3, 'rgba(0,0,0,.6)'], [14, 'rgba(0,0,0,.6)']] : [[2, 'rgba(58,64,88,.2)'], [12, 'rgba(58,64,88,.26)']]) { sx.shadowColor = String(shade); sx.shadowBlur = Number(blur) * k; sx.fill(); }
    const base = () => ctx.setTransform(d * k, 0, 0, d * k, d * ox, d * oy);
    ctx.setTransform(d, 0, 0, d, 0, 0); ctx.clearRect(0, 0, low.width, low.height); ctx.drawImage(low, 0, 0); base(); ctx.lineJoin = ctx.lineCap = 'round';
    /* a crease is a little round, so along a ridge some of it always faces the window */
    const crease = `rgb(${[0, 1, 2].map(c => Math.round(255 * Math.sqrt(Math.min(1, FOLD.light[2] * 1.3 * sun[c] + room[c]))))})`;
    for (const { o, q } of faces) {
      /* the face in its own tone first, a hair wider, so no table shows between two faces; then its light */
      ctx.fillStyle = ctx.strokeStyle = `rgb(${mean[o].map(Math.round)})`; ctx.lineWidth = .7; ctx.beginPath(); trace(ctx, q, true); ctx.fill(); ctx.stroke();
      const n = N - 1, [A, B, E, D] = q; ctx.transform((B[0] - A[0]) / n, (B[1] - A[1]) / n, (D[0] - A[0]) / n, (D[1] - A[1]) / n, A[0], A[1]); ctx.drawImage(lit, o * N + .5, .5, n, n, 0, 0, n, n); base();
      if (!(o & 1)) { ctx.strokeStyle = crease; ctx.lineWidth = .9; ctx.beginPath(); trace(ctx, [D, E]); ctx.stroke(); }
    }
    /* its free corner */
    const [x, y] = foldHand(th, v); ctx.beginPath(); ctx.arc(x, y, 6 / k, 0, 7); ctx.fillStyle = table; ctx.fill(); ctx.lineWidth = 1.3 / k; ctx.strokeStyle = ink; ctx.stroke();
    slide.style.transform = `translate(${ox + x * k}px,${oy + y * k}px)`;
  };
  const loop = now => {
    raf = 0;
    if (tween) { const t = Math.min(1, (now - tween.t0) / tween.ms), e = 1 - Math.pow(1 - t, 3); th = tween.from + (tween.to - tween.from) * e; if (t >= 1) { tween = null; aim = th; } }
    else th += (aim - th) * .16;
    draw(); if (tween || Math.abs(aim - th) > .002) raf = requestAnimationFrame(loop);
  };
  const go = () => { if (!raf) raf = requestAnimationFrame(loop); };
  size();
  FX_PLAY.set(card, () => { tween = { from: th, to: FOLD.rest, t0: performance.now(), ms: 1400 }; go(); });
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(size) : null; if (ro) ro.observe(card);
  const mo = new MutationObserver(size); mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  const mq = matchMedia('(prefers-color-scheme: dark)'); mq.addEventListener('change', size);
  FX_STOP.push(() => { if (ro) ro.disconnect(); mo.disconnect(); mq.removeEventListener('change', size); if (raf) cancelAnimationFrame(raf); raf = 0; });
  /* the corner goes to the point of its way nearest the pointer: its way, as the corner's place at some fifty openings */
  const STEPS = 48;
  const pull = e => {
    const r = card.getBoundingClientRect(), qx = (e.clientX - r.left - ox) / k, qy = (e.clientY - r.top - oy) / k; let at = 0, near = Infinity;
    if (!way.length) way = Array.from({ length: STEPS + 1 }, (_, i) => foldHand(FOLD.shut + (FOLD.open - FOLD.shut) * i / STEPS, v));
    for (let i = 0; i < STEPS; i++) {
      const [ax, ay] = way[i], dx = way[i + 1][0] - ax, dy = way[i + 1][1] - ay, t = Math.min(1, Math.max(0, ((qx - ax) * dx + (qy - ay) * dy) / (dx * dx + dy * dy || 1))), n = Math.hypot(qx - ax - dx * t, qy - ay - dy * t);
      if (n < near) { near = n; at = (i + t) / STEPS; }
    }
    tween = null; aim = FOLD.shut + (FOLD.open - FOLD.shut) * at; go();
  };
  const rest = () => { if (tween) return; aim = FOLD.rest; go(); };
  card.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') { drag = e.pointerId; from = [e.clientX, e.clientY]; } });
  card.addEventListener('pointermove', e => {
    if (!card.classList.contains('seen') || still() || (e.pointerType !== 'mouse' && e.pointerId !== drag)) return;
    /* a thumb that only taps opens the page; one that travels pulls the sheet */
    if (from && Math.hypot(e.clientX - from[0], e.clientY - from[1]) < 8) return;
    if (from) { from = null; dragged = 1; }
    pull(e);
  });
  card.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') rest(); });
  for (const up of ['pointerup', 'pointercancel']) card.addEventListener(up, e => { if (e.pointerId !== drag) return; drag = from = null; rest(); });
  /* letting go after a pull is not a tap on the card */
  card.addEventListener('click', e => { if (!dragged) return; dragged = 0; e.preventDefault(); e.stopPropagation(); }, true);
  card.addEventListener('pointerdown', () => { dragged = 0; }, true);
  /* the keyboard's way to pull: how far open, in hundredths. Without motion the sheet is simply there */
  const span = FOLD.open - FOLD.shut, say = () => { slide.value = String(Math.round((aim - FOLD.shut) / span * 100)); slide.setAttribute('aria-valuetext', `${slide.value}% open`); };
  const to = a => { tween = null; aim = a; say(); if (still()) { th = aim; draw(); } else go(); };
  aim = FOLD.rest; say(); aim = th;
  slide.addEventListener('input', () => to(FOLD.shut + span * Number(slide.value) / 100));
  slide.addEventListener('blur', () => to(FOLD.rest));
}
/* Magnets: about 1,800 filings on a canvas, each turned along the field where it lies (src/shared/plates.js). Waiting
   its turn they lie scattered; on its turn they swing into line, rippling out from the bar; the pointer, or a thumb
   dragged across the card, is a pole they turn toward, and when it leaves they settle back. Drawn in the theme's ink,
   again when the theme changes */
function magnetsFx(card) {
  const cv = $('.mg-cv', card); if (!cv || cv.dataset.wired) return; cv.dataset.wired = '1';
  const ctx = cv.getContext('2d'), F = filings(), rand = F.map((_, i) => ((i * 7919) % 360) / 360 * Math.PI);
  const ang = new Float32Array(F.length), aim = new Float32Array(F.length);
  let W = 0, H = 0, s = 1, ox = 0, oy = 0, raf = 0, pole = null, play = 0, ink = '';
  const along = p => F.forEach((q, i) => { const [bx, by] = barField(q.x, q.y, p); aim[i] = Math.atan2(by, bx) + q.jit; });
  const size = () => { const r = card.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = Math.round(W * d); cv.height = Math.round(H * d); s = Math.max(W / BAR.W, H / BAR.H); ox = (W - BAR.W * s) / 2; oy = (H - BAR.H * s) / 2; ctx.setTransform(d, 0, 0, d, 0, 0); ink = getComputedStyle(card).getPropertyValue('--ink').trim() || '#18181B'; };
  const draw = () => {
    ctx.clearRect(0, 0, W, H); ctx.strokeStyle = ink; ctx.lineCap = 'round';
    /* fainter and finer away from the bar, where the field is weak */
    for (const a of [0, 1, 2]) for (const heavy of [false, true]) {
      ctx.globalAlpha = [.3, .5, .72][a] + (heavy ? .1 : 0); ctx.lineWidth = heavy ? 1.45 : 1.05; ctx.beginPath();
      F.forEach((q, i) => { if (q.a !== a || (q.w > 1.2) !== heavy) return; const c = Math.cos(ang[i]) * q.len / 2 * s, n = Math.sin(ang[i]) * q.len / 2 * s, x = ox + q.x * s, y = oy + q.y * s; ctx.moveTo(x - c, y - n); ctx.lineTo(x + c, y + n); });
      ctx.stroke();
    }
  };
  /* a filing has no ends to tell apart: it turns the short way to its line */
  const near = (a, b) => { let d = (b - a) % Math.PI; if (d > Math.PI / 2) d -= Math.PI; if (d < -Math.PI / 2) d += Math.PI; return d; };
  const loop = now => {
    raf = 0; let moving = false;
    if (play) { const t = now - play; F.forEach((q, i) => { const delay = Math.hypot(q.x - BAR.cx, (q.y - BAR.cy) * 1.4) / 260 * 650, k = Math.min(1, Math.max(0, (t - delay) / 520)); const e = 1 - Math.pow(1 - k, 3); ang[i] = rand[i] + near(rand[i], aim[i]) * e; }); if (t > 1300) { play = 0; } moving = true; }
    else { F.forEach((q, i) => { const d = near(ang[i], aim[i]); if (Math.abs(d) > .002) { ang[i] += d * .22; moving = true; } }); }
    draw(); if (moving) raf = requestAnimationFrame(loop);
  };
  const go = () => { if (!raf) raf = requestAnimationFrame(loop); };
  size(); along(null);
  const waiting = card.classList.contains('armed') && !card.classList.contains('seen');
  F.forEach((_, i) => { ang[i] = waiting ? rand[i] : aim[i]; }); draw();
  FX_PLAY.set(card, () => { play = performance.now(); go(); });
  /* the pointer is a pole, and so is a thumb once it has travelled across the card (one that only taps opens the page) */
  let drag = null, from = null, dragged = 0;
  const away = () => { if (!pole) return; pole = null; along(null); go(); };
  card.addEventListener('pointerdown', e => { dragged = 0; if (e.pointerType !== 'mouse') { drag = e.pointerId; from = [e.clientX, e.clientY]; } }, true);
  card.addEventListener('pointermove', e => {
    if (!card.classList.contains('seen') || play || (e.pointerType !== 'mouse' && (e.pointerId !== drag || (from && Math.hypot(e.clientX - from[0], e.clientY - from[1]) < 8)))) return;
    if (from) { from = null; dragged = 1; }
    const r = card.getBoundingClientRect(); pole = [(e.clientX - r.left - ox) / s, (e.clientY - r.top - oy) / s, 2.6]; along(pole); go();
  });
  card.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') away(); });
  for (const up of ['pointerup', 'pointercancel']) card.addEventListener(up, e => { if (e.pointerId !== drag) return; drag = from = null; away(); });
  /* letting go after a drag is not a tap on the card */
  card.addEventListener('click', e => { if (!dragged) return; dragged = 0; e.preventDefault(); e.stopPropagation(); }, true);
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => { size(); draw(); }) : null; if (ro) ro.observe(card);
  const mo = new MutationObserver(() => { size(); draw(); }); mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  const mq = matchMedia('(prefers-color-scheme: dark)'), re = () => { size(); draw(); }; mq.addEventListener('change', re);
  FX_STOP.push(() => { if (raf) cancelAnimationFrame(raf); if (ro) ro.disconnect(); mo.disconnect(); mq.removeEventListener('change', re); });
}
/* the cube's number rolls in, digit by digit, like a slot machine settling from the left. The reels are for the eye
   and hidden from screen readers, which read the number once, whole, from hidden text (a paragraph's aria-label is
   ignored, and digits in boxes of their own are read one by one) */
function odometer(el) {
  el.dataset.done = '1'; const text = el.textContent; let k = 0;
  const reels = [...text].map(ch => (/\d/.test(ch) ? `<span class="od" style="--d:${ch};--k:${k++}"><span>0<br>1<br>2<br>3<br>4<br>5<br>6<br>7<br>8<br>9</span></span>` : ch + (ch === ',' ? '<wbr>' : ''))).join('');
  el.innerHTML = `<span class="sr">${text}</span><span aria-hidden="true">${reels}</span>`;
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('rolled')));
}
