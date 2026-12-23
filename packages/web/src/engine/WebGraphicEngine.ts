import { Blocks } from "@tetris/core/brick/brick";
import { EngineBase } from "@tetris/core/game/engine";
import { Color } from "@tetris/core/utils/color";
import { drawGrid } from "./style/graphics-grid";

/** Hold and next have room for this many blocks: the longest brick with some space around it */
const PREVIEW_BLOCKS = 4.8;
/** Size of the second and third next brick, compared to the first */
export const SMALL_PREVIEW = 0.6;

export interface CanvasSizes {
    brickSize: number;
    /** Width and height of the hold box, and of the first brick in the next box */
    previewSize: number;
    /** Whether the next bricks are below each other, instead of small ones beside the first */
    nextVertical: boolean;
}

function forEachBlock(blocks: Blocks, callback: (x: number, y: number) => void) {
    blocks.forEach((row, y) => row.forEach((block, x) => block && callback(x, y)));
}

export class WebGraphicEngine extends EngineBase {
    // sizes are in canvas pixels, and are set from the page by resize()
    private _brickSize = 30;

    private _previewSize = 60;

    private _nextVertical = false;

    private _gameCtx;
    private _holdingCtx;
    private _nextCtx;

    get brickSize() {
        return this._brickSize;
    }

    set brickSize(v) {
        this._brickSize = v;
    }

    resize({ brickSize, previewSize, nextVertical }: CanvasSizes) {
        this._brickSize = brickSize;
        this._previewSize = previewSize;
        this._nextVertical = nextVertical;
        this.game.PENDINGUPDATE = true;
    }

    get gameCtx() {
        return this._gameCtx;
    }

    constructor({
        gameOffscreenCanvas,
        holdingOffscreenCanvas,
        nextOffscreenCanvas,
    }: {
        gameOffscreenCanvas: OffscreenCanvas;
        holdingOffscreenCanvas: OffscreenCanvas;
        nextOffscreenCanvas: OffscreenCanvas;
    }) {
        super();

        this._gameCtx = gameOffscreenCanvas.getContext("2d");
        this._holdingCtx = holdingOffscreenCanvas.getContext("2d");
        this._nextCtx = nextOffscreenCanvas.getContext("2d");
    }

    initializeInput() {
        postMessage({ type: "init-input" });
    }

    clear() {
        this.clearCanvas(this._gameCtx, this.canvasWidth, this.canvasHeight);
    }

