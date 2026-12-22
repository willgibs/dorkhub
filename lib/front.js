/* ================= the front page, by hand =================
   While the front page is updated by hand, every card is its own piece (Will, 2026-10-15). Here are its topics, each with
   a hook; the cards, each a cover of our own; and the threads between topics. Every claim carries its source, checked
   before it went in; no model writes any of it. The build hands the page what it shows (scripts/build.mjs). */
/** @typedef {{ t: string, k: string, h: string, src: string }} FrontTopic */
/** @type {FrontTopic[]} */
export const FRONT = [
  { t: 'Black holes', k: 'phenomenon', h: 'Squeeze Earth into an 18 mm marble and it would become one.', src: 'https://en.wikipedia.org/wiki/Schwarzschild_radius' },
  { t: 'Northern lights', k: 'phenomenon', h: 'The green and the red are the same oxygen, glowing at different heights.', src: 'https://science.nasa.gov/earth/earth-observatory/auroras-dancing-in-the-night' },
  { t: 'Venus flytraps', k: 'creature', h: 'It counts: two touches within 20 seconds shut it, five start digestion.', src: 'https://en.wikipedia.org/wiki/Venus_flytrap' },
  { t: 'Quicksand', k: 'phenomenon', h: 'You can’t sink past your waist, but pulling a foot out takes the force to lift a car.', src: 'https://en.wikipedia.org/wiki/Quicksand' },
  { t: 'Stonehenge', k: 'place', h: 'Its Altar Stone came from the north of Scotland, about 750 km away.', src: 'https://www.ucl.ac.uk/news/2024/aug/stonehenge-altar-stone-came-scotland-not-wales' },
  { t: 'Supernovas', k: 'phenomenon', h: 'In 1054 one shone in daylight for 23 days. Its wreck is the Crab Nebula.', src: 'https://en.wikipedia.org/wiki/SN_1054' },
  { t: 'Diamonds', k: 'thing', h: 'Most natural diamonds are between 1 and 3.5 billion years old.', src: 'https://en.wikipedia.org/wiki/Diamond' },
  { t: 'Volcanoes', k: 'phenomenon', h: 'Three-quarters of Earth’s magma comes out unseen, along ridges on the ocean floor.', src: 'https://en.wikipedia.org/wiki/Submarine_volcano' },
  { t: 'Coral reefs', k: 'place', h: 'Under 1% of the sea floor, home to an estimated quarter of all marine species.', src: 'https://floridakeys.noaa.gov/corals/biodiversity.html' },
  { t: 'Dreams', k: 'phenomenon', h: 'The longest dream of the night comes just before you wake.', src: 'https://en.wikipedia.org/wiki/Rapid_eye_movement_sleep' },
  { t: 'Fingerprints', k: 'thing', h: 'Their ridges may be for touch more than grip: they amplify what a fingertip feels.', src: 'https://en.wikipedia.org/wiki/Fingerprint' },
  { t: 'Terracotta Army', k: 'work', h: 'Some 8,000 soldiers, found in 1974 by farmers digging a well.', src: 'https://en.wikipedia.org/wiki/Terracotta_Army' },
  { t: 'Atlantis', k: 'mystery', h: 'Every telling of it goes back to two dialogues Plato wrote around 360 BC.', src: 'https://en.wikipedia.org/wiki/Atlantis' },
  { t: 'Magnets', k: 'thing', h: 'Cut a magnet in half and you get two magnets, never a lone pole.', src: 'https://en.wikipedia.org/wiki/Magnetic_monopole' },
  { t: 'Infinity', k: 'concept', h: 'Some infinities are bigger than others.', src: 'https://en.wikipedia.org/wiki/Cantor%27s_diagonal_argument' },
  { t: 'Time travel', k: 'idea', h: 'Travel into the future is real: a year in orbit leaves you a few milliseconds younger.', src: 'https://en.wikipedia.org/wiki/Time_travel' },
  { t: 'Ice ages', k: 'era', h: 'We are living in one: there is still ice at both poles.', src: 'https://en.wikipedia.org/wiki/Ice_age' },
  { t: 'Fireworks', k: 'thing', h: 'Every colour is a metal, and blue is the hardest to make.', src: 'https://www.aps.org/apsnews/2026/06/the-showy-science-of-fireworks' },
  { t: 'Rubik’s Cube', k: 'thing', h: '43 quintillion positions, and every one can be solved in 20 moves.', src: 'https://www.cube20.org/' },
  { t: 'Pompeii', k: 'place', h: 'Two-thirds of the town has been dug out of the ash. The rest is still buried.', src: 'https://en.wikipedia.org/wiki/Pompeii' },
  { t: 'Mona Lisa', k: 'work', h: 'Its fame took off when it was stolen from the Louvre in 1911.', src: 'https://en.wikipedia.org/wiki/Mona_Lisa' },
  { t: 'Lightning', k: 'phenomenon', h: 'A bolt heats the air to 30,000 °C, five times hotter than the Sun’s surface.', src: 'https://www.weather.gov/safety/lightning-science-thunder' },
  { t: 'Octopuses', k: 'creature', h: 'Two-thirds of an octopus’s neurons are in its arms.', src: 'https://www.sciencealert.com/here-s-how-octopus-arms-make-decisions-without-input-from-the-brain' },
  { t: 'Hieroglyphs', k: 'concept', h: 'For some 1,400 years nobody could read them, until Champollion in 1822.', src: 'https://en.wikipedia.org/wiki/Egyptian_hieroglyphs' },
  { t: 'Giant squid', k: 'creature', h: 'Its eyes reach 27 cm across, as big as any animal’s.', src: 'https://en.wikipedia.org/wiki/Giant_squid' },
  { t: 'DNA', k: 'thing', h: 'Unwound, the DNA in one of your cells would stretch about 2 metres.', src: 'https://en.wikipedia.org/wiki/DNA' },
  { t: 'Antarctica', k: 'place', h: 'If all its ice melted, the seas would rise about 58 metres.', src: 'https://en.wikipedia.org/wiki/Antarctic_ice_sheet' },
  { t: 'Origami', k: 'technique', h: 'A big enough sheet can be folded into any flat-sided shape, without a single cut.', src: 'https://en.wikipedia.org/wiki/Mathematics_of_paper_folding' },
  { t: 'Boomerangs', k: 'thing', h: 'Most boomerangs were never meant to come back.', src: 'https://en.wikipedia.org/wiki/Boomerang' },
  { t: 'Enigma machine', k: 'thing', h: 'It never turned a letter into itself, and that flaw helped break it.', src: 'https://en.wikipedia.org/wiki/Cryptanalysis_of_the_Enigma' },
  { t: 'Apollo 11', k: 'event', h: 'Armstrong steered past a boulder field and landed with under a minute of fuel to spare.', src: 'https://en.wikipedia.org/wiki/Apollo_11' },
  { t: 'Holograms', k: 'thing', h: 'Cut one in half and each piece still shows the whole scene.', src: 'https://en.wikipedia.org/wiki/Holography' },
  { t: 'Bioluminescence', k: 'phenomenon', h: 'Most animals in the deep ocean make their own light.', src: 'https://en.wikipedia.org/wiki/Bioluminescence' },
  { t: 'Optical illusions', k: 'phenomenon', h: 'Your brain guesses what it sees. An illusion is that guess, caught out.', src: 'https://en.wikipedia.org/wiki/Optical_illusion' },
];

