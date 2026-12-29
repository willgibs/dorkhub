// The pictures a shared link shows, 1200 × 630: one for every page known before anyone asks (lib/share.js), and
// the front page's. Each is laid out like a front-page card, its kind and title in the corner and the topic's line
// under them: a topic's cover, lit, or the drawing its page opens with, finished and still; else the page's Wikipedia
// lead picture, credited; else the words alone, in the kind's colour. Rendered in Chromium from the built page itself, so
// a drawing is the real one (Magnets' filings are drawn on a canvas), then kept in src/static/share/ with their index,
// which the build and api/share read. Not part of the build: Vercel has no browser. Run it after a page is written.
//   node scripts/share.mjs                      the pictures missing or out of date
//   node scripts/share.mjs --all                every picture again
//   node scripts/share.mjs "Black holes" …      those pages' pictures again
// Needs Chromium (npx playwright install chromium) and, for the lead pictures, the network (Wikipedia, with the
// generic User-Agent lib/picture.js sends).
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CARDS, PLATES } from '../lib/front.js';
import { handlePicture, lookup } from '../lib/picture.js';
import { GENERIC, images, knownPages } from '../lib/share.js';
import { topicKey } from '../src/shared/world.js';
import { buildSite } from './build.mjs';

const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require('playwright')); } catch { console.error('Playwright is missing: run npm install, then npx playwright install chromium'); process.exit(1); }
const root = fileURLToPath(new URL('..', import.meta.url));
const pub = join(root, 'node_modules', '.cache', 'dorkhub-share'), dir = join(root, 'src', 'static', 'share');
const args = process.argv.slice(2); const all = args.includes('--all'); const asked = new Set(args.filter(a => !a.startsWith('--')).map(topicKey));

/* Pages whose lead picture shouldn't travel on a link: the Great Emu War's is a dead emu (it is kept off the dice for
   that too), Tsunamis' is people running from the wave of 2004, and the rest are diagrams and maps this frame would cut
   through the words of. They get the words alone. */
const NO_PICTURE = new Set(['great emu war', 'tsunamis', 'big bang', 'earthquakes', 'fungal networks', 'mariana trench'].map(topicKey));
/* A cover fills the frame with its article's wide picture, whose subject stands to the right, dark behind the words. How
   anything else sits there is set by eye: the Enigma, Stonehenge and the eclipse, their light beside the words, and the
   drawings five pages open with, without what only works on the page (a control, a reading). */
