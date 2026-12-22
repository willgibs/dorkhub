// scripts/prove.mjs, against the built site and the real write handler with the mock writer.
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { after, before, test } from 'node:test';
import { cacheCounters } from '../lib/counters.js';
import { handleWrite } from '../lib/write.js';
import { buildSite } from '../scripts/build.mjs';
import { prove } from '../scripts/prove.mjs';
import { memoryStore } from './helpers.js';

const out = mkdtempSync(join(tmpdir(), 'dh-prove-')), servers = /** @type {import('node:http').Server[]} */ ([]);
before(() => buildSite(out)); after(() => { for (const s of servers) { s.closeAllConnections(); s.close(); } });
async function serve(/** @type {Record<string, string>} */ env = {}) {
  const store = memoryStore(), deps = { env: { DH_MOCK: '1', DH_MOCK_PACE: 'quick', VERCEL_ENV: 'development', ...env }, store, counters: cacheCounters(store), textCache: true, log: () => {} };
  const server = createServer(async (req, res) => {
    const url = new URL(req.url || '/', `http://${req.headers.host}`);
    if (url.pathname !== '/api/write') { const f = join(out, url.pathname === '/' ? 'index.html' : url.pathname), ok = existsSync(f); res.writeHead(ok ? 200 : 404); res.end(ok ? readFileSync(f) : ''); return; }
    const ac = new AbortController(); res.on('close', () => { if (!res.writableFinished) ac.abort(); });
    const r = await handleWrite(new Request(url, /** @type {any} */ ({ method: req.method, headers: req.headers, body: req.method === 'GET' ? undefined : Readable.toWeb(req), duplex: 'half', signal: ac.signal })), deps);
    res.writeHead(r.status, Object.fromEntries(r.headers)); try { for await (const c of /** @type {any} */ (r.body || [])) res.write(c); } catch { /* the reader left */ } res.end();
  });
  await new Promise(r => server.listen(0, '127.0.0.1', () => r(undefined))); servers.push(server);
  return `http://127.0.0.1:${/** @type {import('node:net').AddressInfo} */ (server.address()).port}`;
}

test('a working deployment passes every check, and a paused one says so', async () => {
  const [good, paused] = await Promise.all([serve({ DH_TRIAL_PAGES: '5' }), serve({ DH_TRIAL_OFF: '1' })]);
  const a = await prove(good, { spend: true, minChunks: 2, minSpreadMs: 5 }); assert.deepEqual(a.filter(r => !r.ok), []); assert.equal(a.length, 9);
  const b = await prove(paused, { spend: true }); assert.deepEqual(b.filter(r => !r.ok).map(r => r.detail), ['live writing is paused (trial_paused)']);
});
