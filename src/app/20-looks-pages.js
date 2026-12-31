/* ================= four pages, written the new way (trial) =================
   What a page is made of, from the ground up (Will, 2026-12-31: "we don't have to lock to any existing generative components"). A page is
   a few beats. Each has a headline that says the thing, so the headlines alone are the whole story, and hangs on one thing from its own
   text: a number, a date or a name ("## headline :: what it hangs on :: what that is"). That takes the place of the key facts, the asides and
   nearly every panel. The ways on are the topics its own words link to, and one or two leaps ("=> [[Topic]] :: line :: kind"). A question
   is answered where it stands, and the page goes on.
   Told by hand from what the live writer and the pages written ahead of time say of the same topics; the format is otherwise the live one. */
/** @type {Record<string, { text: string, more: string[] }>} */
export const PAGES = {
  'Black holes': { text: `# Black holes :: phenomenon
> Pack enough matter into too small a space, and not even light gets back out.
---
Squeeze the Sun into a ball 6 km across and it becomes a black hole. It takes nothing exotic, only enough matter in too little room. Around it lies the [[event horizon|Event horizon|phenomenon]], which is no surface you could touch. It is the line past which every path, for light too, leads inward.

## Earth would have to be a marble :: 18 mm :: across, for Earth to become one
[[Karl Schwarzschild|Karl Schwarzschild|person]] worked out how small is too small in 1915, while serving on the Russian front. His answer, the [[Schwarzschild radius|Schwarzschild radius|concept]], depends on mass alone: 3 km for one Sun, and wider than the orbits of all our planets for the giant in the galaxy M87.

The idea is older still. In the 1780s John Michell pictured [[dark stars|Dark star (Newtonian mechanics)|concept]], too heavy for their own light to leave.

## A star’s heart falls in within a second :: 20 Suns :: or more, for a star to end this way
Most of the black holes we know are what is left of heavy stars. When the fuel runs out, nothing holds the core up any longer, and it drops inward in a fraction of a second, often as the star blows apart in a [[supernova|Supernovas|phenomenon]].

The first strong candidate, [[Cygnus X-1|Cygnus X-1|thing]], gave itself away by its X-rays. A blue supergiant was swinging around something unseen, and far too heavy to be a [[neutron star|Neutron stars|thing]].

## One sits at the centre of our galaxy :: 4 million Suns :: is what Sagittarius A* weighs
For decades astronomers followed a handful of stars racing around a dark patch at the heart of the Milky Way. One of them passes it at a few percent of the speed of light. Whatever they circle, [[Sagittarius A*|Sagittarius A*|thing]], weighs four million Suns.

The work brought Andrea Ghez and Reinhard Genzel a share of the 2020 Nobel Prize in Physics. How such giants grew so early in the universe is still argued over.

## We have seen the shadow of one :: 2019 :: the year of the first picture
What the picture shows is light that nearly fell in. Gas spiralling towards the hole glows at millions of degrees, and [[gravitational lensing|Gravitational lensing|phenomenon]] bends that light up and over the dark. The [[Event Horizon Telescope|Event Horizon Telescope|thing]], radio dishes spread across the Earth, caught the ring around the one in M87.

Four years earlier, detectors had picked up [[gravitational waves|Gravitational waves|phenomenon]] from two of them merging 1.3 billion light-years away.

===
- [[Supernovas]] :: The collapse that leaves some of them behind :: phenomenon
- [[Gravitational waves]] :: Ripples that moved a detector’s mirrors by less than a proton’s width :: phenomenon
- [[Event horizon]] :: A one-way line where every path leads inward :: phenomenon
- [[Cygnus X-1]] :: Spotted by its X-rays in 1964, before anyone had seen a black hole do anything :: thing
- [[Holograms]] :: All that falls in may be written on the edge, as a hologram holds a scene :: thing
- [[Time travel]] :: Clocks near one run slow, so a visitor would come back to the future :: concept
???
What would happen if you fell in?
Do black holes last forever?
What is at the centre?
&&&
[[Event horizon]] :: A one-way line where every path leads inward
[[Karl Schwarzschild]] :: Solved Einstein’s equations at the front, and died within months
[[Schwarzschild radius]] :: How small a thing must be before light can’t leave it
[[Dark star (Newtonian mechanics)]] :: Black holes, imagined with Newton’s gravity a century before Einstein’s
[[Supernovas]] :: The collapse that leaves some of them behind
[[Cygnus X-1]] :: Spotted by its X-rays in 1964, before anyone had seen a black hole do anything
[[Neutron stars]] :: One step short of collapse: heavier than the Sun, and 20 km across
[[Sagittarius A*]] :: Our galaxy’s dark heart, weighed by the stars that circle it
[[Gravitational lensing]] :: Gravity that bends light enough to show what is behind a thing
[[Event Horizon Telescope]] :: Radio dishes across the Earth, working as one the size of the planet
[[Gravitational waves]] :: Ripples that moved a detector’s mirrors by less than a proton’s width
`, more: [
    'That depends on its size. Near a small one, gravity would pull so much harder on your feet than on your head that you were drawn out long before you got there: [[spaghettification|Spaghettification|phenomenon]]. At one as heavy as Sagittarius A* you could cross the horizon and feel nothing special.\n\nSomeone watching from far away would never see you go. Your light would climb out slower and redder, and you would seem to hang at the edge, and fade.',
    'Probably not. In 1974 [[Stephen Hawking|Stephen Hawking|person]] worked out that quantum effects make a black hole glow, very faintly, and so lose mass. One as heavy as the Sun would take far longer than the universe has existed, and nobody has seen it happen.\n\nIf [[Hawking radiation|Hawking radiation|phenomenon]] is real, it leaves a puzzle. Once the hole is gone, where is everything there was to know about what fell in?',
    'By the equations, a [[singularity|Gravitational singularity|concept]]: a point where density has no limit. Most physicists read that as the theory breaking down, and not as something that is really there.\n\nA better answer needs a theory of [[quantum gravity|Quantum gravity|concept]], which nobody has yet. And nobody can look. Whatever is in there, the horizon hides it.',
  ] },
  'Rosalind Franklin': { text: `# Rosalind Franklin :: person
> The English chemist whose X-ray pictures showed two other men the shape of DNA.
---
Rosalind Franklin spent a short career aiming X-rays at things that hold no neat shape: coal, fibres, viruses. Her sharpest picture, [[Photo 51|Photo 51|thing]], was a cross of dark smears that anyone who knew how could read as a helix. [[James Watson|James Watson|person]] and [[Francis Crick|Francis Crick|person]] had the use of it without her say-so. She died four years before their Nobel Prize.

## She began with the holes in coal :: Paris, 1947 :: where she learned to read a blurred picture
Her war work was on how gas seeps through coal, and why some coals turn to [[graphite|Graphite|thing]] in the heat while others never will. Afterwards she asked a friend for a job that would suit someone who knew little physical chemistry, “but quite a lot about the holes in coal.”

That got her to [[Jacques Mering|Jacques Mering|person]], who used [[X-ray diffraction|X-ray diffraction|technique]] on materials with no tidy crystal in them. Untidy samples give blurred pictures. He taught her to read them.

## One picture took a hundred hours :: Photo 51 :: the cross that gave the helix away
Her student [[Raymond Gosling|Raymond Gosling|person]] took it in 1952, holding a bundle of DNA fibres in damp air and leaving the X-rays on for days. In January 1953 [[Maurice Wilkins|Maurice Wilkins|person]] showed the print to Watson. How he came by it is disputed.

Her measurements reached Crick as well, in a report passed on by [[Max Perutz|Max Perutz|person]]. Within weeks, the two had their model.

## Then she took a virus apart :: Five feet :: of virus, built for a world’s fair
At Birkbeck College she turned to the [[tobacco mosaic virus|Tobacco mosaic virus|thing]], and found all its particles to be one length. The eminent Norman Pirie had insisted they were not.

For the [[Expo 58|Expo 58|event]] in Brussels she built one five feet tall, out of table-tennis balls and plastic handlebar grips. She died of ovarian cancer on 16 April 1958, at thirty-seven. The fair opened the next day.

## The prizes went to others :: 1962 and 1982 :: two Nobel Prizes for work she had a part in
Watson, Crick and Wilkins shared the first, for DNA. The second went to [[Aaron Klug|Aaron Klug|person]], who had carried on what she began with viruses.

He had also gone through her notebooks, and in 1968 he showed how close to the double helix she had come on her own.

===
- [[Photo 51]] :: Named for its place in a run of pictures: it was the fifty-first :: thing
- [[Raymond Gosling]] :: The student who took the picture, and then had to change supervisors :: person
- [[Tobacco mosaic virus]] :: The first virus anyone found, by what still infected after the finest filter :: thing
- [[Expo 58]] :: Brussels built an iron crystal 102 metres tall for it, and kept it :: event
- [[Buckminster Fuller]] :: His domes gave Klug the idea for how the shells of viruses hold together :: person
- [[Graphite]] :: The slippery carbon in a pencil, one of the two kinds she told apart :: thing
???
Did she know they had used her picture?
Could she have shared the Nobel Prize?
What does Photo 51 show?
&&&
[[Photo 51]] :: Named for its place in a run of pictures: it was the fifty-first
[[James Watson]] :: Twenty-four when they built the model, and later its best-known teller
[[Francis Crick]] :: Still working on his doctorate when they found the double helix
[[Graphite]] :: The slippery carbon in a pencil, one of the two kinds she told apart
[[Jacques Mering]] :: Ran the Paris laboratory where untidy matter gave up its shape
[[X-ray diffraction]] :: Reads where atoms are from the pattern the rays leave behind
[[Raymond Gosling]] :: The student who took the picture, and then had to change supervisors
[[Maurice Wilkins]] :: Shared the prize with Watson and Crick, and called his memoir The Third Man
[[Max Perutz]] :: Spent some twenty years working out the shape of haemoglobin
[[Tobacco mosaic virus]] :: The first virus anyone found, by what still infected after the finest filter
[[Expo 58]] :: Brussels built an iron crystal 102 metres tall for it, and kept it
[[Aaron Klug]] :: Won a Nobel Prize for seeing how viruses are put together
`, more: [
    'As far as anyone can tell, nobody told her. The famous paper of April 1953 says only that its authors had been stimulated by a general knowledge of unpublished results from her laboratory.\n\nHer own paper ran in the same issue of [[Nature|Nature (journal)|work]], and read as if it confirmed theirs. She stayed on good terms with both men, and wrote to them about viruses for years.',
    'No more than three people can share one, and in 1962 the third place went to [[Maurice Wilkins|Maurice Wilkins|person]]. She had been dead for four years, and had never been nominated.\n\nWhether the committee would have chosen her, had she lived, is still argued over.',
    'No molecule, but the pattern X-rays leave once they have passed through a fibre of them. The cross is what any [[helix|Helix|concept]] gives.\n\nThe distance between its bands tells how tall one turn is, 3.4 nanometres. One band is missing, and that was a clue as well: there are two strands, one set a little way along from the other.',
  ] },
  'How did people wake up before alarm clocks?': { text: `# Waking before alarm clocks :: technique
> People paid someone to tap on the window, burned marked candles, or trusted their own bodies.
---
In Britain’s factory towns you could hire a [[knocker-up|Knocker-up|person]]. For a few pence a week, someone came down the street before dawn, tapped on your bedroom window with a long pole, and stayed until you showed your face. Everyone else had bells, cockerels, the [[factory whistle|Steam whistle|thing]], or a body that had learned the hour.

## Mary Smith shot peas at the glass :: A few pence :: a week, to be woken every morning
[[Mary Smith|Mary Smith (knocker-up)|person]] worked the East End of London with a peashooter. Dried peas on the pane reached the upper floors, with no ladder and no pole to carry.

She woke dockers and printers in time for their shifts. Customers chalked up the hour they wanted, and neighbours who didn’t pay slept on, or tried to.

## Plato is said to have had an alarm :: Water :: ran the first alarms
By one ancient account, [[Plato|Plato|person]] owned a great [[water clock|Water clock|thing]] that sounded like an organ, to call his students to lectures at dawn. Later, in Alexandria, [[Ctesibius|Ctesibius|person]] built clocks that dropped pebbles on a gong or blew a trumpet at the set hour.

Those were for the few. A village woke to its church bell, which marked the day for people who owned no clock at all.

## A night could be burned :: Incense :: smouldered through the hours in China
Push a nail into a candle at the right height, and it drops into a dish when the wax has burned that far.

In China an [[incense clock|Incense clock|thing]] was a maze of powder that smouldered at an even pace. Some had threads laid across the path, with little weights on them. As each one burned through, its weight fell on a gong.

## The body learns the hour :: 1 hour :: ahead, it begins to get up
In 1999 sleepers in a German laboratory were told when they would be woken. In those who expected six o’clock, a hormone that readies the body for the day began to climb about an hour before. In those who were woken at six by surprise, it did not.

So the old belief that you can set your head like a clock has something in it. The [[circadian rhythm|Circadian rhythm|phenomenon]] does the rest.

===
- [[Knocker-up]] :: Some were constables on the night beat, paid a little extra :: person
- [[Incense clock]] :: Some changed scent, so you could smell what time it was :: thing
- [[Ctesibius]] :: A barber’s son who worked out what squeezed air can do :: person
- [[Circadian rhythm]] :: Shut away from the sun, the body still keeps a day of about 24 hours :: phenomenon
- [[Railway time]] :: Trains made every town in Britain give up its own noon :: concept
- [[Biphasic sleep]] :: Before electric light, many may have slept in two shifts, with an hour between :: phenomenon
???
Who woke the knocker-up?
When did the job disappear?
When was the alarm clock invented?
&&&
[[Knocker-up]] :: Some were constables on the night beat, paid a little extra
[[Steam whistle]] :: Told a whole town when to get up, and when to go home
[[Mary Smith (knocker-up)]] :: Photographed at work with her peashooter around 1930
[[Plato]] :: Said to have woken his students with a clock that sounded like an organ
[[Water clock]] :: Told the hour by a steady drip, in courts and in temples
[[Ctesibius]] :: A barber’s son who worked out what squeezed air can do
[[Incense clock]] :: Some changed scent, so you could smell what time it was
[[Circadian rhythm]] :: Shut away from the sun, the body still keeps a day of about 24 hours
`, more: [
    'Many never went to bed. They walked the streets while others slept, and slept while others worked. Some were night constables, awake in any case, who earned a little extra on the beat.\n\nIt was a fair enough question to become a tongue-twister: “We had a knocker-up, and our knocker-up had a knocker-up.”',
    'Slowly, and later than you might think. Cheap alarm clocks took most of the work away. Yet in parts of industrial England [[knocker-ups|Knocker-up|person]] were still walking in the 1940s and 1950s, and a last few, it is said, until the early 1970s.',
    'Mechanical clocks that rang to wake their owners were in use by the 1400s. In 1787 [[Levi Hutchins|Levi Hutchins|person]], a clockmaker in New Hampshire, built one for himself. It rang at four in the morning, and at no other time.\n\nOne that could be set to any hour was patented in France in 1847. The small wind-up kind followed in the 1870s, and that is the one that emptied the streets.',
  ] },
  'Voyager Golden Record': { text: `# Voyager Golden Record :: thing
> A portrait of Earth, pressed in gilded copper and bolted to two spacecraft that are now between the stars.
---
[[Voyager 1|Voyager 1|thing]] and [[Voyager 2|Voyager 2|thing]] left in 1977, each with a twelve-inch [[phonograph record|Phonograph record|thing]] on its side, in an aluminium jacket, with a needle packed beside it. On it are music, greetings, the sound of surf and 116 pictures. A committee led by [[Carl Sagan|Carl Sagan|person]] had less than a year to choose what stands for everyone.

## The cover teaches a stranger to play it :: 3.6 seconds :: for one turn of the record
How do you tell someone who has never seen a clock how fast to spin a disc? The cover counts it in ticks of [[hydrogen|Hydrogen line|phenomenon]], the commonest atom there is, and shows the needle where to start.

The pictures arrive as sound. Fed to a screen, the first of them is a circle. If it comes out as an oval, the speed is wrong.

## They argued about Chuck Berry :: 90 minutes :: of music, for the whole of the Earth
[[Alan Lomax|Alan Lomax|person]], who had spent his life collecting folk songs, thought rock and roll was adolescent. Sagan answered that there are a lot of adolescents on the planet, and [[Johnny B. Goode|Johnny B. Goode|work]] stayed.

It plays among Bach, Mozart and Stravinsky, the wordless moan of [[Blind Willie Johnson|Blind Willie Johnson|person]], and a Bulgarian shepherdess singing at full voice.

## A woman’s thoughts are on it :: One hour :: of her brain at work, pressed into a minute
[[Ann Druyan|Ann Druyan|person]], who ran the project’s creative side, had her brainwaves recorded for an hour. She thought about history, and about what it is like to fall in love. A few days before, she and Sagan had decided, over the telephone, to marry.

There are greetings in 55 languages too, laughter, and [[humpback whale song|Whale vocalization|phenomenon]].

## It carries its own clock :: 40,000 years :: until Voyager 1 next passes near a star
On the jacket is a small patch of pure [[uranium-238|Uranium-238|thing]]. Half of it decays in 4.5 billion years, so whoever finds the record can work out how long it has been travelling.

Nobody aimed it at anyone. In some 40,000 years, Voyager 1 will pass within two light-years of a faint red star called [[Gliese 445|Gliese 445|thing]].

===
- [[Pale Blue Dot]] :: Earth as a speck, photographed by Voyager 1 because Sagan kept asking :: work
- [[Ann Druyan]] :: She put her own brainwaves on it, days after getting engaged :: person
- [[Blind Willie Johnson]] :: He sang on street corners and died poor. His song has left the solar system :: person
- [[Hydrogen line]] :: The one frequency any astronomer, anywhere, might think to listen to :: phenomenon
- [[Arecibo message]] :: Three minutes of radio, sent to a cluster of stars in 1974 :: event
- [[Message in a bottle]] :: One thrown into the sea in 1886 was found in Australia 131 years on :: thing
???
Will anyone ever find it?
What did they leave off?
How long will it last?
&&&
[[Voyager 1]] :: The farthest thing people have ever made, and still reporting home
[[Voyager 2]] :: The only visitor Uranus and Neptune have ever had
[[Phonograph record]] :: A groove that is a drawing of a sound
[[Carl Sagan]] :: He talked NASA into turning a camera round to photograph Earth
[[Hydrogen line]] :: The one frequency any astronomer, anywhere, might think to listen to
[[Alan Lomax]] :: He carried a recorder to prisons and porches, and caught Muddy Waters at home
[[Johnny B. Goode]] :: The first rock and roll song to leave the solar system
[[Blind Willie Johnson]] :: He sang on street corners and died poor. His song has left the solar system
[[Ann Druyan]] :: She put her own brainwaves on it, days after getting engaged
[[Whale vocalization]] :: Humpbacks pass new songs from one ocean to the next
[[Uranium-238]] :: Half of all there was when Earth formed is still here
[[Gliese 445]] :: A faint red star that is coming our way as Voyager goes to meet it
`, more: [
    'Almost certainly not. Space is so empty that neither craft is likely to come close to anything, and nobody aimed them. The people who made it knew that.\n\nSagan put it that launching a bottle into the cosmic ocean says something very hopeful about life on this planet. It was always a letter to us, too.',
    '[[The Beatles|The Beatles|person]], for one. The band liked the idea of having “Here Comes the Sun” on it. As Sagan told it, their record company said no.\n\nNASA had a say as well. The pictures include a man and a pregnant woman in outline only, because a photograph of the two of them, undressed and holding hands, was turned down. War, disease and crime were left out on purpose.',
    'Longer than anything else we have made. There is no air out there to wear it, and very little dust. The side that faces inward was thought safe for a billion years or more.\n\nBy then the Sun will have grown too hot for oceans, and the record may be the best evidence that there was ever anyone here.',
  ] },
};
