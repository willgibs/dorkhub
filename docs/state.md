# State

_Rewrite this at the end of each session. Keep it under 40 lines._

## Now (2026-12-17): three candidate heroes, waiting on Will
- Will: the hero "doesn't quite hit the mark". Three are built on `feat/hero-alternatives`, each at `/?hero=a|b|c` on
  its preview (a: read first, b: one cover, c: the map); `src/app/13-hero.js`, `src/hero.css`. On the desk as his call.
- Not for merge as it stands: with all three the page is 48 bytes under its 400 KB budget. The pick moves into the
  front page's own code and the others go.

## Live since 2026-12-16: every card is a cover
- **Live, with Will's yes to all thirteen pictures:** covers whose lights come on one at a time, from one function and 60
  files; Apollo 11, Octopuses, Stonehenge, Optical illusions and Diamonds are cards, and Magnets, Giant squid, Rubik's Cube,
  Infinity and Origami keep their pages and drawings (`docs/decisions.md`). Another picture is only its files changed.
- **Live too:** Optical illusions has a page; a page with its writer's notes in it isn't kept; italics and bold hold links.
## Live since 2026-11-18
- **Live on dorkhub.com:** the free pages on Will's Anthropic credit (`DH_ANTHROPIC_KEY`, Production only; Console
  workspace "Dorkhub", $50 monthly limit); the parser reading Haiku's slips (#54, #55); Sonnet 5.5's covers (#55,
  #56); the split writer (#57), its frame as head lines (#58), its head and topic plan at
  once with the ways on as lines (#59: on dorkhub.com the first body words at 2.7 s, the end at 15.0 s); the wait for
  the first words as a row of lamps lit by the link plan, and pages written ahead showing theirs at 0.42 s (#60); no
  word breaks where a layout can make room for it (#61, from Will's note approving #60 on "Tardigrades" breaking at
  320 px): the page you came from takes a line of its own under the tools when it can't stand whole beside them,
  titles and names too wide for their box are set smaller down to two thirds, key facts put each label over its
  value, and only past that does a word break, at a syllable.
- **Will's calls (17–18 Nov):** "work in from both ends", everything up for relitigation; Haiku stays the live writer,
  Sonnet writes the covers; cards should feel like "a knowledge tool and not like a toy"; testing on the credit needs
  no ask and no heads-up until $20 in a month (`CLAUDE.md`); "amazing performance will always beat a delightful
  delay"; for generated words, "elegant considerations across any places where problems like that could occur". On
  18 Nov he wound the week down here so that his tokens go to other projects: no new big tasks until next week.
- **Spent this month:** about $3.90 of the $20 for testing.

## Next
The near-term roadmap is `docs/backlog.md`'s "Now": cut the first-word wait further (the body on the head alone, its
links tested first); the plans' misses; hooks on hover and readers' keys on the split writer; then Will's items.

## Open, small
- CI's second try for the walk warns when used: drop it after a clean week (from 14 Nov).
- Never run `npm run verify` beside `npm run e2e`: verify rebuilds `public/` under the walk.
- Room: on `main` the page is ~386 KB of its 400 KB budget (`tests/page.test.js`), `front.json` ~15 KB of 20 KB.
- Chrome finds no syllable early in a 45-letter word and breaks it once without a hyphen (WebKit hyphenates it).
- On Will's Mac, untracked: `.e2e/desk/tools/` (`timing.mjs`, `live44b.mjs`, `check-split.mjs`, `replay44.mjs`,
  `judge-plans.mjs`, `score.mjs`); #59's 44 test pages in `.seeds-batch/split3-*`;
  the orchestrator's working notes, `.claude/orchestrator-handoff.md`.
