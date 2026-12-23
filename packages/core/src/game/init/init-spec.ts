import { init, Options } from ".";
import { EngineBase } from "../engine";
import { EasyNextBrick } from "../logic/next-brick";

class TestEngine extends EngineBase {
    initRender() {}
}

describe("init", () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });
    afterEach(() => {
        vi.useRealTimers();
    });

    for (const setup of [null, "ez", "ez2", "long", "shit"]) {
        it(`can play with next=ez and setup=${setup}`, () => {
            const options = new Options();
            options.next = "ez";
            options.setup = setup;

            const game = init(options, new TestEngine());

            expect(game.setup.nextBrick).toBeInstanceOf(EasyNextBrick);
            for (let i = 0; i < 5; i++) {
                game.input.smashDown();
                expect(game.brickforms[game.nextRandom]).toBeDefined();
            }
        });
    }
});
