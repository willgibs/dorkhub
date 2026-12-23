/* ================= the sidebar: Your world beside the page, your index, your trails, deep time ================= */
import { clip, keyOf, panelLines, plain, timeOf, typeset } from '../shared/article.js';
import { routeOf } from '../shared/world.js';
import { placeKeyOf } from '../shared/atlas.js';
import { KIND_LABEL, kattr, kindOf } from './01-data.js';
import { $, $$, esc, reducedMotion, relTime, save, store, toast, writeError, writeList } from './02-util.js';
import { waitHTML } from './03-orbs.js';
import { CUR, curPage, curTrail, openTopic, pageOf, parsed, shownTitle, trailPages } from './04-pages.js';
import { buildIndex, secFor, worldIndex } from './05-render.js';
import { paintTools, toolStateHTML } from './06-page-end.js';
import { openSheet, sheet } from './08-sheets.js';
import { renderMini, sleepMini } from './11-world.js';
import { openPage } from './12-chrome.js';
import { VIEW } from './16-router.js';
export let SIDE = 'world', IDXQ = '', IDXSORT = 'az', IDXKIND = '';
export const narrow = () => matchMedia('(max-width: 900px)').matches;
export const sideClosed = () => store.settings.side !== 'open' || narrow();
/* the sidebar opens and closes from its toggle in the top bar (or M); closed, it takes no room at all */
export function applySide() {
  const open = store.settings.side === 'open'; document.body.classList.toggle('side-closed', !open);
  const b = $('#sideBtn'); if (!b) return; const label = open ? 'Close the sidebar' : 'Open the sidebar';
  b.setAttribute('aria-expanded', String(open)); b.dataset.tip = label; b.setAttribute('aria-label', label);
}
export function renderSide() {
  if (VIEW !== 'page') return;
  if (sideClosed()) { sleepMini(); return; }
  $$('[data-tab]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === SIDE)));
  for (const k of ['world', 'index', 'trails', 'time']) $(`#${k}Pane`).hidden = SIDE !== k;
  if (SIDE !== 'world') sleepMini();
  if (SIDE === 'world') renderMini(); else if (SIDE === 'index') renderIndex(); else if (SIDE === 'trails') renderTrails(); else renderTime();
}
export function toggleSide(open) {
  store.settings.side = (open ?? store.settings.side !== 'open') ? 'open' : 'rail'; save(); applySide(); renderSide();
}

/* ---------- index: everything you've met ---------- */
export function renderIndex() {
  const pane = $('#indexPane');
  if (!pane.dataset.built) {
    pane.innerHTML = `<div class="ix-tools"><label class="sr" for="ixq">Filter the index</label><input id="ixq" type="search" placeholder="Filter everything you’ve met" autocomplete="off"><div class="ix-sort" role="group" aria-label="Sort the index"><button class="lbl" type="button" data-ixsort="az">A–Z</button><button class="lbl" type="button" data-ixsort="echo">Most mentioned</button></div><div class="ix-kinds" id="ixKinds" role="group" aria-label="Filter by kind"></div></div><div class="ix-list" id="ixList"></div>`;
    pane.dataset.built = '1';
    $('#ixq').addEventListener('input', e => { IDXQ = e.target.value.trim().toLowerCase(); renderIndexList(); });
  }
  $$('[data-ixsort]', pane).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.ixsort === IDXSORT)));
  renderIndexList();
}
export function renderIndexList() {
  const all = buildIndex(); const read = all.filter(e => e.page).length;
  $('#sideStats').textContent = `${all.length} things you’ve met, ${read} read`;
  const kinds = [...new Set(all.map(e => kindOf(e.kind)).filter(Boolean))].sort((a, b) => Object.keys(KIND_LABEL).indexOf(a) - Object.keys(KIND_LABEL).indexOf(b));
  if (IDXKIND && !kinds.includes(IDXKIND)) IDXKIND = '';
  const kx = $('#ixKinds'); if (kx) kx.innerHTML = kinds.length > 1 ? kinds.map(k => `<button class="lbl" type="button" data-ixkind="${k}" data-kind="${k}" aria-pressed="${IDXKIND === k}">${KIND_LABEL[k]}</button>`).join('') : '';
  const list = all.filter(e => (!IDXKIND || kindOf(e.kind) === IDXKIND) && (!IDXQ || e.name.toLowerCase().includes(IDXQ) || (e.gloss || '').toLowerCase().includes(IDXQ)));
  if (IDXSORT === 'echo') list.sort((a, b) => b.mentions.size - a.mentions.size || a.name.localeCompare(b.name));
  else list.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
  let h = '', letter = '';
  for (const e of list.slice(0, 600)) {
    if (IDXSORT === 'az') { const L = (e.name.replace(/^(the|a|an)\s+/i, '')[0] || '#').toUpperCase(); const LL = /[A-Z]/.test(L) ? L : '#'; if (LL !== letter) { letter = LL; h += `<h3 class="lbl">${LL}</h3>`; } }
    h += `<button class="ix${e.page ? ' is-read' : ''}" type="button" data-ix="${esc(e.key)}"${kattr(e.kind)}><span class="ix-top">${e.kind ? `<span class="lbl ix-k">${esc(e.kind)}</span>` : ''}${e.page ? '<span class="lbl">read</span>' : ''}<span class="lbl ix-m">${e.mentions.size ? `on ${e.mentions.size} of your page${e.mentions.size === 1 ? '' : 's'}` : 'a page you read'}</span></span><span class="ix-n">${esc(e.name)}</span>${e.gloss ? `<span class="ix-g">${esc(e.gloss)}</span>` : ''}</button>`;
  }
  $('#ixList').innerHTML = h || `<p class="side-none">${IDXQ ? `Nothing you’ve met matches “${esc(IDXQ)}”.` : 'The index fills in as pages finish writing.'}</p>`;
}
export function openIndexEntry(key) {
  const e = buildIndex().find(x => x.key === key); if (!e) return;
  if (e.page) { if (e.page.id !== CUR) openPage(e.page, 'index'); return; }
  openTopic(e.name, { via: 'index' });
}

