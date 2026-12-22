# Roadmap

What is live is on dorkhub.com and in git. This is what isn't yet. Keep it short and current.

## Now

- **Refining the front page on the live site.** The globe, the one-line composer, the theme's change and the index at the foot
  shipped on 2026-12-22. Will: "while not perfect". The globe came first: a world at night, its lights gathered around the
  topics and along their threads. Then the composer: lit by the globe, one colour at a time, with a plain dice; then
  suggestions as you type, from a deep list of topics. Then 35 more pages, in
  true neighbourhoods, so the globe's threads are ones a reader would follow ("it feels like we're forcing a lot of the
  connections"), and ten covers for the strongest of them, so 23 cards in all (`scripts/covers`).
- **The order of the suggestions** is judged by rules: Wikipedia's importance, 2026's most-read lists and each subject. Marking
  all 49,550 with Haiku 5.5 would cost about $0.20 and sharpen both order and kinds; it needs a working key in `.env.local`.

## Next

1. **Cut the wait for the first words.** They come about 2.7 s after a click on dorkhub.com; the link plan is what the body waits
   for. Try the body on the head alone, with the plan given only to the linker, and check the links hold up before the timing.
2. **Pages that link to themselves under another name** (Pistol shrimp to "Snapping shrimp"), about a third of live pages. Telling the
   writer not to made no difference on 24 pages. It would take knowing which names are one subject.
3. **Readers' own keys on the four-call writer.** They still get the single pass, whose pages can stop early.
4. **More engaging pages.** Half the words and a sixth of the rules in the page prompt, against today's, in blind pairs for Will.
   (The shorter prompt is `lean` in `git show 8b17f1c:lib/prompts.js`.)
5. **Real output for the quick tools.** Quiz, recap and expand were designed against the mock's; look at them against real ones.
6. **The first screen in the HTML.** On a slow phone the heading or title shows at about 0.75 s, once the script has run. Written
   into the page at build time it could show at about 0.35 s. It needs a page of its own for every other address, so the front
   page never flashes there, and the reader's theme known before anything is drawn.
7. **Lighter painting.** The page is parsed and compared again on every frame while text arrives; only its last block changes.

## Waiting on Will

- **Newer models.** Opus 5.6 and Sonnet 5.6 for readers' keys. Sonnet 5.6 writes the pages kept ready, since they moved to the
  subscription (2026-12-22); 40 of the 80 are its work, and the 40 from before are Sonnet 5.5's.
- **Upstash Redis** (free, one click in Vercel's Marketplace): exact counts for the free pages, and a place to keep every
  finished page for good (`DH_LIBRARY=redis`). The code is ready but has only met a stand-in.
- **Pro**: pricing, accounts at checkout, a page allowance.
- **Old accounts to retire**: the `dorkhub-imports` gateway key and the Gemini key; the first Dorkhub's Supabase and Sentry
  projects; its GitHub OAuth app, fine-grained token and `CRON_SECRET`; the old sitemap in Search Console; the
  `com.dorkhub.backup` agent on his Mac.
- **Repository visibility.** Public means the prompts can be read. Private may block an agent's commits from deploying on Hobby.
- Someday: a feed of shared trails; OpenAI and Gemini writers (wired in, switched off).

## Where the history went

Until December 2026 every decision was logged in `docs/decisions.md`. What still holds is in the vision and the architecture;
the rest is in git: `git show 8b17f1c:docs/decisions.md`.
