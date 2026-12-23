# Architecture

What has to stay true, and why. How each part works is in the code; this is what the code can't tell you.

## Shape

A static page (plain JavaScript modules bundled by esbuild, no framework) and three Vercel functions: `api/write` writes every
word, `api/picture` finds a page's Wikipedia picture, `api/share` answers link previews. Each is a thin wrapper over `lib/`, and
`src/shared/` runs on both sides.

| To change | Start at |
| --- | --- |
| what the writer is asked | `lib/prompts.js`, the only place prompts live |
| how a page is written | `lib/split.js` (Dorkhub's own writer, a few calls), `lib/articles.js` (what it reads), `lib/write.js` (the request, start to finish) |
| how a page's text is read | `src/shared/article.js` |
| what makes two pages the same page, and addresses | `src/shared/world.js` |
| the front page's topics, cards and threads | `lib/front.js`, by hand, each claim with its source |
| what the composer suggests | `lib/topics/`: `curious.txt` by hand, `topics.txt` from Wikipedia (CC BY-SA); searched by `src/shared/suggest.js` in the browser, and read by `lib/topics.js` to tell two topics apart |
| the reading page | `src/app/04-pages.js` (moves), `05-render.js` (painting), `06-page-end.js` |
| Your world and every map | `src/shared/graph.js`, `src/app/11-*.js` |

## Money and trust

- **The browser never sends a prompt.** It names a task and sends clipped, structured input, so the endpoint can't be used as
  anyone's chatbot.
- **A reader's key goes only to their provider**, or their own gateway, and is never logged or stored. It is passed explicitly
  on every call, so a bad key can't fall back to Dorkhub's credit.
- **Free units are reserved before a word is bought**, and handed back only if nothing was bought. A reader who hangs up after
  the writer starts is charged, or hanging up would be a free way to spend.
- **A link from outside never spends.** It opens a page already written, or asks first. Crawlers may read only `/`, and topic
  addresses say `noindex`. Previews get a head from `api/share`, which never writes.
- **Logs hold the task, model, tokens and timing**, never a topic, page text, an IP address, a cookie or a key. The site
  promises that nothing is tracked.
- **The mock writer can't answer in production**, whatever the settings say.
- The ceilings, outermost first: the Console workspace's $50 a month, a firewall rule (40 writes a minute per address), 100
  free pages a month per network, 10 per device, and an output limit per task. Without Redis the counts live in Vercel's
  Runtime Cache and can drift across regions, so the workspace's limit is the one that holds.

## Pages

- **Two ways to write one format.** Haiku 5.5 writes Dorkhub's live pages. In one pass it breaks the format about half the time
  and links almost nothing; with one job at a time it writes well. So its pages come in a few calls: the top (title to opening
  paragraph) and three short lists of topics at once, then the rest of the body and the ways on at once. The opening is on screen
  as soon as the topics are in, about 1.5 s after a click, and covers the wait for the rest. Readers' keys, the mock and the pages
  written ahead use one pass.
- **A page is written from its article, not from memory.** From memory Haiku got one or two serious things wrong on every page. Now it
  reads its topic's English Wikipedia article, cut to about 3,000 tokens (`lib/articles.js`), and may say nothing that isn't there; for a
  question, or a topic without an article, it first names what it would read ("Petrichor" for the smell of rain). A line on
  another topic is written from how that topic's own article opens. On 24 topics, checked blind by Opus 5.6: 1.2 serious errors a page
  before, 0.6 after, and the new page was the better read on 16. A page costs about $0.003, a third more than before. The words are its own (about 1% runs along with the article's), and the
  page's last line credits it. When Wikipedia doesn't answer the page is written without; the log says `source` and `unchecked`.
- **A link leads to a real thing, and never back to its own page.** Haiku makes some names up and names its own topic again under
  another ("Killer whale" on Orca). Wikipedia settles both: a name with no article goes, as does one that leads to the page's own. A
  link the writer adds outside the plan keeps only its words. Only topics are sent, from our server: three requests a page.
- **The account answers 25 requests at once**, over all its keys, the live site and local tests alike, and refuses the rest. The Console
  doesn't show it; it rises with the usage tier. So calls wait their turn (`lib/lane.js`), pages already being read first, and one
  that is refused before its first word is asked again for up to 12 seconds. Test with three or four pages at a time.
- **Each call is shown its lines.** Asked for headings in words alone, Haiku left them out of 23 of 24 live pages; asked for
  links so, it wrote 13 of 21 bodies with two or none. Topics to link come mostly from the names the article itself links in the
  part the writer reads, since a page can only link what its story reaches.
- **Nothing shown may change.** The parser holds back a half-written link, row or label until it can't turn into something else,
  and reads the slips real writers make: a missing marker, a copied label, a title without its `#`. The recorded pages in
  `lib/recorded.js` are real output, and they stream through the tests a few characters at a time.
- **A cached page is keyed by what makes it that page** (topic, voice, question, sense, pair), the model and the prompt version.
  Bump the version when old answers shouldn't be reused. A rewrite is private: it neither reads nor replaces the shared page.
- **Only whole, clean pages are kept.** One showing its writer's notes to itself goes to the reader who asked but isn't kept for
  the next, once a day per topic, so a stubborn topic can't be bought on every visit.
- **Writers think unless told not to**, and thinking counts against the output limit; `writerSettings` in `lib/ai.js` handles
  each model. The Claude 5.6 models can't have thinking turned off: give them low effort and room.
- **The prompt's shared part is identical for every page**, so the provider caches it. One byte that varies costs full price.

## The page in the browser

- **Everything a reader has is in their browser**, in one saved record (`dorkhub:world:v1`). Each tab saves all of
  it, so a tab takes in what the others saved before it writes (`takeIn`): the whole copy of a page wins, then the one changed
  last, which is what `changed(p)` stamps. A rewrite keeps the old page until the new one is whole. There is no server copy: a bug here loses someone's world for good.
- **The page shows nothing until its script has run** (`blocking="render"`), so theme and view are right in the first frame.
- **The security policy allows our own origin only**, with no inline scripts or handlers. Pictures are proxied for that reason,
  and so nobody's visit reaches Wikimedia.
- **A page written ahead of time carries its own text** as data in its HTML, so it opens without asking a function for it.
- **Files in `/assets` are named by their content.** Browsers keep them, checking once a day, so one found missing during a
  deployment heals. A page left open over a deployment may ask for a drawing that is gone; it reads on without it.
- Motion lengths live in `src/styles.css`. Scripts wait for the motion to end rather than keep a copy of its length.

## Deploying

`scripts/skip-build.mjs` skips a build when nothing deployed changed; a skipped push still counts toward the 100 a day. The
trial's size is baked into the page at build time, so changing `DH_TRIAL_PAGES` needs a redeploy. Every setting is described in
`.env.example`.
