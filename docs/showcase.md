# Showcase

For whoever films or photographs Dorkhub.

**Where.** dorkhub.com, in a fresh browser (ten free pages a month; everything on the front page is free and instant). A page
being written also films locally for free: `npm run dev`, then ask for *Lanchester's laws*, *Bog bodies*, *Mantis shrimp vision*
or *Lewis gun*. Keep a script under about 20 page loads a minute on the live site, with a generic User-Agent.

**What, in the order a visitor meets it.**

1. The hero. The heading's last word steps through a few topics on a first visit only; behind it each
   topic's own lights come up on the globe as it is named, and then a light runs one road at a time. Move the pointer along it, and type *volcanoes*.
2. The covers, whose lights come on one at a time as you scroll. Strongest: Black holes, Tutankhamun, Northern lights,
   Diamonds, Wormholes, Fractals, Roman concrete, Octopuses, Enigma machine, Lightning.
3. The index at the foot: every other page that is ready to read.
4. A page, such as `/black-holes`. Then `/origami` and `/magnets`, whose drawings follow the pointer.
5. The moves: a card's picture and title travel into its page, and travel home on Back. The same for links and Your world.
6. Your world, after reading six or more pages so it has a shape.
7. A link pasted into a message, unfolding as its picture.
8. An article in dark and in light (the front page is always dark), and a phone at 390 px.

**How.** Playwright is installed (`npx playwright install chromium`, once), and `npm run e2e` leaves pictures in `.e2e/`. Leave
reduced motion off. To film motion cleanly, slow the page with the DevTools protocol's `Animation.setPlaybackRate`.