const COVER = (/** @type {string} */ word) => `.cv-lit{content:url(/covers/${word}-wide-lit.webp);object-position:100% 0}.wc-art::after{background:linear-gradient(to right,rgba(6,7,11,.94),rgba(6,7,11,.74) 36%,rgba(6,7,11,0) 70%)}`;
const ART = {
  'enigma-machine': '.wc-art{left:270px;right:-30px;top:-55px;bottom:auto;height:914px;-webkit-mask-image:linear-gradient(to right,transparent 2%,#000 34%);mask-image:linear-gradient(to right,transparent 2%,#000 34%)}.cv-lit{content:url(/covers/enigma-machine-square-lit.webp)}.wc-art::after{display:none}',
  stonehenge: '.wc-art{left:500px;-webkit-mask-image:linear-gradient(to right,transparent 2%,#000 30%);mask-image:linear-gradient(to right,transparent 2%,#000 30%)}.cv-lit{content:url(/covers/stonehenge-square-lit.webp)}.wc-art::after{display:none}',
  'solar-eclipses': '.wc-art{left:200px}.cv-lit{content:url(/covers/solar-eclipses-wide-lit.webp);object-position:62% 0}.wc-art::after{background:linear-gradient(to right,rgba(6,7,11,1),rgba(6,7,11,0) 22%)}',
  origami: '.wc-art{transform:translate(300px,100px) scale(1.08)}',
  magnets: '.wc-art{-webkit-mask-image:radial-gradient(ellipse 640px 210px at 300px 115px,transparent 58%,#000 100%);mask-image:radial-gradient(ellipse 640px 210px at 300px 115px,transparent 58%,#000 100%)}',
  'rubiks-cube': '.wc-art{left:600px;top:30px;right:20px;bottom:30px}.rb-n{left:-532px;bottom:64px;font-size:34px}.rb-cap{left:-532px;bottom:34px;font-size:19px}',
  'giant-squid': '.wc-art{left:560px}.wc-line{max-width:470px}',
  infinity: '.wc-art{left:520px;top:0;right:-10px;bottom:-10px}',
};
/* The frame: the card's own look, scaled up for a picture seen small in a message */
const FRAME = `
body.sharing{overflow:hidden;background:var(--surface)}
body.sharing>:not(.share-frame){display:none!important}
.share-frame{position:fixed!important;left:0;top:0;width:1200px!important;height:630px!important;z-index:9;margin:0!important;border-radius:0!important;box-shadow:none!important;transform:none!important}
.share-frame .wc-cap{position:relative;z-index:2;max-width:700px;padding:58px 68px 0}
.share-frame .wc-kind,.share-frame .wc-kind .kind{font-size:19px;letter-spacing:.09em}
.share-frame .wc-t{margin-top:16px;font-size:68px;line-height:1.02;letter-spacing:-.03em}
.share-frame .wc-line{margin:20px 0 0;max-width:600px;font:500 30px/1.32 var(--f-ui);letter-spacing:-.01em;color:var(--mute);text-wrap:pretty}
.share-frame.wc-night .wc-cap{text-shadow:0 0 18px #06070B,0 0 6px #06070B,0 0 2px #06070B}
.share-frame .wc-open{display:none}
.share-frame .wc-cr{position:absolute;left:68px;bottom:44px;z-index:2;font-size:17px;color:var(--faint)}
.share-frame.sf-pic .wc-cap{max-width:640px}
.share-frame.sf-pic .wc-art{inset:0 0 0 auto;width:500px;background:var(--sunken)}
.share-frame.sf-pic .wc-art img{display:block;width:100%;height:100%;object-fit:cover}
.share-frame.sf-pic .wc-cr{max-width:560px}
.share-frame.sf-type{background:color-mix(in srgb,var(--kc,var(--acc)) 5%,var(--surface))}
.share-frame.sf-type .wc-cap{max-width:1000px;padding-top:150px}
.share-frame.sf-type .wc-t{font-size:92px}
.share-frame.sf-type .wc-line{max-width:880px;font-size:38px}
.share-frame .sf-mark{position:absolute;left:68px;top:52px;margin:0;font:500 30px/1 Doto,monospace;color:var(--faint)}
.share-frame.sf-front .sf-mark{color:var(--ink)}
`;

/* ---------- what to make ---------- */
/* Wikimedia, slowly: one request at a time, at least 2 s apart (Commons rate-limits quick loops). A refusal (429) or a
   failed lookup stops the run where it is, keeping the pictures made so far: run it again later, never in a loop. */
let last = 0, refused = 0;
/** @type {typeof fetch} */
const paced = async (url, init) => {
  const wait = last + 2000 - Date.now(); if (wait > 0) await new Promise(r => setTimeout(r, wait));
  try { const r = await fetch(url, init); if (r.status === 429) refused++; return r; } finally { last = Date.now(); }
};
const known = await knownPages(); const have = images();
const cards = new Set([...CARDS, ...PLATES].map(c => topicKey(c.t))), covers = new Set(CARDS.map(c => topicKey(c.t)));
const due = known.filter(p => {
  const im = have.pages[p.word]; if (all || asked.has(p.key) || !im || !existsSync(join(dir, im.file))) return true;
  return im.line !== p.line || im.title !== p.title || im.kind !== p.kind || (im.from === 'card') !== cards.has(p.key);
});
const front = all || asked.has(topicKey('dorkhub')) || !have.generic || !existsSync(join(dir, have.generic.file));
if (!due.length && !front) { console.log('Every known page has its picture. (--all makes them all again.)'); process.exit(0); }

/* the built page, as the site serves it */
await buildSite(pub);
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.txt': 'text/plain', '.webp': 'image/webp' };
const base = 'https://dorkhub.test';
const browser = await chromium.launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])] });
const ctx = await browser.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1, reducedMotion: 'reduce', colorScheme: 'light' });
await ctx.route('**/*', async route => {
  const u = new URL(route.request().url());
  if (u.origin !== base) return route.abort();
  if (u.pathname === '/api/picture') { const r = await handlePicture(new Request(u, { headers: { 'sec-fetch-site': 'same-origin' } }), { fetch: paced }); return route.fulfill({ status: r.status, headers: Object.fromEntries(r.headers), body: Buffer.from(await r.arrayBuffer()) }); }
  if (u.pathname.startsWith('/api/')) return route.fulfill({ status: 204, body: '' });
  const f = join(pub, u.pathname === '/' ? 'index.html' : extname(u.pathname) ? decodeURIComponent(u.pathname) : `${u.pathname.slice(1)}.html`);
  if (!f.startsWith(pub) || !existsSync(f) || !extname(f)) return route.fulfill({ status: 404, body: '' });
  return route.fulfill({ status: 200, headers: { 'content-type': TYPES[/** @type {keyof typeof TYPES} */ (extname(f))] || 'application/octet-stream' }, body: readFileSync(f) });
});
const page = await ctx.newPage();
page.on('pageerror', e => console.error(`page error: ${e.message}`));
const open = async (path = '/', there = '#ways .wc') => { await page.goto(`${base}${path}`); await page.waitForSelector(there); await page.evaluate(() => document.fonts.ready); await page.addStyleTag({ content: FRAME }); };
await open();

