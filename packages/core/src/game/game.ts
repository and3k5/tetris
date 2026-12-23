import * as gameController from "./game-controller";
import { EventController } from "../extensions/event";
import { AddonContainer, INIT_TYPES } from "../extensions/addon";
import { InputController } from "./input";
import { ITetrisSetup } from "./setup";
import { EngineBase } from "./engine";
import { Blocks, Brick } from "../brick/brick";
import { NextBrick } from "./logic/next-brick";
import { attachSimulator } from "./logic/simulation";
import { Color } from "../utils/color";
import { transmitter } from "../diagnostics/logging";
import { getBrickColor } from "../brick/form/colors";

const LINES_PER_LEVEL = 10;
/** Points for the number of lines cleared at once, multiplied by the level */
const LINE_SCORES = [0, 100, 300, 500, 800];
/** How long a landed brick can still be moved */
const LOCK_DELAY_MS = 500;
/** How many times moving or rotating a landed brick starts the delay again */
const MAX_LOCK_RESETS = 15;

export class TetrisGame<TEngine extends EngineBase = EngineBase> {
    // [number] Bricks x count
    private _width;

    // [number] Bricks y count
    private _height;

    // [bool] ghost option
    private _SETTING_GHOST = true;

    // [Brick] current holding brick
    private _HOLDING = null;

    // [Bool] Update to graphic
    private _PENDINGUPDATE = false;

    // count of holding
    private _HOLDINGCOUNT = 0;

    // the next bricks, as positions in brickforms
    private _upcoming: number[] = [];

    // number of cleared lines
    private _lines = 0;

    // how long the filled lines stay before they are removed
    clearDelay = 0;

    // filled lines that are about to be removed
    clearingRows: number[] = [];

    private _clearTime = 0;

    // time since the moving brick fell one row
    private _fallTime = 0;

    // time the moving brick has been on the ground
    private _lockTime = 0;

    private _lockResets = 0;

    private _lowestY = -Infinity;

    private _currentSequence = -1;

    // different type of bricks in game
    private _brickforms;

    // bricks in game
    private _bricks: Brick[] = [];

    // game setup
    private _setup;

    // grid color
    private _gridColor;

    // events
    private _eventController = new EventController(this);

    private _addons = new AddonContainer();

    private _simulator = null;

    private _RUNNING = true;

    // stops ticks and input without ending the game
    paused = false;

    private _socket = null;

    socket = null;

    private _gameGuid;

    private _logEntries = [];

    private _graphicEngine: TEngine;

    private _nextRandomGenerator;

    private _score = 0;
    getColors: () => Color[];
    init: () => void;
    input: InputController;

    get gridColor() {
        return this._gridColor;
    }

    registerAddon(object, callback, initType) {
        this._addons.add(object, (obj) => callback(obj, this), initType);
    }

    get simulator() {
        return this._simulator;
    }

    get graphicsEngine() {
        return this._graphicEngine;
    }

    constructor(
        gameSetup?: ITetrisSetup,
        extra: { bricks?: Brick[]; holding?: unknown } = null,
        graphicEngine: TEngine | null = null,
    ) {
        this._setup = gameSetup;

        this._nextRandomGenerator = gameSetup.nextBrick || new NextBrick();

        this._graphicEngine = graphicEngine;
        if (this._graphicEngine != null) {
            this._graphicEngine.setGame(this);
        }
        if (gameSetup.logger === true) {
            this.addLogEntry({ name: "gameInit" });
        }

        this._width = gameSetup.width;
        this._height = gameSetup.height;
        this._gameGuid = Math.round(Math.random() * 10000000000000000);
        this._gridColor = new Color(255, 255, 255, 0.09);

        if (extra != null) {
            if (Array.isArray(extra.bricks)) {
                this._bricks = extra.bricks.concat();
                for (const brick of this._bricks) {
                    brick.game = this;
                }
            }

            if (extra.holding != null) {
                this._HOLDING = extra.holding;
                this._HOLDING.game = this;
            }
        }

        this.brickforms = gameSetup.brickforms;
        const colors = this.brickforms.map(getBrickColor);
        this.setNextRandom();

        this.getColors = () => colors;

        this.init = function (this: TetrisGame) {
            this._RUNNING = true;
            this._lines = 0;
            this.score = 0;
            this.HOLDINGCOUNT = 0;

            if (this.setup.simulator === true) {
                this._simulator = attachSimulator(this);
            }

            this.addNewBrick();

            gameController.gameControlDown(this);

            if (this.setup.logger === true) {
                const socket = transmitter();
                setInterval(() => {
                    if (this._socket != null && this._socket.readyState === this._socket.OPEN) {
                        let items;
                        while ((items = this._logEntries.splice(0, 1)).length > 0)
                            for (const item of items) this._socket.send(JSON.stringify(item));
                    }
                });
                this._socket = socket;
                if (global.development === true) {
                    this.socket = socket;
                }
            }

            if (this._graphicEngine != null) {
                this._graphicEngine.initializeInput();

                this._graphicEngine.initRender();
            }

            this._addons.loadByType(INIT_TYPES.AFTER_INIT);
        };

        this.input = new InputController(this);
    }

