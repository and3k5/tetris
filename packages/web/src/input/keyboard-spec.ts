import { Keyboard } from "./keyboard";

const key = (name: string, repeat = false) => ({ key: name, code: name, repeat });

describe("keyboard", () => {
    let actions: string[];
    let keyboard: Keyboard;
    beforeEach(() => {
        vi.useFakeTimers();
        actions = [];
        keyboard = new Keyboard((action) => actions.push(action));
    });
    afterEach(() => {
        vi.useRealTimers();
    });

    it("knows the keys", () => {
        for (const name of ["ArrowUp", "x", "Z", "c", "Shift", " "]) keyboard.keyDown(key(name));
        expect(actions).toEqual(["rotate", "rotate", "rotateLeft", "hold", "hold", "smash"]);
        expect(keyboard.keyDown(key("q"))).toBe(false);
    });

    it("repeats arrows while they are held, at its own speed", () => {
        keyboard.keyDown(key("ArrowLeft"));
        for (let i = 0; i < 5; i++) keyboard.keyDown(key("ArrowLeft", true));
        expect(actions).toEqual(["left"]);
        vi.advanceTimersByTime(170 + 45 * 2);
        expect(actions.length).toBe(4);
        keyboard.keyUp(key("ArrowLeft"));
        vi.advanceTimersByTime(1000);
        expect(actions.length).toBe(4);
    });

    it("follows the last arrow, also when the first one is let go", () => {
        keyboard.keyDown(key("ArrowLeft"));
        keyboard.keyDown(key("ArrowRight"));
        keyboard.keyUp(key("ArrowLeft"));
        vi.advanceTimersByTime(300);
        expect(actions.filter((a) => a === "left").length).toBe(1);
        expect(actions[actions.length - 1]).toBe("right");
        expect(actions.length).toBeGreaterThan(3);
        keyboard.stop();
    });

    it("does not repeat other keys", () => {
        keyboard.keyDown(key(" "));
        keyboard.keyDown(key(" ", true));
        vi.advanceTimersByTime(1000);
        expect(actions).toEqual(["smash"]);
    });
});
