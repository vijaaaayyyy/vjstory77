import * as THREE from "three";
import {
	approach,
	cosineInterpolate,
	vectorToRadians,
	lerp,
	clamp,
} from "./util";

/** Pages from this number onward are blank cream/white paper (no content). */
export const BLANK_PAGE_FROM = 15;

// Effective artwork for pages that override the original texture. Load these
// directly through the shared Three.js manager instead of untracked Image objects.
const PAGE_ART: Record<number, string> = {
	3: "/img/pages/contents-clean.png",
	4: "/img/pages/gjj-page-4.png",
	5: "https://cdn.builder.io/api/v1/image/assets%2F642fe6953ac445aa94caa185de9acd75%2F9d3cf29183cc43fc9adbda149c0942bc?format=webp&width=800&height=1200",
	6: "https://cdn.builder.io/api/v1/image/assets%2F642fe6953ac445aa94caa185de9acd75%2F27179800f25e48bcb0940ef442613938?format=webp&width=800&height=1200",
	7: "https://cdn.builder.io/api/v1/image/assets%2F642fe6953ac445aa94caa185de9acd75%2F98e0e4a6976c4fa5874d466a9d542d6f?format=webp&width=800&height=1200",
	8: "https://cdn.builder.io/api/v1/image/assets%2F642fe6953ac445aa94caa185de9acd75%2F3958a2342bbe44159b3899471fc500b7?format=webp&width=800&height=1200",
	9: "/img/pages/gh-page-9.png",
	10: "/img/pages/erty-page-10.png",
	11: "/img/pages/sdfg-spread-left.png",
	12: "/img/pages/sdfg-spread-right.png",
	13: "/img/pages/gv-spread-left.png",
	14: "/img/pages/gv-spread-right.png",
};

export default class Page {
	public textureUrls;
	public width: number;
	public height: number;
	public thickness: number;
	public rootThickness: number;
	public elevationLeft = 0;
	public elevationRight = 0;
	public baseElevation = 30;
	public isCover = false;
	public edgeColor = 0xffffff;

	public mesh: THREE.Mesh;
	public pivot: THREE.Group;

	public turnProgress: number = 0;
	public turnProgressLag: number = 0;
	private xSegments = 1;
	private ySegments = 1;
	private zSegments = 20;
	private vertexRelCoords: THREE.Vector3[] = [];
	private vertexSampleIndices: number[] = [];
	public bendingEnabled: boolean = true;
	private textureLoader: THREE.TextureLoader;
	private isFrontCover: boolean;
	private frontPageNumber: number | null;
	private backPageNumber: number | null;
	private hasTurnProgressUpdated = false;
	private static paperTexture: THREE.CanvasTexture | null = null;
	private static blankPageTexture: THREE.CanvasTexture | null = null;

	/** Warm cream-white blank paper for pages 15 onward — no printed content. */
	private getBlankPageTexture() {
		if (Page.blankPageTexture) return Page.blankPageTexture;

		const canvas = document.createElement("canvas");
		canvas.width = 768;
		canvas.height = 1080;
		const ctx = canvas.getContext("2d");
		if (ctx) {
			ctx.fillStyle = "#faf5e9";
			ctx.fillRect(0, 0, canvas.width, canvas.height);

			// Very light paper grain so the blank sheets still read as paper.
			for (let i = 0; i < 900; i++) {
				const x = Math.random() * canvas.width;
				const y = Math.random() * canvas.height;
				ctx.fillStyle =
					Math.random() > 0.5
						? "rgba(170, 145, 110, 0.035)"
						: "rgba(255, 255, 255, 0.06)";
				ctx.fillRect(x, y, 1 + Math.random() * 3, 1);
			}
		}

		const texture = new THREE.CanvasTexture(canvas);
		texture.colorSpace = THREE.SRGBColorSpace;
		texture.minFilter = THREE.LinearFilter;
		texture.generateMipmaps = false;
		Page.blankPageTexture = texture;
		return texture;
	}

