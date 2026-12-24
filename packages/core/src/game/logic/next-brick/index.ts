import { getPossibleMoves, cloneGame } from "../simulation";
import { findBestPlacement, getBoard } from "../simulation/planner";
import { sortMovements } from "../simulation/simulate-rating";
import { CLEVER_WEIGHTS } from "../simulation/smartness";

/** Gives every brick once, in random order, before any of them comes again. */
export class NextBrick {
    /** How many bricks can be chosen ahead of time */
    lookAhead = 3;
    private _bag: number[] = [];
    private _previous = -1;

    nextBrick(game) {
        if (this._bag.length === 0) {
            this._bag = game.brickforms.map((_, i) => i);
            for (let i = this._bag.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [this._bag[i], this._bag[j]] = [this._bag[j], this._bag[i]];
            }
            // never the same brick twice in a row
            if (this._bag.length > 1 && this._bag[0] === this._previous)
                this._bag.push(this._bag.shift());
        }
        this._previous = this._bag.shift();
        return this._previous;
    }
}

export class StaticNextBrick extends NextBrick {
    private _v;
    constructor(v) {
        super();
        this._v = v;
    }

    nextBrick() {
        return this._v;
    }
}

export class EasyNextBrick extends NextBrick {
    // the choice depends on where the bricks before it have landed
    lookAhead = 1;
    private _fallback;
    constructor(fallback = null) {
        super();
        this._fallback = fallback || new NextBrick();
    }

    nextBrick(game) {
        if (game.brickforms.length === 1) return 0;

        const latestBrick = game.bricks.concat().sort((a, b) => b.id - a.id)[0];
        const movements = [];
        for (let i = 0; i < game.brickforms.length; i++) {
            if (latestBrick != null && i == latestBrick.index) continue;
            const move = this.getPossibleMovesForType(game, i)[0];
            if (move != null) movements.push({ ...move, index: i });
        }
        if (movements.length === 0) return this._fallback.nextBrick(game);

        return sortMovements(movements)[0].index;
    }

    getPossibleMovesForType(game, index) {
        const setupChanges = {
            nextBrick: new StaticNextBrick(index),
        };
        const clone = cloneGame(game, setupChanges);
        clone.addNewBrick();
        const moves = getPossibleMoves(clone);
        //console.log(moves);
        return moves;
    }
}

/** How often the worst brick comes, then the second worst, and so on */
const RUDE_ODDS = [0.75, 0.2, 0.05];

/** Gives the brick that fits worst, even when the one before it is placed as well as possible. */
export class RudeNextBrick extends NextBrick {
    // the choice depends on where the bricks before it have landed
    lookAhead = 1;
    // the brick that the player gets now
    private _current: number | null = null;

    nextBrick(game) {
        const { brickforms, width } = game;
        let board = getBoard(game);
        if (this._current != null) {
            const placed = findBestPlacement(
                board,
                brickforms[this._current],
                width,
                CLEVER_WEIGHTS,
            );
            if (placed != null) board = placed.board;
        }

        const worstFirst = brickforms
            .map((blocks, index) => ({
                index,
                score: findBestPlacement(board, blocks, width, CLEVER_WEIGHTS)?.score ?? -Infinity,
            }))
            // never the same brick twice in a row, unless there is only one
            .filter(({ index }) => brickforms.length === 1 || index !== this._current)
            .sort((a, b) => (a.score === b.score ? 0 : a.score - b.score));

        let choice = 0;
        let random = Math.random();
        while (choice < RUDE_ODDS.length - 1 && random >= RUDE_ODDS[choice])
            random -= RUDE_ODDS[choice++];
        this._current = worstFirst[Math.min(choice, worstFirst.length - 1)].index;
        return this._current;
    }
}
