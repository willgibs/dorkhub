# Architecture

What has to stay true, and why. How each part works is in the code; this is what the code can't tell you.

## Shape

A static page (plain JavaScript modules bundled by esbuild, no framework) and three Vercel functions: `api/write` writes every
word, `api/picture` finds a page's Wikipedia picture, `api/share` answers link previews. Each is a thin wrapper over `lib/`, and
`src/shared/` runs on both sides.

| To change | Start at |
| --- | --- |
| what the writer is asked | `lib/prompts.js`, the only place prompts live |
| how a page is written | `lib/split.js` (a live page, in parts), `lib/articles.js` (what its writer reads), `lib/write.js` (the request, start to finish) |
| how a page's text is read | `src/shared/article.js` |
| what makes two pages the same page, and addresses | `src/shared/world.js` |
| the front page's topics, cards and threads | `lib/front.js`, by hand, each claim with its source |
| what the composer suggests | `lib/topics/`: `curious.txt` by hand, `topics.txt` from Wikipedia (CC BY-SA); searched by `src/shared/suggest.js` in the browser |
| the reading page | `src/app/04-pages.js` (moves), `05-render.js` (painting), `06-page-end.js` |
| Your world | `src/shared/atlas.js` (what is where), `src/app/11-world.js` (the page, and where else a map shows), `11-map.js` (one map), `11-map-eye.js` (where it is seen from), `11-map-land.js` (the globe and its land, on the graphics card), `11-map-paint.js` (points and names over it), `11-map-input.js` |

## Money and trust

- **The browser never sends a prompt.** It names a task and sends clipped, structured input, so the endpoint can't be used as
  anyone's chatbot.
- **A reader's key goes only to their provider**, or their own gateway, and is never logged or stored. It is passed explicitly
  on every call, so a bad key can't fall back to Dorkhub's credit.
- **Free units are reserved before a word is bought**, and handed back only if nothing was bought. A reader who hangs up after
  the writer starts is charged, or hanging up would be a free way to spend.
- **A link from outside never spends.** It opens a page already written, or asks first. Crawlers may read only `/`, and topic
  addresses say `noindex`. Previews get a head from `api/share`, which never writes.
- **Logs hold the task, model, tokens and timing**, never a topic, page text, an IP address, a cookie or a key.
- **Visits are counted, what is read is not.** `src/app/18-count.js` tells Vercel Web Analytics (free: 50,000 views a month, kept for
  one) that a page was opened and whether it was ready, new or read before, under one of seven fixed names. The last thing before a
  view leaves, `onlyPlace`, lets nothing else through. No cookies, live site only; the front page's foot says so.
- **The mock writer can't answer in production**, whatever the settings say.
- A fresh page costs about 4 cents, so $50 is about 1,300 of them; pages kept or written ahead cost nothing. The log's `quickIn` and
  `quickOut` are Haiku's share of a page's tokens, at a twentieth of the price; the rest are Sonnet's.
- The ceilings, outermost first: the Console workspace's $50 a month, a firewall rule (40 writes a minute per address), 100
  free pages a month per network, 10 per device, and an output limit per task. Without Redis the counts live in Vercel's
  Runtime Cache and can drift across regions, so the workspace's limit is the one that holds.

## Pages

- **A live page is written in parts, at once.** Its top (title, kind, deck, opening), its three facts, a plan of three sections and
  its ways on are asked for together; when the top and the plan are whole, the three sections are, each by its own call that knows the
  whole plan. So the first words are there in about 1 s and the page in about 7, where one call after another took 10. The mock and
  the pages written ahead use one pass of the same format. The calls are Sonnet 5.5's, with thinking off; only what is merely
  looked up goes to Haiku. Newer models think for 7 to 12 s first, whatever they are told.
- **The article is where the facts come from, not the telling.** Held to "say nothing the article doesn't", pages were right and dull. A
  writer left to judge its own memory is sure of what it half remembers, though, so the rule is what may come from memory (how a
  thing works, looks and feels) and what may not (names, dates, numbers, who did what). `lib/articles.js` gives the plan the article
  cut short, and each section the paragraphs that bear on it from anywhere in the article: in the shared cut, a third of the slips had
  their truth missing. Checked blind by Opus 5.6 on 24 topics it was never tuned on, half without an article (2026-12-23), against Haiku's
  pages of before: preferred on 23; serious errors 0.29 a page, the same; small ones 1.25 against 0.71.
- **Haiku looks up and checks; Sonnet tells.** Reading was two thirds of a page's price, 6.6 cents, so each part gets less of the article
  (`READS`), and what every call begins with, `HOUSE`, is the same to the letter: Anthropic keeps it five minutes and reads it again
  at a twentieth. Keep it to what all parts share; with every part's shape in it, a writer asked for the plan wrote the whole page.
  A line on a topic is held to how that topic's article opens, by Haiku. That is 3.8 cents a page, and on eight topics two blind
  readers preferred it 10 times of 16.
