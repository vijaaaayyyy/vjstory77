import "./homepage-extras.css";

export function initHomepageExtras() {
	const chart = document.querySelector<HTMLElement>(".sort-chart");
	const status = document.getElementById("sort-status");
	const stepButton = document.querySelector<HTMLButtonElement>("#sort-step");
	const playButton = document.querySelector<HTMLButtonElement>("#sort-play");
	let values = [7, 2, 9, 4, 1, 6, 3, 8, 5];
	let cursor = 0, limit = values.length - 1, comparisons = 0;
	let timer: number | undefined;
	const stop = () => {
		if (timer !== undefined) window.clearInterval(timer);
		timer = undefined;
		if (playButton) playButton.textContent = "Play";
	};
	const render = (active = -1) => {
		if (!chart || !status || !stepButton || !playButton) return;
		chart.replaceChildren(...values.map((value, i) => {
			const bar = document.createElement("div");
			bar.className = "sort-bar" + (i > limit || limit === 0 ? " sorted" : "") + (i === active || i === active + 1 && active >= 0 ? " compared" : "");
			bar.style.setProperty("--value", String(value));
			bar.textContent = String(value);
			return bar;
		}));
		chart.setAttribute("aria-label", "Array: " + values.join(", "));
		status.textContent = limit === 0 ? "Sorted · " + comparisons + " comparisons" : comparisons + " comparisons";
		stepButton.disabled = playButton.disabled = limit === 0;
	};
	const step = () => {
		if (!limit) { stop(); return; }
		const active = cursor;
		if (values[cursor] > values[cursor + 1]) {
			[values[cursor], values[cursor + 1]] = [values[cursor + 1], values[cursor]];
		}
		comparisons++;
		if (++cursor >= limit) { limit--; cursor = 0; }
		render(active);
		if (!limit) stop();
	};
	stepButton?.addEventListener("click", () => { stop(); step(); });
	playButton?.addEventListener("click", () => {
		if (timer !== undefined) { stop(); return; }
		playButton.textContent = "Pause";
		timer = window.setInterval(step, 440);
	});
	document.getElementById("sort-shuffle")?.addEventListener("click", () => {
		stop();
		for (let i = values.length - 1; i > 0; i--) {
			const j = Math.floor(Math.random() * (i + 1));
			[values[i], values[j]] = [values[j], values[i]];
		}
		cursor = comparisons = 0; limit = values.length - 1; render();
	});
	if (chart) {
		new IntersectionObserver(([entry]) => { if (!entry.isIntersecting) stop(); }).observe(chart);
		render();
	}
	const layers = document.querySelector<HTMLElement>(".layer-visual");
	const options = document.querySelectorAll<HTMLButtonElement>(".layer-controls [data-layer]");
	const descriptions: Record<string, string> = {
		art: "The original artwork forms the printed surface of each page.",
		paper: "The artwork sits on a virtual sheet. Its surface bends as a page turns.",
		book: "A stack of curved sheets, with light and perspective, makes the book feel three-dimensional.",
	};
	options.forEach(button => button.addEventListener("click", () => {
		const layer = button.dataset.layer!;
		if (layers) layers.dataset.layer = layer;
		options.forEach(option => option.setAttribute("aria-pressed", String(option === button)));
		const desc = document.getElementById("layer-description");
		if (desc) desc.textContent = descriptions[layer];
	}));
	const bits = document.querySelectorAll<HTMLButtonElement>(".bit-switches button");
	bits.forEach(bit => bit.addEventListener("click", () => {
		const on = bit.getAttribute("aria-pressed") !== "true";
		bit.setAttribute("aria-pressed", String(on));
		bit.querySelector("b")!.textContent = on ? "1" : "0";
		const total = Array.from(bits).reduce((sum, b) => sum + (b.getAttribute("aria-pressed") === "true" ? Number(b.dataset.bit) : 0), 0);
		const out = document.getElementById("bit-result");
		if (out) out.textContent = String(total);
	}));
}