/** The threads between them: why two topics belong together, short enough to write along a line.
    @typedef {{ a: string, b: string, l: string, src: string }} Thread */
/** @type {Thread[]} */
export const THREADS = [
  { a: 'Black holes', b: 'Supernovas', l: 'a heavy star’s collapse', src: 'https://en.wikipedia.org/wiki/Stellar_black_hole' },
  { a: 'Black holes', b: 'Time travel', l: 'time slows near them', src: 'https://en.wikipedia.org/wiki/Gravitational_time_dilation' },
  { a: 'Black holes', b: 'Holograms', l: 'the holographic principle', src: 'https://en.wikipedia.org/wiki/Holographic_principle' },
  { a: 'Black holes', b: 'Infinity', l: 'a singularity', src: 'https://en.wikipedia.org/wiki/Gravitational_singularity' },
  { a: 'Northern lights', b: 'Magnets', l: 'Earth’s magnetic field', src: 'https://en.wikipedia.org/wiki/Aurora' },
  { a: 'Northern lights', b: 'Antarctica', l: 'the southern lights', src: 'https://en.wikipedia.org/wiki/Aurora' },
  { a: 'Northern lights', b: 'Fireworks', l: 'light from excited atoms', src: 'https://en.wikipedia.org/wiki/Emission_spectrum' },
  { a: 'Lightning', b: 'Volcanoes', l: 'volcanic lightning', src: 'https://en.wikipedia.org/wiki/Volcanic_lightning' },
  { a: 'Lightning', b: 'Venus flytraps', l: 'electrical signals', src: 'https://en.wikipedia.org/wiki/Venus_flytrap' },
  { a: 'Lightning', b: 'Quicksand', l: 'it fuses sand into glass', src: 'https://en.wikipedia.org/wiki/Fulgurite' },
  { a: 'Volcanoes', b: 'Pompeii', l: 'Vesuvius, AD 79', src: 'https://en.wikipedia.org/wiki/Eruption_of_Mount_Vesuvius_in_79_AD' },
  { a: 'Volcanoes', b: 'Atlantis', l: 'Thera’s eruption, maybe', src: 'https://en.wikipedia.org/wiki/Minoan_eruption' },
  { a: 'Volcanoes', b: 'Diamonds', l: 'eruptions carry them up', src: 'https://en.wikipedia.org/wiki/Kimberlite' },
  { a: 'Ice ages', b: 'Antarctica', l: 'ice cores 800,000 years deep', src: 'https://en.wikipedia.org/wiki/European_Project_for_Ice_Coring_in_Antarctica' },
  { a: 'Ice ages', b: 'Coral reefs', l: 'seas 120 m lower', src: 'https://en.wikipedia.org/wiki/Last_Glacial_Maximum' },
  { a: 'Octopuses', b: 'Giant squid', l: 'both cephalopods', src: 'https://en.wikipedia.org/wiki/Cephalopod' },
  { a: 'Octopuses', b: 'Dreams', l: 'two kinds of sleep, like ours', src: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10322707/' },
  { a: 'Octopuses', b: 'Coral reefs', l: 'they hunt with reef fish', src: 'https://www.nature.com/articles/s41559-024-02525-y' },
  { a: 'DNA', b: 'Fingerprints', l: 'twins share one, not the other', src: 'https://en.wikipedia.org/wiki/Fingerprint' },
  { a: 'DNA', b: 'Origami', l: 'DNA origami', src: 'https://en.wikipedia.org/wiki/DNA_origami' },
  { a: 'DNA', b: 'Stonehenge', l: 'ancient DNA of its builders', src: 'https://www.nature.com/articles/s41559-019-0871-9' },
  { a: 'Enigma machine', b: 'Hieroglyphs', l: 'cracked with known words', src: 'https://en.wikipedia.org/wiki/Known-plaintext_attack' },
  { a: 'Enigma machine', b: 'Rubik’s Cube', l: 'permutations', src: 'https://en.wikipedia.org/wiki/Rubik%27s_Cube_group' },
  { a: 'Rubik’s Cube', b: 'Infinity', l: 'huge, but finite', src: 'https://www.cube20.org/' },
  { a: 'Terracotta Army', b: 'Pompeii', l: 'found digging for water', src: 'https://en.wikipedia.org/wiki/Terracotta_Army' },
  { a: 'Terracotta Army', b: 'Mona Lisa', l: 'once far more colourful', src: 'https://en.wikipedia.org/wiki/Mona_Lisa' },
  { a: 'Atlantis', b: 'Hieroglyphs', l: 'Plato credited Egyptian priests', src: 'https://en.wikipedia.org/wiki/Atlantis' },
  { a: 'Apollo 11', b: 'Antarctica', l: 'Moon rocks in the ice', src: 'https://en.wikipedia.org/wiki/Allan_Hills_A81005' },
  { a: 'Boomerangs', b: 'Hieroglyphs', l: 'Tutankhamun’s boomerangs', src: 'https://australian.museum/learn/news/blog/aboriginal-boomerangs-tutankhamun/' },
  { a: 'Fireworks', b: 'Supernovas', l: 'metals forged in stars', src: 'https://en.wikipedia.org/wiki/Nucleosynthesis' },
  { a: 'Magnets', b: 'Venus flytraps', l: 'the trap’s own magnetic field', src: 'https://www.sci.news/biology/venus-flytraps-measurable-magnetic-fields-09313.html' },
  { a: 'Bioluminescence', b: 'Fireworks', l: 'cold light and hot light', src: 'https://en.wikipedia.org/wiki/Bioluminescence' },
  { a: 'Optical illusions', b: 'Mona Lisa', l: 'a smile that fades as you look', src: 'https://en.wikipedia.org/wiki/Mona_Lisa' },
  { a: 'Optical illusions', b: 'Infinity', l: 'stairs that climb forever', src: 'https://en.wikipedia.org/wiki/Penrose_stairs' },
];

/** The pages written before the front page was made by hand. They stay, free, for Surprise me and the
    pages a paused page offers. @type {{ t: string, k: string, h: string }[]} */
export const EARLIER = [
  { t: 'The Carrington Event', k: 'event', h: 'The 1859 solar storm that set telegraph offices sparking.' },
  { t: 'Tardigrades', k: 'creature', h: 'Animals that survive freezing, boiling and the vacuum of space.' },
  { t: 'Whale falls', k: 'phenomenon', h: 'One dead whale can feed a deep-sea ecosystem for decades.' },
  { t: 'The Antikythera mechanism', k: 'thing', h: 'A 2,000-year-old Greek computer, found in a shipwreck.' },
  { t: 'The Voynich manuscript', k: 'mystery', h: 'A 600-year-old book that nobody can read.' },
  { t: 'Umami', k: 'concept', h: 'The fifth taste, first identified in a bowl of seaweed broth.' },
  { t: 'Why is ice slippery?', k: 'mystery', h: 'Physicists have argued about it since Michael Faraday.' },
  { t: 'The Great Emu War', k: 'event', h: 'In 1932 Australia sent machine guns after emus. The emus won.' },
  { t: 'Kessler syndrome', k: 'concept', h: 'How one collision could lock us out of orbit for generations.' },
  { t: 'Fresnel lenses', k: 'thing', h: 'How lighthouses folded a giant lens into rings of glass.' },
  { t: 'Tulip mania', k: 'event', h: 'The 1630s bubble where a single bulb reportedly cost a house.' },
];
/** Every page written ahead of time, the front page's topics first: each opens free and instant. */
export const DOORS = [...FRONT.map(({ t, k, h }) => ({ t, k, h })), ...EARLIER];

/** @typedef {{ t: string, size: 'hero' | 'tall' | 'sq' | 'wide' | 'big', tab?: 'sq' | 'big', alt: string, hook?: string, src: string[] }} Card */
/** The cards, in the order the page lays them out (the map of threads sits before Fireworks). Each is a cover, our own
    render of its subject in the dark (src/shared/covers.js): its light is out until the card's turn, then comes on and
    stays. alt says what is in the picture, no more. A card's hook is its topic's unless it says otherwise; it goes with
    the card's link (and the placeholder and the writer's brief), not on the card, which shows only its picture, its kind
    and its title (Will, 2026-10-16). tab: another size on a tablet. @type {Card[]} */
export const CARDS = [
  { t: 'Black holes', size: 'hero', alt: 'A black hole in its glowing disk, the far side of the disk bent up and over the top', hook: 'Light bends so far round one that you see the far side of its disk, over the top.', src: ['https://en.wikipedia.org/wiki/Black_hole', 'https://blogs.nature.com/aviewfromthebridge/2017/03/'] },
  { t: 'Northern lights', size: 'tall', tab: 'sq', alt: 'Curtains of green light with crimson and violet tops, falling over a frozen lake that mirrors them', src: ['https://science.nasa.gov/earth/earth-observatory/auroras-dancing-in-the-night', 'https://en.wikipedia.org/wiki/Aurora'] },
  { t: 'Diamonds', size: 'big', alt: 'A round brilliant diamond standing in the dark, its facets split into white fire and flashes of colour', src: ['https://en.wikipedia.org/wiki/Diamond'] },
  { t: 'Atlantis', size: 'sq', alt: 'A ringed city lying whole on the sea floor, one shaft of sunlight falling on the temple at its centre', hook: 'Plato gave its rings in stadia: an island 5 across, then rings of sea and land 1, 2 and 3 wide.', src: ['https://www.gutenberg.org/files/1571/1571-h/1571-h.htm', 'https://en.wikipedia.org/wiki/Atlantis'] },
  { t: 'Venus flytraps', size: 'sq', alt: 'An open Venus flytrap lit from behind, its lobes glowing crimson between long teeth, a fly’s shadow on one of them', src: ['https://en.wikipedia.org/wiki/Venus_flytrap', 'https://doi.org/10.1016/j.cub.2015.11.057'] },
  { t: 'Optical illusions', size: 'sq', alt: 'A stone triangle whose three corners cannot all be right; its shadow gives the trick away', src: ['https://en.wikipedia.org/wiki/Optical_illusion', 'https://en.wikipedia.org/wiki/Penrose_triangle'] },
  { t: 'Apollo 11', size: 'sq', tab: 'big', alt: 'A boot print in grey Moon dust, its ridges cut by a low Sun, under a black sky', src: ['https://en.wikipedia.org/wiki/Apollo_11'] },
  { t: 'Fireworks', size: 'wide', alt: 'A golden burst seen from inside, its trails arcing over to red and blue tips', src: ['https://en.wikipedia.org/wiki/Pyrotechnic_colorant', 'https://www.aps.org/apsnews/2026/06/the-showy-science-of-fireworks', 'https://en.wikipedia.org/wiki/Fireworks'] },
  { t: 'Lightning', size: 'tall', tab: 'sq', alt: 'A storm cloud lit violet from inside by one forked bolt, its reflection on wet ground', src: ['https://en.wikipedia.org/wiki/Lightning', 'https://www.weather.gov/safety/lightning-science-thunder'] },
  { t: 'Octopuses', size: 'sq', alt: 'An octopus arm curled into a spiral in the dark, its suckers catching the light', src: ['https://en.wikipedia.org/wiki/Octopus'] },
  { t: 'Stonehenge', size: 'sq', alt: 'The sun coming through a trilithon at Stonehenge, long shadows on frosted grass', src: ['https://en.wikipedia.org/wiki/Stonehenge'] },
  { t: 'Enigma machine', size: 'big', alt: 'An Enigma machine in the dark, its lamps above its keys: the R key is held down, and the lamp that lights is T', src: ['https://en.wikipedia.org/wiki/Cryptanalysis_of_the_Enigma', 'https://en.wikipedia.org/wiki/Enigma_machine', 'https://www.pbs.org/wgbh/nova/article/how-enigma-works'] },
  { t: 'Pompeii', size: 'sq', alt: 'Vesuvius erupting at night at the end of Pompeii’s colonnaded Forum, ash lit red over the empty square', src: ['https://en.wikipedia.org/wiki/Pompeii', 'https://en.wikipedia.org/wiki/Forum_at_Pompeii'] },
];
/** The five topics whose page opens with a drawing (src/shared/drawings.js), at the size of the place kept for it.
    @type {{ t: string, size: 'sq' | 'big', hook?: string, src: string[] }[]} */
export const PLATES = [
  { t: 'Origami', size: 'big', hook: 'Miura’s fold opens a whole sheet with one pull on its ends, and shuts with one push.', src: ['https://en.wikipedia.org/wiki/Miura_fold'] },
  { t: 'Magnets', size: 'sq', src: ['https://en.wikipedia.org/wiki/Magnetic_field', 'https://en.wikipedia.org/wiki/Iron_filings'] },
  { t: 'Rubik’s Cube', size: 'sq', hook: 'Its pieces fit together in 43,252,003,274,489,856,000 ways, each at most 20 moves from solved.', src: ['https://en.wikipedia.org/wiki/Rubik%27s_Cube', 'https://www.cube20.org/'] },
  { t: 'Giant squid', size: 'sq', src: ['https://en.wikipedia.org/wiki/Giant_squid'] },
  { t: 'Infinity', size: 'sq', hook: 'Some infinities are bigger than others, and Cantor’s diagonal shows why.', src: ['https://en.wikipedia.org/wiki/Cantor%27s_diagonal_argument'] },
];
