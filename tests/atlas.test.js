// Your world as a place: what is on the map, what makes a region, and a geography that stays put as it grows.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { named } from '../lib/evidence.js';
import { ROOM, buildAtlas, findRegions, groundOf, heightAt, layOut, leadsOf, meetings, offshore, placeKeyOf, stepFrom, unjoined } from '../src/shared/atlas.js';
import { ballOf } from '../src/app/11-map-eye.js';
import { landOf, project, unproject } from '../src/app/11-map-land.js';
import { pageId, topicKey } from '../src/shared/world.js';
import { client } from './helpers.js';

/** A read page and what it links to. @param {string} title @param {string[]} [links] @param {number} [last] @param {any} [extra] */
const page = (title, links = [], last = 1, extra = {}) => { const req = { title, lens: 'encyclopedic', q: false, ctx: '', bridge: null, ...extra.req }; return { id: pageId(req), title, status: 'done', kind: 'concept', last, first: last, links: links.map(t => [topicKey(t), t, 'thing', `${t} hook`]), ...extra, req }; };
/** @param {any[]} list */ const byId = list => Object.fromEntries(list.map(p => [p.id, p]));
/** @param {any} atlas @param {string} title */ const at = (atlas, title) => atlas.places[atlas.at.get(topicKey(title))];
/** @param {any} atlas */ const kept = atlas => Object.fromEntries(atlas.places.map((/** @type {any} */ p) => [p.key, [p.x, p.y]]));

/** Clusters of pages that link one another, and, all of them, one topic nobody has read. @param {number} groups @param {number} each */
function islands(groups, each) {
  const out = []; for (let i = 0; i < each; i++) for (let g = 0; g < groups; g++) { const near = Array.from({ length: each }, (_, k) => `G${g} T${k}`).filter((_, k) => k !== i && k % 2 === i % 2 || k === i - 1); out.push(page(`G${g} T${i}`, [...near, `Ahead of G${g}`, ...(i === 0 ? ['Between them all'] : [])], out.length + 1)); }
  return out;
}

test('a place for every topic read, its ties, and what it leads to', () => {
  const a = page('Volcanoes', ['Pompeii', 'Magma', 'Diamonds'], 3), b = page('Pompeii', ['Volcanoes', 'Vesuvius', 'Magma'], 5);
  const story = page('Volcanoes', [], 9, { req: { lens: 'story' } }), failed = page('Atlantis', [], 7, { status: 'error' });
  const A = buildAtlas(byId([a, b, story, failed]), [{ steps: [[a.id, 1, null, 'start'], [b.id, 2, a.id, 'link']] }], { current: b.id });
  assert.deepEqual(A.places.map(p => p.key), ['volcanoes', 'pompeii'], 'one place a topic, in any voice, in the order they were read; a page that never came through is not in your world');
  assert.equal(at(A, 'Volcanoes').pid, story.id, 'a topic opens at its latest page'); assert.ok(at(A, 'Pompeii').cur);
  assert.equal(A.ties.length, 1); assert.ok(A.ties[0].link && A.ties[0].went, 'the way you went is on the link you used');
  assert.deepEqual([...A.ahead.keys()].sort(), ['diamonds', 'magma', 'vesuvius']); assert.deepEqual([A.ahead.get('magma')?.from, A.ahead.get('magma')?.hook], [[0, 1], 'Magma hook']);
  assert.equal(buildAtlas(byId([a, b]), [], { max: 1 }).places[0].key, 'pompeii', 'with too many, the latest read');
});

test('a connecting page is tied to its pair, and raises land between them', () => {
  const pair = page('Tulip mania and Radiocarbon dating', [], 3, { req: { bridge: ['Tulip mania', 'Radiocarbon dating'] } }); assert.equal(placeKeyOf(pair), 'c:radiocarbon dating|tulip mania');
  const A = findRegions(buildAtlas(byId([page('Tulip mania', [], 1), page('Radiocarbon dating', [], 2), pair]), [])); assert.equal(A.ties.length, 2); layOut(A);
  const [p, q] = [at(A, 'Tulip mania'), A.places.find(x => x.pair)], g = groundOf(A); let wet = 0; for (let s = 0; s <= 20; s++) if (heightAt(g, p.x + (q.x - p.x) * s / 20, p.y + (q.y - p.y) * s / 20) <= 0) wet++;
  assert.ok(wet < 6, `the way over is mostly land (${wet} of 21 points are sea)`);
});

test('regions are the pages that belong together, and a name stays with its region as that grows', () => {
  const pages = islands(3, 5), A = findRegions(buildAtlas(byId(pages), [])); assert.deepEqual(A.regions.map(r => r.places.length), [5, 5, 5]);
  for (const r of A.regions) assert.equal(new Set(r.places.map(i => A.places[i].title.slice(0, 2))).size, 1, 'each is one cluster'); assert.match(A.regions[0].name, /^Around G\d T\d$/, 'until it has a name it goes by the place it is around');
  const names = A.regions.map((r, i) => ({ name: `Land ${i}`, keys: r.places.map(p => A.places[p].key), n: 5 })), more = [...pages, page('G1 T9', ['G1 T0', 'G1 T1', 'G1 T2'], 99)];
  const B = findRegions(buildAtlas(byId(more), []), names); assert.deepEqual(B.regions.map(r => r.named?.name).sort(), ['Land 0', 'Land 1', 'Land 2']);
  const home = B.regions[at(B, 'G1 T9').region]; assert.equal(home.name, A.regions[at(A, 'G1 T0').region].name.replace(/.*/, names[at(A, 'G1 T0').region].name), 'the new page joined the region it links to'); assert.equal(home.places.length, 6);
});

