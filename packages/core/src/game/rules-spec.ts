import { Blocks, Brick } from "../brick/brick";
import { TetrisGame } from "./game";
import { defaultGame, predictableGameWithOneBlock } from "./setup";

const [L, , , , T, O, I] = defaultGame().brickforms as Blocks[];

function createGame(form?: Blocks) {
    const game = new TetrisGame(form ? predictableGameWithOneBlock(form) : defaultGame());
    game.addNewBrick();
    return game;
}

/** Fills the row, except for the given columns */
function fillRow(game: TetrisGame, y: number, ...except: number[]) {
    for (let x = 0; x < game.width; x++) {
        if (except.includes(x)) continue;
        const brick = new Brick({ game, brickform: [[true]], x, y });
        brick.moving = false;
        game.bricks.push(brick);
    }
}

const locked = (game: TetrisGame) => game.bricks.filter((b) => !b.moving);

function recordSounds(game: TetrisGame) {
    const sounds: string[] = [];
    game.addEvent("fx", (_, name) => sounds.push(name));
    return sounds;
}

/** Stands the long brick in the last column, above the rows that are filled up to there */
function dropInLastColumn(game: TetrisGame) {
    while (game.getMovingBrick().canMoveRight()) game.input.right();
    game.input.smashDown();
}

describe("next bricks", () => {
    it("gives all bricks before any of them comes again", () => {
        const game = new TetrisGame(defaultGame());
        const order = [];
        for (let i = 0; i < 70; i++) {
            order.push(game.nextRandom);
            game.setNextRandom();
        }
        for (let i = 0; i < 70; i += 7) expect(new Set(order.slice(i, i + 7)).size).toBe(7);
    });

    it("shows three, and plays them in that order", () => {
        const game = createGame();
        const upcoming = game.upcoming.concat();
        expect(upcoming.length).toBe(3);
        for (const index of upcoming) {
            game.input.smashDown();
            expect(game.getMovingBrick().index).toBe(index);
        }
    });
});

describe("points and levels", () => {
    for (const [count, points] of [
        [1, 100],
        [2, 300],
        [3, 500],
        [4, 800],
    ]) {
        it(`gives ${points} points for ${count} lines at once`, () => {
            const game = createGame(I);
            for (let i = 0; i < count; i++) fillRow(game, 19 - i, 9);
            dropInLastColumn(game);
            expect(game.score).toBe(points);
            expect(game.lines).toBe(count);
            expect(locked(game).length).toBe(4 - count);
        });
    }

    it("gets faster and gives more points on each level", () => {
        const game = createGame(I);
        const speed = game.movingSpeed;
        for (let i = 0; i < 3; i++) {
            for (let j = 0; j < 4; j++) fillRow(game, 19 - j, 9);
            dropInLastColumn(game);
        }
        expect(game.level).toBe(2);
        expect(game.movingSpeed).toBeLessThan(speed);
        fillRow(game, 19, 9);
        dropInLastColumn(game);
        expect(game.score).toBe(3 * 800 + 2 * 100);

        game.restart();
        expect([game.lines, game.level, game.score]).toEqual([0, 1, 0]);
    });

    it("moves the bricks above down, also around rows that are not full", () => {
        const game = createGame(I);
        fillRow(game, 19, 9);
        fillRow(game, 18, 0, 9);
        fillRow(game, 17, 9);
        fillRow(game, 16, 1, 2, 3, 4, 5, 6, 7, 8, 9);
        dropInLastColumn(game);
        const cells = locked(game).map(({ x, y }) => `${x},${y}`);
        expect(cells).toContain("0,18");
        expect(cells).not.toContain("0,19");
        expect(cells.filter((c) => c.endsWith(",19")).length).toBe(9);
    });

    it("clears the top rows too", () => {
        const game = createGame(O);
        // the brick can only go into the first two rows
        fillRow(game, 2, 0);
        fillRow(game, 0, 4, 5);
        fillRow(game, 1, 4, 5);
        game.input.smashDown();
        expect(game.lines).toBe(2);
        expect(game.running).toBe(true);
    });

    it("can show the filled lines before they are removed", () => {
        const game = createGame(I);
        game.clearDelay = 200;
        fillRow(game, 19, 9);
        dropInLastColumn(game);

        expect(game.clearingRows).toEqual([19]);
        expect(game.score).toBe(100);
        game.input.left();
        game.input.hold();
        game.input.smashDown();
        game.update(100);
        expect(game.clearProgress).toBe(0.5);
        expect(game.getMovingBrick()).toBeUndefined();

        game.update(100);
        expect(game.clearingRows).toEqual([]);
        expect(game.getMovingBrick()).toBeDefined();
        expect(locked(game).length).toBe(3);
    });
});

