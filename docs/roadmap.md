# Roadmap

What is live is on dorkhub.com and in git. This is what isn't yet. Keep it short and current.

## Now

- **Refining the front page on the live site.** The globe, the one-line composer, the theme's change and the index at the foot
  shipped on 2026-12-22. Will: "while not perfect". The globe came first: a world at night, its lights gathered around the
  topics and along their threads. Then the composer: lit by the globe, one colour at a time, with a plain dice; then
  suggestions as you type, from a deep list of topics. Then 35 more pages, in
  true neighbourhoods, so the globe's threads are ones a reader would follow ("it feels like we're forcing a lot of the
  connections"), and ten covers for the strongest of them, so 23 cards in all (`scripts/covers`).
- **The tools around a page, held to real answers** (2026-12-23): they read the article, "Skeptic mode" became a check against
  Wikipedia with both sides in their own words, and "Around this" came out, as its topics repeated the page's links.
- **No more pages written ahead, and no tuning of the suggestions.** Eighty pages and the suggestions as they stand are enough
  (`docs/vision.md`). If the suggestions make trouble, make them simpler.

## Next

1. **Live pages, truer still.** Written in parts by Sonnet 5.5 since 2026-12-23, livelier and a quarter faster. What is left is small
   slips, and a page on a question following its nearest article off the subject; and a call that falls silent partway (one page of
   six took 16 s): the log's `silence` says how often.
2. **Opus for readers' own keys** writes in parts too, now: read a few of its pages.
3. **The recap, on real pages.** It is true and tidy, and still reads like a school report: give it the shape the other tools have now.
4. **The first screen in the HTML.** On a slow phone the heading or title shows at about 0.75 s, once the script has run. Written
   into the page at build time it could show at about 0.35 s. It needs a page of its own for every other address, so the front
   page never flashes there, and the reader's theme known before anything is drawn.
5. **Lighter painting.** The page is parsed and compared again on every frame while text arrives; only its last block changes.

## Waiting on Will

- **More simultaneous requests.** Anthropic answers 25 at once for the whole account, about five pages in the same moment; the rest
  wait a second or two. "Request tier increase" in the Console raises it, before any launch.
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
