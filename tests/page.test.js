// The built site: every known address has a page that says what it is, everything a page asks for ships with it, and a first
// visit stays light.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { before, test } from 'node:test';
import { gzipSync } from 'node:zlib';
import { CARDS, FOOT } from '../lib/front.js';
import { GENERIC, images, knownPages } from '../lib/share.js';
import { count, onlyPlace } from '../src/app/18-count.js';
import { buildSite } from '../scripts/build.mjs';
import { firstStyles, rulesOf } from '../scripts/first-styles.mjs';

const out = mkdtempSync(join(tmpdir(), 'dh-site-')), read = (/** @type {string} */ f) => readFileSync(join(out, f), 'utf8');
const vercel = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));
/** what a head says, by property or name @param {string} html */
const tags = html => Object.fromEntries([...html.matchAll(/<meta (?:property|name)="([^"]+)" content="([^"]*)">/g)].map(m => [m[1], m[2].replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&')]));
before(() => buildSite(out, { VERCEL_ENV: 'production', VERCEL_PROJECT_PRODUCTION_URL: 'dorkhub.com' }));

const VIEW = /<main id="view" tabindex="-1">([\s\S]*?)<p class="late">/;

test('each known page is the same page under a head of its own, and arrives with its first screen drawn', async () => {
  const here = /<script type="application\/json" id="here">(.*)<\/script>\n/, index = read('index.html'), front = tags(index), plain = read('page.html');
  /* the page but for what it arrives with: its text, and its first screen */
  const same = (/** @type {string} */ h) => h.slice(h.indexOf('<body')).replace(here, '').replace(/<link rel="stylesheet"[^>]*>\n/, '').replace(VIEW, '').replace(/<body class="[^"]*">/, '');
  assert.equal(front['og:title'], GENERIC.title); assert.ok(front['og:image'].endsWith(`/share/${GENERIC.image}`) && !front.robots, 'the front page stays findable');
  for (const p of await knownPages()) {
    const html = read(`${p.word}.html`), t = tags(html), im = images().pages[p.word];
    const view = VIEW.exec(html)?.[1] || ''; assert.ok(view.includes('class="a-title') && view.includes('class="deck') && html.includes(` data-at="${p.path}"`), `${p.title} arrives drawn, for its own address`);
    assert.equal(same(html), same(plain), p.word); assert.equal(JSON.parse(here.exec(html)?.[1] || '""'), p.text, `${p.title} brings its own text`); assert.ok(html.includes(`<title>${p.title.replace(/'/g, '&#39;')}: dorkhub</title>`) || html.includes(`<title>${p.title}: dorkhub</title>`), p.title);
    assert.deepEqual([t['og:title'], t.robots, t['og:url'].endsWith(p.path), t['og:image'].endsWith(`/share/${im ? im.file : GENERIC.image}`)], [p.title, 'noindex', true, true], p.title);
    assert.equal(html.includes(`/covers/${p.word}-wide-lit.webp`), CARDS.some(c => c.t === p.title), `${p.title} fetches its cover first, if it has one`);
  }
});

test('the front page arrives drawn; an address with no page of its own arrives with nothing drawn', async () => {
  const view = VIEW.exec(read('index.html'))?.[1] || ''; assert.match(view, /<h1[^>]*>Learn about /); assert.match(view, /\d+ free pages</);
  /* its cards and the index at its foot name every page there is, but for the few the index leaves out for their length */
  for (const p of await knownPages()) assert.equal(view.includes(`href="${p.path}"`), FOOT[p.title] !== '', `the front page leads to ${p.title}`);
  /* it is dark in either theme, from the first frame; a page is in the reader's */
  const front = read('index.html'); assert.match(front, /<html[^>]* data-theme="dark"/); assert.equal(front.match(/name="theme-color" content="#050506"/g)?.length, 2);
  for (const f of ['black-holes.html', 'page.html']) { assert.doesNotMatch(read(f), /<html[^>]* data-theme/); assert.match(read(f), /content="#FCFCFB" media="\(prefers-color-scheme: light\)"/); }
  const plain = read('page.html'); assert.equal(VIEW.exec(plain)?.[1], ''); assert.match(plain, /blocking="render"/); assert.doesNotMatch(plain, /data-at=/);
  for (const r of vercel.rewrites) assert.ok(r.has || r.destination === '/page', `${r.source} serves the page with nothing drawn`);
});

test('all a page asks for ships with it, and nothing runs or loads from anywhere else', () => {
  assert.ok(!existsSync(join(out, 'sample.html')) && !existsSync(join(out, 'sample')), 'the sample worlds are for previews');
  const html = read('index.html'), css = readdirSync(join(out, 'assets')).filter(f => f.endsWith('.css')).map(f => read(`assets/${f}`)).join('');
  const asked = [...html.matchAll(/(?:src|href)="(\/[^"]*\.[a-z0-9]+)"/g), ...css.matchAll(/url\("?(\/[^)"]+)/g)].map(m => m[1]); assert.ok(asked.length > 5);
  for (const f of asked) assert.ok(existsSync(join(out, f)), f);
  /* one script runs from inside the page, and the policy names it by its hash */
  const inside = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => createHash('sha256').update(m[1]).digest('base64')); assert.equal(inside.length, 1);
  assert.ok(html.includes(`http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'sha256-${inside[0]}';`));
  assert.doesNotMatch(html, /<script(?!>|[^>]*\ssrc=|[^>]*application\/json)|\son[a-z]+="|(?:src|href)="(?:https?:)?\/\//, 'the policy would block it');
});

/* the front page itself is some 20 KB of it: its first screen, its cards, its index, and the styles they need. What only a wide
   screen has, its horizon, is counted, and a phone doesn't load it */
test('a first visit loads less than 145 KB of page, script and style, compressed', () => {
  const html = read('index.html'), n = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map(m => m[1]).filter((f, i, all) => all.indexOf(f) === i).reduce((s, f) => s + gzipSync(readFileSync(join(out, f))).length, gzipSync(html).length);
  assert.ok(n < 145 * 1024, `${(n / 1024).toFixed(0)} KB`); assert.match(html, /<link rel="preload" href="\/assets\/13-globe-near-[^"]+" as="script" crossorigin media="\(min-width:1100px\)">/);
});

test('a page brings the styles its first screen needs, and no others', () => {
  const css = '.a{color:red}.a .b,.c{top:0}.d:not(.x){left:0}#e::before{content:"}{"}@media (min-width:9px){.f{top:0}.a{top:1px}}@media print{.f{top:0}}@keyframes in{from{top:0}}@keyframes out{to{top:0}}.a:hover{animation:in 1s}[data-w] :is(.x,.y){top:0}p{margin:0}';
  assert.equal(firstStyles(rulesOf(css), '<p class="a d"><i id="e"></i></p>'), '.a{color:red}.d:not(.x){left:0}#e::before{content:"}{"}@media (min-width:9px){.a{top:1px}}[data-w] :is(.x,.y){top:0}p{margin:0}');
  assert.equal(firstStyles(rulesOf('.a{top:0}.a:hover,.a:focus-visible{top:1px}.a:hover,#e{left:0}@keyframes in{from{top:0}}.a:not(:hover){animation:in 1s}@media (min-width:9px){.a{top:2px}#e{top:0}}'), '<p class="a" id="e"></p>', (s, within) => within.includes('9px') && s === '.a'), '.a{top:0}.a:hover,#e{left:0}@keyframes in{from{top:0}}.a:not(:hover){animation:in 1s}@media (min-width:9px){#e{top:0}}', 'what answers the pointer, or can wait, comes with the rest');
  assert.throws(() => rulesOf('.a{color:red'), /can't be read/);
  const inside = (/** @type {string} */ f) => /<style>([\s\S]*?)<\/style>/.exec(read(f))?.[1] || ''; assert.ok(inside('index.html').includes('.cbox{') && !inside('index.html').includes('.deck{') && inside('black-holes.html').includes('.deck{') && !inside('black-holes.html').includes('.cbox{'));
  assert.equal(inside('page.html'), '', 'a page with nothing drawn waits for all of them');
});

/* a character is in one of the font's files, never two, and the file every page waits for has what scripts/fonts.sh put in it */
test('the font files share out the characters between them', () => {
  const chars = (/** @type {string} */ list) => new Set(list.split(',').flatMap(r => { const [a, b] = r.trim().slice(2).split('-').map(x => parseInt(x, 16)); return Array.from({ length: (b || a) - a + 1 }, (_, i) => a + i); }));
  const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8'), of = (/** @type {string} */ f) => chars(new RegExp(`${f}\\) format\\("woff2"\\);unicode-range:([^}]+)}`).exec(css)?.[1] || '');
  const basic = of('inter-v20-basic.woff2'), more = of('inter-v20-more.woff2'), made = chars(/--unicodes='([^']+)'/.exec(readFileSync(new URL('../scripts/fonts.sh', import.meta.url), 'utf8'))?.[1] || '');
  assert.deepEqual([...basic].sort(), [...made].sort()); assert.ok(basic.size > 150 && ![...basic].some(c => more.has(c))); for (const c of 'Aéö’—…¶') assert.ok(basic.has(c.codePointAt(0) || 0), c);
  assert.ok(read('index.html').includes('href="/fonts/inter-v20-basic.woff2" as="font"'), 'it is asked for first');
});

/* Vercel serves files first, then these rewrites */
test('every address a page can have serves the page, says noindex, and catches nothing else', () => {
  const re = (/** @type {string} */ s) => new RegExp(`^${s.replace(/\/:([a-z]+)\*/g, '(?:/[^/]+)*').replace(/:([a-z]+)/g, '[^/]+')}$`);
  const plain = vercel.rewrites.filter((/** @type {any} */ r) => !r.has).map((/** @type {any} */ r) => re(r.source)), served = (/** @type {string} */ p) => plain.some((/** @type {RegExp} */ r) => r.test(p));
  const header = (/** @type {string} */ p, /** @type {string} */ key) => vercel.headers.filter((/** @type {any} */ h) => re(h.source).test(p)).flatMap((/** @type {any} */ h) => h.headers).find((/** @type {any} */ h) => h.key === key)?.value || '';
  for (const p of ['/black-holes', '/world', '/connect/tulip-mania/radiocarbon-dating', `/${encodeURIComponent('ブラックホール')}`, '/trail/black-holes/supernovas']) assert.ok(served(p) && /noindex/.test(header(p, 'X-Robots-Tag')), p);
  for (const p of ['/', '/api', '/fonts', '/a/b', '/robots.txt', '/wp-login.php', '/connect/a']) assert.ok(!served(p), p);
  assert.equal(header('/', 'X-Robots-Tag'), ''); assert.match(header('/api/write', 'X-Robots-Tag'), /noindex/);
  assert.match(header('/fonts/x.woff2', 'Cache-Control'), /immutable/);
  /* kept a year and checked daily: a file a browser found missing between two deployments is asked for again */
  assert.match(header('/assets/app-x.js', 'Cache-Control'), /max-age=86400, stale-while-revalidate=31536000/);
});

/* the front page's foot promises it: visits are counted, what is read is not */
test('a counted visit says what kind of page was opened, never which', () => {
  const sent = (/** @type {string} */ url) => onlyPlace({ type: 'pageview', url })?.url ?? null;
  assert.equal(sent('https://dorkhub.com/page/new'), 'https://dorkhub.com/page/new'); assert.equal(sent('https://dorkhub.com/world?x=1#black-holes'), 'https://dorkhub.com/world');
  for (const url of ['https://dorkhub.com/black-holes', 'https://dorkhub.com/connect/a/b', 'https://dorkhub.com/page/new/umami', 'https://dorkhub.com/trail/a/b', 'https://dorkhub.com/?q=umami']) assert.ok([null, 'https://dorkhub.com/'].includes(sent(url)), url);
  assert.doesNotThrow(() => count('/page/new'), 'off the live site, nothing is loaded and nothing is sent');
  assert.ok(!read('index.html').includes('insights'), 'nor is it in the page itself');
});
