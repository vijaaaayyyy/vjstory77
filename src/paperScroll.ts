import * as THREE from "three";
import "./paper-motion.css";
import { notePhase } from "./note-motion";
import { paintBinaryStream, paperState } from "./binary-stream";

const paper = [
	"#f2e6cf",
	"#dfe9ef",
	"#f4dfd0",
	"#dee8d6",
	"#f1e1e1",
	"#e5e1f1",
];

// Print the HTML note on the mesh so its type follows the bend.
function printNote(
	note: HTMLElement,
	width: number,
	height: number,
	tint: string,
) {
	const page = document.createElement("canvas");
	const resolution = 1.5;
	page.width = Math.round(width * resolution);
	page.height = Math.round(height * resolution);
	const ctx = page.getContext("2d")!;
	ctx.scale(resolution, resolution);
	ctx.fillStyle = tint;
	ctx.fillRect(0, 0, width, height);
	const wash = ctx.createLinearGradient(0, 0, width, height);
	wash.addColorStop(0, "#ffffff60");
	wash.addColorStop(1, "#77593710");
	ctx.fillStyle = wash;
	ctx.fillRect(0, 0, width, height);
	const padding = Math.max(24, Math.min(50, width * .08));
	ctx.strokeStyle = "#34465845";
	ctx.lineWidth = 1;
	ctx.beginPath();
	ctx.moveTo(padding, padding + 28);
	ctx.lineTo(width - padding, padding + 28);
	ctx.stroke();
	ctx.fillStyle = "#315878";
	ctx.textAlign = "left";
	ctx.font = "600 " + Math.min(14, Math.max(11, width * .027)) + "px monospace";
	ctx.fillText(note.querySelector("small")!.innerText.toUpperCase(), padding, padding + 12, width - 2 * padding);
	const title = note.querySelector("h2")!.innerText;
	const paragraph = note.querySelector("p")!.innerText;
	const titleSize = Math.min(53, Math.max(26, width * .075), height * .12);
	const size = Math.min(21, Math.max(15, width / 34), height / 17);
	ctx.font = size + "px Arial";
	const lines = [""];
	for (const word of paragraph.split(" ")) {
		const line = (lines[lines.length - 1] + " " + word).trim();
		if (ctx.measureText(line).width > width - padding * 2) lines.push(word);
		else lines[lines.length - 1] = line;
	}
	const bodyHeight = lines.length * size * 1.55;
	const titleY = Math.max(padding + 74, (height - bodyHeight) / 2 - 4);
	// Encode the typing order in a separate static texture. The shader reveals
	// whole characters without re-uploading a canvas on every scroll frame.
	const glyphs = document.createElement("canvas");
	glyphs.width = page.width;
	glyphs.height = page.height;
	const ink = glyphs.getContext("2d")!;
	ink.scale(resolution, resolution);
	ink.textAlign = "left";
	const total = title.length + lines.reduce((count, line) => count + line.length, 0);
	let n = 0;
	const typeLine = (line: string, x: number, y: number, heading: boolean) => {
		let prefix = "";
		for (const char of line) {
			const order = Math.max(1, Math.round(++n / Math.max(1, total) * 255));
			ink.fillStyle = `rgb(${order},${heading ? 255 : 0},0)`;
			ink.fillText(char, x + ink.measureText(prefix).width, y);
			prefix += char;
		}
	};
	ink.font = titleSize + "px Georgia,serif";
	const measured = ink.measureText(title).width;
	if (measured > width - padding * 2) ink.font = titleSize * (width - padding * 2) / measured + "px Georgia,serif";
	typeLine(title, padding, titleY, true);
	ink.font = size + "px Arial";
	let y = titleY + size * 2.1;
	for (const line of lines) {
		typeLine(line, padding, y, false);
		y += size * 1.55;
	}
	ctx.strokeStyle = "#34465845";
	ctx.beginPath();
	ctx.moveTo(padding, height - padding);
	ctx.lineTo(width - padding, height - padding);
	ctx.stroke();

	const printed = new THREE.CanvasTexture(page);
	const typing = new THREE.CanvasTexture(glyphs);
	typing.minFilter = THREE.NearestFilter;
	typing.magFilter = THREE.NearestFilter;
	typing.generateMipmaps = false;
	return { printed, typing };
}

