import { getPossibleMoves, cloneGame } from "../simulation";
import { sortMovements } from "../simulation/simulate-rating";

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
