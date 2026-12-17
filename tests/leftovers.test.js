// What a page shows that isn't for its reader (lib/leftovers.js), and that a live page showing any is never kept.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { leftovers } from '../lib/leftovers.js';
import { usablePage, wholePage } from '../lib/prompts.js';
import { RECORDED } from '../lib/recorded.js';
import { KEY, client, pageBody } from './helpers.js';

const page = readFileSync(new URL('../lib/seeds/black-holes/index.txt', import.meta.url), 'utf8');
const [head, body] = page.split('\n---\n');
const withLine = (/** @type {string} */ s) => `${head}\n---\n${s}\n\n${body}`;

/* from pages writers really wrote: Sonnet 5.5's and Haiku 5.5's in one pass, November 2026 */
test('a page that shows its writer\'s notes or the format\'s marks is whole, and still not kept for anyone else', () => {
  assert.ok(usablePage(page));
  for (const note of [
    'I must restart cleanly, as the above contains errors. Here is the page.', 'I need to correct this: the output above broke the required format. Here is the full page.',
    'Correction of format follows in the page proper.', 'Correction to the output order; the final page follows.', '[[Keep exploring]] options are listed below; the page is complete.',
    'Key facts: exactly 3 lines, "Label :: value"', 'Key facts :: Home :: Carolina coastal plain, USA', 'Body: placeholder', 'Sources are noted in the Dorkhub archive.',
    'Keep it in the page\'s own story: [[Liquefaction]] :: phenomenon [[Fulgurite]] :: thing', 'timeline c. 1503 :: Leonardo begins the portrait in Florence 1519 :: Leonardo dies in France',
    'It was about 3 kilometres thick over Hudson Bay. ^ The weight of that ice pressed the crust down.', '=== The timeline below traces the idea.', '# Supernovas',
  ]) {
    const t = withLine(note); assert.ok(wholePage(t), `${note}: whole`);
    assert.ok(leftovers(t).length, `${note}: found`); assert.equal(usablePage(t), false, `${note}: not kept`);
  }
  assert.ok(leftovers(`${head}\n---\n\n${page}`).includes('2 title lines'), 'a page that starts over');
  const hook = page.replace(/(\n&&&\n[\s\S]*? :: )[^\n]+/, '$1A name worth checking, since its link to this is not something this page can confirm.');
  assert.notEqual(hook, page); assert.equal(usablePage(hook), false, 'a note in a link\'s hook, which shows on its card');
});

