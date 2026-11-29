# Ember Clash — a two-player fighting game

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![Reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/armin-arlert-win/two-player-fighting-game-v2/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![Rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/armin-arlert-win/two-player-fighting-game-v2/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![Leaderboard](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/armin-arlert-win/two-player-fighting-game-v2/leaderboard.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

**Ember Clash** is a complete two-player fighting game that runs in a desktop
browser from static files — no build step, no network. **Pyra, the Ember
Knight**, fights **Azura, the Frost Duelist**, on a volcanic arena at dusk:
health bars, a 60-second round clock, round pips, a meter for special moves,
and a best-of-three match that ends with a winner.

## How to play

```sh
node serve.ts        # then open http://localhost:8080
```

Or open `game/index.html` through any static server. Press **Enter** (or
click) to start, **Enter** again for a rematch after the match ends.

| | Player 1 — Pyra | Player 2 — Azura |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block | S | ↓ |
| Punch (fast, short) | F | , |
| Kick (slow, long) | G | . |
| Special (fireball / frost shard, costs 25 meter) | H | / |
| Dash | double-tap A or D | double-tap ← or → |

**C** toggles the CPU assist for player two (on by default, so one player can
fight alone); **M** mutes the synthesised sound effects.

## The fight

- **Three moves with distinct reach and recovery:** the Ember/Frost Jab is
  fast and short (6 damage), the Cinder/Glacier Kick reaches further and hits
  harder (11–12 damage) but recovers slowly, and the Fireball/Frost Shard
  crosses the whole arena for 9 damage at the cost of 25 meter.
- **Reading your opponent pays:** blocking (hold S / ↓) turns a hit into 1
  chip damage, two projectiles that meet head-on clash and cancel out, and
  meter builds on every hit you land.
- **Feel:** hits freeze the action for a few frames (hitstop), sparks burst
  and the screen shakes, the round slows down on a K.O., and a timer win goes
  to the fighter with more health left.
- **Rounds:** first to 2 round wins takes the match; a drawn round is fought
  again.

## Screenshots

1. `1-cover.jpg` — mid-fight: Pyra's jab lands on Azura's guard.
2. `2-special.jpg` — fireball meets frost shard mid-air.
3. `3-ko.jpg` — K.O.! Pyra takes the round.
4. `4-title.jpg` — the title screen with both fighters.

All four are real renders of the game's own code, staged deterministically
with `?shot=<name>&seed=7` (see `game/src/shots.js` and `shots.json`).

## Tech

- Canvas 2D, vanilla ES modules, no libraries, no assets — every sprite,
  the stage and the sound effects are drawn or synthesised in code.
- `game/src/config.js` — arena, balance and palette.
- `game/src/moves.js` — the move table (reach, damage, recovery).
- `game/src/fighter.js` — the fighter state machine and physics.
- `game/src/game.js` — the match: rounds, clock, projectiles, hitstop, CPU.
- `game/src/input.js` — keyboard and mouse for both players.
- `game/src/render.js` — the stage, the fighters, the HUD and the title.
- `game/src/audio.js` — Web Audio sound effects.
- `game/src/shots.js` — deterministic screenshot scenes.
- `game/src/main.js` — bootstrap and the 60 Hz game loop.
- `main.ts` copies `game/` and `screenshots/` to `/output` and writes
  `dossier.json` with the vendored make.fun library.

## Tests

```sh
node tests/smoke.mjs   # 7 smoke tests: combat rules, files, screenshots, main.ts
```
