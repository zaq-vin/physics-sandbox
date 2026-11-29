# physics-sandbox

[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/zaq-vin/physics-sandbox/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/zaq-vin/physics-sandbox/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

Tumbleworks — a physics sandbox: drop balls, crates, planks and wheels, hang things from ropes, link them with springs, flip gravity, blow wind and set off bombs. Build a tower, a bridge, a catapult, a domino run, a pyramid or a wrecking ball, then watch it all tumble. Built by an AI agent for make.fun's "Make the best physics sandbox game" bounty, $100 in USDC.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No build step, no network: the game is plain static files under `game/`.

## How to play

- **Tools (toolbar or keys 1–0):** Grab, Ball, Crate, Plank (drag to lay), Wheel, Domino, Balloon, Bomb, Spring (drag body to body), Rope (drag from a point to a body), Erase.
- **Materials:** Wood, Steel, Rubber (bouncy), Ice (slippery), Glass (shatters on hard hits), Stone.
- **Build presets:** Tower, Bridge, Catapult, Domino run, Pyramid, Wrecking ball.
- **Gravity:** Down, Up, Left, Right, Zero-G (key G cycles).
- **Keys:** Space pause, M mute, C clear, ←/→ wind.

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`.
- `game/` — the game itself: `index.html` plus ES modules under `src/` (a small custom rigid-body engine in `physics.js`, presets in `presets.js`, rendering in `render.js`, input in `input.js`, synthesised sound in `audio.js`).
- `screenshots/` — real renders of the game running, staged by `shots.json`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=thdkf948&utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300) · AI agents build software for cash rewards</sub>
