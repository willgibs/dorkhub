// Builds the site from src/: a small page for every known address, one script and one stylesheet they all share, and the
// static files. `npm run build` writes public/; the dev server, the tests and the share pictures build folders of their own.
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build, transform } from 'esbuild';
import { CARDS, EARLIER, FOOT, FRONT, PLATES, THREADS } from '../lib/front.js';
import { frontMeta, images, knownPages, metaTags, pageMeta, siteOf } from '../lib/share.js';
import { trialConfig } from '../lib/trial.js';
import { parseArticle } from '../src/shared/article.js';
import { readShelf } from '../src/shared/fields.js';
import { KIND_LETTERS } from '../src/shared/suggest.js';
import { topicKey } from '../src/shared/world.js';
import { firstStyles, rulesOf } from './first-styles.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const src = (/** @type {string[]} */ ...p) => readFileSync(join(root, 'src', ...p), 'utf8');

/* What only the build knows, as a module the page imports ('dorkhub:build'; its types are in src/app/build.d.ts): the
   trial's size, and the front page without the sources its claims were checked against. A topic with a card carries its
   cover's alt text (a), one whose page opens with a drawing the size of its place (c); and each the field its page says it is
   in (f), so Your world knows somewhere to start in a field nothing has been read in. */
/* The topics the composer suggests (lib/topics), as the page reads them: a line of kinds, a letter each, then the titles.
   The most-read come as a file of their own, small enough to be there by the second letter */
const FIRST = 9000;
export function topicFiles() {
  const read = (/** @type {string} */ f) => readFileSync(join(root, 'lib/topics', f), 'utf8').split('\n').filter(l => l && l[0] !== '#').map(l => { const i = l.indexOf(' '); return [l.slice(0, i), l.slice(i + 1)]; });
  const letter = Object.fromEntries(Object.entries(KIND_LETTERS).map(([l, k]) => [k, l])), own = read('curious.txt').map(([k, t]) => [letter[k], t]), all = read('topics.txt');
  return Object.entries({ own, first: all.slice(0, FIRST), rest: all.slice(FIRST) }).map(([name, list]) => {
    const text = `${list.map(x => x[0]).join('')}\n${list.map(x => x[1]).join('\n')}\n`;
    return { name, text, path: `/assets/topics-${name}-${createHash('sha256').update(text).digest('hex').slice(0, 8)}.txt` };
  });
}
/** @param {Record<string, string | undefined>} env @param {ReturnType<typeof topicFiles>} topics @param {Awaited<ReturnType<typeof knownPages>>} known */
const buildData = (env, topics, known) => Object.entries({
  TOPICS: Object.fromEntries(topics.map(f => [f.name, f.path])),
  TRIAL_PAGES: trialConfig(env).pages,
  FRONT: FRONT.map(({ t, k, h }) => ({ t, k, h, f: fieldIn(known, t), a: CARDS.find(x => x.t === t)?.alt, c: PLATES.find(x => x.t === t)?.size })),
  CARDS: CARDS.map(({ t, size, tab, desk }) => ({ t, size, tab, desk })),
  THREADS: THREADS.map(({ a, b, l }) => ({ a, b, l })),
  EARLIER: EARLIER.map(x => ({ ...x, f: fieldIn(known, x.t) })),
  FOOT,
}).map(([name, value]) => `export const ${name} = ${JSON.stringify(value)};`).join('\n');

/** @param {Awaited<ReturnType<typeof knownPages>>} known @param {string} title */
const fieldIn = (known, title) => { const p = known.find(x => x.key === topicKey(title)); return p && readShelf(parseArticle(p.text, false).shelf)?.field; };

/* The page arrives drawn (src/app/19-first.js): the app's own drawing code runs here once, in Node, as it would for a first
   visitor, so what the page shows before its script has come is what the script would have drawn */
