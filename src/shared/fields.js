/* ================= where a page belongs =================
   Fourteen fields that anything there is to read has a home in, always the same, always in the same place on Your world, each
   beside those nearest to it. That is every category there is. Inside its field a page has a subject, in a word or two of
   whoever files it ("fungi", "football"): there is no list of those to keep, and a reader only ever sees one that three of
   their own pages share, so what they read much of divides, and what they dip into doesn't.
   Pages are filed apart from the writing: a light model is shown a page's title and its first line (lib/prompts.js, shelfPrompt)
   and answers with a line, "Living things: fungi", which goes at the page's very end. The writer never hears of it.
   Tried on 1,509 topics (2026-12-30: 700 of Wikipedia's vital articles, 450 of its most viewed, 180 of our own questions,
   179 everyday ones): all had a home but 19, which were names alone that the model didn't know, and a stricter reader called
   about 1 in 100 wrong, against 3 with the ten fields before. It costs about seven cents for a thousand pages. */

/** Each field, and some of its subjects: enough to say what the field is, not all there are. Whoever files a page takes the nearest of
    them too readily (with only mammals, birds and plants to go by, octopuses were mammals), so each field has its broad ones. */
export const FIELDS = [
  ['Space', 'planets, stars, galaxies, black holes, the universe, spaceflight'],
  ['Science', 'physics, chemistry, electricity, materials, light, time'],
  ['Mathematics', 'numbers, geometry, logic, chance, puzzles'],
  ['Technology', 'computers, the internet, machines, vehicles, buildings, inventions'],
  ['Society', 'politics, law, crime, money, companies, work, schools'],
  ['History', 'ancient peoples, rulers, wars, explorers, archaeology, disasters'],
  ['Places', 'countries, cities, islands, landmarks'],
  ['Culture', 'music, television, films, books, art, design, language'],
  ['Ideas and beliefs', 'religion, myths, philosophy, superstitions'],
  ['Everyday life', 'food, drink, home, clothes, family, customs, hobbies'],
  ['Sport and games', 'football, tennis, athletes, board games, video games, toys'],
  ['Body and mind', 'health, medicine, the senses, sleep, memory, feelings'],
  ['Living things', 'mammals, birds, fish, sea creatures, insects, plants, fungi, microbes, genetics'],
  ['Earth', 'weather, climate, oceans, volcanoes, rocks, rivers, mountains'],
].map(([name, some]) => ({ name, some }));

/** which field this names, or -1 @param {unknown} name */
export const fieldOf = name => { const n = String(name || '').trim().toLowerCase(); return FIELDS.findIndex(f => f.name.toLowerCase() === n); };

/* the subject, as it may be shown: a word or few, never the field again, a list of them, or a second thought ("rulers? no") */
const SUBJECT = /^\p{L}[\p{L}\d’'&-]*(?: [\p{L}\d’'&-]+){0,2}$/u;
/** A filing, "Living things: fungi", as its field and its subject ('' where that can't stand), or null when it names no field.
    @param {unknown} line @returns {{ field: number, subject: string } | null} */
export function readShelf(line) {
  const [, name = '', said = ''] = /^\W*([^:\n]+?)\s*(?::\s*([^\n]*))?$/.exec(String(line || '').trim().split('\n')[0]) || [], field = fieldOf(name); if (field < 0) return null;
  const s = said.trim().replace(/^["“]|["”.]+$/g, '').replace(/^./u, c => c.toLowerCase()); return { field, subject: s.length <= 26 && SUBJECT.test(s) && s.toLowerCase() !== FIELDS[field].name.toLowerCase() ? s : '' };
}
/** what two ways of saying a subject have in common: "the senses" and "senses", "film" and "films" @param {string} s */
export const subjectKey = s => s.toLowerCase().replace(/^the /, '').replace(/s$/, '');
/** the same, as it is kept on a page: '' for one that names no field @param {unknown} line */
export const shelfLine = line => { const at = readShelf(line); return at ? `${FIELDS[at.field].name}${at.subject ? `: ${at.subject}` : ''}` : ''; };
