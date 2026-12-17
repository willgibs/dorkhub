# State

_Rewrite this at the end of each session. Keep it under 40 lines._

## Now (2026-12-17): the hero is a globe; four of them wait on Will
- Will picked the map, then its globe, and asked that my first globe stay in the running ("subtly filling the hero bg
  and leading into the cards below with the fade out downward"). On `feat/hero-alternatives` (`src/app/13-hero.js`,
  `src/hero.css`): `/?hero=globe` that one, `journey` turns to follow connected topics, `horizon` a planet under the
  box, `inside` you at its centre, `now` today's. On the desk as `hero-*` asks, with the preview links; my pick is
  `globe` given journey's lit path, at a slower pace.
- Not for merge as it stands: the switcher, the four and `minifyIdentifiers` in `scripts/build.mjs` are prototype
  scaffolding. The pick moves into the front page's own code and the others go. Never `npm run build` beside `dev`.

## Live since 2026-12-16: every card is a cover
- **Live, with Will's yes to all thirteen pictures:** covers whose lights come on one at a time, from one function and 60
  files; Apollo 11, Octopuses, Stonehenge, Optical illusions and Diamonds are cards, and Magnets, Giant squid, Rubik's Cube,
  Infinity and Origami keep their pages (`docs/decisions.md`). Optical illusions has a page; italics and bold hold
  links; a page with its writer's notes in it isn't kept.

## Live since 2026-11-18
- **Live on dorkhub.com:** the free pages on Will's Anthropic credit (`DH_ANTHROPIC_KEY`, Production only; Console
  workspace "Dorkhub", $50 monthly limit); Haiku's slips read by the parser (#54, #55); Sonnet 5.5's covers (#55,
  #56); the split writer (#57–#59: on dorkhub.com the first body words at 2.7 s, the end at 15.0 s); the wait for
  the first words as a row of lamps lit by the link plan, and pages written ahead showing theirs at 0.42 s (#60); and
  no word broken where a layout can make room for it (#61).
- **Will's calls (17–18 Nov):** "work in from both ends", everything up for relitigation; Haiku stays the live writer,
  Sonnet writes the covers; cards should feel like "a knowledge tool and not like a toy"; testing on the credit needs
  no ask and no heads-up until $20 in a month (`CLAUDE.md`); "amazing performance will always beat a delightful
  delay"; for generated words, "elegant considerations across any places where problems like that could occur".

## Next
The near-term roadmap is `docs/backlog.md`'s "Now": cut the first-word wait further (the body on the head alone, its
links tested first); the plans' misses; hooks on hover and readers' keys on the split writer; then Will's items.

## Open, small
- CI's second try for the walk warns when used: drop it after a clean week (from 14 Nov). Never run `verify` beside `e2e`.
- Room: on `main` the page is ~386 KB of its 400 KB budget (`tests/page.test.js`), `front.json` ~15 KB of 20 KB.
- Chrome finds no syllable early in a 45-letter word and breaks it once without a hyphen (WebKit hyphenates it).
- On Will's Mac, untracked: `.e2e/desk/tools/` (timing and check scripts); #59's 44 test pages in
  `.seeds-batch/split3-*`; the orchestrator's working notes, `.claude/orchestrator-handoff.md`.
