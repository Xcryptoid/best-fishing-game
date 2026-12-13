# Last Light Lagoon

[![Competition](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![Rank](https://make.fun/badge/best-fishing-game-20261213-1200/Xcryptoid/best-fishing-game/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![Reward](https://make.fun/badge/best-fishing-game-20261213-1200/Xcryptoid/best-fishing-game/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

One golden evening on a quiet lagoon. One rod, one pier, and a sun that will
not wait. **Last Light Lagoon** is a complete fishing game that plays offline
in a desktop browser from its own static files — every pixel painted and
every sound synthesised in code, no assets, no network requests.

## How to play

- **Aim** with the mouse (or ← / →), **hold** the mouse button or SPACE to
  charge the cast, release to throw. The dotted arc shows where the bobber
  will land; far casts reach deep water where richer fish live.
- **Watch the bobber.** A shadow circles it and nibbles fake you out —
  strike (click / SPACE) only when it plunges and the **!** flashes.
  Striking early scares the fish away; striking within a blink of the
  plunge is a **perfect strike** that stuns the fish for the fight.
- **Fight the tension.** Hold to reel, ease off when the fish surges. Keep
  the needle out of the red or the line snaps; let it run too far and it
  slips the hook. Fish leap, and every leap jerks the tension up.
- **The day is the timer.** The sun slides from golden afternoon through
  ember dusk to a starry night. Dusk and darkness bring rarer fish —
  the Glass Koi, the Moonfin, and the legendary Gilded Lanternfish.
- **Spend your coins** in the tackle shop (**B**): a longer rod, stronger
  line, honey bait for rare fish, a paper lantern that stretches the day.
  Check the catch log (**L**) to see what the day was worth. Consecutive
  catches build a streak bonus. **M** mutes.

Eight original species, each with its own rarity, weight, value, fight
strength, preferred depth and time of day. When the light is gone you get
the reckoning: fish caught, total worth, best catch, and your angler grade.

## Run it

```sh
node serve.ts          # then open http://localhost:8080
```

Node 22.18 or later; the game itself is plain HTML/CSS/JavaScript under
`game/` with no build step and no dependencies. `node main.ts` performs the
make.fun hand-in (copies `game/` and `screenshots/` to `/output`, or to
`MAKEFUN_OUTPUT_DIR`, and writes `dossier.json`).

## Layout

- `game/index.html` — the page; `game/src/` holds one job per file:
  `config.js` (species, upgrades, tuning), `world.js` (rules and state),
  `scene.js` (sky, water, pier, angler), `fishart.js` (species painter),
  `render.js` (line, bobber, hooked fish), `hud.js` (meters, shop, log,
  title, day-end), `input.js`, `audio.js` (WebAudio synthesis),
  `random.js` (seeded RNG), `shots.js` (staged screenshot scenes), `main.js`.
- `screenshots/` — four real renders of the game (`?shot=cover|fight|log|shop`).
- `vendor/makefun-game.ts` — the kit's dossier library, copied unchanged.

## License

MIT — see [LICENSE](LICENSE).
