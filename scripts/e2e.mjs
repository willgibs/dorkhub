// The reader's journeys in a real browser, against a dev server of its own with the mock writer.
//   npm run e2e              every journey (npx playwright install chromium, once)
//   npm run e2e -- keys      the journeys whose name has that in it
// Each starts from a fresh browser and none needs another, so they run side by side and all of them run even when one
// fails. A failure leaves its picture in .e2e/, and a few pictures of the healthy site are left there to look at.
import { spawn } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { QUESTION, outlierPage } from '../tests/outliers.js';

const shots = '.e2e'; mkdirSync(shots, { recursive: true });
const PAGES = 4;   /* free pages a device, few enough to run out */
const port = await new Promise(r => { const s = createServer().listen(0, () => { const p = /** @type {import('node:net').AddressInfo} */ (s.address()).port; s.close(() => r(p)); }); });
const base = `http://localhost:${port}`;
const server = spawn(process.execPath, [fileURLToPath(new URL('dev.mjs', import.meta.url))], { env: { ...process.env, PORT: String(port), DH_MOCK_PACE: 'quick', DH_TRIAL_PAGES: String(PAGES), DH_TRIAL_NETWORK_PAGES: '500' }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((resolve, reject) => { server.stdout.on('data', d => { if (String(d).includes('dorkhub on')) resolve(null); }); server.on('exit', () => reject(new Error('the dev server stopped'))); });
const browser = await chromium.launch();

/** @typedef {import('playwright').Page} Page */
/** @param {unknown} cond @param {string} why @returns {asserts cond} */
function need(cond, why) { if (!cond) throw new Error(why); }
const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, colorScheme: /** @type {const} */ ('dark') };
/** the page on `title` is written and settled @param {Page} page @param {string} [title] */
const done = (page, title = '') => page.waitForFunction(t => { const a = document.querySelector('.chamber .article'); return a?.getAttribute('aria-busy') === 'false' && a.querySelector('.a-end .card') && (!t || document.querySelector('.a-title')?.textContent === t); }, title);
/** asks for a page, from the composer or the page's own box @param {Page} page @param {string} title */
async function ask(page, title) { const box = page.locator('#seedIn, .ask input').last(); await box.fill(title); await box.press('Enter'); }
const words = (/** @type {Page} */ page) => page.locator('.a-body').innerText();
const free = (/** @type {Page} */ page) => page.evaluate(() => JSON.parse(localStorage.getItem('dorkhub:auth:v1') || '{}').trial?.pages);
/** the pages this browser keeps, read whole @param {Page} page */
const kept = page => page.evaluate(() => Object.values(JSON.parse(localStorage.getItem('dorkhub:world:v1') || '{}').pages || {}).filter(p => p.text).map(p => p.title).sort());
/** answers a page request itself @param {Page} page @param {(body: any) => object | null} answer null lets it through */
const intercept = (page, answer) => page.route('**/api/write', r => { const a = answer(r.request().postDataJSON()); return a ? r.fulfill(a) : r.continue(); });
const refusal = (/** @type {number} */ status, /** @type {string} */ error) => ({ status, contentType: 'application/json', body: JSON.stringify({ error }) });
/** nothing is wider than the screen @param {Page} page */
const fits = async page => { const n = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); need(n <= 0, `it scrolls sideways by ${n} px`); };

