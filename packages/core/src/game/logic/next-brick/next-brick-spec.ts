import { EasyNextBrick, NextBrick, RudeNextBrick } from ".";
import { Brick } from "../../../brick/brick";
import { TetrisGame } from "../../game";
import { defaultGame, easyGame, longPieceGame, shitGame } from "../../setup";

describe("next brick", () => {
    for (const setup of [easyGame, longPieceGame, shitGame]) {
        for (const NextBrickType of [NextBrick, EasyNextBrick, RudeNextBrick]) {
            it(`${NextBrickType.name} can play ${setup.name} with a single type of brick`, () => {
                const gameSetup = setup();
                const game = new TetrisGame({
                    brickforms: gameSetup.brickforms,
                    width: gameSetup.width,
                    height: gameSetup.height,
                    nextBrick: new NextBrickType(),
                });
                game.addNewBrick();
                game.input.smashDown();
                expect(game.nextRandom).toBe(0);
            });
        }
    }

    for (const NextBrickType of [NextBrick, RudeNextBrick]) {
        it(`${NextBrickType.name} never gives the same brick twice in a row`, () => {
            const setup = defaultGame();
            setup.nextBrick = new NextBrickType();
            const game = new TetrisGame(setup);
            for (let i = 0; i < 100; i++) {
                const previous = game.nextRandom;
                game.setNextRandom();
                expect(game.nextRandom).not.toBe(previous);
            }
        });
    }

    it("is rude by starting with a zigzag, and not giving the brick that is needed", () => {
        const setup = defaultGame();
        setup.nextBrick = new RudeNextBrick();
        // always the worst
        const random = vi.spyOn(Math, "random").mockReturnValue(0);
        const game = new TetrisGame(setup);
        random.mockRestore();
        const ZIGZAGS = [2, 3];
        const LONG = 6;
        expect(ZIGZAGS).toContain(game.nextRandom);

        // only a long brick fits in the last column
        for (let y = 16; y < 20; y++) {
            for (let x = 0; x < 9; x++) {
                const brick = new Brick({ x, y, brickform: [[true]] });
                brick.moving = false;
                game.bricks.push(brick);
            }
        }
        for (let i = 0; i < 10; i++) {
            game.setNextRandom();
            expect(game.nextRandom).not.toBe(LONG);
        }
    });
});
