/* ================= data ================= */
/* What a topic is, in eight colours: a page's accent, its links and its place in Your world all
   take the colour of their kind. The writer names a topic's kind from a longer list (KINDS in
   article.js); these are the groups that list folds into. */
const KIND_GROUP = { concept: 'concept', idea: 'concept', phenomenon: 'phenomenon', mechanism: 'mechanism', technique: 'mechanism', place: 'place', person: 'person', event: 'event', era: 'event', thing: 'thing', creature: 'thing', work: 'thing', mystery: 'mystery' };
export const KIND_LABEL = { concept: 'Ideas', phenomenon: 'Phenomena', mechanism: 'Mechanisms', place: 'Places', person: 'People', event: 'Events', thing: 'Things', mystery: 'Mysteries' };
/* the same colours the stylesheet gives [data-kind], for drawing on a canvas */
export const KIND_HEX = {
  light: { concept: '#2563EB', phenomenon: '#0E7C86', mechanism: '#2F7D32', place: '#A16207', person: '#C2410C', event: '#BE123C', thing: '#A21CAF', mystery: '#6D28D9' },
  dark: { concept: '#93B4FF', phenomenon: '#5CD0D8', mechanism: '#7FD483', place: '#F5B94A', person: '#FF9F6E', event: '#FF8A9E', thing: '#F08CF5', mystery: '#B89CFF' },
};
export const kindOf = k => KIND_GROUP[k] || '';
export const kattr = k => { const g = kindOf(k); return g ? ` data-kind="${g}"` : ''; };
/* Voices: each one's name, and how it would tell you about black holes, which is what the voice menu shows of it. The
   wording the writer actually gets lives on the server, in lib/prompts.js. */
export const LENSES = {
  encyclopedic: ['Encyclopedic', 'A black hole is a region of space where gravity is so strong that nothing gets out, not even light.'],
  story: ['Storyteller', 'In 1783 a country rector, John Michell, imagined a star so heavy that its own light would fall back to it.'],
  nerd: ['Deep nerd', 'Pack a mass inside r = 2GM/c² and the light cones tip over: every path, even light’s, leads inward.'],
  kid: ['Curious kid', 'Squash the whole Earth to the size of a marble, and even light couldn’t get out.'],
  skeptic: ['Skeptic', 'The famous picture shows hot gas around a shadow. Nobody has seen the hole itself.'],
};
export const LENS_SHORT = { story: 'a story', nerd: 'deep nerd', kid: 'for a kid', skeptic: 'a skeptic' };
export const LENS_PHRASE = { encyclopedic: 'encyclopedic', story: 'told as a story', nerd: 'for deep nerds', kid: 'for a curious kid', skeptic: 'through a skeptic’s eyes' };