	private getPaperTexture() {
		if (Page.paperTexture) return Page.paperTexture;

		const canvas = document.createElement("canvas");
		canvas.width = 256;
		canvas.height = 256;
		const ctx = canvas.getContext("2d");
		if (ctx) {
			ctx.fillStyle = "#ffffff";
			ctx.fillRect(0, 0, 256, 256);

			const image = ctx.getImageData(0, 0, 256, 256);
			for (let i = 0; i < image.data.length; i += 4) {
				const shade = 232 + Math.random() * 23;
				image.data[i] = shade;
				image.data[i + 1] = shade;
				image.data[i + 2] = shade;
			}
			ctx.putImageData(image, 0, 0);

			ctx.strokeStyle = "rgba(120, 95, 60, 0.05)";
			ctx.lineWidth = 1;
			for (let i = 0; i < 160; i++) {
				const x = Math.random() * 256;
				const y = Math.random() * 256;
				ctx.beginPath();
				ctx.moveTo(x, y);
				ctx.lineTo(
					x + Math.random() * 24 - 12,
					y + Math.random() * 3 - 1.5,
				);
				ctx.stroke();
			}
		}

		const texture = new THREE.CanvasTexture(canvas);
		texture.colorSpace = THREE.SRGBColorSpace;
		texture.wrapS = THREE.RepeatWrapping;
		texture.wrapT = THREE.RepeatWrapping;
		texture.repeat.set(1, 4);
		Page.paperTexture = texture;
		return texture;
	}

	private decoratePageTexture(
		texture: THREE.Texture,
		pageNumber: number | null,
		isBack: boolean,
	) {
		const image = texture.image as
			| HTMLImageElement
			| HTMLCanvasElement
			| undefined;
		if (!image || !image.width || !image.height) return;

		const canvas = document.createElement("canvas");
		// Keep the physical page aspect for replaced faces, without loading a
		// second, unused original image just to read its dimensions.
		const artworkOverride = pageNumber !== null && PAGE_ART[pageNumber];
		canvas.width = artworkOverride ? Math.round(this.width) : image.width;
		canvas.height = artworkOverride ? Math.round(this.height) : image.height;
		const ctx = canvas.getContext("2d");
		if (!ctx) return;

		if (artworkOverride || pageNumber === 1 || pageNumber === 2) {
			ctx.fillStyle = "#ffffff";
			ctx.fillRect(0, 0, canvas.width, canvas.height);
			const scale = Math.max(canvas.width / image.width, canvas.height / image.height);
			const dw = image.width * scale;
			const dh = image.height * scale;
			ctx.drawImage(image, (canvas.width - dw) / 2, (canvas.height - dh) / 2, dw, dh);
		} else {
			ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
		}

		const w = canvas.width;
		const h = canvas.height;
		// Keep the original corner cutout behavior. The previous rounded-rect
		// clip made the turned page edge read as square in this WebGL setup.
		const radius = clamp(Math.min(w, h) * 0.03, 24, 42);
		const edgeX = isBack ? 0 : w;
		const insetX = isBack ? radius : w - radius;
		ctx.globalCompositeOperation = "destination-out";
		ctx.beginPath();
		ctx.moveTo(insetX, 0);
		ctx.lineTo(edgeX, 0);
		ctx.lineTo(edgeX, radius);
		ctx.quadraticCurveTo(edgeX, 0, insetX, 0);
		ctx.closePath();
		ctx.fill();

		ctx.beginPath();
		ctx.moveTo(edgeX, h - radius);
		ctx.lineTo(edgeX, h);
		ctx.lineTo(insetX, h);
		ctx.quadraticCurveTo(edgeX, h, edgeX, h - radius);
		ctx.closePath();
		ctx.fill();
		ctx.globalCompositeOperation = "source-over";

		if (pageNumber !== null && pageNumber !== 3 && pageNumber !== 4 && pageNumber !== 5 && pageNumber !== 6 && pageNumber !== 7 && pageNumber !== 8 && pageNumber !== 9 && pageNumber !== 10 && pageNumber !== 11 && pageNumber !== 12) {
			const fontSize = Math.max(18, Math.round(h * 0.026));
			ctx.font = `600 ${fontSize}px Arial, sans-serif`;
			ctx.textAlign = "right";
			ctx.textBaseline = "bottom";
			const x = w - radius * 1.8;
			const y = h - radius * 1.3;
			const label = String(pageNumber);

			ctx.lineWidth = Math.max(2, fontSize * 0.12);
			ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
			ctx.strokeText(label, x, y);
			ctx.fillStyle = "rgba(20, 20, 20, 0.8)";
			ctx.fillText(label, x, y);
		}

		texture.image = canvas;
		texture.needsUpdate = true;
	}

