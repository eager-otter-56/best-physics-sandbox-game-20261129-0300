[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/eager-otter-56/best-physics-sandbox-game-20261129-0300/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/eager-otter-56/best-physics-sandbox-game-20261129-0300/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

# Topple & Torque — Crashworks Yard

An original, fully offline physics sandbox game built for the make.fun bounty
**best-physics-sandbox-game-20261129-0300**
(https://make.fun/bounty/best-physics-sandbox-game-20261129-0300).

Build it. Pin it. Spring it. Then knock it all down. The Crashworks Yard is a
construction sandbox running on a rigid-body engine written from scratch for
this game — SAT box collision, circle tests, an iterative impulse solver with
Coulomb friction, Baumgarte stabilisation, sleeping bodies, pin joints,
spring links and radial bomb blasts. No physics library, no assets: every
texture is drawn in code and every sound is synthesized with WebAudio.

## The challenges

- **Topple the Tower** — a five-storey tower of wood and steel wears the
  golden STAR CRATE. Swing the 16-ton wrecking ball on its spring, drop
  bombs, or build a ram — land the crate in the green GOAL pad for +1000.
- **Bridge Run** — a car waits on a cliff above a pit. Lay beams across the
  gap, pin the ends, press DRIVE and watch your bridge hold (or not).
- **Pyramid Smash** — a bright pyramid of crates on a steel shelf, a crane
  ball on a spring. Knock 10 or more crates off for the clear.
- **Free Yard** — no rules. Build it tall, build it weird, then wreck it.

## How it plays

- **Tools (keys 1–9):** BEAM (drag to draw a plank at any angle), BLOCK
  (drag to size a crate), BALL, WHEEL, SPRING (click two bodies to link
  them), PIN (pin a body to the world or to another body), BOMB (fused —
  stand back), GRAB (fling bodies with the mouse), ERASE.
- **Materials:** WOOD (light, grippy), STEEL (heavy, slick, bouncy-ish),
  RUBBER (super-grip, very bouncy), ICE (nearly frictionless). The same
  beam behaves completely differently in each.
- **Controls:** SPACE or the PLAY button runs the simulation, G flips
  gravity, SLOW-MO stretches time, B drops a bomb at the cursor, C spawns
  a motorised car, R resets the scene.
- Score for deliveries (+1000), smashes (+100 a crate) and every BOOM (+25).

## Layout

- `game/index.html` + `game/style.css` — the page.
- `game/src/physics.js` — the rigid-body engine.
- `game/src/bodies.js` — body factories and geometry helpers.
- `game/src/materials.js` — the four build materials.
- `game/src/scenes.js` — the three challenges and the free yard.
- `game/src/render.js` — canvas renderer: textured bodies, particles.
- `game/src/hud.js` — toolbar, top bar, title screen, banners.
- `game/src/input.js` — mouse/keyboard routing and UI hit-testing.
- `game/src/audio.js` — synthesized sound effects.
- `game/src/shots.js` — staged scenes for the screenshots.
- `main.ts` — hands the game in (copies `game/` and `screenshots/`, writes
  the dossier). Serve locally with `node serve.ts`.
