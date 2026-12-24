import { TetrisGame } from "../game";

export class InputController {
    private _game: TetrisGame;
    constructor(game) {
        this._game = game;
    }

    get acceptsInput() {
        return (
            this._game.running === true &&
            this._game.paused !== true &&
            this._game.clearingRows.length === 0
        );
    }

    smashDown() {
        if (!this.acceptsInput) return;
        this._game.getMovingBrick().smashdown(true);
    }

    left() {
        if (!this.acceptsInput) return;
        if (this._game.getMovingBrick().moveleft()) this._game.brickAdjusted();
    }

    rotate() {
        if (!this.acceptsInput) return;
        if (this._game.getMovingBrick().rotate()) this._game.brickAdjusted();
    }

    rotateLeft() {
        if (!this.acceptsInput) return;
        if (this._game.getMovingBrick().rotateLeft()) this._game.brickAdjusted();
    }

    right() {
        if (!this.acceptsInput) return;
        if (this._game.getMovingBrick().moveright()) this._game.brickAdjusted();
    }

    down() {
        if (!this.acceptsInput) return;
        this._game.getMovingBrick().movedown();
    }

    /** Moves down one row, but leaves it to the game to lock a landed brick. */
    softDown() {
        if (!this.acceptsInput) return;
        const brick = this._game.getMovingBrick();
        if (!brick.canMoveDown()) return;
        brick.movedown();
        this._game.restartFall();
    }

    hold() {
        if (!this.acceptsInput) return;
        this._game.holdingShift();
    }
}
