# bloodmath

![Bloodmath](logo.png)

An arithmetic speed game with something asleep behind it.

Type the answer, get the next question. Every right answer adds a drum to a looping beat, and the beat keeps the thing asleep. Stop answering, and it wakes.

**Play:** https://bloodmath.chinmay.fyi

[![Watch the trailer](docs/trailer.jpg)](https://bloodmath.chinmay.fyi/trailer)

[Watch the 27-second trailer](https://bloodmath.chinmay.fyi/trailer)

![Laptop, phone and sideways phone](screens/layouts.png)

## Modes

- **Solo:** 30, 60 or 120 seconds, with any mix of + − × ÷. The clock starts with your first digit.
- **Online 1v1:** 60 seconds, same questions, against whoever is waiting or a friend you invite by link. You warm up while you wait.

## Scores without a database

Your best, today's best and your last twenty runs are kept in your own browser.

**Challenge a friend** puts a whole run in a link: the seed of the questions and when each answer came. Whoever opens it gets the same questions and races that run. Anyone can edit a link, so the game says to take it on trust.

## Sound

+ feeds the kick, × the snare, − the hat and ÷ the bass. Each answer changes that drum's pattern: Euclid's algorithm spreads its hits as evenly as they can be over the bar, so the groove keeps moving, while the first kick and the backbeat never do. As it fills, the song around it moves from verse to build to drop to breakdown, with chords and a tune that is revealed one note per answer. Stop, and the drums fall away until only a heart is left. The eyes follow your own pace, so thinking is never punished; only stopping is.

## How it works

The game core is written in [Blood](https://github.com/anomalyco/blood) and compiled to WebAssembly: the questions, the song, every instrument, the eyes and the springs that move their lids. The page around it is plain HTML, CSS and JavaScript. Instruments are synthesised on a second thread, so the page never waits for them.

| File | What it does |
|---|---|
| `problem.blood` | Questions from a seed |
| `beat.blood`, `song.blood`, `tune.blood` | Drum patterns, song sections, chords and the hidden tune |
| `sound.blood` | Every instrument, synthesised |
| `eye.blood` | The creature's eyes |
| `web.blood` | What the page can call |
| `web/page.html` | Layout, input, sound mixing, challenge links and online play |
| `server/arena.js`, `wrangler.jsonc` | The 1v1 server and its Cloudflare settings. It also sends the trailer in parts, which Safari needs |
| `logo-source/draw.py` | Draws `logo.svg` |
| `docs/index.html` | The built game, one self-contained page |
| `docs/` (everything else) | Trailer page, icons, share picture, manifest, sitemap and 404 page, edited by hand |
| `film/` | The source of the trailer |

## Build

Needs [Blood](https://github.com/anomalyco/blood) 0.0.19, `wasm-ld` and Python 3.

```sh
blood pkg lock
blood test
./build.sh        # writes docs/index.html and server/bloodmath.wasm
npx wrangler dev  # the game and its server at http://localhost:8787
```

Solo games also work by opening `docs/index.html` directly.

## Deploy

Every push to `main` deploys to https://bloodmath.chinmay.fyi through Cloudflare's Git integration. Cloudflare has no Blood compiler, so run `./build.sh` and commit `docs/index.html` and `server/bloodmath.wasm` with your change.

To deploy by hand, `npx wrangler deploy` puts the page and the 1v1 server on Cloudflare as one Worker. The server needs one Durable Object, which the free plan includes, with daily limits. On another account, change `routes` in `wrangler.jsonc`, `ARENA` in `web/page.html` and `HOSTS` in `server/arena.js` to your own address.

## Online play

Players meet on the game's own server. It pairs whoever has waited longest, or two friends who share an invite link, gives both the same questions, and keeps the score. It runs the same Blood code as the game, so it checks every answer itself, and it caps how fast anyone can score. It stores nothing: a player exists only while their page is connected.

If the server cannot be reached, the page falls back to two public MQTT relays, [EMQX](https://www.emqx.com/en/mqtt/public-mqtt5-broker) and [HiveMQ](https://www.hivemq.com/mqtt/public-mqtt-broker/). There, nicknames and scores travel unencrypted between players' browsers, and scores are not checked.

## The trailer

The film in `film/` is made with Blood too. `sim/` runs blood down a carved wall as a real liquid film, `draw/` lights and photographs it, and `score/` plays the soundtrack on the game's own instruments. `film/build.sh` makes the whole video. It needs Node 22, ffmpeg and Playwright's headless Chrome as well as Blood, about 8 GB of disk, and roughly 40 minutes.

## Credits

Lettering is based on [Anton](https://fonts.google.com/specimen/Anton), and the text is set in [Sometype Mono](https://fonts.google.com/specimen/Sometype+Mono), both under the SIL Open Font License. The trailer is set in Libre Caslon Condensed and JetBrains Mono, under the same license, and takes its lettering style and impact sounds from the ember style in [vid-gen-skills](https://github.com/ChinmayNoob/vid-gen-skills). The question format follows [Zetamac](https://arithmetic.zetamac.com).
