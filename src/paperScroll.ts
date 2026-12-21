import * as THREE from "three";

type Layout = {
	flat: number;
	rollerY: number;
	hingeY: number;
	bendReach: number;
	halfWidth: number;
	tipLength: number;
};

const SEGMENTS = 64;
const INTEGRATION_STEPS = 48;
const CORNER_RADIUS = 28;
const HINGE_RATIO = 0.675;
const TIP_RATIO = 0.78;
const ROLLER_RATIO = 0.15;
const BEND_REACH_RATIO = 0.25;
const MAX_BEND = Math.PI * 1.1;
const FOV = 40;
const SHEET_WIDTH_RATIO = 0.92;
const SMOOTHING = 0.12;
const LIGHT = new THREE.Vector3(0.2, 0.6, 0.8).normalize();
const PAPER = new THREE.Color(0xf6f0e0);

export function initPaperScroll(canvas: HTMLCanvasElement) {
	const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
	renderer.setClearColor(0x000000, 0);
	const scene = new THREE.Scene();
	const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 10000);

	const vertexCount = (SEGMENTS + 1) * 2;
	const positions = new Float32Array(vertexCount * 3);
	const colors = new Float32Array(vertexCount * 3);
	const sides = new Float32Array(vertexCount);
	const tips = new Float32Array(vertexCount);
	const indices: number[] = [];
	for (let j = 0; j < SEGMENTS; j++) {
		const a = j * 2;
		indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
	}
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
				gl_FragColor = vec4(vColor, 0.86);
			}
		`,
		transparent: true,
		side: THREE.DoubleSide,
	});
	scene.add(new THREE.Mesh(geometry, material));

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

	const render = (progress: number) => {
		const fed = progress * layout.tipLength;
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
				positions[v] = side === 0 ? -layout.halfWidth : layout.halfWidth;
				positions[v + 1] = y;
				positions[v + 2] = z;
				colors[v] = PAPER.r * brightness;
				colors[v + 1] = PAPER.g * brightness;
				colors[v + 2] = PAPER.b * brightness;
				sides[row] = side === 0 ? 0 : 2 * layout.halfWidth;
				tips[row] = fed - s;
			}
		}
		geometry.attributes.position.needsUpdate = true;
		geometry.attributes.aColor.needsUpdate = true;
		geometry.attributes.aSide.needsUpdate = true;
		geometry.attributes.aTip.needsUpdate = true;
		material.uniforms.uWidth.value = 2 * layout.halfWidth;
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
			tipLength: 0,
		};
		layout.tipLength = findTipLength(-height / 2 + TIP_RATIO * height, height);
	};

	const findTipLength = (tipY: number, height: number) => {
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

	const onScroll = () => {
		const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
		target = Math.min(1, window.scrollY / maxScroll);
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
