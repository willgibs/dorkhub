// The names of the topics the composer suggests (lib/topics/topics.txt, from Wikipedia's Vital articles), for the server
// to tell two topics apart by: each has an article of its own there, so no two are one thing. Read once, when a page is
// first written.
import { readFileSync } from 'node:fs';
import { keyOf } from '../src/shared/article.js';

/** @type {Set<string> | null} */ let keys = null;
/** @param {string} name */
export function listedTopic(name) {
  if (!keys) {
    let text = ''; try { text = readFileSync(new URL('./topics/topics.txt', import.meta.url), 'utf8'); } catch { /* none are known */ }
    keys = new Set(text.split('\n').filter(l => l && l[0] !== '#').map(l => keyOf(l.slice(l.indexOf(' ') + 1))));
  }
  return keys.has(keyOf(name));
}
