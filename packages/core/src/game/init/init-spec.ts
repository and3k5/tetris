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

    it("plays faster with simulate=2", () => {
        const [normal, fast] = [true, "2"].map((simulate) => {
            const options = new Options();
            options.simulate = simulate;
            const game = init(options, new TestEngine());
            let bricks = 0;
            game.addEvent("current-brick-change", () => bricks++);
            vi.advanceTimersByTime(3000);
            vi.clearAllTimers();
            return bricks;
        });
        expect(normal).toBeGreaterThan(0);
        expect(fast).toBeGreaterThan(3 * normal);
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
