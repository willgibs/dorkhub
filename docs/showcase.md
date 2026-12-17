# Showcase: capturing Dorkhub

_For whoever captures Dorkhub for Will's portfolio (2026-11-14). What to show, where it works, and how to get it
on camera without fighting the app._

## Where it works

- **dorkhub.com** is the real thing. Since 2026-11-17 it writes new pages live, on Will's Anthropic API credit:
  a topic typed into the composer is written word by word, from the free pages a browser gets (10 a month). The
  pages written ahead of time open free and instant: the 33 front-page topics (every card, and every dot on the
  globe) and the 11 earlier pages they lead to. If the month's spend limit is ever reached, a new topic
  opens a "paused" page until the 1st.
- **A page being written, word by word**, also films locally, for free and at will: `npm run dev` (port 3000, or
  `PORT=…`) runs a mock writer that replays real recorded pages at a writer's pace. Type *Lanchester's laws*,
  *Bog bodies*, *Mantis shrimp vision* or *Lewis gun* into the composer.
- Production rate-limits `/api/write` (40 a minute per address) and every reading page calls it once: pace a
  capture script under ~20 page loads a minute. Use a generic User-Agent.

## What to show (in the order a visitor meets it)

1. **The hero**: "Learn about anything", whose last word steps through a few topics in their kinds' colours on a
   visit's first arrival only (a fresh browser context), then the composer with its glow. Behind them a globe of the
   front page's topics turns slowly, and one thread at a time lights and says why its two topics belong together (the
   first starts a few seconds in; hold the pointer off the dots, which hold it still). Point at a dot, or type
   "volcano", to see it answer.
2. **The cards**, thirteen covers that stop you and lead into an article, which peek in below the fold: pictures in the dark whose light
   comes on, one at a time, as they come into view, and stays (a card takes its turn when 45% of it has been on screen for
   80 ms; its light is fully on after .7 s). The strongest: Black holes (the hero) beside Northern lights, Diamonds,
   Octopuses, Stonehenge (the Sun between the stones), Enigma machine (its lamp comes on), Lightning. They are black in both themes.
   Five pages open with a drawing to play with instead: `/origami` (a sheet of folded paper: the pointer, a thumb or the
   arrow keys take its corner), `/magnets` (filings follow the pointer), `/rubiks-cube`, `/giant-squid`, `/infinity`.
3. **The footer**: the wordmark set in round lamps, ink at rest, one lamp coloured for each page read.
4. **A reading page**, e.g. `/black-holes`: the card's picture as the plate, the title, the page in its kind's colour,
   links that read as the line around them. The top bar's row of lamps shows how far down you are.
5. **The moves**: click a card and its picture and title travel into the page; press Back and they travel home into
   the card. The same runs for a link, the composer, the globe and Your world.
6. **Your world** (`/world`, or the bar's button): the map of everything you have read, which grows as you read.
   Read six or more pages first so it has shape.
7. **Sharing**: every page's link unfolds as a picture (`/fireworks` pasted into a message, for instance).
8. **Both themes and a phone**: the site follows the system theme; at 390 px wide every card has its own phone
   picture, nearly square.

## How

- Playwright is a dev dependency (`npx playwright install chromium` once). `npm run e2e` walks the whole reader flow
  on desktop and phone and leaves screenshots in `.e2e/` (the globe, each card on its own, the footer, a page).
- Motion is easiest to film with animations driven by hand: pause them with the Web Animations API and step
  `currentTime`, or slow the page with CDP `Animation.setPlaybackRate`.
- Leave reduced motion off; with it on, cards show their finished drawing and moves are plain cuts.
