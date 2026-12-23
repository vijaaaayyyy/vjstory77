import type Flipbook from "./flipbook";
import "./landing.css";

const SCROLL_DISTANCE = 900;
const BOOK_START_OFFSET_VH = 8;

export function initLanding(book: Flipbook, bookContainer: HTMLElement) {
	const landing = document.getElementById("landing") as HTMLElement | null;
	const openButton = document.getElementById("landing-open") as HTMLButtonElement | null;
	const bookCanvas = bookContainer.querySelector<HTMLElement>("canvas.flipbook-canvas");
	if (!landing || !bookCanvas) return;

	let progress = 0;
	let active = true;
	let touchY: number | null = null;

	const render = () => {
		const heroHeight = landing.offsetHeight;
		landing.style.transform = `translate3d(0, ${-progress * heroHeight}px, 0)`;
		bookCanvas.style.transform = `translate3d(0, ${(1 - progress) * BOOK_START_OFFSET_VH}vh, 0)`;
	};

	const setActive = (value: boolean) => {
		active = value;
		document.body.classList.toggle("landing-active", value);
	};

	const advance = (amount: number) => {
		progress = Math.min(1, Math.max(0, progress + amount));
		render();
		if (progress >= 1) setActive(false);
	};

	// Returns true when the scroll was consumed by the landing hero.
	const handleScroll = (deltaY: number) => {
		if (!active) {
			if (deltaY >= 0 || book.getProgress() > 0.01) return false;
			setActive(true);
		}
		advance(deltaY / SCROLL_DISTANCE);
		return true;
	};

	window.addEventListener(
		"wheel",
		event => {
			let deltaY = event.deltaY;
			if (event.deltaMode === 1) deltaY *= 16;
			else if (event.deltaMode === 2) deltaY *= window.innerHeight;
			if (!handleScroll(deltaY)) return;
			event.preventDefault();
			event.stopImmediatePropagation();
		},
		{ capture: true, passive: false },
	);

	window.addEventListener(
		"touchstart",
		event => {
			touchY = event.touches[0]?.clientY ?? null;
		},
		{ capture: true, passive: true },
	);

	window.addEventListener(
		"touchmove",
		event => {
			const y = event.touches[0]?.clientY;
			if (touchY === null || y === undefined) return;
			const deltaY = touchY - y;
			touchY = y;
			if (!handleScroll(deltaY)) return;
			event.preventDefault();
			event.stopImmediatePropagation();
		},
		{ capture: true, passive: false },
	);

	openButton?.addEventListener("click", () => {
		if (!active) return;
		advance(1);
	});

	window.addEventListener("resize", render);
	setActive(true);
	render();
}