/* ---------- trails: each sitting, newest first ---------- */
function renderTrails() {
  const ts = store.trails.filter(t => t.steps.some(s => pageOf(s[0])));
  $('#sideStats').textContent = `${ts.length} trail${ts.length === 1 ? '' : 's'}`;
  $('#trailsPane').innerHTML = ts.length ? `<ol class="trails">${ts.map((t, i) => {
    const ps = trailPages(t); const last = t.steps[t.steps.length - 1][1];
    return `<li><button type="button" data-trail="${esc(t.id)}"><span class="tr-h"><span class="lbl">${i === 0 ? 'This trail' : esc(relTime(last))}</span><span class="lbl">${ps.length} topic${ps.length === 1 ? '' : 's'}</span></span><span class="tr-path">${ps.slice(0, 5).map((p, j) => `<span class="tr-s">${j ? '<span class="tr-a" aria-hidden="true">→</span>' : ''}<i${kattr(p.kind || (p.hint && p.hint.kind))}></i>${esc(p.title)}</span>`).join(' ')}${ps.length > 5 ? `<span class="tr-a">and ${ps.length - 5} more</span>` : ''}</span></button></li>`;
  }).join('')}</ol>` : `<p class="side-none">Each sitting you read becomes a trail here, page by page.</p>`;
}

/* ---------- deep time: every dated moment you've read, on one line ---------- */
function gapLabel(d) {
  if (d >= 1e6) return `${fmtBig(d / 1e6)} million years`;
  if (d >= 1000) return `${Math.round(d).toLocaleString('en-US')} years`;
  return `${Math.round(d)} years`;
}
const fmtBig = n => n >= 10 ? Math.round(n).toLocaleString('en-US') : n.toFixed(1).replace(/\.0$/, '');
function renderTime() {
  const ev = [];
  for (const p of Object.values(store.pages)) { if (!p.text || (p.status !== 'done' && p.status !== 'partial')) continue; timeOf(parsed(p)).forEach(t => ev.push({ ...t, p })); }
  ev.sort((a, b) => a.y - b.y);
  $('#sideStats').textContent = `${ev.length} dated moment${ev.length === 1 ? '' : 's'} in your world`;
  let h = '';
  ev.forEach((e, i) => {
    if (i > 0) { const d = e.y - ev[i - 1].y; if (d >= 400) h += `<li class="gap" aria-hidden="true"><span>${gapLabel(d)} pass</span></li>`; }
    h += `<li><a href="${esc(routeOf(e.p.req))}" data-goto="${esc(e.p.id)}"${kattr(e.p.kind)}><b>${esc(e.when)}</b><span>${esc(plain(e.s))}</span><em class="lbl">${esc(clip(e.p.title, 40))}</em></a></li>`;
  });
  $('#timePane').innerHTML = ev.length ? `<ol class="dtime">${h}</ol>` : `<p class="side-none">No dated moments yet. Pages with a timeline add theirs here, on one line through time.</p>`;
}