- **Haiku can't tell a page as well, however it is helped** (2026-12-23): given worked examples, the whole article, and Sonnet's own
  plan and opening, its sections cost a third as much and lost 15 of 16 blind readings. As true, but flatter, muddled in places,
  and once with its working notes in the text. Thinking first made it tidier and took 10 to 16 s a section.
- **A topic needs no article.** For a question, or a topic without one, Haiku names the nearest articles and the plan waits for them,
  about a second, while the reader has the opening. With nothing at all to read, the page is written without; the log says `source`.
- **The tools read before they write, too** (`reads` in `lib/prompts.js`). Told only to flag what they weren't sure of, peeks and
  expansions ended on a note to themselves, and one asked for a counterpoint made up a critic. With the article before it and the
  page's own writer, about half a cent each, that stopped (2026-12-23). A sentence on its source or to itself is dropped on the way.
- **The check against Wikipedia asks nobody's opinion.** Asked which claims were shaky, a model doubted true ones and vouched for its
  own. So every sentence of the page and of the article has a number, the model only pairs them ("14 w21: weeks before / mid-February
  x"), and `lib/evidence.js` cuts what a reader sees from the two texts. It says each side again before its sign: without that it
  called a date that agreed a contradiction. Asked for the ten claims that matter most it missed real slips half the time, so it goes
  through every sentence: of 95 claims on six pages it called four different, two of them real slips and two arguable. Two cents;
  the first row in 2 s, the last in 7.
- **A recap is the trail's own page** (`17-share.js`): one line worth keeping from each page, then the topics its pages lead to that
  aren't read, those several of them share first (no model: the links are known). The report it replaced told of "the journey" and
  forced a connection. `kept` in `lib/evidence.js` drops a line with a number or a name its page hasn't, or too few of its words:
  given eleven pages, the writer once lost count and set one's story under another. A line is stored with its page, so a longer
  trail asks only for the new ones. One cent for three pages, three for twelve; all of it in 3 to 6 s.
- **A topic the writer has never heard of gets no page.** It answers `unknown` in about a second rather than make one up: nonsense, a
  slip of the keyboard, a private person. The reader is told so and keeps the free page.
- **A link is written where it belongs, as `[[words|Topic|kind]]`,** and passes one check as it streams: never the page's own topic, under
  any name ("Killer whale" on Orca), and no topic twice. Wikipedia settles both. A name it doesn't know still stands in the text, since a
  page can be written on anything; among the ways on it only fills what is left. Only topics are sent, from our server.
- **One call in thirty is slow to speak**, 2 to 12 s, so a call that has said nothing after 1.2 s is asked a second time and the first to
  answer is heard.
- **The account answers 25 requests at once**, over all its keys, the live site and local tests alike, and refuses the rest. The Console
  doesn't show it; it rises with the usage tier. So calls wait their turn (`lib/lane.js`), pages already being read first, and one
  that is refused before its first word is asked again for up to 12 seconds. Test with three pages at a time.
- **Each call is shown its lines, not told of them**, and in real words where it can be: a shape that began with "…" made sections begin
  mid-sentence, and one that said "hook" was copied, word for word, on a third of the lists of ways on. What it writes to
  itself ("Wait, correcting format") is read past, as is a marker left out (`read…` in `lib/split.js`).
- **Nothing shown may change.** The parser holds back a half-written link, row or label until it can't turn into something else,
  and reads the slips real writers make: a missing marker, a copied label, a title without its `#`. The recorded pages in
  `lib/recorded.js` are real output, and they stream through the tests a few characters at a time.
- **A cached page is keyed by what makes it that page** (topic, voice, question, sense, pair), the model and the prompt version.
  Bump the version when old answers shouldn't be reused. A rewrite is private: it neither reads nor replaces the shared page.
- **Only whole, clean pages are kept.** One showing its writer's notes to itself goes to the reader who asked but isn't kept for
  the next, once a day per topic, so a stubborn topic can't be bought on every visit.
- **Writers think unless told not to**, and thinking counts against the output limit; `writerSettings` in `lib/ai.js` handles
  each model. The Claude 5.6 models can't have thinking turned off: give them low effort and room.

## The page in the browser

- **Everything a reader has is in their browser**, in one saved record (`dorkhub:world:v1`). Each tab saves all of
  it, so a tab takes in what the others saved before it writes (`takeIn`): the whole copy of a page wins, then the one changed
  last, which is what `changed(p)` stamps. A rewrite keeps the old page until the new one is whole. There is no server copy: a bug here loses someone's world for good.
- **The front page and every page written ahead of time arrive drawn.** The build runs the app's own drawing code once, in Node, as a
  first visitor would have it (`src/app/19-first.js`), and writes what it makes into the page, with only the styles that needs
  (`scripts/first-styles.mjs`). The whole stylesheet follows at the page's end, and the script waits for it. The script keeps what is
  drawn and adds to it, so nothing on screen is made twice; what is drawn must stand exactly where the script would put it, which is
  why a page's key facts, laid out by measuring, come with its text. On a slow phone the heading shows in half the time. Those styles are
  sent twice, so they leave out what answers the pointer or the keyboard, and a wide screen's cards, which its first screen doesn't show.
- **A first visit is under 145 KB, and a test holds it there.** What only a few pages need comes with them: the drawings, and their
  styles, which are words in their script (`src/plates.css`).
- **One front page serves every width**, since it is drawn once: the stylesheet decides what a screen of 1100 px or more shows (its
  layout, which covers and at what size, which topics the index adds), so its first frame is right. Only the globe asks the width itself, and is made anew when a
  window is drawn across it. The horizon's looks (`src/app/13-globe-near.js`) are a file of their own, fetched with the page there and never
  by a phone.
- **What is drawn is a first visitor's, so `src/early.js` says how much is true for this reader** before the first frame: their theme (the
  front page has one, dark: `applyTheme` goes by the address, and the build writes it into that page), and
  `data-wait` on the page: all of it (`new`), all but what their own world and keys change (`back`), or none, because their own copy of
  the page or another place in it is what they are about to see (`hold`). A button pressed before the script has come is pressed when it does.
