import { init, Options } from ".";
import { EngineBase } from "../engine";
import { EasyNextBrick, RudeNextBrick } from "../logic/next-brick";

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

    it("plays at different speeds", () => {
        const [slow, normal, fast, turbo] = ["slow", null, "fast", "turbo"].map((speed) => {
            const options = new Options();
            options.simulate = true;
            options.speed = speed;
            options.smart = "clever";
            const game = init(options, new TestEngine());
            let bricks = 0;
            game.addEvent("current-brick-change", () => bricks++);
            vi.advanceTimersByTime(3000);
            vi.clearAllTimers();
            return bricks;
        });
        expect(slow).toBeGreaterThan(0);
        expect(normal).toBeGreaterThan(slow);
        expect(fast).toBeGreaterThan(3 * normal);
        expect(turbo).toBeGreaterThan(fast);
    });

    for (const [next, type] of [
        ["ez", EasyNextBrick],
        ["rude", RudeNextBrick],
    ] as const) {
        for (const setup of [null, "ez", "ez2", "long", "shit"]) {
            it(`can play with next=${next} and setup=${setup}`, () => {
                const options = new Options();
                options.next = next;
                options.setup = setup;

                const game = init(options, new TestEngine());
                const chooseBrick = vi.spyOn(game.setup.nextBrick, "nextBrick");

                expect(game.setup.nextBrick).toBeInstanceOf(type);
                for (let i = 0; i < 5; i++) {
                    game.input.smashDown();
                    expect(game.brickforms[game.nextRandom]).toBeDefined();
                }
                expect(chooseBrick).toHaveBeenCalledTimes(5);
            });
        }
    }
});
