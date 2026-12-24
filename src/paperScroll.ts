import * as THREE from "three";

type Layout = {
	flat: number;
	rollerY: number;
	hingeY: number;
	bendReach: number;
	halfWidth: number;
};

type Sheet = {
	geometry: THREE.BufferGeometry;
	material: THREE.ShaderMaterial;
	positions: Float32Array;
	colors: Float32Array;
	sides: Float32Array;
	tips: Float32Array;
	color: THREE.Color;
	zOffset: number;
	tipInset: number;
	restFed: number;
	maxFed: number;
	start: number;
	end: number;
};

const SEGMENTS = 64;
const INTEGRATION_STEPS = 48;
const CORNER_RADIUS = 28;
const HINGE_RATIO = 0.675;
const TIP_RATIO = 1;
const ROLLER_RATIO = 0.15;
const REST_RATIO = 0.07;
const BEND_REACH_RATIO = 0.3;
const MAX_BEND = Math.PI * 0.42;
const FOV = 40;
const SHEET_WIDTH_RATIO = 0.92;
const SMOOTHING = 0.28;
const SHEET_GAP = 2;
const SHEET_TIP_GAP = 40;
const LIGHT = new THREE.Vector3(0.2, 0.6, 0.8).normalize();
const SHEET_COLORS = [
	new THREE.Color(0xf6f0e0),
	new THREE.Color(0xd7e6f2),
	new THREE.Color(0xf7d9c4),
	new THREE.Color(0xdcefd9),
	new THREE.Color(0xf3d6e4),
	new THREE.Color(0xe9e2f7),
];

