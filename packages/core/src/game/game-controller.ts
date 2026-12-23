const UPDATE_MS = 16;
/** After e.g. a slow frame the game goes on from where it was, instead of catching up */
const MAX_ELAPSED_MS = 250;

/** Moves the brick down by one, or locks it if it has landed. */
export function executeTick(game) {
    const brick = game.getMovingBrick();
    if (brick != null) brick.movedown();
    game.runEvent("tick", null);
}

export function gameControlDown(game) {
    let last = performance.now();
    const func = () => {
        const now = performance.now();
        if (game.setup.clickTick !== true) game.update(Math.min(now - last, MAX_ELAPSED_MS));
        last = now;
        setTimeout(func, UPDATE_MS);
    };
    func();
}
