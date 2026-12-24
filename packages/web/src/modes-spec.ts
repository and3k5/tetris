import { describeModes, getModes, upgradeUrl, withModes } from "./modes";

describe("game modes", () => {
    it("are kept in the address", () => {
        const url = new URL("https://example.com/tetris/?view=lite&setup=long");
        const modes = getModes(url);
        expect(modes.setup).toBe("long");

        const changed = withModes(url, { ...modes, setup: "", next: "ez" });
        expect(changed.href).toBe("https://example.com/tetris/?view=lite&next=ez");
        expect(getModes(changed)).toEqual({
            setup: "",
            next: "ez",
            simulate: "",
            speed: "",
            smart: "",
            clickTick: "",
        });
    });

    it("only keep the speed and smartness for auto play", () => {
        const url = new URL("https://example.com/?simulate=1&speed=slow&smart=genius");
        const modes = getModes(url);
        expect(withModes(url, modes).href).toBe(url.href);
        expect(withModes(url, { ...modes, simulate: "" }).href).toBe("https://example.com/");
    });

    it("still know the old address for fast auto play", () => {
        const upgrade = (query: string) =>
            upgradeUrl(new URL(`https://example.com/${query}`)).search;
        expect(upgrade("?simulate=2")).toBe("?simulate=1&speed=fast");
        expect(upgrade("?simulate=1")).toBe("?simulate=1");
    });

    it("have a description, except for the normal game", () => {
        const describe = (query: string) =>
            describeModes(getModes(new URL(`https://example.com/${query}`)));
        expect(describe("")).toBe("");
        expect(describe("?setup=ez&simulate=1")).toBe("Bricks: Only squares · Auto play: On");
        expect(describe("?simulate=1&speed=fast&smart=genius&next=rude")).toBe(
            "Next bricks: Rude · Auto play: On · Speed: Fast · Smartness: Genius",
        );
        expect(describe("?speed=fast&clickTick=1")).toBe("Step by step");
    });
});
