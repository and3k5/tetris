import gamelose from "./gamelose";
import gamebump from "./gamebump";
import gamerow from "./gamerow";
import gamemove from "./gamemove";
import gamerotate from "./gamerotate";
import gamehold from "./gamehold";
import gamefourrows from "./gamefourrows";
import menumusic from "./menumusic";

export default [
    {
        name: "gamelose",
        buffer: gamelose,
    },
    {
        name: "gamebump",
        buffer: gamebump,
    },
    {
        name: "gamerow",
        buffer: gamerow,
    },
    {
        name: "gamemove",
        buffer: gamemove,
    },
    {
        name: "gamerotate",
        buffer: gamerotate,
    },
    {
        name: "gamehold",
        buffer: gamehold,
    },
    {
        name: "gamefourrows",
        buffer: gamefourrows,
    },
    {
        name: "menumusic",
        buffer: menumusic,
    },
];
