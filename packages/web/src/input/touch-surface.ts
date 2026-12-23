import { GestureRecognizer } from "./gesture-recognizer";

/** Sends the first finger on the surface to the recognizer. Buttons and the mouse are left alone. */
export function attachTouchSurface(surface: HTMLElement, recognizer: GestureRecognizer) {
    let pointerId: number | null = null;

    surface.addEventListener("pointerdown", (event) => {
        if (event.pointerType === "mouse" || pointerId != null) return;
        if (event.target instanceof Element && event.target.closest("button") != null) return;
        pointerId = event.pointerId;
        recognizer.start(event.clientX, event.clientY, event.timeStamp);
    });

    // on window, because the finger may leave the surface
    window.addEventListener("pointermove", (event) => {
        if (event.pointerId !== pointerId) return;
        recognizer.move(event.clientX, event.clientY, event.timeStamp);
    });
    window.addEventListener("pointerup", (event) => {
        if (event.pointerId !== pointerId) return;
        pointerId = null;
        recognizer.end(event.clientX, event.clientY, event.timeStamp);
    });
    window.addEventListener("pointercancel", (event) => {
        if (event.pointerId !== pointerId) return;
        pointerId = null;
        recognizer.cancel();
    });
}

/** Stops scrolling, zooming and long-press menus where touch-action in the css is not enough. */
export function preventBrowserGestures(root: HTMLElement) {
    // iOS Safari ignores user-scalable=no, and has its own events for pinching
    for (const name of ["gesturestart", "gesturechange", "touchmove"]) {
        root.addEventListener(name, (event) => event.preventDefault(), { passive: false });
    }

    let lastPointerType = "mouse";
    root.addEventListener("pointerdown", (event) => (lastPointerType = event.pointerType), true);
    root.addEventListener("contextmenu", (event) => {
        if (lastPointerType !== "mouse") event.preventDefault();
    });
}
