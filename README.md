[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/eager-otter-56/best-physics-sandbox-game-20261129-0300/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/eager-otter-56/best-physics-sandbox-game-20261129-0300/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

# TOPPLE & TORQUE — Crashworks Yard

A 2D physics sandbox game for the [make.fun bounty "Make the best physics sandbox game"](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300). Build with beams, blocks, balls, wheels, springs and pins — then topple towers, bridge pits and smash pyramids with a custom rigid-body engine (stacking, SAT collisions, pin joints, springs, bombs). No physics library; everything from scratch.

## Play

Open `game/index.html` in a desktop browser, or serve it locally:

```sh
node serve.ts
# → http://localhost:8080
```

- **1–9** pick a tool (beam, block, ball, wheel, spring, pin, bomb, grab, erase)
- **Drag** to place beams and blocks; click to drop balls and wheels
- **SPACE** play / pause · **B** bomb · **C** car · **D** drive · **G** flip gravity · **R** reset
- **M** cycles the build material (wood / steel / rubber / ice)

## Challenges

- **Topple the Tower** — knock the gold star crate into the GOAL pad
- **Bridge Run** — bridge the pit and drive the car across
- **Pyramid Smash** — knock 10 crates 78px+ from home
- **Free Yard** — no rules, just build and break

## Layout

- `game/` — the game itself (`index.html`, `style.css`, `src/*.js`)
- `screenshots/` — four renders of the game: title, build, collapse, delivered
- `main.ts` — hand-in entrypoint: copies `game/` + `screenshots/` to the output dir and writes `dossier.json` via `vendor/makefun-game.ts`
- `serve.ts` — tiny static server for local play-testing
- `shots.json` — which `?shot=` staging each screenshot uses
