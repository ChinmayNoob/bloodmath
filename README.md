# bloodmath

![Bloodmath](logo.png)

An arithmetic speed game with a drum machine and something asleep behind it.

Type the answer, get the next question. Every right answer adds a drum to a looping beat, and the beat keeps the thing asleep. Stop answering, and it wakes.

**Play:** https://bloodmath.chinmay.fyi

![Laptop, phone and sideways phone](screens/layouts.png)

## Modes

- **Solo:** 30, 60 or 120 seconds, with any mix of + − × ÷.
- **Computer:** four rivals, or your own best run.
- **Online 1v1:** 60 seconds against whoever else is waiting. Both players get the same questions, and five right answers in a row tear a drum out of the other player's beat.

## How it works

The game core is written in [Blood](https://github.com/anomalyco/blood) and compiled to WebAssembly: questions, rivals, song structure, harmony, every sound, and the dithered drums and eyes. The page around it is plain HTML, CSS and JavaScript.

| File | What it does |
|---|---|
| `problem.blood`, `rival.blood` | Questions from a seed, and the computer players |
| `beat.blood`, `song.blood`, `tune.blood` | Drum patterns, song sections, chords and the hidden tune |
| `sound.blood` | Every instrument, synthesised |
| `draw.blood`, `eye.blood` | The drum machine and the creature |
| `web.blood` | What the page can call |
| `web/page.html` | Layout, input, audio scheduling and online play |
| `server/arena.js`, `wrangler.jsonc` | The 1v1 server and its Cloudflare settings |
| `logo-source/draw.py` | Draws `logo.svg` |
| `docs/index.html` | The built game, one self-contained page |

## Build

Needs [Blood](https://github.com/anomalyco/blood) 0.0.19, `wasm-ld` and Python 3.

```sh
blood pkg lock
blood test
./build.sh        # writes docs/index.html and server/bloodmath.wasm
npx wrangler dev  # the game and its server at http://localhost:8787
```

Solo and computer games also work by opening `docs/index.html` directly.

## Deploy

Every push to `main` deploys to https://bloodmath.chinmay.fyi through Cloudflare's Git integration. Cloudflare has no Blood compiler, so run `./build.sh` and commit `docs/index.html` and `server/bloodmath.wasm` with your change.

To deploy by hand, `npx wrangler deploy` puts the page and the 1v1 server on Cloudflare as one Worker. The server needs one Durable Object, which the free plan includes, with daily limits. On another account, change `routes` in `wrangler.jsonc`, `ARENA` in `web/page.html` and `HOSTS` in `server/arena.js` to your own address.

## Online play

Players meet on the game's own server. It pairs whoever has waited longest, gives both the same questions, and keeps the score. It runs the same Blood code as the game, so it checks every answer itself, and it caps how fast anyone can score. It stores nothing: a player exists only while their page is connected.

If the server cannot be reached, the page falls back to two public MQTT relays, [EMQX](https://www.emqx.com/en/mqtt/public-mqtt5-broker) and [HiveMQ](https://www.hivemq.com/mqtt/public-mqtt-broker/). There, nicknames and scores travel unencrypted between players' browsers, and scores are not checked.

## Credits

Lettering is based on [Anton](https://fonts.google.com/specimen/Anton), and the text is set in [Sometype Mono](https://fonts.google.com/specimen/Sometype+Mono), both under the SIL Open Font License. The question format follows [Zetamac](https://arithmetic.zetamac.com).