    get score() {
        return this._score;
    }

    set score(v) {
        this._score = v;
        this._eventController.trigger("update-score", null, v);
    }

    get colors() {
        return this.getColors();
    }

    get holding() {
        return this._HOLDING;
    }

    set holding(v) {
        this._HOLDING = v;
    }

    renderBrickMatrix(
        modifications: { guid: unknown; x: number; y: number; blocks: Blocks }[] = [],
    ) {
        return TetrisGame.renderBrickMatrix(this.width, this.height, this.bricks, modifications);
    }

    static renderBrickMatrix(
        width: number,
        height: number,
        bricks: Brick[],
        modifications: { guid: unknown; x: number; y: number; blocks: Blocks }[] = [],
    ) {
        modifications = modifications.concat();
        const result = [];
        for (let y = 0; y < height; y++) {
            result.push([]);
            for (let x = 0; x < width; x++) {
                result[result.length - 1].push(false);
            }
        }
        for (const brick of bricks) {
            let brickForm = brick.blocks;
            let x = brick.x;
            let y = brick.y;

            const matchingModifications = modifications.filter((m) => m.guid == brick.guid);
            if (matchingModifications.length > 1)
                throw new Error("There were multiple modifications found for a single brick!");
            if (matchingModifications.length == 1) {
                const mod = matchingModifications[0];

                if (typeof mod.x === "number") x = mod.x;
                if (typeof mod.y === "number") y = mod.y;
                if (typeof mod.blocks !== "undefined") brickForm = mod.blocks;

                modifications.splice(modifications.indexOf(mod), 1);
            }

            for (const i1 in brickForm) {
                for (const i2 in brickForm[i1]) {
                    if (brickForm[i1][i2] === true) {
                        const cx = x + parseInt(i2);
                        const cy = y + parseInt(i1);
                        if (cy < 0) continue;
                        if (cy > height) continue;
                        result[cy][cx] = true;
                    }
                }
            }
        }

        if (modifications.length > 0) {
            throw new Error(`There were ${modifications.length} modifications which is not used`);
        }

        return result;
    }

    get lines() {
        return this._lines;
    }

    get level() {
        return 1 + Math.floor(this._lines / LINES_PER_LEVEL);
    }

    /** Milliseconds for each row that a brick falls */
    get movingSpeed() {
        return Math.max(60, 1000 * Math.pow(0.85, this.level - 1));
    }

    /** Lets time pass: the brick falls, landed bricks lock and filled lines disappear. */
    update(elapsed: number) {
        if (!this._RUNNING || this.paused) return;

        if (this.clearingRows.length > 0) {
            this._clearTime += elapsed;
            this.PENDINGUPDATE = true;
            if (this._clearTime >= this.clearDelay) this.finishClearing();
            return;
        }

        const brick = this.getMovingBrick();
        if (brick == null) return;

        if (brick.canMoveDown()) {
            this._fallTime += elapsed;
            while (this._fallTime >= this.movingSpeed && brick.canMoveDown()) {
                this._fallTime -= this.movingSpeed;
                brick.movedown();
                this.runEvent("tick", null);
            }
        } else {
            this._fallTime = 0;
            // every new row it reaches gives the full time again
            if (brick.y > this._lowestY) {
                this._lowestY = brick.y;
                this._lockTime = 0;
                this._lockResets = 0;
            }
            this._lockTime += elapsed;
            if (this._lockTime >= LOCK_DELAY_MS) brick.lock();
        }
    }

