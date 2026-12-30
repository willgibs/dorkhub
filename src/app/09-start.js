/* ================= the trial line: what reading costs right now ================= */
import { TRIAL_PAGES } from 'dorkhub:build';
import { LENSES } from './01-data.js';
import { $, $$, auth, esc, pagesLeft, save, shut, store, toast } from './02-util.js';
import { curPage } from './04-pages.js';
import { secFor } from './05-render.js';
import { paintTools } from './06-page-end.js';
import { ic } from './03-icons.js';
import { voiceName } from './13-landing.js';
import { modelName } from './15-keys.js';
export function trialLine() {
  /* a few words under the composer: what a page costs, and the way to change that. Its tip says the rest (15-keys.js) */
  const say = words => `<button class="status" type="button" id="seedKey" data-act="keys">${ic('key')}<span>${words}</span></button>`;
  if (auth.byok) return say(`Writing with ${esc(modelName(auth.byok.model))}`);
  const n = pagesLeft();
  return say(n > 0 ? `${n} free page${n === 1 ? '' : 's'}${n < TRIAL_PAGES ? ' left' : ''}` : 'No free pages left. <u>Add your own key</u>');
}
/* ================= voice menu: in the top bar while reading, in the composer on the front page ================= */
export function renderVoice() {
  /* the same thing said in each voice, one at a time: the one it is in, or the one pointed at. They share a place, so nothing moves */
  const all = Object.entries(LENSES), html = note => `<fieldset><legend class="lbl">Voice</legend><p class="v-say" aria-hidden="true">${all.map(([k, [, said]]) => `<q data-v="${k}">${esc(said)}</q>`).join('')}</p>${all.map(([k, [n, said]]) => `<label data-v="${k}"><input type="radio" name="lens" value="${k}" aria-description="${esc(said)}"${store.settings.lens === k ? ' checked' : ''}><b>${n}</b></label>`).join('')}</fieldset><p class="fine">${note}</p>`;
  $('#voicePop').innerHTML = html('For the pages you open next. <kbd>R</kbd> rewrites this one.');
  $$('.voice-pop').forEach(el => { el.innerHTML = html('For the pages you open from here.'); });
  $$('.pop,.voice-pop').forEach(el => hear(el));
}
/** the line of the voice pointed at in this menu, or of the one that is on */
const hear = (el, v = store.settings.lens) => $$('q[data-v]', el).forEach(q => q.classList.toggle('on', q.dataset.v === v));
export function setLens(lens) {
  store.settings.lens = lens; save(); renderVoice();
  const name = $('#seedVoice'); if (name) name.textContent = voiceName();
  const p = curPage(); const sec = p && secFor(p.id); if (sec) paintTools(p, sec);
}

/* What this module does when the page starts. main.js runs these in order, after every module has loaded. */
export function init() {
document.addEventListener('change', e => {
  if (/** @type {HTMLInputElement} */ (e.target).name !== 'lens' || !LENSES[/** @type {HTMLInputElement} */ (e.target).value]) return;
  /* a click settles it, and the menu goes. The arrow keys, and a thumb, go on listening to one after another. All found
     before the menu is redrawn under them */
  const at = /** @type {HTMLInputElement} */ (e.target), v = at.value, d = /** @type {HTMLDetailsElement} */ (at.closest('details.voice')), box = at.closest('.pop,.voice-pop'), keys = at.matches(':focus-visible');
  setLens(v); /** @type {HTMLElement} */ ($(`input[value="${v}"]`, box))?.focus({ preventScroll: true });
  if (d && !keys && matchMedia('(hover: hover)').matches) { shut(d); toast(`${LENSES[v][0]} voice for new pages.`); }
});
/* a move, not merely being there: the arrow keys may be going through them with the pointer at rest on one */
document.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const t = /** @type {HTMLElement} */ (e.target), box = t.closest?.('.pop,.voice-pop'); if (box) hear(box, /** @type {HTMLElement} */ (t.closest('label[data-v]'))?.dataset.v); });
document.addEventListener('pointerout', e => { const box = /** @type {HTMLElement} */ (e.target).closest?.('.pop,.voice-pop'); if (box && !box.contains(/** @type {Node} */ (e.relatedTarget))) hear(box); });
document.addEventListener('click', e => { $$('details.voice[open]').forEach(v => { if (!v.contains(e.target)) shut(/** @type {HTMLDetailsElement} */ (v)); }); });
}