export function initPaperScroll(canvas: HTMLCanvasElement) {
	const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
	renderer.setClearColor(0x000000, 0);
	const scene = new THREE.Scene();
	const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 10000);

	const indices: number[] = [];
	for (let j = 0; j < SEGMENTS; j++) {
		const a = j * 2;
		indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
	}

	const createSheet = (
		color: THREE.Color,
		zOffset: number,
		tipInset: number,
		start: number,
		end: number,
	): Sheet => {
		const vertexCount = (SEGMENTS + 1) * 2;
		const positions = new Float32Array(vertexCount * 3);
		const colors = new Float32Array(vertexCount * 3);
		const sides = new Float32Array(vertexCount);
		const tips = new Float32Array(vertexCount);
		const geometry = new THREE.BufferGeometry();
		geometry.setIndex(indices);
		geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
		geometry.setAttribute("aColor", new THREE.BufferAttribute(colors, 3));
		geometry.setAttribute("aSide", new THREE.BufferAttribute(sides, 1));
		geometry.setAttribute("aTip", new THREE.BufferAttribute(tips, 1));
		const material = new THREE.ShaderMaterial({
			uniforms: { uWidth: { value: 1 } },
			vertexShader: `
				attribute vec3 aColor;
				attribute float aSide;
				attribute float aTip;
				varying vec3 vColor;
				varying float vSide;
				varying float vTip;
				void main() {
					vColor = aColor;
					vSide = aSide;
					vTip = aTip;
					gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
				}
			`,
			fragmentShader: `
				uniform float uWidth;
				varying vec3 vColor;
				varying float vSide;
				varying float vTip;
				void main() {
					float edge = min(vSide, uWidth - vSide);
					if (edge < ${CORNER_RADIUS.toFixed(1)} && vTip < ${CORNER_RADIUS.toFixed(1)}) {
						if (distance(vec2(edge, vTip), vec2(${CORNER_RADIUS.toFixed(1)})) > ${CORNER_RADIUS.toFixed(1)}) discard;
					}
					gl_FragColor = vec4(vColor, 1.0);
				}
			`,
			transparent: false,
			side: THREE.DoubleSide,
		});
		const mesh = new THREE.Mesh(geometry, material);
		mesh.renderOrder = zOffset;
		scene.add(mesh);
		return { geometry, material, positions, colors, sides, tips, color, zOffset, tipInset, restFed: 0, maxFed: 0, start, end };
	};

	const sheets = SHEET_COLORS.map((color, i) =>
		createSheet(
			color,
			i * SHEET_GAP,
			i * SHEET_TIP_GAP,
			i / SHEET_COLORS.length,
			(i + 1) / SHEET_COLORS.length,
		),
	);

	let layout: Layout;

	const bendAt = (distance: number) =>
		MAX_BEND * Math.min(1, (distance / layout.bendReach) ** 2);

	const pathAt = (s: number) => {
		if (s <= layout.flat) {
			return { y: layout.rollerY + s, z: 0, theta: 0 };
		}
		const distance = s - layout.flat;
		const step = distance / INTEGRATION_STEPS;
		let y = layout.hingeY;
		let z = 0;
		for (let k = 0; k < INTEGRATION_STEPS; k++) {
			const theta = bendAt((k + 0.5) * step);
			y += Math.cos(theta) * step;
			z -= Math.sin(theta) * step;
		}
		return { y, z, theta: bendAt(distance) };
	};

	const renderSheet = (sheet: Sheet, progress: number) => {
		const local = Math.max(0, Math.min(1, (progress - sheet.start) / (sheet.end - sheet.start)));
		const fed = sheet.restFed + local * (sheet.maxFed - sheet.restFed);
		for (let j = 0; j <= SEGMENTS; j++) {
			const s = (j / SEGMENTS) * fed;
			const { y, z, theta } = pathAt(s);
			const facing = Math.max(
				0,
				Math.sin(theta) * LIGHT.y + Math.cos(theta) * LIGHT.z,
			);
			const brightness = 0.82 + 0.18 * facing - 0.1 * (theta / MAX_BEND);
			for (let side = 0; side < 2; side++) {
				const row = j * 2 + side;
				const v = row * 3;
				sheet.positions[v] = side === 0 ? -layout.halfWidth : layout.halfWidth;
				sheet.positions[v + 1] = y;
				sheet.positions[v + 2] = z + sheet.zOffset;
				sheet.colors[v] = sheet.color.r * brightness;
				sheet.colors[v + 1] = sheet.color.g * brightness;
				sheet.colors[v + 2] = sheet.color.b * brightness;
				sheet.sides[row] = side === 0 ? 0 : 2 * layout.halfWidth;
				sheet.tips[row] = fed - s;
			}
		}
		sheet.geometry.attributes.position.needsUpdate = true;
		sheet.geometry.attributes.aColor.needsUpdate = true;
		sheet.geometry.attributes.aSide.needsUpdate = true;
		sheet.geometry.attributes.aTip.needsUpdate = true;
		sheet.material.uniforms.uWidth.value = 2 * layout.halfWidth;
	};

	const notes = document.querySelectorAll<HTMLElement>(".notes article");
	const render = (progress: number) => {
		// Let each sheet rest long enough to read before the next curl.
		const phase = progress * sheets.length;
		const index = Math.min(sheets.length - 1, Math.floor(phase));
		const turn = Math.min(1, (phase - index) / 0.58);
		progress = (index + turn) / sheets.length;
		notes.forEach((note, i) => {
			const offset = (index + turn - i - 1);
			note.style.opacity = String(Math.max(0, 1 - Math.abs(offset) * 2.7));
			note.style.transform = "translateY(" + (-offset * 55) + "vh)";
		});
		for (const sheet of sheets) renderSheet(sheet, progress);
		renderer.render(scene, camera);
	};

	const updateLayout = () => {
		const width = window.innerWidth;
		const height = window.innerHeight;
		renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
		renderer.setSize(width, height, false);
		camera.aspect = width / height;
		camera.updateProjectionMatrix();
		camera.position.set(
			0,
			0,
			height / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2)),
		);

		const hingeY = -height / 2 + HINGE_RATIO * height;
		const rollerY = -height / 2 - ROLLER_RATIO * height;
		const flat = hingeY - rollerY;
		layout = {
			flat,
			rollerY,
			hingeY,
			bendReach: BEND_REACH_RATIO * height,
			halfWidth: (width * SHEET_WIDTH_RATIO) / 2,
		};
		sheets.forEach((sheet, i) => {
			sheet.restFed = i === 0 ? (REST_RATIO + ROLLER_RATIO) * height : 0;
			sheet.maxFed = findFeedLength(-height / 2 + TIP_RATIO * height - Math.min(sheet.tipInset, i * height * .038), height);
		});
	};

	const findFeedLength = (tipY: number, height: number) => {
		const step = height / 400;
		let best = layout.flat;
		let bestY = -Infinity;
		for (let s = layout.flat; s < layout.flat + 3 * height; s += step) {
			const { y } = pathAt(s);
			if (y >= tipY) return s;
			if (y > bestY) {
				bestY = y;
				best = s;
			}
		}
		return best;
	};

	let target = 0;
	let current = 0;
	let frameId = 0;

	const requestTick = () => {
		if (!frameId) frameId = requestAnimationFrame(tick);
	};

	const tick = () => {
		frameId = 0;
		current += (target - current) * SMOOTHING;
		if (Math.abs(target - current) < 0.0005) current = target;
		render(current);
		if (current !== target) requestTick();
	};

	const paperSection = document.getElementById("paper-section") as HTMLElement;

	const onScroll = () => {
		const rect = paperSection.getBoundingClientRect();
		const travel = rect.height - window.innerHeight;
		if (rect.bottom < 0 || rect.top > innerHeight) return;
		target = Math.min(1, Math.max(0, -rect.top / travel));
		requestTick();
	};

	const onResize = () => {
		updateLayout();
		onScroll();
	};

	window.addEventListener("scroll", onScroll, { passive: true });
	window.addEventListener("resize", onResize);
	updateLayout();
	onScroll();
}
