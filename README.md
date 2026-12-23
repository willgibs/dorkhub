# dorkhub

**Get lost learning.** [dorkhub.com](https://dorkhub.com) is an encyclopedia that writes itself around your curiosity. Start
anywhere, and any phrase can open a page of its own, written as you arrive. Everything you read becomes a map of your own.

## How it works

A static page, in plain JavaScript modules bundled by esbuild, and three Vercel functions. `api/write` writes every word: the
page names a task and sends structured context, and the server owns the prompts, picks the writer and streams plain text back.
`api/picture` finds a page's lead picture on Wikipedia, and `api/share` tells link previews what an address is. The front page's
topics are written ahead of time and open at once.

```
api/          the functions, thin wrappers over lib/
lib/          the server: prompts, writers, free pages, where pages are kept, the front page's content
src/app/      the page; main.js starts it, 16-router.js routes it
src/shared/   what the page and the server both use: the page format, addresses, the map
scripts/      build, dev server, browser journeys, deployment check, pages written ahead, link pictures
tests/        node:test suites
docs/         the vision, the architecture, the roadmap
```

## Develop

```sh
npm install                      # Node 24
npm run dev                      # http://localhost:3000, with a free mock writer
npm run verify                   # build, types, tests
npx playwright install chromium  # once
npm run e2e                      # the reader's journeys in Chromium
```

The mock replays real recorded pages (try Lanchester's laws, Bog bodies or Lewis gun) and writes stand-ins for anything else. To
see things go wrong, put `[fail-early]`, `[fail-mid]`, `[cut]`, `[slow]` or `[garbled]` in a page's title; a key containing
`bad` is turned down. `npm run dev -- --live` writes for real, with a key from `.env.local` (see `.env.example`).

## Who pays for the words

Anyone gets 10 free pages a month on a device, 100 on a network, written by Claude Sonnet 5.5. After that, readers bring their own
API key: it stays in their browser, goes straight to their provider and is never stored or logged.

## Privacy

No accounts, no cookies that identify anyone, and no record of what anyone reads: visits are counted (Vercel Web Analytics), topics never are. Logs hold the task, model, token counts and timing, never what was read, addresses or keys. Free
pages are counted by a random device cookie and a salted hash of the network, for 30 days.
