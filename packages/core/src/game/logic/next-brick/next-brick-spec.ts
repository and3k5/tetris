import { EasyNextBrick, NextBrick } from ".";
import { TetrisGame } from "../../game";
import { defaultGame, easyGame, longPieceGame, shitGame } from "../../setup";

describe("next brick", () => {
    for (const setup of [easyGame, longPieceGame, shitGame]) {
        for (const NextBrickType of [NextBrick, EasyNextBrick]) {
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

    it("never gives the same brick twice in a row", () => {
        const game = new TetrisGame(defaultGame());
        for (let i = 0; i < 100; i++) {
            const previous = game.nextRandom;
            game.setNextRandom();
            expect(game.nextRandom).not.toBe(previous);
        }
    });
});
