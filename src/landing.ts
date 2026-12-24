import "./landing.css";
import type Flipbook from "./flipbook";

export function initLanding(bookContainer: HTMLElement, book: Flipbook) {
	const stage = document.getElementById("book-stage");
	const bookCanvas = bookContainer.querySelector<HTMLElement>("canvas.flipbook-canvas");
	if (!stage || !bookCanvas) return;

	const isBookInView = () => stage.getBoundingClientRect().top <= 1;

	const placeBook = () => {
		const reading = document.body.classList.contains("reading");
		const stageRect = reading ? new DOMRect(0, 0, innerWidth, innerHeight) : stage.getBoundingClientRect();
		const fit = Math.min(
			1,
			stageRect.height / bookCanvas.offsetHeight,
			stageRect.width / bookCanvas.offsetWidth,
		);
		const stageCenterY = stageRect.top + stageRect.height / 2;
		const y = stageCenterY - bookCanvas.offsetHeight / 2;
		bookCanvas.style.transform = `translate3d(0, ${y}px, 0) scale(${fit})`;
		document.body.classList.toggle("book-pending", stageRect.bottom < 0 || stageRect.top > innerHeight);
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

	// Outside reading mode the wheel scrolls the page; in reading mode it turns the book instead.
	window.addEventListener(
		"wheel",
		event => {
			if (document.body.classList.contains("reading")) {
				event.preventDefault();
				return;
			}
			if (isBookInView() && book.settings.freeView) return;
			event.stopImmediatePropagation();
		},
		{ capture: true, passive: false },
	);

	placeBook();
}
