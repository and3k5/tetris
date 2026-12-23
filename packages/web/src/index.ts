import "./engine/style/tetris.css";

import "./engine/style/flame";

import { createApp } from "vue";
import Game from "./engine/game.vue";
import { Options } from "@tetris/core/game/init";
import { initOptionsFromUrl } from "./initOptionsFromUrl";
import { SoundController } from "./engine/sound/sound-controller";
import { GestureRecognizer } from "./input/gesture-recognizer";
import { attachPressButton } from "./input/press-button";
import { attachTouchSurface, preventBrowserGestures } from "./input/touch-surface";
import { BoardLayout } from "./layout";
import { loadSetting, saveSetting } from "./settings";

const container = document.querySelector<HTMLDivElement>("#container");

createApp(Game).mount(container);

function target<T extends HTMLElement = HTMLElement>(name: string) {
    return container.querySelector<T>(`[data-target=${name}]`);
}

const gameCanvas = target<HTMLCanvasElement>("gameCanvas");
const holdingCanvas = target<HTMLCanvasElement>("holdingCanvas");
const nextCanvas = target<HTMLCanvasElement>("nextCanvas");
const score = target("score");
const pauseButton = target("pauseButton");
const muteButton = target("muteButton");
const overlay = target("overlay");
const overlayTitle = target("overlayTitle");
const overlayScore = target("overlayScore");
const overlayAction = target("overlayAction");
const padToggle = target("padToggle");

const gameOffscreenCanvas = gameCanvas.transferControlToOffscreen();
const holdingOffscreenCanvas = holdingCanvas.transferControlToOffscreen();
const nextOffscreenCanvas = nextCanvas.transferControlToOffscreen();

const worker = new Worker(new URL("./web-worker.ts", import.meta.url), {
    type: "module",
});

export const options = new Options();
const url = new URL(location.href);
initOptionsFromUrl(url);

const sndCtrl = new SoundController();

worker.postMessage(
    {
        type: "init",
        gameOffscreenCanvas,
        holdingOffscreenCanvas,
        nextOffscreenCanvas,
        options,
    },
    [gameOffscreenCanvas, holdingOffscreenCanvas, nextOffscreenCanvas],
);

const sendInput = (action: string) => worker.postMessage({ type: "input", action });

const layout = new BoardLayout(container, target("stage"), gameCanvas, nextCanvas, (sizes) =>
    worker.postMessage({ type: "resize", ...sizes }),
);

// --- touch or mouse ---

let isTouch = false;
function setTouch() {
    isTouch = true;
    document.body.classList.add("touch");
}
if (window.matchMedia("(pointer: coarse)").matches) setTouch();
window.addEventListener(
    "pointerdown",
    (event) => {
        // e.g. a laptop with a touch screen
        if (event.pointerType === "touch" && !isTouch) setTouch();
    },
    true,
);

let padVisible = loadSetting("buttons", true);
function setPadVisible(visible: boolean) {
    padVisible = visible;
    document.body.classList.toggle("no-pad", !visible);
    padToggle.textContent = visible ? "Hide buttons" : "Show buttons";
}
setPadVisible(padVisible);
padToggle.addEventListener("click", () => {
    setPadVisible(!padVisible);
    saveSetting("buttons", padVisible);
});

// --- playing, paused and game over ---

let state: "playing" | "paused" | "over" = "playing";

function setState(newState: typeof state) {
    state = newState;
    overlay.hidden = state === "playing";
    if (state === "playing") return;
    overlayTitle.textContent = state === "paused" ? "Paused" : "Game over";
    overlayAction.textContent = state === "paused" ? "Continue" : "Play again";
    overlayScore.textContent = score.textContent;
}

function pause() {
    if (state !== "playing") return;
    worker.postMessage({ type: "pause", paused: true });
    setState("paused");
}

function continueGame() {
    if (state === "paused") worker.postMessage({ type: "pause", paused: false });
    else if (state === "over") worker.postMessage({ type: "play-again" });
    setState("playing");
}

pauseButton.addEventListener("click", () => {
    // otherwise space would press the button again instead of dropping the brick
    pauseButton.blur();
    pause();
});
overlayAction.addEventListener("click", () => {
    overlayAction.blur();
    continueGame();
});