test('laid out, every name has room and there is sea between regions; the same world lies the same way twice', () => {
  const make = () => { const A = findRegions(buildAtlas(byId(islands(5, 7)), [])); assert.ok(layOut(A)); return A; }; const A = make(); assert.deepEqual(kept(make()), kept(A));
  for (const [i, p] of A.places.entries()) for (const q of A.places.slice(i + 1)) assert.ok(Math.hypot((p.x - q.x) / ROOM.x, (p.y - q.y) / ROOM.y) > .75, `${p.title} and ${q.title} are on top of each other`);
  const g = groundOf(A); for (const p of A.places) assert.ok(heightAt(g, p.x, p.y) > 0, `${p.title} is at sea`);
  assert.equal(layOut(A, kept(A)), false, 'nothing new, nothing moves');
});

test('read a page at a time, the map grows and what was there hardly moves', () => {
  const list = islands(4, 6); /** @type {Record<string, number[]>} */ let pos = {}, before = pos; /** @type {any} */ let A; let most = 0;
  for (let n = 1; n <= list.length; n++) { A = findRegions(buildAtlas(byId(list.slice(0, n)), [])); layOut(A, pos); before = pos; pos = kept(A); if (n > 8) for (const k of Object.keys(before)) most = Math.max(most, Math.hypot(pos[k][0] - before[k][0], pos[k][1] - before[k][1])); }
  assert.ok(most < 2.2 * ROOM.x, `one page moved a place by ${Math.round(most)}`); assert.equal(A.regions.length, 4);
  for (const [i, p] of A.places.entries()) for (const q of A.places.slice(i + 1)) assert.ok(Math.hypot((p.x - q.x) / ROOM.x, (p.y - q.y) / ROOM.y) > .6, `${p.title} and ${q.title} are on top of each other`);
});

test('where pages meet: the topics several lead to, first of all those between two regions', () => {
  const A = findRegions(buildAtlas(byId(islands(3, 5)), [])); const met = meetings(A); assert.equal(met[0].title, 'Between them all', 'three pages, but in three regions'); assert.equal(met[0].regions.length, 3); assert.equal(met.length, 4);
  assert.ok(meetings(A, { region: 0, count: 9 }).every(u => u.regions.includes(0)));
  layOut(A); const g = groundOf(A), off = offshore(A, g, met); assert.equal(off.size, 4); for (const { x, y } of off.values()) assert.ok(heightAt(g, x, y) <= 0, 'what is not read yet lies off the coast'); assert.deepEqual([...offshore(A, g, met)], [...off]);
  const p = list0(A); assert.deepEqual(leadsOf(A, p.i, p.page.links).map(u => u.title), ['Ahead of G0', 'Between them all']);
});
/** @param {any} A */ const list0 = A => ({ i: A.at.get('g0 t0'), page: islands(3, 5).find(p => p.title === 'G0 T0') });

test('two pages that belong together go by both their names', () => {
  const A = findRegions(buildAtlas(byId([page('Octopuses', ['Dreams']), page('Dreams', [], 2)]), [])); assert.deepEqual(A.regions.map(r => r.name), ['Octopuses and Dreams']);
});

test('an empty world, and a world of one', () => {
  const none = findRegions(buildAtlas({}, [])); assert.equal(layOut(none), false); assert.deepEqual([none.places.length, none.regions.length, meetings(none).length], [0, 0, 0]); landOf(none, groundOf(none)); assert.equal(unjoined(none), null);
  const start = offshore(none, groundOf(none), ['Black holes', 'Quicksand', 'Stonehenge'].map(t => ({ key: t, title: t, kind: '', hook: '', from: [], last: 0, rank: 0 }))); assert.equal(new Set([...start.values()].map(p => `${p.x},${p.y}`)).size, 3, 'and somewhere to start lies in its water');
  const one = findRegions(buildAtlas(byId([page('Umami', ['Glutamate'])]), [])); layOut(one); assert.ok(heightAt(groundOf(one), one.places[0].x, one.places[0].y) > 0);
});