mkdirSync(dir, { recursive: true });
const index = { v: 1, pages: { ...have.pages }, generic: have.generic };
/** @param {string} file */
const shoot = async file => { await page.waitForTimeout(250); const buf = await page.screenshot({ clip: { x: 0, y: 0, width: 1200, height: 630 }, ...(file.endsWith('.png') ? { type: 'png' } : { type: 'jpeg', quality: 86 }) }); writeFileSync(join(dir, file), buf); return buf.length; };
const say = (/** @type {string} */ what, /** @type {string} */ file, /** @type {number} */ n) => console.log(`${what.padEnd(30)} ${file.padEnd(32)} ${(n / 1024).toFixed(0)} KB`);
const drop = (/** @type {Record<string, any> | undefined} */ old, /** @type {string} */ file) => { if (old && old.file !== file && existsSync(join(dir, old.file))) rmSync(join(dir, old.file)); };

for (const p of due) {
  const card = cards.has(p.key); let from = 'type', file = `${p.word}.png`, alt = `${p.title}: ${p.line}`, credit = '';
  if (card) {
    from = 'card'; file = `${p.word}.jpg`;
    /* a cover is on the front page; a drawing is on its own page, which is opened for it */
    await open(...(covers.has(p.key) ? [] : /** @type {[string, string]} */ ([p.path, `.a-plate .wc[data-card="${p.word}"] svg`])));
    alt = await page.evaluate(({ slug, kind, title, line, css }) => {
      /* the card itself, moved into the frame, so the page lays its drawing out again at the frame's size (the fold's
         faces, the filings on their canvas) */
      document.querySelectorAll('.share-frame').forEach(e => e.remove());
      const f = /** @type {HTMLElement} */ (document.querySelector(`.wc[data-card="${slug}"]`)); f.classList.remove('armed', 'playing', 'wc-plate'); f.classList.add('share-frame', 'seen');
      if (!f.querySelector('.wc-cap')) f.insertAdjacentHTML('beforeend', `<div class="wc-cap"><p class="wc-kind"><span class="kind" data-kind="${f.dataset.kind}">${kind[0].toUpperCase()}${kind.slice(1)}</span></p><h3 class="wc-t">${title}</h3></div>`);
      f.querySelectorAll('img').forEach(i => { i.loading = 'eager'; });
      const line_ = document.createElement('p'); line_.className = 'wc-line'; line_.textContent = line; f.querySelector('.wc-cap')?.appendChild(line_);
      const st = document.createElement('style'); st.className = 'sf-art'; st.textContent = css.replace(/(^|\})([^{}]+)\{/g, (m, a, sel) => `${a}${sel.split(',').map(s => s.trim() === '&' ? '.share-frame' : `.share-frame ${s.trim().replace(/^&/, '')}`).join(',')}{`);
      document.querySelectorAll('style.sf-art').forEach(e => e.remove()); document.head.appendChild(st);
      document.body.appendChild(f); document.body.classList.add('sharing'); dispatchEvent(new Event('resize'));
      const art = f.querySelector('.wc-art [role="img"][aria-label], .wc-art [role="group"][aria-label], .wc-art img[alt]');
      return `${title}, ${/^[aeiou]/.test(kind) ? 'an' : 'a'} ${kind}: ${line} ${art ? art.getAttribute('aria-label') || art.getAttribute('alt') : ''}`.trim();
    }, { slug: p.word, kind: p.kind, title: p.title, line: p.line, css: ART[/** @type {keyof typeof ART} */ (p.word)] ?? COVER(p.word) });
    await page.waitForTimeout(600);
  } else {
    const trouble = { failed: false };
    const pic = NO_PICTURE.has(p.key) || p.nopic ? null : await lookup(paced, p.own, trouble);
    if (trouble.failed || refused) { console.log(`${p.title}: Wikimedia ${refused ? 'refused (429)' : 'failed'}, so the run stops here; the pictures above are made`); break; }
    if (pic) { from = 'picture'; file = `${p.word}.jpg`; credit = [pic.credit || 'Wikimedia Commons', pic.license].filter(Boolean).join(' · '); alt = `${p.title}: ${p.line} The picture: ${pic.desc || pic.alt}`; }
    /* a picture whose original is under 960 px wide comes whole (the page shows it at 500), so it stays sharp here */
    const big = pic ? (/&w=500$/.test(pic.src) ? `${pic.src}&o=1` : pic.src) : '';
    const shown = await page.evaluate(({ kind, title, line, src, small, credit, from }) => {
      document.querySelectorAll('.share-frame,style.sf-art').forEach(e => e.remove()); document.documentElement.dataset.theme = 'light';
      const k = { concept: 'concept', idea: 'concept', phenomenon: 'phenomenon', mechanism: 'mechanism', technique: 'mechanism', place: 'place', person: 'person', event: 'event', era: 'event', thing: 'thing', creature: 'thing', work: 'thing', mystery: 'mystery' }[kind] || 'concept';
      const f = document.createElement('article'); f.className = `wc share-frame ${from === 'picture' ? 'sf-pic' : 'sf-type'}`; f.dataset.kind = k;
      f.innerHTML = `${src ? '<div class="wc-art"><img alt=""></div>' : '<p class="sf-mark">dorkhub</p>'}<div class="wc-cap"><p class="wc-kind"><span class="kind" data-kind="${k}"></span></p><h3 class="wc-t"></h3><p class="wc-line"></p></div>${credit ? '<p class="wc-cr"></p>' : ''}`;
      /** @type {HTMLElement} */ (f.querySelector('.kind')).textContent = kind[0].toUpperCase() + kind.slice(1);
      /** @type {HTMLElement} */ (f.querySelector('.wc-t')).textContent = title; /** @type {HTMLElement} */ (f.querySelector('.wc-line')).textContent = line;
      if (credit) /** @type {HTMLElement} */ (f.querySelector('.wc-cr')).textContent = credit;
      document.body.appendChild(f); document.body.classList.add('sharing');
      const img = f.querySelector('img'); if (!img) return true;
      /* the largest picture Wikimedia has, else the page's own size; never longer than 15 s. One that won't load (too
         big for the proxy, say: the page drops it too) leaves the words alone */
      return new Promise(done => { setTimeout(() => done(false), 15000); img.onload = () => done(true); img.onerror = () => { img.onerror = () => done(false); img.src = small; }; img.src = src; });
    }, { kind: p.kind || 'concept', title: p.title, line: p.line, src: big, small: pic ? pic.src : '', credit, from });
    if (pic && !shown && refused) { console.log(`${p.title}: Wikimedia refused its picture (429), so the run stops here`); break; }
    if (pic && !shown) { console.log(`${p.title}: its picture didn't load, so the words stand alone`); due.splice(due.indexOf(p) + 1, 0, { ...p, nopic: true }); continue; }
  }
  const n = await shoot(file); drop(have.pages[p.word], file);
  index.pages[p.word] = { file, from, title: p.title, kind: p.kind, line: p.line, alt: alt.replace(/\s+/g, ' ').slice(0, 400), ...(credit ? { credit } : {}) };
  say(p.title, file, n);
}
/* the front page's: a wide screen's first view, whole, without what only works on the page; also what any page without a
   picture of its own shows. Its horizon needs a graphics card (13-globe-body.js), and which thread is lit is left to
   chance there, so chance is fixed here */
if (front) {
  await page.addInitScript(() => { let n = 7; Math.random = () => (n = n * 16807 % 2147483647) / 2147483647; });
  await open(); await page.waitForTimeout(1500);
  await page.addStyleTag({ content: '.top-r,.hero-foot,.hero-cap,.hero-more,.globe-dots,.ckey{visibility:hidden!important}.hero-core{inset:36px 0 30%!important}.hero-core>.s-h{font-size:82px!important}.top .logo{transform:scale(1.35);transform-origin:0 0}' });
  const n = await shoot(GENERIC.image); index.generic = { file: GENERIC.image, from: 'front', alt: GENERIC.alt }; say('the front page', GENERIC.image, n);
}
await browser.close();
/* a page no longer known takes its picture with it */
for (const [w, im] of Object.entries(index.pages)) if (!known.some(p => p.word === w)) { drop(im, ''); delete index.pages[w]; }
writeFileSync(join(dir, 'index.json'), `${JSON.stringify(index, null, 1)}\n`);
console.log(`src/static/share/index.json: ${Object.keys(index.pages).length} pages`);