// a simulated game, or one that is shown inside something else, plays on its own
if (options.simulate == null && options.view !== "lite") {
    document.addEventListener("visibilitychange", () => {
        if (document.hidden) pause();
    });
    window.addEventListener("pagehide", pause);
    window.addEventListener("blur", pause);
}

// --- sound ---

function setMuted(muted: boolean) {
    sndCtrl.activated = !muted;
    muteButton.setAttribute("aria-pressed", String(muted));
}
setMuted(loadSetting("muted", false));
muteButton.addEventListener("click", () => {
    muteButton.blur();
    setMuted(sndCtrl.activated);
    saveSetting("muted", !sndCtrl.activated);
});
for (const name of ["pointerdown", "pointerup", "touchend", "keydown"]) {
    window.addEventListener(name, () => sndCtrl.unlock(), true);
}

const VIBRATIONS = { gamebump: 15, gamerow: [30, 30, 30] };

function vibrate(name: string) {
    // not supported by Safari
    if (isTouch && name in VIBRATIONS) navigator.vibrate?.(VIBRATIONS[name]);
}

// --- input ---

const gestures = new GestureRecognizer(
    sendInput,
    () => layout.blockSize,
    () => window.innerWidth / 2,
);
let stopDownButton = () => {};

function initInput() {
    gameCanvas.addEventListener("click", () => sendInput("sendTick"));

    window.addEventListener(
        "keydown",
        function (e) {
            if (e.key === "Escape") {
                e.preventDefault();
                if (e.repeat) return;
                if (state === "playing") pause();
                else if (state === "paused") continueGame();
                return;
            }
            if (state !== "playing") {
                const onButton = e.target instanceof Element && e.target.closest("button") != null;
                if (e.key === "Enter" && !e.repeat && !onButton) {
                    e.preventDefault();
                    continueGame();
                }
                return;
            }

            switch (e.keyCode) {
                case 37:
                    // left
                    e.preventDefault();
                    sendInput("left");
                    break;
                case 38:
                    // up
                    e.preventDefault();
                    sendInput("rotate");
                    break;
                case 39:
                    // right
                    e.preventDefault();
                    sendInput("right");
                    break;
                case 40:
                    // down
                    e.preventDefault();
                    sendInput("down");
                    break;
                case 32:
                    // space
                    e.preventDefault();
                    if (e.repeat !== true) sendInput("smash");
                    break;
                case 16:
                    // shift
                    e.preventDefault();
                    sendInput("hold");
                    break;
            }
        },
        false,
    );

    preventBrowserGestures(document.body);
    attachTouchSurface(document.body, gestures);

    const holdButton = target("holdButton");
    holdButton.addEventListener("click", () => {
        holdButton.blur();
        sendInput("hold");
    });

    attachPressButton(target("leftButton"), () => sendInput("left"), true);
    attachPressButton(target("rightButton"), () => sendInput("right"), true);
    stopDownButton = attachPressButton(target("downButton"), () => sendInput("softDown"), true);
    attachPressButton(target("rotateButton"), () => sendInput("rotate"));
    attachPressButton(target("dropButton"), () => sendInput("smash"));
}

worker.addEventListener("message", (event) => {
    const { type } = event.data;
    if (type === "inited") {
        console.log("Tetris game initialized in worker");
    } else if (type === "init-input") {
        initInput();
    } else if (type === "init-fx") {
        sndCtrl.init();
    } else if (type === "fx") {
        const name = event.data.name;
        sndCtrl.playSound(name);
        vibrate(name);
    } else if (type === "update-score") {
        const scoreValue = event.data.score;
        score.innerHTML = scoreValue;
    } else if (type === "new-brick") {
        gestures.brickChanged();
        stopDownButton();
    } else if (type === "lose") {
        gestures.cancel();
        setState("over");
    } else if (type === "restart") {
        window.location.reload();
    } else if (type === "setView") {
        const name = event.data.name;
        console.log("set view", name);
        if (name === "lite") window.document.body.classList.add("lite-view");
    }
});