	constructor(pageParams: PageParams) {
		this.textureUrls = pageParams.textureUrls;
		this.width = pageParams.width;
		this.height = pageParams.height;
		this.thickness = pageParams.thickness || 2;
		this.rootThickness = pageParams.rootThickness || 4;
		this.isCover = !!pageParams.isCover;
		this.edgeColor = pageParams.edgeColor || 0xffffff;
		this.textureLoader = pageParams.textureLoader;
		this.isFrontCover = pageParams.isFrontCover;
		this.frontPageNumber = pageParams.frontPageNumber ?? null;
		this.backPageNumber = pageParams.backPageNumber ?? null;

		if (this.isCover) {
			this.zSegments = 1;
		}

		// Load front and back textures
		const _texture = (url: string, pageNumber?: number | null, isBack = false) => {
			const isPageFace = typeof pageNumber !== "undefined";
			// From page 15 onward, skip loading any artwork and show blank
			// cream-white paper only (outside of the back cover stays intact).
			if (
				pageNumber != null &&
				pageNumber >= BLANK_PAGE_FROM &&
				!(this.isCover && isBack)
			) {
				return {
					map: this.getBlankPageTexture(),
					vertexColors: !this.isCover,
					alphaTest: 0,
					transparent: false,
				};
			}
			const effectiveUrl = pageNumber != null ? PAGE_ART[pageNumber] || url : url;
			const texture = this.textureLoader.load(effectiveUrl, loaded =>
				isPageFace
					? this.decoratePageTexture(loaded, pageNumber ?? null, isBack)
					: undefined,
				undefined,
				() => {
					const canvas = document.createElement("canvas");
					canvas.width = isPageFace ? 384 : 8;
					canvas.height = isPageFace ? 540 : 8;
					const ctx = canvas.getContext("2d");
					if (ctx) {
						ctx.fillStyle = isPageFace ? "#fbf6ec" : "#a88e70";
						ctx.fillRect(0, 0, canvas.width, canvas.height);
						if (isPageFace) {
							ctx.fillStyle = "#645b51";
							ctx.font = "16px sans-serif";
							ctx.textAlign = "center";
							ctx.fillText("Page image unavailable", canvas.width / 2, canvas.height / 2);
						}
					}
					texture.image = canvas;
					texture.needsUpdate = true;
				},
			);
			texture.colorSpace = THREE.SRGBColorSpace;
			texture.minFilter = THREE.LinearFilter;
			texture.generateMipmaps = false;
			// texture.anisotropy = 16;
			return {
				map: texture,
				vertexColors: !this.isCover,
				alphaTest: isPageFace ? 0.02 : 0,
				transparent: isPageFace,
			};
		};
		const _color = (hex: number) => ({
			color: new THREE.Color(hex),
			map: this.isCover ? undefined : this.getPaperTexture(),
		});

		const textures: Record<
			string,
			{ map?: THREE.Texture; color?: THREE.Color; alphaTest?: number }
		> = {
			front: _texture(this.textureUrls.front, this.frontPageNumber),
			back: _texture(this.textureUrls.back, this.backPageNumber, true),
			edgeTop: _color(this.edgeColor),
			edgeBottom: _color(this.edgeColor),
			edgeLeft: _color(this.edgeColor),
			edgeRight: _color(this.edgeColor),
		};

		if (this.textureUrls.edgeTB) {
			textures.edgeTop = _texture(this.textureUrls.edgeTB);
			textures.edgeBottom = _texture(this.textureUrls.edgeTB);
		}
		if (this.textureUrls.edgeLR) {
			textures.edgeLeft = _texture(this.textureUrls.edgeLR);
			textures.edgeRight = _texture(this.textureUrls.edgeLR);
		}

		const materials = [
			new THREE.MeshStandardMaterial(textures.back),
			new THREE.MeshStandardMaterial(textures.front),
			new THREE.MeshStandardMaterial(textures.edgeTop),
			new THREE.MeshStandardMaterial(textures.edgeBottom),
			new THREE.MeshStandardMaterial(textures.edgeRight),
			new THREE.MeshStandardMaterial(textures.edgeLeft),
		];

		const geometry = new THREE.BoxGeometry(
			this.thickness,
			this.height,
			this.width,
			this.xSegments,
			this.ySegments,
			this.zSegments,
		);

		this.mesh = new THREE.Mesh(geometry, materials);
		this.mesh.receiveShadow = true;
		this.mesh.castShadow = true;
		// this.mesh = new THREE.Mesh(
		// 	geometry,
		// 	new THREE.MeshBasicMaterial({ color: 0xff0000, wireframe: true }),
		// );

		this.pivot = new THREE.Group();
		this.pivot.add(this.mesh);

		const position = geometry.attributes.position;
		const uv = geometry.attributes.uv;

		const colors = new Float32Array(position.count * 3);

		for (let i = 0; i < position.count; i++) {
			const coord = new THREE.Vector3(
				position.getX(i) / this.thickness + 0.5,
				position.getY(i) / this.height + 0.5,
				position.getZ(i) / this.width + 0.5,
			);

			// Keep the original column index before redistributing vertices.
			this.vertexSampleIndices[i] = Math.round(coord.z * this.zSegments);
			if (!this.isCover) {
				// increase vertex density closer to the spine for better bending
				coord.z = cosineInterpolate(0, 2, coord.z / 2);
				uv.setXY(i, coord.x > 0.5 ? 1 - coord.z : coord.z, coord.y);
			}

			this.vertexRelCoords[i] = coord;

			// apply artificial ambient occlusion using vertex colors
			const darken = clamp((1 - coord.z) ** 4 - 0.6, 0, 1);
			colors[i * 3] = 1 - darken; // Red channel
			colors[i * 3 + 1] = 1 - darken; // Green channel
			colors[i * 3 + 2] = 1 - darken; // Blue channel
		}

		// Add the colors attribute to the geometry
		geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));

		uv.needsUpdate = true;
	}

	// Corner positions of a printed face in mesh-local space, ordered
	// top-left, top-right, bottom-right, bottom-left in texture coordinates.
	public getFaceCorners(isFront: boolean): THREE.Vector3[] {
		const position = this.mesh.geometry.attributes.position;
		const uv = this.mesh.geometry.attributes.uv;
		const corners = Array.from({ length: 4 }, () => ({
			point: new THREE.Vector3(),
			distance: Infinity,
		}));

		for (let i = 0; i < position.count; i++) {
			const rel = this.vertexRelCoords[i];
			if ((rel.x < 0.5) !== isFront) continue;

			const u = uv.getX(i);
			const v = uv.getY(i);
			const targetU = u < 0.5 ? 0 : 1;
			const targetV = v < 0.5 ? 0 : 1;
			const index = targetV * 2 + targetU;
			const distance = Math.abs(u - targetU) + Math.abs(v - targetV);
			if (distance < corners[index].distance) {
				corners[index] = {
					point: new THREE.Vector3(
						position.getX(i),
						position.getY(i),
						position.getZ(i),
					),
					distance,
				};
			}
		}

		const ordered = [corners[2], corners[3], corners[1], corners[0]];
		return ordered.every(corner => corner.distance !== Infinity)
			? ordered.map(corner => corner.point)
			: [];
	}

	// Point on the bent printed face at a UV coordinate. The mesh only has
	// top/bottom vertices, so the vertical position is interpolated between
	// them while the horizontal position follows the real page curve.
	public getFacePoint(isFront: boolean, u: number, v: number): THREE.Vector3 | null {
		const position = this.mesh.geometry.attributes.position;
		const uv = this.mesh.geometry.attributes.uv;
		let bestU = Infinity;
		let top: THREE.Vector3 | null = null;
		let bottom: THREE.Vector3 | null = null;

		for (let i = 0; i < position.count; i++) {
			const rel = this.vertexRelCoords[i];
			if ((rel.x < 0.5) !== isFront) continue;

			const distance = Math.abs(uv.getX(i) - u);
			if (distance > bestU + 1e-6) continue;
			if (distance < bestU - 1e-6) {
				bestU = distance;
				top = null;
				bottom = null;
			}

			const point = new THREE.Vector3(
				position.getX(i),
				position.getY(i),
				position.getZ(i),
			);
			if (uv.getY(i) > 0.5) top = point;
			else bottom = point;
		}

		if (!top || !bottom) return null;
		return bottom.clone().lerp(top, v);
	}

	public getCurve() {
		if (this.isCover) {
			const backShift = this.rootThickness;
			const leftShift =
				(this.rootThickness / 2) * (this.isFrontCover ? 1 : -1);
			const angle = (-this.turnProgress + 1) * (Math.PI / 2);

			const direction = new THREE.Vector2(
				Math.cos(angle),
				Math.sin(angle),
			);

			const perpendicular = new THREE.Vector2(-direction.y, direction.x);

			const p0 = new THREE.Vector2()
				.addScaledVector(direction, -backShift)
				.addScaledVector(perpendicular, leftShift);

			const p2 = new THREE.Vector2()
				.addScaledVector(direction, this.width - backShift)
				.addScaledVector(perpendicular, leftShift);

			const p1 = new THREE.Vector2()
				.addVectors(p0, p2)
				.multiplyScalar(0.5);

			return new THREE.QuadraticBezierCurve(p0, p1, p2);
		} else {
			const piProgress = Math.abs(this.turnProgress) * (Math.PI / 2);
			const eFactorSin = Math.sin(piProgress);
			const eFactorCos = -Math.cos(piProgress) + 1;

			const isRight = this.turnProgress > 0;
			const maxHeight = isRight
				? this.elevationRight
				: this.elevationLeft;

			// elevation of the second control point
			const p2baseElevation = this.baseElevation;
			const p2elev = eFactorSin * (maxHeight + p2baseElevation) * 2;
			// elevation of the 3rd and the 4th control points
			const p34elev = eFactorCos * maxHeight;

			// calculates positions for the 3rd and the 4th control points
			const calcP34 = (tp: number, dist: number) =>
				new THREE.Vector2(
					Math.sin(tp * (Math.PI / 2)) * dist,
					Math.cos(tp * (Math.PI / 2)) * dist + p34elev,
				);

			const p0 = new THREE.Vector2();
			const p1 = new THREE.Vector2(0, p2elev);
			const p2 = calcP34(this.turnProgress, this.width * 0.5);
			const p3 = calcP34(this.turnProgressLag, this.width);

			return new THREE.CubicBezierCurve(p0, p1, p2, p3);
		}
	}

	public update(dt: number) {
		// straighten
		let straightenTarget = this.turnProgress;
		if (this.bendingEnabled) {
			// gravity bend
			straightenTarget = clamp(straightenTarget * 1.1, -1, 1);
		}
		this.turnProgressLag = approach(
			this.turnProgressLag,
			straightenTarget,
			this.bendingEnabled ? 5 : 25,
			dt,
		);

		const curve = this.getCurve();
		const curveStretch = Math.max(curve.getLength() / this.width, 1);

		// All four faces share the same cross-section samples. Compute each
		// sample only once, even at the higher mesh resolution, and use the
		// identical arc-length parameter for its position and normal.
		const samples = Array.from({ length: this.zSegments + 1 }, (_, index) => {
			const fraction = index / this.zSegments;
			const z = this.isCover ? fraction : cosineInterpolate(0, 2, fraction / 2);
			const u = z / curveStretch;
			const pos = curve.getPointAt(u);
			const tangent = curve.getTangentAt(u);
			const direction = vectorToRadians(tangent) + Math.PI / 2;
			const halfThickness = lerp(this.rootThickness, this.thickness, z) / 2;
			return {
				x: pos.x,
				y: pos.y,
				dx: Math.cos(direction) * halfThickness,
				dz: Math.sin(direction) * halfThickness,
			};
		});
		const position = this.mesh.geometry.attributes.position;
		for (let i = 0; i < position.count; i++) {
			const relCoord = this.vertexRelCoords[i];
			const sample = samples[this.vertexSampleIndices[i]];
			const sign = -Math.sign(relCoord.x - 0.5);
			position.setX(i, sample.x + sample.dx * sign);
			position.setZ(i, sample.y + sample.dz * sign);
		}

		position.needsUpdate = true;
		// TODO: calculate normals manually?
		this.mesh.geometry.computeVertexNormals();
		this.mesh.geometry.computeBoundingSphere();

		this.hasTurnProgressUpdated = true;
	}

	public needsUpdate() {
		if (!this.hasTurnProgressUpdated) return true;
		return (
			(this.turnProgress !== 1 &&
				this.turnProgress !== -1 &&
				this.turnProgress !== 0) ||
			this.turnProgress !== this.turnProgressLag
		);
	}

	public setTurnProgress(turnProgress: number) {
		if (turnProgress === this.turnProgress) return;

		if (!this.bendingEnabled) {
			const delta = turnProgress - this.turnProgress;
			this.turnProgressLag += delta;
		}

		this.turnProgress = turnProgress;
		this.hasTurnProgressUpdated = false;
	}

	public setElevation(elevationLeft: number, elevationRight: number) {
		if (this.isCover) return;
		this.elevationLeft = elevationLeft;
		this.elevationRight = elevationRight;
	}

	public getElevation() {
		const turnProgress = this.turnProgress + 1 / 2;
		return lerp(this.elevationLeft, this.elevationRight, turnProgress);
	}

	public getPageAreaCorners(area: PageArea, backside = false) {
		const top = area.top;
		const bottom = area.top + area.height;
		let left = area.left;
		let right = area.left + area.width;
		if (backside) [left, right] = [1 - left, 1 - right];

		const curve = this.getCurve();
		const curveStretch = Math.max(curve.getLength() / this.width, 1);
		const unstretch = 1 / curveStretch;

		const [lx, lz] = curve.getPointAt(left * unstretch);
		const [rx, rz] = curve.getPointAt(right * unstretch);

		const ty = (top - 0.5) * -this.height;
		const by = (bottom - 0.5) * -this.height;

		const cornerTL = new THREE.Vector3(lx, ty, lz);
		const cornerTR = new THREE.Vector3(rx, ty, rz);
		const cornerBL = new THREE.Vector3(lx, by, lz);
		const cornerBR = new THREE.Vector3(rx, by, rz);

		// Transform corners to global space
		this.pivot.localToWorld(cornerTL);
		this.pivot.localToWorld(cornerTR);
		this.pivot.localToWorld(cornerBL);
		this.pivot.localToWorld(cornerBR);

		return [cornerTL, cornerTR, cornerBL, cornerBR];
	}
}
