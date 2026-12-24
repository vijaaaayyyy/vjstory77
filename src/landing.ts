import "./landing.css";
import type Flipbook from "./flipbook";
import { landingTurnRadians } from "./landing-motion";

export function initLanding(book: Flipbook, bookContainer: HTMLElement) {
	const stage = document.getElementById("book-stage");
	const bookCanvas = bookContainer.querySelector<HTMLElement>(
		"canvas.flipbook-canvas",
	);
	if (!stage || !bookCanvas) return;

	const bookSection = document.getElementById("book")!;
	const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
	document.getElementById("send-prompt")?.addEventListener("click", () => {
		bookSection.scrollIntoView({
			behavior: reduceMotion.matches ? "instant" : "smooth",
		});
	});

	const placeBook = () => {
		const reading = document.body.classList.contains("reading");
		const stageRect = reading
			? new DOMRect(0, 0, innerWidth, innerHeight)
			: stage.getBoundingClientRect();
		const bounds = bookSection.getBoundingClientRect();
		const travel = Math.max(1, bounds.height - innerHeight);
		const progress = Math.min(1, Math.max(0, -bounds.top / travel));
		const turn = reading || reduceMotion.matches ? 1 : Math.min(1, progress / 0.85);
		book.setLandingRotation(landingTurnRadians(progress, reading || reduceMotion.matches));
		const fit = Math.min(
			1,
			stageRect.height / bookCanvas.offsetHeight,
			stageRect.width / bookCanvas.offsetWidth,
		);
		const lift = reading
			? 0
			: Math.max(0, innerHeight * 0.74 - innerWidth) * 0.28 * (1 - turn);
		const stageCenterY = stageRect.top + stageRect.height / 2 - lift;
		const y = stageCenterY - bookCanvas.offsetHeight / 2;
		bookCanvas.style.transform = `translate3d(0, ${y}px, 0) scale(${fit * (0.91 + 0.09 * turn)})`;
		document.body.classList.toggle(
			"book-pending",
			stageRect.bottom < 0 || stageRect.top > innerHeight,
		);
	};

	let frame = 0;
	const schedulePlacement = () => {
		if (frame) return;
		frame = requestAnimationFrame(() => {
			frame = 0;
			placeBook();
		});
	};

	window.addEventListener("scroll", schedulePlacement, { passive: true });
	window.addEventListener("resize", schedulePlacement);
	reduceMotion.addEventListener("change", schedulePlacement);

	// Outside reading mode the wheel scrolls the page; in reading mode it turns the book instead.
	window.addEventListener(
		"wheel",
		event => {
			if (document.body.classList.contains("reading")) {
				event.preventDefault();
				return;
			}

			event.stopImmediatePropagation();
		},
		{ capture: true, passive: false },
	);

	placeBook();
}
