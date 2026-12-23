const REPEAT_DELAY_MS = 180;
const REPEAT_INTERVAL_MS = 55;

/**
 * Runs the action as soon as the button is pressed, and optionally again while it is held.
 * Returns a function that stops the repeating until the next press.
 */
export function attachPressButton(button: HTMLElement, action: () => void, repeat = false) {
    let timer: number | undefined;
    const stop = () => window.clearTimeout(timer);

    button.addEventListener("pointerdown", (event) => {
        if (event.button !== 0) return;
        stop();
        action();
        if (!repeat) return;
        const next = () => {
            action();
            timer = window.setTimeout(next, REPEAT_INTERVAL_MS);
        };
        timer = window.setTimeout(next, REPEAT_DELAY_MS);
    });
    for (const name of ["pointerup", "pointercancel", "pointerleave"]) {
        button.addEventListener(name, stop);
    }
    window.addEventListener("blur", stop);

    // a click without a pointer comes from the keyboard or a screen reader
    button.addEventListener("click", (event) => {
        if (event.detail === 0) action();
    });

    return stop;
}
