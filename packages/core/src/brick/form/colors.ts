import { Color } from "../../utils/color";
import { Blocks } from "../brick";

// the shapes as they first appear, row by row
const COLORS = {
    "010/010/011": new Color(242, 140, 40, 1),
    "010/010/110": new Color(68, 120, 240, 1),
    "011/110/000": new Color(76, 197, 82, 1),
    "110/011/000": new Color(236, 74, 74, 1),
    "010/111/000": new Color(171, 99, 230, 1),
    "11/11": new Color(246, 201, 39, 1),
    "0100/0100/0100/0100": new Color(53, 201, 232, 1),
};

/** The color a brick has in most versions of the game. Other shapes get one by their number. */
export function getBrickColor(blocks: Blocks, index: number): Color {
    const key = blocks.map((row) => row.map((block) => (block ? 1 : 0)).join("")).join("/");
    const all = Object.values(COLORS);
    return COLORS[key] ?? all[index % all.length];
}
