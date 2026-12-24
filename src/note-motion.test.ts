import { notePhase, noteProgress } from "./note-motion";

describe("note scroll mapping", () => {
	test("starts the first curl and holds the final note readable", () => {
		expect(notePhase(0, 6)).toBeCloseTo(0);
		expect(notePhase(1, 6)).toBeCloseTo(5.84);
	});
	test("navigation lands in each note's readable interval", () => {
		for (let i = 0; i < 6; i++) {
			expect(notePhase(noteProgress(i, 6), 6)).toBeCloseTo(i + 0.68);
		}
	});
	test("clamps offscreen scroll positions", () => {
		expect(notePhase(-1, 6)).toEqual(notePhase(0, 6));
		expect(notePhase(2, 6)).toEqual(notePhase(1, 6));
	});
});