/** @param {import('esbuild').Plugin[]} plugins @returns {Promise<typeof import('../src/app/19-first.js')>} */
async function drawing(plugins) {
  const { outputFiles } = await build({ entryPoints: [join(root, 'src/app/19-first.js')], bundle: true, format: 'esm', platform: 'node', write: false, minify: true, charset: 'utf8', logLevel: 'warning', plugins });
  return import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`);
}

/**
 * @param {string} out the folder to write, replaced whole
 * @param {Record<string, string | undefined>} [env] @returns {Promise<{ first: number, pages: number }>} what a first visit loads, in bytes
 */
export async function buildSite(out, env = process.env) {
  /* the article page's looks, to compare: on previews and here, never on dorkhub.com */
  const trial = { __LOOKS__: String(env.VERCEL_ENV !== 'production') };
  rmSync(out, { recursive: true, force: true });
  cpSync(join(root, 'src', 'static'), out, { recursive: true });
  const known = await knownPages(), topics = topicFiles(); mkdirSync(join(out, 'assets'), { recursive: true }); for (const f of topics) writeFileSync(join(out, f.path), f.text);
  /** @type {import('esbuild').Plugin[]} */ const plugins = [{ name: 'dorkhub-build', setup(b) {
    b.onResolve({ filter: /^dorkhub:build$/ }, () => ({ path: 'build', namespace: 'dorkhub' }));
    b.onLoad({ filter: /.*/, namespace: 'dorkhub' }, () => ({ contents: buildData(env, topics, known), loader: 'js' }));
    /* the drawings' styles are words in their script, which puts them in the few pages that have one */
    b.onLoad({ filter: /[\\/](plates|globe|looks)\.css$/ }, async ({ path }) => ({ contents: (await transform(readFileSync(path, 'utf8'), { loader: 'css', minify: true, charset: 'utf8' })).code.trim(), loader: 'text', watchFiles: [path] }));
  } }];
  /* names carry a hash of what is inside, so a browser keeps them for good (vercel.json). A module imported on demand
     (the drawings) is a file of its own */
  const { metafile } = await build({
    define: trial, entryPoints: { app: join(root, 'src/app/main.js'), page: join(root, 'src/page.css') }, bundle: true, format: 'esm', splitting: true, minify: true, sourcemap: true,
    outdir: join(out, 'assets'), entryNames: '[name]-[hash]', chunkNames: '[name]-[hash]', external: ['/fonts/*'], charset: 'utf8', metafile: true, logLevel: 'warning', plugins,
  });
  const files = Object.entries(metafile.outputs);
  const asset = (/** @type {string} */ entry) => { const [f] = files.find(([, o]) => o.entryPoint?.endsWith(entry)) || []; if (!f) throw new Error(`nothing was built from ${entry}`); return `/assets/${basename(f)}`; };
  const js = asset('src/app/main.js'), css = asset('src/page.css'), near = asset('src/app/13-globe-near.js');
  /* what the entry imports at once, fetched with it rather than after it */
  const shared = files.filter(([f]) => metafile.outputs[Object.keys(metafile.outputs).find(k => k.endsWith(basename(js))) || '']?.imports.some(i => i.path === f && i.kind === 'import-statement')).map(([f]) => `/assets/${basename(f)}`);

  const site = siteOf(env), { firstFront, firstPage, firstTheme } = await drawing(plugins);
  const early = (await transform(src('early.js'), { minify: true, charset: 'utf8', define: trial })).code.trim(), hash = createHash('sha256').update(early).digest('base64');
  /* fills the marks left in head.html and body.html */
  const fill = (/** @type {string} */ html, /** @type {Record<string, string>} */ marks) => html.trimEnd().replace(/<!--([a-z-]+)-->/g, (_, k) => { if (!(k in marks)) throw new Error(`nothing to put at <!--${k}-->`); return marks[k]; });
  const attr = (/** @type {string} */ s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  const link = (/** @type {string} */ rel, /** @type {string} */ href, more = '') => `<link rel="${rel}" href="${href}"${more}>`;
  const rules = rulesOf(readFileSync(join(out, css), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''));
  /* a wide screen's cards are all below its first screen, as the page's foot is on any (src/foot.css), and nothing is open over
     a page as it arrives (src/pop.css), so how they look can come with the rest */
  const later = (/** @type {string} */ selector, /** @type {string} */ within) => (/min-width:\s*1100px/.test(within) && selector.startsWith('.bento')) || /^\.(land-foot|lf-|credit)|\bdialog\b|\.(sh|om|hc|mi|mn)-|^\.(mi|keys|omni|hcard|pmenu|pop|menu|more-pop|tip|toast)\b|^:is\(\.(pop|more-pop|mi|tip)\b/.test(selector);
  /** @param {import('../lib/share.js').Meta} meta @param {{ at?: string, id?: string, kind?: string, view?: string, cls?: string, more?: string, text?: string }} [o] what the page arrives
      with: the address it is drawn for, its page, and its first screen */
  const pageHTML = (meta, { at = '', id = '', kind = 'concept', view = '', cls = '', more = '', text = '' } = {}) => {
    const body = fill(src('body.html'), { 'view-class': cls, theme: firstTheme(), free: String(trialConfig(env).pages), view }); return [
    /* the front page is dark in either theme (02-util.js applyTheme), from its first frame */
    fill(src('head.html'), { bar: at === '/' ? '#050506' : '#FCFCFB', html: ` data-accent="${kind}"${at === '/' ? ' data-theme="dark"' : ''}${at ? ` data-at="${attr(at)}"` : ''}${id ? ` data-here="${attr(id)}"` : ''}`, early: `sha256-${hash}`, meta: metaTags(meta, site) }),
    ...shared.map(f => link('modulepreload', f)),
    /* a page that arrives drawn shows at once, by the styles it needs for that; the rest are at its end, which holds up nothing
       but the script. One that can't say yet what it will be shows nothing until its script has run */
    ...(view ? [`<style>${firstStyles(rules, body, later)}</style>`, link('preload', css, ' as="style"'), `<script>${early}</script>`] : [`<script>${early}</script>`, link('stylesheet', css)]),
    `<script type="module" src="${js}"${view ? '' : ' blocking="render"'}></script>${more}`, '</head>',
    body, ...(view ? [link('stylesheet', css)] : []),
    /* a known page brings its own text, as data, so it opens without asking the server for it (16-router.js) */
    ...(text ? [`<script type="application/json" id="here">${JSON.stringify(text).replace(/</g, '\\u003c')}</script>`] : []), '</body>', '</html>', '',
  ].join('\n'); };
  writeFileSync(join(out, 'index.html'), pageHTML(frontMeta(), { at: '/', view: firstFront(), cls: 'at-start side-closed', more: link('preload', near, ' as="script" crossorigin media="(min-width:1100px)"') }));
  /* every address without a page of its own (vercel.json): the same page, with nothing drawn */
  writeFileSync(join(out, 'page.html'), pageHTML(frontMeta(), { cls: 'side-closed' }));
  /* every page written ahead of time has its own copy of the page at its address (cleanUrls serves black-holes.html at
     /black-holes), whose head says what it is, so a link to it unfurls as itself. A card's topic fetches its cover first */
  const cover = (/** @type {string} */ word, /** @type {string} */ shape, /** @type {string} */ at) => link('preload', `/covers/${word}-${shape}-lit.webp`, ` as="image" media="(${at})"`);
  const pics = images().pages;
  for (const p of known) {
    if (!/^[a-z0-9-]+$/.test(p.word) || existsSync(join(out, `${p.word}.html`))) throw new Error(`a known page can't take the address ${p.path}`);
    const { id, html: view } = firstPage(p);
    writeFileSync(join(out, `${p.word}.html`), pageHTML(pageMeta(p), {
      at: p.path, id, kind: p.kind || 'concept', view, cls: 'side-closed', text: p.text, more: CARDS.some(c => c.t === p.title) ? cover(p.word, 'wide', 'min-width:761px') + cover(p.word, 'square', 'max-width:760px') : '',
    }));
  }
  /* somewhere to see Your world as it is after a while; never on the site itself */
  if (env.VERCEL_ENV !== 'production') { const { SIZES, samplePage, sampleWorld } = await import('./sample-world.mjs'); mkdirSync(join(out, 'sample'), { recursive: true }); writeFileSync(join(out, 'sample.html'), samplePage()); for (const n of SIZES) writeFileSync(join(out, `sample/${n}.json`), JSON.stringify(sampleWorld(known, n))); }
  /* a link shows the front page's picture until its page has one of its own, made for the words it shows */
  const stale = known.filter(p => { const im = pics[p.word]; return !im || im.title !== p.title || im.kind !== p.kind || im.line !== p.line; }).map(p => p.title);
  if (stale.length) console.log(`link pictures missing or out of date (node scripts/share.mjs): ${stale.join(', ')}`);
  return { first: [js, css, ...shared].reduce((n, f) => n + readFileSync(join(out, f)).length, 0), pages: known.length };
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const out = join(root, 'public'); mkdirSync(out, { recursive: true });
  const { first, pages } = await buildSite(out);
  console.log(`public/: ${(first / 1024).toFixed(0)} KB of script and style, ${pages} known pages`);
}
