# Ember Clash — a two-player fighting game

[![make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Naonweh22/best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Naonweh22/best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

An original two-player fighting game for the [make.fun bounty](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200): **Ember**, the furnace brawler, meets **Tide**, the current striker, in a dusk arena. Best of 3 rounds, 60-second round timer, health bars, special meters, and a winner screen.

## How to play

| | Player 1 (Ember) | Player 2 (Tide) |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block / Crouch | S | ↓ |
| Jab (fast, short reach) | F | J |
| Kick (medium reach, slower) | G | K |
| Special (long lunge, needs full meter) | H | L |

Mouse: click **START FIGHT** or **HOW TO PLAY** on the title screen, the pause button (II) during a fight, or **REMATCH** on the winner screen. `P` pauses, `M` mutes.

## The fight

- **Jab** is fast with short reach; **kick** reaches further but recovers slowly; **special** lunges across the arena and hits hard, but only with a full meter.
- **Block** cuts damage to 1 chip damage and reads clearly with a blue guard arc; blocking builds a little meter.
- Hits freeze the action for a frame (hit-stop), throw sparks, and knock the loser back. Landing hits builds your special meter.
- Win 2 rounds to take the match. A round ends by KO or when the timer runs out — the healthier fighter takes it.

## Run it

Static files only, no build step, no network:

```sh
node serve.ts
# open http://localhost:8080
```

## Layout

- `game/index.html` — page shell, loads `src/main.js`
- `game/src/config.js` — arena, fighters, move data, controls
- `game/src/input.js` — keyboard state and canvas buttons
- `game/src/fighter.js` — fighter state machine (walk, jump, block, attack, hit, KO)
- `game/src/moves.js` — hit resolution, attack boxes vs hurt boxes
- `game/src/audio.js` — synthesized WebAudio sounds (no audio files)
- `game/src/render.js` — arena, fighters, HUD, sparks, screens
- `game/src/main.js` — game loop, rounds, pause, screenshot staging (`?shot=title|fight|special|winner`)
- `main.ts` — copies `game/` and `screenshots/` to the output dir and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## License

MIT — see `LICENSE`.