test('the map lies on a ball: what is on screen goes back to where it is, and the ball grows with the world', () => {
  const eye = { x: 40, y: -30, k: 1.1, ball: 600, tilt: .6, rise: 80, cx: 700, cy: 420 }; assert.deepEqual(project(eye, 40, -30).slice(0, 2).map(Math.round), [700, 420], 'what is looked at is in the middle');
  for (const [x, y] of [[40, -30], [300, 120], [-260, -240], [90, 380]]) { const [sx, sy, facing] = project(eye, x, y), back = unproject(eye, sx, sy); assert.ok(facing > 0); assert.ok(Math.hypot(back[0] - x, back[1] - y) < .01, `${x},${y} came back as ${back}`); }
  assert.ok(project(eye, 40, -30, 1)[1] < 420, 'what is high stands up'); assert.ok(project(eye, 40, -30 - 600 * 1.4)[2] < 0, 'and what is far enough is over the horizon');
  const few = findRegions(buildAtlas(byId(islands(1, 2)), [])), many = findRegions(buildAtlas(byId(islands(6, 7)), [])); layOut(few); layOut(many); assert.ok(ballOf([]) <= ballOf(few.places) && ballOf(few.places) < ballOf(many.places));
});

test('a page is a summit, the higher the more it is tied to', () => {
  const hub = page('Hub', ['A', 'B', 'C', 'D', 'E'], 1), A = findRegions(buildAtlas(byId([hub, ...['A', 'B', 'C', 'D', 'E'].map((t, i) => page(t, ['Hub'], i + 2))]), [])); layOut(A); const { tops } = landOf(A, groundOf(A)); assert.ok(tops.every((/** @type {number} */ t) => t > .1), 'every page stands above the sea'); assert.equal(tops.indexOf(Math.max(...tops)), A.at.get('hub'));
});

test('two pages nothing joins are from different lands, with no way between those, and change with the day', () => {
  const A = findRegions(buildAtlas(byId(islands(4, 4)), [])); const seen = new Set(); for (let day = 0; day < 12; day++) { const two = unjoined(A, day); assert.ok(two); const [a, b] = two.map(i => A.places[i]); assert.notEqual(a.region, b.region); assert.ok(!A.ties.some(t => (t.link || t.went) && [A.places[t.a].region, A.places[t.b].region].sort().join() === [a.region, b.region].sort().join())); seen.add(two.join()); } assert.ok(seen.size > 3, `${seen.size} in twelve days`);
  const joined = findRegions(buildAtlas(byId([...islands(2, 3), page('G0 T0 and G1 T0', [], 90, { req: { bridge: ['G0 T0', 'G1 T0'] } })]), [])); assert.ok(joined.regions.length > 0); const two = unjoined(joined); if (two) assert.notEqual(joined.places[two[0]].region, joined.places[two[1]].region);
});

test('arrow keys go to the place that way, and start from where you are', () => {
  const pts = [{ x: 0, y: 0 }, { x: 100, y: 10 }, { x: 60, y: 70, cur: true }, { x: -80, y: 0 }]; assert.equal(stepFrom(pts, -1, 'ArrowRight'), 2); assert.equal(stepFrom(pts, 0, 'ArrowRight'), 1); assert.equal(stepFrom(pts, 0, 'ArrowDown'), 2); assert.equal(stepFrom(pts, 0, 'ArrowLeft'), 3); assert.equal(stepFrom(pts, 0, 'ArrowUp'), 0, 'nothing that way');
});

test('a region’s name: short, its own, and never one of its topics', () => {
  const say = named({ regions: [{ topics: ['Anglerfish', 'Giant squid'] }, { topics: ['Enigma machine', 'Alan Turing'] }, { topics: ['Honey', 'Miso'] }], taken: ['Night sky'] });
  assert.equal(say('1. Deep sea'), '{"n":1,"name":"Deep sea"}\n'); assert.equal(say('2) "Codes and scripts."'), '{"n":2,"name":"Codes and scripts"}\n');
  for (const bad of ['1. Again', '3. Deep sea', '3. Night sky', '3. Honey', '3. Things that ferment slowly in the dark', '3. Food: fermented', '9. Nowhere', 'Here are the names', '', null]) assert.equal(say(bad), '', String(bad));
  assert.equal(say('3. Fermented foods'), '{"n":3,"name":"Fermented foods"}\n');
  const one = named({ regions: [{ topics: ['Honey', 'Miso'] }], taken: [] }); for (const bad of ['Wait, there is only one region here.', 'Culinary wonders', 'Basic concepts']) assert.equal(one(bad), '', bad); assert.equal(one('Fermented things'), '{"n":1,"name":"Fermented things"}\n', 'asked about alone, a region needs no number'); assert.equal(one('Taste'), '', 'and gets one name');
});

test('the writer is asked with titles alone, and answers a line for each region', async () => {
  const c = client(); const ok = await c.call({ task: 'regions', input: { regions: [{ topics: ['Anglerfish', 'Giant squid', 'Whale falls'], note: 'x' }, { topics: ['Enigma machine', 'Alan Turing', 'Hieroglyphs'] }], taken: [], reader: 'someone' } });
  assert.equal(ok.status, 200); assert.deepEqual(ok.text.trim().split('\n').map(l => JSON.parse(l)), [{ n: 1, name: 'Deep sea' }, { n: 2, name: 'Codes and ciphers' }]);
  assert.equal((await c.call({ task: 'regions', input: { regions: [{ topics: ['Alone'] }] } })).status, 400); assert.ok(!JSON.stringify(c.logs).includes('Anglerfish'), 'no titles in the logs');
});
