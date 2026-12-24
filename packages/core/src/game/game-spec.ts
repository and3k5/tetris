import { Blocks } from "../brick/brick";
import { TetrisGame } from "./game";
import { executeTick } from "./game-controller";
import { defaultGame, predictableGameWithOneBlock } from "./setup";

function createGame(setup = defaultGame()) {
    const game = new TetrisGame(setup);
    game.addNewBrick();
    return game;
}

describe("game", () => {
    it("rotates left as the opposite of right", () => {
        const game = createGame();
        const brick = game.getMovingBrick();
        const before = JSON.stringify(brick.blocks);

        game.input.rotate();
        expect(brick.rotation).toBe(1);
        game.input.rotateLeft();
        expect(brick.rotation).toBe(0);
        expect(JSON.stringify(brick.blocks)).toBe(before);

        game.input.rotateLeft();
        expect(brick.rotation).toBe(3);
    });

    it("kicks off the wall when rotating left", () => {
        const game = createGame(predictableGameWithOneBlock(defaultGame().brickforms[6] as Blocks));
        const brick = game.getMovingBrick();
        for (let i = 0; i < 6; i++) executeTick(game);
        for (let i = 0; i < 10; i++) game.input.left();

        game.input.rotateLeft();

        expect(brick.rotation).toBe(3);
        expect(brick.getAbsoluteBlocks().every((b) => b.x >= 0 && b.x < game.width)).toBe(true);
    });

    it("ignores input while paused", () => {
        const game = createGame();
        const brick = game.getMovingBrick();
        const { x, y } = brick;
        game.paused = true;

        game.input.left();
        game.input.down();
        game.input.softDown();
        game.input.rotate();
        game.input.hold();
        game.input.smashDown();

        expect(game.getMovingBrick()).toBe(brick);
        expect([brick.x, brick.y, brick.rotation]).toEqual([x, y, 0]);
    });

    it("never locks a brick with a soft drop", () => {
        const game = createGame();
        const brick = game.getMovingBrick();

        for (let i = 0; i < 50; i++) game.input.softDown();

        expect(game.getMovingBrick()).toBe(brick);
        expect(brick.canMoveDown()).toBe(false);
        executeTick(game);
        expect(game.getMovingBrick()).not.toBe(brick);
    });

    it("can restart after losing", () => {
        const game = createGame();
        game.input.hold();
        for (let i = 0; i < 100 && game.running; i++) game.input.smashDown();
        expect(game.running).toBe(false);

        game.restart();

        expect(game.running).toBe(true);
        expect(game.score).toBe(0);
        expect(game.holding).toBeNull();
        expect(game.bricks.length).toBe(1);
        expect(game.canUseHolding).toBe(true);
    });
});
