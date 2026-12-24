import { TetrisGame } from "../game";
import { EngineBase } from "../engine";
import { EasyNextBrick, RudeNextBrick } from "../logic/next-brick";
import { defaultGame, easyGame, easyGame2, ITetrisSetup, longPieceGame, shitGame } from "../setup";

export class Options {
    setup: string | null = null;
    next: string | null = null;
    simulate: boolean | null = null;
    speed?: string | null = null;
    smart?: string | null = null;
    clickTick?: boolean = null;
    view? = null;
    sound?: null | "off" = null;
    constructor() {}
}

export function init(options: Options, engine: EngineBase) {
    let setup: ITetrisSetup;

    switch (options.setup) {
        case "ez":
            setup = easyGame();
            break;
        case "ez2":
            setup = easyGame2();
            break;
        case "long":
            setup = longPieceGame();
            break;
        case "shit":
            setup = shitGame();
            break;
        default:
            setup = defaultGame();
            break;
    }

    switch (options.next) {
        case "ez":
            setup.nextBrick = new EasyNextBrick();
            break;
        case "rude":
            setup.nextBrick = new RudeNextBrick();
            break;
        default:
            break;
    }

    if (options.simulate === true) {
        setup.simulator = true;
        setup.simulateSpeed = options.speed;
        setup.simulateSmartness = options.smart;
    }

    if (options.clickTick === true) setup.clickTick = true;

    const tetrisgame = new TetrisGame(setup, null, engine);

    tetrisgame.init();

    return tetrisgame;
}
