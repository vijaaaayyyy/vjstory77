import { landingTurnRadians } from "./landing-motion";

describe("homepage spin", () => {
	it("starts in the normal pose and finishes a complete revolution", () => {
		expect(landingTurnRadians(0)).toBe(0);
		expect(landingTurnRadians(0.425)).toBeCloseTo(Math.PI);
		expect(landingTurnRadians(0.85)).toBeCloseTo(Math.PI * 2);
		expect(landingTurnRadians(1)).toBeCloseTo(Math.PI * 2);
	});
	it("does not overshoot or reverse direction while scrolling down", () => {
		let previous = 0;
		for (let i = -1; i <= 101; i++) {
			const angle = landingTurnRadians(i / 100);
			expect(angle).toBeGreaterThanOrEqual(previous);
			expect(angle).toBeLessThanOrEqual(Math.PI * 2);
			previous = angle;
		}
	});
	it("disables rotation for the reader or reduced motion", () => {
		expect(landingTurnRadians(0.4, true)).toBe(0);
	});
});
