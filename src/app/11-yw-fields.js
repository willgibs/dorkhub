/* ================= the ten fields of Your world (trial) =================
   Will (2026-12-30): "category names are either too broad for their items, or so specific we'll almost end up with a category per topic".
   They were found, from which pages link, and then named; so a name had to be made to fit whatever had come together. These are given:
   ten that everything there is to read has a home in, always the same, always in the same place on the planet, each beside the two
   nearest to it. What you have read nothing of stays dark, and is as much a part of the map. What a topic is about says where it
   is; what kind of thing it is, its colour; what it is tied to, the roads and the streams of light.
   For the trial, the pages kept ready have their fields here by hand; in earnest the writer would say a page's field as it says its kind.
   A line each: the field, then its topics, those to start from first, with the letter of their kind (suggest.js). */
import { KIND_LETTERS } from '../shared/suggest.js';
import { topicKey } from '../shared/world.js';
import { kindOf } from './01-data.js';

const LINES = `Space|p Black holes;l Moon;l Mars;l Sun;t Voyager probes;e Apollo 11;p Supernovas;e Big Bang;e Carrington Event;c Kessler syndrome;c Wormholes;p Solar eclipses;t Neutron stars;p Gravitational waves
Matter|y Why is ice slippery?;t Diamonds;t Magnets;t Fireworks;c Time travel;t Snowflakes
Numbers|c Infinity;t Möbius strips;c Fractals;c Golden ratio;t Rubik’s Cube
Inventions|t Enigma machine;t Antikythera mechanism;m Morse code;t Roman concrete;h Alan Turing;t Holograms;t Boomerangs;t Fresnel lenses
Society|e Tulip mania
History|l Pompeii;l Stonehenge;e Great Emu War;t Terracotta Army;l Pyramids of Giza;l Göbekli Tepe;h Tutankhamun;t Rosetta Stone
Culture|t Mona Lisa;y Voynich manuscript;m Origami;y Atlantis;c Hieroglyphs
Body and mind|p Dreams;p Déjà vu;p Optical illusions;m Memory palaces;p Synaesthesia;p Placebo effect;t Fingerprints;c Umami
Life|t Octopuses;t Axolotls;t Tardigrades;t DNA;l Coral reefs;p Fungal networks;t Venus flytraps;p Bioluminescence;t Anglerfish;t Giant squid;p Whale falls;t Woolly mammoths;t Slime moulds
Earth|p Volcanoes;p Northern lights;l Antarctica;p Lightning;e Ice ages;p Quicksand;p Earthquakes;l Mariana Trench;p Hydrothermal vents;e Thera eruption;p Tsunamis;p Geysers`;
/** @type {{ name: string, first: { key: string, title: string, kind: string }[] }[]} */
export const FIELDS = LINES.split('\n').map(l => { const [name, all] = l.split('|'); return { name, first: all.split(';').map(x => ({ key: topicKey(x.slice(2)), title: x.slice(2), kind: /** @type {any} */ (KIND_LETTERS)[x[0]] || '' })) }; });
const HOME = new Map(FIELDS.flatMap((f, i) => f.first.map(t => [t.key, i])));
/* only for a page written here in the trial: where what it is tied to is, or else by what it is */
const BY = /** @type {Record<string, number>} */ ({ place: 9, event: 5, person: 5, thing: 3, phenomenon: 1, mechanism: 3, mystery: 5, concept: 6 });
/** the field of every place @param {any} atlas @returns {number[]} */
export function homes({ places, ties }) {
  const out = places.map((/** @type {any} */ p) => HOME.get(p.key) ?? -1);
  return out.map((/** @type {number} */ f, /** @type {number} */ i) => { if (f >= 0) return f; const by = new Map(); for (const t of ties) { const o = t.a === i ? t.b : t.b === i ? t.a : -1; if (o >= 0 && out[o] >= 0) by.set(out[o], (by.get(out[o]) || 0) + t.w); } return [...by].sort((a, b) => b[1] - a[1])[0]?.[0] ?? BY[kindOf(places[i].kind)] ?? 6; });
}
