import { Repeater } from "./repeater";

/** The action of each key while playing. Letters are found by what is printed on the key. */
const KEYS: Record<string, string> = {
    arrowleft: "left",
    arrowright: "right",
    arrowdown: "softDown",
    arrowup: "rotate",
    x: "rotate",
    z: "rotateLeft",
    " ": "smash",
    shift: "hold",
    c: "hold",
};

const REPEATED = ["left", "right", "softDown"];

/** Turns keys into game actions. Holding an arrow repeats at the same speed on every computer. */
export class Keyboard {
    // sideways and down can be held at the same time
    private _sideways = new Repeater();
    private _down = new Repeater();
    private _sidewaysKey: string | null = null;

    constructor(private _emit: (action: string) => void) {}

    /** Returns whether the key is used by the game */
    keyDown(event: Pick<KeyboardEvent, "key" | "code" | "repeat">) {
        const action = KEYS[event.key.toLowerCase()];
        if (action == null) return false;
        if (event.repeat) return true;

        const emit = () => this._emit(action);
        if (!REPEATED.includes(action)) emit();
        else if (action === "softDown") this._down.start(emit);
        else {
            this._sidewaysKey = event.code;
            this._sideways.start(emit);
        }
        return true;
    }

    keyUp(event: Pick<KeyboardEvent, "key" | "code">) {
        if (event.code === this._sidewaysKey) this._sideways.stop();
        if (event.key === "ArrowDown") this._down.stop();
    }

    /** Holding down must not push the next brick down too */
    stopDown() {
        this._down.stop();
    }

    stop() {
        this._sideways.stop();
        this._down.stop();
    }
}