    /** The moving brick was moved or rotated by the player */
    brickAdjusted() {
        if (this._lockTime === 0 || this._lockResets >= MAX_LOCK_RESETS) return;
        this._lockResets++;
        this._lockTime = 0;
    }

    /** The brick was just moved down, so it takes a full step before it falls again */
    restartFall() {
        this._fallTime = 0;
    }

    private resetTiming() {
        this._fallTime = 0;
        this._lockTime = 0;
        this._lockResets = 0;
        this._lowestY = -Infinity;
    }

    /** How far the removal of filled lines has come, from 0 to 1 */
    get clearProgress() {
        return this.clearDelay > 0 ? Math.min(1, this._clearTime / this.clearDelay) : 1;
    }

    private getFullRows() {
        const counts = new Array(this.height).fill(0);
        for (const brick of this.bricks) {
            if (brick.moving !== false) continue;
            for (const { y } of brick.getAbsoluteBlocks()) if (y in counts) counts[y]++;
        }
        return counts.flatMap((count, y) => (count >= this.width ? [y] : []));
    }

    /** Goes on after a brick has locked */
    brickLocked() {
        this.HOLDINGCOUNT = 0;
        const rows = this.getFullRows();
        if (rows.length === 0) {
            this.addNewBrick();
            return;
        }

        const points = LINE_SCORES[Math.min(rows.length, LINE_SCORES.length - 1)] * this.level;
        this._lines += rows.length;
        this.score += points;
        this.runEvent("fx", null, "sound", rows.length >= 4 ? "gamefourrows" : "gamerow");

        this.clearingRows = rows;
        this._clearTime = 0;
        this.PENDINGUPDATE = true;
        if (this.clearDelay <= 0) this.finishClearing();
    }

    private finishClearing() {
        const rows = this.clearingRows;
        this.clearingRows = [];
        this._bricks = this._bricks.filter((brick) => !rows.includes(brick.y));
        for (const brick of this._bricks) brick.y += rows.filter((row) => row > brick.y).length;
        this.addNewBrick();
        this.PENDINGUPDATE = true;
    }

    get canUseHolding() {
        return this.HOLDINGCOUNT < 1;
    }

    getBrickId() {
        const max =
            this.bricks.length > 0 ? this.bricks.map((b) => b.id).sort((a, b) => b - a)[0] : 0;

        return max + 1;
    }

    addNewBrick(pos = -1) {
        const brick = new Brick({ game: this, ingame: true });

        brick.id = this.getBrickId();

        const brfrm = this.brickforms;
        const rnd = this.nextRandom;
        brick.color = this.getColors()[rnd].copy();
        brick.blocks = brfrm[rnd].concat();
        brick.index = rnd;

        brick.moving = true;

        this.logEvent({ name: "newBrick", blocks: brick.blocks });

        this.setNextRandom();

        if (pos === -1) {
            this.bricks.push(brick);
        } else {
            this.bricks[pos] = brick;
        }

        if (!this.placeBrick(brick)) return;

        this._eventController.trigger("current-brick-change", null);
    }

    /** Puts the brick at the top. Without room for it the game is lost. */
    private placeBrick(brick: Brick) {
        this.resetTiming();
        const placed = brick.resetPosition();
        this.PENDINGUPDATE = true;
        if (!placed) this.loseView();
        return placed;
    }

    logEvent(logObj) {
        if (this.setup.logger === true) {
            const gameGuid = this._gameGuid;
            const time = new Date().getTime();
            const obj = {
                action: "log",
                time,
                data: Object.assign({ gameGuid }, logObj),
            };
            this.addLogEntry(obj);
        }
    }

    addLogEntry(entry) {
        this._logEntries.push(entry);
    }

    holdingShift() {
        if (this.canUseHolding) {
            const held = this._HOLDING;
            const brick = this.getMovingBrick();
            const index = brick.findMe();
            brick.resetRotation();
            this._HOLDING = brick;
            this.HOLDINGCOUNT++;
            this.runEvent("fx", null, "sound", "gamehold");
            if (held == null) {
                this.addNewBrick(index);
            } else {
                this.bricks[index] = held;
                this.placeBrick(held);
            }
            this.PENDINGUPDATE = true;
        }
    }

    getMovingBrick() {
        for (const i in this.bricks) {
            if (this.bricks[i].moving) {
                return this.bricks[i];
            }
        }
    }

