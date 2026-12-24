import { getPlacements, planMove, rateBoard, Smartness } from ".";
import { Brick } from "../../../../brick/brick";
import { TetrisGame } from "../../../game";
import { defaultGame } from "../../../setup";
import { CLEVER_WEIGHTS, pick, SMARTNESS } from "../smartness";

const NO_WEIGHTS = { lines: [0], holes: 0 };

function parse(rows: string[]) {
    const board = new Array(20 - rows.length).fill(0);
    for (const row of rows)
        board.push([...row].reduce((bits, c, x) => (c === "x" ? bits | (1 << x) : bits), 0));
    return board;
}

/** Plays with the same bricks every time */
function play(smartness: Smartness, rows: string[], bricks: number[]) {
    const setup = defaultGame();
    let i = 0;
    setup.nextBrick = { lookAhead: 3, nextBrick: () => bricks[i++ % bricks.length] };
    const game = new TetrisGame(setup);
    parse(rows).forEach((row, y) => {
        for (let x = 0; x < 10; x++) {
            if ((row & (1 << x)) === 0) continue;
            const brick = new Brick({ x, y, brickform: [[true]] });
            brick.moving = false;
            game.bricks.push(brick);
        }
    });
    game.addNewBrick();
    return { game, plan: planMove(game, smartness, () => 0.99) };
}

describe("rateBoard", () => {
    const board = parse(["x         ", "x x       ", "x xx     x", "xxx xxxxxx"]);

    it("counts what the weights are for", () => {
        const rate = (weights: object) => rateBoard(board, 10, { ...NO_WEIGHTS, ...weights });
        expect(rate({ holes: 1 })).toBe(1);
        expect(rate({ height: 1 })).toBe(4);
        // a gap of two rows, and one of one row
        expect(rate({ wells: 1 })).toBe(4);
        expect(rate({ rowTransitions: 1 })).toBe(2 + 4 + 4 + 2);
        expect(rate({ columnTransitions: 1 })).toBe(12);
    });
});

describe("getPlacements", () => {
    const [, , zigzag, , , square, long] = defaultGame().brickforms as boolean[][][];

    it("finds every place on an empty board", () => {
        const count = (blocks: boolean[][]) =>
            getPlacements(parse([]), blocks, 10, NO_WEIGHTS).length;
        expect(count(square)).toBe(9);
        expect(count(long)).toBe(10 + 7);
        expect(count(zigzag)).toBe(8 + 9);
    });

    it("clears lines", () => {
        const board = parse(["x         ", ...new Array(4).fill("xxxxxxxxx ")]);
        const cleared = getPlacements(board, long, 10, { lines: [0, 1, 2, 3, 4], holes: 0 }).filter(
            ({ score }) => score === 4,
        );
        expect(cleared.map(({ board }) => board)).toEqual([parse(["x         "])]);
    });

    it("does not move through a wall of bricks", () => {
        const board = parse(new Array(20).fill("  x       "));
        const placements = getPlacements(board, square, 10, NO_WEIGHTS);
        expect(Math.min(...placements.map(({ x }) => x))).toBe(3);
    });
});

describe("planMove", () => {
    const LONG = 6;
    const SQUARE = 5;
    const well = new Array(4).fill("xxxxxxxxx ");

    it("clears four lines, with the held brick if it has to", () => {
        for (const name of ["normal", "clever", "genius"] as const) {
            const { game, plan } = play(SMARTNESS[name], well, [LONG]);
            expect(plan.needsHolding).toBe(false);
            for (let i = 0; i < 20 && game.lines === 0; i++)
                game.moveTowards(plan.x, plan.rotation);
            expect(game.lines).toBe(4);

            expect(play(SMARTNESS[name], well, [SQUARE, LONG]).plan.needsHolding).toBe(true);
        }
    });

    it("only holds when it is smart enough", () => {
        const { plan } = play(SMARTNESS.beginner, well, [SQUARE, LONG]);
        expect(plan.needsHolding).toBe(false);
    });

    it("has nothing to do when there is no room", () => {
        const { plan } = play(SMARTNESS.genius, new Array(20).fill("xxxxxxxxx "), [SQUARE]);
        expect(plan).toBeNull();
    });
});

describe("smartness", () => {
    it("survives longer when it is higher", () => {
        const LIMIT = 100;
        const count = (smartness: Smartness) => {
            const game = new TetrisGame(defaultGame());
            game.addNewBrick();
            let bricks = 0;
            while (bricks < LIMIT && game.running) {
                const plan = planMove(game, smartness);
                if (plan?.needsHolding) {
                    const wasEmpty = game.holding == null;
                    game.holdingShift();
                    if (wasEmpty) continue;
                }
                const brick = game.getMovingBrick();
                if (plan == null) game.input.smashDown();
                else
                    for (let i = 0; i < 20 && brick.moving; i++)
                        game.moveTowards(plan.x, plan.rotation);
                bricks++;
            }
            return bricks;
        };
        expect(count(SMARTNESS.clueless)).toBeLessThan(LIMIT);
        expect(count(SMARTNESS.clever)).toBe(LIMIT);
        expect(count(SMARTNESS.genius)).toBe(LIMIT);
    });

    it("is normal for names that are not known", () => {
        expect(pick(SMARTNESS, "clever").weights).toBe(CLEVER_WEIGHTS);
        for (const name of [null, undefined, "", "toString", "wise"])
            expect(pick(SMARTNESS, name)).toBe(SMARTNESS.normal);
    });
});