/* ================= connect this page to any topic you've read ================= */
export function bridgeSheet(p = curPage()) {
  if (!p || p.status !== 'done') return;
  const others = [...worldIndex().read.values()].filter(o => o.id !== p.id && !o.req.bridge && placeKeyOf(o) !== placeKeyOf(p)).sort((a, b) => b.last - a.last);
  if (!others.length) { toast('Read another page first, then connect them.'); return; }
  openSheet('Connect to…', `<p>Pick another topic from your world. Dorkhub will write the page that connects <b>${esc(p.title)}</b> to it, one link in the chain at a time.</p>
<label class="sr" for="bq">Filter your topics</label><input id="bq" class="sheet-q" type="search" placeholder="Filter your topics" autocomplete="off">
<ul class="bridge-list" id="bridgeList">${others.slice(0, 200).map(o => `<li><button type="button" data-bridge="${esc(o.id)}" data-name="${esc(o.title.toLowerCase())}"${kattr(o.kind)}><span class="bl-d"></span><b>${esc(o.title)}</b><span class="lbl">${esc(relTime(o.last))}</span></button></li>`).join('')}</ul>`);
  setTimeout(() => { if (matchMedia('(hover: hover)').matches) $('#bq')?.focus(); }, 60);
}
export function makeBridge(otherId) {
  const a = curPage(), b = pageOf(otherId); if (!a || !b) return;
  sheet.close(); openTopic(`${a.title} and ${b.title}`, { via: 'connect', bridge: [a.title, b.title] });
}

/* ================= listen: free narration with the browser's own voice ================= */
export let TTS;
export const SPEAK = { id: null };
function repaintTools() { const p = curPage(); const sec = p && secFor(p.id); if (sec) paintTools(p, sec); }
export function stopListening() { if (!TTS || !SPEAK.id) return; SPEAK.id = null; try { speechSynthesis.cancel(); } catch (e) { } $$('.speaking').forEach(e => e.classList.remove('speaking')); repaintTools(); }
export function listen(p = curPage()) {
  if (!TTS || !p) return; if (SPEAK.id === p.id) { stopListening(); return; } stopListening();
  const sec = secFor(p.id); if (!sec || p.status !== 'done') return;
  const A = parsed(p); const parts = [{ text: `${shownTitle(p, A)}. ${plain(A.deck)}`, sel: '.a-title' }];
  A.blocks.forEach((b, i) => { if (b.t === 'p') parts.push({ text: plain(b.s), sel: `.pb[data-i="${i}"]` }); else if (b.t === 'h') parts.push({ text: plain(b.s) + '.', sel: null }); });
  SPEAK.id = p.id; repaintTools();
  let i = 0; const id = p.id;
  const next = () => {
    if (SPEAK.id !== id) return;
    $$('.speaking').forEach(e => e.classList.remove('speaking'));
    if (i >= parts.length) { SPEAK.id = null; repaintTools(); toast('End of the page. Keep exploring below.'); return; }
    const part = parts[i++]; const s2 = secFor(id); const el = part.sel && s2 && $(part.sel, s2);
    if (el) { el.classList.add('speaking'); el.scrollIntoView({ block: 'center', behavior: reducedMotion() ? 'auto' : 'smooth' }); }
    const u = new SpeechSynthesisUtterance(part.text); u.rate = 1.03; u.onend = next; u.onerror = () => { if (SPEAK.id === id) next(); };
    try { speechSynthesis.speak(u); } catch (e) { stopListening(); }
  };
  next();
}
/* ================= what stuck? a quiz on the trail you're on =================
   It opens on its first question and the rest are written behind it, whether or not the sheet stays open. */
/** the trail whose questions are still coming */ let ASKING = null;
export async function recall(fresh) {
  const t = curTrail(); const done = trailPages(t).filter(p => p.text && p.status === 'done');
  if (done.length < 2) { toast('Read at least two pages, then see what stuck.'); return; }
  if (ASKING === t || (t.recall && !fresh && t.recall.i < t.recall.qs.length)) { renderQuiz(); return; }
  openSheet('What stuck?', quizWait());
  ASKING = t; t.recall = null; const R = { qs: [], i: 0, score: 0, picked: null, at: Date.now() };
  const pages = done.slice(-8).map(p => { const A = parsed(p); return { title: p.title, text: [A.deck, ...panelLines(A), ...A.blocks.filter(b => b.t === 'p').slice(0, 4).map(b => b.s)].map(plain).join('\n').slice(0, 900) }; });
  const mine = () => sheet.open && $('#sheetTitle').textContent === 'What stuck?';
  const take = list => {
    const waiting = R.i >= R.qs.length, before = R.qs.length;
    for (const q of list.filter(q => q && q.q && q.right && Array.isArray(q.wrong) && q.wrong.length >= 2).slice(before, 5)) {
      /* the answers are shuffled here: a writer puts the right one in the same place over and over */
      const options = [q.right, ...q.wrong.slice(0, 3)].map(o => ({ o: typeset(clip(String(o), 90)), by: Math.random() })).sort((a, b) => a.by - b.by).map(x => x.o), from = done.find(p => keyOf(p.title) === keyOf(q.page));
      R.qs.push({ q: typeset(clip(String(q.q), 200)), options, answer: options.indexOf(typeset(clip(String(q.right), 90))), why: typeset(clip(String(q.why || ''), 240)), from: from ? from.title : '', pid: from ? from.id : null });
    }
    if (R.qs.length > before) { t.recall = R; save(); if (waiting && mine()) renderQuiz(); }
  };
  try { take(await writeList('quiz', { pages }, { onList: take })); if (!R.qs.length) throw writeError('bad_output'); }
  catch (e) { if (!R.qs.length && mine()) $('#sheetBody').innerHTML = toolStateHTML(e?.code || 'dropped', { full: true, retry: 'recall-new' }); }
  if (ASKING === t) ASKING = null;
  if (R.qs.length && R.i >= R.qs.length && mine()) renderQuiz();
}
const quizWait = () => `<p class="digging">${waitHTML('solving', 'Writing questions from your trail')}</p>`;
/* the quiz: the question as a sheet's heading, its options as rows on hairlines lettered in small capitals (the answer
   marked once it is chosen, in ink: colour is a kind's), and the score read out as the machine reads its numbers, in
   dots, with a dot a question */
