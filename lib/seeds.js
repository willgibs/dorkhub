/* ================= pages written ahead of time =================
   The front page's topics, written ahead of time so a visitor can start reading without spending a credit, even while
   the trial is paused. lib/seeds/index.json lists them by topicKey: { "pages": { key: { title, file, question? } } },
   each a text file in the page format. A seed is served for any request on its topic in the default voice, and never
   expires with a prompt version. */
import { readFile } from 'node:fs/promises';
import { topicKey } from '../src/shared/world.js';

/** @typedef {{ title: string, file: string, question?: boolean }} SeedPage */
/** @typedef {{ pages: Record<string, SeedPage> }} SeedIndex */

const DEFAULT_DIR = new URL('./seeds/', import.meta.url);
/** @type {Map<string, Promise<SeedIndex>>} */ const indexes = new Map();
/** @type {Map<string, Promise<string | null>>} */ const pages = new Map();

/* A file that can't be read is not remembered: the next request tries again. Each one is logged
   once per instance, by what it is and the error's code, never by name (a name is a topic). */
/** @type {Set<string>} */ const logged = new Set();
/** @param {'index' | 'page'} what @param {string} k @param {unknown} e */
function unreadable(what, k, e) {
  if (logged.has(k)) return; logged.add(k);
  console.error(JSON.stringify({ evt: 'seeds', what, error: String(/** @type {any} */ (e)?.code || /** @type {any} */ (e)?.name || 'Error') }));
}

/** @param {URL} dir @param {string} file */
const readPage = (dir, file) => {
  const url = new URL(file, dir); const k = url.href;
  if (!pages.has(k)) pages.set(k, readFile(url, 'utf8').catch(e => { pages.delete(k); unreadable('page', k, e); return null; }));
  return /** @type {Promise<string | null>} */ (pages.get(k));
};
/** @param {URL} dir @returns {Promise<SeedIndex>} */
function load(dir) {
  if (!indexes.has(dir.href)) indexes.set(dir.href, (async () => {
    /** @type {any} */ let idx;
    try { idx = JSON.parse(await readFile(new URL('index.json', dir), 'utf8')); }
    catch (e) { indexes.delete(dir.href); unreadable('index', dir.href, e); return { pages: {} }; }
    return { pages: idx.pages || {} };
  })());
  return /** @type {Promise<SeedIndex>} */ (indexes.get(dir.href));
}

/**
 * The pre-written page for this request, or null when it should be written live. A seed is in the default voice; it never
 * answers a connecting page or a name chosen inside another page (that name may mean something else there: "Atlantis" on
 * a page about space shuttles), and a question matches only a question.
 * @param {import('./prompts.js').PageInput} p @param {URL} [dir] @returns {Promise<string | null>}
 */
export async function seedOf(p, dir = DEFAULT_DIR) {
  if (p.lens !== 'encyclopedic' || p.bridge || p.ctx) return null;
  const s = (await load(dir)).pages[topicKey(p.title)];
  return s && !!s.question === !!p.q ? readPage(dir, s.file) : null;
}
