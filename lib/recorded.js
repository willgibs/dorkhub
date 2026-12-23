/* ================= recorded writer output, replayed for free =================
   Raw pages and quick-tool answers a real writer produced for the exact prompts in
   lib/prompts.js, following real rabbit holes link by link. The mock writer (lib/mock.js)
   replays one whenever a reader asks for the same thing, at a writer's pace, so local
   development, the browser test and preview deployments read like the real thing at no cost.
   The parser tests run against every recorded page.

   `source` says who wrote each one. "Claude Haiku 5.5 stand-in" means it was written before
   Dorkhub's AI Gateway had credits: Claude Haiku 5.5, the trial's model, given the production
   prompt verbatim through a Claude Code subagent (which thinks before answering, unlike the
   trial). The last six are the live writer's own, from their articles (lib/split.js, 2026-12-22). Add entries by hand; a page's `title` is the title as requested, before it was
   written. */

/** @type {{ task: string, key: string, source: string, text: string }[]} */
export const RECORDED_TOOLS = [
  { task: "peek", key: "how did people wake up before alarm clocks | ctesibius", source: "Claude Sonnet 5.5, the live tools, 2026-12-23",
    text: `Ctesibius was a Greek inventor in Ptolemaic Alexandria, active from about 285 to 222 BCE, who began life as a barber like his father. His first invention was a mirror with an adjustable counterweight. He went on to build the [[hydraulis|Hydraulis]], a water organ now seen as the first keyboard instrument, which he and his wife Thais reputedly played with great skill. He also tamed the [[clepsydra|Water clock]]'s erratic flow, and his work earned him the title "father of [[pneumatics|Pneumatics]]". Not one of his writings survives.` },
  { task: "peek", key: "how did people wake up before alarm clocks | factory whistle", source: "Claude Sonnet 5.5, the live tools, 2026-12-23",
    text: `A factory whistle was a steam-powered blast, often shrieking across an entire mill town, that told workers when to rise, start, eat, and go home. Because steam was already on hand to run the machinery, a whistle cost little to sound and carried for miles, so whole districts shared one wake-up call. Some towns even tuned their lives to a single [[steam whistle|Steam whistle]], and a late sleeper had no one to blame but the boiler house. Unlike the [[knocker-up|Knocker-upper]], it never waited for an answer.` },
  { task: "peek", key: "kowloon walled city | henry blake colonial administrator", source: "Claude Sonnet 5.5, the live tools, 2026-12-23",
    text: `Sir Henry Arthur Blake was the Irish-born colonial governor of Hong Kong at the time of the New Territories lease. He distrusted the Chinese officials still living inside the old fort, convinced that the viceroy of Canton was arming local resistance. On 14 April 1899 he sent troops against the walls, only to find the garrison long gone. What they conquered was a [[mandarin|Mandarin (bureaucrat)]] and about 150 residents. Afterward the [[yamen|Yamen]] became a home for the elderly, then a school and clinic.` },
  { task: "peek", key: "kowloon walled city | kai tak airport", source: "Claude Sonnet 5.5, the live tools, 2026-12-23",
    text: `Kai Tak was Hong Kong's airport from 1925 until 1998, squeezed between harbour, mountains and apartment blocks. Landing on runway 13 meant pilots flew toward Kowloon City, spotted a huge orange-and-white [[checkerboard|Checkerboard Hill]] on a hillside, then banked 47 degrees to the right below 600 feet, close enough to see laundry on rooftops. Instruments couldn't guide that turn, so it was flown by eye, and fog could shut it down. Its replacement, [[Chek Lap Kok|Hong Kong International Airport]], lies thirty kilometres west.` },
  { task: "peek", key: "rosalind franklin | james watson", source: "Claude Sonnet 5.5, the live tools, 2026-12-23",
    text: `James Watson was an American molecular biologist who, in 1953, co-authored with Francis Crick the *Nature* paper proposing DNA's double helix. He was twenty-five, a Chicago graduate with an Indiana doctorate, newly arrived at Cambridge's [[Cavendish Laboratory|Cavendish Laboratory]]. Their model leaned on data from Franklin and Raymond Gosling, some of it passed along by [[Maurice Wilkins|Maurice Wilkins]]. In 1962 Watson shared the [[Nobel Prize in Physiology or Medicine|Nobel Prize in Physiology or Medicine]]; Franklin, dead since 1958, was ineligible. He died in 2025.` },
  { task: "peek", key: "rosalind franklin | photo 51", source: "Claude Sonnet 5.5, the live tools, 2026-12-23",
    text: `Photo 51 is an [[X-ray diffraction|X-ray crystallography]] image of DNA, taken in 1952 at King's College London by Franklin and her student Raymond Gosling. Its odd name is bookkeeping: it was simply the 51st exposure Gosling had made. The picture itself is a hazy black cross of dark spots, yet [[James Watson|James Watson]] knew it for a helix at a glance, because Francis Crick had already worked out what a helix should look like. Wilkins showed it to him without Franklin's permission, and she was leaving the lab at the time.` },
  { task: "peek", key: "victorian pigeon fanciers | artificial selection", source: "Claude Sonnet 5.5, the live tools, 2026-12-23",
    text: `Artificial selection is humans choosing which animals or plants get to breed, so that wanted traits pile up over generations. Pigeon fanciers were its masters, but the idea became famous through [[Charles Darwin|Charles Darwin]], who opened his 1859 *[[On the Origin of Species|On the Origin of Species]]* with pigeons, cats, cattle and dogs. He used breeding as an analogy for [[natural selection|Natural selection]], then stressed the difference: nature, unlike a breeder, has no goal and steers toward nothing.` },
  { task: "peek", key: "victorian pigeon fanciers | natural selection", source: "Claude Sonnet 5.5, the live tools, 2026-12-23",
    text: `Natural selection is the uneven survival and breeding of individuals whose inherited traits suit their surroundings better or worse, nudging a population's makeup generation by generation. Darwin gave it the name, setting it against deliberate breeding by humans, though he credited [[Edward Blyth|Edward Blyth]], who in 1835-1837 had pondered how selection might work in nature. It is still happening: in a Surrey woodland, young ash trees now resist [[ash dieback|Ash dieback]] better than their parents did, thanks to many genes combining favourably.` },
  { task: "peek", key: "voyager golden record | voyager 1", source: "Claude Sonnet 5.5, the live tools, 2026-12-23",
    text: `Voyager 1 is a NASA probe launched on September 5, 1977, and it is now the most distant human-made object, about 173 AU from Earth. Its plasma spectrometer died in 1980, so when it crossed into interstellar space, scientists had to infer the density of the surrounding plasma from faint oscillations it felt in 2012. NASA later turned those [[plasma waves|Plasma (physics)]] into audible recordings, the first sounds ever captured between the stars, from a craft that also carries [[Carl Sagan|Carl Sagan]]'s golden record.` },
  { task: "peek", key: "voyager golden record | voyager 2", source: "Claude Sonnet 5.5, the live tools, 2026-12-23",
    text: `Voyager 2 is a NASA probe launched on August 20, 1977, sixteen days before its twin, and it remains the only spacecraft ever to have visited Uranus and Neptune. It later slipped out of the Sun's influence entirely, and in 2020 maintenance on the [[Deep Space Network|Deep Space Network]] silenced it for eight months before a string of commands finally brought an answer back. Aboard rides a gold-plated disc carrying whale songs, a crying baby, and [[Chuck Berry|Chuck Berry]]'s "Johnny B. Goode."` },
  { task: "peek", key: "what happens to lost airline luggage | montreal convention", source: "Claude Sonnet 5.5, the live tools, 2026-12-23",
    text: `The Montreal Convention is a 1999 treaty that sets the rules for international air travel, replacing much of the older [[Warsaw Convention|Warsaw Convention]], under which baggage compensation was figured by weight. It took effect in November 2003. Its odd feature is the money: liability for lost baggage is capped at 1,519 [[Special Drawing Rights|SDR]], a unit invented by the IMF, and a bag still missing after 21 days is simply declared lost. For wheelchairs, though, the cap is the same, which often falls far short of what the equipment costs.` },
  { task: "peek", key: "what happens to lost airline luggage | worldtracer", source: "Claude Sonnet 5.5, the live tools, 2026-12-23",
    text: `WorldTracer is the global lost-baggage database run by [[SITA|SITA]], in service since at least 1991 and used by every airline in [[IATA|International Air Transport Association]]. Its tracking numbers are tidy little codes: PHLDL19676 means Philadelphia airport, Delta, file 19676. Unclaimed bags get logged as "on-hand" and automatically matched against missing-bag files, called AHLs, by routing, tag number, surname and contents. It keeps hunting for up to 100 days, and passengers can follow along online with their transaction number.` },
  { task: "unfold", key: "how did people wake up before alarm clocks | counter | most knocker uppers were retired or ill suited to heavier wo", source: "Claude Sonnet 5.5, the live tools, 2026-12-23",
    text: `The tidy picture of a retired, ill-suited-to-heavy-work knocker-upper is mostly romance. Many held the job by choice, often as night owls who slept through the afternoon and woke around 4pm, so they needed no one to rouse them. Some were [[Mary Smith|Knocker-up]], photographed in East London in 1931, working with a pea-shooter rather than a stick. The slate scene owes more to stage lore like [[The Wind Road Boys|Paul Flynn]] than to clear records. Practice also varied: some waited until the client stirred, others tapped and moved on.` },
  { task: "unfold", key: "how did people wake up before alarm clocks | deeper | before cheap alarm clocks factory towns hired a knocker up w", source: "Claude Sonnet 5.5, the live tools, 2026-12-23",
    text: `The knocky-up board shows how a whole street could be woken on a schedule no clock kept. In Ferryhill, County Durham, a miner chalked his shift on a slate set into his outside wall, and the colliery's own knocker-up read it as he made his rounds. Shifts shifted from week to week, so the slate carried the current instruction while the man carried only a route. Rubbing out and rewriting took seconds, and the pole or stick did the rest. A [[collier|Coal mining]] never had to meet the man who woke him.` },
  { task: "unfold", key: "how did people wake up before alarm clocks | deeper | mary smith of poplar in londons east end is the knocker uppe", source: "Claude Sonnet 5.5, the live tools, 2026-12-23",
    text: `The weapon was less a toy than a tool she could tune. Smith and her daughter Molly Moore fired their peas through a long rubber tube, which let them stand in the street and aim up at a window without climbing anything. Dried peas suit the job because they are hard, light and cheap, so a handful scattered across the glass with a sharp rattle and left nothing to sweep up. Other knocker-uppers favoured a [[bamboo pole|Knocker-up]] for the same height problem, though a pole needed a steady arm and a clear pavement.` },
  { task: "unfold", key: "how did people wake up before alarm clocks | example | mary smith of poplar in londons east end is the knocker uppe", source: "Claude Sonnet 5.5, the live tools, 2026-12-23",
    text: `In 1931, photographer John Topham found Mary Smith in East London, bent slightly backward on the pavement, a long rubber tube raised to her lips. She puffed, and a handful of dried peas pattered against an upstairs window like sudden rain. Her daughter Molly Moore later worked the same trick, and later still became the subject of Andrea U'Ren's picture book *Mary Smith*. A [[knocker-up|Knocker-up]] like her was paid a few pence a week, long before the [[alarm clock|Alarm clock]] was cheap or reliable.` },
  { task: "unfold", key: "how did people wake up before alarm clocks | simpler | most knocker uppers were retired or ill suited to heavier wo", source: "Claude Sonnet 5.5, the live tools, 2026-12-23",
    text: `Think of a knocker-upper as a human alarm app. Many were retired, or couldn't manage heavier work, and many were women and older men. You paid a few pence a week and told them your wake-up hour, sometimes by chalking it on a slate. They memorized the whole street's schedule, then rapped only on the paying customers' [[windows|Knocker-up]], so everyone else slept right through it.` },
  { task: "unfold", key: "kowloon walled city | counter | britain then claimed the place and mostly ignored it a 1915 ", source: "Claude Sonnet 5.5, the live tools, 2026-12-23",
    text: `The word "ignored" carries more weight than it should. Britain did not simply neglect the place; it fought over it. In 1899 Governor Henry Blake, suspecting the Canton viceroy of arming resistance to the [[Convention for the Extension of Hong Kong Territory|Convention for the Extension of Hong Kong Territory]], sent troops in, only to find the soldiers gone. And the 1933 dispute was jurisdictional: China never conceded the point, pressing its claim through 1937. Postwar, London itself privately weighed [[Chinese jurisdiction|Kowloon Walled City]] in principle, suggesting that China exercise none in practice.` },
  { task: "unfold", key: "kowloon walled city | deeper | 1898 lease gave britain the new territories for 99 years but", source: "Claude Sonnet 5.5, the live tools, 2026-12-23",
    text: `The raid left a legal oddity rather than a settled question. Britain had grabbed the walls but never formally annexed the enclave, and when the Qing fell in 1912 it inherited the muddle: a British claim in practice, a Chinese claim in principle. For decades neither side bothered to act. The old yamen, emptied of officials, found humbler uses, and the walls became a stop for sightseers who wandered through what a 1915 map called "Chinese Town." Then in 1933 Hong Kong's planners proposed demolition, and the [[Nationalist government|Kuomintang]] protested, reviving the jurisdiction dispute.` },
  { task: "unfold", key: "kowloon walled city | deeper | kowloon walled city was a single block in hong kong 2 6 hect", source: "Claude Sonnet 5.5, the live tools, 2026-12-23",
    text: `The fourteen-storey ceiling had nothing to do with engineering. It came from the approach path to [[Kai Tak Airport|Kai Tak Airport]], where jets descended so low over the rooftops that residents could nearly read the cabin windows. Builders simply stacked upward until they met the limit, then spread outward, bolting rooftop additions onto older structures. Because no one owned the air above a neighbour's roof, nobody could object. Pipes, wiring and stairwells were threaded between buildings by whoever needed them. Rooftops became the one open space, a place for laundry, play and television aerials, lit by sun the alleys never saw.` },
  { task: "unfold", key: "kowloon walled city | example | 1898 lease gave britain the new territories for 99 years but", source: "Claude Sonnet 5.5, the live tools, 2026-12-23",
    text: `At the old yamen, the middle hall had been the [[Assistant Magistrate of Kowloon|Yamen (Chinese government office)]]'s office, and the rear block his home. After the officials left in 1899, the building never sat empty for long. The Holy Trinity Church turned it into an old people's home, and other rooms became a refuge for widows and orphans, a school and a clinic. Restored in 1996, it now stands near the centre of a park, where two cannons from 1802 flank the entrance and a gallery shows photographs of the [[Kowloon Walled City]].` },
  { task: "unfold", key: "kowloon walled city | simpler | britain then claimed the place and mostly ignored it a 1915 ", source: "Claude Sonnet 5.5, the live tools, 2026-12-23",
    text: `Britain took the old fort but barely looked after it, like a kid who claims a seat at the lunch table and never sits there. By 1915 a map called it "Chinese Town," and tourists wandered in to stare. In 1933, Hong Kong's rulers announced plans to knock down the crumbling buildings. China's [[Nationalist government|Kuomintang]] protested, claiming the land was theirs, and they kept arguing until the [[war with Japan|Second Sino-Japanese War]] began.` },
  { task: "unfold", key: "rosalind franklin | counter | answer was jacques mering whose paris laboratory used x ray ", source: "Claude Sonnet 5.5, the live tools, 2026-12-23",
    text: `Few quarrel with the story, but the tidy moral is shakier than it sounds. Mering's lab studied coal, graphite and carbon, and Franklin's own coal work, not rayon, made her name there. Her skill with disordered material was real, yet the fibre patterns of DNA were unusually crisp, and the decisive [[Photo 51|Photo 51]] was taken by her student [[Raymond Gosling|Raymond Gosling]]. Reading fuzziness was a gift; what DNA demanded was equally careful sample preparation and patient, quantitative measurement, which London taught her as much as Paris did.` },
  { task: "unfold", key: "rosalind franklin | deeper | franklins war work was on coal how its microscopic pores let", source: "Claude Sonnet 5.5, the live tools, 2026-12-23",
    text: `Why some carbons graphitise and others refuse comes down to how the tiny graphite-like layers sit relative to one another. In Franklin's graphitising carbons, those layers are roughly parallel, so heating lets them slide into the ordered stacking of true graphite. In non-graphitising carbons, the layers are locked at random angles by cross-links, and the pores between them stay rigid; no amount of heat can untangle them. With Jacques Mering in Paris she read this from [[X-ray diffraction|X-ray crystallography]] patterns, where diffuse rings sharpen into crisp graphite reflections in one case and stay blurred in the other.` },
  { task: "unfold", key: "rosalind franklin | deeper | rosalind franklin was an english chemist who spent her short", source: "Claude Sonnet 5.5, the live tools, 2026-12-23",
    text: `What the picture actually showed is easy to miss: no one saw a helix in it directly. Fibers of DNA scatter X-rays into a pattern of spots, and the dark X-shaped cross at the center is the signature of helical repetition, much as a coiled spring casts a crisscrossing shadow. The spacing between those spots gave the helix's pitch and width, and the missing spots hinted at two strands. Watson and Crick then worked backward, fitting metal-plate [[base pairs|Base pair]] into a model until the geometry matched what [[X-ray diffraction|X-ray crystallography]] had measured.` },
  { task: "unfold", key: "rosalind franklin | example | franklins war work was on coal how its microscopic pores let", source: "Claude Sonnet 5.5, the live tools, 2026-12-23",
    text: `On 14 February 1947, Rosalind Franklin walked into the [[Laboratoire Central des Services Chimiques de l'État|Paris]] as one of fifteen chercheurs, newly hired under Jacques Mering. Her letter asking for work had admitted she knew little physical chemistry but plenty about coal's holes. Mering handed her something stranger: [[X-ray diffraction|X-ray crystallography]] aimed not at tidy crystals but at amorphous stuff like rayon. Pointed at heated coal, the technique let her watch carbon rearrange itself, some samples drifting toward graphite, others stubbornly refusing.` },
  { task: "unfold", key: "rosalind franklin | simpler | answer was jacques mering whose paris laboratory used x ray ", source: "Claude Sonnet 5.5, the live tools, 2026-12-23",
    text: `Franklin found her teacher in Jacques Mering, whose Paris lab studied materials that never form tidy crystals, like rayon. Their X-ray patterns came out smudgy, a bit like a photo taken while the camera shakes. Mering taught her to extract meaning from the blur. She joined him in 1947, and four years later, in London, she aimed that skill at [[DNA|DNA]] fibres, using [[X-ray diffraction|X-ray crystallography]].` },
  { task: "unfold", key: "victorian pigeon fanciers | counter | point was an argument every breed descended from the wild ro", source: "Claude Sonnet 5.5, the live tools, 2026-12-23",
    text: `The pigeon analogy is less tidy than it sounds. Darwin's argument leaned on the contrast between intentional breeding and unplanned nature, and critics have long asked whether nature's "selection" works anything like a fancier's eye. Some modern biologists say the twentieth century wrongly turned [[natural selection|Natural selection]] into an outside force, credited to selfish genes or "the environment", when Darwin built it from inheritance, variation and the struggle for existence, with organisms themselves active agents. Proponents of an [[extended evolutionary synthesis|Extended evolutionary synthesis]] want that agency restored, making the breeder an imperfect model.` },
  { task: "unfold", key: "victorian pigeon fanciers | deeper | around 1855 darwin built a loft in the grounds of down house", source: "Claude Sonnet 5.5, the live tools, 2026-12-23",
    text: `The reason those skeletons mattered lies in what Darwin could not see from living birds. A pouter's inflated crop and a carrier's warty wattle look like different creatures, yet beneath the feathers the differences were in vertebrae counts, rib shapes, skull proportions and the length of the breastbone's keel. Darwin took this as proof that selection had reshaped bone itself, not merely plumage. Yet every breed, he argued, descended from the wild [[rock dove|Rock dove]], so a few thousand years of [[domestication|Domestication]] had produced extremes that in wild birds would have counted as separate species or even genera.` },
  { task: "unfold", key: "victorian pigeon fanciers | deeper | in victorian britain thousands of working men and gentlemen ", source: "Claude Sonnet 5.5, the live tools, 2026-12-23",
    text: `What Darwin found so useful was how little the breeders needed to understand. A fancier simply paired his best-puffed pouter with another and kept the offspring that puffed most, generation after generation, without any notion of heredity's workings. Darwin had come to see this as [[artificial selection|Selective breeding]]: small, inherited variations, accumulated by a chooser who prefers one direction. In the first chapter of his 1859 book, he pointed to pigeons as proof of how far such accumulation could carry a single species, then asked whether nature might act as the chooser, without anyone directing it.` },
  { task: "unfold", key: "victorian pigeon fanciers | example | around 1855 darwin built a loft in the grounds of down house", source: "Claude Sonnet 5.5, the live tools, 2026-12-23",
    text: `Picasso kept [[fantails|Fancy pigeons]] and was so taken with them that he named his daughter Paloma, the Spanish word for pigeon. Picture a [[loft|Pigeon housing]] like the one Darwin built, a modest wooden house where each bird gets about eleven square feet, two perches and a nest box shared with its mate. The fantail fans its tail like a small white peacock, strutting and cooing on the perch. For a painter, such a bird was a living shape to study and a name to give a child.` },
  { task: "unfold", key: "victorian pigeon fanciers | simpler | point was an argument every breed descended from the wild ro", source: "Claude Sonnet 5.5, the live tools, 2026-12-23",
    text: `Think of a dog show: a Chihuahua and a Great Dane share ancestors, yet look like different species. Pigeons are the same. Breeders picked parents with the traits they liked, and within a few decades their birds, all [[descended from the wild rock dove|Rock dove]], differed more than some separate wild species do. [[Darwin|Charles Darwin]] opened *On the Origin of Species* with this, arguing that if people can do that quickly, [[natural selection|Natural selection]] could do far more over ages.` },
  { task: "unfold", key: "voyager golden record | counter | pictures arrive as sound each image is a column of brightnes", source: "Claude Sonnet 5.5, the live tools, 2026-12-23",
    text: `Nobody seriously disputes the circle trick, but people routinely misread what it proves. The circle checks only aspect ratio, so it guards against a stretched picture, not against everything that could go wrong. A finder must first guess that the signal is imagery at all, and that the scan lines run vertically, unlike [[analog television|Analog television]], where they run horizontal. The cover's [[hydrogen atom|Hydrogen]] diagram supplies the timing unit, roughly 8 milliseconds per line, but it assumes the finder grasps hydrogen transitions. The circle is a confirmation, not a decoder.` },
  { task: "unfold", key: "voyager golden record | deeper | cover has to teach a stranger to run a turntable using only ", source: "Claude Sonnet 5.5, the live tools, 2026-12-23",
    text: `Why would hydrogen's flip make a good ruler? Because it is the same everywhere. The electron and proton each behave like a tiny bar magnet, and the atom sits slightly lower in energy when their spins oppose than when they align. No local chemistry or temperature changes that gap, so the [[21-centimeter line|Hydrogen line]] it radiates is fixed by nature. Counting its cycles turns time into a pure number, but the number is only the beginning. The ticks come out near 0.70 billionths of a second, and a reader must still find the lone digit 1 joining the two atom circles to learn that this interval is the unit. Without that [[binary number|Binary number]], the clock would be unreadable.` },
  { task: "unfold", key: "voyager golden record | deeper | each voyager 1 and voyager 2 carries a twelve inch phonograp", source: "Claude Sonnet 5.5, the live tools, 2026-12-23",
    text: `The pictures are the strangest part of the trick. Each image was scanned line by line, and the brightness along every line became a wiggling voltage, which was cut into the groove like any other sound. Played back at the right speed, a [[raster scan|Raster scan]] reassembles the lines into a picture, much as an oscilloscope-style display would. The first image on the disc is a calibration circle: if the decoder draws it round, the timing is correct. Color pictures were recorded as three separate black-and-white passes, each filtered through red, green or blue, to be recombined by the finder.` },
  { task: "unfold", key: "voyager golden record | example | cover has to teach a stranger to run a turntable using only ", source: "Claude Sonnet 5.5, the live tools, 2026-12-23",
    text: `A Voyager technician in 1977 slides the gold-plated record into its aluminum sleeve and checks the cover's upper left corner, where a stylus is drawn resting on the disc at the very start of the groove. Around it runs a binary number: 3.6 seconds per turn, counted in units of 0.70 billionths of a second, the period of the [[hydrogen line|Hydrogen line]] radiation. Whoever finds it must read that clock, then spin the disc by hand. Below, a second number promises [[the Voyager Golden Record|Voyager Golden Record]] plays for about an hour.` },
  { task: "unfold", key: "voyager golden record | simpler | pictures arrive as sound each image is a column of brightnes", source: "Claude Sonnet 5.5, the live tools, 2026-12-23",
    text: `Think of the record's pictures as a barcode you hear. Each image is built from 512 vertical lines, and every line is a short burst of sound whose loudness stands for brightness, like a dimmer switch being wiggled. Play it into a screen, much like an [[analog television|Analog television]] draws its picture, and the first image should be a circle. If it looks squashed into an oval, you're [[playing the disc|Phonograph record]] at the wrong speed.` },
  { task: "unfold", key: "what happens to lost airline luggage | counter | files that stay open age out on a schedule airlines commonly", source: "Claude Sonnet 5.5, the live tools, 2026-12-23",
    text: `Few quarrel with the 21 days; what people get wrong is the word "lost." The [[Montreal Convention|Montreal Convention]] says undelivered baggage is *considered* lost, and the clock is a threshold for claiming, not a verdict on the suitcase. The payout is also capped at 1,519 [[special drawing rights|Special drawing rights]] per passenger, a figure that stings most for [[wheelchairs|Mobility equipment]] and other gear that costs far more. Critics note that the United States and Canada demand full compensation for such equipment, while the European Commission has only hinted at following.` },
  { task: "unfold", key: "what happens to lost airline luggage | deeper | bag reported missing becomes a file in worldtracer where sta", source: "Claude Sonnet 5.5, the live tools, 2026-12-23",
    text: `The matching is less magical than "computers match found bags" suggests. When a bag turns up unclaimed, a handler registers it as an on-hand, and the system compares it against every open missing-bag file, known as an AHL. It weighs routing number, tag number, the passenger's surname, the type of bag and its contents. A likely hit doesn't move anything by itself; it sends an alert to the station that filed the missing report. A human there reviews it, then messages the station holding the bag to request it. [[SITA|SITA]] runs the system, and files stay live up to 100 days.` },
  { task: "unfold", key: "what happens to lost airline luggage | deeper | of every thousand bags airlines mishandle the vast majority ", source: "Claude Sonnet 5.5, the live tools, 2026-12-23",
    text: `The tag is what makes the trace possible. Each checked bag gets a unique ten-digit barcode, and [[Automatic Tag Readers|Baggage handling system]] scan it at several points along the conveyors, so a bag's last confirmed position is on record even when the bag itself isn't there. Misrouting often happens at the diverters, where a tag that scans poorly, torn or curled or smudged, sends a bag down the wrong chute or leaves it unsorted. Airlines are now adding [[RFID chips|Radio-frequency identification]] to tags, which can be read without a clear line of sight, so tracking works even when the barcode is damaged.` },
  { task: "unfold", key: "what happens to lost airline luggage | example | bag reported missing becomes a file in worldtracer where sta", source: "Claude Sonnet 5.5, the live tools, 2026-12-23",
    text: `PHLDL19676 is a bag that left [[Philadelphia International Airport|Philadelphia International Airport]] on [[Delta Air Lines|Delta Air Lines]], and the code itself says so: PHL for the airport, DL for the carrier, 19676 for the file. Suppose that bag never turns up at the carousel. A handling agent opens the file, and from then on the system watches for it. Somewhere else, a stray suitcase gets logged as on-hand baggage. Its routing, tag, surname and contents are compared against every open file, and when the two line up, an alert pings the station that holds PHLDL19676.` },
  { task: "unfold", key: "what happens to lost airline luggage | simpler | files that stay open age out on a schedule airlines commonly", source: "Claude Sonnet 5.5, the live tools, 2026-12-23",
    text: `Think of a bag that goes missing like a library book that never comes back. Everyone keeps looking for a while, then the library gives up. For airlines, that moment is day 21. The [[Montreal Convention|Montreal Convention]] says a passenger can treat a bag that is still undelivered after 21 days as lost and claim compensation, up to 1,519 [[special drawing rights|Special drawing rights]]. Once the airline pays, any bag that turns up later belongs to the airline, not you.` },
  { task: "doubt", key: "before cheap alarm clocks factory towns hired a knocker up who tapped on upstair", source: "Claude Sonnet 5.5, the live tools, 2026-12-23",
    text: `{"quote":"Before cheap alarm clocks, factory towns hired a knocker-up, who tapped on upstairs windows with a long pole, often a bamboo fishing rod, or fired dried peas through a tube, until the sleeper stirred.","rating":"same","evidence":"The knocker-up used a baton or short, heavy stick to knock on the clients' doors or a long and light stick, often made of bamboo, to reach windows on higher floors.","from":"Knocker-up"}
{"quote":"Mary Smith of Poplar, in London’s East End, is the knocker-upper everyone remembers, and the reason is her weapon: a pea shooter, which she fired at bedroom windows from the street.","rating":"same","evidence":"One famous photograph shot in 1931 by John Topham shows Mary Smith in East London using a pea-shooter.","from":"Knocker-up"}
{"quote":"She worked the dockers’ and printers’ shifts, and the job was a living for her, not a favor.","rating":"silent","evidence":"","from":""}
{"quote":"Most knocker-uppers were retired or ill-suited to heavier work, and many were women and older men.","rating":"differs","evidence":"Generally the job was done by elderly men and pregnant women but sometimes police constables supplemented their pay by performing the task during early morning patrols.","from":"Knocker-up"}
{"quote":"A customer paid a few pence a week and chalked their wishes on a slate, or simply told the man which hour they needed.","rating":"same","evidence":"In return for the task, the knocker-up would be paid a few pence a week.","from":"Knocker-up"}
{"quote":"Plato is said to have owned a big water clock that made a sound like a water organ, probably to rouse his students for lectures at dawn.","rating":"same","evidence":"The ancient Greek philosopher Plato (428–348 BCE) was said to possess a large water clock with an unspecified alarm signal similar to the sound of a water organ; he used it at night, possibly for signaling the beginning of his lectures at dawn (Athenaeus 4.174c).","from":"Alarm clock"}
{"tally":{"same":6,"differs":1,"silent":8}}` },
  { task: "doubt", key: "each voyager 1 and voyager 2 carries a twelve inch phonograph record in an alumi", source: "Claude Sonnet 5.5, the live tools, 2026-12-23",
    text: `{"quote":"Each Voyager 1 and Voyager 2 carries a twelve-inch phonograph record in an aluminum jacket, with a cartridge and needle clipped alongside and instructions engraved on the cover in symbols.","rating":"same","evidence":"The Voyager Golden Records are two identical phonograph records, with one copy aboard each of the two Voyager spacecraft launched in 1977.","from":"Voyager Golden Record"}
{"quote":"A committee under Carl Sagan spent about a year choosing what went on.","rating":"same","evidence":"The contents of the record were selected for NASA by a committee chaired by Carl Sagan of Cornell University.","from":"Voyager Golden Record"}
{"quote":"A drawing of the stylus sits on the disc at the correct starting groove, and around it is a binary number giving the time of one turn, 3.6 seconds, counted in ticks of the hydrogen spin-flip transition, a clock any civilization with atoms should share.","rating":"same","evidence":"The stylus is in the correct position to play the record from the beginning.","from":"Voyager Golden Record"}
{"quote":"Each image is a column of brightness read off as a wiggling voltage, repeated 512 times, and a finder who feeds the audio into a screen will first see a circle.","rating":"same","evidence":"Immediately below this is a drawing of an entire picture raster, showing that there are 512 (29) vertical lines in a complete picture.","from":"Voyager Golden Record"}
{"tally":{"same":14,"differs":0,"silent":0}}` },
  { task: "doubt", key: "in victorian britain thousands of working men and gentlemen alike bred pigeons f", source: "Claude Sonnet 5.5, the live tools, 2026-12-23",
    text: `{"quote":"In Victorian Britain, thousands of working men and gentlemen alike bred pigeons for shape, not for flight or meat: tumblers that somersaulted backward, pouters that inflated their crops like footballs, carriers wearing great knobs of wattle over the beak.","rating":"silent","evidence":"","from":""}
{"tally":{"same":0,"differs":0,"silent":13}}` },
  { task: "doubt", key: "kowloon walled city was a single block in hong kong 2 6 hectares where about 33 ", source: "Claude Sonnet 5.5, the live tools, 2026-12-23",
    text: `{"quote":"Kowloon Walled City was a single block in Hong Kong, 2.6 hectares, where about 33,000 people lived stacked in hand-built towers up to fourteen storeys high, sealed together so tightly that sunlight rarely reached the alleys.","rating":"same","evidence":"The Walled City's population increased dramatically following World War II, and by 1987 it had an estimated 33,000 residents within its 2.6-hectare (6+1⁄2-acre) borders, making it one of the most densely populated places on Earth at approximately 1.2 million inhabitants per square kilometre (3 million per square mile).","from":"Kowloon Walled City"}
{"quote":"Britain and China each claimed it and neither governed it, so for decades it ran on its own improvised rules.","rating":"same","evidence":"Kowloon Walled City (Chinese: 九龍城寨; Jyutping: gau2 lung4 sing4 zaai6) was an ungoverned and densely populated de jure Chinese enclave within the boundaries of  Hong Kong.","from":"Kowloon Walled City"}
{"quote":"The 1898 lease gave Britain the New Territories for 99 years but carved out the old fort, where China could keep its officials so long as they stayed out of Hong Kong’s defence.","rating":"same","evidence":"The Convention for the Extension of Hong Kong Territory of 1898 handed additional parts of Hong Kong (the New Territories) to Britain for 99 years, but excluded the walled city, which at the time had a population of roughly 700.","from":"Kowloon Walled City"}
{"quote":"A year later Governor Henry Blake suspected the viceroy of Canton of arming local resistance, and on 14 April 1899 British troops stormed the walls.","rating":"same","evidence":"The following year, Hong Kong governor Henry Blake suspected that the viceroy of Canton was using troops to aid resistance to the new arrangements.","from":"Kowloon Walled City"}
{"tally":{"same":15,"differs":0,"silent":0}}` },
  { task: "doubt", key: "of every thousand bags airlines mishandle the vast majority are reunited with th", source: "Claude Sonnet 5.5, the live tools, 2026-12-23",
    text: `{"quote":"Of every thousand bags airlines mishandle, the vast majority are reunited with their owners within a couple of days, tracked down by the tag number and a trace file.","rating":"silent","evidence":"","from":""}
{"quote":"The remainder go unclaimed, and after a waiting period they are sold in bulk to a Unclaimed Baggage Center in Scottsboro, Alabama, which unpacks and prices everything inside.","rating":"same","evidence":"The majority of unclaimed baggage in the United States, whether by being lost or misdirected, or simply forgotten by travelers, is handled by the Unclaimed Baggage Center in Scottsboro, Alabama, which has contracts with most major airlines.","from":"Lost luggage"}
{"quote":"Airlines commonly treat a bag as lost after 21 days, which is also the point at which the Montreal Convention lets a passenger treat delayed baggage as lost.","rating":"same","evidence":"Article 17(3) of the Montreal Convention allows a passenger to enforce their rights against the carrier if the carrier admits the baggage is lost, or if it has not arrived within 21 days of the date on which it ought to have arrived.","from":"Lost luggage"}
{"quote":"Transfers account for roughly four in ten mishandled bags, and the international rate is more than five times the domestic one, simply because long trips mean more handoffs.","rating":"same","evidence":"Of the mishandling recorded in 2024, SITA attributed 41 per cent to transfer, 17 per cent to tagging, ticketing and security problems, 16 per cent to failure to load bags onto the aircraft, and 10 per cent to operational factors such as airport processes, weather, and aircraft space or weight limits.","from":"Lost luggage"}
{"quote":"The rest is mostly small, human failures: a tag torn loose on a conveyor, a number misread, a bag that never gets scanned onto the plane.","rating":"same","evidence":"If tags are accidentally torn off, the airport may not know where to send the luggage.","from":"Lost luggage"}
{"tally":{"same":5,"differs":0,"silent":10}}` },
  { task: "doubt", key: "rosalind franklin was an english chemist who spent her short career pointing x r", source: "Claude Sonnet 5.5, the live tools, 2026-12-23",
    text: `{"quote":"Rosalind Franklin was an English chemist who spent her short career pointing X-ray beams at stubborn, tangled materials: coal, graphite, viruses, and DNA.","rating":"same","evidence":"Rosalind Elsie Franklin (25 July 1920 – 16 April 1958) was an English chemist and X-ray crystallographer.","from":"Rosalind Franklin"}
{"quote":"Her sharpest image of the double helix, Photo 51, reached James Watson and Francis Crick without her say-so.","rating":"same","evidence":"While Gosling actually took the famous Photo 51, Wilkins showed it to Watson without Franklin's permission.","from":"Rosalind Franklin"}
{"quote":"She died of cancer at thirty-seven, four years before their Nobel Prize.","rating":"same","evidence":"On the day before she was to unveil the structure of tobacco mosaic virus at an international fair in Brussels, Franklin died of ovarian cancer at age 37 in April 1958.","from":"Rosalind Franklin"}
{"quote":"Franklin’s war work was on coal: how its microscopic pores let gas through, and why some coals turned to graphite when heated and others never did.","rating":"silent","evidence":"","from":""}
{"quote":"She called the two kinds graphitising and non-graphitising carbon, and the terms are still used.","rating":"same","evidence":"She coined the terms graphitising and non-graphitising carbon.","from":"Rosalind Franklin"}
{"quote":"Weeks earlier, Max Perutz had passed Crick a Medical Research Council committee report carrying the King’s group’s numbers, including Franklin’s measurements of the molecule’s repeat and symmetry.","rating":"differs","evidence":"Crick and Watson received a further impetus in the middle of February 1953 when Crick's thesis advisor, Max Perutz, gave Crick a copy of a report written for a Medical Research Council biophysics committee visit to King's in December 1952, containing many of Franklin's crystallographic calculations.","from":"Rosalind Franklin"}
{"quote":"She sent him her draft anyway, and he funded her.","rating":"differs","evidence":"After sending a draft of her article to Pirie, she received funding despite his opposing views.","from":"Rosalind Franklin"}
{"quote":"Her student Kenneth Holmes then showed the protein coat was built as a helix, and she wrote Donald Caspar’s paper for him when he balked at the pen.","rating":"differs","evidence":"The following year, Caspar and Franklin published individual but complementary papers in the 10 March issue of Nature, in which they showed that the RNA in TMV is wound along the inner surface of the hollow virus.","from":"Rosalind Franklin"}
{"tally":{"same":15,"differs":3,"silent":4}}` },
  { task: "quiz", key: "how did people wake up before alarm clocks > what happens to lost airline luggage", source: "Claude Sonnet 5.5, the live tools, 2026-12-23",
    text: `{"q": "Why did knocker-uppers wait outside a window before leaving?", "right": "They stayed until the sleeper answered", "wrong": ["They were paid per tap", "They needed a signature", "They feared the factory whistle"], "why": "Customers paid a few pennies for a guaranteed wake-up, so the knocker didn't leave until the sleeper stirred and responded.", "page": "How did people wake up before alarm clocks?"}
{"q": "Why did Mary Smith's pea shooter work so well as a wake-up tool?", "right": "Peas reached high windows without ladders", "wrong": ["Peas made a louder bang", "It woke whole streets together", "Peas could open the shutters"], "why": "A rattle of dried peas on the glass could reach a third-floor sleeper without a ladder or a long pole.", "page": "How did people wake up before alarm clocks?"}
{"q": "Why do most mishandled airline bags get reunited with owners so quickly?", "right": "They were just on the wrong belt or flight", "wrong": ["Airlines pay couriers to deliver", "Owners track them by satellite", "Customs officers return them promptly"], "why": "Most files close within two days because the bag was simply misrouted onto the wrong belt or the next flight, and tag numbers let staff trace it.", "page": "What happens to lost airline luggage?"}
{"q": "How can a lost bag with a torn-off tag still be identified?", "right": "Staff open it and look for a name", "wrong": ["Its weight is matched to records", "Dogs sniff out the owner's scent", "The airline scans its zipper brand"], "why": "WorldTracer also matches by description, and when the tag is gone someone can open the bag and search inside for a name.", "page": "What happens to lost airline luggage?"}
{"q": "Where do bags that are never claimed eventually end up?", "right": "A store in Scottsboro, Alabama", "wrong": ["A government warehouse in Texas", "Charity auctions run by airlines", "Recycling plants near major airports"], "why": "After a waiting period, airlines sell the unclaimed bags in bulk to the Unclaimed Baggage Center, which unpacks and prices everything inside.", "page": "What happens to lost airline luggage?"}` },
  { task: "quiz", key: "kowloon walled city > victorian pigeon fanciers", source: "Claude Sonnet 5.5, the live tools, 2026-12-23",
    text: `{"q": "Why did neither Britain nor China govern Kowloon Walled City?", "right": "The 1898 lease let China keep officials there", "wrong": ["Britain had abandoned its claim in 1899", "Residents had bought the land themselves", "A treaty declared it neutral territory"], "why": "Britain leased the New Territories but left the old fort to China, then seized it in 1899, leaving both claiming it and neither ruling it.", "page": "Kowloon Walled City"}
{"q": "What did British troops find when they stormed the walls in 1899?", "right": "Almost no one left to conquer", "wrong": ["A heavily armed Chinese garrison", "A walled city full of rebels", "A fortress already burned down"], "why": "The soldiers were long gone, leaving only a mandarin and 150 residents to be conquered.", "page": "Kowloon Walled City"}
{"q": "How did Kowloon Walled City fit 33,000 people into 2.6 hectares?", "right": "Hand-built towers up to fourteen storeys", "wrong": ["Underground tunnels beneath the fort", "Floating homes in the harbour", "Government-planned apartment blocks"], "why": "Residents built upward in packed towers so tight that sunlight rarely reached the alleys.", "page": "Kowloon Walled City"}
{"q": "Why did Darwin join London's pigeon clubs and breed birds himself?", "right": "To study artificial selection up close", "wrong": ["To win prizes at Crystal Palace", "To send messages between his estates", "To earn money selling fancy breeds"], "why": "Fanciers shaped birds by tiny differences, giving him a close view of selection at work.", "page": "Victorian pigeon fanciers"}
{"q": "What were Victorian fanciers breeding pigeons for?", "right": "Odd shapes judged by fractions of an inch", "wrong": ["Speed over long racing distances", "Plump birds for the dinner table", "Reliable carrying of written messages"], "why": "They prized tumblers, pouters and carriers for form, meeting in pub back rooms to judge birds by the smallest measure.", "page": "Victorian pigeon fanciers"}` },
  { task: "quiz", key: "voyager golden record > rosalind franklin", source: "Claude Sonnet 5.5, the live tools, 2026-12-23",
    text: `{"q": "Why does the Voyager record cover use hydrogen to describe the playback speed?", "right": "Any civilization with atoms should share that clock", "wrong": ["Hydrogen is the most visible element in space", "It matches the record's gold plating", "Sagan's committee preferred atomic physics"], "why": "The 3.6-second turn time is written as a binary count of hydrogen spin-flip ticks, a timekeeper no alien needs to be taught.", "page": "Voyager Golden Record"}
{"q": "How does the Voyager record cover show where the needle should begin?", "right": "A stylus drawing sits at the starting groove", "wrong": ["A spiral arrow points to the center", "A tiny groove is cut deeper", "A diagram of Earth marks the spot"], "why": "The engraved drawing of the stylus rests on the disc at the correct starting groove, and the disc plays from the outside in.", "page": "Voyager Golden Record"}
{"q": "What did Voyager's images become so that a record could carry them?", "right": "Sound, encoded as audio", "wrong": ["Tiny etched photographs", "Raised braille-like bumps", "Magnetic strips beside the grooves"], "why": "Each picture is built from columns of brightness arriving as audio, so playback has to turn grooves into pictures.", "page": "Voyager Golden Record"}
{"q": "What was Rosalind Franklin's wartime research on coal about?", "right": "How its tiny pores pass gas", "wrong": ["How coal burns at high heat", "How coal forms underground", "How coal dust spreads in mines"], "why": "She also studied why some coals turned to graphite when heated and others never did, naming them graphitising and non-graphitising carbon.", "page": "Rosalind Franklin"}
{"q": "How did Franklin's best DNA photograph reach Watson and Crick?", "right": "Without her permission", "wrong": ["She mailed it to them", "She presented it at a conference", "It was published in a journal"], "why": "Photo 51 let them see the double helix's shape, and she died at thirty-seven, four years before their Nobel Prize, never knowing.", "page": "Rosalind Franklin"}` },
  /* what a recap keeps from a page, a page a line (Claude Sonnet 5.5, the live tool, 2026-12-23) */
  { task: "recap", key: "black holes", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "The Sun would become a black hole if squeezed to about 6 km across, and Earth would do it at roughly 18 mm, the size of a marble." },
  { task: "recap", key: "northern lights", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "Aurora green and red are the same oxygen: green glows after 0.7 seconds, red takes nearly two minutes, so red only survives in thin air above 300 km." },
  { task: "recap", key: "venus flytraps", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "A Venus flytrap counts its prey's touches: one does nothing, a second within 20 seconds shuts it loosely, and the fifth seals it airtight to start digesting." },
  { task: "recap", key: "quicksand", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "You can't be swallowed by quicksand, since it's denser than your body, but pulling one foot out at a centimetre per second takes about a ton of force." },
  { task: "recap", key: "stonehenge", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "Stonehenge's Altar Stone, long assumed Welsh, was traced in 2024 to northeast Scotland, about 750 km away, the longest known movement of a megalith in Britain." },
  { task: "recap", key: "supernovas", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "In 1987 detectors caught 24 neutrinos from supernova SN 1987A a few hours before its light arrived, confirming that collapsing cores really do blast out neutrinos." },
  { task: "recap", key: "diamonds", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "Diamonds only reach us because kimberlite magma rises at tens of kilometres per hour, fast enough that they don't revert to graphite on the way up." },
  { task: "recap", key: "volcanoes", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "About three-quarters of all magma erupted each year comes out along mid-ocean ridges, a 65,000-kilometre seam under the sea where almost nobody ever sees it." },
  { task: "recap", key: "coral reefs", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "Most living reef is only about 8,000 years old, because during the last ice age sea level was 120 metres lower and today's reef platforms were dry land." },
  { task: "recap", key: "dreams", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "Cats whose pontine brake was surgically damaged in the 1960s stalked and pounced on imaginary prey in their sleep, acting out their dreams." },
  { task: "recap", key: "fingerprints", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "Identical twins share the same DNA yet never share fingerprints, because tiny differences in conditions inside each womb shape the ridges between weeks ten and twenty-four." },
  { task: "recap", key: "terracotta army", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "Every one of the roughly 8,000 Terracotta Army soldiers has a different face, and when the pits were opened the bright paint began curling off within minutes." },
  { task: "recap", key: "atlantis", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "Atlantis shows up in exactly one place in ancient literature, two dialogues by Plato, and Aristotle supposedly quipped that the man who invented it also destroyed it." },
  { task: "recap", key: "magnets", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "Cut a bar magnet in half and you never get a lone pole; each piece grows a fresh north and south, all the way down to single atoms." },
  { task: "recap", key: "infinity", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "Cantor proved some infinities are bigger than others: a diagonal trick shows no list, however endless, can hold all the real numbers between 0 and 1." },
  { task: "recap", key: "time travel", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "Cosmonaut Sergei Krikalev spent about 803 days in orbit and came home roughly 0.02 seconds younger than if he'd stayed on the ground." },
  { task: "recap", key: "ice ages", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "We are living in an ice age right now: Greenland and Antarctica's ice sheets are leftovers, and the mammoth era was just its latest cold pulse." },
  { task: "recap", key: "fireworks", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "Blue is the hardest firework colour because copper chloride falls apart above about 1,200 °C, yet the star must burn hot enough to stay bright." },
  { task: "recap", key: "rubiks cube", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "A Rubik's Cube reassembled from random loose pieces has only a one-in-twelve chance of being solvable, even though any solvable position takes 20 moves or fewer." },
  { task: "recap", key: "pompeii", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "About a third of Pompeii has never been excavated, deliberately, so that future archaeologists with better methods can have it." },
  { task: "recap", key: "mona lisa", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "The Mona Lisa wasn't a household image until Vincenzo Peruggia stole it in 1911; newspapers ran the empty wall on front pages and crowds queued to stare at it." },
  { task: "recap", key: "lightning", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "Lightning heats a channel of air only a few centimetres wide to about 30,000 °C, roughly five times the Sun's surface, and thunder is that air exploding outward." },
  { task: "recap", key: "octopuses", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "An octopus has three hearts, and the one serving the body stops beating while it swims, which is why octopuses prefer crawling to jetting." },
  { task: "recap", key: "hieroglyphs", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "Hieroglyphs are not picture-writing: most signs stand for sounds, and you can tell which way to read a line by facing the animals, which look toward the beginning." },
  { task: "recap", key: "giant squid", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "The giant squid's eye is as wide as a dinner plate, about eleven times a human eye, apparently so it can spot a sperm whale's glow from far away and flee." },
  { task: "recap", key: "dna", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "Unwound, the DNA in a single human cell would stretch about 2 metres, yet it all fits inside a nucleus a few thousandths of a millimetre across." },
  { task: "recap", key: "antarctica", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "Antarctica has yielded tens of thousands of meteorites, more than the rest of the world combined, including one piece of the Moon found in 1982." },
  { task: "recap", key: "origami", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "Origami can do what compass and straightedge cannot: a single fold can solve a cubic equation, so folding paper can trisect an angle and double the cube." },
  { task: "recap", key: "boomerangs", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "The returning boomerang is the rarest kind; most were heavy throwing sticks that never came back, used to kill ducks, cockatoos and kangaroos at up to 100 metres." },
  { task: "recap", key: "enigma machine", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "Enigma's reflector meant no letter could ever be enciphered as itself, a tiny leak of information that turned a vast search into a manageable one." },
  { task: "recap", key: "apollo 11", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "Apollo 11's computer had roughly 4 KB of erasable memory, and when radar data overloaded it mid-landing, its scheduler dropped low-value tasks and kept the landing program running." },
  { task: "recap", key: "holograms", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "Cut a hologram in half and each piece still shows the whole scene, because every point on the plate received light from every point of the object." },
  { task: "recap", key: "bioluminescence", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "Evolution has invented light-making independently at least 40 times, so glowers turn up in bacteria, fungi, insects and fish, but never in birds or mammals." },
  { task: "recap", key: "optical illusions", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "Your eyes keep seeing the Müller-Lyer lines as unequal even after a ruler proves they match, because vision is the brain's best guess, not a camera feed." },
  { task: "recap", key: "carrington event", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "In 1859 a solar storm let two telegraph operators, in Boston and Portland, Maine, unplug their batteries and keep sending messages for about two hours on auroral current alone." },
  { task: "recap", key: "tardigrades", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "Japanese scientists thawed Antarctic moss frozen at minus 20 degrees Celsius since 1983, and two tardigrades revived, one of which went on to lay eggs that hatched." },
  { task: "recap", key: "whale falls", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "Osedax, a worm with no mouth and no gut, eats whale bones by sending acid-dissolving roots into them, and dozens of microscopic males live inside one female's tube." },
  { task: "recap", key: "antikythera mechanism", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "The Antikythera mechanism, built around 200–100 BCE, contained differential gearing that historians had thought wasn't invented until the sixteenth century." },
  { task: "recap", key: "voynich manuscript", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "The Voynich manuscript's parchment is radiocarbon-dated to the early fifteenth century, yet its roughly 240 pages of fluent-looking script have never been read, and every announced solution has failed." },
  { task: "recap", key: "why ice is slippery", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "The idea that a skate's blade melts ice by pressure fails the arithmetic, because even an adult's weight lowers the melting point only a few degrees, yet people skate happily in far harsher cold." },
  { task: "recap", key: "kessler syndrome", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "In 1983 Challenger came home with a pitted window gouged by a fleck of paint, because at orbital speeds a crumb hits with the punch of something far heavier." },
  { task: "recap", key: "big bang", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "Penzias and Wilson scraped pigeon droppings out of their Holmdel antenna, but the hiss stayed, and it turned out to be leftover light from the early universe." },
  { task: "recap", key: "neutron stars", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "A neutron star holds more matter than the Sun yet covers no more ground than a large city, and an object dropped from one metre would land at over a thousand kilometres a second." },
  { task: "recap", key: "gravitational waves", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "When LIGO caught its first wave in 2015, its 4 km arms had changed length by about a thousandth of the width of a proton." },
  { task: "recap", key: "wormholes", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "The famous Einstein–Rosen bridge is useless for travel: its throat pinches off so fast that not even light can get across before it closes." },
  { task: "recap", key: "sun", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "The sunlight warming you today set out from the Sun's core many thousands of years ago, because light bounces around the dense interior for that long before escaping." },
  { task: "recap", key: "solar eclipses", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "The Sun is about 400 times wider than the Moon and also about 400 times farther away, so the two look almost exactly the same size in our sky." },
  { task: "recap", key: "thera eruption", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "Akrotiri was buried by the eruption yet no bodies and almost no gold were found, which suggests an earthquake and a first ashfall warned people to flee in time." },
  { task: "recap", key: "earthquakes", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "In the 2004 Sumatra earthquake the rupture ran along the fault at two or three kilometres a second and took around ten minutes to travel some 1,300 kilometres." },
  { task: "recap", key: "tsunamis", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "Out at sea a tsunami can pass under a ship unnoticed, a swell under a metre high, even though it is travelling about as fast as a jet airliner." },
  { task: "recap", key: "geysers", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "An enzyme from a bacterium found living in a Yellowstone hot pool, Thermus aquaticus, later made the polymerase chain reaction practical, and with it much of modern genetic testing." },
  { task: "recap", key: "mariana trench", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "Stand Mount Everest on the floor of the Challenger Deep and its summit would still sit about two kilometres under water." },
  { task: "recap", key: "hydrothermal vents", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "The 1977 Galápagos expedition went looking for warm springs and instead found dense colonies of animals living off chemicals, with no biologists aboard to study them." },
  { task: "recap", key: "anglerfish", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "Some deep-sea male anglerfish bite a female and fuse to her, sharing blood vessels, which works because these fish have lost key genes of the adaptive immune system." },
  { task: "recap", key: "woolly mammoths", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "A last herd of woolly mammoths survived on Wrangel Island until about 2000 BC, so the builders of the Great Pyramid, finished around 2560 BC, shared the world with living mammoths." },
  { task: "recap", key: "snowflakes", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "The shape of a snow crystal records the temperature of the cloud it fell through: plates near minus 2 °C, needles near minus 5, columns near minus 8." },
  { task: "recap", key: "rosetta stone", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "Champollion could decode hieroglyphs because he knew Coptic, the last form of Egyptian, written in Greek letters, so he recognised a sun disc as Ra and read Ramesses." },
  { task: "recap", key: "alan turing", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "In 1936, when a \"computer\" still meant a person doing sums by hand, Turing imagined a paper machine and proved that some questions defeat every possible machine." },
  { task: "recap", key: "morse code", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "SOS doesn't stand for \"save our souls\"; the letters were chosen because three dots, three dashes and three dots make a simple, unmistakable pattern." },
  { task: "recap", key: "pyramids of giza", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "The Great Pyramid had no taller structure built after it until the spire of Lincoln Cathedral in the fourteenth century." },
  { task: "recap", key: "tutankhamun", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "The iron dagger wrapped against Tutankhamun's thigh was made from meteorite iron, which X-ray analysis showed by its high nickel content and a trace of cobalt." },
  { task: "recap", key: "gobekli tepe", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "People with no metal tools, no pottery and no writing raised rings of carved T-shaped stone pillars around 9500 BC, thousands of years before Stonehenge." },
  { task: "recap", key: "roman concrete", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "Seawater seeping through Roman harbour concrete grew new interlocking minerals in it, so the sea that wrecks modern concrete has actually strengthened parts of these old walls." },
  { task: "recap", key: "deja vu", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "People who feel they know which way the path will turn next, in déjà vu experiments, guess no better than chance." },
  { task: "recap", key: "memory palaces", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "After 40 days of training, novices went from recalling about 26 words of a 72-word list to about 62, using imagined places." },
  { task: "recap", key: "synaesthesia", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "James Wannerton tastes flavours when he hears or reads words, and has mapped the London Underground by the taste of its station names." },
  { task: "recap", key: "placebo effect", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "In the 2011 asthma study, a dummy inhaler made patients feel about as improved as a real one (about 45% versus 50%), but their lung function gained only 7%, the same as no treatment, against 20% for the real drug." },
  { task: "recap", key: "slime moulds", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "Given oat flakes laid out like the cities around Tokyo, a brainless slime mould linked them within about a day into a network comparable to the real railway in cost, efficiency and resilience." },
  { task: "recap", key: "axolotls", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "An axolotl regrows only what was lost, so a cut at the wrist yields a hand and a cut at the shoulder yields a whole arm, and without the severed nerves the stump just heals over." },
  { task: "recap", key: "fungal networks", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "One Armillaria fungus in Oregon's Malheur National Forest was shown by genetic testing to be a single individual covering about 9.6 square kilometres, estimated to be thousands of years old." },
  { task: "recap", key: "fractals", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "The Koch snowflake's edge grows by a third at each round and tends to infinity, yet its area never exceeds eight fifths of the original triangle." },
  { task: "recap", key: "golden ratio", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "The Parthenon is the favourite golden-ratio example, but no surviving Greek source says its builders used it, and the match depends on where you choose to measure." },
  { task: "recap", key: "mobius strips", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "Cut a Möbius strip along its centre and you don't get two pieces but one loop twice as long, while cutting a third of the way in gives two linked loops." },
  { task: "recap", key: "moon", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "The Moon drifts away from Earth by about 3.8 centimetres a year, because Earth's tidal bulge runs slightly ahead and tugs it forward, while our days lengthen by two thousandths of a second per century." },
  { task: "recap", key: "mars", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "Each Martian winter, roughly a quarter of the atmosphere freezes onto the pole in darkness as dry ice, then returns to gas in spring." },
  { task: "recap", key: "voyager probes", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "Voyager 1's transmitter puts out around 20 watts, roughly the power of a dim light bulb, yet Earth can still hear it from the farthest distance any human-made object has reached." },
  { task: "recap", key: "umami", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "Kikunae Ikeda discovered umami in 1908 by boiling down roughly 38 kilograms of kombu to extract glutamic acid, and glutamate is the same molecule whether it comes from kelp, cheese or a factory vat." },
  { task: "recap", key: "great emu war", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "In 1932 Australian soldiers with Lewis machine guns fought 20,000 emus, and the birds scattered in every direction, so the army withdrew after reporting only a few hundred kills." },
  { task: "recap", key: "fresnel lenses", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "A Fresnel lens slices away the glass that does nothing but carry the curve, so a lighthouse lens taller than a person became light enough to turn by clockwork." },
  { task: "recap", key: "tulip mania", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "Historian Anne Goldgar searched the Dutch archives for tulip mania's ruined speculators and found almost none, with no sign the Dutch economy was damaged." },
  { task: "recap", key: "kowloon walled city", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "Kowloon Walled City packed about 33,000 people into 2.6 hectares, and its towers stopped at fourteen storeys because jets landing at Kai Tak passed overhead." },
  { task: "recap", key: "victorian pigeon fanciers", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "Darwin built a pigeon loft at Down House and boiled dead birds down to skeletons, because breeds differed more than separate wild species despite descending from one rock dove." },
  { task: "recap", key: "voyager golden record", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "The Voyager Golden Record's cover carries a bit of uranium-238, decaying over 4.5 billion years, so a finder could work out how long it has drifted." },
  { task: "recap", key: "rosalind franklin", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "Rosalind Franklin built a five-foot model of the tobacco mosaic virus from table tennis balls and bicycle handlebar grips, and died the day before the Brussels exhibit opened." },
  { task: "recap", key: "unclaimed baggage", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "Doyle Owens started the Unclaimed Baggage Center in 1970 by driving a load of bought-up bags from Washington, D.C. to Alabama and selling them off a folding table." },
  { task: "recap", key: "knocker uppers", source: "Claude Sonnet 5.5, the live tool, 2026-12-23", text: "Mary Smith of Poplar woke East End sleepers by firing dried peas from a pea shooter at their bedroom windows, which reached a third-floor sleeper without a ladder." },
];

