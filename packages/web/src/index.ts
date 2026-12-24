import "./engine/style/tetris.css";

import "./engine/style/flame";

import { createApp } from "vue";
import Game from "./engine/game.vue";
import { Options } from "@tetris/core/game/init";
import { initOptionsFromUrl } from "./initOptionsFromUrl";
import { SoundController } from "./engine/sound/sound-controller";
import { GestureRecognizer } from "./input/gesture-recognizer";
import { Keyboard } from "./input/keyboard";
import { attachPressButton } from "./input/press-button";
import { attachTouchSurface, preventBrowserGestures } from "./input/touch-surface";
import { BoardLayout } from "./layout";
import {
    AUTO_PLAY_MODES,
    describeModes,
    getModes,
    isNormalGame,
    Modes,
    upgradeUrl,
    withModes,
} from "./modes";
import { loadNumber, loadSetting, saveNumber, saveSetting } from "./settings";

const container = document.querySelector<HTMLDivElement>("#container");

createApp(Game).mount(container);

function target<T extends HTMLElement = HTMLElement>(name: string) {
    return container.querySelector<T>(`[data-target=${name}]`);
}

const gameCanvas = target<HTMLCanvasElement>("gameCanvas");
const holdingCanvas = target<HTMLCanvasElement>("holdingCanvas");
const nextCanvas = target<HTMLCanvasElement>("nextCanvas");
const pauseButton = target("pauseButton");
const muteButton = target("muteButton");
const overlay = target("overlay");
const countdown = target("countdown");

const gameOffscreenCanvas = gameCanvas.transferControlToOffscreen();
const holdingOffscreenCanvas = holdingCanvas.transferControlToOffscreen();
const nextOffscreenCanvas = nextCanvas.transferControlToOffscreen();

const worker = new Worker(new URL("./web-worker.ts", import.meta.url), {
    type: "module",
});

export const options = new Options();
const url = upgradeUrl(new URL(location.href));
initOptionsFromUrl(url);
if (options.view === "lite") document.body.classList.add("lite-view");

// a simulated game, or one that is shown inside something else, plays on its own
const autoPlay = options.simulate != null || options.view === "lite";

const sndCtrl = new SoundController();

worker.postMessage(
    {
        type: "init",
        gameOffscreenCanvas,
        holdingOffscreenCanvas,
        nextOffscreenCanvas,
        options,
        paused: !autoPlay,
    },
    [gameOffscreenCanvas, holdingOffscreenCanvas, nextOffscreenCanvas],
);

const sendInput = (action: string) => worker.postMessage({ type: "input", action });

