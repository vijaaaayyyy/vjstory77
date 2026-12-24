import * as THREE from "three";
import Page from "./page";

describe("page spine mesh", () => {
	it("keeps every adjacent mesh column distinct through a page turn", () => {
		const canvasMock = jest.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
		try {
			const loader = new THREE.TextureLoader();
			jest.spyOn(loader, "load").mockImplementation(() => new THREE.Texture());
			const page = new Page({
				width: 600, height: 850, thickness: 2, rootThickness: 4,
				edgeColor: 0xffffff, textureUrls: { front: "front", back: "back" },
				textureLoader: loader, isFrontCover: false,
			});
			page.setElevation(45, 45);
			for (const t of [-1, -.65, -.1, 0, .1, .65, 1]) {
				page.setTurnProgress(t);
				page.turnProgressLag = t;
				page.update(1 / 60);
				const pos = page.mesh.geometry.attributes.position;
				const segments = (page.mesh.geometry as THREE.BoxGeometry).parameters.depthSegments;
				for (let i = 0; i < segments; i++) {
					const distance = Math.hypot(pos.getX(i + 1) - pos.getX(i), pos.getZ(i + 1) - pos.getZ(i));
					expect(Number.isFinite(distance)).toBe(true);
					expect(distance).toBeGreaterThan(.001);
				}
			}
		} finally {
			canvasMock.mockRestore();
		}
	});
});
