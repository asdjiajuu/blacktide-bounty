# Blacktide Bounty — a pirate game

[![make.fun · best-pirate-game-20261130-1000](https://make.fun/badge/best-pirate-game-20261130-1000.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000?utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000)
[![rank](https://make.fun/badge/best-pirate-game-20261130-1000/asdjiajuu/blacktide-bounty/rank.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000)
[![reward](https://make.fun/badge/best-pirate-game-20261130-1000/asdjiajuu/blacktide-bounty/reward.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000?utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000)

Sail a lone pirate ship across a storm sea. Sink enemy sloops and
galleons with cannon volleys, scoop up floating gold, dodge the rocks,
and outrun the storm cells — the higher your bounty climbs, the rougher
the seas get.

## How to play

Open `game/index.html` in a desktop browser. No network, no build step,
no files beyond `game/` — every sound is synthesized with WebAudio.

| Key | Action |
|---|---|
| W / ↑ | Sail (accelerate) |
| A D / ← → | Steer |
| S / ↓ | Slow down |
| SPACE | Fire a cannon volley |
| P | Pause |
| M | Mute |
| R | Sail again after a shipwreck |
| ENTER / click | Start from the title screen |

Cannonballs fly where the bow points, in a three-ball spread. Sinking a
sloop pays 100 and always drops a coin; a galleon pays 250 and drops a
chest plus coins. Coins and chests drift toward your ship when you sail
close, and pickups chained inside four seconds build a combo up to x5.
Rocks cost 18 hull, enemy cannonballs 8, storm water 7 per second, and a
lightning strike 15. At 400 score the level rises: faster spawns, more
storms, and galleons join the hunt. The title screen runs an attract
mode — the ship sails itself while you decide.

## Files

- `game/index.html` — the page.
- `game/src/config.js` — every tunable number in one place.
- `game/src/rng.js` — the seeded random generator behind the world, so a
  game replays exactly.
- `game/src/audio.js` — synthesized sound effects, no audio files.
- `game/src/world.js` — the simulation: ships, cannons, treasure, rocks,
  storms, scoring, levels and combos.
- `game/src/render.js` — procedural canvas art, HUD and screens.
- `game/src/shots.js` — the staged screenshot scenes behind `?shot=`.
- `game/src/main.js` — keyboard input, the frame clock, attract mode.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  the output directory and writes `dossier.json` with the vendored
  make.fun library.
- `tests/logic.test.mjs` — logic tests (`node --test tests/logic.test.mjs`).
- `screenshots/` — four real renders of the game running in a browser.

## Screenshots

`?shot=start|combat|treasure|storm` stages one frozen scene of the game
for a screenshot, stepped a fixed number of frames so the sea settles.