export function initPaperScroll(canvas: HTMLCanvasElement) {
	const section = document.getElementById("paper-section")!;
	const pin = section.querySelector<HTMLElement>(".paper-pin")!;
	initPostBookFrames(section);
	let renderer: THREE.WebGLRenderer;
	try {
		renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
	} catch {
		section.classList.add("paper-motion-static");
		return;
	}
	const trail = document.createElement("canvas");
	trail.className = "binary-stream";
	trail.setAttribute("aria-hidden", "true");
	pin.prepend(trail);
	const trailContext = trail.getContext("2d");
	const scene = new THREE.Scene();
	const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 5000);
	camera.position.z = 3000;
	const geometry = new THREE.PlaneGeometry(1, 1, 36, 54);
	const sheets = Array.from(
		section.querySelectorAll<HTMLElement>("article"),
		(note, i) => {
			const uniforms = {
				printed: { value: null as THREE.CanvasTexture | null },
				typing: { value: null as THREE.CanvasTexture | null },
				reveal: { value: 0 },
				size: { value: new THREE.Vector2() },
				curl: { value: 0 },
			};
			const material = new THREE.ShaderMaterial({
				uniforms,
				side: THREE.DoubleSide,
				vertexShader: `
				uniform vec2 size;
				uniform float curl;
				varying vec2 paperUV;
				varying float angle, shade;
				void main(){
					paperUV=uv;
					vec2 p=position.xy*size;
					// Roll the entire top edge around a horizontal cylinder, as on a typewriter.
					float radius=size.y*.155;
					float front=size.y*(.5-.91*curl);
					float d=p.y-front;
					angle=max(0.,d)/radius;
					p.y+=radius*sin(angle)-max(0.,d);
					// Keep the growing sheet centered rather than translating it from a corner.
					p.y+=size.y*.34*curl;
					float z=radius*(1.-cos(angle));
					shade=1.-.25*curl*exp(-abs(d)/radius);
					gl_Position=projectionMatrix*modelViewMatrix*vec4(p,z,1.);
				}`,
				fragmentShader: `
				uniform sampler2D printed, typing;
				uniform float reveal;
				uniform vec2 size;
				varying vec2 paperUV;
				varying float angle, shade;
				void main(){
					vec2 edge=min(paperUV,1.-paperUV)*size;
					if(length(max(vec2(10.)-edge,0.))>10.) discard;
					vec3 ink=texture2D(printed,paperUV).rgb;
					vec4 glyph=texture2D(typing,paperUV);
					vec3 letter=mix(vec3(.204,.275,.345),vec3(.094,.145,.204),glyph.g);
					ink=mix(ink,letter,glyph.a*step(glyph.r,reveal));
					vec3 back=mix(texture2D(printed,vec2(.05)).rgb,vec3(1.),.25);
					float light=.81+.19*abs(cos(angle))+.065*sin(2.*angle);
					vec3 rgb=gl_FrontFacing?ink*shade:back;
					gl_FragColor=vec4(rgb*light,1.);
				}`,
			});
			const mesh = new THREE.Mesh(geometry, material);
			mesh.frustumCulled = false;
			scene.add(mesh);
			return { mesh, uniforms, note, tint: paper[i % paper.length] };
		},
	);
	if (!sheets.length) {
		section.classList.add("paper-motion-static");
		renderer.dispose();
		return;
	}
	section.style.setProperty("--paper-count", String(sheets.length));
	section.classList.add("paper-motion-ready");
	let lastFocus = -1;
	const smooth = (t: number) => THREE.MathUtils.smoothstep(t, 0, 1);
	let frame = 0;
	let shown: number | null = null;
	let last = 0;
	function draw(now = performance.now()) {
		frame = 0;
		const rect = section.getBoundingClientRect();
		if (rect.bottom <= 0 || rect.top >= innerHeight || !canvas.clientWidth || !canvas.clientHeight) {
			shown = null;
			last = 0;
			return;
		}
		const progress = THREE.MathUtils.clamp(
			-rect.top / Math.max(1, rect.height - pin.clientHeight), 0, 1,
		);
		const target = notePhase(progress, sheets.length);
		const elapsed = last ? Math.min(now - last, 250) : 16;
		shown ??= target;
		// Time-based damping stays responsive to slow scrolling, while larger
		// wheel deltas ease in rather than snapping the sheets across the screen.
		shown += (target - shown) * (1 - Math.exp(-elapsed / 82));
		if (Math.abs(target - shown) < 0.001) shown = target;
		else frame = requestAnimationFrame(draw);
		last = frame ? now : 0;
		const phase = shown;
		const focus = smooth(progress / 0.055) * (1 - smooth((progress - .945) / .055));
		if (Math.abs(focus - lastFocus) > .002 || focus === 0 && lastFocus !== 0 || focus === 1 && lastFocus !== 1) {
			pin.style.setProperty("--paper-focus", String(focus));
			lastFocus = focus;
		}
		const width = camera.right * 2, height = camera.top * 2;
		if (trailContext) paintBinaryStream(trailContext, width, height, phase);
		sheets.forEach(({ mesh, uniforms }, i) => {
			const state = paperState(phase - i);
			mesh.visible = state.visible;
			if (!mesh.visible) return;
			uniforms.curl.value = state.curl;
			uniforms.reveal.value = state.typing;
			// The center does not move horizontally at any point in the animation.
			mesh.position.set(0, state.rise * height, 320);
			mesh.scale.set(state.scale, state.scale, 1);
		});
		renderer.render(scene, camera);
	}

	function resize() {
		const w = canvas.clientWidth,
			h = canvas.clientHeight;
		if (!w || !h) return;
		renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
		renderer.setSize(w, h, false);
		camera.left = -w / 2;
		camera.right = w / 2;
		camera.top = h / 2;
		camera.bottom = -h / 2;
		camera.updateProjectionMatrix();
		const dpr = Math.min(devicePixelRatio, 1.5);
		trail.width = Math.round(w * dpr);
		trail.height = Math.round(h * dpr);
		trailContext?.setTransform(dpr, 0, 0, dpr, 0, 0);
		const width = Math.round(Math.min(760, w * .82)),
			height = Math.round(Math.min(510, h * .64));
		for (const { uniforms, note, tint } of sheets) {
			uniforms.printed.value?.dispose();
			uniforms.typing.value?.dispose();
			const textures = printNote(note, width, height, tint);
			uniforms.printed.value = textures.printed;
			uniforms.typing.value = textures.typing;
			uniforms.size.value.set(width, height);
		}
		if (!frame) frame = requestAnimationFrame(draw);
	}
	new ResizeObserver(resize).observe(canvas);
	window.addEventListener(
		"scroll",
		() => {
			if (!frame) frame = requestAnimationFrame(draw);
		},
		{ passive: true },
	);
	resize();
}


