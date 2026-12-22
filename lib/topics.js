// The names of the topics the composer suggests (lib/topics/topics.txt, from Wikipedia's Vital articles), for the server to tell a
// real topic by. Read once, when a page is first written; without the file nothing is known, and a plan's lists must agree.
import { readFileSync } from 'node:fs';

/** @type {Set<string> | null} */ let names = null;
/** @param {string} name */
export function knownTopic(name) {
  if (!names) {
    let text = ''; try { text = readFileSync(new URL('./topics/topics.txt', import.meta.url), 'utf8'); } catch { /* none */ }
    names = new Set(text.split('\n').filter(l => l && l[0] !== '#').map(l => l.slice(l.indexOf(' ') + 1).toLowerCase()));
  }
  return names.has(name.toLowerCase());
}
