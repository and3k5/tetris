import type { CanvasSizes } from "./engine/WebGraphicEngine";

export const BOARD_COLUMNS = 10;
export const BOARD_ROWS = 20;
const MAX_BLOCK_SIZE = 40;

/** The largest block, in css pixels, that fits the board and is a whole number of real pixels. */
export function fitBlockSize(width: number, height: number, pixelRatio: number) {
    const size = Math.min(width / BOARD_COLUMNS, height / BOARD_ROWS, MAX_BLOCK_SIZE);
    return Math.max(1, Math.floor(size * pixelRatio)) / pixelRatio;
}

/** Keeps the board as large as its stage allows, and the canvases as sharp as the screen allows. */
export class BoardLayout {
    blockSize = 1;
    private _sent = "";

    constructor(
        private _root: HTMLElement,
        private _stage: HTMLElement,
        private _board: HTMLElement,
        private _holding: HTMLElement,
        private _next: HTMLElement,
        private _onResize: (sizes: CanvasSizes) => void,
    ) {
        const observer = new ResizeObserver(() => this.update());
        observer.observe(this._root);
        observer.observe(this._stage);
        observer.observe(this._holding);
        observer.observe(this._next);
        // the pixel ratio changes on zoom, or when the window moves to another screen
        window.addEventListener("resize", () => this.update());
        this.update();
    }

    update() {
        const pixelRatio = window.devicePixelRatio || 1;
        const style = getComputedStyle(this._root);
        // the stage is as wide as the board, so the room for it is found from the root
        const width =
            this._root.clientWidth -
            parseFloat(style.paddingLeft) -
            parseFloat(style.paddingRight) -
            2 * (parseFloat(style.getPropertyValue("--side")) || 0);

        this.blockSize = fitBlockSize(width, this._stage.clientHeight, pixelRatio);
        this._board.style.width = `${this.blockSize * BOARD_COLUMNS}px`;
        this._board.style.height = `${this.blockSize * BOARD_ROWS}px`;

        const brickSize = Math.round(this.blockSize * pixelRatio);
        const previewSize = Math.max(1, Math.round(this._holding.clientWidth * pixelRatio));
        const nextVertical = this._next.clientHeight > this._next.clientWidth;
        const key = `${brickSize}/${previewSize}/${nextVertical}`;
        if (key === this._sent) return;
        this._sent = key;
        this._onResize({ brickSize, previewSize, nextVertical });
    }
}
