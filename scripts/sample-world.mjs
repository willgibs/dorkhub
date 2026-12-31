// Your world as it is for someone who has read a while, to look at on a preview or a dev server, where there is none: /sample
// fills the browser with pages kept ready, read along believable trails. Production is built without it (scripts/build.mjs).
import { parseArticle } from '../src/shared/article.js';
import { linksFrom, pageId, topicKey } from '../src/shared/world.js';
import { THREADS } from '../lib/front.js';

export const SIZES = [1, 4, 12, 40, 80];
const STARTS = ['Black holes', 'Octopuses', 'Pompeii', 'Enigma machine', 'Why is ice slippery?', 'Mona Lisa', 'DNA', 'Tulip mania', 'Rubik’s Cube', 'Stonehenge', 'Dreams', 'Fireworks'].map(topicKey);

/** A reader's store after `n` pages over the last 20 days, a sitting at a time, each page reached from the one before where
    there is a way. The same for the same `n`. @param {{ title: string, text: string }[]} ready @param {number} n @param {{ now?: number, settings?: any }} [o] */
export function sampleWorld(ready, n, { now = Date.now(), settings = {} } = {}) {
  let seed = 5; const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const all = new Map(ready.map(({ title, text }) => { const A = parseArticle(text, false); return [topicKey(title), { title, text, A, links: linksFrom(A, { title, req: { title } }) }]; }));
  const near = (/** @type {string} */ k) => [...(all.get(k)?.links || []).map((/** @type {any[]} */ l) => l[0]), ...THREADS.flatMap(({ a, b }) => (topicKey(a) === k ? [topicKey(b)] : topicKey(b) === k ? [topicKey(a)] : []))];
  /** @type {Record<string, any>} */ const pages = {}; /** @type {any[]} */ const trails = []; const read = new Set(); const fresh = (/** @type {string} */ k) => all.has(k) && !read.has(k); const count = Math.min(n, all.size); let at = now - 20 * 864e5;
  while (read.size < count) {
    const steps = []; const long = Math.min(count - read.size, 2 + Math.floor(rnd() * 8)); let here = '', from = null;
    for (let i = 0; i < long; i++) {
      const ways = here ? near(here).filter(fresh) : []; let to = ways[Math.floor(rnd() * ways.length)]; const start = !to; if (start) { if (i > 3) break; to = STARTS.find(fresh) || [...all.keys()].find(fresh) || ''; }
      const p = all.get(to); if (!p) break; read.add(to); const req = { title: p.title, lens: 'encyclopedic', q: /\?$/.test(p.title), ctx: '', bridge: null }, id = pageId(req);
      pages[id] = { id, req, title: p.title, status: 'done', text: p.text, deck: p.A.deck, kind: p.A.kind, shelf: p.A.shelf, hint: null, first: at, last: at, saved: rnd() < .15 ? at + 6e4 : 0, links: p.links };
      steps.push([id, at, start ? null : from, start ? 'start' : 'link']); from = id; here = to; at += (3 + rnd() * 6) * 6e4;
    }
    trails.unshift({ id: `t${trails.length}`, steps }); at = Math.min(at + Math.max(4e6, (now - at) / Math.max(2, (count - read.size) / 4) * (.5 + rnd())), now - 36e5 + read.size * 1e4);
  }
  return { v: 1, pages, trails, current: trails[0]?.steps.at(-1)[0] || null, settings: { lens: 'encyclopedic', ...settings } };
}

export const samplePage = () => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>A sample world</title>
<style>body{max-width:34em;margin:12vh auto;padding:0 24px;font:16px/1.5 system-ui;background:#08080a;color:#ececee}p{color:#a5a5ad}button{margin:0 8px 8px 0;padding:10px 18px;border:0;border-radius:99px;background:#ececee;color:#111;font:600 15px system-ui;cursor:pointer}button.no{background:none;color:#ececee;box-shadow:inset 0 0 0 1px #45454d}</style></head>
<body><h1>A sample world</h1><p>Not on dorkhub.com, only here: this browser is filled with pages already read, so Your world can be looked at as it is after a while. It replaces what this browser has read on this address.</p>
<p>${SIZES.map(n => `<button data-n="${n}">${n} ${n === 1 ? 'topic' : 'topics'}</button>`).join('')}<button class="no" data-n="0">Empty it</button></p>
<script>document.addEventListener('click', async e => { const b = e.target.closest('button'); if (!b) return; const n = b.dataset.n; b.textContent = 'One moment'; if (n === '0') localStorage.removeItem('dorkhub:world:v1'); else localStorage.setItem('dorkhub:world:v1', await (await fetch('/sample/' + n + '.json')).text()); location.href = '/world'; });</script></body></html>
`;
