import type { Options } from "@tetris/core/game/init";

/** The sets of bricks, by the name they have in the address of the page */
export const BRICK_SETS: [name: string, label: string][] = [
    ["", "All seven"],
    ["ez", "Only squares"],
    ["ez2", "Only L, J and long"],
    ["long", "Only long ones"],
    ["shit", "Only zigzags"],
];

/** Modes that are on or off: parameter, value when on, label and explanation */
export const MODE_SWITCHES: [name: string, value: string, label: string, help: string][] = [
    ["next", "ez", "Helpful bricks", "You get the brick that fits best"],
    ["simulate", "1", "Auto play", "The computer plays"],
    ["clickTick", "1", "Step by step", "Bricks only fall when you click the board"],
];

export type Modes = Record<string, string>;

export function getModes(url: URL): Modes {
    const modes = { setup: url.searchParams.get("setup") ?? "" };
    for (const [name] of MODE_SWITCHES) modes[name] = url.searchParams.get(name) ?? "";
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
    const bricks = BRICK_SETS.find(([name]) => name !== "" && name === modes.setup);
    const switches = MODE_SWITCHES.filter(([name, value]) => modes[name] === value);
    return [...(bricks ? [bricks[1]] : []), ...switches.map(([, , label]) => label)].join(" · ");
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
