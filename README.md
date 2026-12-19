# makefun-aeris-post-flight

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/faaatopoa-byte/makefun-aeris-post-flight/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/faaatopoa-byte/makefun-aeris-post-flight/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

**AERIS POST — Ember Archipelago** is a complete flight game for the
[make.fun best flight game bounty](https://make.fun/bounty/best-flight-game-20261219-1200).
You fly the mail across a seeded archipelago in a brass-and-cream courier
plane: twelve sorties of ring courses, cargo drops, rescue circles and
sentinel screens, in morning, noon, golden hour, dusk, night and storm.

## Play

Open `game/index.html` in a desktop browser (or serve `game/` with any static
server). No network, no build step, no dependencies.

- **W / S** throttle · **A / D** bank · **↑ / ↓** pitch · hold mouse to steer
- **Shift** boost · **B** brake · **F** decoy flare · **H** silent running
- **Space** drop cargo · **C** cockpit / chase · **G** gear · **P** pause

Throttle, bank, pitch, stall, wind, fuel and hull all push on each other.
Storm sentinels patrol, track, lock and fire; decoy flares, cloud cover and
silent running break them. Between sorties the hangar sells six perks —
engine, armour, flares, quiet muffler, belly tank and courier wings — each
visible on the airframe.

## Layout

- `game/` — the playable static game (canvas, ES modules, synthesised audio)
- `screenshots/` — real renders of the game
- `main.ts` — Node 22 hand-in program; writes `game/`, `screenshots/` and
  `dossier.json` to `/output` (or `$MAKEFUN_OUTPUT_DIR`)
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

MIT licensed. Original idea, art, names and sound.
