# AGENTS.md

## Project shape
- Static, dependency-free browser game: no package manifest, bundler, build step, or test/lint tooling. `index.html` loads `game.js` as a classic script; all gameplay, rendering, and state live in `game.js`. Keep it working when opened via `file://` (avoid ES modules/imports).
- The canvas is fixed at 800x600: `width`/`height` in `index.html` and `W`/`H` in `game.js` must stay in sync; CSS only centers it.

## Run and verify
- Open `index.html` directly, or run `npx serve .` and visit `http://localhost:3000`. No `npm install` is needed.
- There is no automated test suite. Verify changes manually in the browser: arrows rotate/thrust, Space fires and restarts after game over, asteroids split and score, levels advance, and respawn invincibility works.

## Code conventions and gotchas
- UI text and code comments are Spanish; keep player-facing strings in Spanish.
- Input uses `KeyboardEvent.code` (`Space`, `ArrowLeft`, etc.). Use `keys[...]` for held input and `pressed(code)` for one-shot actions; `pressed` consumes the `justPressed` flag.
- The main loop is `requestAnimationFrame`-based with `dt` in seconds clamped to `0.05`. World positions wrap toroidally through `wrap()`.
- Game flow is controlled by `state`: `playing` -> `dead` -> `playing`, or `gameover`. `initGame()` resets a run; `nextLevel()` calls `ship.reset()` and spawns `3 + level` large asteroids.
- Asteroid sizes 3/2/1 are indexed through `RADII`, `SPEEDS`, and `POINTS`; `Asteroid.split()` creates the next smaller pair.
- README mentions power-ups and an "estrella fugaz" asteroid, but neither exists in the current `game.js`; treat that feature list as aspirational unless implemented.
