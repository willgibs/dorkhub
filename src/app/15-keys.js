/* ================= keys: free pages, your own key, and (soon) Pro =================
   No accounts for reading. The free pages are counted on the server; a reader's own key is
   kept in this browser only and sent with each request. */
import { PROVIDERS, findModel, modelsFor, pageCost } from '../shared/models.js';
import { $, auth, errText, esc, leftHTML, pagesLeft, reducedMotion, saveAuth, toast, write } from './02-util.js';
import { curPage } from './04-pages.js';
import { generate } from './05-render.js';
import { KEY_FIX } from './06-page-end.js';
import { openSheet, sheet } from './08-sheets.js';
import { trialLine } from './09-start.js';
import { setDigits } from './12-chrome.js';
const cents = x => (x < 0.01 ? `${(x * 100).toFixed(1).replace(/\.0$/, '')}¢` : `${Math.round(x * 100)}¢`);
export const modelName = id => (findModel(id) || { name: id }).name;
function keyLabel() {
  const k = auth.byok; const n = pagesLeft();
  return k ? `Writing with your ${PROVIDERS[k.provider].name} key: ${modelName(k.model)}` : n > 0 ? `${n} free page${n === 1 ? '' : 's'} left. Bring your own key any time` : 'Free pages used. Add your own key';
}
/* the free pages left, set like Your world's count: a page spent pops its digit in */
let KCOUNT = -1;
export function renderKeyBtn() {
  const k = auth.byok; const n = pagesLeft(); const label = keyLabel(); const state = k ? 'key' : n > 0 ? 'trial' : 'out';
  const slot = $('#statusSlot'); if (slot) slot.innerHTML = trialLine();
  /* the top bar's key while reading, and the line under the composer on the front page */
  for (const b of [$('#keyBtn'), $('#seedKey')]) {
    if (!b) continue; b.dataset.state = state;
    /* the bar has only an icon and a number, so its tip says it all; the line says it itself, so its tip only adds to it */
    const more = b.id === 'keyBtn' ? '' : k ? 'Change your key or model' : n > 0 ? 'No account needed, or use your own key' : '', tip = more || (b.id === 'keyBtn' ? label : '');
    if (tip) b.dataset.tip = tip; else delete b.dataset.tip;
    b.setAttribute('aria-label', b.id === 'keyBtn' ? `Keys. ${label}` : [b.textContent.trim(), more].filter(Boolean).join('. '));
  }
  const kb = $('#keyBtn .tb-c');
  if (kb) { const v = k ? '' : String(n); if (v !== kb.textContent.replace(/\s+/g, '')) { if (v && KCOUNT >= 0 && n < KCOUNT && !reducedMotion()) setDigits(kb, v); else kb.textContent = v; } KCOUNT = k ? -1 : n; }
}
function nowHTML() {
  const k = auth.byok;
  /* what the sheet reports of itself is read as readings, the page's key facts' form: whose key, what a page costs, what's left */
  const reading = (name, value) => `<div><dt>${name}</dt><dd>${value}</dd></div>`;
  if (k) { const P = PROVIDERS[k.provider]; const m = findModel(k.model); return `<div class="ks-now" data-state="key"><dl class="readings">${reading('Writing with', `Your ${esc(P.name)} key`)}${reading('Pages', `<b>${esc(m.name)}</b>, about ${cents(pageCost(m))} each`)}${reading('Billed by', esc(k.provider === 'gateway' ? 'Vercel' : P.name))}</dl><p>Peeks, quizzes and the other tools use it too, for less.</p></div>`; }
  const n = pagesLeft(); const left = reading('Free pages left', leftHTML());
  if (n > 0) return `<div class="ks-now"><dl class="readings">${left}</dl><p>This month, on this device, no account needed. Pages already written, like the front page’s, open instantly and are always free. Quick tools like peeks and quizzes have their own, larger allowance.</p></div>`;
  return `<div class="ks-now" data-state="out"><dl class="readings">${left}</dl><p>You’ve read your free pages. Add your own API key below to keep going. Dorkhub Pro, with no keys at all, is on its way.</p></div>`;
}
function keyFormHTML(prov, model) {
  const P = PROVIDERS[prov]; const models = modelsFor(prov); const pick = models.find(m => m.id === model) || models[0]; const saved = auth.byok && auth.byok.provider === prov;
  return `<fieldset><legend class="lbl">Use your own key</legend>
<div class="seg" role="radiogroup" aria-label="Provider">${Object.entries(PROVIDERS).filter(([, p]) => p.enabled).map(([id, p]) => `<label><input type="radio" name="kprov" value="${id}"${id === prov ? ' checked' : ''}><span>${esc(p.name)}</span></label>`).join('')}</div>
<div class="ks-models" role="radiogroup" aria-label="Model for pages">${models.map(m => `<label class="ks-m"><input type="radio" name="kmodel" value="${m.id}"${m === pick ? ' checked' : ''}><b>${esc(m.name)}</b><em>~${cents(pageCost(m))} a page</em><span>${esc(m.blurb)}</span></label>`).join('')}</div>
<label class="field" for="keyIn">${esc(P.name)} API key<input id="keyIn" type="password" placeholder="${saved ? 'Saved. Paste a new key to replace it' : esc(P.keyHint)}" spellcheck="false" autocomplete="off" autocapitalize="off"></label>
<p class="fine" id="keyMsg" aria-live="polite">Get one at ${esc(P.keyWhere)}. Your key stays in this browser: it travels with each request to write a page and is never stored or logged on Dorkhub’s servers.</p>
</fieldset>`;
}
export function keysSheet() {
  const k = auth.byok; const prov = k ? k.provider : 'anthropic';
  openSheet('Keys', `<div class="keysheet">${nowHTML()}<form id="keyForm" autocomplete="off">${keyFormHTML(prov, k ? k.model : '')}</form>
<div class="ks-pro"><p class="lbl">Dorkhub Pro<span class="soon lbl">soon</span></p><p>No keys and no setup: a monthly allowance of pages, paid for directly.</p></div></div>`,
    `<button class="btn glow" type="button" data-act="key-save">${k ? 'Save' : 'Check and save key'}</button>${k ? '<button class="btn ghost" type="button" data-act="key-forget">Remove my key</button>' : ''}`);
  if (!k) setTimeout(() => { if (matchMedia('(hover: hover)').matches) $('#keyIn')?.focus(); }, 60);
}
export async function saveKey(btn) {
  const form = $('#keyForm'); if (!form || btn.disabled) return;
  const provider = $('input[name="kprov"]:checked', form)?.value; const model = $('input[name="kmodel"]:checked', form)?.value;
  const P = PROVIDERS[provider]; const msg = $('#keyMsg'); if (!P || !model) return;
  const typed = $('#keyIn').value.trim(); const key = typed || (auth.byok && auth.byok.provider === provider ? auth.byok.key : '');
  if (!key) { msg.textContent = `Paste your ${P.name} key first.`; $('#keyIn').focus(); return; }
  if (!key.startsWith(P.keyPrefix)) { msg.textContent = `That doesn’t look like a ${P.name} key. Those start with ${P.keyPrefix}`; $('#keyIn').focus(); return; }
  btn.disabled = true; msg.textContent = `Checking the key with ${P.name}…`;
  try {
    await write('check', {}, { key: { provider, model, key } });
    auth.byok = { provider, model, key }; saveAuth(); renderKeyBtn();
    sheet.close(); toast(`Saved. New pages are written by ${modelName(model)}.`);
    const cur = curPage(); /* the page that was waiting on a key gets written now */
    if (cur && cur.status === 'error' && ['trial_over', ...KEY_FIX].includes(cur.errorCode)) generate(cur);
  } catch (e) {
    btn.disabled = false;
    msg.textContent = e.code === 'bad_key' ? `${P.name} turned that key down. Check it and try again.` : e.code === 'model_unavailable' ? `That key can’t use ${modelName(model)}. Pick another model.` : e.code === 'key_limit' ? 'That key works, but it’s out of credit or rate-limited right now.' : errText(e.code);
  }
}
export function forgetKey() { auth.byok = null; saveAuth(); renderKeyBtn(); sheet.close(); toast('Key removed from this browser.'); }

/* What this module does when the page starts. main.js runs these in order, after every module has loaded. */
export function init() {
document.addEventListener('change', e => {
  if (/** @type {HTMLInputElement} */ (e.target).name !== 'kprov') return; const k = auth.byok;
  $('#keyForm').innerHTML = keyFormHTML(/** @type {HTMLInputElement} */ (e.target).value, k && k.provider === /** @type {HTMLInputElement} */ (e.target).value ? k.model : '');
  $(`#keyForm input[value="${/** @type {HTMLInputElement} */ (e.target).value}"]`)?.focus();
});
document.addEventListener('submit', e => { if (/** @type {HTMLElement} */ (e.target).id === 'keyForm') { e.preventDefault(); const b = $('[data-act="key-save"]'); if (b) saveKey(b); } });
}
