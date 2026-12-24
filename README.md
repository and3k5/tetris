# tetris

My own version of tetris made in JS

## Get started

```sh
npm install
```

### Launch web (local)

```sh
npm run --workspace packages/web dev
```

## Controls

| Action       | Keyboard    | Touch              |
| ------------ | ----------- | ------------------ |
| Move         | Left/Right  | Drag sideways      |
| Rotate right | Up or X     | Tap the right half |
| Rotate left  | Z           | Tap the left half  |
| Fall faster  | Down        | Drag down slowly   |
| Drop         | Space       | Flick down         |
| Hold         | C or Shift  | Tap the Hold box   |
| Pause        | P or Escape | Pause button       |

On touch screens there are also buttons, which can be hidden in the settings.

## Game modes

"Game modes" on the start and pause screens changes the rules. The choices end up in the address, so
they can be shared as a link:

| Parameter     | Effect                                                               |
| ------------- | -------------------------------------------------------------------- |
| `setup=ez`    | Only squares                                                         |
| `setup=ez2`   | Only L, J and long bricks                                            |
| `setup=long`  | Only long bricks                                                     |
| `setup=shit`  | Only zigzags                                                         |
| `next=ez`     | Easy: you get the brick that fits best                               |
| `next=rude`   | Rude: you usually get the brick that fits worst                      |
| `simulate=1`  | The computer plays                                                   |
| `speed=...`   | How fast the computer plays: `slow`, `fast` or `turbo`               |
| `smart=...`   | How well the computer plays, see below                               |
| `clickTick=1` | Bricks only fall when you click the board                            |
| `view=lite`   | Only the board, hold and next, e.g. to show the game in another page |

The best score is only saved for the normal game.

### Smartness

| `smart=`   | The computer                                                            |
| ---------- | ----------------------------------------------------------------------- |
| `clueless` | Only tries to stay low, and often drops bricks at random                |
| `beginner` | Sees holes, but does not use hold and makes mistakes                    |
| not set    | Avoids holes and uses hold                                              |
| `clever`   | Also keeps the surface smooth, so it rarely loses                       |
| `genius`   | Plans for the next bricks too, and saves up to clear four lines at once |

The levels are sets of parameters in `packages/core/src/game/logic/simulation/smartness/index.ts`.

## Rules

- Every set of seven bricks has one of each, in random order.
- Clearing 1, 2, 3 or 4 lines at once gives 100, 300, 500 or 800 points, multiplied by the level.
- The level goes up, and the bricks fall faster, for every 10 lines.
- A landed brick locks after half a second. Moving or rotating it starts that time again, up to 15
  times.

## Preview server

`compose.yaml` builds the web version and serves it on port 8090 (set `TETRIS_PORT` to change it):

```sh
docker compose up -d --build
```

The `preview` branch holds work in progress. A server can follow it, e.g. with Git Sync in Arcane, to
always run the latest version.
