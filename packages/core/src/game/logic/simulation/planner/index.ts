import { Blocks, Brick } from "../../../../brick/brick";
import type { TetrisGame } from "../../../game";

/** The landed blocks as one number for each row, where every bit is a column */
export type Board = number[];

/** What a board is judged by. Higher is better, so most of these are below zero. */
export interface Weights {
    /** For clearing 0, 1, 2, 3 and 4 lines at once */
    lines: number[];
    /** For each empty cell with a block above it */
    holes: number;
    /** For each row up to the highest block */
    height?: number;
    /** For each row up to the middle of the brick that landed */
    landingHeight?: number;
    /** For each change between empty and filled along the rows */
    rowTransitions?: number;
    /** For each change between empty and filled down the columns */
    columnTransitions?: number;
    /** For narrow gaps, where every row deeper costs more */
    wells?: number;
}

export interface Smartness {
    weights: Weights;
    /** Used instead while there is room to take chances, i.e. up to this many rows are in use */
    chances?: { maxRows: number; weights: Weights };
    /** Whether it swaps with the held brick */
    useHold: boolean;
    /** How many of the next bricks it plans for */
    lookAhead: number;
    /** How many of the best boards it keeps while planning */
    beam: number;
    /** How often it puts the brick somewhere random, from 0 to 1 */
    mistakes: number;
}

export interface Plan {
    x: number;
    rotation: number;
    needsHolding: boolean;
}

interface Shape {
    rotation: number;
    /** One number for each row, like the board, with the brick in the first columns */
    rows: number[];
    /** The row the first of these is in when the brick appears */
    top: number;
    /** From the first column of the brick to the column of its container */
    offsetX: number;
    width: number;
}

interface Placement {
    x: number;
    rotation: number;
    board: Board;
    score: number;
}

interface PlanState {
    board: Board;
    /** The first is the brick to place */
    queue: readonly number[];
    held: number | null;
    canHold: boolean;
    /** Points for the bricks so far, without the ones for how the board looks */
    earned: number;
    score: number;
    first: Plan | null;
}

const shapeCache = new WeakMap<Blocks, Shape[]>();

/** The brick for each number of turns to the right */
function getShapes(blocks: Blocks) {
    let shapes = shapeCache.get(blocks);
    if (shapes != null) return shapes;

    shapes = [];
    const spawnY = -blocks.findIndex((row) => row.includes(true));
    for (let rotation = 0; rotation < 4; rotation++) {
        const rotated = Brick.rotateBlocks(blocks, rotation);
        const offsetX = Brick.calcBlockX(rotated);
        const firstRow = rotated.findIndex((row) => row.includes(true));
        const rows = rotated
            .map((row) => row.reduce((bits, on, x) => (on ? bits | (1 << (x - offsetX)) : bits), 0))
            .filter((bits) => bits !== 0);
        shapes.push({
            rotation,
            rows,
            top: spawnY + firstRow,
            offsetX,
            width: Brick.calcWidth(rotated),
        });
    }
    shapeCache.set(blocks, shapes);
    return shapes;
}

export function getBoard(game: TetrisGame): Board {
    const board: Board = new Array(game.height).fill(0);
    for (const brick of game.bricks) {
        if (brick.moving !== false) continue;
        for (const { x, y } of brick.getAbsoluteBlocks()) if (y in board) board[y] |= 1 << x;
    }
    return board;
}

function collides(board: Board, rows: number[], x: number, top: number) {
    return rows.some((bits, i) => {
        const y = top + i;
        return y >= board.length || (y >= 0 && (board[y] & (bits << x)) !== 0);
    });
}

function countBits(bits: number) {
    let count = 0;
    for (; bits !== 0; bits &= bits - 1) count++;
    return count;
}

/** How good the board looks, without the lines that were cleared to get there */
export function rateBoard(board: Board, width: number, weights: Weights) {
    const full = (1 << width) - 1;
    let holes = 0;
    let rowTransitions = 0;
    let columnTransitions = 0;
    let wells = 0;
    let covered = 0;
    let above = 0;
    let highest = board.length;
    const wellDepths: number[] = new Array(width).fill(0);

    for (let y = 0; y < board.length; y++) {
        const row = board[y];
        if (row !== 0 && y < highest) highest = y;
        holes += countBits(covered & ~row);
        covered |= row;
        columnTransitions += countBits(above ^ row);
        above = row;
        // the walls count as filled
        const walled = (row << 1) | 1 | (1 << (width + 1));
        if (row !== 0) rowTransitions += countBits((walled ^ (walled >> 1)) & ((full << 1) | 1));

        const gaps = ~walled & (walled << 1) & (walled >> 1) & (full << 1);
        for (let x = 0; x < width; x++) {
            if ((gaps & (2 << x)) !== 0) wells += ++wellDepths[x];
            else wellDepths[x] = 0;
        }
    }
    // the floor counts as filled
    columnTransitions += countBits(above ^ full);

    return (
        holes * weights.holes +
        (board.length - highest) * (weights.height ?? 0) +
        rowTransitions * (weights.rowTransitions ?? 0) +
        columnTransitions * (weights.columnTransitions ?? 0) +
        wells * (weights.wells ?? 0)
    );
}

