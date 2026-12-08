[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/dxiao0438-prog/sunset-cup-soccer/rank.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/dxiao0438-prog/sunset-cup-soccer/reward.svg)](https://make.fun/c/best-soccer-game-20261207-1600)

# Sunset Cup Soccer

An original 5-a-side arcade soccer game, built for the
[make.fun best soccer game bounty](https://make.fun/c/best-soccer-game-20261207-1600).

The Sunset Foxes meet the Harbor Gulls in a two-minute final under the
floodlights. Move with WASD or the arrow keys, shoot with Space, pass
toward the mouse with a click (or K), sprint with Shift and pause with P.
The nearest Fox to the ball is yours — the bouncing YOU marker says who.

What is in the game:

- A full match: kickoff, a two-minute clock, goals, throw-ins, corners,
  goal kicks, and a full-time whistle with the final score.
- Two teams of five with a goalkeeper each, readable kits, numbers and
  a stamina ring on the player you control.
- Passing that travels, shots that rise off the grass, tackles that can
  win the ball back, and a crowd that jumps when the ball crosses the line.
- Synthesised sound only (WebAudio kicks, whistles and a crowd bed) —
  no audio files, no network requests, nothing outside `game/`.

## Play it

Serve `game/` with any static server — `node serve.ts` runs one on
http://localhost:8080 — and open it in desktop Chrome. No build step.

## Layout

- `game/index.html` — the page, one canvas.
- `game/src/config.js` — tuning numbers, teams, formation and colours.
- `game/src/random.js` — the seeded random source for repeatable scenes.
- `game/src/input.js` — keyboard and mouse input.
- `game/src/world.js` — players, the ball, the clock, the AI and the rules.
- `game/src/render.js` — the stands, the crowd, the pitch, the players,
  the ball and the scoreboard.
- `game/src/audio.js` — synthesised kicks, whistles and crowd sound.
- `game/src/shots.js` — the fixed scenes behind the screenshots.
- `game/src/main.js` — boot and the one game loop.
- `main.ts` — the make.fun entrypoint: copies `game/` and `screenshots/`
  to `/output` and writes `dossier.json`.
- `screenshots/` — four real renders of the game's own code.

## Screenshots

`shots.json` lists them: title/kickoff, open play, a goal celebration
and full time. Each is staged with `?shot=<name>&seed=1` and painted
twice before the shot is taken.
