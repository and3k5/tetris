export type GestureAction = "left" | "right" | "softDown" | "smash" | "rotate" | "rotateLeft";

/** Movement in px before a touch counts as a drag instead of a tap */
const DRAG_THRESHOLD = 10;
const TAP_MAX_MS = 500;
/** Speed is measured over the last part of the drag, so a pause before letting go is no flick */
const FLICK_WINDOW_MS = 100;
const FLICK_MIN_SPEED = 0.45; // px per ms
const FLICK_MIN_DISTANCE = 24;
/** Just over half a block: goes to the nearest column, without flickering between two of them */
const SIDE_STEP_BLOCKS = 0.6;
/** How many blocks a drag must go sideways before it changes from down to sideways or back */
const AXIS_CHANGE_BLOCKS = 1.5;

type Sample = { x: number; y: number; time: number };

/** Turns the movement of a single finger into game actions. */
export class GestureRecognizer {
    private _start: Sample | null = null;
    private _samples: Sample[] = [];
    private _axis: "x" | "y" | null = null;
    // where the finger is expected to be for the steps made so far
    private _anchorX = 0;
    private _anchorY = 0;
    private _downBlocked = false;

    constructor(
        private _emit: (action: GestureAction) => void,
        /** Size of a block on screen, so the brick follows the finger */
        private _getBlockSize: () => number,
        /** Taps to the left of this rotate left */
        private _getCenterX: () => number,
    ) {}

    get active() {
        return this._start != null;
    }

    start(x: number, y: number, time: number) {
        this._start = { x, y, time };
        this._samples = [this._start];
        this._axis = null;
        this._anchorX = x;
        this._anchorY = y;
        this._downBlocked = false;
    }

    move(x: number, y: number, time: number) {
        if (this._start == null) return;
        this._samples.push({ x, y, time });
        this._samples = this._samples.filter((s) => time - s.time <= FLICK_WINDOW_MS);

        const block = this._getBlockSize();

        if (this._axis == null) {
            const dx = x - this._start.x;
            const dy = y - this._start.y;
            if (Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
            this._axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
        } else if (this._axis === "y" && Math.abs(x - this._anchorX) > block * AXIS_CHANGE_BLOCKS) {
            this._axis = "x";
        } else if (this._axis === "x" && y - this._anchorY > block * AXIS_CHANGE_BLOCKS) {
            this._axis = "y";
        }

        if (this._axis === "x") {
            while (Math.abs(x - this._anchorX) > block * SIDE_STEP_BLOCKS) {
                const direction = Math.sign(x - this._anchorX);
                this._anchorX += direction * block;
                this._anchorY = y;
                this._emit(direction > 0 ? "right" : "left");
            }
        } else {
            while (y - this._anchorY >= block) {
                this._anchorY += block;
                this._anchorX = x;
                if (!this._downBlocked) this._emit("softDown");
            }
            // going up does nothing, but dragging down again must work right away
            this._anchorY = Math.min(this._anchorY, y);
        }
    }

    end(x: number, y: number, time: number) {
        if (this._start == null) return;
        this.move(x, y, time);

        const start = this._start;
        const isTap = this._axis == null;
        this._start = null;

        if (isTap) {
            if (time - start.time <= TAP_MAX_MS)
                this._emit(start.x < this._getCenterX() ? "rotateLeft" : "rotate");
            return;
        }

        const first = this._samples[0];
        const dx = x - first.x;
        const dy = y - first.y;
        const speed = dy / Math.max(1, time - first.time);
        if (
            !this._downBlocked &&
            dy > Math.abs(dx) &&
            dy >= FLICK_MIN_DISTANCE &&
            speed >= FLICK_MIN_SPEED
        ) {
            this._emit("smash");
        }
    }

    /** The touch was interrupted, e.g. by a phone call */
    cancel() {
        this._start = null;
    }

    /** A drag that began on the previous brick must not push the new one down */
    brickChanged() {
        if (this._start != null) this._downBlocked = true;
    }
}