    clone() {
        return new TetrisGame();
    }

    action_smashdown() {
        this.input.smashDown();
    }

    action_moveleft() {
        this.input.left();
    }

    action_rotate() {
        this.input.rotate();
    }

    action_moveright() {
        this.input.right();
    }

    action_movedown() {
        this.input.down();
    }

    get ghostDrawing() {
        return this._SETTING_GHOST;
    }

    set ghostDrawing(v) {
        this._SETTING_GHOST = v;
    }

    get brickforms() {
        return this._brickforms;
    }

    set brickforms(val) {
        this._brickforms = val;
    }

    get HOLDING() {
        return this._HOLDING;
    }

    get HOLDINGCOUNT() {
        return this._HOLDINGCOUNT;
    }

    set HOLDINGCOUNT(v) {
        this._HOLDINGCOUNT = v;
    }

    get PENDINGUPDATE() {
        return this._PENDINGUPDATE;
    }

    set PENDINGUPDATE(v) {
        this._PENDINGUPDATE = v;
    }

    /** The next bricks, as positions in brickforms, with the first one first */
    get upcoming(): readonly number[] {
        return this._upcoming;
    }

    get nextRandom() {
        return this._upcoming[0];
    }

    set nextRandom(v) {
        this._upcoming[0] = v;
    }

    setNextRandom() {
        this._upcoming.shift();
        const count = this._nextRandomGenerator.lookAhead ?? 1;
        while (this._upcoming.length < count) this._upcoming.push(this.chooseNextBrick());
    }

    private chooseNextBrick(): number {
        const { sequence } = this.setup;
        if (!Array.isArray(sequence)) return this._nextRandomGenerator.nextBrick(this);
        this._currentSequence = (this._currentSequence + 1) % sequence.length;
        return sequence[this._currentSequence];
    }

    get running() {
        return this._RUNNING;
    }

    get width() {
        return this._width;
    }

    get height() {
        return this._height;
    }

    get bricks(): Brick[] {
        return this._bricks;
    }

    set bricks(v: "" | unknown) {
        if (v == "" && typeof [] == "object") {
            this.score = 0;
            this.HOLDINGCOUNT = 0;
            this._HOLDING = null;
            this._bricks = [];
        }
    }

    checkXY(x, y) {
        const bricks = this.bricks;
        for (const brick of bricks) {
            for (let j = 0, blo_len = brick.blocks.length; j < blo_len; j++) {
                for (let k = 0, brl_len = brick.blocks[j].length; k < brl_len; k++) {
                    if (brick.blocks[j][k] === true) {
                        const cond1 = x == brick.x + ~~k;
                        const cond2 = y == brick.y + ~~j;
                        const cond3 = brick.moving == false;
                        if (cond1 && cond2 && cond3) {
                            return true;
                        }
                    }
                }
            }
        }
        return false;
    }

    get setup() {
        return this._setup;
    }

    moveTowards(x: number, r: null | number = null) {
        console.debug("moving to", x, r);
        const movingBrick = this.getMovingBrick();

        if (typeof r === "number") {
            if (r != this.getMovingBrick().rotation) {
                console.debug("rotating from " + this.getMovingBrick().rotation + " to " + r);
                this.action_rotate();
                return;
            }
        }

        if (movingBrick.x > x) {
            console.debug("left");
            this.action_moveleft();
        } else if (movingBrick.x < x) {
            console.debug("right");
            this.action_moveright();
        } else {
            console.debug("down");
            this.action_smashdown();
        }
    }

    addEvent(name, handler) {
        this._eventController.on(name, handler);
    }

    runEvent(name, _this, ...args) {
        // eslint-disable-next-line prefer-spread
        this._eventController.trigger.apply(this._eventController, [name, _this].concat(args));
    }

    restart() {
        this._bricks = [];
        this.clearingRows = [];
        this._HOLDING = null;
        this.HOLDINGCOUNT = 0;
        this._lines = 0;
        this.score = 0;
        this.paused = false;
        this._RUNNING = true;
        this.addNewBrick();
        this.PENDINGUPDATE = true;
    }

    loseView() {
        this.runEvent("fx", null, "sound", "gamelose");
        this._RUNNING = false;
        this._eventController.trigger("lose", null);
        if (this.setup.simulator === true) {
            setTimeout(() => this.runEvent("restart", null), 2000);
        }
    }
}
