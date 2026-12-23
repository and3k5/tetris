import { describeModes, getModes, withModes } from "./modes";

describe("game modes", () => {
    it("are kept in the address", () => {
        const url = new URL("https://example.com/tetris/?view=lite&setup=long");
        const modes = getModes(url);
        expect(modes.setup).toBe("long");

        const changed = withModes(url, { ...modes, setup: "", next: "ez" });
        expect(changed.href).toBe("https://example.com/tetris/?view=lite&next=ez");
        expect(getModes(changed)).toEqual({ setup: "", next: "ez", simulate: "", clickTick: "" });
    });

    it("have a description, except for the normal game", () => {
        const describe = (query: string) =>
            describeModes(getModes(new URL(`https://example.com/${query}`)));
        expect(describe("")).toBe("");
        expect(describe("?setup=ez&simulate=1")).toBe("Only squares · Auto play");
        expect(describe("?simulate=2&next=ez")).toBe("Fast auto play · Helpful bricks");
    });
});
