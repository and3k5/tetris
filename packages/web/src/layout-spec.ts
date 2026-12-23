import { fitBlockSize } from "./layout";

describe("fitBlockSize", () => {
    it("is limited by the height or the width, whichever is smallest", () => {
        expect(fitBlockSize(1000, 480, 1)).toBe(24);
        expect(fitBlockSize(200, 1000, 1)).toBe(20);
    });

    it("is a whole number of real pixels", () => {
        const size = fitBlockSize(374, 487, 2.625);
        expect(Math.abs(size * 2.625 - Math.round(size * 2.625))).toBeLessThan(1e-9);
        expect(size * 20).toBeLessThanOrEqual(487);
    });

    it("never disappears", () => {
        expect(fitBlockSize(0, 0, 2)).toBeGreaterThan(0);
    });
});
