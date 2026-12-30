import { capFirst, clip, keyOf, panelLines, parseArticle, plain } from '../shared/article.js';
import { routeOf } from '../shared/world.js';
import { kattr } from './01-data.js';
import { $, esc, toast } from './02-util.js';
import { show } from './08-pop.js';
import { CUR, curTrail, pageOf, trailPages } from './04-pages.js';

export let sheet;
/** what fills the sheet: its name (data-sheet, which the stylesheet lays it out by), its title, and what is in it
    @param {string} name @param {string} title @param {string} bodyHTML @param {string} [footHTML] */
export function openSheet(name, title, bodyHTML, footHTML = '') {
  sheet.dataset.sheet = name; $('#sheetTitle').textContent = title; $('#sheetBody').innerHTML = bodyHTML; $('#sheetFoot').innerHTML = footHTML; $('#sheetFoot').hidden = !footHTML;
  show(sheet);
}
/** lamps: one a thing there is, lit for as many as are left, or got */
export const lampsHTML = (on, of) => `<span class="lamps" aria-hidden="true">${Array.from({ length: of }, (_, i) => `<i${i < on ? ' class="on"' : ''}></i>`).join('')}</span>`;
/* the trail the sheet is about: its Recap and Share act on that one, which may be an older trail than yours now */
let ABOUT = null;
export const sheetTrail = () => (sheet.open && ABOUT) || curTrail();

/* ================= your trail: how you got here, step by step ================= */
const VIA = { start: 'where you started', link: 'a link on', card: 'kept exploring from', question: 'a question on', ask: 'asked on', select: 'selected on', search: 'searched for', world: 'from Your world', connect: 'connecting', around: 'around', sketch: 'a sketch of' /* trails from before sketches were dropped */, peek: 'a peek on', index: 'from your index', trail: 'from your trail' };
function viaLine(step) {
  const [, at, from, via] = step; const f = pageOf(from); const when = new Date(at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const how = VIA[via] || 'opened'; const needsFrom = !['start', 'search', 'world', 'index', 'trail'].includes(via);
  return [`${esc(capFirst(how))}${needsFrom && f ? ` ${esc(clip(f.title, 40))}` : ''}`, esc(when)];
}
function trailHTML(t) {
  const steps = t.steps.filter(s => pageOf(s[0]));
  /* a thread from each page to the next, in the colour of what it leaves; the last is where you stand */
  return `<ol class="trail-list">${steps.map((s, i) => { const p = pageOf(s[0]), [how, when] = viaLine(s), here = i === steps.length - 1 && p.id === CUR && t === curTrail(); return `<li${kattr(p.kind || (p.hint && p.hint.kind))}><a href="${esc(routeOf(p.req))}" data-goto="${esc(p.id)}"${here ? ' aria-current="page"' : ''}><b>${esc(p.title)}</b><time>${when}</time><span>${how}${here ? ', and where you are' : ''}</span></a></li>`; }).join('')}</ol>`;
}
export function trailSheet(t = curTrail()) {
  if (!t || !t.steps.length) { toast('Your trail starts with your first page.'); return; }
  ABOUT = t;
  openSheet('trail', 'How you got here', trailHTML(t), `<a class="btn glow" href="/world?trail=${esc(t.id)}">See it in Your world</a><button class="btn ghost" type="button" data-act="recap">Recap this trail</button><button class="btn ghost" type="button" data-act="share-trail">Share this trail</button>`);
}

/* ================= export: the trail you're on, as Markdown ================= */
function trailMarkdown(t = curTrail()) {
  const pages = trailPages(t).filter(p => p.text && (p.status === 'done' || p.status === 'partial'));
  const out = [`# Dorkhub: ${pages.length ? pages[0].title : 'a trail'}`, '', `${pages.length} page${pages.length === 1 ? '' : 's'}, ${new Date(t ? t.steps[0][1] : Date.now()).toDateString()}. Written by AI; verify before quoting.`, ''];
  const kept = pages.filter(p => p.keep); if (kept.length) out.push(...kept.map(p => `- **${p.title}**: ${p.keep}`), '');
  for (const p of pages) {
    const A = parseArticle(p.text);
    out.push(`## ${A.title || p.title}`, '');
    if (A.deck) out.push(`> ${plain(A.deck)}`, '');
    const pl = panelLines(A); pl.forEach(l => out.push(`- ${plain(l)}`)); if (pl.length) out.push('');
    A.blocks.forEach(b => out.push(b.t === 'h' ? `**${plain(b.s)}**` : b.t === 'li' ? `- ${plain(b.s)}` : plain(b.s), ''));
  }
  return out.join('\n');
}
export const fileSlug = s => keyOf(s).replace(/\s+/g, '-').slice(0, 40) || 'dorkhub';
export function saveFile(name, data, type = 'text/markdown;charset=utf-8') {
  const url = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type }));
  const a = document.createElement('a'); a.href = url; a.download = name; a.hidden = true;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 10000);
  toast('Saved to your downloads.');
}
export function exportTrail() {
  const t = curTrail(); const first = t && trailPages(t)[0];
  if (!first) { toast('Read a page first, then export your trail.'); return; }
  saveFile(`${fileSlug(first.title)}-trail.md`, trailMarkdown(t));
}

/* What this module does when the page starts. main.js runs these in order, after every module has loaded. */
export function init() {
sheet = $('#sheet');
/* The close event is queued, so it can arrive after the sheet was already reopened for something new. */
sheet.addEventListener('close', () => { if (!sheet.open) ABOUT = null; });
$('#sheetX').addEventListener('click', () => sheet.close());
}
