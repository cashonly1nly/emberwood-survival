[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/cashonly1nly/emberwood-survival/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/cashonly1nly/emberwood-survival/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

# Emberwood Survival

A lone survivor in the ember woods. Gather wood, stone, and berries by day,
build a campfire, walls, and a shelter by dusk — the wolves come out at night.
Keep your health and hunger up, hold the line through the dark, and survive
to the dawn of **Day 4** to win.

## How it plays

- **Day (150s):** explore the 48×30-tile woods, chop trees, mine rocks, and
  pick berry bushes. Berries are food — eat them with **R** when hunger runs low.
- **Dusk:** build your camp. Campfires repel wolves, walls block them, and a
  shelter slowly restores your health.
- **Night:** wolves spawn and hunt you. Fight back with your axe (Space or
  click) or stay inside the firelight. Rain makes hunger drain faster.
- **Win:** live to see the dawn of Day 4. **Lose:** your health reaches zero.

## Controls

| Key | Action |
| --- | --- |
| W / A / S / D or Arrow keys | Move |
| E (hold) | Gather the nearest resource |
| Space or mouse click | Swing the axe |
| R | Eat a berry |
| B | Build a Campfire (5 wood, 3 stone) |
| V | Build a Wooden Wall (4 wood) |
| C | Build a Shelter (8 wood, 4 stone) |
| T | Build a Torch (2 wood) |
| P or Esc | Pause |
| M | Mute / unmute |
| Enter / Space | Start, restart, confirm |

## How to run

No build step, no dependencies, no network. Serve the `game/` directory with
any static server and open `index.html`:

```sh
cd game
python3 -m http.server 8123
# open http://127.0.0.1:8123/
```

Optional URL parameters: `?seed=N` for a fixed world, `?debug=1` to expose
`window.__emberwood` (with `fastForward(seconds)`), `?shot=cover|night|build|gather`
to stage a deterministic screenshot scene.

## Prize

This entry is for the make.fun competition
[best-survival-game-20261130-2200](https://make.fun/bounty/best-survival-game-20261130-2200)
— $100 total prize pool, 50 paid places: 1st $20, 2nd $11, 3rd $7, 4th $5,
5th $3, 6th–14th $2, 15th–50th $1. Entries close 2026-12-01 22:00 UTC.
No entry fee.

## File layout

```
repo-v2/
├── LICENSE                 MIT license
├── README.md               this file
├── main.ts                 hand-in program: copies game/ + screenshots/ to
│                           /output (or $MAKEFUN_OUTPUT_DIR) and writes
│                           dossier.json via vendor/makefun-game.ts
├── shots.json              the four screenshot scenes (name + query)
├── screenshots/            1-cover.jpg, 2-night.jpg, 3-build.jpg, 4-gather.jpg
├── vendor/
│   └── makefun-game.ts     make.fun's vendored dossier library (unchanged)
└── game/                   the game — static files only
    ├── index.html          page, canvas, status region
    └── src/
        ├── main.js         boot, fixed-step loop, screens, shots
        ├── config.js       tuning constants and palette
        ├── random.js       seeded LCG random
        ├── world.js        tile map, resources, floaters, particles, rain
        ├── daynight.js     clock, day/night cycle, darkness
        ├── player.js       movement, gathering, eating, hunger
        ├── inventory.js    pack slots and resource helpers
        ├── crafting.js     build menu, structures, fire glow, shelter rest
        ├── enemies.js      wolf spawning and AI
        ├── input.js        keyboard/mouse input and action bits
        ├── audio.js        WebAudio-synthesized sounds and music
        ├── render.js       all canvas drawing (world, HUD, screens)
        └── shots.js        deterministic staged scenes for screenshots
```

All art is drawn in code and all sound is synthesized with WebAudio —
there are no image, audio, or network assets.
