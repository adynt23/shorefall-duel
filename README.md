# Shorefall Duel

[![make.fun bounty](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/adynt23/shorefall-duel/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/adynt23/shorefall-duel/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

An original two-player fighting game for the [make.fun](https://make.fun) bounty
"Make the best two-player fighting game". Two fighters share one screen and one
keyboard; win two rounds to take the match. Everything is painted on canvas and
every sound is synthesised with WebAudio — the game ships zero images and makes
no network requests.

## Play

```sh
node serve.ts          # serves game/ on http://localhost:8080
```

Open the page in a desktop browser. Press ENTER to choose fighters, or click.

## Controls

| Action | Player 1 | Player 2 |
| --- | --- | --- |
| Move | A / D | Left / Right arrows |
| Jump | W | Up arrow |
| Crouch / block (hold) | S | Down arrow |
| Light attack | F | K |
| Heavy attack | G | L |
| Special (projectile, 30 meter) | H | ; (semicolon) |

Esc pauses. On the select screen, T changes stage and M toggles VS CPU / 2 players.

## The fighters

- **MIRA the Netmancer** — fast, short reach (light 92 / heavy 118). Wins up close.
- **OSKAR the Anchorhand** — slow, enormous reach (light 108 / heavy 146), heavy damage.
- **TIKA the Cartographer** — balanced at every distance (light 100 / heavy 132).

Every move is data-driven: range, startup, active and recovery frames, damage,
chip damage, knockback, hitstun and blockstun live in `game/src/fighters.js`.
Crouch attacks hit low and beat a standing guard; jump attacks hit overhead.
Blocked hits deal chip damage. Landing hits builds meter; specials cost 30.

## Stages

- **Basalt Steps at Low Tide** — black stone columns, teal tide pools, gulls.
- **Night Market Lantern Yard** — warm paper lanterns over dark market stalls.

## Modes and screenshot tooling

- VS CPU (AI opponent) or local 2-player on one keyboard.
- Attract demo: the title screen plays AI vs AI behind the logo; `?demo=1`
  runs a full demo match.
- Staged screenshots: `?shot=cover|midfight|special|winner|select&seed=7`
  builds a deterministic mid-fight state through the real simulation and
  freezes it. `shots.json` lists the four shipped shots.

## Layout

- `main.ts` — hand-in program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` via `vendor/makefun-game.ts`.
- `game/index.html` + `game/src/*.js` — the game (config, random, moves,
  fighters, stages, input, physics, ai, particles, audio, render, hud,
  shots, main).
- `screenshots/` — four real renders of the game (first by name is the cover).
- `tests/combat.test.mjs` — `node --test tests/combat.test.mjs`.

License: MIT (see LICENSE).
