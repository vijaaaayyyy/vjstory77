import { paperState, streamPoint } from "./binary-stream";
describe("connected binary stream", () => {
	test("wavy path reaches both corners and crosses the center", () => {
		expect(streamPoint(.5, 1200, 800)).toEqual({ x: 0, y: 0 });
		expect(streamPoint(0, 1200, 800).x).toBeLessThan(-600);
		expect(streamPoint(0, 1200, 800).y).toBeLessThan(-400);
		expect(streamPoint(1, 1200, 800).x).toBeGreaterThan(600);
		expect(streamPoint(1, 1200, 800).y).toBeGreaterThan(400);
		expect(streamPoint(.375, 1200, 800).y).not.toBeCloseTo(-.125 * 800 * 1.06);
	});
	test("each paper rolls out then reads then rolls away", () => {
		expect(paperState(.01)).toMatchObject({ visible:true, curl:1, typing:0 });
		expect(paperState(.35).curl).toBeCloseTo(0);
		expect(paperState(.47).typing).toBeGreaterThan(0);
		expect(paperState(.47).typing).toBeLessThan(1);
		for (const t of [.68, .78, .84]) expect(paperState(t)).toMatchObject({ visible:true, curl:0, typing:1,scale:1 });
		expect(paperState(.94).curl).toBeGreaterThan(0);
		expect(paperState(1).visible).toBe(false);
		expect(paperState(0).visible).toBe(false);
	});
});
