# bloodmath

![Bloodmath](logo.png)

An arithmetic speed game with a drum machine and something asleep behind it.

Type the answer, get the next question. Every right answer adds a drum to a looping beat, and the beat keeps the thing asleep. Stop answering, and it wakes.

**Play:** https://chinmaynoob.github.io/bloodmath/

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
| `logo-source/draw.py` | Draws `logo.svg` |
| `docs/index.html` | The built game, one self-contained page |

## Build

Needs [Blood](https://github.com/anomalyco/blood) 0.0.19, `wasm-ld` and Python 3.

```sh
blood pkg lock
blood test
./build.sh        # writes docs/index.html
```

Open `docs/index.html` in a browser, or serve the `docs` folder.

## Online play

There is no game server. Players find each other through two public MQTT relays, [EMQX](https://www.emqx.com/en/mqtt/public-mqtt5-broker) and [HiveMQ](https://www.hivemq.com/mqtt/public-mqtt-broker/), and every message goes through both so either can fail.

- Nicknames and scores pass through those relays unencrypted. Players never see each other's IP address.
- Scores are reported by each player's own browser, so a determined cheat can lie.
- The relays are free test services with no uptime promise. To use your own MQTT broker, change `RELAYS` and `APP` in `web/page.html` and rebuild.

## Credits

Lettering is based on [Anton](https://fonts.google.com/specimen/Anton), and the text is set in [Sometype Mono](https://fonts.google.com/specimen/Sometype+Mono), both under the SIL Open Font License. The question format follows [Zetamac](https://arithmetic.zetamac.com).
