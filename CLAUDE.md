# dorkhub.com

An encyclopedia that writes itself around your curiosity: any phrase can open a page, written as you arrive. Will is the
founder, product owner and art director; agents build everything. The goal is a beautifully impressive app, so weigh any
code, test or process by what it does for the person reading.

- `docs/vision.md`: the product and Will's standing design calls. Read it before changing anything a reader sees.
- `docs/roadmap.md`: what is live, what is next, what waits on Will.
- `docs/architecture.md`: what has to stay true that the code can't tell you, and why.

## Commands

- `npm run dev`: http://localhost:3000 with a free mock writer (`PORT` moves it, and any number can run at once).
  `-- --live` writes with the real one.
- `npm run verify`: build, types and tests, in seconds. `npm run e2e`: the reader's journeys in Chromium, under a minute;
  `npm run e2e -- <part of a name>` runs one.
- `node scripts/prove.mjs https://dorkhub.com`: checks a deployment (`--spend` writes two pages for real).
- `scripts/seeds.mjs` is for the pages kept ready ahead of time. Agents write them here, on Will's subscription rather than the API:
  `prompt "<title>"` prints a page's exact prompt, a second agent checks its facts, `keep <folder> <model>` holds it to the bar; `scripts/share.mjs` draws the pictures links show.

## Shipping

`main` deploys to production the moment it is pushed. CI runs both commands on every pull request; merge when it is green.
Will has given agents merge and deploy rights, with one condition: anything a reader would notice gets his look first.

Pushes are scarce. His Vercel plan allows 100 deployments a day across all his projects, and running out blocked a release
for a day. Iterate locally, push a branch when it is ready to be looked at, and let docs travel with the change they describe.

## Working with Will

He decides from what he sees, so build the idea and show it. Asks go on his review desk, a private page
(https://claude.ai/artifact/5H9tMoB19rZjCUkfkHKSLP): numbered, each with pictures and a link, only what is open. He answers
there with Approve, Revise or Deny and a note, stored at `verdicts/<id>`; look for answers when a session starts. In the main
checkout, `node .e2e/desk/build.mjs` rebuilds it from the lists at its top.

In chat he wants a few plain paragraphs and a recommendation. When he sends a numbered list, answer every item.

## Ask him first

- Pricing, launch, which topics get pages, which models write, turning on a provider, the size of the free trial.
- Spending beyond $20 a month of testing. Below that he has said to just spend it: "Full permissions to spend away on this
  testing."
- Deleting anything of his, or changing a setting in any of his accounts.

## Access

- **Vercel** (project willgibs/dorkhub): through his signed-in Chrome, read-only. The Vercel CLI and connector here belong to
  another team and can't see it. Preview links need his login.
- **Anthropic Console**, workspace "Dorkhub" ($50 a month): it pays for the free pages. Keys and limits are his to change.
- **Cloudflare** holds the domain's DNS and email: leave MX, SPF and DKIM alone.
- **GitHub**: `gh` is signed in as willgibs, and the repository is public.
- Requests to other sites carry a generic User-Agent and nothing about Will.