describe("falling and landing", () => {
    it("starts at the top of the board", () => {
        for (const form of defaultGame().brickforms as Blocks[]) {
            const rows = createGame(form)
                .getMovingBrick()
                .getAbsoluteBlocks()
                .map((b) => b.y);
            expect(Math.min(...rows)).toBe(0);
        }
    });

    it("starts partly above the board when there is no room, and loses when there is none", () => {
        const game = createGame(I);
        fillRow(game, 5, 0);
        game.input.smashDown();
        expect(game.running).toBe(true);
        expect(game.getMovingBrick().y).toBe(-3);
        const sounds = recordSounds(game);
        game.input.smashDown();
        expect(game.running).toBe(false);
        expect(sounds.filter((s) => s === "gamelose").length).toBe(1);
    });

    it("falls one row for each step in time", () => {
        const game = createGame(O);
        game.update(999);
        expect(game.getMovingBrick().y).toBe(0);
        game.update(1);
        expect(game.getMovingBrick().y).toBe(1);
        game.paused = true;
        game.update(5000);
        expect(game.getMovingBrick().y).toBe(1);
    });

    it("locks half a second after landing, or after it was last moved", () => {
        const game = createGame(O);
        const brick = game.getMovingBrick();
        while (brick.canMoveDown()) game.input.softDown();

        game.update(400);
        game.input.left();
        game.update(400);
        expect(game.getMovingBrick()).toBe(brick);
        game.update(100);
        expect(game.getMovingBrick()).not.toBe(brick);
    });

    it("can not be kept from locking forever", () => {
        const game = createGame(T);
        const brick = game.getMovingBrick();
        while (brick.canMoveDown()) game.input.softDown();

        let time = 0;
        while (game.getMovingBrick() === brick && time < 60000) {
            game.update(100);
            time += 100;
            if (time % 400 === 0) game.input.rotate();
        }
        expect(time).toBeLessThan(20000);
    });
});

describe("rotating in a tight spot", () => {
    it("moves away from the bricks beside it", () => {
        const game = createGame(I);
        const brick = game.getMovingBrick();
        const wall = brick.getAbsoluteBlocks()[0].x - 1;
        for (let y = 0; y < 20; y++) {
            const block = new Brick({ game, brickform: [[true]], x: wall, y });
            block.moving = false;
            game.bricks.push(block);
        }
        game.input.rotate();
        expect(brick.rotation).toBe(1);
        expect(brick.getAbsoluteBlocks().every((b) => b.x > wall && b.x < 10)).toBe(true);
    });

    it("stays the same when there is no room at all", () => {
        const game = createGame(I);
        const brick = game.getMovingBrick();
        const { x } = brick.getAbsoluteBlocks()[0];
        for (let i = 0; i < 6; i++) game.input.softDown();
        for (let y = 0; y < 20; y++) fillRow(game, y, x);
        const before = brick.posInfo();
        game.input.rotate();
        expect(brick.posInfo()).toBe(before);
    });
});

describe("hold and sounds", () => {
    it("gives a held brick back the way it first looked", () => {
        const game = createGame(L);
        game.input.rotate();
        game.input.hold();
        expect(game.holding.rotation).toBe(0);
        expect(game.holding.blocks).toEqual(L);
    });

    it("is silent when nothing happens", () => {
        const game = createGame(O);
        while (game.getMovingBrick().canMoveLeft()) game.input.left();
        const sounds = recordSounds(game);
        game.input.left();
        expect(sounds).toEqual([]);
        game.input.right();
        game.input.rotate();
        game.input.hold();
        game.input.hold();
        expect(sounds).toEqual(["gamemove", "gamerotate", "gamehold"]);
    });
});