    drawBoard() {
        const ctx = this._gameCtx;
        const { game, brickSize } = this;
        this.clear();
        drawGrid(ctx, game.gridColor, brickSize, brickSize, game.width, game.height);

        for (const brick of game.bricks) {
            if (game.ghostDrawing && brick.moving && game.running) {
                const y = brick.getLowestPosition();
                forEachBlock(brick.blocks, (bx, by) =>
                    this.drawGhostSquare(ctx, brick.x + bx, y + by, brick.color),
                );
            }
            this.drawBrickForm(ctx, brick.blocks, brick.x, brick.y, brick.color);
        }

        // filled lines light up, and then fade out
        if (game.clearingRows.length > 0) {
            const progress = game.clearProgress;
            for (const y of game.clearingRows) {
                ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(1, progress * 4)})`;
                ctx.fillRect(0, y * brickSize, this.canvasWidth, brickSize);
                ctx.fillStyle = `rgba(23, 23, 28, ${Math.max(0, progress * 2 - 1)})`;
                ctx.fillRect(0, y * brickSize, this.canvasWidth, brickSize);
            }
        }
    }

    drawHolding() {
        const size = this._previewSize;
        const { holding } = this.game;
        this.clearCanvas(this._holdingCtx, size, size);
        if (holding == null) return;
        // it can be used once for each brick
        this._holdingCtx.globalAlpha = this.game.canUseHolding ? 1 : 0.3;
        this.drawPreview(this._holdingCtx, holding.blocks, holding.color, 0, 0, size, size);
    }

    drawNext() {
        const size = this._previewSize;
        const small = Math.round(size * SMALL_PREVIEW);
        const ctx = this._nextCtx;
        const vertical = this._nextVertical;
        this.clearCanvas(ctx, vertical ? size : size + small, vertical ? size + 2 * small : size);

        this.game.upcoming.forEach((index, i) => {
            const blocks = this.game.brickforms[index] as Blocks;
            const color = this.game.colors[index];
            if (i === 0) this.drawPreview(ctx, blocks, color, 0, 0, size, size);
            else if (vertical)
                this.drawPreview(ctx, blocks, color, 0, size + (i - 1) * small, size, small);
            else {
                const half = size / 2;
                this.drawPreview(ctx, blocks, color, size, (i - 1) * half, small, half);
            }
        });
    }

    /** Draws a brick in the middle of the given area */
    drawPreview(
        ctx: OffscreenCanvasRenderingContext2D,
        blocks: Blocks,
        color: Color,
        left: number,
        top: number,
        width: number,
        height: number,
    ) {
        const xs: number[] = [];
        const ys: number[] = [];
        forEachBlock(blocks, (x, y) => {
            xs.push(x);
            ys.push(y);
        });
        const size = Math.max(1, Math.floor(Math.min(width, height) / PREVIEW_BLOCKS));
        const offset = (values: number[], start: number, length: number) =>
            Math.round(
                start + (length - (Math.max(...values) + Math.min(...values) + 1) * size) / 2,
            );
        const x0 = offset(xs, left, width);
        const y0 = offset(ys, top, height);
        forEachBlock(blocks, (x, y) =>
            this.drawBlock(ctx, x0 + x * size, y0 + y * size, size, color),
        );
    }

    drawBrickForm(
        ctx: OffscreenCanvasRenderingContext2D,
        blocks: Blocks,
        x: number,
        y: number,
        color: Color,
    ) {
        forEachBlock(blocks, (bx, by) => this.drawSquare(ctx, x + bx, y + by, color));
    }

    drawSquare(
        ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D,
        bx: number,
        by: number,
        color: Color,
    ) {
        this.drawBlock(ctx, bx * this.brickSize, by * this.brickSize, this.brickSize, color);
    }

    drawBlock(
        ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D,
        x: number,
        y: number,
        size: number,
        color: Color,
    ) {
        const gap = Math.max(0.5, size / 28);
        const inner = size - 2 * gap;
        ctx.fillStyle = color.toRGBAString();
        ctx.beginPath();
        ctx.roundRect(x + gap, y + gap, inner, inner, size / 7);
        ctx.fill();
        // light from above
        ctx.fillStyle = "rgba(255, 255, 255, 0.4)";
        ctx.fillRect(x + size * 0.14, y + size * 0.11, size * 0.72, size * 0.12);
        ctx.fillStyle = "rgba(0, 0, 0, 0.2)";
        ctx.fillRect(x + size * 0.14, y + size * 0.8, size * 0.72, size * 0.1);
    }

    /** Shows where the brick will land */
    drawGhostSquare(ctx: OffscreenCanvasRenderingContext2D, bx: number, by: number, color: Color) {
        const size = this.brickSize;
        const line = Math.max(1, size / 12);
        const gap = line / 2 + size / 14;
        ctx.beginPath();
        ctx.roundRect(bx * size + gap, by * size + gap, size - 2 * gap, size - 2 * gap, size / 8);
        ctx.fillStyle = color.alpha(0.14).toRGBAString();
        ctx.fill();
        ctx.lineWidth = line;
        ctx.strokeStyle = color.toRGBAString();
        ctx.stroke();
    }

    clearCanvas(ctx, w, h) {
        ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
        ctx.canvas.width = w;
        ctx.canvas.height = h;
    }

    get canvasWidth() {
        return this.brickSize * this.game.width;
    }

    get canvasHeight() {
        return this.brickSize * this.game.height;
    }

    initRender() {
        this.render(true, true);
        this.game.addEvent("update-score", (score) => {
            const { lines, level } = this.game;
            postMessage({ type: "update-score", score, lines, level });
        });
    }

    render(force = false, loop = false) {
        // CTX GRAPHICS
        const game = this.game;
        if (force === true || game.PENDINGUPDATE) {
            game.PENDINGUPDATE = false;
            this.drawBoard();
            this.drawHolding();
            this.drawNext();
        }
        if (loop === true) {
            requestAnimationFrame(() => this.render(false, loop));
        }
    }
}