const layout = new BoardLayout(
    container,
    target("stage"),
    gameCanvas,
    holdingCanvas,
    nextCanvas,
    (sizes) => worker.postMessage({ type: "resize", sizes }),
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

// --- settings ---

const VIBRATIONS = { gamebump: 15, gamerow: [30, 30, 30], gamefourrows: [40, 30, 40, 30, 120] };

const settings = {
    // was saved as "muted" before there were more settings
    sound: loadSetting("sound", !loadSetting("muted", false)),
    music: loadSetting("music", false),
    vibration: loadSetting("vibration", true),
    buttons: loadSetting("buttons", true),
};

function applySettings() {
    sndCtrl.activated = settings.sound;
    muteButton.setAttribute("aria-pressed", String(!settings.sound));
    document.body.classList.toggle("no-pad", !settings.buttons);
    for (const [name, value] of Object.entries(settings)) {
        const button = container.querySelector(`[data-setting=${name}]`);
        button.setAttribute("aria-checked", String(value));
    }
    updateMusic();
}

function toggleSetting(name: keyof typeof settings) {
    settings[name] = !settings[name];
    saveSetting(name, settings[name]);
    applySettings();
}

for (const button of container.querySelectorAll<HTMLElement>("[data-setting]")) {
    // Safari can not vibrate
    if (button.dataset.setting === "vibration" && !("vibrate" in navigator)) button.remove();
    button.addEventListener("click", () =>
        toggleSetting(button.dataset.setting as keyof typeof settings),
    );
}
muteButton.addEventListener("click", () => {
    muteButton.blur();
    toggleSetting("sound");
});
for (const name of ["pointerdown", "pointerup", "touchend", "keydown"]) {
    window.addEventListener(name, () => sndCtrl.unlock(), true);
}

function updateMusic() {
    if (settings.music && state === "start" && !document.hidden) sndCtrl.startMusic("menumusic");
    else sndCtrl.stopMusic();
}

function vibrate(name: string) {
    if (isTouch && settings.vibration && name in VIBRATIONS) navigator.vibrate?.(VIBRATIONS[name]);
}

// --- score ---

let result = { score: 0, lines: 0, level: 1 };
const formatNumber = (value: number) => value.toLocaleString("en-US").replace(/,/g, "\u00a0");

const hasBest = isNormalGame(options);
let best = hasBest ? loadNumber("best", 0) : 0;

function showBest(element: HTMLElement) {
    element.hidden = best === 0;
    element.textContent = `Best ${formatNumber(best)}`;
}

function showResult() {
    const isNewBest = hasBest && result.score > best;
    if (isNewBest) {
        best = result.score;
        saveNumber("best", best);
    }
    target("overTitle").textContent = isNewBest ? "New best!" : "Game over";
    target("finalScore").textContent = formatNumber(result.score);
    target("finalLines").textContent = String(result.lines);
    target("finalLevel").textContent = String(result.level);
    showBest(target("overBest"));
    if (isNewBest) target("overBest").hidden = true;
}

// --- start, playing, paused and game over ---

const COUNTDOWN_STEP_MS = 650;

let state: "start" | "playing" | "countdown" | "paused" | "over" = "playing";
let countdownTimer: number | undefined;

function setState(newState: typeof state) {
    state = newState;
    window.clearTimeout(countdownTimer);
    countdown.hidden = state !== "countdown";
    if (state !== "playing") keyboard.stop();
    showScreen(state === "playing" || state === "countdown" ? null : state);
    updateMusic();
}

function showScreen(name: string | null) {
    overlay.hidden = name == null;
    for (const screen of overlay.querySelectorAll<HTMLElement>("[data-screen]"))
        screen.hidden = screen.dataset.screen !== name;
}

function pause() {
    if (state !== "playing" && state !== "countdown") return;
    worker.postMessage({ type: "pause", paused: true });
    setState("paused");
}

function play() {
    if (state === "start") worker.postMessage({ type: "pause", paused: false });
    else worker.postMessage({ type: "play-again" });
    setState("playing");
}

/** Counts down, so there is time to look at the board before it moves again */
function continueGame() {
    setState("countdown");
    const step = (count: number) => {
        if (count === 0) {
            worker.postMessage({ type: "pause", paused: false });
            setState("playing");
            return;
        }
        countdown.textContent = String(count);
        countdownTimer = window.setTimeout(() => step(count - 1), COUNTDOWN_STEP_MS);
    };
    step(3);
}

// --- game modes ---

const PLAY_AFTER_RELOAD = "tetris.play";
const currentModes = getModes(url);
const modeChoices = container.querySelectorAll<HTMLSelectElement>("[data-choice]");
const modeSwitches = container.querySelectorAll<HTMLElement>("[data-mode]");

function showModes() {
    for (const select of modeChoices) {
        select.value = currentModes[select.dataset.choice];
        // a name that is not known
        if (select.selectedIndex < 0) select.value = "";
    }
    for (const button of modeSwitches) {
        const on = currentModes[button.dataset.mode] === button.dataset.value;
        button.setAttribute("aria-checked", String(on));
    }
    showAutoPlayModes();
    showScreen("modes");
}

function showAutoPlayModes() {
    const choice = (name: string) =>
        container.querySelector<HTMLSelectElement>(`[data-choice=${name}]`);
    const on = choice("simulate").value !== "";
    for (const name of AUTO_PLAY_MODES) choice(name).closest("label").hidden = !on;
}

for (const select of modeChoices) select.addEventListener("change", showAutoPlayModes);

for (const button of modeSwitches) {
    button.addEventListener("click", () => {
        const on = button.getAttribute("aria-checked") === "true";
        button.setAttribute("aria-checked", String(!on));
    });
}

/** The modes are part of the address, so a game can be shared or added to the home screen */
function startModes() {
    const modes: Modes = {};
    for (const select of modeChoices) modes[select.dataset.choice] = select.value;
    for (const button of modeSwitches) {
        const on = button.getAttribute("aria-checked") === "true";
        modes[button.dataset.mode] = on ? button.dataset.value : "";
    }
    try {
        sessionStorage.setItem(PLAY_AFTER_RELOAD, "1");
    } catch {
        // then the start screen is shown first
    }
    const newUrl = withModes(url, modes);
    if (newUrl.href === location.href) location.reload();
    else location.assign(newUrl);
}

function shouldPlayRightAway() {
    try {
        const value = sessionStorage.getItem(PLAY_AFTER_RELOAD);
        sessionStorage.removeItem(PLAY_AFTER_RELOAD);
        return value != null;
    } catch {
        return false;
    }
}

const ACTIONS = {
    play,
    restart: play,
    continue: continueGame,
    settings: () => showScreen("settings"),
    modes: showModes,
    startModes,
    back: () => showScreen(state),
};
for (const button of overlay.querySelectorAll<HTMLElement>("[data-action]")) {
    button.addEventListener("click", () => {
        // otherwise space would press the button again instead of dropping the brick
        button.blur();
        ACTIONS[button.dataset.action]();
    });
}
pauseButton.addEventListener("click", () => {
    pauseButton.blur();
    pause();
});

if (!autoPlay) {
    document.addEventListener("visibilitychange", () => {
        if (document.hidden) pause();
        updateMusic();
    });
    window.addEventListener("pagehide", pause);
    window.addEventListener("blur", pause);
}

// --- input ---

const gestures = new GestureRecognizer(
    sendInput,
    () => layout.blockSize,
    () => window.innerWidth / 2,
);
let stopDownButton = () => {};

const keyboard = new Keyboard(sendInput);

function onKeyDown(event: KeyboardEvent) {
    // e.g. ctrl+c is for the browser
    if (event.ctrlKey || event.metaKey || event.altKey) return;

    const submenu = overlay.querySelector(
        "[data-screen=settings]:not([hidden]), [data-screen=modes]:not([hidden])",
    );
    if (!overlay.hidden && submenu != null) {
        if (event.key === "Escape" && !event.repeat) ACTIONS.back();
        return;
    }

    if (event.key === "Escape" || event.key.toLowerCase() === "p") {
        event.preventDefault();
        if (event.repeat) return;
        if (state === "paused") continueGame();
        else pause();
        return;
    }
    if (state === "playing") {
        if (keyboard.keyDown(event)) event.preventDefault();
        return;
    }
    const onButton = event.target instanceof Element && event.target.closest("button") != null;
    if (event.key === "Enter" && !event.repeat && !onButton) {
        event.preventDefault();
        if (state === "paused") continueGame();
        else if (state === "start" || state === "over") play();
    }
}

function initInput() {
    if (options.clickTick === true)
        gameCanvas.addEventListener("click", () => sendInput("sendTick"));

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", (event) => keyboard.keyUp(event));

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
        console.debug("Tetris game initialized in worker");
    } else if (type === "init-input") {
        initInput();
    } else if (type === "init-fx") {
        sndCtrl.init();
        updateMusic();
    } else if (type === "fx") {
        const name = event.data.name;
        sndCtrl.playSound(name);
        vibrate(name);
    } else if (type === "update-score") {
        const { score, lines, level } = event.data;
        result = { score, lines, level };
        target("score").textContent = formatNumber(score);
        target("level").textContent = String(level);
    } else if (type === "new-brick") {
        gestures.brickChanged();
        stopDownButton();
        keyboard.stopDown();
    } else if (type === "lose") {
        gestures.cancel();
        showResult();
        setState("over");
    } else if (type === "restart") {
        window.location.reload();
    }
});

applySettings();
if (!autoPlay) {
    showBest(target("startBest"));
    const description = describeModes(currentModes);
    target("startModes").textContent = description;
    target("startModes").hidden = description === "";
    setState("start");
    if (shouldPlayRightAway()) play();
}
