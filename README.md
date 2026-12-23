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

| Action      | Keyboard   | Touch                      |
| ----------- | ---------- | -------------------------- |
| Move        | Left/Right | Drag sideways              |
| Rotate      | Up         | Tap the left or right half |
| Fall faster | Down       | Drag down slowly           |
| Drop        | Space      | Flick down                 |
| Hold        | Shift      | Tap the Hold box           |
| Pause       | Escape     | Pause button               |

On touch screens there are also buttons, which can be hidden from the pause screen.

## Preview server

`compose.yaml` builds the web version and serves it on port 8090 (set `TETRIS_PORT` to change it):

```sh
docker compose up -d --build
```

The `preview` branch holds work in progress. A server can follow it, e.g. with Git Sync in Arcane, to
always run the latest version.
