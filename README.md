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