/** @type {Record<string, (page: Page, more: { context: import('playwright').BrowserContext, writes: () => number }) => Promise<void>>} */
const journeys = {
  'the front page: a card opens its page, and Back returns to it': async (page, { writes }) => {
    await page.goto(base); await page.getByRole('heading', { name: 'Learn about anything' }).waitFor();
    need(await page.evaluate(async () => (await document.fonts.ready, document.fonts.check('16px Inter'))), 'the font did not load');
    await page.screenshot({ path: `${shots}/front.png` });
    const card = page.locator('[data-card="octopuses"]'); await card.scrollIntoViewIfNeeded();
    await page.waitForFunction(() => { const i = /** @type {HTMLImageElement} */ (document.querySelector('[data-card="octopuses"] .cv-lit')); return i.complete && i.naturalWidth; });
    const was = await page.evaluate(() => scrollY); await card.click(); await done(page, 'Octopuses');
    need(new URL(page.url()).pathname === '/octopuses' && await page.locator('.a-plate img').first().isVisible() && await page.locator('.keyfacts > *').count() === 3, 'its cover and key facts');
    await page.goBack(); await page.waitForSelector('#ways'); await page.waitForFunction(y => Math.abs(scrollY - y) < 5, was); need(writes() === 0, 'nothing was written');
  },
  'the front page on a wide screen: one view, the way down to its covers, and every other topic at its foot': async page => {
    await page.goto(base); need((await page.locator('.hero').boundingBox())?.height === 900, 'the first view fills the window'); await page.screenshot({ path: `${shots}/front-wide.png` });
    /* nothing on the horizon speaks until it is pointed at: then it says its name and its hook, and opens */
    const way = await page.waitForFunction(() => [...document.querySelectorAll('.globe-dot:not(.back)')].find(d => { const r = d.getBoundingClientRect(); return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest('.globe-dot') === d; })?.getAttribute('data-way')).then(h => h.jsonValue());
    const town = page.locator(`.globe-dot[data-way="${way}"]`), why = page.locator('.globe-why:visible'); need(await why.count() === 0, 'words on the horizon before it is pointed at');
    await town.hover(); await why.first().waitFor(); await town.click(); await done(page, String(way)); await page.goBack(); await page.waitForSelector('.hero-more');
    await page.locator('.hero-more').click(); await page.waitForFunction(() => { const y = document.querySelector('[data-card="black-holes"]')?.getBoundingClientRect().top || 0; return y > 50 && y < 140; });
    const covers = () => page.locator('.bento > .wc:visible').count(), index = page.locator('.lf-more a[data-way="Fireworks"]'); need(await covers() === 12, `${await covers()} covers`);
    await index.click(); await done(page, 'Fireworks'); await page.goBack(); await index.waitFor(); await fits(page);
    /* a narrower window has the whole globe, and the covers the wide one leaves out */
    await page.setViewportSize({ width: 1000, height: 900 }); await page.locator('[data-card="fireworks"]').waitFor(); need(await covers() === 23 && !await index.isVisible() && !await page.locator('.hero-more').isVisible(), 'every cover, and no topic twice'); await fits(page);
  },
  'the globe: a topic typed or walked to is named on it, opens from it, and comes home to it': async page => {
    await page.goto(base);
    await page.fill('#seedIn', 'Volcanoes'); await page.locator('.globe-dots a.on[data-way="Volcanoes"]').waitFor({ state: 'attached' }); await page.locator('.globe-why', { hasText: 'magma' }).waitFor();
    /* and the box stands in its light */
    await page.locator('.cglow[data-kind="phenomenon"]').waitFor({ state: 'attached' }); await page.fill('#seedIn', '');
    await page.locator('.globe-dots a[tabindex="0"]').first().focus(); await page.keyboard.press('ArrowRight'); const to = await page.evaluate(() => /** @type {HTMLElement} */ (document.activeElement).dataset.way || '');
    await page.keyboard.press('Enter'); await done(page, to); await page.goBack(); await page.waitForSelector('.globe'); await page.locator(`.globe-dots a[data-way="${to}"]`).waitFor({ state: 'attached' });
  },
  'the front page is always dark, and a page has the theme the reader gives it': async page => {
    /** how light the paper is, 0 to 255 */ const paper = () => page.evaluate(() => { const c = /** @type {CanvasRenderingContext2D} */ (document.createElement('canvas').getContext('2d')); c.fillStyle = getComputedStyle(document.body).backgroundColor; c.fillRect(0, 0, 1, 1); return c.getImageData(0, 0, 1, 1).data[1]; }), button = page.locator('#themeBtn');
    const dark = async (/** @type {string} */ why) => need(await paper() < 30, `${why}: ${await paper()}`), light = async (/** @type {string} */ why) => need(await paper() > 225, `${why}: ${await paper()}`), still = () => page.waitForFunction(() => !document.documentElement.classList.length);
    /* this browser asks for light */
    await page.goto(base); await page.locator('#ways .wc').first().waitFor(); await dark('the front page'); need(!await button.isVisible(), 'its bar has no theme to change');
    await ask(page, 'Octopuses'); await done(page, 'Octopuses'); await still(); await light('a page, as the device has it'); await page.goBack(); await page.waitForSelector('.hero'); await still(); await dark('Back at the front'); await page.goForward(); await done(page, 'Octopuses'); await still(); await light('and forward');
    /* it changes at once, paper and ink together */
    await button.click(); await button.click(); await page.waitForFunction(() => document.documentElement.dataset.theme === 'dark'); const after = await paper(); await dark('the page, turned dark'); await page.waitForTimeout(700); need(await paper() === after, 'the theme changed in steps'); await still();
    await button.click(); await button.click(); await page.waitForFunction(() => document.documentElement.dataset.theme === 'light'); await page.locator('.logo').click(); await page.waitForSelector('.hero'); await still(); await dark('the front page of a reader who likes it light');
  },
  'suggestions: the keys choose one, Escape puts them away, and nothing typed leaves the page': async (page, { writes }) => {
    const asked = /** @type {string[]} */ ([]); page.on('request', r => { asked.push(`${r.url()} ${r.postData() || ''}`); });
    const rows = page.locator('.sg'), open = page.locator('.composer.open'), chosen = () => page.locator('.sg[aria-selected="true"]').innerText();
    /* the longest list is kept back until one is chosen, as on a slow line */
    let letGo = () => {}; const held = new Promise(r => { letGo = () => r(0); }), rest = page.waitForResponse(/topics-rest-/); rest.catch(() => {}); await page.route(/topics-rest-/, async r => { await held; await r.continue(); });
    await page.goto(base); await page.locator('#seedIn').pressSequentially('sourd'); await rows.filter({ hasText: 'Sourdough starter' }).waitFor(); await page.screenshot({ path: `${shots}/suggestions.png` });
    await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown'); need(/Sourdough starter/.test(await chosen()) && await page.getAttribute('#seedIn', 'aria-activedescendant') === 'sg1', 'the second is chosen');
    letGo(); await (await rest).finished(); await page.waitForTimeout(300); need(/Sourdough starter/.test(await chosen()), 'it is still chosen when more topics have come');
    await page.keyboard.press('Escape'); await open.waitFor({ state: 'detached' }); need(await page.inputValue('#seedIn') === 'sourd', 'Escape kept what was typed');
    await page.locator('#seedIn').pressSequentially('ough s'); await rows.first().waitFor(); need(!asked.some(a => /sourd/i.test(a)) && writes() === 0, 'nothing typed was sent');
    await page.keyboard.press('ArrowDown'); need(/Sourdough starter/.test(await chosen()), 'the first is chosen'); await page.keyboard.press('Enter'); await done(page, 'Sourdough starter'); need(new URL(page.url()).pathname === '/sourdough-starter', 'its address');
    await page.goBack(); await page.waitForSelector('#seedIn'); await page.waitForTimeout(400); need(await page.inputValue('#seedIn') === 'Sourdough starter' && !await open.count(), 'its words are back, and no list over them');
    /* with none chosen, Enter asks for exactly what was typed */
    await page.fill('#seedIn', 'sourdou'); await rows.first().waitFor(); await page.keyboard.press('Enter'); await done(page, 'Sourdou');
  },
  'suggestions on a phone: a tap opens a page that is ready': async (page, { writes }) => {
    await page.goto(base); await page.locator('#seedIn').tap(); await page.locator('#seedIn').pressSequentially('volca'); const row = page.locator('.sg', { hasText: 'Volcanoes' }); await row.waitFor(); await fits(page); need(/Ready/.test(await row.innerText()), 'it says so');
    await page.waitForTimeout(350); await row.tap(); await done(page, 'Volcanoes'); need(writes() === 0, 'nothing was written');
  },
  'a page streams in: nothing moves once shown, and it is there at once the next time': async (page, { writes }) => {
    await page.goto(base);
    /* every frame: each block of the body stands where it first stood, and says what it said, and more */
    await page.evaluate(() => {
      const w = /** @type {any} */ (window); w.moved = []; const seen = new Map();
      const top = (/** @type {any} */ e) => { let y = 0; for (; e; e = e.offsetParent) y += e.offsetTop; return y; };
      const look = () => { for (const p of document.querySelectorAll('.a-body .pb .pcol > *')) { const t = p.textContent || '', y = top(p), was = seen.get(p); if (was && (Math.abs(was.y - y) > 1 || !t.startsWith(was.t))) w.moved.push(`${was.y} to ${y}: ${t.slice(0, 40)}`); if (t) seen.set(p, { y: was ? was.y : y, t }); } w.blocks = seen.size; requestAnimationFrame(look); }; look();
    });
    await ask(page, 'Water bears'); await page.waitForSelector('.status-line'); await done(page, 'Water bears');
    const { moved, blocks } = await page.evaluate(() => ({ moved: /** @type {any} */ (window).moved, blocks: /** @type {any} */ (window).blocks })); need(blocks > 5 && !moved.length, `${blocks} blocks; moved: ${moved.slice(0, 3).join(' | ')}`);
    need(await page.locator('.a-end .card').count() === 6 && await free(page) === PAGES - 1 && page.url() === `${base}/water-bears`, 'six ways on, one free page spent, its own address');
    await page.evaluate(() => scrollTo(0, 0)); await page.screenshot({ path: `${shots}/page.png` }); const text = await words(page);
    await page.reload(); await done(page, 'Water bears'); need(await words(page) === text && writes() === 1, 'a reload shows the same page, and writes nothing');
  },
  'reading on: a link, its card, a key, and the way back': async (page) => {
    await page.goto(`${base}/black-holes`); await done(page, 'Black holes');
    const link = page.locator('.a-body a.hole').nth(1), to = String(await link.getAttribute('data-t')); await link.hover(); await page.locator('#hcard').getByText(to).first().waitFor();
    await page.mouse.move(2, 300); await page.locator('#hcard').waitFor({ state: 'hidden' });
    await link.click(); await page.waitForFunction(t => document.querySelector('.a-title')?.textContent === t, to); await page.goBack(); await done(page, 'Black holes');
    await page.evaluate(() => scrollTo(0, 700)); await page.keyboard.press('1'); await page.waitForFunction(() => location.pathname !== '/black-holes');
    need(await page.evaluate(() => document.activeElement?.classList.contains('a-title')), 'focus follows to the new page');
    /* Back returns to where you were, with nothing left open over it */
    await done(page); await page.keyboard.press('?'); await page.locator('#help[open]').waitFor(); await page.goBack();
    await page.waitForFunction(() => location.pathname === '/black-holes' && Math.abs(scrollY - 700) < 5 && !document.querySelector('dialog[open]'));
    await page.keyboard.press('t'); await page.locator('.trail-list li').nth(2).waitFor(); 
  },
  'a rewrite that fails or is stopped leaves the page you had': async page => {
    await page.goto(base); await ask(page, 'Sourdough'); await done(page, 'Sourdough'); const text = await words(page);
    let how = 'refuse'; await intercept(page, b => (b.fresh && how === 'refuse' ? refusal(402, 'trial_over') : null));
    await page.keyboard.press('r'); await page.locator('.toast', { hasText: 'still here' }).waitFor(); await done(page, 'Sourdough'); need(await words(page) === text, 'the page changed');
    how = 'stop'; await page.keyboard.press('r'); await page.locator('[data-act="stop"]').first().waitFor(); await page.keyboard.press('s'); await page.locator('[data-act="stop"]').first().click(); await done(page, 'Sourdough'); need(await words(page) === text, 'stopping changed the page');
    await page.reload(); await done(page, 'Sourdough'); need(await words(page) === text, 'a reload lost the page'); need(await page.locator('.tool.save').getAttribute('aria-pressed') === 'true', 'a star given while it was rewritten is gone');
  },
  'two tabs keep what each one read': async (page, { context }) => {
    const other = await context.newPage(); await Promise.all([page.goto(`${base}/black-holes`), other.goto(`${base}/dna`)]); await Promise.all([done(page), done(other)]);
    await ask(page, 'Supernovas'); await done(page, 'Supernovas'); await ask(other, 'Fingerprints'); await done(other, 'Fingerprints');
    await page.keyboard.press('s'); await page.waitForFunction(() => document.querySelector('.tool.save')?.getAttribute('aria-pressed') === 'true'); await page.waitForTimeout(600);
    need((await kept(page)).join() === 'Black holes,DNA,Fingerprints,Supernovas', `kept: ${await kept(page)}`);
    await page.reload(); await page.keyboard.press('g'); await page.locator('.yw-sum', { hasText: '4 topics' }).waitFor();
  },
  'two tabs on one page: the whole copy and the newest are kept': async (page, { context }) => {
    const other = await context.newPage(), stored = () => page.evaluate(() => { const w = JSON.parse(localStorage.getItem('dorkhub:world:v1') || '{}'), p = /** @type {any} */ (Object.values(w.pages).find((/** @type {any} */ p) => p.title === 'Sourdough')); return { text: String(p.text), saved: !!p.saved, status: p.status, theme: w.settings.theme }; });
    /* both ask for a page before either has it: both get it whole */
    await Promise.all([page.goto(base), other.goto(base)]); await ask(page, 'Sourdough'); await page.waitForTimeout(700); await ask(other, 'Sourdough'); await Promise.all([done(page, 'Sourdough'), done(other, 'Sourdough')]);
    await page.waitForTimeout(600); need((await stored()).status === 'done', 'kept half written'); const was = await words(other);
    /* one writes it again while the other still shows the old one, and changes something else */
    await page.route('**/api/write', async r => { const a = await r.fetch(), t = await a.text(); await r.fulfill({ response: a, body: t.replace(/\bmock\b/g, 'second mock') }); });
    await page.keyboard.press('r'); await page.waitForFunction(() => /second mock/.test(document.querySelector('.a-body')?.textContent || '')); await done(page, 'Sourdough'); await page.waitForTimeout(600);
    await other.locator('#themeBtn').click(); await other.locator('#themeBtn').click(); await other.locator('.a-title').click(); await other.keyboard.press('s'); await other.waitForTimeout(600);
    need(await words(other) === was, 'the page being read changed'); const now = await stored(); need(/second mock/.test(now.text) && now.saved && now.theme === 'dark', `kept: ${/second mock/.test(now.text)}, ${now.saved}, ${now.theme}`);
    await page.waitForFunction(() => document.documentElement.dataset.theme === 'dark'); await other.locator('#themeBtn').click(); await page.waitForFunction(() => !document.documentElement.dataset.theme);
    /* the newer one is there once the old one is left */
    await other.locator('.logo').click(); await other.waitForSelector('.hero'); await other.goBack(); await done(other, 'Sourdough'); need(/second mock/.test(await words(other)), 'the old one came back');
  },
  'a tab left and come back to: the trail goes on, both pages are in Your world, and the front page keeps its place': async (page, { context }) => {
    await page.goto(`${base}/tide-pools`); if (await page.locator('.guard [data-act="write-page"]').count()) await page.locator('.guard [data-act="write-page"]').click(); await done(page); await page.waitForTimeout(600);
    const [next] = await Promise.all([context.waitForEvent('page'), page.evaluate(() => { open('/pompeii'); })]); await done(next, 'Pompeii'); await next.waitForTimeout(600);
    const steps = await page.evaluate(() => JSON.parse(localStorage.getItem('dorkhub:world:v1') || '{}').trails.map((/** @type {any} */ t) => t.steps.map((/** @type {any} */ s) => s[3]).join()).join(' | ')); need(steps === 'start,link', `trails: ${steps}`);
    await next.keyboard.press('g'); await next.locator('.yw-sum', { hasText: '2 topics' }).waitFor(); await page.keyboard.press('s');
    await next.waitForFunction(() => Object.values(JSON.parse(localStorage.getItem('dorkhub:world:v1') || '{}').pages || {}).some((/** @type {any} */ p) => p.saved), null, { timeout: 5000 }).catch(() => need(false, 'what the other tab saved was lost'));
    await page.goto(base); await page.locator('[data-card="diamonds"]').scrollIntoViewIfNeeded(); await page.waitForTimeout(500); const top = () => page.locator('[data-card="diamonds"]').evaluate(e => Math.round(e.getBoundingClientRect().top)), at = await top();
    await page.reload(); await page.waitForSelector('#ways .wc'); await page.waitForTimeout(800); need(Math.abs(await top() - at) < 5, `the card was at ${at}, now ${await top()}`);
  },
  'the first screen is there before the script, stays put when it comes, and keeps what was asked of it': async (page, { context }) => {
    /** a page whose script and whole stylesheet wait until they are let go @param {Page} p @param {string} at */
    const early = async (p, at) => { let go = () => {}; const held = new Promise(ok => { go = () => ok(null); }); await p.route(/\/assets\/(app|page)-.*\.(js|css)$/, async r => { await held; await r.continue(); }); await p.goto(`${base}${at}`, { waitUntil: 'commit' }); await p.locator('.late').waitFor({ state: 'attached' }); return go; };
    const taken = (/** @type {Page} */ p) => p.waitForFunction(() => !document.documentElement.dataset.wait), waits = (/** @type {Page} */ p) => p.evaluate(() => document.documentElement.dataset.wait);
    const spots = (/** @type {Page} */ p) => p.evaluate(() => ['.a-plate', '.where', '.a-title', '.deck'].map(s => { const r = /** @type {Element} */ (document.querySelector(s)).getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round).join(' '); }).join(' | '));
    let go = await early(page, '/black-holes'); need(await waits(page) === 'new', 'a first visit'); await page.locator('.a-title', { hasText: 'Black holes' }).waitFor(); await page.waitForFunction(() => document.fonts.check('700 40px Inter')); await page.waitForTimeout(700); const was = await spots(page); go(); await done(page, 'Black holes'); need(await spots(page) === was, `it moved: ${was}, then ${await spots(page)}`);
    /* read once, it is theirs, so it waits to be shown as they have it; another page shows, but for what is theirs in the bar */
    await page.locator('#themeBtn').click(); await page.waitForFunction(() => JSON.parse(localStorage.getItem('dorkhub:world:v1') || '{}').settings?.theme === 'light');
    const theirs = await context.newPage(); go = await early(theirs, '/octopuses'); need(await theirs.evaluate(() => document.documentElement.dataset.theme) === 'light', 'a page is in their theme from the first frame'); go(); await theirs.close();
    const next = await context.newPage(); go = await early(next, '/black-holes'); need(await waits(next) === 'hold' && !await next.locator('.a-title').isVisible(), 'a page already read waits'); go(); await done(next, 'Black holes'); need(await next.locator('.a-title').isVisible(), 'and shows'); await next.close();
    /* back at the front: dark from the first frame, whatever their theme is, and what is typed and asked for before the script comes is done when it does */
    const front = await context.newPage(); go = await early(front, '/'); need(await waits(front) === 'back' && await front.evaluate(() => document.documentElement.dataset.theme) === 'dark', 'it is dark'); await front.locator('#startH').waitFor(); await front.fill('#seedIn', 'Supernovas'); await front.press('#seedIn', 'Enter'); go(); await done(front, 'Supernovas'); await front.close();
    const blank = await context.newPage(); go = await early(blank, '/a-topic-of-my-own'); need(!await blank.locator('.hero, .chamber').count(), 'nothing is drawn for an address nobody has written'); go(); await blank.locator('.guard').waitFor();
    const plain = await context.newPage(); go = await early(plain, '/'); await plain.locator('#seedGo').click(); go(); await taken(plain); await plain.waitForFunction(() => document.querySelector('.a-title')); await plain.close();
  },
  'a page whose script never comes says so': async page => {
    await page.route('**/assets/app-*.js', r => r.fulfill({ status: 404, body: '' })); await page.goto(`${base}/black-holes`); await page.locator('.late').waitFor({ timeout: 8000 });
    await page.unroute('**/assets/app-*.js'); await page.locator('.late a').click(); await done(page, 'Black holes');
  },
  'the tools: expand, check against Wikipedia, quiz, recap': async page => {
    await page.goto(`${base}/black-holes`); await done(page); await ask(page, 'Supernovas'); await done(page, 'Supernovas');
    await page.locator('.pb').first().hover(); await page.locator('.ptool').first().click(); await page.locator('[data-uf="simpler"]').click(); await page.locator('.xp', { hasText: /mock/ }).waitFor();
    for (const [key, there] of [['d', '.doubt .dq-r > div'], ['q', '.qz-o button']]) { await page.keyboard.press(key); await page.locator(there).first().waitFor(); if (key !== 'd') { await page.keyboard.press('Escape'); await page.locator('#sheet').waitFor({ state: 'hidden' }); } }
    /* closed before its questions are all written, the quiz has them all the same */
    await page.keyboard.press('q'); await page.locator('.qz-n', { hasText: '1 of 5' }).waitFor(); await page.keyboard.press('Escape'); await page.locator('#sheet').waitFor({ state: 'hidden' });
    /* the line at the page's foot offers the check too, and asked for again it is only shown again */
    const before = await page.locator('.dq-r > div').count(); await page.locator('.colfoot [data-act="doubt"]').click(); await page.waitForTimeout(300); need(before === 3 && await page.locator('.dq-r > div').count() === 3, 'three claims, once each');
  },
  'an older trail is the one its recap is about': async page => {
    for (const t of ['black-holes', 'supernovas', 'dna', 'fingerprints']) { await page.goto(`${base}/${t}`); await done(page); }
    /* the first two an hour before the others: two sittings, two trails */
    await page.evaluate(() => { const w = JSON.parse(localStorage.getItem('dorkhub:world:v1') || '{}'), all = w.trails.flatMap((/** @type {any} */ t) => t.steps).sort((/** @type {any} */ a, /** @type {any} */ b) => a[1] - b[1]); w.trails = [{ id: 'now', steps: all.slice(2) }, { id: 'then', steps: all.slice(0, 2).map((/** @type {any} */ s) => [s[0], s[1] - 36e5, ...s.slice(2)]) }]; dispatchEvent(new Event('x')); sessionStorage.setItem('w', JSON.stringify(w)); });
    await page.goto(`${base}/robots.txt`); await page.evaluate(() => localStorage.setItem('dorkhub:world:v1', String(sessionStorage.getItem('w'))));
    await page.goto(`${base}/fingerprints`); await done(page); await page.locator('#sideBtn').click(); await page.locator('[data-tab="trails"]').click(); await page.locator('.trails [data-trail="then"], .trails li:nth-child(2) button').first().click();
    await page.locator('.trail-list', { hasText: 'Black holes' }).waitFor();
    const [asked] = await Promise.all([page.waitForRequest(r => r.url().endsWith('/api/write') && r.postDataJSON()?.task === 'recap'), page.locator('#sheetFoot [data-act="recap"]').click()]);
    const about = asked.postDataJSON().input.pages.map((/** @type {any} */ p) => p.title).join(); need(about === 'Black holes,Supernovas', `the recap is about ${about}`);
  },
  'a recap is the trail with a line from each page, and grows by the new ones': async page => {
    /** @type {number[]} */ const asked = []; page.on('request', r => { if (r.url().endsWith('/api/write') && r.postDataJSON()?.task === 'recap') asked.push(r.postDataJSON().input.pages.length); });
    const recap = async () => { await page.evaluate(() => /** @type {HTMLElement} */ (document.activeElement)?.blur()); await page.keyboard.press('f'); await page.locator('.tr-on .card').first().waitFor(); };
    await page.goto(`${base}/black-holes`); await done(page); await ask(page, 'Supernovas'); await done(page, 'Supernovas'); await page.evaluate(() => scrollTo(0, 500));
    await recap(); need(page.url() === `${base}/trail/black-holes/supernovas`, page.url()); need(await page.locator('.cd-k').count() === 2 && await page.locator('.tr-wait > *').count() === 0, 'two lines, and nothing still coming'); await page.screenshot({ path: `${shots}/recap.png`, fullPage: true });
    /* what it leads to are topics not opened yet, and Back is where the reader was */
    const ways = await page.locator('.tr-on .cd-t').allInnerTexts(); need(ways.length === 4 && !ways.some(t => /^(black holes|supernovas)$/i.test(t)), ways.join());
    await page.goBack(); await done(page, 'Supernovas'); await page.waitForFunction(() => Math.abs(scrollY - 500) < 5); await page.goForward(); await page.locator('.cd-k').nth(1).waitFor();
    await page.locator('.tr-on .card').first().click(); await done(page, ways[0]); await recap(); need(await page.locator('.cd-k').count() === 3 && asked.join() === '2,1', `asked for ${asked}`);
    /* a line that can't be written leaves the trail as it is, says why, and can be asked for again */
    await page.goBack(); await done(page, ways[0]); await ask(page, 'Quicksand'); await done(page, 'Quicksand'); await page.route('**/api/write', r => (r.request().postDataJSON()?.task === 'recap' ? r.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"trial_paused"}' }) : r.continue()));
    await recap(); await page.locator('.tr-wait .tstate').waitFor(); need(await page.locator('.cd-k').count() === 3 && await page.locator('.fan-door[data-walk]').count() === 4, 'the trail is whole');
    await page.unroute('**/api/write'); await page.locator('[data-act="recap-again"]').click(); await page.locator('.cd-k').nth(3).waitFor(); need(await page.locator('.tr-wait > *').count() === 0, 'and nothing is left to say');
  },
  'your world: a page adds to it, and it is gone down to, walked by keyboard and gone back to': async page => {
    for (const t of ['black-holes', 'supernovas', 'dna', 'fingerprints', 'enigma-machine', 'pompeii', 'volcanoes']) { await page.goto(`${base}/${t}`); await done(page); }
    /* where the page is comes up at its end, and leads to its place on the globe */
    await page.keyboard.press('s'); const strip = page.locator('.ws'); await strip.scrollIntoViewIfNeeded(); await strip.locator('.gs').waitFor(); await strip.locator('.gs-n.me', { hasText: 'Volcanoes' }).waitFor(); need(/Your world: Earth/.test(await strip.innerText()), await strip.innerText()); await strip.click();
    await page.locator('.yw-t', { hasText: 'Volcanoes' }).waitFor(); const at = () => new URL(page.url()).pathname + new URL(page.url()).search; need(at() === '/world?at=volcanoes' && await page.locator('.yw-a .save').getAttribute('aria-pressed') === 'true', 'its place, and that it is saved');
    /* a step out, to the whole of it; along the fields by keyboard, one to the next, dark or not */
    await page.keyboard.press('Escape'); await page.locator('.yw-sum', { hasText: '7 topics in' }).waitFor(); need(at() === '/world', at()); await page.waitForTimeout(1200); await page.screenshot({ path: `${shots}/world.png` });
    await page.locator('.yw-row button', { hasText: 'Space' }).click(); await page.locator('.yw-sum', { hasText: '2 topics' }).waitFor(); need(at() === '/world?field=space', at()); await page.keyboard.press('ArrowRight'); await page.locator('.yw-t', { hasText: 'Science' }).waitFor(); await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight'); await page.locator('.yw-t', { hasText: 'Technology' }).waitFor();
    /* a topic from its field, its page, and back to where it was */
    await page.locator('.yw-p.on', { hasText: 'Enigma machine' }).locator('i').click(); await page.locator('.yw-t', { hasText: 'Enigma machine' }).waitFor(); await page.locator('[data-yw="open"]').click(); await done(page, 'Enigma machine'); await page.goBack(); await page.locator('.yw-t', { hasText: 'Enigma machine' }).waitFor(); need(at() === '/world?at=enigma-machine', at());
    await page.goto(base); const card = page.locator('.wc-world'); await card.scrollIntoViewIfNeeded(); await card.locator('.gs').waitFor(); need(/7 topics/i.test(await card.innerText()), 'the front page shows it'); await card.click(); await page.waitForURL('**/world');
  },
  'your world: two topics are connected by a page, and what is not read yet opens from it': async (page, { writes }) => {
    for (const t of ['black-holes', 'dna', 'pompeii']) { await page.goto(`${base}/${t}`); await done(page); }
    await page.goto(`${base}/world?at=black-holes`); await page.locator('[data-yw="link"]').click(); await page.locator('#sheet [data-bridge]', { hasText: 'DNA' }).click(); await page.waitForFunction(() => location.pathname.startsWith('/connect/')); await done(page); need(writes() === 1, `${writes()} written`);
    await page.keyboard.press('g'); await page.locator('.yw-sum', { hasText: '4 topics' }).waitFor(); const ahead = page.locator('.yw-next'), to = await ahead.locator('span').innerText(); await ahead.click(); await done(page, to);
    await page.goto(`${base}/world`); await page.locator('.yw-sum', { hasText: '5 topics' }).waitFor();
  },
  'your world: it starts dark, and a page written here is filed by its title and first line alone': async page => {
    /** @type {any[]} */ const asked = []; page.on('request', r => { if (r.url().endsWith('/api/write') && r.postDataJSON()?.task === 'shelves') asked.push(r.postDataJSON().input); });
    await page.goto(`${base}/world`); await page.locator('.yw-sum', { hasText: 'dark until you read' }).waitFor(); need(await page.locator('.yw-row button').count() === 14 && await page.locator('.yw-all').count() === 0, 'fourteen fields, and no list yet');
    /* a dark field opens on a page to start with, there at once */
    await page.locator('.yw-row button', { hasText: 'Everyday life' }).click(); await page.locator('.yw-sum', { hasText: 'Nothing here yet' }).waitFor(); const start = page.locator('.yw-next'), to = await start.locator('span').innerText(); await start.click(); await done(page, to);
    await ask(page, 'Sourdough'); await done(page, 'Sourdough'); await page.keyboard.press('g'); await page.locator('.yw-sum', { hasText: '2 topics' }).waitFor();
    await page.waitForFunction(() => Object.values(JSON.parse(localStorage.getItem('dorkhub:world:v1') || '{}').pages).every((/** @type {any} */ p) => p.shelf)); need(asked.length === 1 && asked[0].pages.length === 1 && Object.keys(asked[0].pages[0]).sort().join() === 'deck,title', JSON.stringify(asked)); await page.reload(); await page.locator('.yw-sum', { hasText: '2 topics' }).waitFor(); await page.waitForTimeout(500); need(asked.length === 1, 'asked once');
  },
  'your world, after a while: a subject three pages share, the list and its search, and a trail over it': async page => {
    await page.goto(`${base}/robots.txt`); await page.evaluate(async () => { const w = await (await fetch('/sample/40.json')).json(); localStorage.setItem('dorkhub:world:v1', JSON.stringify(w)); });
    await page.goto(`${base}/world?field=space`); await page.locator('.yw-subs button', { hasText: 'spaceflight' }).click(); need(await page.locator('.yw-p.pk').count() === 3, 'its three topics, alone'); await fits(page);
    await page.locator('.yw-cue').click(); await page.locator('#ywFind').waitFor(); await page.fill('#ywFind', 'zzz'); await page.locator('.yw-none', { hasText: 'zzz' }).waitFor(); await page.fill('#ywFind', 'octo'); need(await page.locator('.yw-cols li:visible').count() === 1, 'one matches'); await page.press('#ywFind', 'Enter'); await page.locator('.yw-t', { hasText: 'Octopuses' }).waitFor();
    await page.goto(`${base}/world`); const trail = page.locator('[data-trail]').first(); await trail.scrollIntoViewIfNeeded(); await trail.click(); await page.locator('.yw-t .wo-to').waitFor(); need(/^\?trail=/.test(new URL(page.url()).search), page.url()); await page.locator('[data-yw="steps"]').click(); await page.locator('.trail-list').waitFor(); await page.keyboard.press('Escape'); await page.locator('#sheet').waitFor({ state: 'hidden' });
    const [file] = await Promise.all([page.waitForEvent('download'), (async () => { await page.goto(`${base}/world`); await page.locator('[data-yw="image"]').click(); })()]); need(file.suggestedFilename() === 'my-dorkhub-world.png', file.suggestedFilename());
  },
  'a link from outside is written only when asked, and a trail link lets you walk it': async (page, { writes }) => {
    await page.goto(`${base}/a-guarded-topic`); await page.locator('.guard [data-act="write-page"]').waitFor(); need(writes() === 0, 'the link spent a page');
    /* leaving and coming back while it is written shows it, not the question again */
    await page.locator('[data-act="write-page"]').click(); await page.waitForSelector('.a-body .pb'); await page.locator('.logo').click(); await page.waitForSelector('#seedIn'); await page.goBack(); await done(page, 'A guarded topic'); need(writes() === 1, 'it was written once');
    await page.goto(`${base}/trail/black-holes/supernovas/whale-falls`); await page.getByRole('heading', { name: 'From Black holes to Whale falls' }).waitFor(); await page.locator('.fan-door').nth(1).click(); await done(page, 'Supernovas'); need(writes() === 1, 'the trail wrote a page');
  },
  'the free pages run out, a bad key is turned down, and a good one goes on': async page => {
    await page.goto(base);
    for (let i = 1; i <= PAGES; i++) { await ask(page, `Mock topic ${i}`); await done(page, `Mock topic ${i}`); }
    await ask(page, 'One topic too many'); const over = page.locator('.state[data-state="trial_over"]'); await over.waitFor(); need(await over.locator('.way').count() === 3 && await free(page) === 0, 'three free ways on');
    await over.locator('[data-act="keys"]').click(); await page.fill('#keyIn', 'sk-ant-bad-0000000000'); await page.locator('[data-act="key-save"]').click(); await page.locator('#keyMsg', { hasText: 'turned that key down' }).waitFor();
    await page.fill('#keyIn', 'sk-ant-test-0000000000'); await page.locator('[data-act="key-save"]').click(); await done(page, 'One topic too many');
  },
  'a voice is heard before it is chosen, a sheet closes from beside it, and a key says whose it is': async page => {
    await page.goto(base); await page.locator('.cvoice summary').click(); const said = () => page.locator('.cvoice q.on').textContent(); const own = await said();
    await page.locator('.cvoice label').nth(3).hover(); need(await said() !== own, 'pointing at a voice says its line'); await page.locator('.cvoice label').nth(1).click(); await page.waitForFunction(() => !document.querySelector('.cvoice[open]') && document.querySelector('#seedVoice')?.textContent === 'Storyteller');
    await page.locator('#seedKey').click(); await page.fill('#keyIn', 'vck_0'); await page.locator('#keyMsg', { hasText: 'Vercel AI Gateway key' }).waitFor(); await page.fill('#keyIn', 'hello'); await page.keyboard.press('Enter'); await page.locator('#keyMsg', { hasText: 'start with sk-ant-' }).waitFor(); await page.screenshot({ path: `${shots}/keys.png` });
    await page.mouse.click(40, 450); await page.locator('#sheet').waitFor({ state: 'hidden' });
  },
  'live writing is paused: the page says so and offers pages that are free': async page => {
    await intercept(page, b => (b.task === 'page' && /moths/i.test(b.input.title) ? refusal(503, 'trial_paused') : null));
    await page.goto(base); await ask(page, 'Why do moths fly toward lights?'); const way = page.locator('.state[data-state="trial_paused"] .way').first(); const to = String(await way.getAttribute('data-way')); await way.click(); await done(page, to);
  },
  'a page that opens with a drawing reads whole, with the drawing or without it': async page => {
    await page.goto(`${base}/rubiks-cube`); await done(page); await page.locator('.a-plate svg').first().waitFor();
    await page.route('**/assets/13-plates-*', r => r.abort()); await page.goto(`${base}/magnets`); await done(page, 'Magnets'); await page.locator('.a-plate').waitFor({ state: 'detached' });
  },
  'a page of extremes keeps its shape, on a phone and on a small one': async page => {
    await intercept(page, b => (b.task === 'page' && b.input.title === QUESTION ? { status: 200, contentType: 'text/plain; charset=utf-8', body: outlierPage() } : null));
    await page.goto(base); await ask(page, QUESTION); await done(page); await fits(page); await page.screenshot({ path: `${shots}/extremes-phone.png`, fullPage: true });
    await page.setViewportSize({ width: 320, height: 640 }); await page.waitForTimeout(300); await fits(page); need(!/\*|\[\[/.test(await words(page)), 'a mark shows in the words');
    for (const at of ['', 'world', 'trail/black-holes/supernovas/whale-falls']) { await page.goto(`${base}/${at}`); await page.waitForTimeout(300); await fits(page); }
  },
  'on a phone: the tools button, a link in two taps, and the menu': async page => {
    await page.goto(`${base}/black-holes`); await done(page); await page.locator('.fab-main').tap(); await page.locator('[data-fab="save"]').tap(); await page.waitForFunction(() => document.querySelector('.tool.save')?.getAttribute('aria-pressed') === 'true');
    const link = page.locator('.a-body a.hole').nth(2), to = String(await link.getAttribute('data-t')); await link.scrollIntoViewIfNeeded(); await link.tap(); await page.locator('#hcard.docked', { hasText: to }).waitFor(); await page.screenshot({ path: `${shots}/phone-link.png` });
    await link.tap(); await page.waitForFunction(t => document.querySelector('.a-title')?.textContent === t, to); await page.locator('#menuBtn').tap(); await page.locator('#menu [role^="menuitem"]').first().waitFor();
  },
};

const only = process.argv[2]?.toLowerCase(); const names = Object.keys(journeys).filter(n => !only || n.toLowerCase().includes(only));
const queue = names.slice(); let failed = names.length ? 0 : 1; const t0 = Date.now();
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let name; (name = queue.shift());) {
    const context = await browser.newContext(/phone/.test(name) ? PHONE : { viewport: { width: 1360, height: 900 } }); context.setDefaultTimeout(15000);
    /** @type {string[]} */ const errors = []; let writes = 0; const t = Date.now();
    /* pictures come from Wikipedia, which the journeys leave alone */
    await context.route('**/api/picture?*', r => r.fulfill({ status: 204 }));
    context.on('weberror', e => errors.push(e.error().message));
    context.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
    context.on('response', r => { if (r.url().endsWith('/api/write') && r.status() === 200 && !r.headers()['x-dh-cache'] && r.request().postDataJSON()?.task === 'page') writes++; });
    const page = await context.newPage(); let why = '';
    try { await journeys[name](page, { context, writes: () => writes }); if (errors.length) why = `on the page: ${errors[0]}`; } catch (e) { why = String(/** @type {any} */ (e)?.message || e).split('\n').slice(0, 3).join(' '); }
    if (why) { failed++; await page.screenshot({ path: `${shots}/FAILED ${name.replace(/[^a-z ]/gi, '').slice(0, 50)}.png` }).catch(() => {}); }
    console.log(`${why ? 'FAIL' : 'ok  '} ${name} (${((Date.now() - t) / 1000).toFixed(1)} s)${why ? `\n     ${why}` : ''}`);
    await context.close();
  }
}));
console.log(`${names.length - failed} of ${names.length} journeys, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
await browser.close(); server.kill(); rmSync(fileURLToPath(new URL(`../node_modules/.cache/dorkhub-${port}`, import.meta.url)), { recursive: true, force: true });
process.exit(failed ? 1 : 0);
