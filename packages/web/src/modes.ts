import type { Options } from "@tetris/core/game/init";

/** Modes with more than two choices, by the names they have in the address of the page */
export const MODE_CHOICES: [name: string, label: string, choices: [string, string][]][] = [
    [
        "setup",
        "Bricks",
        [
            ["", "All seven"],
            ["ez", "Only squares"],
            ["ez2", "Only L, J and long"],
            ["long", "Only long ones"],
            ["shit", "Only zigzags"],
        ],
    ],
    [
        "next",
        "Next bricks",
        [
            ["ez", "Easy"],
            ["", "Normal"],
            ["rude", "Rude"],
        ],
    ],
    [
        "simulate",
        "Auto play",
        [
            ["", "Off"],
            ["1", "On"],
        ],
    ],
    [
        "speed",
        "Speed",
        [
            ["slow", "Slow"],
            ["", "Normal"],
            ["fast", "Fast"],
            ["turbo", "Turbo"],
        ],
    ],
    [
        "smart",
        "Smartness",
        [
            ["clueless", "Clueless"],
            ["beginner", "Beginner"],
            ["", "Normal"],
            ["clever", "Clever"],
            ["genius", "Genius"],
        ],
    ],
];

/** These only matter when the computer plays */
export const AUTO_PLAY_MODES = ["speed", "smart"];

/** Modes that are on or off: parameter, value when on, label and explanation */
export const MODE_SWITCHES: [name: string, value: string, label: string, help: string][] = [
    ["clickTick", "1", "Step by step", "Bricks only fall when you click the board"],
];

export type Modes = Record<string, string>;

/** Fast auto play was a mode of its own before there was a speed */
export function upgradeUrl(url: URL) {
    const result = new URL(url);
    if (result.searchParams.get("simulate") === "2") {
        result.searchParams.set("simulate", "1");
        if (!result.searchParams.has("speed")) result.searchParams.set("speed", "fast");
    }
    return result;
}

function isUsed(name: string, modes: Modes) {
    return modes.simulate !== "" || !AUTO_PLAY_MODES.includes(name);
}

export function getModes(url: URL): Modes {
    const modes: Modes = {};
    for (const [name] of [...MODE_CHOICES, ...MODE_SWITCHES])
        modes[name] = url.searchParams.get(name) ?? "";
    return modes;
}

/** The address that starts the game with these modes. Other parameters stay as they are. */
export function withModes(url: URL, modes: Modes) {
    const result = new URL(url);
    for (const [name, value] of Object.entries(modes)) {
        if (value === "" || !isUsed(name, modes)) result.searchParams.delete(name);
        else result.searchParams.set(name, value);
    }
    return result;
}

/** The modes that differ from the normal game, for the start screen */
export function describeModes(modes: Modes) {
    const choices = MODE_CHOICES.filter(([name]) => isUsed(name, modes)).flatMap(
        ([name, title, options]) =>
            options
                .filter(([value]) => value !== "" && value === modes[name])
                .map(([, label]) => `${title}: ${label}`),
    );
    const switches = MODE_SWITCHES.filter(([name, value]) => modes[name] === value);
    return [...choices, ...switches.map(([, , label]) => label)].join(" · ");
}

/** The best score only counts for the normal game: the others are easier, or much harder */
export function isNormalGame(options: Options) {
    return (
        options.setup == null &&
        options.next == null &&
        options.simulate == null &&
        options.clickTick !== true
    );
}