- **Any other address is served `page.html`**, the same page with nothing drawn, which shows nothing until its script has run
  (`blocking="render"`). So the front page never flashes where another page is about to be.
- **The security policy allows our own origin only**, no inline handlers, and one inline script, `src/early.js`, named by its hash. Pictures
  are proxied for that reason, and so nobody's visit reaches Wikimedia.
- **A page written ahead of time carries its own text** as data in its HTML, so it opens without asking a function for it.
- **Inter is in four files** (`scripts/fonts.sh`): the one every page waits for holds plain and accented letters, figures and the usual marks,
  half the size of Google's; the rest are fetched only by a page that has one of their characters. The first words wait for it, half a second
  at most, so they never change font as they are read.
- **Files in `/assets` are named by their content.** Browsers keep them, checking once a day, so one found missing during a
  deployment heals. A page left open over a deployment may ask for a drawing that is gone; it reads on without it.
- The front page's foot is a list in the page (`footHTML` in `src/app/13-landing.js`), set on the curve and lit by `src/app/13-foot.js`, a file
  fetched once the page has settled. Its world is the hero's own globe (`worldOn` in `13-globe-body.js`): there is one WebGL canvas, lent to
  the foot while the hero is out of sight and copied to a plain one, so it is drawn when the foot is set or its light changes
  colour, never while the page scrolls. `src/foot.css` has its styles.
- What opens over a page is styled in `src/pop.css` and opened by `show()` in `src/app/08-pop.js`, which gives it the colour it is lit in.
  Nothing is open as a page arrives, so the build leaves these styles out of a page's first ones. What is inside a `<details>` is
  out of reach of `*{box-sizing:inherit}`, so a menu in one says how it is measured itself.
- Motion lengths live in `src/styles.css`. Scripts wait for the motion to end rather than keep a copy of its length.

## Your world

- **It is worked out from the pages in the browser**, on every visit, and only three things are stored: where each place lies (`map`),
  what the regions are called (`regions`), and when it was last looked at. A place keeps to within a little of where it was, and a new
  one comes up beside what it is tied to most, so the reader's sense of where things are holds. What the first map kept (`pos`)
  is no longer read.
- **A region is a group of pages with more ties inside it than chance would give**, started from the regions there were, so a new page
  joins one rather than redrawing the borders. Haiku names it once it has three places, and again when it has doubled: it is sent
  the titles and nothing else, for about a hundredth of a cent. Until then it goes by the page it is around.
- **The map is kept flat and drawn on a ball.** `atlas.js` knows only a plane; `11-map-land.js` lays it over a ball about wherever it is
  looked at, so the middle of the view is always true and the rest falls to a horizon (`project` and `unproject`, which its shader
  repeats). The ball is as big as the land needs, so a new world is a small one.
- **The land means something.** A page is a summit, higher the more it is tied to; the ties within a region are ridges, and a coast is
  wherever chance puts it, the same every time.
- **The graphics card draws the land** (WebGL 2): points made in the shader from their place in a grid, in levels four times finer each, so
  going closer brings up new ones and none jump. A surface under them hides what is behind it. Points and names are a second,
  ordinary canvas on top. On an M3 Max 600 topics move at 60 frames a second. With no graphics card there are fewer points and
  nothing glides; with no WebGL 2, the names and points stand without land. When nothing moves nothing is drawn.
- **What to remember from a region is a recap's own question** (`askKeeps` in `17-share.js`): one line a page, kept with the page, asked
  for only when the reader presses for it, and one of their free extras.
- **The map comes when it is first wanted**, as a file of its own: a first visit has no world to draw, and shouldn't wait for it.
- **`/sample`, on previews and dev servers only**, fills the browser with a world of 1 to 80 topics, since a preview's own is empty.

## Deploying

`scripts/skip-build.mjs` skips a build when nothing deployed changed; a skipped push still counts toward the 100 a day. The
trial's size is baked into the page at build time, so changing `DH_TRIAL_PAGES` needs a redeploy. Every setting is described in
`.env.example`.
