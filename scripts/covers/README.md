# The covers

A card on the front page is a cover: a picture so good you want the article behind it. Each is our own render, made in
headless Blender from the scene in this folder, and nothing here is deployed. (The first thirteen were made in Will's
portfolio repository, `pieces/dorkhub/covers`, with the kit this one is a copy of; their scenes stay there.)

```sh
scripts/covers/shoot.py <topic> --shape square --draft                    # seconds: 900 px, 64 samples
scripts/covers/shoot.py <topic> --shape wide --proof --set ev=.6          # 1400 px, 256 samples; --set turns a c.opt()
scripts/covers/shoot.py <topic> --shape square,wide --state lit,dark --final --site   # full size, into src/static/covers
```

`solar-eclipses` and `wormholes` are drawn in numpy and only developed in Blender: give them `--flat`. `snowflakes` and
`slime-moulds` are grown, by a small C program each compiles with `clang`. A final takes one to eight minutes. Never open the Blender app: Will's own may be open.

A scene is one file with `def scene(c):`, where `c` is the `Cover` in `kit.py` (its method names say what it does):
`c.material`, `c.surface` and `c.grid` (meshes from numpy arrays), `c.light`, `c.card` (a panel only reflections see),
`c.camera`, `c.cached` (slow work, done once), `c.pick(wide=…, square=…)` for what differs by shape, `c.opt('name', default)`
for a knob, `c.finish` for exposure, bloom and vignette.

## What makes a good one
1. One idea you can say in six words, the topic's own: known in half a second, and never seen quite like this.
2. One light, and it belongs to the subject: a candle, a low sun, the lure itself. The rest shapes the dark.
3. Close, and running out of the frame. Focus falls on one thing; the rest goes soft.
4. Detail at three sizes: the form, the texture, the fine grain. Break edges, vary roughness, add dirt and wetness.
5. The top left stays quiet for the kind and the title (60% of the width, the top quarter), the top right for the arrow.
6. Look at reference photographs first, and get the facts right: the picture is part of an encyclopedia.
7. Judge it at the size of a card, beside its neighbours, then at full size for flaws.

Every cover needs `square` (phones, and most cards) and `wide` (the head of its article), and its card's own shape
(`hero`, `tall` or `strip`), each `lit` and `dark` (`c.lit`, `c.light(…, lit_only=True)`): the page fades one over the
other as a reader reaches the card, so the dark one still shows the subject. Lit under 200 KB, dark under 60 KB
(`--quality`, 86 unless it needs less); `tests/front.test.js` checks both, and that the cards leave no holes.
Then add the card to `CARDS` in `lib/front.js`, and run `node scripts/share.mjs` for its link picture.
