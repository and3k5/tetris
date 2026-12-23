import { getPossibleMoves, cloneGame } from "../simulation";
import { sortMovements } from "../simulation/simulate-rating";

export class NextBrick {
    constructor() {}

    nextBrick(game) {
        // there is no other brick to change to
        if (game.brickforms.length === 1) return 0;

        const previousRandom = game.nextRandom;
        let nextRandom = previousRandom;

        while (nextRandom === previousRandom)
            nextRandom = Math.round(Math.random() * (game.brickforms.length - 1));

        return nextRandom;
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
