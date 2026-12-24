import * as THREE from "three";

const paper = [
	"#fff0cc",
	"#daeaff",
	"#ffd8bb",
	"#deefd7",
	"#f8dae6",
	"#e7dffc",
];

// Print the HTML note on the mesh so its type follows the bend.
function printNote(
	note: HTMLElement,
	width: number,
	height: number,
	tint: string,
) {
	const page = document.createElement("canvas");
	page.width = width * 2;
	page.height = height * 2;
	const ctx = page.getContext("2d")!;
	ctx.scale(2, 2);
	ctx.fillStyle = tint;
	ctx.fillRect(0, 0, width, height);
	ctx.strokeStyle = "#38264035";
	ctx.strokeRect(14, 14, width - 28, height - 28);
	ctx.fillStyle = "#251f30";
	ctx.textAlign = "center";
	const title = note.querySelector("h2")!.innerText;
	const paragraph = note.querySelector("p")!.innerText;
	const size = Math.min(23, Math.max(15, width / 33), height / 19);
	ctx.font = size + "px Arial";
	const lines = [""];
	for (const word of paragraph.split(" ")) {
		const line = (lines[lines.length - 1] + " " + word).trim();
		if (ctx.measureText(line).width > width * 0.79) lines.push(word);
		else lines[lines.length - 1] = line;
	}
	let y = height * 0.5 + size * (2.4 - lines.length * 0.73);
	for (const line of lines) {
		ctx.fillText(line, width / 2, y);
		y += size * 1.46;
	}
	y -= (lines.length * 1.46 + 1.9) * size;
	ctx.font = Math.min(width * 0.097, size * 3.1) + "px Georgia,serif";
	ctx.fillText(title, width / 2, y, width * 0.84);
	ctx.font = "bold " + Math.min(13, size * 0.72) + "px Arial";
	ctx.fillText(
		note.querySelector("small")!.innerText.toUpperCase(),
		width / 2,
		y - size * 3.6,
	);
	return new THREE.CanvasTexture(page);
}

export function initPaperScroll(canvas: HTMLCanvasElement) {
	const section = document.getElementById("paper-section")!;
	const renderer = new THREE.WebGLRenderer({
		canvas,
		alpha: true,
		antialias: true,
	});
	const scene = new THREE.Scene();
	const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 5000);
	camera.position.z = 3000;
	const geometry = new THREE.PlaneGeometry(1, 1, 48, 140);
	const sheets = Array.from(
		section.querySelectorAll<HTMLElement>("article"),
		(note, i) => {
			const uniforms = {
				printed: { value: null as THREE.CanvasTexture | null },
				size: { value: new THREE.Vector2() },
				curl: { value: 0 },
				direction: { value: 1 },
			};
			const material = new THREE.ShaderMaterial({
				uniforms,
				side: THREE.DoubleSide,
				vertexShader: `
				uniform vec2 size;
				uniform float curl, direction;
				varying vec2 paperUV;
				varying float angle, shade;
				void main(){
					paperUV=uv;
					vec2 p=position.xy*size;
					// Wrap the free edge about a tilted cylinder, conserving arc length.
					vec2 axis=normalize(vec2(.17*size.y/size.x,direction));
					float radius=size.y*.115;
					float d=dot(p,axis)-size.y*(.57-.49*curl);
					angle=max(0.,d)/radius;
					p+=axis*(radius*sin(angle)-max(0.,d));
					float z=radius*(1.-cos(angle));
					shade=1.-.24*curl*exp(-abs(d)/radius);
					gl_Position=projectionMatrix*modelViewMatrix*vec4(p,z,1.);
				}`,
				fragmentShader: `
				uniform sampler2D printed;
				uniform vec2 size;
				varying vec2 paperUV;
				varying float angle, shade;
				void main(){
					vec2 edge=min(paperUV,1.-paperUV)*size;
					if(length(max(vec2(10.)-edge,0.))>10.) discard;
					vec3 ink=texture2D(printed,paperUV).rgb;
					vec3 back=mix(texture2D(printed,vec2(.05)).rgb,vec3(1.),.25);
					float light=.66+.34*abs(cos(angle))+.085*sin(2.*angle);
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
	const trace = section.querySelector<SVGPathElement>("#trace")!;
	const points = section.querySelectorAll<SVGCircleElement>(".thread circle");
	const smooth = (t: number) => THREE.MathUtils.smoothstep(t, 0, 1);
	let frame = 0;
	let shown: number | null = null;
	let last = 0;
	function draw(now = performance.now()) {
		cancelAnimationFrame(frame);
		frame = 0;
		const rect = section.getBoundingClientRect();
		if (rect.bottom < 0 || rect.top > innerHeight) {
			shown = null;
			return;
		}
		const target =
			THREE.MathUtils.clamp(
				-rect.top / (rect.height - innerHeight),
				0,
				1,
			) *
			(sheets.length + 0.42);
		// Ease toward the scroll position so one wheel tick doesn't snap the page.
		const elapsed = last ? Math.min(now - last, 50) : 16;
		shown ??= target;
		shown += (target - shown) * (1 - Math.exp(-elapsed / 500));
		if (Math.abs(target - shown) < 0.001) shown = target;
		else frame = requestAnimationFrame(draw);
		last = frame ? now : 0;
		const phase = shown;
		const link = THREE.MathUtils.clamp(phase - 0.46, 0, sheets.length - 1);
		trace.style.strokeDasharray = link / (sheets.length - 1) + " 1";
		points.forEach(
			(point, i) =>
				(point.style.fill = i <= link ? "#292337" : "#fffaf4"),
		);
		sheets.forEach(({ mesh, uniforms }, i) => {
			const t = phase - i;
			mesh.visible = t >= 0 && t < 1.42;
			if (!mesh.visible) return;
			const rise = smooth(t / 0.36);
			const exit = smooth((t - 0.99) / 0.43);
			uniforms.direction.value = t < 0.75 ? 1 : -1;
			uniforms.curl.value =
				1 - smooth((t - 0.25) / 0.31) + smooth((t - 0.85) / 0.32);
			mesh.position.set(
				camera.right * (2.35 * exit - 0.18 * (1 - rise)),
				camera.top * (0.1 - 1.79 * (1 - rise) + 1.05 * exit),
				i * 260,
			);
			mesh.rotation.z = 0.09 * (1 - rise) - 0.32 * exit;
		});
		renderer.render(scene, camera);
	}
	function resize() {
		const w = canvas.clientWidth,
			h = canvas.clientHeight;
		if (!w || !h) return;
		renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
		renderer.setSize(w, h, false);
		camera.left = -w / 2;
		camera.right = w / 2;
		camera.top = h / 2;
		camera.bottom = -h / 2;
		camera.updateProjectionMatrix();
		const width = Math.min(850, w * 0.91),
			height = h * 0.74;
		for (const { uniforms, note, tint } of sheets) {
			uniforms.printed.value?.dispose();
			uniforms.printed.value = printNote(note, width, height, tint);
			uniforms.size.value.set(width, height);
		}
		draw();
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
