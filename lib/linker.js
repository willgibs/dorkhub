/* ================= the linker: a planned topic is linked where the body first mentions it =================
   A fast writer given the plan sometimes writes a body with no brackets at all, though it names the planned topics. So
   the first mention is linked for it, as the text streams: text goes on as it comes, held back only while a planned
   name might still be completing at its end or a link is still open, so a reader never sees a word turn into a link. A
   topic the writer linked first is left as it linked it; a link to anything the page didn't plan keeps only its words,
   since nobody has checked that it is real. Headings are never linked, nor a name inside a longer planned one or the
   page's own title ("Lightning" in "Ball lightning"). */
import { splitLink } from '../src/shared/article.js';

/** @param {string} s */
const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** a name as whole words, and for a planned topic its plural too ("emus" for "Emu", 2026-11-18)
    @param {string} name @param {boolean} [plural] */
const named = (name, plural = false) => new RegExp(`(?<![\\p{L}\\p{N}])${escRe(name)}${plural ? '(?:e?s)?' : ''}(?![\\p{L}\\p{N}])`, 'giu');
/** @param {string[]} topics @param {string[]} [own] names never linked, nor any topic inside one
    @returns {{ push: (chunk: string) => string, end: () => string }} */
export function mentionLinker(topics, own = []) {
  /** @type {{ topic: string, key: string, len: number, re: RegExp }[]} */ const plan = [];
  for (const topic of topics) {
    const name = String(topic || '').replace(/\s*\([^)]*\)\s*$/, '').trim();
    if (name.length >= 3 && !plan.some(x => x.key === topic.toLowerCase())) plan.push({ topic, key: topic.toLowerCase(), len: name.length, re: named(name, true) });
  }
  const kept = own.map(n => String(n || '').trim()).filter(n => n.length >= 3).map(n => ({ len: n.length, re: named(n) }));
  /* a shorter name never links inside a longer planned one ("orbit" in "low Earth orbit"), nor inside the page's own */
  /** @param {string} text @param {(typeof plan)[number]} x @param {number} s @param {number} e */
  const inLonger = (text, x, s, e) => [...plan, ...kept].some(y => {
    if (y.len <= x.len) return false;
    y.re.lastIndex = Math.max(0, e - y.len - 3); let m;
    while ((m = y.re.exec(text)) && m.index <= s) if (m.index + m[0].length >= e) return true;
    return false;
  });
  const longest = Math.max(0, ...plan.map(x => x.topic.length + 2), ...kept.map(y => y.len));
  /** @type {Set<string>} */ const done = new Set();
  let held = '';
  /** whether the line being passed on is a heading, once its start is seen @type {boolean | null} */
  let heading = null;
  /** a link the writer wrote, as it goes out: to a planned topic by either of its sides, or its plural
      @param {{ keys: string[], to: string[] }} span @param {string} whole */
  const asPlanned = (span, whole) => {
    if (plan.some(x => span.keys.includes(x.key))) return whole;
    const near = plan.find(x => span.to.some(t => { x.re.lastIndex = 0; const m = x.re.exec(t); return !!m && m[0].length === t.length; }));
    if (near) span.keys.push(near.key);
    return near ? `[[${span.to[0]}|${near.topic}]]` : span.to[0];
  };
  /* link the first mentions in text[0, upto) (a mention may run past upto, never past the text), and say how far it went */
  /** @param {string} text @param {number} upto */
  function link(text, upto) {
    let out = '', i = 0;
    const open = (() => { const o = text.lastIndexOf('[['); return o >= 0 && text.indexOf(']]', o) < 0 ? o : Infinity; })();
    /* a writer's link names its topic on either side, as the parser reads it (canonLinks) */
    const spans = [...text.matchAll(/\[\[([^\]\n]*)\]\]/g)].map(m => { const at = /** @type {number} */ (m.index), to = splitLink(m[1]); return { a: at, b: at + m[0].length, to, keys: to.map(k => k.toLowerCase()) }; });
    for (;;) {
      const span = spans.find(x => x.a >= i);
      /** @type {{ s: number, e: number, x: (typeof plan)[number], words: string } | null} */ let best = null;
      if (!heading) for (const x of plan) {
        if (done.has(x.key)) continue;
        x.re.lastIndex = i; let m;
        while ((m = x.re.exec(text)) && m.index < upto) {
          const s = m.index, e = s + m[0].length;
          if (e > open || spans.some(y => s < y.b && e > y.a) || inLonger(text, x, s, e)) continue;
          if (!best || s < best.s) best = { s, e, x, words: m[0] };
          break;
        }
      }
      if (span && span.a < upto && (!best || span.a < best.s)) { out += text.slice(i, span.a) + asPlanned(span, text.slice(span.a, span.b)); span.keys.forEach(k => done.add(k)); i = span.b; continue; }
      if (best) { out += text.slice(i, best.s) + (best.words === best.x.topic ? `[[${best.x.topic}]]` : `[[${best.words}|${best.x.topic}]]`); done.add(best.x.key); i = best.e; continue; }
      const to = Math.max(i, Math.min(upto, open));
      return { out: out + text.slice(i, to), went: to };
    }
  }
  /** @param {boolean} last */
  function take(last) {
    let out = '';
    while (held) {
      const nl = held.indexOf('\n');
      if (heading === null) { const t = held.replace(/^[ \t]+/, ''); if (!t && !last) break; heading = /^#/.test(t); }
      if (nl >= 0) { const r = link(held.slice(0, nl + 1), nl + 1); out += r.out; held = held.slice(r.went); if (r.went === nl + 1) heading = null; continue; }
      if (last) { const r = link(held, held.length); out += r.out + held.slice(r.went); held = ''; break; }
      let cut = held.length - longest - 1;
      while (cut > 0 && !/\s/.test(held[cut - 1])) cut--;
      /* never between the words of a name already whole (a longer planned one, the page's own title): the words after
         the cut would no longer know they were inside it */
      for (let moved = true; moved && cut > 0;) {
        moved = false;
        for (const y of [...plan, ...kept]) {
          y.re.lastIndex = 0; let m;
          while ((m = y.re.exec(held)) && m.index < cut) if (m.index + m[0].length > cut) { cut = m.index; moved = true; }
        }
      }
      if (cut <= 0) break;
      const r = link(held, cut); if (!r.went) break;
      out += r.out; held = held.slice(r.went); break;
    }
    return out;
  }
  return { push: chunk => { held += chunk; return take(false); }, end: () => take(true) };
}
/** @param {string[]} topics @param {string} text @param {string[]} [own] */
export const linkMentions = (topics, text, own = []) => { const L = mentionLinker(topics, own); return L.push(text) + L.end(); };
/** The topics a body links, by the plan's names where a link names a planned topic on either side, in the order the
    body first links them. @param {string[]} planned @param {string} body */
export function linkedNames(planned, body) {
  const byKey = new Map(planned.map(n => [n.toLowerCase(), n])); /** @type {Map<string, string>} */ const out = new Map();
  for (const m of String(body || '').matchAll(/\[\[([^\]\n]+)\]\]/g)) {
    const [a, b] = splitLink(m[1]); const name = byKey.get(b.toLowerCase()) || byKey.get(a.toLowerCase()) || b;
    if (name && !out.has(name.toLowerCase())) out.set(name.toLowerCase(), name);
  }
  return [...out.values()];
}
