// Checks a deployment end to end:  node scripts/prove.mjs <url> [--spend]
// Free: the page and what it loads, a page written ahead of time, link previews, crawlers, bad requests. With --spend it also
// writes two pages on this device's free trial (a few cents of real tokens): one streams whole and is kept, one is stopped.
import { randomInt } from 'node:crypto';
import { pathToFileURL } from 'node:url';

/** @typedef {{ ok: boolean, name: string, detail: string }} Result */
/** @param {unknown} cond @param {string} why @returns {asserts cond} */
function need(cond, why) { if (!cond) throw new Error(why); }

/** @param {string} url @param {{ spend?: boolean, minChunks?: number, minSpreadMs?: number }} [options] how spread out a page must
    arrive to count as streamed @returns {Promise<Result[]>} */
export async function prove(url, { spend = false, minChunks = 3, minSpreadMs = 150 } = {}) {
  const base = url.replace(/\/+$/, ''); /** @type {Result[]} */ const results = [];
  /** @param {string} name @param {() => Promise<string | void>} fn returns what it saw, or throws to fail */
  const check = async (name, fn) => { try { results.push({ ok: true, name, detail: (await fn()) || '' }); return true; } catch (e) { results.push({ ok: false, name, detail: String(/** @type {any} */ (e)?.message || e) }); return false; } };
  const get = (/** @type {string} */ path, /** @type {RequestInit} */ init = {}) => fetch(base + path, { redirect: 'manual', signal: AbortSignal.timeout(120000), ...init });
  const api = (/** @type {unknown} */ body, cookie = '', /** @type {RequestInit} */ init = {}) => get('/api/write', { method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'application/json', origin: new URL(base).origin, ...(cookie ? { cookie } : {}) }, ...init });
  const page = (/** @type {string} */ title) => ({ task: 'page', input: { title } });
  const left = (/** @type {Response} */ r) => Number(/pages=(\d+)/.exec(r.headers.get('x-dh-trial') || '')?.[1] ?? NaN);
  /* a real topic nobody is likely to have asked for, so it is written whole and kept: a year in a place, some 9,600 of them */
  const topic = () => `The year ${1300 + randomInt(600)} in ${['Portugal', 'Japan', 'Venice', 'Persia', 'Scotland', 'Poland', 'Hungary', 'England', 'France', 'China', 'Egypt', 'the Ottoman Empire', 'Russia', 'Spain', 'Sweden', 'Florence'][randomInt(16)]}`;

  await check('the page loads, with its script and stylesheet, which a browser keeps', async () => {
    const res = await get('/'), html = await res.text(); need(res.status === 200, `status ${res.status}`);
    need(/http-equiv="Content-Security-Policy"/.test(html), 'no content security policy');
    const files = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map(m => m[1]); need(files.length >= 2, 'no script or stylesheet');
    for (const f of files) { const r = await get(f); need(r.status === 200, `${f}: status ${r.status}`); await r.arrayBuffer(); if (!/localhost|127\.0\.0\.1/.test(base)) need(/max-age=[1-9]/.test(r.headers.get('cache-control') || ''), `${f} isn't kept`); }
    return `${files.length} files`;
  });
  await check('a cover loads, and a file nobody has is 404', async () => { for (const [f, want] of [['/covers/black-holes-wide-lit.webp', 200], ['/nope.txt', 404]]) { const r = await get(String(f)); await r.arrayBuffer(); need(r.status === want, `${f}: status ${r.status}`); } });
  await check('crawlers are held to the front page', async () => need(/User-agent: \*\s+Allow: \/\$\s+Disallow: \/(\s|$)/i.test(await (await get('/robots.txt')).text()), 'robots.txt says otherwise'));
  await check('a page written ahead of time is free and at once', async () => {
    const t = Date.now(), res = await api(page('Black holes')), text = await res.text();
    need(res.status === 200 && res.headers.get('x-dh-cache') === 'seed' && text.startsWith('# '), `status ${res.status}, x-dh-cache ${res.headers.get('x-dh-cache')}`); return `${Date.now() - t} ms`;
  });
  await check('a prefetch of a page nobody has written writes nothing', async () => { const res = await api({ ...page(topic()), cachedOnly: true }); need([200, 204].includes(res.status) && !res.headers.get('set-cookie'), `status ${res.status}`); await res.arrayBuffer(); });
  await check('a bad request is refused', async () => { const a = await api({ task: 'nope', input: {} }), b = await get('/api/write'); await b.arrayBuffer(); need(a.status === 400 && (await a.json()).error === 'bad_request' && b.status === 405, `statuses ${a.status} and ${b.status}`); });
  if (!spend) return results;

  let cookie = '', first = NaN; const asked = topic(); let text = '';
  const live = async (/** @type {Response} */ res) => { if (res.status === 402 || res.status === 503) throw new Error(`live writing is paused (${(await res.json().catch(() => null))?.error || res.status})`); need(res.status === 200, `status ${res.status}`); };
  const wrote = await check('a live page streams', async () => {
    const t = Date.now(), res = await api(page(asked)); await live(res);
    cookie = res.headers.getSetCookie().map(c => c.split(';')[0]).join('; '); first = left(res); need(cookie && first >= 0, 'no trial came back');
    const dec = new TextDecoder(); let chunks = 0, began = 0, last = 0;
    for await (const v of /** @type {any} */ (res.body)) { chunks++; last = Date.now(); began ||= last; text += dec.decode(v, { stream: true }); }
    const saw = `first words after ${began - t} ms, ${chunks} chunks over ${last - began} ms, ${text.length} characters`;
    need(text.startsWith('# ') && !text.includes('\u0000'), `it broke off: ${saw}`); need(chunks >= minChunks && last - began >= minSpreadMs, `it came all at once: ${saw}`); return saw;
  });
  if (!wrote) return results;
  await check('asked for again, it comes back the same and free', async () => { const res = await api(page(asked), cookie); need(res.headers.get('x-dh-cache') === 'hit' && await res.text() === text, `x-dh-cache ${res.headers.get('x-dh-cache')}`); });
  await check('a stopped page counts once', async () => {
    const ac = new AbortController(), res = await api(page(topic()), cookie, { signal: ac.signal }); await live(res); const now = left(res);
    await res.body?.getReader().read(); ac.abort(); need(now === first - 1, `${first} pages left, then ${now}`); return `${now} pages left; the function's log should say "end: cancelled"`;
  });
  return results;
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const url = process.argv.slice(2).find(a => /^https?:\/\//.test(a)); if (!url) { console.error('usage: node scripts/prove.mjs <url> [--spend]'); process.exit(2); }
  const results = await prove(url, { spend: process.argv.includes('--spend') });
  for (const r of results) console.log(`${r.ok ? 'ok  ' : 'FAIL'}  ${r.name}${r.detail ? `: ${r.detail}` : ''}`);
  process.exit(results.every(r => r.ok) ? 0 : 1);
}