/** @type {{ title: string, source: string, text: string }[]} */
export const RECORDED = [
  {
    title: "Frederick Lanchester",
    source: "Claude Haiku 5.5 stand-in, prompt 2026-10-13; converted to v3 by script",
    text: `# Frederick Lanchester :: person
> Deck: A car builder, then a wing theorist, then the man who put war into equations, and the order is the clue.
!!!
Born :: 1868, Lewisham, London
First car :: petrol-engined prototype, 1895
Combat formula :: Aircraft in Warfare, 1916
+++
[[Disc brake]] :: A brake that clamps a spinning disc; Lanchester's 1902 patent may be the first. :: thing
[[Epicyclic gearing]] :: Nested gears spinning inside each other, in cars and in ancient astronomy. :: mechanism
[[Antikythera mechanism]] :: A shipwrecked bronze gear computer, about 2,000 years old, predicted eclipses. :: thing
[[Trailing vortex]] :: Every wing that makes lift leaves a pair of spinning air tubes behind. :: phenomenon
[[Kutta–Joukowski theorem]] :: The lift formula turning air's spin around a wing into force. :: concept
[[Boundary layer]] :: The thin air layer clinging to a wing largely decides whether it stalls. :: concept
[[Ludwig Prandtl]] :: A 1904 congress talk that introduced the boundary layer to aerodynamics. :: person
[[Leading-edge vortex]] :: A spinning air pocket on an insect wing adds lift steady theory misses. :: phenomenon
[[Bumblebee flight]] :: The 'bumblebee cannot fly' myth traces to fixed-wing sums on flapping wings. :: mystery
[[Lotka–Volterra equations]] :: Two coupled equations predicting boom-and-bust cycles of predators and prey. :: concept
[[Differential analyser]] :: A 1930s machine of rotating shafts that solved differential equations mechanically. :: thing
[[Maxim gun]] :: Hiram Maxim's 1884 gun used its own recoil to keep firing. :: thing
[[Zeppelin raids on Britain]] :: Airships were bombing English towns in the year his air-war book appeared. :: event
---
Frederick Lanchester is remembered for a formula about soldiers, but his working life began with engines. He was born in Lewisham in 1868, and by 1895 he had built a petrol-engined car, one of the first of its kind in Britain. The combat sums came later, and they grew from the same habit: take a messy physical problem, reduce it to a few quantities, and check the numbers against the machine.

::: timeline
1868 :: Born in Lewisham, London
1895 :: Builds a petrol-engined car prototype
1902 :: Takes out a patent for an early disc brake
1907 :: Publishes Aerodynamics, a theory of lift and trailing vortices
1916 :: Publishes Aircraft in Warfare, with the combat formula
:::

^ The Antikythera gears are roughly two thousand years older than Lanchester's first car, and they already used nested wheels.

## Cars built as whole machines

His early cars were built as complete systems rather than assemblies of borrowed parts. He designed counter-rotating balance weights to damp engine shake, and in 1902 he took out a patent on a [[disc brake|Disc brake]], which clamps a spinning disc rather than a drum. The patent is often cited as the first of its kind, and the principle now sits on the front wheels of most cars. Modern automatic gearboxes depend on [[epicyclic gearing|Epicyclic gearing]], nested wheels that turn inside one another, a principle the [[Antikythera mechanism]] used in the second or first century BCE. That device was a bronze eclipse predictor hauled from a Greek shipwreck.

## Wings and the whirl of air

In 1907 he published Aerodynamics, arguing that a wing lifts because it sets the surrounding air circulating. One consequence is that every lifting wing sheds a pair of spinning air tubes, one from each wingtip, known as [[trailing vortices|Trailing vortex]]. Martin Kutta in Germany and Nikolai Zhukovsky in Russia reached related results in the same decade, and the lift formula now carries their names as the [[Kutta–Joukowski theorem]]. A second idea, about a far thinner layer, mattered as much. At a 1904 congress, [[Ludwig Prandtl]] described the [[boundary layer|Boundary layer]], the skin of slowed air clinging to a surface, which largely decides whether a wing keeps its lift or stalls.

Steady-flow theory has its limits. The popular claim that [[bumblebee flight|Bumblebee flight]] is impossible traces to fixed-wing sums applied to flapping wings, and insects keep lift partly through a [[leading-edge vortex|Leading-edge vortex]], a spinning pocket of air on the front edge of the wing that steady sums never capture.

## Sums for a new arm

In 1916 he published Aircraft in Warfare: The Dawn of the Fourth Arm, arguing that aircraft were becoming a fighting arm alongside land and sea forces. Airships were bombing English towns that same year in the [[Zeppelin raids on Britain]], so the argument was not hypothetical. His combat sums are differential equations, the kind that a [[differential analyser|Differential analyser]] was built to solve. Those 1930s machines integrated such equations with shafts and wheels, rather than by hand.

^ The emus never shot back, yet the square law assumes the enemy does; see [[Lanchester's laws]].

His arithmetic was built for an age of fast fire. The [[Maxim gun]], which Hiram Maxim built in 1884, used its own recoil to keep firing, letting a small crew do the work of many riflemen.

## A formula that outlived its war

He was elected a Fellow of the Royal Society in 1922, by which time the vortex picture was being refined by others. Prandtl's lifting-line theory of 1918 covered much of the same ground, using the vortex picture to predict how lift spreads along a wing. The combat sums had a longer afterlife, and the structure travels well: pairs of coupled rates turn up in biology, where the [[Lotka–Volterra equations]] describe predator and prey numbers rising and falling in cycles. Later analysts tested the square law against historical battle records, with mixed results, and it remains a common starting point for wargame models.
===
- [[Lifting-line theory]] :: Prandtl's 1918 wing model took up the vortex picture Lanchester had published in 1907. :: concept
- [[Lanchester balancer]] :: Counter-rotating weights that damped engine shake, a fix from his cars :: thing
- [[Aircraft in Warfare]] :: The 1916 book printing the combat formula, and arguing for a fourth arm :: work
- [[Ackermann steering]] :: Named for an 1818 British patent; a Munich coachbuilder may have come first :: mechanism
- [[Brooklands]] :: Britain's first purpose-built motor circuit, later a wartime aircraft factory :: place
- [[Tunguska event]] :: A 1908 airburst flattened roughly 2,000 square kilometres of Siberian forest :: event
???
Did the square law ever predict a real battle accurately?
How did a car engineer end up explaining why wings lift?
Was Lanchester's vortex picture of lift ever seriously disputed?
`,
  },
  {
    title: "Did the square law ever predict a real battle?",
    source: "Claude Haiku 5.5 stand-in, prompt 2026-10-13; converted to v3 by script",
    text: `# Combat Modelling in Practice :: mystery
> Deck: Double the soldiers, quadruple the punch: the formula looked tidy on paper, so how did it fare against real Second World War fighting?
!!!
Formula :: fighting strength scales with numbers squared
Assumes :: aimed fire, fixed forces, no reinforcements
Major test :: J. H. Engel, 1954
+++
[[Concentration of force]] :: Why a small edge in numbers can become an overwhelming one. :: concept
[[Hoplite]] :: A wall of shields where each man mostly fights just one opponent. :: thing
[[Battle of Britain]] :: Pilots' claimed kills and real losses diverged, so the numbers are still argued. :: event
[[Blackett's Circus]] :: Wartime analysts who applied quantitative methods to Coastal Command's anti-submarine campaign. :: thing
[[Quantified Judgment Model]] :: Trevor Dupuy's attempt to predict battles from historical records. :: mechanism
[[Suppressive fire]] :: Fire that never kills can still stop an enemy moving, which equations ignore. :: technique
[[Sound ranging]] :: Trench microphones located enemy guns from the arrival times of their blasts. :: technique
[[Lotka-Volterra equations]] :: Predators and prey cycle under coupled equations of Lanchester's kind. :: mechanism
[[Richardson's arms race model]] :: Rival states arming each other, modelled as coupled equations in the 1930s. :: mechanism
[[Statistics of Deadly Quarrels]] :: Richardson tallied deadly quarrels and found their sizes follow a steady power law. :: work
[[Metcalfe's law]] :: Network value said to grow with users squared, and widely disputed. :: concept
[[Kleiber's law]] :: A famous exponent of three-quarters, whose origin is still argued. :: concept
---
Short answer: sometimes, and never as neatly as its champions hoped. The square law assumes aimed fire, where each side's losses are set by the other side's surviving numbers, so the quantity αA² − βB² stays constant through the fight, with A and B the two forces and α and β how deadly each side is. Whichever side starts with the larger αA² or βB² wins, and the formula even predicts its survivors, which is why [[Concentration of force]] looked so powerful on paper.
^ Lanchester published the square law in 1916, in a book about aircraft, not armies.

::: timeline
1916 :: Lanchester publishes the square law in Aircraft in Warfare.
1954 :: J. H. Engel tests the law against Second World War data.
1979 :: Trevor Dupuy publishes Numbers, Predictions and War, testing Lanchester against history.
:::

## Aimed fire and the linear case

Lanchester, who went from cars to wings before he wrote about war, illustrated the square law with aircraft. The other case is the linear law, for fighting where each man can only reach the opponent in front of him. A [[Hoplite]] phalanx, a wall of shields pressed against a wall of shields, is the picture to hold. Aimed fire at range changes the arithmetic. Every rifleman can pick a target, so each side bleeds at a rate tied to the other side's shooters, and both sides do it at once. That feedback loop is what squares the result.
^ A 10 percent numerical edge is worth about 21 percent more fighting strength under the square law, since 1.1 squared is 1.21.

## Engagements and the tuning problem

A widely cited test is J. H. Engel's 1954 "verification", which checked the law against Second World War engagements and reported support for it in the data he examined. Verdicts since have turned on which casualty figures a historian trusts. The [[Battle of Britain]] shows the problem: pilots' claims ran well ahead of the Luftwaffe's own loss records, so any fit depends on which column you read. Wartime analysts in Britain, a group nicknamed [[Blackett's Circus]] after the physicist who led it, worked on the same kind of operational records.

Trevor Dupuy's [[Quantified Judgment Model]] took a more systematic route, scoring forces by many factors and checking predictions against recorded battles. His historical data pointed to an exponent nearer 1.5 than 2, a finding his critics dispute, and the argument turns on how the forces were scored.

## What the square law leaves out

Real fights break the model in predictable ways. The square law treats every man as alike, every shot as equally deadly and every target as in view. The big omission is suppression: [[Suppressive fire]] that never kills can still pin a unit, stop it moving and spoil its aim, and a model that only counts casualties has no term for that. Reinforcements, morale and terrain, which decide who can see whom, also sit outside the equations.

Effectiveness is hard to measure too, and the square law is only as good as those numbers. In the First World War the British used [[Sound ranging]], a set of trench microphones that located enemy guns from the arrival times of their blasts. That is exactly the kind of target knowledge a square law quietly assumes.
^ Earlier on your path, [[The Great Emu War]] shows where it strains: the birds scattered, and the square law assumes the enemy stays in range.

## The same shape elsewhere

The square law keeps resurfacing because its arithmetic travels. [[Lotka-Volterra equations]] describe predators and prey with coupled rate equations of Lanchester's kind. In the 1930s Lewis Fry Richardson wrote out rival states arming each other as a pair of coupled equations, his [[arms race model|Richardson's arms race model]], and in [[Statistics of Deadly Quarrels]] he tallied conflicts and found their sizes follow a steady power law. Networks have their own square: [[Metcalfe's law]] claims a network's value grows with the square of its users, a heuristic that critics still dispute. Biology has its own exponent fight, the three-quarter power in [[Kleiber's law]], whose origin is still argued.

So did it ever predict a real battle? Sometimes, and only when the conditions hold: concentrated forces, visible targets and losses counted the same way on both sides. That is a narrow set of battles, so the lasting value may be the habit it teaches: ask which exponent the fight actually obeys.
===
- [[Kriegsspiel]] :: Prussian wargames tried to simulate combat's arithmetic long before any real shot was fired. :: technique
- [[Circular error probable]] :: The radius where half your shots land, buried inside every kill-rate estimate. :: concept
- [[Prisoner's dilemma]] :: A two-prisoner puzzle that became a theory of trust and arms talks. :: concept
- [[HMS Dreadnought]] :: One 1906 battleship made rival navies' fleets obsolete at a stroke. :: thing
- [[Mpemba effect]] :: Hot water can freeze faster than cold, a claim still disputed. :: phenomenon
- [[Ant mill]] :: Army ants can circle in a loop, following each other until exhausted. :: phenomenon
???
Which battles fit the square law best, and what made them different?
How would a commander measure a kill rate before the battle?
Are predator-prey and arms race models really the same shape?
`,
  },
  {
    title: "Bren gun",
    source: "Claude Haiku 5.5 stand-in, prompt 2026-10-14; converted to v3 by script",
    text: `# Bren gun :: thing
> Its name is half a Czech city and half an English factory, and the gun was Czech before it was British.
!!!
Designed in :: Brno, Czechoslovakia
Chambering :: .303 British
Magazine :: 30-round curved box, on top
+++
[[Brno]] :: The Moravian city whose arms works gave the gun half its name. :: place
[[Zbrojovka Brno]] :: The Czech arms works whose design Britain licensed, rebuilt and renamed. :: thing
[[ZB vz. 26]] :: The Czech gun the Bren grew from, with a smaller 20-round magazine. :: thing
[[Royal Small Arms Factory]] :: The Enfield works that tooled the Czech design for British soldiers. :: place
[[.303 British]] :: The cartridge British riflemen already carried, now fed to a machine gun. :: thing
[[7.92×57mm Mauser]] :: The German cartridge the original Czech gun was built to fire. :: thing
[[Quick-change barrel]] :: A gunner could swap a red-hot barrel in seconds and keep firing. :: mechanism
[[Cyclic rate]] :: Why a machine gun's speed never changes, however hard you pull the trigger. :: concept
[[Universal Carrier]] :: A tracked vehicle soldiers often called simply the Bren carrier. :: thing
[[Dunkirk evacuation]] :: The 1940 rescue that saved the men but abandoned their heavy kit. :: event
[[Lithgow Small Arms Factory]] :: An Australian arms works that also turned out Brens for Australian soldiers. :: place
---
The army that had fought with the Lewis wanted something lighter, steadier and easier to keep firing. The answer came from Czechoslovakia. The design came from the [[Zbrojovka Brno]] arms works, and in the 1930s Britain bought it and had the [[Royal Small Arms Factory]] at Enfield tool it for British production. The name keeps both halves: BRno and ENfield.

::: timeline
1926 :: Czechoslovakia adopts the ZB vz. 26, the gun behind the Bren.
1930s :: Britain buys the design and sets up production at Enfield.
1939 :: The British Expeditionary Force crosses to France with Brens.
1940 :: The Dunkirk evacuation leaves guns and vehicles on French beaches.
1950s :: Commonwealth troops fight in Korea with Brens.
:::

^ Brno and Enfield lie about 1,200 km apart as the crow flies, a distance the one-word name Bren hides completely.

## A Czech design, a British name

The [[ZB vz. 26]] had entered Czechoslovak service in 1926 with a 20-round magazine and the [[7.92×57mm Mauser]] cartridge. The British version took a 30-round curved box and the [[.303 British]], the same round the Short Magazine Lee-Enfield fired. That let a section's riflemen and its gun share one ammunition supply.

^ Where the [[Lewis gun]] carried a 47-round pan on top, the Bren's curved box held about two-thirds as many rounds.

The design's story darkened in 1939. After Germany took over the Czech lands, the [[Brno]] works kept making the gun, this time for the German army.

## Box, barrel and rate of fire

Like the Lewis, the Bren ran on gas bled from its barrel, but it answered the heat problem differently. The Lewis cooled its barrel inside a shroud of radiating fins. The Bren's barrel was made to come out: a gunner lifted it by the carrying handle and slid in a cooler spare. That [[Quick-change barrel]] let a crew keep firing while the hot one cooled. A hot barrel shoots less true, so the spare was part of the gun, not an accessory. The crew was two men, the gunner and an assistant who carried the spare magazines.

The pace came from the mechanism, not the finger. The Bren's [[Cyclic rate]] is about 500 rounds a minute, roughly eight a second, so a full 30-round box is empty in under four seconds. A gunner firing from the folding bipod still had to lead a moving target, the lesson Lewis crews had learned against aircraft.

## Carried into the war

The British Expeditionary Force crossed to France in 1939 with Brens in its infantry sections. In late May 1940 the [[Dunkirk evacuation]] brought the men home but left most of their heavy equipment behind, and the Wehrmacht later put many captured Brens into its own service.

Much of the time the gun rode in the [[Universal Carrier]], a small tracked vehicle that soldiers often called the Bren carrier.

Brens were built well beyond Britain. The [[Lithgow Small Arms Factory]] in New South Wales turned them out for Australian troops, who had fought with Lewis guns a generation earlier. A decade on, Commonwealth soldiers were still fighting with Brens in Korea, and after 1945 the gun carried the British designation L4.
===
- [[Bren gun variants]] :: Picks up the story after 1945, when the same gun became the L4 and kept serving. :: thing
- [[Bren gun magazine]] :: A curved 30-round box on top that gave the gun its silhouette. :: thing
- [[Sten gun]] :: Britain's cheap wartime gun, stamped from steel tube and made by the million. :: thing
- [[Boys anti-tank rifle]] :: A British shoulder rifle built to stop tanks, and quickly outgrown by them. :: thing
- [[Villa Tugendhat]] :: Brno's 1930 glass villa, built the same years the gun was being perfected. :: work
- [[Metronome]] :: The Bren's fixed 500-a-minute beat is a metronome's job, in steel. :: thing
???
Why did Britain choose a Czech design over its own guns?
What did the British change when they rebuilt the Czech gun?
Did the Germans really fire captured Brens against British troops?
`,
  },
  {
    title: "Steam explosion",
    source: "Claude Haiku 5.5 stand-in, prompt 2026-10-13; converted to v3 by script",
    text: `# Steam explosion :: phenomenon
> Deck: Drop molten metal into water and the water can flash to steam in milliseconds, shattering the melt and sending a shockwave outward.
!!!
Expansion :: About 1,700-fold at sea level
Speed :: Often within milliseconds
Trigger :: Film collapse, pressure pulse, or mixing
+++
[[Superheated liquid]] :: Water can sit far above its boiling point, storing energy like a spring. :: concept
[[Phreatic eruption]] :: Steam alone can blast a crater without any fresh magma erupting. :: phenomenon
[[Mount Ontake]] :: A steam eruption caught climbers on its slopes, killing 63, with little warning. :: place
[[Whakaari]] :: A volcano tourists could walk onto, until steam erupted in 2019. :: place
[[Keanakākoʻi crater]] :: Hawaiian oral history ties a deadly blast here to a warrior army. :: place
[[SL-1 reactor]] :: An Idaho test reactor destroyed itself when its cooling water flashed to steam. :: event
[[Chernobyl disaster]] :: Its first blast is widely attributed to a steam explosion inside the core. :: event
[[Fuel-coolant interaction]] :: Molten reactor fuel meeting water can shatter itself into a blast. :: mechanism
[[Rapid phase transition]] :: Spilled liquefied natural gas on seawater can flash to vapour with a blast. :: phenomenon
[[Kraft recovery boiler]] :: Pulp-mill furnaces can explode when water leaks into their molten floor. :: thing
[[Slag granulation]] :: Dumping molten slag into water yields glassy grains that make concrete last longer. :: technique
[[Popcorn]] :: Each kernel is a sealed pressure vessel that bursts at roughly 135 psi. :: thing
[[Masonite]] :: Steam pressure, then a sudden release, pulled wood apart into board fibres. :: thing
---
Thin layers have already done strange work on your path: a film of meltwater may be what lets a skate glide on ice, and a cushion of steam holds a drop above a pan. A steam explosion is what happens when a liquid meets something far hotter than its boiling point and flashes to vapour faster than the vapour can escape, turning its energy into pressure. Pure, still water can stay liquid well past 100°C because bubbles need somewhere to start, and water held in that state is [[superheated water|Superheated liquid]].

::: timeline
1920s :: William Mason's steam-blast process turns wood into fibreboard.
1961 :: SL-1 reactor's cooling water flashes to steam; three men die.
1986 :: Chernobyl Reactor 4's first blast, widely attributed to steam.
2014 :: Mount Ontake's steam eruption kills 63 people on its slopes.
2019 :: Whakaari's steam eruption kills 22 people, most of them visitors.
:::

## How the cushion gives way

When molten metal meets water, a film of vapour forms between them and keeps the two apart for a while. When something breaks that film, such as a pressure pulse or water mixed into the melt, cold liquid touches hot metal directly. Nuclear engineers call the general case [[Fuel-coolant interaction]], where molten reactor fuel meets its coolant.
^ The cushion you met in [[Leidenfrost effect]] is the first barrier, and a steam explosion follows when it breaks.

Breaking the melt into fragments makes the blast fast. Heat passes into the water in milliseconds, so the water flashes to steam all at once, and steam needs far more room than water does.
^ A litre of water boiled at sea level makes roughly 1,700 litres of steam, all demanding room at once.

## Accidents and industry

Some of the best-documented accidents involve reactors. In January 1961 an experimental Idaho reactor, [[SL-1|SL-1 reactor]], suffered a power excursion; its cooling water flashed to steam, the blast wrecked the core, and three men died. The first blast at [[Chernobyl disaster|Chernobyl]]'s Reactor 4 in April 1986 is widely attributed to a steam explosion in the core, though its sequence is still argued over.

Kraft pulp mills burn spent cooking liquor in a [[Kraft recovery boiler]], where molten smelt collects on the floor, and water that leaks into it can blow the furnace open. Spilled liquefied natural gas can trigger a [[Rapid phase transition]] on seawater. Steelworks use controlled contact on purpose: in [[Slag granulation]], water jets turn blast-furnace slag into glassy grains that make concrete last longer.
^ LNG boils near -162°C, so a spill onto seawater starts with a temperature gap of 160 degrees or more.

## Volcanoes that flash

A [[Phreatic eruption]], named for the Greek word for well, contains no fresh magma. Groundwater or a hydrothermal system is heated by hot rock below, flashes to steam, and blasts through the rock above. On 27 September 2014 one such eruption at [[Mount Ontake]] in Japan killed 63 people on its slopes. On 9 December 2019 a steam eruption on [[Whakaari]], New Zealand's White Island, killed 22 people, most of them visitors.

Hawaiian oral history describes a blast in [[Keanakākoʻi crater]], traditionally dated to 1790, that killed a band of warriors. Whether steam caused it, and how many died, is still debated.

## The useful version

Each [[Popcorn]] kernel is a sealed pressure vessel: its moisture turns to steam until the hull gives way at roughly 135 psi, near 180°C. In the 1920s William Mason used a comparable blast to tear wood into fibres, and the board that followed carried the name [[Masonite]].

The difference between a useful blast and a catastrophe is speed and escape. Control the contact and let the vapour leave, and you get glass grains, puffed grain or board. Let fragments meet hot liquid in a rush, with nowhere to go, and the same water becomes a shockwave.
===
- [[Homogeneous nucleation]] :: It explains how pure water overheats, and why any speck of impurity ends that wait. :: mechanism
- [[Critical point]] :: Above 374°C, water no longer has a boundary between liquid and gas. :: concept
- [[Boiling liquid expanding vapour explosion]] :: A pressurised tank in a fire can flash its contents into a fireball. :: phenomenon
- [[Steam hammer]] :: Condensing steam can slam a pipe's water like a hammer, rupturing it. :: phenomenon
- [[Bombardier beetle]] :: A beetle's chemistry heats its chamber until it fires boiling spray. :: creature
- [[Tunguska event]] :: A 1908 Siberian airburst flattened forest, yet left no crater. :: mystery
???
Can water really stay liquid past its boiling point?
Do steam explosions need confinement to do real damage?
Why does water in hot oil spit so violently?
`,
  },
  {
    title: "popcorn",
    source: "Claude Haiku 5.5 stand-in, prompt 2026-10-14; converted to v3 by script",
    text: `# Popcorn :: phenomenon
> Every kernel is a sealed pressure vessel that bursts at about 135 psi, and the snack is the aftermath.
!!!
Botanical name :: Zea mays everta
Moisture at popping :: 13.5 to 14 percent
Burst pressure :: about 135 psi
+++
[[Starch gelatinization]] :: Wet, hot starch granules swell until their crystal order collapses into paste. :: mechanism
[[Pericarp]] :: Botanically a fruit wall, this tough hull keeps the pressure building. :: thing
[[Old maid kernel]] :: Unpopped stragglers often lost their steam through a hull crack before pressure peaked. :: thing
[[Cretors popper]] :: The 1885 steam-powered machine that turned popping into a vendor's trade. :: thing
[[Gun puffing]] :: A sealed steel chamber, a sudden release, and grain becomes breakfast cereal. :: technique
[[Mushroom popcorn]] :: Genetics picks the shape, round mushrooms for coatings or ragged butterflies for butter. :: thing
[[Nixtamalization]] :: Lime-soaked maize releases niacin that raw grain keeps unavailable to the body. :: technique
[[Cracker Jack]] :: Caramel popcorn sold in a sealed box with a toy hidden inside it. :: thing
[[Diacetyl]] :: A four-carbon molecule with two ketone groups that tastes unmistakably of butter. :: thing
[[Popcorn lung]] :: A lung disease named for the factory workers who breathed in butter fumes. :: phenomenon

---
Popcorn is Zea mays everta, a variety of maize selected for one trick. Flick water into a hot skillet and it skates on a cushion of its own steam, the Leidenfrost effect from earlier. A kernel never gets to skate. Its water is sealed inside a hard, glassy starch core wrapped in a tough hull, and the seal holds right through the heat.

::: timeline
1885 :: Charles Cretors builds a steam-powered popcorn machine.
1912 :: Cracker Jack starts packing a toy prize in every box.
2000s :: Workers at a Missouri microwave-popcorn plant develop severe, irreversible airway damage.
:::

## A hull that holds 135 psi
Kernels pop best at about 13.5 to 14 percent moisture. Drier ones have too little water to build pressure, and the starch matters just as much. The hard endosperm keeps steam from leaking out, which is why soft, floury corn does not pop. As the kernel heats, its water stays liquid well past 100 °C. By about 180 °C the pressure inside reaches roughly 135 psi, and the [[Pericarp]], the hull itself, tears at its weakest point.
^ At 135 psi, a kernel's hull holds roughly four times the pressure of a car tyre.

## Starch that turns to foam
At those temperatures the starch changes character. Its granules swell and lose their crystalline order, a change called [[Starch gelatinization]], so the endosperm stops behaving like a solid and becomes a viscous melt. When the hull splits, the pressure collapses, the trapped water flashes to steam, and that steam blows the melt outward into foam. The foam sets as it cools into the familiar white puff, and a popped kernel can reach dozens of times its original volume. The audible pop comes mainly from the hull splitting.
^ Sealed water, a containing shell and a sudden flash to steam: the same logic as [[Steam explosion]], shrunk to grain size.

Not every kernel gets there. The [[old maids|Old maid kernel]] left in the bottom of the bowl usually lost their steam through a hull crack before pressure peaked, or started too dry to build any at all.

Industry borrowed the same burst. [[Gun puffing]] seals grain in a steel chamber under heat and pressure, then releases it, and the sudden expansion makes puffed rice and wheat cereals.

## Shapes, carts and caramel
Shape is largely genetics. [[Mushroom popcorn]] pops into dense, round pieces that hold coatings well, while the ragged butterfly types catch melted butter and salt in their wings. In 1885 Charles Cretors built a [[steam-powered popper|Cretors popper]], which turned popping from a kitchen chore into a vendor's trade. Sweet versions followed, and [[Cracker Jack]] began packing a toy in every box in 1912.

Popcorn predates all of this. Dry caves in New Mexico and Peru have yielded popcorn several thousand years old. Mesoamerican cooks took a different tack with the same hull: [[Nixtamalization]] soaks maize in lime, loosening the pericarp so it rubs off, and releases niacin that raw grain keeps unavailable to the body.

## The butter that hurt lungs
The buttery smell of microwave popcorn comes from [[Diacetyl]], a compound that gives real butter its taste. In the early 2000s, workers at a microwave-popcorn plant in Jasper, Missouri, were diagnosed with severe, irreversible damage to their smallest airways, a condition that came to be called [[Popcorn lung]]. Investigators traced it to vapour from the flavouring, and many manufacturers later replaced the chemical.
^ Eating microwave popcorn has not been shown to cause the disease; the exposure was airborne, at work.

===
- [[Bronchiolitis obliterans]] :: It is the disease the story has been circling, and it explains why the damage cannot reverse. :: phenomenon
- [[Zea mays everta]] :: Its Latin name means 'turned outward', describing the pop itself. :: thing
- [[Amylopectin]] :: The branched starch molecule that gives cooked starch its thick, sticky body. :: concept
- [[Jiffy Pop]] :: A foil pan that balloons into a dome as kernels pop beneath it. :: thing
- [[Pop Rocks]] :: Sugar candy with carbon dioxide sealed inside, released as saliva dissolves it. :: thing
- [[Thomae's function]] :: Nicknamed the popcorn function, it is discontinuous at every rational number. :: concept

???
Does eating microwave popcorn actually harm the lungs?
Why do a few kernels refuse to pop at all?
Would popcorn still pop in a vacuum?
`,
  },
  {
    title: "Tulip breaking virus",
    source: "Claude Haiku 5.5 stand-in, prompt 2026-10-14; converted to v3 by script",
    text: `# Tulip breaking virus :: concept
> Growers never saw the virus behind their stripes, but its first clue slipped through a filter built to stop bacteria.
!!!
Genus :: Potyvirus, largest of the plant viruses
Carrier :: Green peach aphid
Genome :: One strand of RNA
+++
[[Green peach aphid]] :: Picks up a virus while probing, then passes it to the next leaf. :: creature
[[Stylet-borne transmission]] :: The virus rides on the aphid's mouthparts, not inside its body. :: mechanism
[[Potyvirus]] :: The largest genus of plant viruses, and the one behind the stripes. :: thing
[[Anthocyanin]] :: The pigment behind red and purple flowers, and the one the virus disrupts. :: concept
[[Roguing]] :: Pull any plant showing stripes before the aphids spread the virus further. :: technique
[[Chamberland filter]] :: A porcelain candle meant to stop bacteria, which the tobacco agent slipped through. :: thing
[[Dmitri Ivanovsky]] :: A Russian botanist whose filter test hinted at something smaller than bacteria. :: person
[[Martinus Beijerinck]] :: The Delft microbiologist who called the tobacco agent a living fluid. :: person
[[Tobacco mosaic virus]] :: The first virus anyone crystallised, a mottling disease of tobacco. :: thing
[[Potato virus Y]] :: The aphid that spreads the tulip virus also spreads potato virus Y. :: thing
[[Bollenstreek]] :: The Dutch bulb belt where growers learned to keep their fields clean. :: place
---
Nobody in the 1630s could see the virus behind a striped petal, and for centuries afterwards nobody could name it. The first clue to such a virus came from tobacco, not tulips. In 1892 the Russian botanist [[Dmitri Ivanovsky]] squeezed sap from diseased tobacco leaves and pushed it through a porcelain candle, a [[Chamberland filter]] built to hold back bacteria. The liquid that came through still made healthy plants sick. Ivanovsky himself leaned towards a toxin rather than a living germ.

::: timeline
1892 :: Ivanovsky's filtered sap still infects healthy tobacco.
1898 :: Beijerinck calls the agent a "living fluid" contagion.
1935 :: Wendell Stanley crystallises tobacco mosaic virus, a first for any virus.
:::

## A living fluid

Six years later, the Delft microbiologist [[Martinus Beijerinck]] ran the same kind of filter test and went further. The agent passed through the filter, would not grow on a nutrient dish, and multiplied inside the plant, so he called it a "contagium vivum fluidum", a living liquid contagion. The tobacco disease was later traced to [[Tobacco mosaic virus]], and in 1935 the biochemist Wendell Stanley crystallised it, a first for any virus.

## The courier on the leaf

The usual carrier is the [[Green peach aphid]] (Myzus persicae), a pale, soft-bodied insect that feeds by pushing a fine stylet into plant tissue. It does not carry the virus inside its gut. The virus clings to the tip of the stylet, so one short probe can pick it up and the next probe, on the next plant, can drop it off. Biologists call this [[Stylet-borne transmission]], and it is fast: a probe lasting only seconds can be enough. The tulip virus is a [[Potyvirus]], the largest genus of plant viruses, and its particles are flexible threads of protein wrapped around a single strand of RNA. The same aphid also spreads [[Potato virus Y]] from plant to plant, and that virus ranks among the most damaging potato diseases.
^ No lens of the 1600s could have shown the virus: a potyvirus particle is a thread thousands of times thinner than a hair.

## Why a stripe is a sick bulb

A petal's colour comes largely from [[Anthocyanin]], the pigment behind red and purple flowers. The leading account is that the virus disrupts pigment production in patches of petal cells, so the pale ground colour shows through as streaks. The exact route is not fully worked out, so treat it as the best current explanation.

The virus lives in the bulb and travels through its offsets far more reliably than through seed. That is why breeders could not simply sow stripes: a striped flower did not reliably give striped children, and a seedling could take five to seven years to bloom at all. Infected bulbs also tend to grow smaller and multiply more slowly, so a striped line was always a thin line.
^ Part of the scarcity behind [[Tulip mania]] was biological: the virus tended to slow the striped bulbs' own multiplication.

## Pulling the prettiest plants

Once the virus was understood, the fix was unglamorous. Growers learned to rogue their fields: walk the rows, pull out every plant showing streaks, and plant only from clean stock. The practice, called [[Roguing]], rests on a simple logic: the most striking plant in a bed is the one most likely to carry the virus. In the [[Bollenstreek]], the bulb belt around Lisse and Hillegom, the stripe went from prize to problem. Some striped varieties still survive, mainly in collections, kept on purpose.
===
- [[Tobacco mosaic virus]] :: It is the disease behind the 1892 filter test, and the first virus ever crystallised. :: thing
- [[Aphid stylet]] :: A mouthpart that tests plant cells, one probe at a time. :: thing
- [[Bulb offset]] :: Daughter bulbs that carry the stripe forward, year after year, in the soil. :: thing
- [[Bulb forcing]] :: A cold-room trick that coaxes tulips into bloom in midwinter. :: technique
- [[Tulip fire]] :: A fungal blight that scorches tulip leaves and buds, unlike any virus. :: phenomenon
- [[Dutch elm disease]] :: Elm bark beetles carry its fungus between trees, much as aphids carry viruses. :: phenomenon
???
Can a virus change a flower's colour without killing the plant?
How can a grower spot an infected bulb before it flowers?
Why did commercial growers stop selling the striped lines?
`,
  },
  {
    title: "Tobacco mosaic virus",
    source: "Claude Haiku 5.5 stand-in, prompt 2026-10-13; converted to v3 by script",
    text: `# Tobacco mosaic virus :: thing
> Deck: A botanist's filter test in 1892 led to a virus crystallised, photographed and rebuilt from its parts.
!!!
First sap transfer :: 1886, Netherlands
Particle :: rod about 300 nanometres long
Genome :: RNA, about 6,400 bases
+++
[[Chamberland filter]] :: Porcelain filter built to trap bacteria, which failed to stop this agent. :: thing
[[Dmitri Ivanovsky]] :: Botanist whose filtered sap stayed infectious, leaving him guessing the culprit. :: person
[[Martinus Beijerinck]] :: Named the unseen agent a contagious living fluid, then showed it multiplied. :: person
[[Wendell Stanley]] :: Crystallised the agent in 1935; the crystals still infected healthy plants. :: person
[[Electron microscope]] :: Produced the first photographs of these rods, in 1939. :: thing
[[X-ray crystallography]] :: Turned the virus's crystals into X-ray patterns in 1941. :: technique
[[Virus reconstitution]] :: Split a virus into RNA and protein; rebuilt, it still infected plants. :: technique
[[Virus self-assembly]] :: Protein pieces coil around RNA unaided, forming a hollow, ordered rod. :: mechanism
[[Hypersensitive response]] :: Plants kill their own cells to wall the virus in. :: mechanism
[[Green peach aphid]] :: Carries more than a hundred plant viruses, yet this one never needed it. :: creature
[[Viroid]] :: Infectious RNA with no protein coat at all, found decades later. :: thing
[[Nanowire]] :: Virus rods from tobacco now serve as templates for nanoscale wires. :: thing
[[Bacteriophage]] :: Viruses that hunt bacteria, spotted just a few decades after these plant agents. :: thing
---
In 1892 a Russian botanist, [[Dmitri Ivanovsky]], ground diseased tobacco leaves and squeezed out the sap. He forced the juice through a [[Chamberland filter]], a porcelain candle built to strain bacteria from liquids, then rubbed it onto healthy plants. The leaves mottled anyway. Ivanovsky guessed at a poison made by bacteria, or bacteria too small to catch, and his filter could not settle which. Like the tulip's stripes, the cause was real and unseen.

::: timeline
1886 :: Adolf Mayer spreads sick sap to healthy plants; no germ appears.
1892 :: Ivanovsky's sap passes a bacteria-blocking filter and still infects.
1898 :: Beijerinck names the agent contagium vivum fluidum, "contagious living fluid."
1935 :: Wendell Stanley crystallises the agent; dissolved crystals still infect plants.
1939 :: Electron microscope pictures show the rods themselves, about 300 nanometres long.
1955 :: Fraenkel-Conrat splits the virus into RNA and protein, then rebuilds it.
:::

^ A rod of this virus is about 300 nanometres long; a typical E. coli cell is roughly seven times longer.

## The disease nobody could catch

Nearly 250 years after the Dutch bulb market collapsed, Adolf Mayer was running experiments at Wageningen in the Netherlands. He rubbed juice from sick tobacco onto healthy plants and watched the mottling spread. His microscope showed no germ he could name. The tulip's agent hitched rides on insects, and the [[Green peach aphid|green peach aphid]] alone carries more than a hundred plant viruses. This one needed no such ride: hands, tools and a damp cloth were enough.

^ Same puzzle as the tulips: no grower ever saw the agent behind [[Tulip breaking virus]], and Mayer never saw his either.

Some tobacco varieties fought back. Carrying a resistance gene, they answer the virus with [[programmed cell death|Hypersensitive response]]: cells at each entry point die, leaving brown spots that wall the infection in.

## A fluid that was alive

In 1898 [[Martinus Beijerinck]] took the problem to Delft, back in the Netherlands, and went further. The agent multiplied inside living plants and spread through a jelly of agar as if it were a liquid. He never saw it. He named it contagium vivum fluidum, a "contagious living fluid".

^ Even the best light microscopes of 1898 could not resolve this agent; its 18-nanometre width lay far below light's limit.

## A crystal that still sickened

Nearly four decades later, [[Wendell Stanley]] ground infected leaves and coaxed the agent into crystals. A salt crystal does not make a plant sick. Stanley's did: dissolved in water and rubbed onto healthy tobacco, it brought the mosaic back. His 1935 report helped earn him a share of the 1946 Nobel Prize in Chemistry.

In 1939 German researchers used an [[Electron microscope]] to photograph the rods themselves, about 300 nanometres long. Two years later, [[X-ray crystallography|X-ray diffraction]] of the crystals revealed a precise, repeating internal order.

## Taken apart and rebuilt

Twenty years after Stanley's crystals, Heinz Fraenkel-Conrat and Robley Williams split the virus into RNA and protein, then put the two back together. The [[Virus reconstitution|rebuilt particles]] still infected tobacco. Later mixing experiments showed the RNA, not the protein, decided what the offspring looked like.

The rods also build themselves. The protein pieces coil around the RNA on their own, forming a hollow, ordered rod of about 2,130 identical parts. The [[Virus self-assembly|self-assembly]] needs no blueprint beyond the RNA itself.

Materials scientists now use virus rods as [[Nanowire|templates for nanoscale metal wires]], and a [[Viroid|viroid]] shows that bare RNA, with no protein coat at all, can infect a plant. Around 1915, [[Bacteriophage|bacteria-eating viruses]] were identified too, a sign that these filterable agents came in many kinds.
===
- [[Virus reconstitution]] :: It finishes the story: the parts come apart, rebuild, and reveal which half holds the instructions. :: technique
- [[Movement protein]] :: Tubes the virus builds through plant-cell holes to hop across. :: mechanism
- [[Local lesion assay]] :: Dead leaf spots became a counting tool for infectious virus. :: technique
- [[Prion]] :: Infectious proteins with no genes at all, made famous by mad cow disease. :: thing
- [[Potato virus Y]] :: Seed growers test for it, since one infected tuber taints a crop. :: thing
- [[Antikythera mechanism]] :: A corroded bronze gadget that predicted eclipses, pulled from a shipwreck. :: thing
???
What exactly is inside one of these rods?
How do plants defend themselves against viruses without antibodies?
Can tobacco virus rods really build tiny metal wires?
`,
  },
  {
    title: "Tobacco mosaic virus and Tulip mania",
    source: "Claude Haiku 5.5 stand-in, prompt 2026-10-13; converted to v3 by script",
    text: `# Invisible Stripes :: concept
> Deck: Dutch fortunes once rode on stripes caused by an infection, and the first virus was found by filtering tobacco sap.
!!!
Market crash :: February 1637, Haarlem
Broken tulips :: propagated by offsets, not seed
Filter test :: 1892, Dmitri Ivanovsky
+++
[[Bulb offsets]] :: Tulips multiply by daughter bulbs, so a rare stripe spread slowly. :: mechanism
[[Semper Augustus]] :: The most coveted broken tulip, whose flames were an infection. :: thing
[[Windhandel]] :: Dutch traders sold bulbs still in the ground, trading contracts for wind. :: mechanism
[[Haarlem]] :: Dutch town whose February 1637 auction is blamed for the crash. :: place
[[Extraordinary Popular Delusions and the Madness of Crowds]] :: Mackay's 1841 book turned the 1637 crash into a lasting legend. :: work
[[Wageningen]] :: Dutch agricultural research station where sick tobacco sap was rubbed onto healthy leaves. :: place
[[Dmitri Ivanovsky]] :: A botanist's filtered sap still made healthy tobacco sick. :: person
[[Chamberland filter]] :: A porcelain candle fine enough to stop bacteria, yet not the disease. :: thing
[[Martinus Beijerinck]] :: The Delft microbiologist who showed the agent multiplied inside the plant. :: person
[[Contagium vivum fluidum]] :: Beijerinck's 1898 name for an agent that behaved like a living liquid. :: concept
[[Wendell Stanley]] :: He crystallised the virus, and the crystals still infected healthy plants. :: person
[[Electron microscope]] :: An instrument that resolved virus rods a light microscope could never show. :: technique
[[Viral reconstitution]] :: Protein and RNA, separated and mixed again, still infected a tobacco leaf. :: technique
[[Green peach aphid]] :: A tiny sap-sucker that spreads over a hundred plant viruses. :: creature
---
The idea running through your path took centuries to arrive: a disease can spread through something too small to see and too fine to filter out. It took a Dutch market, a botanist's porcelain candle and a chemist's crystals, and the prized flower at the start was sick all along.

::: timeline
1637 :: Haarlem bulb auction finds its buyers gone; prices collapse
1892 :: Ivanovsky's filtered sap still infects healthy tobacco plants
1898 :: Beijerinck names the agent a contagious living fluid
1935 :: Wendell Stanley crystallises the agent; crystals stay infectious
1939 :: Electron microscope photographs the rod-shaped particles
1955 :: Fraenkel-Conrat rebuilds active virus from protein and RNA
:::

## Stripes that would not breed true

In the 1630s, collectors paid for broken tulips without knowing why they were broken. Seedlings from a striped parent usually came up plain, so growers depended on [[daughter bulbs|Bulb offsets]], and a weakened broken bulb made only a few. The most coveted of them, [[Semper Augustus]], was rarity built into a bulb.
^ The name probably comes from the Persian word for turban, and the flower reached Europe from Ottoman gardens.

Traders did not wait for bulbs to be lifted. They sold contracts for bulbs still in the ground, a practice called [[wind trade|Windhandel]]. In early February 1637, a sale at [[Haarlem]] found its buyers gone, and prices collapsed.

The legend came later. The Scottish journalist Charles Mackay retold it in 1841 in [[Extraordinary Popular Delusions and the Madness of Crowds]], and his picture of a nation gone mad became the lasting image. Historians such as Anne Goldgar argue the damage was far narrower.

## Sap that got through

In the 1880s, the mottled disease of tobacco worried growers. At the agricultural station in [[Wageningen]], the German chemist Adolf Mayer rubbed sick leaf juice onto healthy plants and watched the mottling spread. He was sure a bacterium was to blame and never found one.

In 1892 the Russian botanist [[Dmitri Ivanovsky]] tried a sharper test. He forced the sick juice through a [[porcelain filter|Chamberland filter]], fine enough to stop bacteria. The juice came out clear, and it still made healthy tobacco sick. Whatever was spreading it had slipped through.

Eight years later, at Delft, the Dutch microbiologist [[Martinus Beijerinck]] showed the agent multiplied inside the plant: a drop of infected juice, diluted again and again, still infected the next plant. Unable to grow it on any culture medium, he named it a [[contagious living fluid|Contagium vivum fluidum]].
^ Some colleagues read the agent as a poison or an enzyme, and the argument over whether it was alive ran for decades.

## Seeing the invisible

In 1935 [[Wendell Stanley]] crystallised the agent from infected leaves, and the crystals were still infectious. A crystal is chemistry, not life, so Stanley's agent looked like a protein that could still infect. Light microscopes could not show its particles at all.

In 1939 a Berlin team turned an [[electron microscope|Electron microscope]] on the virus and photographed its rods, about 300 nanometres long. Later X-ray work and chemistry revealed the build: a helix of about 2,130 identical protein copies around one strand of RNA, roughly 6,400 bases long. The particles survive drying and move on hands and tools, one reason the disease spread so easily through tobacco fields.

In 1955 Heinz Fraenkel-Conrat and Robley Williams [[rebuilt the virus from its parts|Viral reconstitution]]: they split it into protein and RNA, mixed them again, and got active rods that infected tobacco. The virus, it turned out, was a message wrapped in protein.

## Back to the stripe

Once a virus was understood as genetic material in a protein coat, the tulip stripe made sense as an infection with a travel plan. Tulip breaking is now linked to a potyvirus, and its carriers include the [[green peach aphid|Green peach aphid]], which passes the virus from plant to plant while it feeds.
^ The aphid from [[Tulip breaking virus]] was visible all along, which the virus never was.

The chain closes there. The virus weakened the bulb, the weak bulb made few offsets, and the scarce offsets were what buyers wanted to own. Nobody in 1637 could see the cause, and nobody needed to see it to set a price.
===
- [[Bacteriophage]] :: Once viruses were a category, scientists found ones that eat bacteria within two decades. :: thing
- [[Potyvirus]] :: The largest genus of plant viruses, most of them spread by aphids. :: thing
- [[Helical capsid]] :: One protein copied along a spiral, building a 300-nanometre rod. :: concept
- [[Dutch auction]] :: A price that falls until someone buys, still used for flowers today. :: technique
- [[Wheat stem rust]] :: A fungus that needs a barberry bush to finish its life cycle. :: creature
- [[Tardigrade]] :: Water bears that survived unshielded exposure to space in 2007. :: creature
???
Is a virus alive if it can crystallise like salt?
Do any viruses help their hosts rather than harm them?
Why are broken tulips so rare in shops today?
`,
  },
  {
    title: "Quarter-wave retarder",
    source: "Claude Haiku 5.5 stand-in, prompt 2026-10-13; converted to v3 by script",
    text: `# Quarter-wave retarder :: concept
> A quartz slab 16 micrometres thick turns straight light into a corkscrew, but only at the colour it was cut for.
!!!
Retardance :: a quarter cycle, 90 degrees of phase
Quartz birefringence :: about 0.009 at 589 nm
Zero-order quartz plate :: about 16 micrometres thick
+++
[[Birefringence]] :: Calcite splits one beam into two rays racing at different speeds. :: phenomenon
[[Iceland spar]] :: Clear Icelandic calcite that doubled what was seen through it in 1669. :: thing
[[Fresnel rhomb]] :: Plain glass, no crystal: two internal reflections make a quarter-cycle shift. :: thing
[[Augustin-Jean Fresnel]] :: A road engineer who turned polarization into proof of light's transverse waves. :: person
[[Pancharatnam-Berry phase]] :: A polarization loop that returns home still leaves a measurable phase behind. :: phenomenon
[[Haidinger's brush]] :: Your own macular pigment lets you see polarization as a faint bow-tie. :: phenomenon
[[Chrysina resplendens]] :: This jewel scarab reflects left-handed circular light from its helical shell. :: creature
[[RealD 3D]] :: Tilt your head and linear 3D glasses leak images; circular ones do not. :: technique
[[OLED display]] :: Many OLED phones cancel their reflections with a 45-degree quarter-wave film. :: thing
[[Poincaré sphere]] :: Every polarization is a point; a quarter-wave plate is a quarter turn. :: concept
[[Malus's law]] :: Crossed polarizers go dark until a third filter at 45 degrees comes between. :: concept
[[Cholesteric liquid crystal]] :: A helix of molecules that reflects one handedness and passes the other. :: mechanism
[[Ellipsometry]] :: Thin films reveal their thickness by how they change polarization on reflection. :: technique
[[Circular dichroism]] :: Molecules absorb left and right circular light differently, exposing their handedness. :: phenomenon
---
A quarter-wave retarder is a plate of [[Birefringence|birefringent]] material, one whose refractive index depends on polarization direction, cut so the phase difference between its fast and slow axes is exactly 90 degrees. Launch linear light at 45 degrees to the fast axis, the quicker direction, and it leaves circular; launch circular light and it leaves linear. This is the missing piece of the mantis shrimp's trick. A linear analyzer (a polarizer used as a detector) cannot see spin on its own, so the sense few animals share needs a converter first, and this plate is that converter.

::: timeline
1669 :: Bartholin finds Iceland spar splits light into two rays.
1823 :: Fresnel's rhomb turns linear light into circular using two internal reflections.
1956 :: Pancharatnam shows polarization cycles leave a measurable phase.
1984 :: Berry extends the phase to adiabatic quantum cycles.
2008 :: Stomatopods shown to tell the two circular spins apart.
:::

## Thickness is the whole design

Retardance is 2π·Δn·d/λ, with Δn the birefringence, d the thickness and λ the wavelength, so a zero-order plate (retardance under one full wave) is a quarter wave when d = λ/4Δn. [[Iceland spar]], the clear calcite Bartholin examined in 1669, has Δn near 0.17, which makes its zero-order quarter wave under a micrometre thick and too fragile to handle. Quartz, with Δn near 0.009, needs about 16 micrometres for a zero-order quarter wave, so most working plates are multi-order: a quarter wave plus whole waves, sturdier but far more wavelength-sensitive. A zero-order quarter wave at 589 nm gives roughly 120 degrees at 450 nm. Crossing a 1.25-wave plate with a 1-wave plate, axes at 90 degrees, nets a quarter wave while keeping both thick enough to handle. [[Ellipsometry]] rigs rotate such a retarder to read thin-film thickness from reflected polarization.

^ Wait, really? A quartz plate of ten and a quarter waves is exact at 589 nm, and again near 537 and 653 nm, but not in between.

## Spin becomes a sign

Any beam can be written as four Stokes numbers: intensity, two linear components, and S3, the circular part, whose sign is the handedness. A quarter-wave plate with its fast axis horizontal maps S3 onto the diagonal S2, so each spin leaves as linear light at plus or minus 45 degrees, and a 45-degree analyzer passes one spin at full strength and blocks the other. The edge case is alignment. Launch at 40 degrees, not 45, to the fast axis and the output is an ellipse with axis ratio tan 40°, about 0.84, not a circle. [[Malus's law]], I = I0 cos²θ, governs only linear light; circular light passes one half at every angle, so an analyzer alone sees no spin.

Retarders act as rotations of the [[Poincaré sphere]], the map of all polarization states, where a quarter-wave plate is a quarter turn. A loop of states that returns to its start still carries a [[Pancharatnam-Berry phase]], a geometric phase equal to half the solid angle the loop encloses.

## Spin in screens, eyes and beetles

Many [[OLED display|OLED]] phones cancel their own reflections with a 45-degree quarter-wave film: light reflecting off the metal electrodes returns with its handedness reversed, and the film turns it into the orientation the front polarizer blocks. [[RealD 3D]] cinema sends one handedness to each eye, so tilting your head leaks images through linear glasses but not circular ones.

^ Not a crystal at all: the film is stretched plastic, and pulling aligns its polymer chains into a birefringent sheet.

Your own eye has a faint version of the trick: yellow macular pigment absorbs the two polarizations unequally, which is why [[Haidinger's brush]] shows as a bow-tie against blue sky. [[Circular dichroism]] is the chemists' version: an absorption difference between the two spins that reads molecular handedness.

Nature builds the same selectivity: the jewel scarab [[Chrysina resplendens]] reflects left-handed circular light from a helical cuticle, a [[Cholesteric liquid crystal|cholesteric]]-like stack of layers. Glass reaches the same quarter cycle with no crystal at all: [[Augustin-Jean Fresnel]]'s [[Fresnel rhomb]] uses two total internal reflections at about 54.6 degrees in glass of index 1.51, each adding 45 degrees of relative phase.

^ Back in [[Mantis shrimp vision]], the same arithmetic runs inside the shrimp's photoreceptors, built from stacked layers rather than cut quartz.
===
- [[Pancharatnam-Berry phase]] :: The phase left when a polarization loop closes depends on geometry, not on plate thickness. :: phenomenon
- [[Babinet compensator]] :: Two quartz wedges slide past each other to dial in a continuous retardance. :: thing
- [[Achromatic waveplate]] :: Stacking materials with opposite dispersion keeps a near-quarter cycle across colours. :: technique
- [[Polarized sunglasses]] :: Rotate an LCD phone 90 degrees under polarized shades and it goes black. :: thing
- [[Brewster's angle]] :: At one exact angle, reflection removes one polarization entirely. :: concept
- [[Gravitational-wave polarization]] :: Gravitational waves have two polarizations 45 degrees apart and a spin of two. :: phenomenon
???
Why does one quartz plate fail at other colours?
Can stacked cellophane tape really make a quarter-wave plate?
Do humans have any sense of circular polarization?
`,
  },
  {
    title: "Haidinger's brush",
    source: "Claude Haiku 5.5 stand-in, prompt 2026-10-13; converted to v3 by script",
    text: `# Haidinger's brush :: phenomenon
> Look at blue sky and a yellow bow-tie may hover at your gaze's centre, made by pigment inside your own eye.
!!!
Discovered :: 1844, by Wilhelm Karl von Haidinger
Pigment :: Lutein and zeaxanthin, densest at the fovea
Peak absorption :: Near 460 nm, in the blue
+++
[[Macular pigment]] :: A yellow screen before your cones, absorbing blue more for one polarisation :: thing
[[Henle fibres]] :: Radial nerve fibres that may align the pigment, making the bow-tie possible :: thing
[[Fovea]] :: A pit where the inner retina is shoved aside so light reaches cones :: place
[[Rayleigh scattering]] :: Why sky light is polarised, strongest a right angle from the sun :: mechanism
[[Arago point]] :: A patch of sky where polarisation vanishes, about 20 degrees above the sun :: phenomenon
[[Dorsal rim area]] :: A strip atop a bee's eye that reads sky polarisation directly :: thing
[[Blue field entoptic phenomenon]] :: Stare at bright blue and your white blood cells appear as racing specks :: phenomenon
[[Purkinje tree]] :: Move a light beside your eye; your retinal vessels cast a branching shadow :: phenomenon
[[Maxwell's spot]] :: The same pigment's yellow spot, visible with no polariser at all :: phenomenon
[[Herapathite]] :: A quinine salt whose small crystals polarised light, and led to sheet polarisers :: thing
[[Edwin Land]] :: Turned aligned crystals into sheet polarisers, then instant photography :: person
[[Iceland spar]] :: The 1669 crystal that doubles every image seen through it :: thing
[[Viking sunstone]] :: Did Norse sailors use calcite to find the sun through cloud? :: mystery
[[Circular dichroism]] :: The chemists' cousin that reads a molecule's handedness from absorption :: technique
[[Pleochroism]] :: Iolite, the water sapphire, changes colour as you turn it :: phenomenon

---

Look at a patch of polarised light, such as blue sky away from the sun, and a faint yellow bow-tie can appear at the centre of your gaze. Wilhelm Karl von Haidinger, a mineralogist, described it in 1844, and it is entoptic: the pattern is made inside your eye, not in the sky. The culprit is the [[Macular pigment]], lutein and zeaxanthin packed over the [[Fovea]], which absorbs the two polarisations unequally.

::: timeline
1669 :: Erasmus Bartholin describes Iceland spar splitting every image into two.
1809 :: Arago finds sky's neutral point, 20 degrees above the sun.
1844 :: Haidinger reports the bow-tie he sees in his own eye.
:::

^ Wait, really? Turn a polariser over blue sky and the bow-tie rotates with it, so your eye works as a crude polarimeter.

## A filter that sorts by direction

The mechanism is linear dichroism: absorption that depends on the orientation of the light's electric field. The pigment molecules are thought to line up along the [[Henle fibres]], the radially running axons of foveal cones, so absorption depends on the light's angle to the fibres. The effect is colour-specific, much as the 16-micrometre quartz slab was, and this one peaks near 460 nanometres. The mantis shrimp counts up to 16 receptor types; you get by with three cone types and a pigment that acts like a partial polariser.

Chemists have a sibling, [[Circular dichroism]], which compares left- and right-handed circular light to read molecular handedness. The eye's version uses the linear pair, so it reads orientation rather than spin.

^ Where the mantis shrimp reads the spin of light, your pigment reads only orientation. See [[Mantis shrimp vision]].

## Why blue sky is the right light

Sky light is polarised by [[Rayleigh scattering]]: light bouncing off air molecules is most polarised at right angles to the sun, peaking near three-quarters in clear sky. Close to the sun the pattern breaks down, and the [[Arago point]] is a neutral patch about 20 degrees above it where polarisation vanishes. The brush should therefore be easiest at right angles to the sun. A uniform blue field also shows the pigment without any polariser, as [[Maxwell's spot]], a yellowish patch at the centre of gaze.

## Seeing it, and not seeing it

Haidinger's brush belongs to a family of entoptic effects that show your own eye back to you. Stare at a bright blue field and the [[blue-field effect|Blue field entoptic phenomenon]] lets you watch white blood cells drift through capillaries in front of the photoreceptors. Move a light beside your eye and the [[Purkinje tree]], the shadow of your retinal vessels, branches across the view. The brush is harder to pin down: many people need practice, and the reason for the variation is not fully settled. The fovea's centre has no vessels of its own, so it casts no such shadows.

## Crystals, bees and a disputed sunstone

Haidinger was a mineralogist who studied [[Pleochroism]], the way some crystals change colour as you turn them. A famous double image came from [[Iceland spar]], a calcite crystal Erasmus Bartholin described in 1669. [[Herapathite]], a quinine salt whose crystals were found in 1852 to polarise light, was the working material in the first sheet polarisers of [[Edwin Land]], who went on to co-found Polaroid. Bees skip the pigment: a strip atop the compound eye, the [[Dorsal rim area]], reads the sky's polarisation directly and steers by it. A medieval Icelandic saga mentions a sunstone for finding the sun through cloud. Experiments suggest calcite could do this in twilight or patchy cloud, but whether sailors used it is disputed, so the [[Viking sunstone]] is part legend, part optics experiment.

^ Calcite still makes lab polarisers: Glan prisms split light much as Bartholin's crystal did in 1669.

===
- [[Blue field entoptic phenomenon]] :: The next trick with the same blue light: watching your own white blood cells move. :: phenomenon
- [[Lutein]] :: The same carotenoid that yellows egg yolks, parked in your retina :: thing
- [[Linear dichroism]] :: The physics behind the bow-tie: absorbing one polarisation more than the perpendicular :: concept
- [[Polarised sunglasses]] :: Why glare off water is horizontally polarised, and why your sunglasses block it :: thing
- [[Floaters]] :: Those drifting specks are shadows of debris floating in your vitreous gel :: phenomenon
- [[BICEP2]] :: A 2014 claim of Big Bang gravitational-wave ripples, later blamed on galactic dust :: event
???
How do I see Haidinger's brush myself, without equipment?
Do all eyes carry enough macular pigment to show it?
Which animals detect polarised light directly, without any pigment trick?
`,
  },
  {
    title: "Floaters",
    source: "Claude Haiku 5.5 stand-in, prompt 2026-10-14; converted to v3 by script",
    text: `# Floaters :: phenomenon
> What you see is often your own gel, condensed into shadows that swim whenever you move.
!!!
Gel volume :: About 4 millilitres per eye
Gel makeup :: Roughly 99% water, collagen fibrils, hyaluronan
Latin name :: Muscae volitantes, meaning flying flies
+++
[[Vitreous humour]] :: A gel that is roughly 99% water yet keeps the eyeball round. :: thing
[[Hyaloid artery]] :: A fetal blood vessel runs through the gel, then regresses, leaving a canal. :: thing
[[Hyaluronan]] :: The sugar polymer holding the gel's water is also a cosmetic filler. :: thing
[[Syneresis]] :: Gels squeeze out their own water as their network contracts, like cheese whey. :: concept
[[Posterior vitreous detachment]] :: The gel peels off the retina, and the tug can register as light. :: phenomenon
[[Weiss ring]] :: A ring-shaped floater left at the optic disc when the gel pulls free. :: phenomenon
[[Photopsia]] :: Flashes of light from a tug on the retina, though no light enters. :: phenomenon
[[Synchysis scintillans]] :: Cholesterol crystals that glitter in liquefied gel as the eye moves. :: phenomenon
[[Depth of field]] :: Why a smaller pupil sharpens a floater's shadow on your retina. :: concept
[[Ophthalmoscope]] :: Helmholtz's 1851 device let doctors see the retina of a living eye. :: thing
[[Vitrectomy]] :: Surgeons remove the gel and refill the eye with saline, gas or oil. :: technique
[[Nd:YAG laser vitreolysis]] :: A laser breaks floaters into smaller pieces, with mixed evidence and retinal risk. :: technique
[[Retinal detachment]] :: A tear lets fluid lift the retina off the layer that feeds it. :: phenomenon
---
Haidinger's brush is pigment in the retina; a floater is the reverse: a shadow cast onto the retina from in front of it, by something suspended in the [[Vitreous humour]]. That gel is roughly 99% water, so it is nearly invisible, which is why the few things suspended in it stand out.
^ The foot of [[Haidinger's brush]] called floaters debris, but many are collagen that has clumped.

## What the gel is made of

The vitreous fills about four millilitres. It has no blood supply, so its clarity rests on a sparse network of type II collagen fibrils, the cartilage kind, set in [[Hyaluronan]], a long sugar polymer that binds water. The gel is anchored firmly at the optic disc, where the nerve leaves the eye. Many floaters are that collagen, condensed. Old blood, pigment and inflammatory cells can cast the same shadow.

Before birth, a [[Hyaloid artery]] ran through the same space to feed the developing lens. It regresses and leaves a canal behind.

## Why they swim

A shadow's soft edge grows with pupil diameter and with the floater's distance from the retina, which is the logic of [[Depth of field]]. In bright light a constricted pupil sharpens the shadow; in a dim room a dilated one smears it. The quartz slab you read about was colour-picky, and so is your eye. The lens focuses blue and red at slightly different distances, so one floater can be crisp in one colour and soft in another.
^ A 2 mm pupil blurs a floater's shadow about a third as much as a 6 mm one.

The vitreous is viscoelastic: it both flows and springs back. When the eye rotates, the gel lags, then keeps moving for a moment after the eye stops. The shadow drifts on after your gaze has landed, which is why it darts away when you look straight at it. Uniform fields show floaters best, since a clear sky or white wall gives a faint shadow no texture to hide in.

## When the gel lets go

With age, the collagen network in the gel contracts and squeezes out water, a process called [[Syneresis]], the same expulsion that leaves whey on a cheese curd. Once the gel pulls clear of the retina you have a [[Posterior vitreous detachment]], which comes sooner in longer, short-sighted eyes. The tug can produce [[Photopsia]], flashes of light with no light entering. The ring left on the optic disc's rim is a [[Weiss ring]], a floater with a circular outline.

A sudden shower of new floaters with flashes is a reason to see an eye doctor promptly, because that tug can tear the retina. A tear lets fluid slip beneath the retina and lift it off the layer that feeds it, which is a [[Retinal detachment]] and an emergency.

## Glitter, lasers and surgery

Not every shadow is fibrils. Where the gel has liquefied, [[Synchysis scintillans]] can appear: cholesterol crystals that catch the light and glitter as the eye moves, linked with old bleeding or inflammation. Most floaters need no treatment. When one does, a [[Nd:YAG laser vitreolysis]] session fires short pulses that break it into smaller pieces. The evidence is mixed, and the risks include retinal damage.
^ The laser's pop is a cavitation bubble, the same collapse that erodes ship propellers.

The heavier option is a [[Vitrectomy]], which removes the gel and refills the eye with saline, gas or silicone oil. Surgeons usually reserve it for floaters that badly impair vision. Doctors have looked at the retina through the gel since 1851, when Helmholtz's [[Ophthalmoscope]] made the back of a living eye visible.
===
- [[Posterior vitreous detachment]] :: It explains why floaters arrive with age, and when a sudden flash needs a doctor. :: phenomenon
- [[Asteroid hyalosis]] :: Calcium-soap particles that look like tiny stars floating in the gel. :: phenomenon
- [[Hyalocyte]] :: Macrophage-like cells living in the gel's outer skin, eating debris. :: thing
- [[Presbyopia]] :: Near focus fades for everyone as the lens stiffens, starting in the forties. :: phenomenon
- [[Jellyfish mesoglea]] :: Mostly water, held in shape by a gel much like your vitreous. :: creature
- [[Cavitation]] :: The bubbles that pop floaters obey the physics that pits ship propellers. :: phenomenon
???
Can a laser remove floaters, and does it work?
Why do some people never notice floaters at all?
How do I tell a harmless floater from a warning sign?
`,
  },
  {
    title: "Posterior vitreous detachment",
    source: "Claude Haiku 5.5 stand-in, prompt 2026-10-14; converted to v3 by script",
    text: `# Posterior vitreous detachment :: phenomenon
> The gel behind your eye usually peels off the retina quietly, but the places it refuses to let go can tear it.
!!!
Usual onset :: 50s to 70s
Firmest hold :: vitreous base and disc rim
Symptomatic cases that tear :: a minority
+++
[[Vitreomacular traction]] :: A gel still stuck to the fovea can pull a hole through it. :: mechanism
[[Macular hole]] :: Surgeons close it by peeling a membrane and floating a gas bubble. :: thing
[[Internal limiting membrane]] :: Surgeons stain this basement membrane blue so they can peel it. :: thing
[[Müller cell]] :: Glial cells that span the retina; their feet form the gel's grip. :: thing
[[Vitreous base]] :: The gel's strongest grip is a band fused around the retina's serrated edge. :: thing
[[Lattice degeneration]] :: A thinned oval patch of retina whose edges the gel keeps gripping. :: phenomenon
[[Horseshoe tear]] :: A U-shaped flap that turns into a one-way valve for fluid. :: thing
[[Shafer's sign]] :: Pigment dust drifting in the gel can betray a retinal tear. :: phenomenon
[[Vitreous haemorrhage]] :: A torn vessel can bleed into the gel and cloud the view. :: phenomenon
[[Axial myopia]] :: Long eyes detach their gel earlier, and their retinas tear more often. :: phenomenon
[[Pneumatic retinopexy]] :: A gas bubble presses the tear shut; positioning lasts days. :: technique
[[Hyalocyte]] :: Macrophage-like cells that live in the gel's outer cortex. :: thing
[[Allvar Gullstrand]] :: The Nobel-winning ophthalmologist whose 1911 slit lamp lets doctors look into the gel. :: person
[[Slit lamp]] :: A narrow sheet of light that shows the gel's cortex in layers. :: thing
---
The gel behind those shadows is not loose. Its outer skin, the vitreous cortex, is pinned at several firm sites and free almost everywhere else, and those pins decide where a detachment starts and where it can tear. Posterior vitreous detachment (PVD) is the moment that skin lets go of the retina. It is usually painless, and by about seventy it is the norm.

^ Each eye's gel separates on its own clock, so one eye can detach well before the other.

## Where the gel holds

The firmest grip is at the [[vitreous base|Vitreous base]], a band of gel fused around the retina's serrated front edge, and at the rim of the optic disc, where the nerve exits the eye. Between those anchors the cortex rests on the [[internal limiting membrane|Internal limiting membrane]], the retina's innermost sheet, which is partly built from the flattened tips of [[Müller cell]]s, glia (support cells) that span the retina's full thickness. A detachment is adhesion failing at that cortex-glia boundary, not the gel tearing itself.

## How the peel starts

Shrinkage is not enough by itself. Liquefaction, the gel turning watery, opens a fluid pocket behind the cortex, and that pocket lifts the skin where its anchors are weakest. The separation then travels like a peel, a moving front, and the disc rim is the last hold: when the cortex finally tears free there, it leaves the Weiss ring you met. The cortex also holds [[hyalocytes|Hyalocyte]], macrophage-like cells, so the skin being peeled is living tissue, not inert film.

## Who gets it, and when

Onset clusters in the fifties to seventies, but eye length shifts the clock. In [[axial myopia|Axial myopia]], the globe is stretched long and its gel liquefies sooner, so the cortex lets go early and the retina tears more often. Trauma and some eye operations can bring the date forward. Age predicts the odds, not the date, which is why two people of the same age can sit at very different stages.

## When the peel tears

Most separations end quietly; the dangerous ones pull where the gel refuses to release. A [[lattice degeneration|Lattice degeneration]], a thinned, oval patch of peripheral retina with its edges gripped by gel, is a classic site where the pull succeeds. It can break as a [[Horseshoe tear]], a U-shaped flap that acts as a valve, letting liquid slip beneath and lift the retina. Where the pull drags a vessel, blood enters the gel as [[vitreous haemorrhage|Vitreous haemorrhage]]. Shed pigment can drift into the gel as [[Shafer's sign]], or tobacco dust, which flags a tear in the periphery.

The fovea, a pit barely 1.5 mm across and the centre of sharpest vision, has its own failure mode. If the gel stays tethered there, the pull is [[vitreomacular traction|Vitreomacular traction]], and it can drag the centre into a [[macular hole|Macular hole]]. Surgeons close the hole by removing the gel and peeling the membrane around it, often with a gas bubble to hold the edges.

^ Your [[Haidinger's brush]] came from pigment at this same pit, so the spot that made it is where an incomplete detachment can hold on.

For breaks in the upper retina, [[pneumatic retinopexy|Pneumatic retinopexy]] avoids scleral surgery (on the white outer wall): a gas bubble floats up to press the break shut, and the head position must be held for days.

Doctors read the separation edge with a [[slit lamp|Slit lamp]], a microscope that projects a thin sheet of light, a design by [[Allvar Gullstrand]], the Nobel-winning ophthalmologist, from 1911.

A flash means the retina is being pulled, not necessarily a tear, so watch for change: a new shower of floaters, fresh flashes or a shadow at the edge of vision needs same-day eye care, because a tear caught early is usually sealed before fluid lifts the retina.
===
- [[Horseshoe tear]] :: It is the break that can turn this harmless peel into a detached retina, the natural next question. :: thing
- [[Retrocortical cistern]] :: Liquid collecting behind the cortex is what actually lifts it off. :: thing
- [[Wieger's ligament]] :: A fibrous cord ties the optic disc to the lens's back surface. :: thing
- [[Epiretinal membrane]] :: A cellophane-thin membrane that often wrinkles the fovea after separation. :: phenomenon
- [[Bruch's membrane]] :: The retina's outer basement sheet, which thickens and collects debris with age. :: thing
- [[Griffith's criterion]] :: Like the gel's front: a crack runs when released energy beats surface cost. :: concept
???
Can a retinal tear form without any flashes at all?
How do clinicians decide which tears need sealing?
Why does one eye detach long before the other?
`,
  },
  {
    title: "Müller cell",
    source: "Claude Haiku 5.5 stand-in, prompt 2026-10-14; converted to v3 by script",
    text: `# Müller cell :: thing
> The support cells that give your vitreous gel a grip also work as living optical fibres, steering light onto the cones.
!!!
Spans :: inner limiting membrane to photoreceptor junctions
Cell bodies :: inner nuclear layer, among the neurons
Light guiding :: funnels light down to photoreceptors
+++
[[Stiles-Crawford effect]] :: Pupil-edge light counts for less, blamed on cones' waveguide shape. :: phenomenon
[[Foveal pit]] :: Inner layers are pushed aside so cones see light through glia, not neurons. :: thing
[[Kir4.1 channel]] :: A potassium channel that lets glia soak up what neurons spill. :: mechanism
[[Potassium siphoning]] :: Glia lift potassium from the outer retina and dump it into the gel. :: mechanism
[[Aquaporin-4]] :: A water channel that may decide whether a swollen retina drains. :: thing
[[Retinal lactate shuttle]] :: Photoreceptors burn lactate that glia make from glucose. :: mechanism
[[Glutamate-glutamine cycle]] :: Glia recycle spent neurotransmitter back into raw material for neurons. :: mechanism
[[Reactive gliosis]] :: Injured glia swell, multiply and remodel, sometimes into a scar. :: phenomenon
[[Epiretinal membrane]] :: Glia can grow a cellophane sheet that wrinkles your central vision. :: thing
[[Zebrafish retina regeneration]] :: Damaged zebrafish retinas rebuild lost neurons from their own glia. :: phenomenon
[[Henle fibre layer]] :: Cone axons run sideways here, and the yellow pigment lives in this layer. :: thing
[[Optical coherence tomography]] :: Low-coherence light resolves retinal layers a few micrometres apart. :: technique
[[External limiting membrane]] :: A bright OCT line named for glia-cone junctions, not a membrane. :: thing
---
Müller cells are the retina's radial glia, support cells stretched like spokes between its two surfaces. Their cell bodies sit in the inner nuclear layer, the band between the two synaptic layers, but each cell sends one process to the vitreous face and another to the outer limiting membrane, a row of junctions with the photoreceptors. They are among the last cells born in the developing retina, arriving after the neurons they will support. Light reaching a cone has usually crossed one of their processes first.
^ In [[Posterior vitreous detachment]], the sheet under the gel that casts your floaters is partly Müller tips, so the glia share that grip.

::: timeline
1850s :: Heinrich Müller traces radial fibres spanning the retina's thickness.
1984 :: Retinal glia shown to siphon potassium away from active neurons.
2007 :: Müller cells shown to guide light like living optical fibres.
:::

## Living light pipes

In 2007 a study of isolated retinas showed that Müller cells guide light like optical fibres, because their refractive index, a measure of how strongly a material bends light, is higher than that of the tissue around them. The authors argued this cuts scatter as light crosses the crowded inner layers. Cones already act as waveguides, the basis of the [[Stiles-Crawford effect]], in which light entering at the pupil's rim counts for less than light through its centre. Müller cells sit one step earlier in the path.

The arrangement is most striking in the fovea. There the inner layers are pushed aside to form a [[foveal pit|Foveal pit]], and Müller processes make up much of what light crosses before reaching the cones. Cones at the centre see light that has passed through glia but almost no neurons.
^ The retina at the fovea is only a couple of hundred micrometres thick, yet one Müller cell can span all of it.

## Potassium, fuel and water

Müller cells also run the retina's housekeeping. Their [[Kir4.1 channel]] lets them take up the potassium that active neurons release, and the cells can release it at the vitreal endfoot in a route called [[potassium siphoning|Potassium siphoning]]. The endfeet also carry [[Aquaporin-4]], a water channel thought to help move fluid out of a swollen retina.

Fuel and transmitter are handled in the same cells. They store glycogen and make lactate that photoreceptors burn, a [[retinal lactate shuttle|Retinal lactate shuttle]] that keeps the outer retina fed. They also clear glutamate, turning it into glutamine with an enzyme called glutamine synthetase, and the glutamine returns to neurons in a [[glutamate-glutamine cycle|Glutamate-glutamine cycle]].

## Scar, sheet and regrowth

Injury makes them reactive. Müller cells upregulate GFAP, the filament protein that marks injured glia, then swell and remodel, a response called [[reactive gliosis|Reactive gliosis]] that can slow repair. Sometimes the glia spread across the inner surface as an [[epiretinal membrane|Epiretinal membrane]], a cellophane-thin sheet that wrinkles the centre of vision. Zebrafish are the exception: after damage, their Müller cells divide and regenerate lost neurons, a [[zebrafish retina regeneration|Zebrafish retina regeneration]] that mammals rarely repeat.
^ Epiretinal membranes are often found in eyes that also had a posterior vitreous detachment.

## Where the yellow sits

Heinrich Müller traced these fibres across the retina in the 1850s, and the name stuck. At the fovea their processes cross the [[Henle fibre layer]], the stretch where cone axons run obliquely and the macular pigment sits. That yellow filter is what makes the bow-tie of Haidinger's brush.

On [[optical coherence tomography|Optical coherence tomography]] (OCT) scans, the bright line just outside the photoreceptor nuclei is the [[external limiting membrane|External limiting membrane]], named for the junctions Müller cells make with photoreceptors, not for a membrane in the usual sense.
===
- [[Epiretinal membrane]] :: The glial sheet these cells form on the surface, often after the gel pulls away. :: phenomenon
- [[Glial gap junctions]] :: Connexin channels electrically couple glia, letting a signal travel sideways. :: mechanism
- [[Müller cell endfoot]] :: The vitreous-facing foot is studded with water and potassium channels. :: thing
- [[Rod photoreceptor]] :: A rod can react to one photon; its outer segment does the amplifying. :: thing
- [[Blood-retina barrier]] :: Glial feet wrap retinal capillaries, helping a barrier that diabetes breaks. :: mechanism
- [[Venus flower basket]] :: Light-piping spicules, the same job as Müller fibres, but built from inert silica. :: creature
???
Does light really travel down Müller cells in a living eye?
Why do zebrafish glia regrow neurons that mouse glia rarely make?
What makes Müller cells protect neurons in one injury and scar in another?
`,
  },
  {
    title: "The Great Emu War",
    source: "Claude Haiku 5.5 stand-in, prompt 2026-10-14-v2; converted to v3 by script",
    text: `# The Great Emu War :: event
> In 1932 Australia sent soldiers with machine guns after a flock of emus, and the birds kept running.
+++
[[Lewis gun]] :: thing
[[Deflection shooting]] :: technique
[[Western Australian wheatbelt]] :: place
[[Soldier settlement in Australia]] :: concept
[[Stump-jump plough]] :: thing
[[Rabbit-Proof Fence]] :: thing
[[Myxomatosis]] :: phenomenon
[[Ratite]] :: concept
[[Cassowary]] :: creature
[[Moa]] :: creature
[[Coat of arms of Australia]] :: thing
---
In late 1932 the Australian Army went to war against birds. Farmers in the Campion district of the [[Western Australian wheatbelt]] had asked for help against emus, which were breaking through fences and trampling their crops. The government sent a small force under Major Meredith, armed with [[Lewis gun|Lewis guns]], the light machine guns that Australian troops had used on the Western Front. Newspapers covered the operation as a war, and the name stuck.
::: facts
Scientific name :: Dromaius novaehollandiae
Height :: up to about 1.9 m
Top speed :: about 50 km/h on foot
Flight :: none; its wings are too small
Eggs :: dark green, laid in ground nests
Status :: common, not endangered
:::

## Soldiers on new land
Many of the farmers were returned soldiers who had been given blocks under a [[Soldier settlement in Australia|soldier settlement]] scheme after the First World War. Much of that ground had been scrub until recently, and turning it into wheat paddocks took machinery built for hard ground. Some blocks were poor, and their owners struggled with debt. Grain was the crop, and emus found it an easy meal. With prices low through the Depression, every lost crop hurt.
^ The [[Stump-jump plough]] was an Australian invention, built so its blade could spring over a buried stump and keep going.

Rabbits were the wheatbelt's older pest. Western Australia had built the [[Rabbit-Proof Fence]] to keep them off farmland. Its main line ran for well over a thousand kilometres, and fences alone never settled the matter. Australia's later answer was [[Myxomatosis]], a virus released in 1950 that spread across the continent and killed rabbits in enormous numbers.

## Two guns, one flock
The army's answer was modest: two [[Lewis gun|Lewis guns]] and their crews. The design was American, adopted by the British and their dominions during the First World War, and its pan-shaped magazine sat on top. The guns had been built to hold back infantry, not to chase birds. A running bird is hard to hit, because the gunner has to aim ahead of it, a skill called [[Deflection shooting]]. Every change of course meant starting the aim again.

The operation was called off within weeks, and the army withdrew with little to show for it. How many birds the guns actually killed is uncertain, and the figures in circulation vary widely. The birds were never wiped out, and they still roam much of the state.
::: myth
Myth :: The emus defeated the army in battle.
Actually :: No battle was fought; the birds simply kept out of range.
:::

## The bird and its cousins
The emu is the largest bird native to Australia, and on the open plains it gets around on foot. Its relatives are a strange lot. The [[Cassowary]] lives in the rainforests of north-east Queensland, the extinct [[Moa]] of New Zealand included birds taller than a person, and the emu belongs to the wider group of [[Ratite|ratites]] that have lost the power of flight. Emus eat seeds, shoots and insects, and they swallow stones that grind food in the gizzard. Emus are nomads that follow rain and food across the inland, so a flock turning up at a farm was following the same habit.
^ A male emu sits on the eggs for about eight weeks and eats very little while he does.

Today the emu appears on the [[Coat of arms of Australia]], beside the kangaroo, which is a neat reversal for a bird the army once chased with machine guns.
===
- [[Rabbit-Proof Fence]] :: Western Australia built this wire fence decades before the emus, to protect farmland like theirs. :: thing
- [[Emu migration]] :: Why whole flocks drift across the outback, chasing rain and grass :: phenomenon
- [[Dingo Fence]] :: A wire barrier across the outback, built to keep dingoes off sheep country :: thing
- [[Passenger pigeon]] :: Flocks that darkened the sky, hunted into extinction within a few decades :: creature
- [[Dust Bowl]] :: Depression-era wheat farmers who ploughed up grassland, then watched it blow away :: event
- [[Project Pigeon]] :: Birds drafted into war too: pigeons trained to steer bombs by pecking :: event
???
How many birds did the army actually kill, and how was it counted?
Why did the flocks head for farmland in the first place?
How many emus live in Australia today?
&&&
[[Lewis gun]] :: Trench machine gun later sent after birds in a wheatbelt paddock
[[Deflection shooting]] :: Hitting a running bird means aiming at the empty air ahead
[[Western Australian wheatbelt]] :: Bush cleared for wheat, with emus still walking the old routes
[[Soldier settlement in Australia]] :: Farms handed to returned soldiers, some on land that failed them
[[Stump-jump plough]] :: An Australian invention that let farmers plough through tree roots
[[Rabbit-Proof Fence]] :: A long wire barrier built to keep rabbits out of wheat
[[Myxomatosis]] :: A virus released on purpose to cut Australia's rabbit numbers
[[Ratite]] :: Flightless birds with flying tinamous as close relatives
[[Cassowary]] :: A rainforest bird with a dagger claw and a bony helmet
[[Moa]] :: Giant New Zealand birds hunted to extinction by people
[[Coat of arms of Australia]] :: An emu and a kangaroo holding up the national shield
`,
  },
  {
    title: "Lewis gun",
    source: "Claude Haiku 5.5 stand-in, prompt 2026-10-14-v2; converted to v3 by script",
    text: `# Lewis gun :: thing
> A machine gun that wore its magazine like a hat, and fought from both trenches and fighter wings.
+++
[[Pan magazine]] :: mechanism
[[Gas operation]] :: mechanism
[[Recoil operation]] :: mechanism
[[Vickers machine gun]] :: thing
[[Hiram Maxim]] :: person
[[Royal Aircraft Factory S.E.5]] :: thing
[[Foster mounting]] :: thing
[[Zeppelin SL 11]] :: event
[[Bren gun]] :: thing
[[ZB vz. 26]] :: thing
[[Birmingham Small Arms Company]] :: thing
[[.303 British]] :: thing
---
The Lewis gun was a light machine gun that carried its ammunition on top. Its cartridges sat in a flat pan above the receiver, and one gunner could carry the whole weapon and fire it from a bipod. Isaac Newton Lewis, an American army officer, designed it before 1914. When war came the British Army took it up, and [[BSA|Birmingham Small Arms Company]] was among the firms building it for Britain, so the design became the main infantry light machine gun of the British Empire.
^ The Lewis was built to hit men advancing across open ground, which makes [[The Great Emu War]] a strange test: its targets kept running.

## A pan and a gas piston

The [[pan|Pan magazine]] was both the Lewis's signature and its weak point. Cartridges of [[.303 British]] coiled round a central spindle inside it. Each pan emptied quickly, so a gunner who ran dry in the middle of an attack had to fit a spare, and spares were carried as a matter of course. The action ran on [[gas|Gas operation]]: gas tapped from the barrel pushed a piston back with each shot, so the gun cycled itself from the first round to the last.
^ At roughly 500 to 600 rounds a minute, a full pan lasted about five seconds of continuous fire.

Britain's other machine gun of the war was the [[Vickers|Vickers machine gun]], a descendant of the gun [[Hiram Maxim]] built in the 1880s. The Vickers ran on [[recoil|Recoil operation]] where the Lewis ran on gas, but the real difference lay in the idea of battle behind each one. The Vickers was built for long, sustained fire from a fixed position. The Lewis was built to go forward with the men who carried it.
::: compare Lewis gun | Vickers machine gun
Cooling :: air, through a finned barrel shroud | water, in a jacket round the barrel
Feed :: 47-round pan on top | 250-round cloth belt
Mount :: a bipod, carried by one gunner | a tripod, worked by a crew
:::

## Above the propeller

The Lewis flew as well. On the [[SE5a|Royal Aircraft Factory S.E.5]] it sat on the upper wing, where its fire passed above the propeller arc instead of through the blades. Reaching a pan up there was awkward, so the gun hung on a [[Foster mounting]], a bracket that let the pilot tip it down toward the cockpit to reload. Two-seaters went further: the observer swung a Lewis on a Scarff ring, the rotating mount that let one gunner cover the sky behind.

One of its strangest aerial jobs was against an airship. Incendiary rounds fired from a Lewis are credited with bringing down the [[Zeppelin SL 11]] over Hertfordshire in 1916. The rounds were meant to ignite the hydrogen inside the envelope rather than merely puncture it.

## What replaced it

The Lewis gave way in British service to the [[Bren gun]] in the late 1930s. The Bren began as the Czech [[ZB vz. 26]], and its name joins two places: Brno, where the Czech design was made, and Enfield, the British arsenal that built it for the army.

The Lewis's lasting contribution was an idea more than a gun: a squad could carry automatic fire forward into an attack. The Bren kept that idea and swapped the pan for a curved box magazine.

===
- [[Bren gun]] :: It replaced the Lewis, and its name joins a Czech city to a British factory. :: thing
- [[Foster mounting]] :: A bracket let a pilot tip a Lewis into the cockpit to reload. :: thing
- [[Pan magazine]] :: Forty-seven cartridges coiled inside one flat pan: how the Lewis fed itself. :: mechanism
- [[Hotchkiss machine gun]] :: France's rival fed from metal strips where the Lewis fed from a pan. :: thing
- [[Zeppelin SL 11]] :: Incendiary Lewis rounds are credited with downing an airship over Hertfordshire. :: event
- [[Volkswagen Beetle]] :: Its air-cooled engine relied on the same finned-metal trick as a Lewis barrel. :: thing
???
How did a trench machine gun end up on fighter wings?
What became of the Lewis guns after the emu war?
Why was the Bren's design Czech, not British?
&&&
[[Pan magazine]] :: Cartridges spiralled inside it, and gunners swapped pans mid-attack.
[[Gas operation]] :: Barrel gas did the work, where Maxim's gun used the recoil.
[[Recoil operation]] :: The Maxim principle behind Britain's heavy guns for decades.
[[Vickers machine gun]] :: Still in British service in the 1960s, long after the Lewis.
[[Hiram Maxim]] :: Built the recoil gun that the Vickers was based on.
[[Royal Aircraft Factory S.E.5]] :: A fighter whose top-wing Lewis fired above the propeller arc.
[[Foster mounting]] :: Bracket that let a pilot tip the gun down to reload.
[[Zeppelin SL 11]] :: The airship that a Lewis's incendiary rounds are credited with downing.
[[Bren gun]] :: Its name joins a Czech city to a British factory.
[[ZB vz. 26]] :: The Czech gun behind the Bren, designed in Brno.
[[Birmingham Small Arms Company]] :: The gunmaker that built British Lewis guns, later famous for motorcycles.
[[.303 British]] :: Rimmed cartridge shared by the Lewis, Lee-Enfield and Vickers.
`,
  },
  {
    title: "Why is ice slippery?",
    source: "Claude Haiku 5.5 stand-in, prompt 2026-10-14-v2; converted to v3 by script",
    text: `# Ice friction :: mystery
> Ice is slippery because its surface is never fully solid, and scientists still argue over how much water is involved.
+++
[[Pressure melting]] :: mechanism
[[Regelation]] :: phenomenon
[[Quasi-liquid layer]] :: phenomenon
[[Michael Faraday]] :: person
[[Frictional heating]] :: mechanism
[[Freezing-point depression]] :: concept
[[Skate blade]] :: thing
[[Basal sliding]] :: phenomenon
[[Studded tyre]] :: thing
[[Hydrogen bond]] :: concept
[[Black ice]] :: thing
[[Curling ice]] :: thing
---
Step onto a frozen pond and you learn quickly that ice gives very little grip. The short answer is that the surface of ice is not fully solid. Its outermost molecules are less tightly locked in place than the crystal beneath them, so a thin, disordered, liquid-like skin exists even when the air is well below freezing. Sliding friction then adds meltwater, and the question has been argued over for well over a century because several mechanisms seem to be involved.

## The skate-blade story
The classic explanation for skating is [[pressure melting|Pressure melting]]. Squeezing ice lowers its melting point, a fact James Thomson predicted in the nineteenth century and his brother William, later Lord Kelvin, confirmed. The story goes that a [[skate blade|Skate blade]] melts a film of water beneath itself, and the film does the sliding.
^ Most substances melt at higher temperatures under pressure. Water does the reverse, because ice is less dense than water.

But the arithmetic is awkward. Pressure lowers the melting point by only about 0.0075 °C per atmosphere, and the pressure under a blade depends on a contact patch that is hard to measure. At the colder end of rink temperatures the effect looks too weak on its own, so many researchers now treat it as a partial cause at best.

The same squeezing produces a stranger effect, [[regelation|Regelation]]: pressed ice melts, and the water refreezes once the pressure eases. It helps explain why two ice cubes pressed together fuse, and it helps a glacier creep over bumps in its bed, one part of [[basal sliding|Basal sliding]].
^ A thin wire loaded with a weight can pass through a block of ice, which stays in one piece.

## A skin that is never quite solid
The better-supported explanation is that ice has a built-in film. Each molecule in ordinary ice is linked by [[hydrogen bonds|Hydrogen bond]] to four neighbours, but a molecule at the surface is missing some of them, so it is looser and more mobile than those inside. Physicists call the film a [[quasi-liquid layer|Quasi-liquid layer]]. It is thinnest in deep cold and thickens as the ice warms toward 0 °C, which is why ice near freezing is usually the most treacherous. The idea is old: [[Michael Faraday]] suggested in the nineteenth century that ice carries water on its surface. Later experiments support a disordered surface layer, though its measured thickness varies.

## Friction writes its own film
Sliding also heats the surface. In the 1930s the physicists F. P. Bowden and T. P. Hughes argued that [[frictional heating|Frictional heating]] under a moving object can melt a thin film, and the effect grows with speed and is easiest to trigger when the ice is already near 0 °C. The same frictional melting happens inside the Earth, where a fault can melt rock during an earthquake.
::: theories
Pressure melting :: Weight on a blade lowers the melting point, forming a water film :: disputed
Premelting :: Ice carries a thin liquid-like skin even well below freezing :: accepted
Frictional heating :: Sliding friction melts a film on the surface it crosses :: partly
:::

Taken together, the evidence points to a mixture: a permanent skin, friction that adds water as you push, and a pressure effect weaker than the textbooks suggest. Researchers still disagree about the balance.

## What rinks and roads do about it
People have learned to work around the film in several ways. Road crews spread salt because dissolved salt lowers the temperature at which water freezes, a process called [[freezing-point depression|Freezing-point depression]]. [[Studded tyres|Studded tyre]] bite through the film with metal studs to reach the ice beneath, while [[black ice|Black ice]] is dangerous precisely because it is transparent, so a road covered in it merely looks wet. [[Curling ice]] takes a different tack: it is sprayed with droplets that freeze into small bumps, and the stone rides on their tips.
===
- [[Quasi-liquid layer]] :: the film this page keeps circling, and how scientists have tried to measure it :: phenomenon
- [[Vitreous ice]] :: Ice frozen so fast it becomes glass lets microscopists see proteins intact :: thing
- [[Ice resurfacer]] :: Rink machines flood a thin water layer that freezes glass-smooth :: thing
- [[Frost heave]] :: Ice lenses growing in frozen soil can heave roads and pavements upward :: phenomenon
- [[Pseudotachylite]] :: Friction that melts a skate's film can also melt rock along faults :: thing
- [[Leidenfrost effect]] :: Drops on a red-hot pan skate on their own steam, a thin-film trick :: phenomenon
???
Why does ice grip better in deep cold than near freezing?
How much salt does it take to melt ice on a road?
Could a surface be designed to stop ice being slippery?
&&&
[[Pressure melting]] :: a melting point that falls under load, unlike most substances
[[Regelation]] :: ice cubes that fuse, and a wire that slips through ice
[[Quasi-liquid layer]] :: a liquid-like skin on a solid that shouldn't have one
[[Michael Faraday]] :: a famous physicist whose hunch about ice still largely holds
[[Frictional heating]] :: sliding can melt the very surface it rides on
[[Freezing-point depression]] :: salt makes water freeze colder, no pressure needed
[[Skate blade]] :: a sliver of steel whose glide is still argued over
[[Basal sliding]] :: glaciers partly slide on a film of meltwater at their base
[[Studded tyre]] :: metal studs that bite through the film to grip
[[Hydrogen bond]] :: a bond weak alone that makes water's oddities add up
[[Black ice]] :: a glassy film so transparent that roads look merely wet
[[Curling ice]] :: sprayed droplets freeze into bumps the stones ride on
`,
  },
  {
    title: "Lanchester's laws",
    source: "Claude Haiku 5.5 stand-in, prompt 2026-10-14-v2; converted to v3 by script",
    text: `# Lanchester's laws :: concept
> Double an army and its fighting power quadruples, by a wartime engineer's square law whose fit to real battles is still disputed.
+++
[[Phalanx]] :: thing
[[Battle of Cannae]] :: event
[[Maxim gun]] :: thing
[[Battle of Omdurman]] :: event
[[Concentration of force]] :: concept
[[Centre of gravity (military)]] :: concept
[[Attrition warfare]] :: concept
[[Monte Carlo method]] :: technique
[[Lotka–Volterra equations]] :: mechanism
[[Royal Flying Corps]] :: thing
[[Infantry square]] :: technique
[[Aircraft in Warfare]] :: work
---
Frederick Lanchester was an English engineer who built early motor cars and wrote on aerodynamics. In his [[Aircraft in Warfare|1916 book on aircraft in war]], written as the [[Royal Flying Corps]] grew, he set out two equations for how two forces wear each other down. Both are idealised, and both still turn up whenever someone argues about how armies win.
^ The book's subtitle, The Dawn of the Fourth Arm, puts aircraft beside infantry, cavalry and artillery.

## Melee multiplies, aimed fire squares

The linear law covers melee and unaimed fire (shooting into a mass), where losses come from contact. Each side thins at a rate set by how many enemies are in reach. Lanchester tied it to ancient combat, and the picture to hold is a [[Phalanx|phalanx]] pressing into an enemy line, where every man is touching someone.

The square law covers aimed fire at range. Each shooter has a target that never runs out, so a unit kills at a fixed rate however many enemies remain. Effectiveness, the enemy units each side kills per unit time, is the constant the model leans on. [[Maxim gun|Machine guns]] pushed it up: at [[Battle of Omdurman|Omdurman]] in 1898, thousands of men with spears and swords charged into Anglo-Egyptian fire. The square in the name is arithmetic, not the [[Infantry square|hollow square]] that stopped Napoleonic cavalry.
::: compare Linear law | Square law
Fighting strength :: effectiveness times numbers | effectiveness times numbers squared
Doubling a force :: doubles its strength | quadruples its strength
Losses scale with :: both forces multiplied | only the enemy's numbers
Assumes :: every fighter is in contact | every shooter has a target
:::

## The price of splitting a force

If the square law holds, concentration becomes a price, not a slogan. Split a force in two and each half fights with a quarter of the original strength, so the halves together have only half of it, a loss that exists on paper before the first shot. Clausewitz had already told commanders to find the enemy's [[Centre of gravity (military)|centre of gravity]], a term borrowed from physics. The square law turns that instinct into arithmetic and makes [[Concentration of force|concentration]] calculable.
::: guess
Question :: How many of its 100 units does a force lose destroying two separate 50-unit forces, one after the other?
Answer :: About 29, in the idealised model, leaving roughly 71 survivors.
Why :: Each fight leaves the square root of the difference of squares, so the attacker's survivors shrink far less than the enemy's headcount.
:::

## Where the model breaks

Analysts tested the square law against Second World War battle records, and its fit has been argued over ever since. The equations assume constant effectiveness, no reinforcements and smooth losses, and real units break all three. Morale and terrain get folded into the constants, which is where the trouble hides. [[Battle of Cannae|Cannae]] shows the problem: Hannibal was outnumbered, yet his double envelopment put his men around the Roman mass, and no single pair of constants captures a change of position like that.
^ A 100-unit force beating 90 is left with about 44 units, in the idealised model.

A more realistic version is stochastic, meaning random. Lanchester's equations are deterministic, so one set of numbers gives one outcome, while a [[Monte Carlo method|Monte Carlo]] run lets each engagement be a dice roll and reports the spread. Underneath, these are equations of [[Attrition warfare|attrition]], where the side that can absorb losses longest wins. The same product of two populations that drives the linear law also drives [[Lotka–Volterra equations|predator and prey models]], where losses feed a predator instead of ending a fight. The equations outlived the war, and they remain a standard first model of combat in operational research courses.
===
- [[Concentration of force]] :: The square law's sharpest lesson, and the decision it forces on every commander who has the numbers. :: concept
- [[Lanchester's square law]] :: Effectiveness times squared numbers, compared at the start, names the winner. :: mechanism
- [[Aimed fire]] :: Picking targets is what raises the exponent on numbers from one to two. :: technique
- [[Battle of Jutland]] :: Both fleets claimed victory in 1916, and the ship-loss arithmetic still divides historians. :: event
- [[Battle of Kursk]] :: A tank-heavy battle whose casualty figures are still argued over, decades on. :: event
- [[SIR model]] :: Infection spreads by the same product of two groups as Lanchester's linear law. :: mechanism
???
Did any real battle match the square law's predictions?
How do you measure a unit's effectiveness in the first place?
How did a 1916 book about aircraft end up in combat simulations?
&&&
[[Phalanx]] :: Pikes several metres long turned a crowd into a bristling wall.
[[Battle of Cannae]] :: Outnumbered, Hannibal's double envelopment wrecked a Roman army.
[[Maxim gun]] :: Several hundred rounds a minute from one gun and its crew.
[[Battle of Omdurman]] :: Thousands charged with spears and swords into Maxim fire.
[[Concentration of force]] :: Splitting a force costs it squares, and the bill is steep.
[[Centre of gravity (military)]] :: Clausewitz's physics word for what an army cannot afford to lose.
[[Attrition warfare]] :: Pure arithmetic: whoever bleeds more slowly usually wins.
[[Monte Carlo method]] :: Born tracking neutrons at Los Alamos, later reused to replay battles.
[[Lotka–Volterra equations]] :: Predators and prey interact through a product term, like Lanchester's soldiers.
[[Royal Flying Corps]] :: Sent to France in 1914 with about sixty aircraft.
[[Infantry square]] :: Hollow squares stopped cavalry, and share a name with the maths.
[[Aircraft in Warfare]] :: A 1916 aircraft book that also contains the combat arithmetic.
`,
  },
  {
    title: "Concentration of force",
    source: "Claude Haiku 5.5 stand-in, prompt 2026-10-14-v2; converted to v3 by script",
    text: `# Concentration of force :: concept
> By the square law, beating an enemy in pieces keeps far more of your army than meeting the whole at once.
+++
[[Battle of Leuctra]] :: event
[[Epaminondas]] :: person
[[Oblique order]] :: technique
[[Battle of Leuthen]] :: event
[[Frederick the Great]] :: person
[[Ulm campaign]] :: event
[[Pratzen Heights]] :: place
[[Defeat in detail]] :: technique
[[Economy of force]] :: concept
[[Frontage (military)]] :: concept
---
Grant the square law and the question changes from how much you have to how you spend it. Under aimed fire each unit you add is worth more than the last, so a commander with a numerical edge is tempted to mass everything at one point. Doctrine has a name for the sequencing that makes concentration pay, [[Defeat in detail]], and the square law explains why: the order in which you meet the enemy matters nearly as much as the total you bring.
^ The doubling in [[Lanchester's laws]] is the rough version; the small print is that a 10 percent edge in numbers is worth 21 percent in fighting power.

## Striking in pieces

Lanchester's model assumes every unit can fire on the whole enemy, which is exactly why a divided enemy is such a gift. When its halves cannot reach each other, a commander strong enough can turn on one half, keep the survivors, and only then face the other. The second fight starts from whatever the first left behind, and the arithmetic makes an enemy met in pieces far cheaper to beat than one met whole. The panel below does the sums.
::: steps
Engage :: 100 units meet the first 50 while the other 50 stay out of range
Survive :: √(100² − 50²) leaves about 87 units standing
Turn :: the survivors meet the second 50 and keep about 71
Compare :: 100 units meeting both halves at once leaves none standing
:::

Commanders found the trick long before anyone wrote the algebra. At [[Battle of Leuctra|Leuctra]] in 371 BC, [[Epaminondas]] kept his right thin and massed the Theban left fifty shields deep, driving it into the Spartan line while the rest of his army held back. The same shape, a strong flank beside a held-back line, is the [[Oblique order]] that [[Frederick the Great]] used at [[Battle of Leuthen|Leuthen]] in 1757, rolling up the Austrian left with a smaller army.

## The frontage cap

The square law counts a unit only if it can reach the enemy, and reach depends on [[Frontage (military)|frontage]], not place in the column. A column fifty deep does not strike fifty times as hard as a line of the same width: only the front ranks engage, and the rest supply shove and replacements. Terrain imposes the same cap from outside. At Thermopylae a narrow pass let only a slice of the Persian army fight at once, so the defenders got concentration for free while the attackers' numbers queued.

## When to spend the edge

The square law turns the decision from how much to commit into when. Waiting lets the enemy finish concentrating, and while you wait his halves can join. The [[Ulm campaign]] of 1805 shows the converging version: Napoleon's corps marched on separate roads until they closed around Mack's army, which capitulated in October. At [[Pratzen Heights]], at Austerlitz later that year, the same logic ran on one field: the Allies abandoned the ridge to chase bait on the French right, and a single corps took it and cut their army in two.
^ A 100-against-80 fight leaves 60 of the hundred standing, and none of the eighty.

[[Economy of force]] is the doctrinal price of that gamble: whatever is not committed to the decisive point must be held at the lowest level that will do. Schlieffen's plan of 1914 made the same bet at national scale, most of Germany's strength aimed at one wing and the east left thin, on the hope that France would fall before Russia mattered. The square law also settles a question the Maxim gun raised: doubling a line's rate of fire doubles its fighting power, but doubling its numbers quadruples it. So a commander who can add men gets twice the multiplier of one who can only add fire, which is why the real decision is where the men go.
===
- [[Battle of Leuctra]] :: Epaminondas's fifty-deep column shows the same concentration idea before gunpowder, and it broke Sparta's line. :: event
- [[Force ratio]] :: The force ratio planners compute before any attack, and why squares change it. :: concept
- [[Deep operations]] :: Depth as concentration: hitting an enemy's rear, not just its front. :: technique
- [[Schlieffen Plan]] :: A concentration gamble: most German strength on one wing, the east thin. :: technique
- [[Thermopylae]] :: A pass so narrow that Xerxes's numbers could not all reach the fight. :: event
- [[Pascal's law]] :: Concentration in fluids: a small push, scaled by the ratio of piston areas. :: mechanism
???
Did Epaminondas's fifty-deep column fight with all fifty ranks?
Can fewer men still win by striking enemy halves in turn?
Why did Napoleon's Ulm campaign work when his corps moved apart?
&&&
[[Battle of Leuctra]] :: A fifty-deep column that broke Sparta's hegemony in one afternoon.
[[Epaminondas]] :: Won Leuctra, then founded Messene to break Sparta's grip on Messenia.
[[Oblique order]] :: Epaminondas and Frederick, roughly 2,100 years apart, both used it.
[[Battle of Leuthen]] :: Frederick's oblique attack rolled up the Austrian left in one afternoon.
[[Frederick the Great]] :: Lost three major battles in one war and still kept Silesia.
[[Ulm campaign]] :: Separate French columns converged until an entire Austrian army surrendered.
[[Pratzen Heights]] :: Abandoned by the Allies chasing bait, then seized by one corps.
[[Defeat in detail]] :: Lanchester's arithmetic makes piece-by-piece victory far cheaper than meeting it whole.
[[Economy of force]] :: Starving secondary fronts so the decisive one can be overfed.
[[Frontage (military)]] :: Quietly caps the square law: only units in reach count.
`,
  },
  {
    title: "Whale falls",
    source: "Claude Haiku 5.5 stand-in, prompt 2026-10-14-v2; converted to v3 by script",
    text: `# Whale falls :: phenomenon
> A dead whale settles on the ocean floor and becomes a feast for sharks, hagfish and some creatures with no mouths at all.
+++
[[Hagfish]] :: creature
[[Osedax]] :: creature
[[Sperm whale]] :: creature
[[Marine snow]] :: phenomenon
[[Abyssal plain]] :: place
[[Hydrothermal vent]] :: place
[[Cold seep]] :: place
[[Chemosynthesis]] :: mechanism
[[Stepping-stone dispersal]] :: concept
[[Ambergris]] :: thing
[[Alvin (submersible)]] :: thing
[[Galápagos Rift]] :: place
---
A whale dies far out at sea, and its body begins a long fall through the dark. Eventually it settles on the deep seafloor, where the [[Abyssal plain]] stretches flat for hundreds of kilometres. Food is scarce down there. Most of it arrives as [[Marine snow]], a slow fall of dead plankton and debris from the sunlit water above. A single whale can weigh tens of tonnes, and it lands all at once.
^ [[Sperm whale|Sperm whales]] make [[Ambergris]] in their intestines, a waxy substance perfumers once prized as a fixative.

## The first visitors

The first visitors come out of the dark water around the carcass. Sharks arrive, and so do [[Hagfish]], eel-like scavengers that can slip into a carcass through its natural openings and feed from the inside. Few places on the deep seafloor offer this much food at once. Nobody can schedule a whale fall, so much of the research depends on luck and on ship time.
^ Hagfish have no jaws, yet they rasp through flesh with toothed plates in their mouths.

Researchers describe what follows in stages, because each wave of visitors changes the carcass for the next. The stages overlap, so the boundaries between them are blurry rather than sharp.
::: steps
Afloat :: Gas from decay keeps the carcass up for a time, then it sinks.
Scavengers :: Sharks and hagfish strip the soft tissue from the bones.
Opportunists :: Worms and crustaceans eat what the scavengers left behind.
Bone oils :: Microbes break down the bone's fats and release sulphide.
Chemical feeders :: Bacteria that run on sulphide feed the clams and mussels around the carcass.
Bare bone :: Bare bones keep hosting animals for years, sometimes decades.
:::

## Worms that eat bone

In 2002, researchers studying whale bones on the Monterey Bay seafloor found small worms that no one had recorded before. Each one had a feathery crown above the bone. A team led by the marine biologist Greg Rouse named the group [[Osedax]], a name that means roughly bone-eater, and described it in a 2004 paper in Science. The find showed that a skeleton can be a meal in its own right, long after the flesh is gone.

Its root-like structures spread through the bone and anchor the worm while it feeds. Several females can share one bone, each living in its own tube, so a single carcass can host a crowd of them.
::: facts
Mouth and gut :: none; bacteria in its roots feed it
Males :: tiny, living inside the female's tube
Common name :: bone-eating snot flower, from its species name
:::

## Food from chemistry

Before 1977, most biologists assumed that all life ultimately depended on sunlight. That year, scientists diving in the submersible [[Alvin|Alvin (submersible)]] found hot springs on the seafloor of the [[Galápagos Rift]], crowded with unfamiliar animals. These [[hydrothermal vents|Hydrothermal vent]] run on the same kind of chemistry as a whale fall, and they support animals that never see sunlight. Making food from chemicals instead of light is called [[Chemosynthesis]], and it is what lets a sunken whale support a community.

Some animals on whale bones also turn up at [[cold seeps|Cold seep]], where methane and sulphide leak through the seafloor. Researchers have proposed that dead whales act as stepping stones, letting species hop from one chemical oasis to the next across the empty deep. The idea, sometimes called the [[stepping-stone hypothesis|Stepping-stone dispersal]], is still being tested, and it is one reason whale falls matter to people who study how life spreads through the ocean.

Whale falls are hard to count, because most happen out of sight. Each one starts as a meal and later becomes a home, and the animals it feeds may spend their whole lives in the dark.
===
- [[Chemosynthesis]] :: It explains how bacteria power this whole community without any sunlight at all. :: mechanism
- [[Osedax]] :: Mouthless worms that root into whale bone and host the bacteria feeding them :: creature
- [[Stepping-stone dispersal]] :: Could dead whales have carried vent animals across the dark seafloor? :: concept
- [[Hydrothermal vent]] :: Seafloor hot springs that feed whole ecosystems with chemistry, not sunlight :: place
- [[Marine snow]] :: Endless rain of dead plankton that feeds most life on the deep seafloor :: phenomenon
- [[Ambergris]] :: Sometimes found in dead sperm whales: a waxy substance perfumers once prized :: thing
???
Do whale carcasses really feed a community for decades?
How do worms survive with no mouth or gut at all?
Could whale falls explain how deep-sea life spreads between oases?
&&&
[[Hagfish]] :: Ties its own body into knots to scrape off its slime.
[[Osedax]] :: Grows root-like tendrils into bone, and has no mouth at all.
[[Sperm whale]] :: Its gut makes the waxy substance that once helped perfumes last.
[[Marine snow]] :: Dead plankton drifting down as the deep sea's main food rain.
[[Abyssal plain]] :: Vast, nearly flat seafloor thousands of metres below the sunlight.
[[Hydrothermal vent]] :: Superheated seafloor springs that support life with no sunlight at all.
[[Cold seep]] :: Seafloor where methane and sulphide leak out, feeding clams and tubeworms.
[[Chemosynthesis]] :: Bacteria that run on the rotten-egg gas sulphide, not on light.
[[Stepping-stone dispersal]] :: A possible way species hop between oases on the empty seafloor.
[[Ambergris]] :: A whale-made waxy substance that people once found washed ashore.
[[Alvin (submersible)]] :: Recovered a lost hydrogen bomb in 1966, then helped find vents.
[[Galápagos Rift]] :: Where scientists first found hot seafloor springs crowded with unfamiliar animals.
`,
  },
  {
    title: "Osedax",
    source: "Claude Haiku 5.5 stand-in, prompt 2026-10-14-v2; converted to v3 by script",
    text: `# Osedax :: creature
> A bone-eating worm grows roots into a whale skeleton, keeps tiny males in her tube, and is a cousin of the vent tube worms.
+++
[[Monterey Canyon]] :: place
[[Deep-sea anglerfish]] :: creature
[[Green spoon worm]] :: creature
[[Sexual parasitism]] :: concept
[[Endosymbiotic theory]] :: concept
[[Mitochondrion]] :: thing
[[Osteoclast]] :: thing
[[Collagen]] :: thing
[[Siboglinidae]] :: creature
[[Pogonophora]] :: creature
---
Picture a whale bone lying on the dark floor, with a fringe of feathery crowns across it, like moss on a log. The crowns are only the top of each animal. Most of the worm sits out of sight inside the bone, where branching roots spread through the skeleton and hold it in place. Monterey Bay sits over [[Monterey Canyon]], a steep undersea canyon that carries sediment down into the deep.

^ On [[Whale falls]] the skeleton is what remains; for this worm it is still a larder, full of fat and protein.

## Living on the bone's protein

A female lives in a tube, and her roots, not a gut, are how she feeds. The roots are full of bacteria, and the bacteria are the real diners. Among what they break down is [[collagen|Collagen]], the protein that gives your tendons their strength, and bone holds plenty of it. Partners that live inside a host are not rare in biology. The most famous example is the [[mitochondrion|Mitochondrion]] in your own cells, whose origin is explained by [[endosymbiotic theory|Endosymbiotic theory]].

Scientists think the roots soften the bone with acid so the bacteria can reach the protein inside. Your own bone is dissolved all the time by [[osteoclasts|Osteoclast]], cells that make acid for the job, so the worm uses a method your body already relies on. Time matters too: a whale skeleton can probably keep a colony fed for years, perhaps longer in the cold, so one bone can host several generations.

## Males in the tube

The males are the strangest part of the story. A female can carry several at once, each one a fraction of her size. For a male, her tube is the whole world. Biologists have a name for an arrangement where a small male lives on or in a larger female: [[Sexual parasitism]].

::: compare Female | Male
Main job :: feeds through its roots and makes eggs | makes sperm
Gut :: no working gut as an adult | no mouth and no gut
Seen from outside :: a feathery crown above the bone | only a speck, inside the tube
:::

The same pattern turns up in the [[Green spoon worm]], a marine worm whose males also live inside females. It is a reminder that the arrangement is not unique to bone, even if bone is where this worm lives.

^ In some [[Deep-sea anglerfish|deep-sea anglerfish]] species, the male goes further, fusing onto a female until the pair share a circulatory system.

## Cousins of the vent worms

Osedax belongs to [[Siboglinidae]], the family that includes the giant tube worms of hydrothermal vents and cold seeps. Many of those worms also lack a working gut as adults and keep their bacteria in a dedicated organ, the trophosome, so the bone-eater's odd body plan is a family trait rather than a one-off. Vent and seep worms live where chemistry does the feeding; Osedax found a different meal in the same family tree. The family was not always filed this way. Its members once had a phylum of their own, the [[Pogonophora]], or beard worms, until biologists moved them among the annelids, the segmented worms that include earthworms.

On a whale bone that has been down long enough, a female may be feeding through her roots while a few males do little more than make sperm in her tube.

===
- [[Sexual parasitism]] :: the pattern behind the dwarf males here, and the other animals that follow it. :: concept
- [[Collagen]] :: Three twisted chains, a shape that holds up much of your body. :: thing
- [[Green spoon worm]] :: Settle on a female's snout as a larva and you become a male. :: creature
- [[Pogonophora]] :: A whole animal phylum vanished once its worms were shown to be annelids. :: creature
- [[Monterey Canyon]] :: Cut into the continent's edge beneath a bay where whale bones lie. :: place
- [[Endosymbiotic theory]] :: Your cells' power plants may once have been bacteria that moved in. :: concept
???
Do the males ever leave the female's tube?
How does a larva find a bone in the dark?
Could these worms live on any animal's bones?
&&&
[[Monterey Canyon]] :: Its steep walls funnel food and sediment down into the deep.
[[Deep-sea anglerfish]] :: Some males fuse onto females, becoming a permanent part of her.
[[Green spoon worm]] :: Where a larva lands decides whether it becomes male or female.
[[Sexual parasitism]] :: Males that shrink to live on or inside their mates.
[[Endosymbiotic theory]] :: An idea that parts of your cells were once free-living organisms.
[[Mitochondrion]] :: Carries its own DNA, a clue to an ancient bacterial guest.
[[Osteoclast]] :: The cells that dissolve your own bone with acid, every day.
[[Collagen]] :: The most abundant protein in mammals, and a bacterial snack.
[[Siboglinidae]] :: Bacteria-fed tube worms, from vents and seeps to whale bone.
[[Pogonophora]] :: A phylum of beard worms that scientists later dissolved.
`,
  },
  {
    title: "Bog bodies",
    source: "Claude Haiku 5.5 stand-in, prompt 2026-10-14-v2; converted to v3 by script",
    text: `# Bog bodies :: thing
> Thousands of years on, many bog bodies still have skin, hair and fingernails, and why they died is still argued over.
+++
[[Tollund Man]] :: person
[[Lindow Man]] :: person
[[Peat cutting]] :: technique
[[Sphagnum moss]] :: thing
[[Tannin]] :: concept
[[Radiocarbon dating]] :: technique
[[Mummification]] :: technique
[[Vimose]] :: place
[[Tacitus's Germania]] :: work
[[The Bog People]] :: work
[[Bog oak]] :: thing
[[Bog butter]] :: thing
---
Bog bodies are people whose remains survive in the peat of northern Europe, many from the Iron Age. The physical evidence is well established: skin, hair and nails, stomach contents, and wounds that can still be read. Peat is waterlogged, cold, short of oxygen and strongly acid, so bodies often look tanned and leathery, while bone can soften or dissolve. The claims begin when people ask why these individuals ended up there.
^ The same acid that dissolves bone can leave a fingernail intact.

## What the bog keeps

The chemistry starts with [[Sphagnum moss]], which holds rainwater and releases acid into it, making bog water sour. The usual account of the leathery skin credits [[Tannin]] and related compounds from the plants that built the peat. It is plausible and widely repeated, but it rests on chemistry and inference, not on anyone watching a body tan.

This is not [[mummification|Mummification]] in the Egyptian sense. Egyptian embalmers worked on purpose, drying and treating the body, while the bog works without intent, so what survives is a matter of chemistry and luck. The bog keeps other things too. [[Bog oak]] trees, felled thousands of years ago, are still dug out and carved, and [[Bog butter]] has come out of Irish bogs in wooden containers, some of it centuries old.

## Found by the spade

Many of these finds came up during [[routine peat digging|Peat cutting]], not archaeological searches, so the record depends on what a spade happened to hit. [[Tollund Man]] and [[Lindow Man]] are the two cases most accounts lean on, and they are useful because they differ.
::: compare Tollund Man | Lindow Man
Found :: 1950, Denmark, by peat cutters | 1984, England, by peat cutters
Death :: leather noose still round his neck | blow to the head, garrotted, throat cut
Details :: pointed leather cap | fox-fur armband and a fringe of styled hair
:::

Dating is the firmest evidence. [[Radiocarbon dating]] measures the carbon left in a body's tissue, which begins to decay at death, so it gives a range of years, not a date. It answers when. Wounds answer what was done to the body. Neither says why.
^ Tollund Man lay in the bog for more than two thousand years before anyone dug him out.

## Sacrifice, execution or accident?

Many versions of the sacrifice story lean on a text. [[Tacitus's Germania]] describes a goddess the writer calls Mother Earth, washed in a secret lake, after which the slaves who attended her are drowned in the same water. P. V. Glob's book, [[The Bog People]], popularised the offering reading and tied these bodies to that goddess. Weapons also went into Danish bogs, at [[Vimose]], which many archaeologists read as offerings.
::: theories
Ritual sacrifice :: killed as offerings to gods, placed in bogs as gifts :: partly
Judicial execution :: criminals killed and sunk in the bog as punishment :: disputed
Accidental death :: drowned or fell in by chance; wounds rule this out for many :: rejected
:::

What is well established is narrower than the stories. The bodies are real, many died violently, and the best-known are dated. The motive is claimed, not measured. Some read Lindow Man's three injuries as a Druidic ritual, but they could equally be one act of violence, and that reading leans on Roman accounts of Celtic sacrifice written by outsiders. The Druid link is more legend than evidence.

The honest summary is that the bodies record what was done to them, not why, and the bog records only how they were kept. Any claim of sacrifice should name its evidence: a wound, a text, a find-spot, or a guess.
===
- [[Tollund Man]] :: the face most people picture first, and his last meal is still known :: person
- [[Triple death]] :: Three killing methods on one man, read as a single rite :: concept
- [[Nerthus]] :: A goddess a Roman writer called Mother Earth, known from one passage :: mystery
- [[Pollen analysis]] :: Pollen trapped in the peat maps what grew nearby, century by century :: technique
- [[Adipocere]] :: Corpses that turn to waxy soap in wet ground, another route to preservation :: phenomenon
- [[Hallstatt salt mines]] :: Ancient miners preserved by salt, not acid, a puzzle of the same kind :: place
???
Why does bog acid dissolve bone but leave skin and hair?
Could Lindow Man's injuries be one ritual, or simply one violent death?
How do you tell a sacrifice from a murder millennia later?
&&&
[[Tollund Man]] :: Leather noose, serene face, and a last meal still inside him
[[Lindow Man]] :: Struck, strangled, throat cut, then argued over for decades
[[Peat cutting]] :: The job that keeps turning up bodies, with spades and machines
[[Sphagnum moss]] :: A moss that holds water like a sponge and sours it
[[Tannin]] :: The compounds that tan leather may also have tanned the dead
[[Radiocarbon dating]] :: Carbon-14 in tissue starts ticking at the moment of death
[[Mummification]] :: Egyptian embalmers did on purpose what the bog did by accident
[[Vimose]] :: A Danish bog where weapons were likely left as offerings
[[Tacitus's Germania]] :: A Roman book describing a goddess washed in a secret lake
[[The Bog People]] :: P. V. Glob's book, which made the sacrifice story popular
[[Bog oak]] :: Trees felled thousands of years ago, dug up and carved
[[Bog butter]] :: Wooden tubs of butter, pulled from Irish bogs, some centuries old
`,
  },
  {
    title: "Tollund Man",
    source: "Claude Haiku 5.5 stand-in, prompt 2026-10-14-v2; converted to v3 by script",
    text: `# Tollund Man :: person

> Everyone looks at his face; the seeds in his stomach are the harder puzzle.


+++
[[Goosefoot]] :: thing
[[False flax]] :: thing
[[Flax]] :: thing
[[Hungry gap]] :: concept
[[Facial reconstruction]] :: technique
[[Isotope analysis]] :: technique
[[Pollen analysis]] :: technique
[[Grauballe Man]] :: person
[[Ötzi]] :: person
[[Silkeborg Museum]] :: place
---
Tollund Man is the bog body most people can picture. His eyes are closed, the skin around his face has held its shape, and the stubble on his chin is still there, so he looks less like a relic than someone who has just nodded off. That calm is the part of him most often read as meaning something. A careful reading separates what the bog preserved from what people have since added to it.

^ The tanned, leathery skin you met in [[Bog bodies]] is what keeps a face recognisable this long.

## What the face can and cannot show

[[Silkeborg Museum]] keeps him now, and the face is what most visitors come to see. What survived is skin, stubble and the shape of a face. What did not survive is everything that made it a living face. Nobody can say what colour his eyes were. Tissue under bog-preserved skin usually shrinks and dries, so part of the calm is probably just how a face settles. Nothing in the peat records what he felt in his last minutes.

::: facts
Found :: 1950, by peat cutters in Bjældskovdal bog
Where :: near Tollund, Central Jutland, Denmark
Wearing :: pointed skin cap, belt, leather noose
Died :: about 2,400 years ago, Iron Age
:::

The bog gives physical evidence with a clear answer: what he wore, roughly when he died, and what was in his stomach. Almost everything else is interpretation, and the calm is an interpretation built on how a face looks in a photograph. Whether it reflects acceptance, or whether anything about his last moments can be read from the body at all, is the kind of claim that needs more than a picture.

## The last meal, read carefully

His stomach still held what he ate, which is why his last meal is known at all. The seeds point to barley, mixed with the seeds of weeds such as [[Goosefoot]] and [[False flax]], and the seed of [[Flax]] itself. Nothing shows the weeds were picked for flavour. Weed seeds usually came in with the grain, because grain of that period often went into the pot uncleaned, so the weeds may say more about threshing than about hunger.

^ Flax is one species that gives both linen and seed, so the same crop could have fed people and dressed them.

Whether the meal was a famine food is disputed. Farmers in Britain still call the lean stretch before the new season's crops the [[Hungry gap]], and it is tempting to project that idea more than two thousand years back. That is an inference, not a finding. One stomach records one meal, not a year of eating, and the same seeds could come from a good year's gruel as easily as a bad one's.

## Other faces, other evidence

A face is one kind of evidence, and the others say different things. [[Facial reconstruction]] rebuilds a living face from bone, with averages standing in for flesh, so its features are informed guesses. Tollund's face is real skin, which no reconstruction gets, but it shows a man after death, not in life.

Other tools answer questions the face cannot. [[Isotope analysis]] reads chemical traces in bone and hair, which can reflect diet over months or years, not one meal. [[Pollen analysis]] shows what grew around the bog, but not what was eaten. A fair reading of him would combine several of these, rather than rest on the face alone.

Two other preserved men set the limits. [[Grauballe Man]], found in another Jutland bog in 1952, died in a way his face does not show, because his throat was cut. [[Ötzi]], the glacier mummy from the Alps, has a last meal that is easier to read than Tollund's weeds, ibex meat and einkorn among them, and it still records one meal, not a diet.

The face most people picture is accurate about what the bog kept and quiet about what it lost. Everything beyond that is argument, and the firmest parts of his story are the ones measured, not the ones read off his expression.

===
- [[Grauballe Man]] :: the natural next face, and the one whose death the face does not show. :: person
- [[Seedbank]] :: Seeds can wait in soil for decades, muddying any single field's weeds. :: mechanism
- [[Seed identification]] :: How a scientist tells one tiny seed from its near-twin under a microscope. :: technique
- [[Elling Woman]] :: Found years earlier in the district, and her death is argued over too. :: person
- [[Nydam]] :: A Schleswig bog gave up an oak boat beside a deposit of weapons. :: place
- [[Whipworm]] :: Its eggs survive in ancient remains, so meals can reveal sickness too. :: creature
???
Who decided his face should stand for every bog body?
Can one stomach really tell us what a whole year held?
Would the people who knew him have recognised his face?
&&&
[[Goosefoot]] :: a weed that may once have been grown as a crop.
[[False flax]] :: a weed that looks so like flax it took its name.
[[Flax]] :: one plant that gives both linen cloth and seed for food.
[[Hungry gap]] :: a modern farming term, tempting to project onto ancient hunger.
[[Facial reconstruction]] :: a face rebuilt from bone, with averages standing in for flesh.
[[Isotope analysis]] :: chemical traces that can outlast any single meal.
[[Pollen analysis]] :: pollen grains in peat that map forests of millennia ago.
[[Grauballe Man]] :: the other famous Jutland face, and his throat was cut.
[[Ötzi]] :: a glacier mummy whose final meal survived, ibex meat included.
[[Silkeborg Museum]] :: where a bog body can be seen face to face.
`,
  },
  {
    title: "Bioluminescence",
    source: "Claude Haiku 5.5 stand-in, prompt 2026-10-14-v2; converted to v3 by script",
    text: `# Bioluminescence :: phenomenon
> Living things make their own light with cold chemistry, and one glowing protein now helps scientists watch cells at work.
+++
[[Luciferin]] :: thing
[[Mesopelagic zone]] :: place
[[Photophore]] :: thing
[[Counter-illumination]] :: mechanism
[[Loosejaw dragonfish]] :: creature
[[Vampire squid]] :: creature
[[Hawaiian bobtail squid]] :: creature
[[Vibrio fischeri]] :: creature
[[Honey fungus]] :: creature
[[Synchronous fireflies]] :: phenomenon
[[Aequorea victoria]] :: creature
[[Green fluorescent protein]] :: thing
[[Osamu Shimomura]] :: person
---
A firefly on a summer lawn makes light with no flame, no filament and no electricity. Inside its lantern, a chemical reaction releases energy as a flash. The glow is so cool that the firefly barely warms up. Scientists call this living light, or bioluminescence. It turns up in beetles, fish, squid, mushrooms and bacteria, often in places the sun barely reaches.

## How the light is made

The chemistry is simpler than it sounds. A molecule called [[Luciferin]] reacts with oxygen, and an enzyme called luciferase speeds it up. The reaction leaves its product buzzing with energy. As that product settles down, it lets go of a photon, a tiny packet of light. So little heat is made that scientists call it cold light.
::: figures
90% :: of an old light bulb's energy that becomes heat
40% :: of firefly reactions that end in a flash
:::

## Lights in the dark sea

Dive into the [[Mesopelagic zone]], a twilight layer from about 200 to 1,000 meters down. Sunlight fades to a dim blue here. Animals down there cannot count on the sun, so many carry their own lamps. Those lamps are called [[Photophore|photophores]]. Many fish use them for [[Counter-illumination|counter-illumination]]. They glow on their bellies to match the faint light from above. A predator below looks up and sees no dark outline.

The strangest light belongs to the [[Loosejaw dragonfish]], which makes red light. Few animals down there can see red, so the dragonfish can light up its meal in secret. The [[Vampire squid]] uses light as a decoy. Threatened, it squirts a cloud of glowing mucus that may confuse a predator while it slips away.
^ Light has evolved dozens of times, separately, in animals that are not close relatives.

## Who else glows

Some animals do not make their own light at all. The [[Hawaiian bobtail squid]] houses [[Vibrio fischeri]] bacteria in a light organ near its belly. The squid points that glow downward to match the moonlight above, which erases its shadow. Every morning it vents most of those bacteria, and they regrow over the next day.
^ A single bacterium stays dark; the glow switches on only when enough of them crowd together.

Fungi glow too. A rotting log in a dark forest can shine a faint green. One culprit is the [[Honey fungus]], whose threads spread through the wood. In parts of Southeast Asia, hundreds of fireflies in one mangrove tree can flash in step. It is called [[synchronous flashing|Synchronous fireflies]].

## From jellyfish to lab bench

One of biology's most useful glows comes from a small jellyfish, [[Aequorea victoria]]. Its rim lights up. It uses two proteins as a team. One flashes blue when calcium reaches it. The other catches that blue light and turns it green. The green one, [[Green fluorescent protein]], turned out to be useful far beyond the jellyfish.

The chemist who pinned this down was [[Osamu Shimomura]]. He had to collect a huge number of jellyfish just to get enough protein to study. The discovery then sat quietly for decades, until biologists learned to use it as a tool.
::: timeline
1962 :: Shimomura's team reports the blue and green jellyfish proteins
1994 :: Chalfie shows the green protein lights up genes in worms
2008 :: Shimomura, Chalfie and Tsien share the Nobel Prize in Chemistry
:::

Today a biologist can attach this glow to a gene. Then the cell lights up whenever that gene switches on. The same basic idea, a lamp inside a living thing, runs from a firefly's tail to a lab microscope.
===
- [[Luciferase]] :: The enzyme that makes the flash happen, and the reason labs use its light as a readout :: thing
- [[Coelenterazine]] :: One glowing molecule lights up jellyfish and shrimp from unrelated branches :: thing
- [[Aequorin]] :: The jellyfish protein that flashes when calcium rushes in :: thing
- [[Mosquito Bay]] :: A Puerto Rican bay turns electric blue wherever someone swims or paddles :: place
- [[Flashlight fish]] :: It switches its built-in headlamp off behind a black flap :: creature
- [[Cherenkov radiation]] :: Reactor pools glow blue in water too, but physics, not life, makes it :: phenomenon
???
Why are most ocean glows blue instead of red?
Do any animals flash light to scare off a predator?
Can someone make a plant glow like a firefly?
&&&
[[Luciferin]] :: Its name means light-bearer, and it glows with barely any heat
[[Mesopelagic zone]] :: A dim blue twilight where many animals carry their own lamps
[[Photophore]] :: Some fish have dozens of these lamps, arranged in species-specific patterns
[[Counter-illumination]] :: A glowing belly that erases the shadow a predator would see
[[Loosejaw dragonfish]] :: It hunts with red light that few deep-sea eyes can see
[[Vampire squid]] :: Its name says vampire, but it mostly eats drifting marine snow
[[Hawaiian bobtail squid]] :: A squid that rebuilds its glow every single day
[[Vibrio fischeri]] :: Its glow switches on only when enough of its kind gather
[[Honey fungus]] :: Its glowing threads can light up a rotting log from inside
[[Synchronous fireflies]] :: Hundreds of insects blinking together until the whole tree pulses
[[Aequorea victoria]] :: A jellyfish whose rim glows, using two proteins as a team
[[Green fluorescent protein]] :: Scientists use its green glow to watch genes switch on
[[Osamu Shimomura]] :: A chemist who chased jellyfish glow, then won a Nobel Prize
`,
  },
  {
    title: "Hawaiian bobtail squid",
    source: "Claude Haiku 5.5 stand-in, prompt 2026-10-14-v2; converted to v3 by script",
    text: `# Hawaiian bobtail squid :: creature
> A newborn squid's light organ is empty, so it has to go shopping for its glow.
+++
[[Cilia]] :: mechanism
[[Tracheal cytotoxin]] :: thing
[[Peptidoglycan]] :: thing
[[Mutualism]] :: concept
[[Zooxanthellae]] :: creature
[[Germ-free animal]] :: technique
[[Lunar phase]] :: phenomenon
[[Circadian rhythm]] :: concept
[[Chromatophore]] :: thing
[[Cuttlefish]] :: creature
---
A newborn Hawaiian bobtail squid has an empty light organ. The pouch sits near its belly, and until bacteria arrive it is just a dark little bag. The bacteria do not come from its parents. They live free in the sea, so the squid collects them from the water itself. Tiny [[Cilia|hairs]] on the organ's surface row seawater inward, and any Vibrio fischeri in that water can move in. About two days later, the bacteria release a piece of their [[Peptidoglycan|cell-wall mesh]], a molecule called [[Tracheal cytotoxin]]. That molecule tells the organ to shrink the ciliated structures it used to pull water in.
^ The jellyfish in [[Bioluminescence]] make their own glow; this squid borrows its light from guests it must recruit every generation.

## Matching the sky

The squid does not glow at one fixed brightness. Its light is tuned to how bright the sky is above, and the moon does most of the changing. A bright moon lights the water, so the glow turns up to match. When the sky is dark, the glow turns down. Across the [[Lunar phase|moon's phases]], the squid's light keeps pace with the sky, night after night.

Hardware does the rest. The light organ has a lens that focuses the glow downward, and a reflector that sends stray light the same way. Over the glow sits an iris, like the one in your eye, that opens and shuts. A wider opening lets out more light, and a narrow one lets out less. That hardware is what makes the shadow trick work.

## Every morning, a reset

At dawn, the squid vents roughly 95 percent of its bacteria into the water, and those drift off into the sea where a newborn could collect them. The few that stay behind are enough. They divide through the day until the organ is full again by night. Both the squid's tissue and its bacteria follow a [[Circadian rhythm|24-hour rhythm]], so the reset is built into the partnership.
::: facts
Home :: shallow sandy lagoons around Hawaii
Daytime :: buried under the sand
Night :: rises to hunt small shrimp
Name :: a stubby body, like a cut-off tail
:::

This is a [[Mutualism|mutual deal]]: the bacteria get a sheltered home, and the squid gets a glow it could never make on its own. Corals strike a similar bargain with tiny algae called [[Zooxanthellae]] that feed them. When stressed, corals expel their partners and turn white.

## A glow you can switch off

Researchers can raise these squid in seawater scrubbed clean of bacteria. Animals kept this way are called [[Germ-free animal|germ-free]]. Without partners, the light organ does not fully develop, so the squid cannot glow. Add the bacteria back and the organ changes shape, which shows who does the building. It makes a clean experiment: add or remove the partner and watch the organ respond.

Its own skin is busy too. It carries [[Chromatophore|pigment cells]] like those of its cousin the [[Cuttlefish]], famous for flashing patterns across its skin. None of that makes light, though. The glow is always the guests' work.
===
- [[Quorum sensing]] :: It explains how the bacteria know when they are crowded enough to switch the glow on :: mechanism
- [[Tracheal cytotoxin]] :: A bacterial fragment that tells the squid's light organ to shrink its cilia :: thing
- [[Mimic octopus]] :: This cephalopod copies lionfish and sea snakes with skin and body tricks :: creature
- [[Chambered nautilus]] :: A shelled cephalopod that rises and sinks by adjusting gas in its chambers :: creature
- [[Cholera]] :: The squid's glowing bacteria share a genus with the germ that causes cholera :: thing
- [[Dazzle camouflage]] :: Warship zigzag paint broke up outlines, much like the squid erases shadows :: technique
???
How does a squid know how bright the moon is tonight?
Could its bacteria glow without a squid around?
Why does it throw most of its partners away every morning?
&&&
[[Cilia]] :: Hairs that row seawater inside, bringing in the squid's glow
[[Tracheal cytotoxin]] :: A bacterial fragment that rewires a squid, named for windpipe damage
[[Peptidoglycan]] :: Bacterial armour mesh that your immune system also learns to spot
[[Mutualism]] :: A partnership so close the squid rebuilds it daily
[[Zooxanthellae]] :: Algae that feed corals, and whose exit leaves them bleached
[[Germ-free animal]] :: Raised with no microbes, to show what the microbes actually do
[[Lunar phase]] :: The Moon's monthly shape-shift, and a glow that follows its brightness
[[Circadian rhythm]] :: A body clock that keeps ticking even in total darkness
[[Chromatophore]] :: Pigment sacs that stretch open in a blink, like tiny curtains
[[Cuttlefish]] :: Masters of skin shows, and cousins of the bobtail squid
`,
  },
  {
    title: "Tulip mania",
    source: "Claude Haiku 5.5 stand-in, prompt 2026-10-14-v2; converted to v3 by script",
    text: `# Tulip mania :: event
> In 1637 Dutch traders were buying and selling tulip bulbs still buried in the soil, and nobody agreed what they were worth.
+++
[[Carolus Clusius]] :: person
[[Ogier Ghiselin de Busbecq]] :: person
[[Leiden Botanical Garden]] :: place
[[Semper Augustus]] :: thing
[[Tulip breaking]] :: phenomenon
[[Windhandel]] :: concept
[[South Sea bubble]] :: event
[[Extraordinary Popular Delusions and the Madness of Crowds]] :: work
[[Tulip Era]] :: era
[[Dutch auction]] :: technique
[[Dutch East India Company]] :: thing
[[Keukenhof]] :: place

---

Few flowers have caused as much commotion as the tulip. Wild tulips grow from Anatolia to Central Asia, and the Ottoman court prized them long before Europe noticed. In the 1630s the Dutch Republic turned the bulb into a speculative prize, with contracts changing hands in taverns while the bulbs were still underground. Tulip mania is also one of the most retold stories in economic history.

^ The word tulip probably comes from the Turkish for turban, which the flower's bloom was said to resemble.

## An imported flower

The flower's journey west ran through diplomacy. [[Ogier Ghiselin de Busbecq|Busbecq]], the Habsburg envoy at Constantinople, admired the flowers in Ottoman gardens, and his letters are still read as eyewitness accounts of the court. Bulbs then reached the [[Leiden Botanical Garden|botanic garden at Leiden]], where the botanist [[Carolus Clusius]] catalogued them with care.

Clusius shared bulbs with correspondents across Europe, and a popular story says thieves raided his garden for them. The tale is probably embellished, but tulips did spread quickly into Dutch hands, where rich merchants paid for rare varieties. The Ottomans, who had grown tulips for generations, staged their own craze, the [[Tulip Era]], some eighty years after the Dutch crash, with illuminated garden parties in Istanbul.

^ A tulip grown from seed can take several years to flower, so every new colour was a long wait.

## Broken colours

What made a tulip valuable was usually its petals. Some plants produced feathers and flames of colour on a white or yellow ground, an effect growers called [[Tulip breaking]]. The patterns came from a virus that no one could identify in the 1630s. Infected bulbs grew weaker, and aphids carried the infection from plant to plant. Because the pattern came from the infection rather than the seed, it could not be bred on purpose.

The rarest striped varieties commanded the highest prices. The most celebrated was [[Semper Augustus]], white flushed with red, and its bulbs were reported to sell for thousands of guilders at the peak. Historians still debate how typical such prices were. Buyers were paying for colours that no bulb could promise.

::: timeline
1550s :: Bulbs reach Vienna from Constantinople
1593 :: Clusius starts growing tulips at Leiden's new botanical garden
1636 :: Speculation in bulbs reaches its height in Dutch towns
February 1637 :: Buyers stop turning up, and prices collapse
1841 :: Charles Mackay's popular book turns the crash into a cautionary legend
1989 :: Economist Peter Garber argues the boom was less mad than legend
:::

## Wind trade and the crash

By the 1630s bulbs were traded in taverns, often months before anyone could lift them. Dealers signed contracts for bulbs due at the summer lifting, and the Dutch called this [[Windhandel]], or wind trade, because the goods did not yet exist. Many traders were not gardeners at all. They hoped to resell before the price turned, so a single contract could change hands several times.

When the market broke, contracts that had seemed valid became disputes, and the authorities were reluctant to enforce them. A settlement reportedly let buyers escape for 3.5 per cent of the contract price, and many contracts were never honoured. The Dutch were no strangers to paper wealth: Amsterdam's exchange already traded shares in the [[Dutch East India Company]]. Less than a century later, London's [[South Sea bubble]] repeated the pattern.

::: myth
Myth :: Whole Dutch families were ruined when the bulb market crashed.
Actually :: The trade was narrow, and there is little evidence that many families were ruined.
:::

## How the legend grew

For much of the nineteenth century the tulip story served as a warning. Its most influential telling is [[Extraordinary Popular Delusions and the Madness of Crowds]], a book that gathered earlier accounts as proof that crowds go mad. Later historians have been less sure. Anne Goldgar's 2007 study argues that honour and contract law mattered as much as greed, and that the market was far narrower than the legend suggests.

Tulips never stopped being a business. The [[Keukenhof]] garden at Lisse plants millions of bulbs each autumn for its spring display, and the country's flower markets still sell by a falling-price [[Dutch auction]]. The flower that started the story still fills a park every spring, which is a quieter ending than the legend.


===
- [[Tulip breaking]] :: the virus behind the stripes, and why no grower could command the result :: phenomenon
- [[Semper Augustus]] :: The white-and-red tulip that became the boom's most prized bulb :: thing
- [[Windhandel]] :: Dealers sold bulbs still underground and called it trading in wind :: concept
- [[South Sea bubble]] :: London's 1720 share frenzy, where Parliament investigated the ruin that followed :: event
- [[Dutch auction]] :: The falling-price sale Dutch flower markets still run on a ticking clock :: technique
- [[Green peach aphid]] :: The aphids that spread the tulip virus are often born already pregnant :: creature

???
Why would a virus make a tulip more valuable?
Did ordinary Dutch families really lose their homes?
Why did the Ottomans prize tulips long before Europe?

&&&
[[Carolus Clusius]] :: A botanist whose garden bulbs may have been stolen by thieves
[[Ogier Ghiselin de Busbecq]] :: An envoy whose eyewitness letters from Constantinople are still read today
[[Leiden Botanical Garden]] :: One of the world's oldest botanical gardens, founded to teach medicine
[[Semper Augustus]] :: A white tulip with red flames, the boom's most sought-after bulb
[[Tulip breaking]] :: A virus that painted petals in stripes and flames, unpredictably
[[Windhandel]] :: Contracts for bulbs still underground, sold before anyone saw a bloom
[[South Sea bubble]] :: London's 1720 share frenzy, and the ruin that Parliament investigated
[[Extraordinary Popular Delusions and the Madness of Crowds]] :: The 1841 book that turned a flower crash into a legend
[[Tulip Era]] :: Istanbul's own tulip craze, eighty years on, with lantern-lit garden parties
[[Dutch auction]] :: A falling-price sale that ticks down until someone bids
[[Dutch East India Company]] :: Its shares changed hands on Amsterdam's exchange during the boom
[[Keukenhof]] :: Lisse's spring garden, where millions of bulbs are planted each autumn
`,
  },
  {
    title: "Mantis shrimp vision",
    source: "Claude Haiku 5.5 stand-in, prompt 2026-10-14-v2; converted to v3 by script",
    text: `# Mantis shrimp vision :: mechanism
> Each eye on a mantis shrimp moves alone, and the animal can read a kind of light that few creatures can detect.
+++
[[Compound eye]] :: thing
[[Ommatidium]] :: thing
[[Peacock mantis shrimp]] :: creature
[[Polarised light]] :: phenomenon
[[Circular polarisation]] :: phenomenon
[[Birefringence]] :: mechanism
[[Quarter-wave plate]] :: thing
[[Opsin]] :: thing
[[Trichromacy]] :: concept
[[Ultraviolet vision]] :: concept
[[Sky compass]] :: mechanism
[[Colour recognition]] :: mystery
---
A mantis shrimp is not a shrimp. It belongs to the stomatopods, a separate order of crustaceans, and its eyes are its most striking feature. They sit on mobile stalks, each able to turn on its own, so one animal can watch two directions at once. Each eye is a [[Compound eye]] built from thousands of [[ommatidia|Ommatidium]], each one sampling a small patch of the scene. Much of the research comes from the [[Peacock mantis shrimp]], a brightly coloured species studied for decades.
^ The club-armed smasher also makes light: the cavitation bubble behind its strike flashes as it collapses.

## Units and receptors

The sensors inside each unit are where the story gets strange. Each ommatidium holds photoreceptor cells, and in mantis shrimp they come in many kinds, each built around its own [[Opsin|light-sensitive protein]]. An opsin is tuned to a band of wavelengths, so the kind of opsin in a cell decides what that cell can report. Across the middle of each eye runs a horizontal strip called the midband, where the most specialised receptors cluster.

The range also reaches past the violet end. Many of the receptor types respond to [[Ultraviolet vision|ultraviolet]], a band that bees and many birds also see, so parts of a scene invisible to us may be bright to the animal.

## Colour without comparison

Our own colour sense, [[Trichromacy]], works by comparison: the brain weighs signals from a handful of cone types against one another, and the balance is what we experience as hue. A mantis shrimp seems to do something else. A 2014 paper in Science argued that the animals recognise colours directly, with each receptor type acting like a label rather than a yardstick. Whether [[Colour recognition]] is the whole answer is still argued over.
::: myth
Myth :: mantis shrimp see more colours than any other animal
Actually :: they have many receptor types, but tests suggest they tell close shades apart poorly
:::

If that labelling account is right, the interesting question moves from how many colours the animal sees to what the labels are for, and nobody has a settled answer yet.

## Light that spins

Light can also vibrate within one fixed plane, a property called [[Polarised light]], and the sky carries plenty of it. The other kind is [[Circular polarisation|circular polarisation]], in which the electric field turns like a corkscrew as the wave travels. Few eyes can detect it, and the mantis shrimp is one of the best-documented exceptions.
::: compare Mantis shrimp | Human
Colour receptor types :: about 12 in the peacock | three cone types
Ultraviolet sensing :: yes | blocked by the lens
Circular polarisation :: detected | not detected
:::

Detecting that spin takes hardware. A receptor that responds only to straight-line polarisation would barely register a corkscrew wave, so the eye appears to carry a layer that acts as a [[Quarter-wave plate]], turning the spinning light into a straight-line form the receptors can use. Such layers work through [[Birefringence]], in which a material makes the two halves of a light wave travel at different speeds.
^ Many cinema 3D systems send each eye its own picture in opposite circular polarisations, the property this shrimp can read.

Other animals read the same sky. Bees and many other insects use the pattern of polarised skylight to work out where the sun is, which lets them steer even when the sun itself is hidden. That is the work of a [[Sky compass]], and the contrast is useful: insect sky compasses need only the straight-line kind, while this shrimp also reads the spinning kind.

Whether any of this becomes anything like a picture is another matter. The eyes clearly register polarisation, colour and ultraviolet, but how the brain fuses those signals into a view of the world remains largely unknown.

===
- [[Compound eye]] :: the next step down, since everything on this page is built on its design. :: thing
- [[Rhabdom]] :: the light-guiding rod where each receptor actually catches photons :: thing
- [[Retinal]] :: the small molecule that changes shape the instant light strikes it :: thing
- [[Cuttlefish]] :: one photoreceptor type, yet they camouflage against colourful backgrounds :: creature
- [[Waggle dance]] :: a dance that encodes a flower patch's direction relative to the sun :: technique
- [[Sonoluminescence]] :: the flash from a punching club is light made by a collapsing bubble :: phenomenon
???
Why do mantis shrimp have so many colour receptor types?
Do mantis shrimp use polarised signals to talk to each other?
How do insects tell where the sun is when it is hidden?
&&&
[[Compound eye]] :: a single picture stitched together from thousands of tiny lenses.
[[Ommatidium]] :: one lens and its light-sensing cells, copied across the whole eye.
[[Peacock mantis shrimp]] :: a colourful shrimp whose eyes read the spinning kind of light.
[[Polarised light]] :: a property of light that insects use to find their bearings.
[[Circular polarisation]] :: a spin in light that few eyes ever register.
[[Birefringence]] :: why a calcite crystal shows two images of one object.
[[Quarter-wave plate]] :: a sheet thinner than a millimetre that rewrites light's spin.
[[Opsin]] :: the protein whose tiny shape change starts every act of seeing.
[[Trichromacy]] :: how three colour channels can separate a huge range of hues.
[[Ultraviolet vision]] :: a sense many animals have, which our lenses filter out.
[[Sky compass]] :: how insects locate the sun from sky polarisation, even when hidden.
[[Colour recognition]] :: a debated idea that some animals identify colours without comparing them.
`,
  },
  {
    title: "Leidenfrost effect",
    source: "Claude Haiku 5.5 stand-in, prompt 2026-10-14-v2; converted to v3 by script",
    text: `# Leidenfrost effect :: phenomenon
> A drop on a red-hot pan floats on its own steam, and the reason it survives is stranger still.
+++
[[Spheroidal state]] :: concept
[[Film boiling]] :: phenomenon
[[Nucleate boiling]] :: phenomenon
[[Boiling curve]] :: concept
[[Critical heat flux]] :: mechanism
[[Quenching]] :: technique
[[Martensite]] :: thing
[[Liquid nitrogen]] :: thing
[[Leidenfrost ratchet]] :: mechanism
[[Loss-of-coolant accident]] :: event
[[Hovercraft]] :: thing
[[Dry ice]] :: thing

---

Drip water onto a pan far hotter than boiling and it refuses to lie still. It skids, rolls and pirouettes, and it survives far longer than common sense allows. Johann Gottlob Leidenfrost, a German physician, described the behaviour in 1756 after watching drops on a red-hot iron spoon, but the explanation took much longer to settle. The drop is barely touching the metal. It sits on a cushion of its own vapour, and nearly everything strange about the effect follows from that one thin layer.

^ Here the film is steam, not the water-like skin that [[Ice friction]] describes on ice, but it is a thin layer doing the same slippery work.

## Standing on its own steam

Ordinary boiling needs contact: liquid wets the hot metal, and bubbles nucleate on it. The Leidenfrost drop has none of that. Physicists call the regime [[film boiling|Film boiling]], because the vapour forms one continuous layer instead of the scattered bubbles of [[nucleate boiling|Nucleate boiling]], the kettle's everyday mode. Nineteenth-century experimenters called it the [[spheroidal state|Spheroidal state]] after the round drops it produced.

::: steps
Landing :: The drop touches metal well above water's boiling point.
Skin :: Its underside vaporises into a layer that separates drop from metal.
Lift :: Vapour pressure raises the drop on that layer.
Glide :: The drop slides and spins on the vapour leaking from beneath it.
Collapse :: Below the Leidenfrost point the film breaks and the drop boils violently.
:::

Vapour conducts heat far worse than either liquid water or metal, so heat from the pan has to squeeze across a gap of gas before it reaches the water. That gap is why a drop lingers far longer than it would on a cooler pan, evaporating slowly from its surface rather than boiling away in a rush. Any tilt or uneven gap lets more vapour escape from one side, so the drop drifts the other way. A [[hovercraft|Hovercraft]] uses the same principle, a cushion of gas that lifts something heavy, with pumped air in place of boiled water.

## The dip in the cooling curve

Engineers plot how fast a surface sheds heat against how far it sits above the liquid's boiling point, and the result is the [[boiling curve|Boiling curve]]. Heat flow climbs steeply, peaks at [[critical heat flux|Critical heat flux]], then collapses as the vapour film takes over. The curve bottoms out at the Leidenfrost point, where a surface cools least effectively of all. Hotter still, heat flow climbs again, because a very hot metal radiates straight across the vapour gap.

^ Water boils at 100 degrees Celsius at sea level, but a drop only floats once a smooth metal reaches about 200 degrees Celsius.

This dip matters to anyone who hardens steel. In [[quenching|Quenching]], red-hot steel plunged into water first sits inside a vapour blanket, and cooling in that stage is slow. Metallurgists stir the bath or add polymers to break the blanket up, because wherever the blanket lingers the metal cools late and hardens unevenly. Steel that cools fast enough ends up as [[martensite|Martensite]], a crystal that traps carbon and makes the metal hard.

## Where it shows up

You do not need a stove to see it. [[Liquid nitrogen]] boils at minus 196 degrees Celsius, yet drops of it skitter across a room-temperature metal plate on their own vapour, much as water does on a pan. [[Dry ice]] makes a rougher cousin of the trick on water, skidding about on the gas it sheds.

Researchers have also learned to steer the effect. In 2006 a team showed that a Leidenfrost drop on a surface cut with asymmetric sawtooth ridges travels in one direction with no push at all, a trick known as a [[Leidenfrost ratchet]].

The same threshold matters in nuclear safety. If a reactor loses its coolant, the fuel rods can overheat, and once they are above the Leidenfrost point, returning water has to fight through a vapour film before it can rewet them. Safety analyses of a [[loss-of-coolant accident|Loss-of-coolant accident]] track that surface temperature closely.


===
- [[Hovercraft]] :: The same cushion of gas, scaled up to a vehicle that crosses land and water. :: thing
- [[Leidenfrost point]] :: The temperature where floating starts, and what can shift it :: concept
- [[Quench front]] :: The moving line where water finally rewets a superheated fuel rod :: mechanism
- [[Superheating]] :: Microwaved water can sit above boiling, then erupt when jostled :: phenomenon
- [[Cavitation]] :: Bubbles that form and collapse in water fast enough to pit propellers :: phenomenon
- [[Meissner effect]] :: Levitation with nothing touching it, but by expelling magnetic fields instead :: mechanism

???
What decides the exact temperature at which a drop starts floating?
Could a patterned surface steer a drop in one chosen direction?
Why can a hotter pan cool water faster than a cooler one?

&&&
[[Spheroidal state]] :: A rival name for the same state, born from round drops.
[[Film boiling]] :: Boiling that stops bubbling and starts hiding behind a vapour skin.
[[Nucleate boiling]] :: Kettle bubbling, and why it beats a vapour skin at cooling.
[[Boiling curve]] :: A single graph that hides a dip where cooling gets worse.
[[Critical heat flux]] :: The peak of cooling, past which a surface can burn out.
[[Quenching]] :: Why steel's hardness depends on a few seconds of vapour.
[[Martensite]] :: Hard steel's signature phase, locked in by sudden cooling.
[[Liquid nitrogen]] :: A liquid so cold that a room-temperature plate keeps it dancing.
[[Leidenfrost ratchet]] :: A drop that crosses a sawtooth surface with no push.
[[Loss-of-coolant accident]] :: Where the same vapour film threatens a reactor's cooling.
[[Hovercraft]] :: A vehicle skimming land and water on nothing but pumped air.
[[Dry ice]] :: A solid that skids over water on its own escaping gas.
`,
  },
  {
    title: "Kowloon Walled City",
    source: "Claude Sonnet 5.5, the live writer, split 2026-12-23",
    text: `# Kowloon Walled City :: place
> A fortress the size of a few football pitches became a vertical neighborhood of tens of thousands, outside anyone's law.
!!!
Peak population :: About 33,000 residents
Density :: About 1.2 million per km²
Demolished :: Completed in 1994
---
Kowloon Walled City was a single block in Hong Kong, 2.6 hectares, where about 33,000 people lived stacked in hand-built towers up to fourteen storeys high, sealed together so tightly that sunlight rarely reached the alleys. Britain and China each claimed it and neither governed it, so for decades it ran on its own improvised rules.

## How a Fort Became Nobody's Land

The 1898 lease gave Britain the New Territories for 99 years but carved out the old fort, where China could keep its officials so long as they stayed out of Hong Kong's defence. A year later Governor [[Henry Blake|Henry Blake (colonial administrator)|person]] suspected the viceroy of Canton of arming local resistance, and on 14 April 1899 British troops stormed the walls. They found the soldiers long gone, with only a mandarin and 150 residents left to be conquered.

Britain then claimed the place and mostly ignored it. A 1915 map labelled it "Chinese Town," and tourists came to gawk. When Hong Kong announced demolition plans in 1933, the Nationalist government in China protested, and the argument ran on until the Japanese war ended it.

## Life Inside the Maze

Rooftops were the one place with light, so that was where children played and laundry dried. A ladder network let you cross them, with the [[Kai Tak Airport|Kai Tak Airport|place]] approach roaring overhead; jets passed low enough that the buildings were capped at fourteen storeys. Below, the alleys ran in permanent dusk, with water dripping from the pipes laced above them.

Because the city was outside licensing rules, it drew [[unlicensed dentists|Dentistry|concept]] whose signs lined one street, along with doctors who could practise there without risk. Small factories made fishballs, noodles and plastic goods in rooms barely larger than a bed.

## Triads, Raids, and Demolition

For two decades the [[14K|14K (triad)|concept]] and [[Sun Yee On|Sun Yee On|concept]] ran the brothels, gambling parlours and opium dens, and police entered only in large groups. The turn came in 1973 and 1974, when over 3,500 raids brought more than 2,500 arrests and some 1,800 kilograms of drugs. Younger residents backed the police, and by 1983 the district commander called the crime under control.

Then came the buyout. Britain and China agreed in 1984 to clear the place, and the compensation bill reached HK$2.7 billion, paid out through evictions finished in 1992. Demolition ran from March 1993 to April 1994, and the site became a park.

===
- [[Sino-British Joint Declaration]] :: Britain's 1984 deal with China never named the Walled City, which stayed legally awkward :: event
- [[Kowloon Walled City Park]] :: A Jiangnan-style garden now sits where the dense tenements stood, with the old yamen preserved :: place
- [[Triad (organized crime)]] :: Gangs like the 14K ran gambling and drug dens inside the city's alleys :: concept
- [[Greg Girard]] :: A Canadian photographer spent years documenting the city's rooftops and lightless alleys before demolition :: person
- [[Hashima Island]] :: A Japanese coal island crammed with concrete apartments, abandoned in 1974 and now a ruin :: place
- [[Enclave]] :: A patch of land that nobody could quite govern, like Baarle-Hertog, split into dozens of border pieces :: concept
???
Why did neither Britain nor China govern the Walled City?
How many people lived in Kowloon Walled City at its peak?
Why did the Hong Kong government finally demolish Kowloon Walled City?


&&&
[[Dentistry]] :: Dentistry's earliest evidence predates written history by tens of thousands of years
[[14K (triad)]] :: Its roughly 20,000 members are split into thirty subgroups, making it the world's second-largest triad
[[Sun Yee On]] :: Its more than 25,000 members reportedly operate across the UK, United States, France, and Belgium
`,
  },
  {
    title: "Victorian pigeon fanciers",
    source: "Claude Sonnet 5.5, the live writer, split 2026-12-23",
    text: `# Victorian pigeon fanciers :: era
> Charles Darwin joined London's pigeon clubs, bred birds in his garden, and boiled them down to skeletons for evidence.
!!!
Era :: Roughly 1837–1901
Signature breed :: Fancy pigeons, shaped by selective breeding
Key influence :: Darwin kept and bred fancy pigeons
---
In Victorian Britain, thousands of working men and gentlemen alike bred pigeons for shape, not for flight or meat: tumblers that somersaulted backward, pouters that inflated their crops like footballs, carriers wearing great knobs of wattle over the beak. They met in pub back rooms to judge birds by the fraction of an inch, and Darwin kept company with them, hunting [[artificial selection|Artificial selection|concept]] close up.

## Darwin's Pigeon Loft at Down House

Around 1855 Darwin built a loft in the grounds of Down House and filled it with fantails, pouters, tumblers and carriers. He joined two London pigeon clubs, and his letters show him pestering breeders for birds, tips and skins. When a bird died he cleaned and boiled it, then laid out the bones to compare, and the skeletons of different breeds varied far more than anyone expected.

The point was an argument. Every breed descended from the wild rock dove, yet fanciers had made forms that differed more than separate wild species do. If a few decades of picking parents could do that, [[natural selection|Natural selection|mechanism]] over ages looked plausible, and the opening chapter of *On the Origin of Species* is built on exactly this.

^ Darwin's friend William Tegetmeier, a poultry and pigeon expert, supplied him with birds and introductions to the breeders.

## Breeds Bred Past Plausibility

Fanciers pushed each breed's signature feature as far as a living bird could carry it. The English carrier grew wattle around the beak and eyes until the flesh stood in heavy, powdery-white lumps, and the best birds could barely see past them. The pouter swallowed air to puff its crop into a globe, and fanciers selected for a longer body and legs to carry it, the way a gardener might breed a taller sunflower.

Standards written down in the clubs awarded points for each feature, so a judge could mark a fantail's tail by the number of feathers, which in good birds ran past thirty, against the wild rock dove's twelve. Tumblers were bred to flip backward in the air; some strains tumbled so readily they could barely hold a straight line to the loft.

## Clubs, Shows and Crystal Palace Prizes

Fanciers gathered in pub back rooms, where a landlord might give over a upstairs room and a few trestle tables to a show. Darwin's own club, the [[Philoperisteron Society|Philoperisteron Society|thing]], was a London institution of this kind, and its name is Greek for "lover of pigeons." Bigger exhibitions moved into the [[Crystal Palace|Crystal Palace|place]] at Sydenham, where birds sat in rows of wire pens for judges to walk.

::: compare Pub show | Crystal Palace show
Setting :: Back room, shared with the regulars | Iron-and-glass exhibition hall
Crowd :: Local tradesmen and weavers | Crowds from across the country
Prize :: A pot, or a small purse | A medal and a name in the press
:::

The hobby cut across class in a way little else did. [[Queen Victoria|Victoria (queen)|person]] kept a loft of her own, and she favored the [[Jacobin|Jacobin (pigeon)|creature]], whose reversed feathers fall around the head like a monk's cowl. A mill hand with a good pair of birds could meet a lord at the pens.

===
- [[Charles Darwin]] :: He joined London pigeon clubs and bred fantails to test natural selection :: person
- [[Pouter pigeon]] :: Breeders prize a crop inflated like a balloon, which the bird holds in deliberately :: creature
- [[Homing pigeon]] :: Homing pigeons were once called "war pigeons" and used to carry wartime messages :: mystery
- [[Passenger pigeon]] :: Genetic analysis showed it was more closely related to Patagioenas than to the mourning dove :: creature
- [[Tulip mania]] :: Another collecting craze where ordinary people paid absurd sums for living ornaments :: event
- [[Pigeon post during the Siege of Paris]] :: Balloons carried birds out; microfilmed messages came back, thousands per bird :: event
???
How did Darwin use pigeon breeding to support his theory of evolution?
Why do homing pigeons find their way home from hundreds of miles away?
Which pigeon breeds did Victorian fanciers prize most, and why?


&&&
[[Artificial selection]] :: Darwin opened On the Origin of Species by studying pigeon breeding
[[Natural selection]] :: Darwin coined "natural selection" by contrasting it with human breeding
[[Crystal Palace]] :: 293,000 glass panes made the building an unprecedented glass wonder for its era
[[Victoria (queen)]] :: Victoria's reign lasted 63 years, longer than any predecessor, defining an entire era of British history
[[Jacobin (pigeon)]] :: Jacobin pigeons wear a feathered hood that resembles the robes of Jacobin monks
`,
  },
  {
    title: "Voyager Golden Record",
    source: "Claude Sonnet 5.5, the live writer, split 2026-12-23",
    text: `# Voyager Golden Record :: thing
> Two gold-plated copper discs, bolted to the outside of spacecraft now between the stars, carry a hand-picked portrait of Earth.
!!!
Launched aboard :: Voyagers 1 and 2 (1977)
Image count :: 116 images plus one calibration
---
Each [[Voyager 1|Voyager 1|thing]] and [[Voyager 2|Voyager 2|thing]] carries a twelve-inch phonograph record in an aluminum jacket, with a cartridge and needle clipped alongside and instructions engraved on the cover in symbols. Playing it back means turning grooves into sound, and into pictures encoded as audio. A committee under [[Carl Sagan|Carl Sagan|person]] spent about a year choosing what went on.

## Playing a Record Without Hardware

The cover has to teach a stranger to run a turntable using only physics. A drawing of the stylus sits on the disc at the correct starting groove, and around it is a binary number giving the time of one turn, 3.6 seconds, counted in ticks of the [[hydrogen spin-flip transition|Hydrogen line|phenomenon]], a clock any civilization with atoms should share. The disc plays from the outside in.

The pictures arrive as sound. Each image is a column of brightness read off as a wiggling voltage, repeated 512 times, and a finder who feeds the audio into a screen will first see a circle. If it comes out an oval, the speed is wrong.

## Sagan's Committee Fills Forty Minutes

The committee's most quoted fight was over a single song. Alan Lomax, the folklorist, thought rock and roll was adolescent and wanted [[Chuck Berry|Chuck Berry|person]]'s "Johnny B. Goode" kept off; Sagan's answer was that there are a lot of adolescents on the planet. It went on, sitting alongside Bach, Mozart and Stravinsky, [[Blind Willie Johnson|Blind Willie Johnson|person]]'s wordless slide-guitar moan, and a Bulgarian shepherdess singing at full volume.

The greetings were gathered in 55 languages, from ancient Sumerian to modern speech. The sounds of Earth ran from surf and thunder to laughter, which was Sagan's own, and a recording of [[humpback whale song|Humpback whale song|phenomenon]] from [[Roger Payne|Roger Payne|person]]'s 1970 album. Ann Druyan's brainwaves went on too, an hour of her thinking about history and falling in love, squeezed into one minute.

^ Valya Balkanska's "Izlel e Delyo Haydutin" was already traveling in a very different direction before the committee chose it; it had been a Bulgarian folk song for generations.

## Gold, Uranium, and 40,000 Years

The disk itself is copper, plated with nickel and then gold, and its aluminum jacket carries a small patch of ultra-pure [[uranium-238|Uranium-238|thing]]. That isotope decays with a half-life of about 4.5 billion years, so a finder who measures how much has turned to other elements can work out how long the record has been drifting. The clock was built to be read by someone who has never heard of a calendar.

Nobody aimed the probes at a destination. In roughly 40,000 years Voyager 1 will pass the red dwarf [[Gliese 445|Gliese 445|thing]] at under two light-years, and Voyager 2 will pass [[Ross 248|Ross 248|thing]]. Ten backup records survive on Earth, among them one at the Library of Congress and one given to President Carter.

===
- [[Ann Druyan]] :: Recorded her own brain waves and heartbeat for the record shortly after falling in love with Sagan :: person
- [[Pale Blue Dot]] :: Voyager 1's 1990 photo of Earth as a speck, taken at Sagan's urging :: work
- [[Phonograph]] :: Edison's phonograph first recorded sound onto tinfoil in 1877 :: thing
- [[Arecibo message]] :: A 1974 radio signal beamed at a star cluster, designed by many of the same people :: event
- [[Pulsar map]] :: Etched on the cover, it locates the Sun using the clock-like spin rates of fourteen pulsars :: concept
- [[Voyager 1]] :: Voyager 1 is the most distant human-made object, at 173 AU and still reporting back :: thing
???
How long will the Golden Record last in interstellar space?
Who decided which sounds and songs went on the Voyager Golden Record?
How would an alien find and play the Voyager Golden Record?
&&&
[[Voyager 1]] :: Voyager 1 is the most distant human-made object, at 173 AU and still reporting back
[[Voyager 2]] :: Voyager 2 is the only spacecraft to have visited Uranus and Neptune
[[Carl Sagan]] :: Carl Sagan proposed the Pale Blue Dot photo of Earth, taken by Voyager 1
[[Hydrogen line]] :: A single electron's spin flip emits radio waves that pierce cosmic dust opaque to light
[[Chuck Berry]] :: Quit a reformatory at 21 and became rock's "Father" with "Johnny B. Goode."
[[Blind Willie Johnson]] :: Sang gospel blues from street corners, yet his records sold well and he died poor
[[Uranium-238]] :: Uranium-238 has a half-life of 4.463 billion years, roughly the age of Earth itself, and produces about 40% of Earth's internal heat
[[Gliese 445]] :: Gliese 445 is an M-type main sequence star in Camelopardalis, a northern circumpolar constellation
`,
  },
  {
    title: "Rosalind Franklin",
    source: "Claude Sonnet 5.5, the live writer, split 2026-12-23",
    text: `# Rosalind Franklin :: person
> She X-rayed DNA so well that her best photograph let two other men see its shape, and she never knew.
!!!
Lifespan :: 37 years (1920–1958)
Field :: Chemistry and X-ray crystallography
Key contribution :: Helped reveal DNA's double helix
---
Rosalind Franklin was an English chemist who spent her short career pointing X-ray beams at stubborn, tangled materials: coal, graphite, viruses, and DNA. Her sharpest image of the double helix, [[Photo 51|Photo 51|thing]], reached [[James Watson|James Watson|person]] and [[Francis Crick|Francis Crick|person]] without her say-so. She died of cancer at thirty-seven, four years before their Nobel Prize.

## Fibres, Holes in Coal, Paris

Franklin's war work was on coal: how its microscopic pores let gas through, and why some coals turned to graphite when heated and others never did. She called the two kinds graphitising and non-graphitising carbon, and the terms are still used. When the war ended she asked a family friend, Adrienne Weill, to find her a job for "a physical chemist who knows very little physical chemistry, but quite a lot about the holes in coal."

The answer was [[Jacques Mering|Jacques Mering|person]], whose Paris laboratory used [[X-ray diffraction|X-ray diffraction|technique]] on rayon and other materials with no neat crystal lattice, and she joined him in 1947. Fuzzy, disordered samples gave fuzzy patterns, and Mering taught her to read them anyway. In London four years later she turned that skill on DNA fibres.

## Photo 51 and the Hallway

Franklin's student Raymond Gosling took the picture in 1952, holding a bundle of DNA fibres in a humid chamber so the molecule stayed in its wet B form, then exposing it to X-rays for around a hundred hours. The result was a cross of dark smears that reads, to anyone who knows how, as a helix. In January 1953, with Franklin preparing to leave King's for Birkbeck, [[Maurice Wilkins|Maurice Wilkins|person]] showed the print to Watson. Whether Wilkins took it without her knowledge or got it from Gosling, who was handing over work, is disputed.

Weeks earlier, [[Max Perutz|Max Perutz|person]] had passed Crick a [[Medical Research Council|Medical Research Council|thing]] committee report carrying the King's group's numbers, including Franklin's measurements of the molecule's repeat and symmetry. Perutz later called himself "inexperienced and casual in administrative matters". Crick and Watson began building their model in February 1953.

^ Watson had sat through Franklin's November 1951 talk on DNA but did not write down her numbers, and later admitted he had not understood them.

## Tobacco Mosaic and Brussels

At Birkbeck, Franklin turned to the [[tobacco mosaic virus|Tobacco mosaic virus|thing]], and found that every particle was the same length, which the eminent virologist [[Norman Pirie|Norman Pirie|person]] had insisted was not so. She sent him her draft anyway, and he funded her. Her student Kenneth Holmes then showed the protein coat was built as a helix, and she wrote Donald Caspar's paper for him when he balked at the pen.

For the [[Expo 58|Expo 58|event]] in Brussels she built a five-foot model of the virus, assembled from table tennis balls and plastic bicycle handlebar grips. She died of ovarian cancer on 16 April 1958; the exhibit opened the next day. [[Aaron Klug|Aaron Klug|person]] carried the work on and won the Nobel Prize in Chemistry in 1982.

===
- [[Raymond Gosling]] :: The doctoral student who took the famous DNA photograph under Franklin's supervision :: person
- [[X-ray crystallography]] :: Lets you read an atom-scale structure from the pattern of scattered beams :: technique
- [[Pyrolytic carbon]] :: Her early coal research split carbons into those that turn to graphite and those that never do :: thing
- [[Cavendish Laboratory]] :: Cambridge physics lab where the double helix model was built from metal plates :: place
- [[A-form and B-form DNA]] :: Franklin found DNA exists in two forms depending on how wet it is :: concept
- [[Pierre Curie's Nobel rules]] :: The Nobel committee never awards prizes posthumously, unless the winner dies after the announcement :: concept
???
Why did Franklin's DNA photograph reach Watson and Crick?
How did Franklin discover that DNA has two different forms?
Did the Nobel committee ever consider Franklin for the DNA prize?


&&&
[[Photo 51]] :: Photo 51 was tagged that way only because it was Gosling's 51st diffraction shot
[[James Watson]] :: Watson shared the 1953 double helix paper with Crick, yet Franklin's data made it possible
[[Francis Crick]] :: Francis Crick coined "central dogma," the claim that information never flows back from proteins to nucleic acids
[[Jacques Mering]] :: Jacques Mering trained Rosalind Franklin in X-ray crystallography in Paris before she worked on DNA
[[Maurice Wilkins]] :: The Nobel laureate's X-ray images of DNA fibers reached Watson and Crick before the double helix did
[[Max Perutz]] :: He founded Cambridge's Laboratory of Molecular Biology, whose scientists went on to win fourteen Nobel Prizes
[[Tobacco mosaic virus]] :: The first virus ever discovered could be crystallised, turning infectious agents into solid, visible crystals
[[Norman Pirie]] :: A biochemist crystallised a virus in 1936, proving viruses could be treated like chemicals
[[Expo 58]] :: Nearly 42 million visitors came to a Brussels fair whose Atomium still stands as a landmark
[[Aaron Klug]] :: Aaron Klug won a Nobel Prize for using electron microscopy to reveal how proteins grip nucleic acids
`,
  },
  {
    title: "How did people wake up before alarm clocks?",
    source: "Claude Sonnet 5.5, the live writer, split 2026-12-23",
    text: `# Knocker-Uppers :: technique
> In industrial Britain, a man walked the streets before dawn rapping on bedroom windows, and you paid him a few pennies to do it.
!!!
Early era :: Knocker-uppers, 1700s–1900s
Ancient device :: Water clocks, ~2,400 years ago
Common method :: Church bells and roosters
---
Before cheap alarm clocks, factory towns hired a knocker-up, who tapped on upstairs windows with a long pole, often a bamboo fishing rod, or fired dried peas through a tube, until the sleeper stirred. He didn't leave until you answered. Others woke by church bells, crowing roosters, and the [[factory whistle|Factory whistle|thing]].

## Knocker-uppers and their peashooters

Mary Smith of Poplar, in London's East End, is the knocker-upper everyone remembers, and the reason is her weapon: a pea shooter, which she fired at bedroom windows from the street. A rattle of dried peas on the glass could reach a third-floor sleeper without a ladder or a long pole. She worked the dockers' and printers' shifts, and the job was a living for her, not a favor.

Most knocker-uppers were retired or ill-suited to heavier work, and many were women and older men. A customer paid a few pence a week and chalked their wishes on a slate, or simply told the man which hour they needed. He kept the whole street's schedule in his head, and the neighbors who didn't pay slept on, since only the right window got the rapping.

## Waking by body and by water

Plato is said to have owned a big water clock that made a sound like a water organ, probably to rouse his students for lectures at dawn. In the third century BCE the engineer [[Ctesibius|Ctesibius|person]] built water clocks that could drop pebbles onto a gong or blow trumpets: [[bell-jars|Clepsydra|thing]] were forced down into water, and the squeezed air screamed through a reed. Monks were told the same machines were good for waking the "soldiers of Christ."

Most people had nothing like that, and many woke on will alone. Folk wisdom holds that you can fix a time in your head at bedtime and open your eyes at it, and some people do seem to manage it, helped by the body's own [[circadian rhythm|Circadian rhythm|phenomenon]], which pushes up cortisol and body temperature in the hours before you normally rise. The old drink-water-before-bed trick leaned on a full bladder to do the rest.

## Candles, incense and bells

Time could be burned. A candle marked in hours, or one with a nail pushed in at the right depth, would drop the nail with a clang into a dish when the wax reached it. In China, [[incense clocks|Incense clock|thing]] laid out a trail of powder in a maze-shaped groove, and the smoldering line gave a steady, smelly measure of the night; some were set with threads weighted with small balls, which fell onto a gong as the fire burned through.

Monasteries made waking a job. A [[sacristan|Sacristan|person]] was responsible for rousing the community for night prayers, and he judged the hour by the stars, by a water clock, or by his own prayers counted off. Then he rang, and everyone else rose. Village life took the same rhythm from the church tower, whose bells marked the day for people who owned no clock at all.

===
- [[Knocker-up]] :: A paid worker who woke sleeping mill hands by rapping their upstairs windows with a long pole :: person
- [[Peashooter]] :: Some knocker-ups blew dried peas at windows, and a few were paid by the neighbours too :: thing
- [[Water clock]] :: Greek and Roman versions were set to ring or chime, and Plato supposedly built one as an alarm :: thing
- [[Sleep inertia]] :: Sleep inertia can persist for several hours, though most people feel it for 15 to 30 minutes :: phenomenon
- [[Mary Smith (knocker-up)]] :: A Poplar knocker-up credited with using a pea blower on bedroom windows in the East End :: person
- [[Pre-modern sleep]] :: Before electric light, many Europeans may have slept in two shifts with a waking hour between :: phenomenon
???
Can people train themselves to wake at a chosen time without an alarm?
Why do roosters crow before the sun comes up?
Did people really sleep in two separate shifts each night?


&&&
[[Ctesibius]] :: The Alexandrian inventor whose lost writings earned him the title "father of pneumatics"
[[Incense clock]] :: Incense sticks, timed and calibrated, once told Song dynasty households and temple monks how much of the day had burned away
`,
  },
  {
    title: "What happens to lost airline luggage?",
    source: "Claude Sonnet 5.5, the live writer, split 2026-12-23",
    text: `# Unclaimed Baggage :: phenomenon
> Most lost bags turn up within days. The ones that never do end up on the shelves of a store in Alabama.
!!!
Bags mishandled :: About 1 percent
Reunited with owners :: Over 95 percent
Unclaimed sale venue :: Alabama warehouse
---
Of every thousand bags airlines mishandle, the vast majority are reunited with their owners within a couple of days, tracked down by the tag number and a trace file. The remainder go unclaimed, and after a waiting period they are sold in bulk to a Unclaimed Baggage Center in Scottsboro, Alabama, which unpacks and prices everything inside.

## Where the missing bag goes

A bag reported missing becomes a file in [[WorldTracer|WorldTracer|thing]], where staff search by tag number and also by description: colour, brand, the odd strap. Computers match found bags against open files, and a bag with a torn-off tag can still be identified by someone opening it and looking for a name inside. Most files close within two days, because the bag was simply on the wrong belt or the next flight.

The files that stay open age out on a schedule. Airlines commonly treat a bag as lost after 21 days, which is also the point at which the [[Montreal Convention|Montreal Convention|thing]] lets a passenger treat delayed baggage as lost. Compensation is then paid, and ownership of any bag that surfaces afterwards moves to the airline.

## Why bags get stranded

Most of the damage is done at the transfer. A bag changing planes has to be pulled off one aircraft, sorted by a [[barcode tag|Baggage tag|thing]] scan, and driven to another, sometimes in the time it takes a passenger to find the right gate. Transfers account for roughly four in ten mishandled bags, and the international rate is more than five times the domestic one, simply because long trips mean more handoffs.

The rest is mostly small, human failures: a tag torn loose on a conveyor, a number misread, a bag that never gets scanned onto the plane. A late passenger's suitcase may be on the cart but off the flight, and a full hold at maximum takeoff weight leaves some bags on the ramp.

## The unclaimed-bag afterlife

The Scottsboro store began in 1970, when a man named Doyle Owens drove a load of bought-up bags from Washington, D.C. to Alabama and sold them off a folding table. It now fills most of a city block and draws a million visitors a year, which is odd for a town of about fifteen thousand. Staff unpack every suitcase by hand, launder the clothes and test the electronics before anything is priced.

The shelves have held a [[Tutankhamun|Tutankhamun|person]]-era-looking Egyptian burial mask, an emerald that went for around $40,000, and a Himalayan climbing rope still crusted with ice. Clothes make up the bulk of it, and a good deal of the rest is cameras, laptops and wedding dresses.

===
- [[Bag tag]] :: A ten-digit barcoded strip that routes a suitcase through several airports without human reading :: thing
- [[Baggage handling system]] :: Denver's automated airport system failed so badly its opening slipped by over a year :: mechanism
- [[Lost property office]] :: Some offices sell, give away, or discard unclaimed items after a set period :: place
- [[Radio-frequency identification]] :: Active tags are battery-powered and readable from hundreds of meters away :: technique
- [[Mishandled baggage rate]] :: Most airline bags that go astray are delayed rather than lost, and are returned within days :: concept
- [[Baggage reconciliation]] :: Bags are matched to passengers so that a checked bag without its owner can be pulled off the plane :: technique
???
How often do airlines actually lose bags forever?
Can airlines legally sell my suitcase if nobody claims it?
Why does my bag sometimes arrive on a different flight?


&&&
[[WorldTracer]] :: Airlines worldwide share one automated system, run by SITA, to track lost bags
[[Montreal Convention]] :: Airlines are automatically liable up to about $175,000 for passenger harm, without proof of fault
[[Tutankhamun]] :: Tutankhamun's administration restored traditional polytheism, reversing his predecessor's Atenism
`,
  },
];