const LETTERS = 'ABCD';
export function renderQuiz() {
  const t = curTrail(); const R = t && t.recall, more = !!t && ASKING === t; if (!R && !more) return;
  /* the next question may still be on its way */
  if (more && (!R || R.i >= R.qs.length)) { openSheet('What stuck?', quizWait()); return; }
  const of = more ? Math.max(5, R.qs.length) : R.qs.length;
  if (R.i >= R.qs.length) {
    t.recallLast = { score: R.score, of: R.qs.length, at: Date.now() }; save();
    const verdict = R.score === R.qs.length ? 'Everything stuck.' : R.score >= R.qs.length * .6 ? 'Most of it stuck.' : 'Some of it slipped away. That’s what going back is for.';
    openSheet('What stuck?', `<p class="lbl">Your score</p><p class="qz-score"><b class="dotnum">${R.score}</b> of ${R.qs.length}<span class="dots" aria-hidden="true">${R.qs.map((_, i) => `<i${i < R.score ? ' class="on"' : ''}></i>`).join('')}</span></p><p>${verdict} Questions you missed link back to the page where the answer lives.</p>`, `<button class="btn glow" type="button" data-act="recall-new">New questions</button><button class="btn ghost" type="button" data-act="sheet-close">Back to reading</button>`);
    return;
  }
  const q = R.qs[R.i]; const done = R.picked != null; const last = R.i === of - 1; const src = pageOf(q.pid);
  const mark = j => (!done ? LETTERS[j] : j === q.answer ? '✓' : j === R.picked ? '✕' : LETTERS[j]);
  openSheet('What stuck?', `<p class="lbl qz-n">Question ${R.i + 1} of ${of}${q.from ? `, from ${esc(clip(q.from, 40))}` : ''}</p><p class="qz-q">${esc(q.q)}</p>
<div class="qz-o">${q.options.map((o, j) => `<button type="button" data-qz="${j}"${done ? ' disabled' : ''} class="${done ? (j === q.answer ? 'right' : j === R.picked ? 'wrong' : '') : ''}"><span class="lbl" aria-hidden="true">${mark(j)}</span><span>${esc(o)}</span></button>`).join('')}</div>
${done ? `<p class="qz-why"><b>${R.picked === q.answer ? 'Yes.' : 'Not quite.'}</b> ${esc(q.why)}</p>` : ''}`,
    done ? `<button class="btn glow" type="button" data-act="qz-next">${last ? 'See your score' : 'Next question'}</button>${src && R.picked !== q.answer ? `<a class="btn ghost" href="${esc(routeOf(src.req))}" data-goto="${esc(src.id)}">Revisit ${esc(clip(q.from, 30))}</a>` : ''}` : '');
}

/* written from other modules */
export function setIDXKIND(v) { return (IDXKIND = v); }
export function setIDXSORT(v) { return (IDXSORT = v); }
export function setSIDE(v) { return (SIDE = v); }

/* What this module does when the page starts. main.js runs these in order, after every module has loaded. */
export function init() {
document.addEventListener('input', e => { if (/** @type {HTMLElement} */ (e.target).id !== 'bq') return; const q = /** @type {HTMLInputElement} */ (e.target).value.trim().toLowerCase(); $$('#bridgeList li').forEach(li => { li.hidden = !!q && !li.firstElementChild.dataset.name.includes(q); }); });
TTS = typeof window.speechSynthesis !== 'undefined' && typeof window.SpeechSynthesisUtterance === 'function';
}
