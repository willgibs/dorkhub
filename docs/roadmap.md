# Roadmap

What is live is on dorkhub.com and in git. This is what isn't yet. Keep it short and current.

## Now

- **Refining the front page on the live site.** The globe, the one-line composer, the theme's change and the index at the foot
  shipped on 2026-12-22. Will: "while not perfect". The globe came first: a world at night, its lights gathered around the
  topics and along their threads. Then the composer: lit by the globe, one colour at a time, with a plain dice; then
  suggestions as you type, from a deep list of topics. Then 35 more pages, in
  true neighbourhoods, so the globe's threads are ones a reader would follow ("it feels like we're forcing a lot of the
  connections"), and ten covers for the strongest of them, so 23 cards in all (`scripts/covers`). Then a front page for wide screens
  (2026-12-29), chosen from eleven built side by side: the globe as a horizon, one still view, twelve covers below, and those as a
  mosaic, chosen from four. The front page is dark for everyone; the theme is an article's.
- **The front page's foot, redrawn** (2026-12-30): "Dusk", the far side of the hero's world with the index standing on it, chosen
  from three.
- **Everything that opens over a page, redrawn** (2026-12-29): one family of panes (`docs/vision.md`), the sheets lit from behind like
  the front page's horizon, chosen from three.
- **The tools around a page, held to real answers** (2026-12-23): they read the article, "Skeptic mode" became a check against
  Wikipedia with both sides in their own words, and "Around this" came out, as its topics repeated the page's links.
  The recap became the trail's own page: a line worth keeping from each page, then where they lead.
- **The first screen, sooner** (2026-12-23): the front page and the ready-made pages arrive drawn, so on a slow phone their first words show in
  about 0.4 s, from 0.8. An address nobody has written still waits for the script, about 0.8 s.
- **Your world, redesigned again** (2026-12-31): "Globe", chosen from four built side by side, joins the look of one and the use of
  another. Fourteen fields that anything has a home in, dark until you read; go down to one, to a topic, along a trail. It replaces the
  land of 2026-12-23, and with it named regions, the line of time and a region's lines to remember. The same globe is at a page's end,
  in the sidebar and on the front page's card. Previews and dev servers have sample worlds at `/sample`.
- **The article page, rethought** (on a preview since 2026-12-31, for Will to choose): Stage, Sky and Turn, all made of three or four beats
  that each hang on one number, date or name. The one he picks becomes the page; then the writer learns the new parts, and the ready-made
  pages are recast. The live writer is unchanged until then.
- **No more pages written ahead, and no tuning of the suggestions.** Eighty pages and the suggestions as they stand are enough
  (`docs/vision.md`). If the suggestions make trouble, make them simpler.

## Next

1. **Live pages, truer still.** Written in parts by Sonnet 5.5 since 2026-12-23, livelier and a quarter faster. What is left is small
   slips, and a page on a question following its nearest article off the subject; and a call that falls silent partway (one page of
   six took 16 s): the log's `silence` says how often.
2. **Opus for readers' own keys** writes in parts too, now: read a few of its pages.
3. **Lighter painting.** The page is parsed and compared again on every frame while text arrives; only its last block changes.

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
