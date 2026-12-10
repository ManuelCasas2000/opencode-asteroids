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
- A speed power-up exists in `game.js`: it spawns occasionally and stays on the field until collected; once collected it lasts 5 seconds, doubles ship thrust while active, resets duration on re-pickup, and is rendered in the HUD with a countdown bar. Keep this behavior/doc aligned when changing it.
- A triple-shot ability exists in `game.js`: `T` toggles it on for 5 seconds (pressing `T` again disables it early); while active, each Space press fires three bullets with 4° between trajectories, and the HUD shows a countdown bar. Keep this behavior/doc aligned when changing it.
- Shield is a rechargeable manual ability in `game.js`: `E` toggles it, energy drains while active and recharges after a short delay, depleted shield locks until minimum energy. While active it blocks ship collisions (destroys threats without score; asteroids still split). HUD and ship ring show status/energy. Keep this behavior/doc aligned when changing it.
- Ship skins exist in `game.js`: `C` cycles vector skins (incluye "Azul XL": azul, x2 tamaño y x2 puntos), selection persists in `localStorage` under `asteroids-skin`, and life icons/HUD use the selected skin. Keep this behavior/doc aligned when changing it.
- `ShootingStar` is a special asteroid (star shape, faster, timed, 150 points). It is separate from regular asteroids: it does not split and does not block level completion. Keep this behavior/doc aligned when changing it.
