const REPEAT_DELAY_MS = 170;
const REPEAT_INTERVAL_MS = 45;

/** Runs an action right away, and again and again until it is stopped. */
export class Repeater {
    private _timer: ReturnType<typeof setTimeout> | undefined;

    start(action: () => void) {
        this.stop();
        action();
        const next = () => {
            action();
            this._timer = setTimeout(next, REPEAT_INTERVAL_MS);
        };
        this._timer = setTimeout(next, REPEAT_DELAY_MS);
    }

    stop() {
        clearTimeout(this._timer);
    }
}
