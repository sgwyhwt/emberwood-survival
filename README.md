[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/sgwyhwt/emberwood-survival/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/sgwyhwt/emberwood-survival/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

# Emberwood

A lone forager survives in a haunted pine forest. **Emberwood** is a top-down 2D
survival game drawn entirely on canvas, with synthesized WebAudio sound and no
network requests: chop pines for wood, crack rocks for stone, pick berries,
build a campfire before nightfall, and hold the firelight while wolves circle
it. Cook the meat they drop, raise a shelter to sleep through the night, and
see how many days you can last.

Day and night run on a four-minute cycle. Hunger drains faster in the dark,
wolves hunt only at night, and firelight is the one thing they will not cross.
Rain, drifting cloud, dawn fog and night fireflies give the forest its mood.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 — no build step, no install.

## Controls

- **WASD / arrows** — move
- **Mouse click** — chop, gather, mine, attack toward the cursor
- **1–4** — hotbar: axe, spear, torch, berries
- **E** — cook meat at a campfire / sleep at a shelter
- **Q** — eat (cooked meat, then berries)
- **C** — crafting panel (campfire, shelter, spear, torch)
- **M** — mute
- **R** — restart after game over

## Crafting

| Item | Cost | What it does |
| --- | --- | --- |
| Campfire | 5 wood, 3 stone | Light radius, repels wolves, cook meat, slow heal |
| Shelter | 8 wood | Sleep to skip the night and heal |
| Spear | 3 wood, 2 stone | Longer reach, more damage |
| Torch | 2 wood, 1 stone | Portable light that follows you |

<sub>Entered on [make.fun](https://make.fun/?ref=6y9ng0ac&utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>
