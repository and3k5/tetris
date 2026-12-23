import { TetrisGame } from "../game";

export class InputController {
    private _game: TetrisGame;
    constructor(game) {
        this._game = game;
    }

    get acceptsInput() {
        return this._game.running === true && this._game.paused !== true;
    }

    smashDown() {
        if (!this.acceptsInput) return;
        this._game.getMovingBrick().smashdown(true);
    }

    left() {
        if (!this.acceptsInput) return;
        this._game.getMovingBrick().moveleft();
    }

    rotate() {
        if (!this.acceptsInput) return;
        this._game.getMovingBrick().rotate();
    }

    rotateLeft() {
        if (!this.acceptsInput) return;
        this._game.getMovingBrick().rotateLeft();
    }

    right() {
        if (!this.acceptsInput) return;
        this._game.getMovingBrick().moveright();
    }

    down() {
        if (!this.acceptsInput) return;
        this._game.getMovingBrick().movedown();
    }

    /** Moves down one row, but leaves it to the game tick to lock a landed brick. */
    softDown() {
        if (!this.acceptsInput) return;
        const brick = this._game.getMovingBrick();
        if (brick.canMoveDown()) brick.movedown();
    }

    hold() {
        if (!this.acceptsInput) return;
        this._game.holdingShift();
    }
}
