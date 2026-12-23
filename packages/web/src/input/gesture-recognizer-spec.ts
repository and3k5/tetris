import { GestureRecognizer } from "./gesture-recognizer";

const BLOCK = 24;

describe("gesture recognizer", () => {
    let actions: string[];
    let gestures: GestureRecognizer;

    beforeEach(() => {
        actions = [];
        gestures = new GestureRecognizer(
            (action) => actions.push(action),
            () => BLOCK,
            () => 200,
        );
    });

    /** Moves the finger in small steps, `ms` in total */
    function drag(points: [number, number][], ms: number, hold = 0) {
        const steps = 10;
        let time = 0;
        gestures.start(...points[0], time);
        for (let i = 1; i < points.length; i++) {
            const [fromX, fromY] = points[i - 1];
            const [toX, toY] = points[i];
            for (let j = 1; j <= steps; j++) {
                time += ms / steps / (points.length - 1);
                gestures.move(
                    fromX + ((toX - fromX) * j) / steps,
                    fromY + ((toY - fromY) * j) / steps,
                    time,
                );
            }
        }
        gestures.end(...points[points.length - 1], time + hold);
    }

    it("rotates to the side that is tapped", () => {
        gestures.start(100, 300, 0);
        gestures.end(102, 301, 80);
        expect(actions).toEqual(["rotateLeft"]);
        gestures.start(300, 300, 0);
        gestures.end(300, 300, 80);
        expect(actions).toEqual(["rotateLeft", "rotate"]);
    });

    it("ignores a long press", () => {
        gestures.start(100, 100, 0);
        gestures.end(100, 100, 900);
        expect(actions).toEqual([]);
    });

    it("follows the finger sideways and back", () => {
        gestures.start(100, 100, 0);
        gestures.move(100 + 3 * BLOCK, 100, 300);
        expect(actions).toEqual(["right", "right", "right"]);
        gestures.move(100, 100, 600);
        gestures.end(100, 100, 900);
        expect(actions).toEqual(["right", "right", "right", "left", "left", "left"]);
    });

    it("falls faster on a slow drag down, without dropping", () => {
        drag(
            [
                [100, 100],
                [100, 100 + 4 * BLOCK],
            ],
            1000,
        );
        expect(actions).toEqual(["softDown", "softDown", "softDown", "softDown"]);
    });

    it("drops on a flick down, also when it is not quite straight", () => {
        drag(
            [
                [100, 100],
                [140, 220],
            ],
            120,
        );
        expect(actions.pop()).toBe("smash");
    });

    it("does not drop when the finger rests before letting go", () => {
        drag(
            [
                [100, 100],
                [100, 220],
            ],
            120,
            300,
        );
        expect(actions).not.toContain("smash");
    });

    it("does nothing on a swipe up", () => {
        drag(
            [
                [100, 300],
                [100, 100],
            ],
            120,
        );
        expect(actions).toEqual([]);
    });

    it("can go from sideways to down in one drag", () => {
        drag(
            [
                [100, 100],
                [100 + 2 * BLOCK, 100],
                [100 + 2 * BLOCK, 100 + 3 * BLOCK],
            ],
            2000,
        );
        expect(actions.slice(0, 2)).toEqual(["right", "right"]);
        expect(actions.slice(2)).toEqual(["softDown", "softDown", "softDown"]);
    });

    it("does not push the next brick down with the same drag", () => {
        gestures.start(100, 100, 0);
        gestures.move(100, 100 + BLOCK, 50);
        gestures.brickChanged();
        gestures.move(100, 100 + 4 * BLOCK, 100);
        gestures.end(100, 100 + 4 * BLOCK, 100);
        expect(actions).toEqual(["softDown"]);
    });

    it("does nothing after being cancelled", () => {
        gestures.start(100, 100, 0);
        gestures.cancel();
        gestures.end(100, 100, 50);
        expect(actions).toEqual([]);
    });
});