/** The columns a brick can get to from where it appears, for each number of turns */
function getReachable(board: Board, blocks: Blocks, width: number) {
    const reachable: { shape: Shape; x: number; top: number }[] = [];
    const seen = new Set<string>();
    const shapes = getShapes(blocks);
    // the same as Brick.resetPosition
    const spawnX = Math.round(width / 2 - blocks[0].length / 2);
    let lift = 0;
    while (collides(board, shapes[0].rows, spawnX + shapes[0].offsetX, shapes[0].top - lift)) {
        lift++;
        if (lift >= shapes[0].rows.length) return reachable;
    }

    for (const shape of shapes) {
        const top = shape.top - lift;
        const start = spawnX + shape.offsetX;
        if (collides(board, shape.rows, start, top)) break;
        // e.g. a square looks the same after every turn
        const key = shape.rows.join();
        if (seen.has(key)) continue;
        seen.add(key);

        for (let x = start; x >= 0 && !collides(board, shape.rows, x, top); x--)
            reachable.push({ shape, x, top });
        const last = width - shape.width;
        for (let x = start + 1; x <= last && !collides(board, shape.rows, x, top); x++)
            reachable.push({ shape, x, top });
    }
    return reachable;
}

/** Every place a brick can be dropped without losing. The score is for the brick, not the board. */
export function getPlacements(board: Board, blocks: Blocks, width: number, weights: Weights) {
    const full = (1 << width) - 1;
    const placements: Placement[] = [];
    for (const { shape, x, top: startTop } of getReachable(board, blocks, width)) {
        let top = startTop;
        while (!collides(board, shape.rows, x, top + 1)) top++;
        // a brick that lands partly above the board loses the game
        if (top < 0) continue;

        const filled = board.concat();
        shape.rows.forEach((bits, i) => (filled[top + i] |= bits << x));
        const left = filled.filter((row) => row !== full);
        const lines = filled.length - left.length;
        const landingHeight = board.length - top - (shape.rows.length - 1) / 2;
        placements.push({
            x: x - shape.offsetX,
            rotation: shape.rotation,
            board: lines === 0 ? filled : [...new Array(lines).fill(0), ...left],
            score:
                weights.lines[Math.min(lines, weights.lines.length - 1)] +
                landingHeight * (weights.landingHeight ?? 0),
        });
    }
    return placements;
}

/** The best that can be done with a brick, or null when it can not be placed */
export function findBestPlacement(board: Board, blocks: Blocks, width: number, weights: Weights) {
    let best: Placement | null = null;
    for (const placement of getPlacements(board, blocks, width, weights)) {
        const score = placement.score + rateBoard(placement.board, width, weights);
        if (best == null || score > best.score) best = { ...placement, score };
    }
    return best;
}

function expand(
    state: PlanState,
    forms: Blocks[],
    width: number,
    weights: Weights,
    useHold: boolean,
) {
    const [current, ...rest] = state.queue;
    const choices = [{ index: current, held: state.held, queue: rest, needsHolding: false }];
    if (useHold && state.canHold && state.held !== current) {
        if (state.held != null)
            choices.push({ index: state.held, held: current, queue: rest, needsHolding: true });
        else if (rest.length > 0)
            choices.push({
                index: rest[0],
                held: current,
                queue: rest.slice(1),
                needsHolding: true,
            });
    }

    return choices.flatMap(({ index, held, queue, needsHolding }) =>
        getPlacements(state.board, forms[index], width, weights).map(
            ({ x, rotation, board, score }): PlanState => ({
                board,
                queue,
                held,
                canHold: true,
                earned: state.earned + score,
                score: state.earned + score + rateBoard(board, width, weights),
                first: state.first ?? { x, rotation, needsHolding },
            }),
        ),
    );
}

/** Decides where the moving brick goes, or null when there is no room for it */
export function planMove(
    game: TetrisGame,
    smartness: Smartness,
    random: () => number = Math.random,
): Plan | null {
    const forms = game.brickforms as Blocks[];
    const board = getBoard(game);
    const { chances, useHold } = smartness;
    const rowsInUse = board.filter((row) => row !== 0).length;
    const weights =
        chances != null && rowsInUse <= chances.maxRows ? chances.weights : smartness.weights;

    let states: PlanState[] = expand(
        {
            board,
            queue: [game.getMovingBrick().index, ...game.upcoming],
            held: game.holding?.index ?? null,
            canHold: game.canUseHolding,
            earned: 0,
            score: 0,
            first: null,
        },
        forms,
        game.width,
        weights,
        useHold,
    );
    if (states.length === 0) return null;
    if (random() < smartness.mistakes) return states[Math.floor(random() * states.length)].first;

    const byScore = (a: PlanState, b: PlanState) => b.score - a.score;
    states.sort(byScore);
    // The first brick that is held uses up one more of the known bricks. All plans have to be
    // for the same number of bricks to be compared.
    const known = game.upcoming.length - (useHold && game.holding == null ? 1 : 0);
    for (let i = 0; i < Math.min(smartness.lookAhead, known); i++) {
        const next = states
            .slice(0, smartness.beam)
            .flatMap((state) => expand(state, forms, game.width, weights, useHold));
        // there is no way to survive all of them
        if (next.length === 0) break;
        states = next.sort(byScore);
    }
    return states[0].first;
}
