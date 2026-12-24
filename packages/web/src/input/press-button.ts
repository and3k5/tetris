import { Repeater } from "./repeater";

/**
 * Runs the action as soon as the button is pressed, and optionally again while it is held.
 * Returns a function that stops the repeating until the next press.
 */
export function attachPressButton(button: HTMLElement, action: () => void, repeat = false) {
    const repeater = new Repeater();
    const stop = () => repeater.stop();

    button.addEventListener("pointerdown", (event) => {
        if (event.button !== 0) return;
        if (repeat) repeater.start(action);
        else action();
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
