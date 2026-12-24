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
        "simulate",
        "Auto play",
        [
            ["", "Off"],
            ["1", "Auto play"],
            ["2", "Fast auto play"],
        ],
    ],
];

/** Modes that are on or off: parameter, value when on, label and explanation */
export const MODE_SWITCHES: [name: string, value: string, label: string, help: string][] = [
    ["next", "ez", "Helpful bricks", "You get the brick that fits best"],
    ["clickTick", "1", "Step by step", "Bricks only fall when you click the board"],
];

export type Modes = Record<string, string>;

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
        if (value === "") result.searchParams.delete(name);
        else result.searchParams.set(name, value);
    }
    return result;
}

/** The modes that differ from the normal game, for the start screen */
export function describeModes(modes: Modes) {
    const choices = MODE_CHOICES.flatMap(([name, , options]) =>
        options.filter(([value]) => value !== "" && value === modes[name]),
    );
    const switches = MODE_SWITCHES.filter(([name, value]) => modes[name] === value);
    return [...choices.map(([, label]) => label), ...switches.map(([, , label]) => label)].join(
        " · ",
    );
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
