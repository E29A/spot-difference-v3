# Bramblewick — Spot the Difference

[![make.fun · best-spot-the-difference-game-20261215-0400](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/E29A/spot-difference-v3/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/E29A/spot-difference-v3/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)

A whimsical animal-village spot-the-difference game, painted entirely in
code on canvas — no external assets, fonts or network. Built for the
make.fun bounty:
https://make.fun/bounty/best-spot-the-difference-game-20261215-0400

Meet the villagers of Bramblewick: Bruno the bear baker, Fiona the fox
postmistress, Professor Hoot the owl librarian, Pip the frog, Rosie the
rabbit and Captain Waddle the penguin. Each of the six scenes hides 9–10
differences between the twin pictures — winks, missing bow ties, flipped
birds, moved flower pots, changed numbers, snuffed candles and more.

## How to play

- Click a difference on **either** picture. Found differences get a gold
  ring and a green check on both sides.
- Watch the big REMAINING counter, the 2:30 timer and your 3 mistakes.
- 3 hints per scene (pulsing ring, −200 points), combo-scaled scoring,
  clear bonuses and a star rating.
- Scene tabs switch villages spots; win/lose overlays offer next/retry.
- Keyboard: `1`–`6` scenes, `H` hint, `R` restart, `M` mute, arrow keys
  move a crosshair, `Tab` switches picture, `Enter` picks.
- Synthesized WebAudio sound effects, mutable. Works offline.

## Run it

Open `game/index.html` in any browser (file:// works), or serve locally:

```sh
node serve.ts            # http://localhost:8080
node main.ts             # copies game/ + screenshots/ to /output, writes dossier.json
MAKEFUN_OUTPUT_DIR=out node main.ts   # local dossier test
```

Screenshot staging: `?shot=cover|scene1..6|win|hint`, cover palettes via
`?palette=berry|sunny|meadow`, self-test via `?test=1` (10 checks).

## Scenes

| # | Scene | Differences |
|---|-------|-------------|
| 1 | Bruno's Bakery | 10 |
| 2 | Fiona's Post Office | 9 |
| 3 | Professor Hoot's Library | 9 |
| 4 | Pip's Pond Party | 9 |
| 5 | Rosie's Garden Tea | 10 |
| 6 | Captain Waddle's Harbour | 9 |

All art is original and deterministic (seeded): layered gradients, soft
shadows, speckle texture, rim light, vignette and parallax hills/trees
behind one big expressive character per scene.

MIT licensed — see LICENSE.