// Expand the frame around each section after the book, not around the
// book itself or the footer. Keep the content at its normal readable scale.
function initPostBookFrames(paperSection: HTMLElement) {
	const sections: HTMLElement[] = [];
	for (let next = paperSection.nextElementSibling; next; next = next.nextElementSibling) {
		if (!(next instanceof HTMLElement) || next.tagName !== "SECTION") break;
		sections.push(next);
		if (next.classList.contains("end")) { sections.pop(); break; }
	}
	const stages = sections.map(content => {
		const stage = document.createElement("div");
		stage.className = "post-book-frame";
		stage.dataset.section = content.id;
		stage.dataset.motion = content.id === "chapters" ? "expand" : "fixed";
		content.before(stage);
		stage.append(content);
		content.classList.add("post-book-content");
		return { stage, content };
	});
	const animated = stages.filter(({ stage }) => stage.dataset.motion === "expand");
	if (!animated.length) return;
	let frame = 0;
	const smooth = (value: number) => THREE.MathUtils.smoothstep(value, 0, 1);
	function draw() {
		frame = 0;
		const view = window.innerHeight;
		// Read layout first; frame size updates only the decorative layer.
		const bounds = animated.map(({ stage, content }) => ({
			stage, outer: stage.getBoundingClientRect(), inner: content.getBoundingClientRect(),
		}));
		for (const { stage, outer, inner } of bounds) {
			if (!outer.width || !inner.height) continue;
			const distance = Math.abs(outer.top + outer.height / 2 - view / 2);
			const focus = 1 - smooth(distance / (view * 0.62));
			const fullHeight = Math.max(inner.height, view);
			stage.style.setProperty("--frame-full-height", `${fullHeight}px`);
			stage.style.setProperty("--frame-sx", String((inner.width + (outer.width - inner.width) * focus) / outer.width));
			stage.style.setProperty("--frame-sy", String((inner.height + (fullHeight - inner.height) * focus) / fullHeight));
			stage.style.setProperty("--frame-radius", `${35 * (1 - focus)}px`);
		}
	}
	const schedule = () => { if (!frame) frame = requestAnimationFrame(draw); };
	window.addEventListener("scroll", schedule, { passive: true });
	window.addEventListener("resize", schedule, { passive: true });
	const observer = new ResizeObserver(schedule);
	animated.forEach(({ content }) => observer.observe(content));
	schedule();
}
