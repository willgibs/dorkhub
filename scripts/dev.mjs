// Local development: serves the site and runs the real functions in-process, with the free mock writer.
//   npm run dev            http://localhost:3000 (PORT to change it); rebuilds on save
//   npm run dev -- --live  writes with DH_ANTHROPIC_KEY, or AI_GATEWAY_API_KEY, from .env.local
// Each server builds into a folder of its own, so any number can run at once, beside the tests too. `npm run dev` runs this
// under `node --watch`, which starts it again when code the server itself runs changes (lib/, src/shared/).
import { existsSync, readFileSync, watch } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const envFile = join(root, '.env.local');
if (existsSync(envFile)) process.loadEnvFile(envFile);
const live = process.argv.includes('--live');
if (!live) process.env.DH_MOCK = '1';
const port = Number(process.env.PORT) || 3000;
/* the pages' heads name this server, so their pictures can be looked at here */
process.env.DH_SITE ||= `http://localhost:${port}`;

const { buildSite } = await import('./build.mjs');
const { handleWrite } = await import('../lib/write.js');
const { handlePicture } = await import('../lib/picture.js');
const { handleShare } = await import('../lib/share.js');

/* one build at a time, and one more if something changed meanwhile. A build that fails is shown in the page's place, so
   nobody debugs code that isn't running */
const out = join(root, 'node_modules', '.cache', `dorkhub-${port}`);
let broken = ''; let building = Promise.resolve(); let timer;
const rebuild = () => (building = building.then(async () => {
  try { const t = Date.now(); await buildSite(out); broken = ''; console.log(`built in ${Date.now() - t} ms`); }
  catch (e) { broken = String(/** @type {any} */ (e)?.message || e); console.error(`the build failed: ${broken}`); }
}));
await rebuild();
watch(join(root, 'src'), { recursive: true }, () => { clearTimeout(timer); timer = setTimeout(rebuild, 60); });

const TYPES = { '.html': 'text/html; charset=utf-8', '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.map': 'application/json', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };
/* The site's own addresses, read from vercel.json's rewrites, so the two never drift: ":name" is one segment, ":name*" any
   number, "(…)" a regex group, and a rewrite with "has" applies only when the request's header matches */
const pattern = (/** @type {string} */ s) => new RegExp(`^${s.replace(/\/:(\w+)\*/g, '(?:/(?<$1>.*))?').replace(/:(\w+)\(/g, '(?<$1>').replace(/:(\w+)/g, '(?<$1>[^/]+)')}$`);
const rewrites = JSON.parse(readFileSync(join(root, 'vercel.json'), 'utf8')).rewrites
  .map((/** @type {{ source: string, destination: string, has?: { key: string, value: { re: string } }[] }} */ r) => ({ re: pattern(r.source), to: r.destination, has: (r.has || []).map(h => ({ key: h.key, re: new RegExp(h.value.re) })) }));
/** @param {string} path @param {import('node:http').IncomingHttpHeaders} headers */
function rewriteOf(path, headers) {
  for (const r of rewrites) {
    const m = r.re.exec(path); if (!m || !r.has.every((/** @type {{ key: string, re: RegExp }} */ h) => h.re.test(String(headers[h.key] || '')))) continue;
    return r.to.replace(/:(\w+)\*?/g, (/** @type {string} */ _, /** @type {string} */ k) => m.groups?.[k] || '');
  }
  return null;
}

/** @param {URL} url @param {import('node:http').IncomingMessage} req @param {AbortSignal} gone the reader left @returns {Promise<Response | null>} what a function answers, if one does */
async function answer(url, req, gone) {
  const headers = /** @type {any} */ (req.headers);
  if (url.pathname === '/api/picture') return handlePicture(new Request(url, { method: req.method, headers }));
  if (url.pathname === '/api/write') {
    const body = req.method === 'GET' || req.method === 'HEAD' ? undefined : Readable.toWeb(req);
    /* the mock's answers are kept in memory as production keeps its own, except while a wait is being watched (DH_MOCK_WAIT) */
    return handleWrite(new Request(url, /** @type {any} */ ({ method: req.method, headers, body, duplex: 'half', signal: gone })), live ? {} : { textCache: !process.env.DH_MOCK_WAIT });
  }
  const to = url.pathname === '/api/share' ? url.href : rewriteOf(url.pathname, req.headers);
  if (to !== url.href && !to?.startsWith('/api/share') || existsSync(join(out, `${url.pathname}.html`))) return null;
  const u = new URL(/** @type {string} */ (to), url); for (const [k, v] of url.searchParams) if (!u.searchParams.has(k)) u.searchParams.set(k, v);
  return handleShare(new Request(u, { method: req.method, headers }));
}

/** the file an address serves, as Vercel would: files first (a page written ahead of time has its own), then the rewrites
    @param {string} path @param {import('node:http').IncomingHttpHeaders} headers @returns {{ file: string, status: number }} */
function fileOf(path, headers) {
  const at = join(out, normalize(decodeURIComponent(path))); const missing = { file: join(out, '404.html'), status: 404 };
  if (!at.startsWith(out)) return missing;
  for (const f of path === '/' ? [join(out, 'index.html')] : extname(at) ? [at] : [`${at}.html`]) if (existsSync(f)) return { file: f, status: 200 };
  return rewriteOf(path, headers) === '/' ? { file: join(out, 'index.html'), status: 200 } : missing;
}

createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || `localhost:${port}`}`);
  const ac = new AbortController(); res.on('close', () => { if (!res.writableFinished) ac.abort(); });
  try {
    const response = await answer(url, req, ac.signal);
    if (response) {
      for (const [k, v] of response.headers) if (k !== 'set-cookie') res.setHeader(k, v);
      const cookies = response.headers.getSetCookie(); if (cookies.length) res.setHeader('set-cookie', cookies);
      res.writeHead(response.status);
      for await (const chunk of /** @type {any} */ (response.body || [])) res.write(chunk);
      res.end(); return;
    }
    await building;
    if (broken && !extname(url.pathname)) { res.writeHead(500, { 'content-type': TYPES['.txt'] }); res.end(`The build failed.\n\n${broken}`); return; }
    if (/\.html$/.test(url.pathname) && url.pathname !== '/404.html') { res.writeHead(308, { location: url.pathname.replace(/(\/index)?\.html$/, '') || '/' }); res.end(); return; }
    const { file, status } = fileOf(url.pathname, req.headers);
    res.writeHead(status, { 'content-type': TYPES[/** @type {keyof typeof TYPES} */ (extname(file))] || 'application/octet-stream', 'cache-control': 'no-store', ...(url.pathname === '/' ? {} : { 'x-robots-tag': 'noindex' }) });
    res.end(readFileSync(file));
  } catch (e) {
    console.error(e);
    if (!res.headersSent) res.writeHead(500);
    res.end();
  }
}).listen(port, () => console.log(`dorkhub on http://localhost:${port}  (${live ? 'live' : 'mock writer'})`));
