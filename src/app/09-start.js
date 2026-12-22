/* ================= the trial line: what reading costs right now ================= */
import { TRIAL_PAGES } from 'dorkhub:build';
import { LENSES } from './01-data.js';
import { $, $$, auth, esc, pagesLeft, save, shut, store, toast } from './02-util.js';
import { curPage } from './04-pages.js';
import { secFor } from './05-render.js';
import { paintTools } from './06-page-end.js';
import { sheet } from './08-sheets.js';
import { ic } from './03-icons.js';
import { voiceName } from './13-landing.js';
import { modelName } from './15-keys.js';
export function trialLine() {
  /* one line under the composer: what a page costs, and the way to change that */
  const say = words => `<button class="status" type="button" id="seedKey" data-act="keys">${ic('key')}<span>${words}</span></button>`;
  if (auth.byok) return say(`Writing with ${esc(modelName(auth.byok.model))}`);
  const n = pagesLeft();
  if (n > 0) return say(`${n >= TRIAL_PAGES ? `Your first ${n} pages are on us.` : `${n} more free page${n === 1 ? '' : 's'} on this device.`} No account needed.`);
  return say('You’ve read your free pages. <u>Add your own key</u> to keep going.');
}
/* ================= voice menu: in the top bar while reading, in the composer on the front page ================= */
export function renderVoice() {
  const fieldset = `<fieldset><legend class="lbl">Voice</legend>${Object.entries(LENSES).map(([k, [n, d]]) => `<label><input type="radio" name="lens" value="${k}"${store.settings.lens === k ? ' checked' : ''}><b>${n}</b><span>${d}</span></label>`).join('')}</fieldset>`;
  $('#voicePop').innerHTML = `${fieldset}<p class="fine">Applies to new pages. Press R to rewrite the one you are reading.</p>`;
  $$('.voice-pop').forEach(el => { el.innerHTML = `${fieldset}<p class="fine">The pages you open from here are written in this voice.</p>`; });
}
export function setLens(lens) {
  store.settings.lens = lens; save(); renderVoice();
  const name = $('#seedVoice'); if (name) name.textContent = voiceName();
  const p = curPage(); const sec = p && secFor(p.id); if (sec) paintTools(p, sec);
}

/* What this module does when the page starts. main.js runs these in order, after every module has loaded. */
export function init() {
document.addEventListener('change', e => {
  if (/** @type {HTMLInputElement} */ (e.target).name !== 'lens' || !LENSES[/** @type {HTMLInputElement} */ (e.target).value]) return;
  const cv = /** @type {HTMLDetailsElement} */ (/** @type {HTMLElement} */ (e.target).closest('.cvoice')); /* found before the menu is redrawn under it */
  const inSheet = !!/** @type {HTMLElement} */ (/** @type {HTMLElement} */ (e.target).closest('#sheet'));
  setLens(/** @type {HTMLInputElement} */ (e.target).value); if (cv) shut(cv); if (inSheet) sheet.close();
  toast(`${LENSES[store.settings.lens][0]} voice for new pages.`);
});
document.addEventListener('click', e => { $$('details.voice[open]').forEach(v => { if (!v.contains(e.target)) shut(/** @type {HTMLDetailsElement} */ (v)); }); });
}