/* a refused page costs the next reader a rewrite, so what comes close in a page's own story has to pass */
test('ordinary prose that comes close is kept', () => {
  for (const prose of [
    'The theft made front pages around the world, and the front page shows the empty wall.', 'Without that correction, positions would drift by 11 km a day.', 'Zero began as a placeholder.',
    'A laser with an output above 5 kilowatts cuts steel.', 'Asked about the reactor, Fermi said: “I will start it after lunch.”', '"I should start by saying I was wrong," Einstein wrote.',
    'The set has size 2^ℵ₀, written with C++ or std::vector, and CSS calls it ::before.', 'The shortest IPv6 address is ::1, and fe80:: marks a local one.', 'In code, a ^ b flips the bits where a and b differ, and a === b compares them.',
    'Here is the title page of the First Folio.', 'The rail link plan was dropped in 1975.', 'The manuscript has 240 leaves, and no page is complete without its margin.',
    'Keep exploring the story of how the army was made: the clay, the emperor and the writer who first described the tomb.', 'Body and mind were one thing to him.',
    'A *chain* of cranes strung on a panel.', 'Venus flytraps (*[[Dionaea muscipula]]*) grow wild in one corner of the world.', 'The first is the **[[Type Ia supernova]]**, in a white dwarf.', 'The closest is Sagittarius A*, and the first seen was M87*.',
  ]) assert.deepEqual(leftovers(withLine(prose)), [], prose);
  for (const panel of ['::: facts Key facts\nBody :: eight arms and no bones\nMargin notes :: Fermat\'s, in 1637\n:::', '::: compare Squid | Octopus\nBody :: long | round\nFins :: two | none\n:::', '## Body\n\nIt has no bones.'])
    assert.deepEqual(leftovers(withLine(`An octopus has no bones.\n\n${panel}`)), [], panel);
  const about = withLine('Dorkhub is an encyclopedia written by AI.');
  assert.equal(leftovers(about).length, 1); assert.deepEqual(leftovers(about.replace(/^# .*? ::/, '# What is Dorkhub? ::')), [], 'a page about Dorkhub may name it');
  for (const r of RECORDED) assert.deepEqual(leftovers(r.text), [], r.title);
});

test('a live page that shows its writer\'s notes is written again for the next reader, once a day', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'dh-pages-'));
  process.env.DH_MOCK_PAGES = dir;
  try {
    const of = (/** @type {string} */ title, /** @type {string} */ t) => t.replace(/^# .*? ::/, `# ${title} ::`);
    writeFileSync(join(dir, 'umami.txt'), of('Umami', withLine('I must restart cleanly, as the above contains errors. Here is the page.')));
    writeFileSync(join(dir, 'kombu.txt'), of('Kombu', withLine('Kombu (*[[Saccharina japonica]]*) is a kelp.')));
    const c = client();
    const first = await c.call(pageBody('Umami'), KEY);
    assert.equal(first.status, 200); assert.equal(first.tail, null); assert.match(first.text, /I must restart cleanly/);
    assert.equal(c.logs.at(-1).end, 'ok'); assert.equal(c.logs.at(-1).cached, false);
    /* the writer gets it right the second time, and that is the page everyone has from then on */
    writeFileSync(join(dir, 'umami.txt'), of('Umami', page));
    const next = await client({ store: c.store, ip: '198.51.100.4' }).call(pageBody('Umami'), KEY);
    assert.equal(next.headers.get('x-dh-cache'), null); assert.doesNotMatch(next.text, /restart/);
    const third = await client({ store: c.store, ip: '198.51.100.5' }).call(pageBody('Umami'), KEY);
    assert.equal(third.headers.get('x-dh-cache'), 'hit'); assert.equal(third.text, next.text);
    /* a topic that comes out that way every time is bought twice in a day, not on every visit: the second page is kept */
    const always = of('Natto', withLine('I must restart cleanly, as the above contains errors. Here is the page.')); writeFileSync(join(dir, 'natto.txt'), always);
    const held = /** @type {any[]} */ ([]); const set = c.store.set.bind(c.store); c.store.set = async (k, v, /** @type {any} */ ...o) => { held.push([k, o[0]]); return set(k, v); };
    for (const [ip, cached] of /** @type {[string, boolean][]} */ ([['198.51.100.6', false], ['198.51.100.7', true]])) {
      const r = client({ store: c.store, ip }); const a = await r.call(pageBody('Natto'), KEY);
      assert.equal(a.headers.get('x-dh-cache'), null); assert.equal(a.text, always); assert.equal(r.logs.at(-1).cached, cached);
    }
    assert.deepEqual(held.filter(([k]) => k.startsWith('flawed:')).map(([, o]) => o), [{ ttl: 86400, name: 'flawed' }], 'noted once, for a day');
    const last = await client({ store: c.store, ip: '198.51.100.8' }).call(pageBody('Natto'), KEY);
    assert.equal(last.headers.get('x-dh-cache'), 'hit'); assert.equal(last.text, always);
    /* a store that can't say keeps the page, rather than have it bought again and again */
    const r = client({ store: { ...c.store, get: async (/** @type {string} */ k) => { if (k.startsWith('flawed:')) throw new Error('down'); return c.store.get(k); } }, ip: '198.51.100.9' });
    writeFileSync(join(dir, 'miso.txt'), of('Miso', always)); await r.call(pageBody('Miso'), KEY); assert.equal(r.logs.at(-1).cached, true);
    /* a name in italics is no reason to write a page again */
    await c.call(pageBody('Kombu'), KEY); assert.equal(c.logs.at(-1).cached, true);
  } finally { delete process.env.DH_MOCK_PAGES; rmSync(dir, { recursive: true, force: true }); }
});
