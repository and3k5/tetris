import type { Smartness, Weights } from "../planner";

/** Keeps the board flat and without holes. From the well known player by Pierre Dellacherie. */
export const CLEVER_WEIGHTS: Weights = {
    lines: [0, 3.4, 6.8, 10.2, 13.6],
    landingHeight: -4.5,
    rowTransitions: -3.2,
    columnTransitions: -9.3,
    holes: -7.9,
    wells: -3.4,
};

/** Saves up to clear four lines at once, which gives the most points but leaves less room */
const GREEDY_WEIGHTS: Weights = {
    ...CLEVER_WEIGHTS,
    lines: [0, -30, -20, -10, 100],
    landingHeight: -1,
    wells: -1.5,
};

/** How well the computer plays, by the names used in the address and on the command line */
export const SMARTNESS = {
    clueless: {
        weights: { lines: [0, 0, 0, 0, 0], holes: 0, height: -1 },
        useHold: false,
        lookAhead: 0,
        beam: 1,
        mistakes: 0.25,
    },
    beginner: {
        weights: { lines: [0, 1, 2, 3, 4], holes: -1, height: -1 },
        useHold: false,
        lookAhead: 0,
        beam: 1,
        mistakes: 0.1,
    },
    normal: {
        weights: { lines: [0, 2, 4, 6, 8], holes: -3, height: -1 },
        useHold: true,
        lookAhead: 0,
        beam: 1,
        mistakes: 0,
    },
    clever: {
        weights: CLEVER_WEIGHTS,
        useHold: true,
        lookAhead: 0,
        beam: 1,
        mistakes: 0,
    },
    genius: {
        weights: CLEVER_WEIGHTS,
        chances: { maxRows: 6, weights: GREEDY_WEIGHTS },
        useHold: true,
        lookAhead: 3,
        beam: 20,
        mistakes: 0,
    },
} satisfies Record<string, Smartness>;

export type SmartnessName = keyof typeof SMARTNESS;

/** Milliseconds between two actions, e.g. moving one column */
export const SPEEDS = { slow: 300, normal: 100, fast: 15, turbo: 0 };

export type SpeedName = keyof typeof SPEEDS;

/** The entry with this name, or the normal one when there is none */
export function pick<T>(entries: Record<string, T> & { normal: T }, name?: string | null): T {
    return name != null && Object.prototype.hasOwnProperty.call(entries, name)
        ? entries[name]
        : entries.normal;
}
