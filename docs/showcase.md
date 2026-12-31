# Showcase

For whoever films or photographs Dorkhub.

**Where.** dorkhub.com, in a fresh browser (ten free pages a month; everything on the front page is free and instant). A page
being written also films locally for free: `npm run dev`, then ask for *Lanchester's laws*, *Bog bodies*, *Mantis shrimp vision*
or *Lewis gun*. Keep a script under about 20 page loads a minute on the live site, with a generic User-Agent.

**What, in the order a visitor meets it.**

1. The hero. The heading's last word steps through a few topics on a first visit only; behind it each
   topic's own lights come up on the globe as it is named, and then a light runs one road at a time. Move the pointer along it, and type *volcanoes*.
   From 1100 px wide the globe is a horizon with a sun behind it: film that at 1728 × 963, with a graphics card (a headless
   browser needs `--enable-gpu`), or it is drawn plainer and holds still.
2. The covers, whose lights come on one at a time as you scroll. From 1100 px wide they are a mosaic: rest the pointer on Tutankhamun,
   whose light spills on the page and whose hook comes up. Strongest: Black holes, Tutankhamun, Northern lights,
   Diamonds, Wormholes, Octopuses, Lightning; and, on a narrower screen only, Fractals, Roman concrete and Enigma machine.
3. The foot: the index on the far side of the same world, whose light comes up as the page ends. Rest the pointer on Volcanoes, then on
   Origami, and the light takes each kind's colour; then press "Anything else?", which goes back up to the box.
4. A page, such as `/black-holes`. Then `/origami` and `/magnets`, whose drawings follow the pointer.
5. The moves: a card's picture and title travel into its page, and travel home on Back. The same for links and Your world.
6. Your world, after reading a dozen pages across a few fields: arrive on the horizon, scroll until the globe is whole, press a field, then a
   topic. The play button lights it page by page, in the order they were read. On a dev server `/sample` fills it.
7. A link pasted into a message, unfolding as its picture.
8. An article in dark and in light (the front page is always dark), and a phone at 390 px.

**How.** Playwright is installed (`npx playwright install chromium`, once), and `npm run e2e` leaves pictures in `.e2e/`. Leave
reduced motion off. To film motion cleanly, slow the page with the DevTools protocol's `Animation.setPlaybackRate`.
