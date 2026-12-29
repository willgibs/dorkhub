/* ================= keys: free pages, your own key, and (soon) Pro =================
   No accounts for reading. The free pages are counted on the server; a reader's own key is
   kept in this browser only and sent with each request. */
import { PROVIDERS, findModel, modelsFor, pageCost } from '../shared/models.js';
import { TRIAL_PAGES } from 'dorkhub:build';
import { $, auth, errText, esc, pagesLeft, reducedMotion, saveAuth, toast, write } from './02-util.js';
import { ic } from './03-icons.js';
import { curPage } from './04-pages.js';
import { generate } from './05-render.js';
import { KEY_FIX } from './06-page-end.js';
import { lampsHTML, openSheet, sheet } from './08-sheets.js';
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
/** what is true now, said first and large: how many pages are left, or whose key writes them */
function nowOf() {
  const k = auth.byok, n = pagesLeft();
  if (k) { const m = findModel(k.model); return ['Writing with your own key', '', `${esc(m.name)} writes your pages, for about ${cents(pageCost(m))} each, billed by ${k.provider === 'gateway' ? 'Vercel' : esc(PROVIDERS[k.provider].name)}. Peeks and quizzes use it too, for less.`]; }
  return n > 0 ? [`${n} free page${n === 1 ? '' : 's'}${n < TRIAL_PAGES ? ' left' : ''}`, lampsHTML(n, TRIAL_PAGES), `${TRIAL_PAGES} a month on this device, with no account. Pages that are ready, like the front page’s, don’t use them up. Nor do peeks and quizzes.`]
    : ['No free pages left', lampsHTML(0, TRIAL_PAGES), `That was ${TRIAL_PAGES} this month. Pages that are ready still open free, and with a key of your own you can go on now.`];
}
/* one box takes any key: whose it is shows in how it starts */
const makers = () => Object.entries(PROVIDERS).filter(([, p]) => p.enabled);
/** @returns {string} the provider a key belongs to, if it is one we know */
const whose = key => (makers().filter(([, p]) => key.startsWith(p.keyPrefix)).sort((a, b) => b[1].keyPrefix.length - a[1].keyPrefix.length)[0] || [''])[0];
const either = list => list.join(list.length > 2 ? ', ' : ' or ');
const safeHTML = () => `Your key stays in this browser: it goes with each request for a page and is never stored or logged on Dorkhub’s servers. Get one from ${either(makers().map(([, p]) => `<a href="${esc(p.keyAt)}" target="_blank" rel="noopener noreferrer">${esc(p.name)}</a>`))}.`;
export function keysSheet() {
  const k = auth.byok, models = modelsFor(k ? k.provider : 'gateway'), pick = models.find(m => m.id === k?.model) || models[0], [title, lamps, say] = nowOf();
  openSheet('keys', title, `<div class="ks-now">${lamps}<p>${say}</p></div>
<form id="keyForm" autocomplete="off"><h3>${k ? 'Who writes' : 'Or write with your own key'}</h3>
<div class="tiles" role="radiogroup" aria-label="Who writes your pages">${models.map(m => `<label class="tile"><input type="radio" name="kmodel" value="${m.id}"${m === pick ? ' checked' : ''}><b>${esc(m.name.replace(/^Claude /, ''))}</b><span class="tile-n"><em>${cents(pageCost(m))}</em> a page</span><span class="tile-s">${esc(m.blurb)}</span></label>`).join('')}</div>
<div class="keybox"><label class="sr" for="keyIn">Your API key</label><input id="keyIn" type="password" placeholder="${k ? `Your ${esc(PROVIDERS[k.provider].name)} key. Paste another to change it` : `Paste an ${either(makers().map(([, p]) => esc(p.name)))} key`}" spellcheck="false" autocomplete="off" autocapitalize="off"><button class="go" type="button" data-act="key-save" aria-label="${k ? 'Save' : 'Check and save the key'}" disabled>${ic('arrow')}</button></div>
<p class="fine" id="keyMsg" aria-live="polite">${safeHTML()}</p></form>
<p class="ks-pro">${k ? '<button class="quiet" type="button" data-act="key-forget">Remove my key</button>' : 'Dorkhub Pro is on its way: a monthly allowance of pages, with no key at all.'}</p>`);
  if (!k) setTimeout(() => { if (matchMedia('(hover: hover)').matches) $('#keyIn')?.focus({ preventScroll: true }); }, 60);
}
/** checks a key with whoever gave it, and keeps it: the one typed, or the one there is with another model */
export async function saveKey(btn) {
  const form = $('#keyForm'); if (!form || form.dataset.busy) return;
  const model = $('input[name="kmodel"]:checked', form)?.value, typed = $('#keyIn').value.trim(), key = typed || auth.byok?.key || '', provider = typed ? whose(typed) : auth.byok?.provider || '';
  const P = PROVIDERS[provider], msg = $('#keyMsg'); if (!model) return;
  if (!key) { msg.textContent = 'Paste a key first.'; $('#keyIn').focus(); return; }
  if (!P) { msg.textContent = `That doesn’t look like a key Dorkhub can use. ${makers().map(([, p]) => `${p.name}’s start with ${p.keyPrefix}`).join(', ')}.`; $('#keyIn').focus(); return; }
  form.dataset.busy = 'true'; btn.disabled = true; msg.textContent = `Checking it with ${P.name}…`;
  try {
    await write('check', {}, { key: { provider, model, key } });
    auth.byok = { provider, model, key }; saveAuth(); renderKeyBtn();
    /* another model for the same key is a choice made here, and seen here */
    if (typed) sheet.close(); else keysSheet(); toast(`Saved. New pages are written by ${modelName(model)}.`);
    const cur = curPage(); /* the page that was waiting on a key gets written now */
    if (cur && cur.status === 'error' && ['trial_over', ...KEY_FIX].includes(cur.errorCode)) generate(cur);
  } catch (e) {
    delete form.dataset.busy; btn.disabled = false;
    msg.textContent = e.code === 'bad_key' ? `${P.name} turned that key down. Check it and try again.` : e.code === 'model_unavailable' ? `That key can’t use ${modelName(model)}. Pick another model.` : e.code === 'key_limit' ? 'That key works, but it’s out of credit or rate-limited right now.' : errText(e.code);
  }
}
export function forgetKey() { auth.byok = null; saveAuth(); renderKeyBtn(); sheet.close(); toast('Key removed from this browser.'); }

/* What this module does when the page starts. main.js runs these in order, after every module has loaded. */
export function init() {
document.addEventListener('change', e => { if (/** @type {HTMLInputElement} */ (e.target).name === 'kmodel' && auth.byok && !$('#keyIn').value.trim()) saveKey($('[data-act="key-save"]')); });
/* the box says whose key it is as soon as it can tell, and its arrow comes on */
document.addEventListener('input', e => {
  const at = /** @type {HTMLInputElement} */ (e.target); if (at.id !== 'keyIn') return; const v = at.value.trim(), P = PROVIDERS[whose(v)];
  $('[data-act="key-save"]').disabled = !v; if (P) $('#keyMsg').textContent = `${/^[AEIOU]/.test(P.name) ? 'An' : 'A'} ${P.name} key.`; else $('#keyMsg').innerHTML = safeHTML();
});
document.addEventListener('submit', e => { if (/** @type {HTMLElement} */ (e.target).id === 'keyForm') { e.preventDefault(); const b = $('[data-act="key-save"]'); if (b) saveKey(b); } });
}
