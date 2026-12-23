// The built site: every known address has a page that says what it is, everything a page asks for ships with it, and a first
// visit stays light.
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { before, test } from 'node:test';
import { gzipSync } from 'node:zlib';
import { CARDS } from '../lib/front.js';
import { GENERIC, images, knownPages } from '../lib/share.js';
import { count, onlyPlace } from '../src/app/18-count.js';
import { buildSite } from '../scripts/build.mjs';

const out = mkdtempSync(join(tmpdir(), 'dh-site-')), read = (/** @type {string} */ f) => readFileSync(join(out, f), 'utf8');
const vercel = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));
/** what a head says, by property or name @param {string} html */
const tags = html => Object.fromEntries([...html.matchAll(/<meta (?:property|name)="([^"]+)" content="([^"]*)">/g)].map(m => [m[1], m[2].replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&')]));
before(() => buildSite(out, { VERCEL_ENV: 'production', VERCEL_PROJECT_PRODUCTION_URL: 'dorkhub.com' }));

test('each known page is the same page under a head of its own', async () => {
  const here = /<script type="application\/json" id="here">(.*)<\/script>\n/, same = (/** @type {string} */ h) => h.slice(h.indexOf('<body')).replace(here, ''), index = read('index.html'), front = tags(index);
  assert.equal(front['og:title'], GENERIC.title); assert.ok(front['og:image'].endsWith(`/share/${GENERIC.image}`) && !front.robots, 'the front page stays findable');
  for (const p of await knownPages()) {
    const html = read(`${p.word}.html`), t = tags(html), im = images().pages[p.word];
    assert.equal(same(html), same(index), p.word); assert.equal(JSON.parse(here.exec(html)?.[1] || '""'), p.text, `${p.title} brings its own text`); assert.ok(html.includes(`<title>${p.title.replace(/'/g, '&#39;')}: dorkhub</title>`) || html.includes(`<title>${p.title}: dorkhub</title>`), p.title);
    assert.deepEqual([t['og:title'], t.robots, t['og:url'].endsWith(p.path), t['og:image'].endsWith(`/share/${im ? im.file : GENERIC.image}`)], [p.title, 'noindex', true, true], p.title);
    assert.equal(html.includes(`/covers/${p.word}-wide-lit.webp`), CARDS.some(c => c.t === p.title), `${p.title} fetches its cover first, if it has one`);
  }
});

test('all a page asks for ships with it, and nothing runs or loads from anywhere else', () => {
  const html = read('index.html'), css = readdirSync(join(out, 'assets')).filter(f => f.endsWith('.css')).map(f => read(`assets/${f}`)).join('');
  const asked = [...html.matchAll(/(?:src|href)="(\/[^"]*\.[a-z0-9]+)"/g), ...css.matchAll(/url\("?(\/[^)"]+)/g)].map(m => m[1]); assert.ok(asked.length > 5);
  for (const f of asked) assert.ok(existsSync(join(out, f)), f);
  assert.match(html, /http-equiv="Content-Security-Policy" content="default-src 'self';/);
  assert.doesNotMatch(html, /<script(?![^>]*\ssrc=|[^>]*application\/json)|\son[a-z]+=|(?:src|href)="(?:https?:)?\/\//, 'the policy would block it');
});

test('a first visit loads less than 125 KB of script and style, compressed', () => {
  const html = read('index.html'), n = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].reduce((s, m) => s + gzipSync(readFileSync(join(out, m[1]))).length, gzipSync(html).length);
  assert.ok(n < 125 * 1024, `${(n / 1024).toFixed(0)} KB`);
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
