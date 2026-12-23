import "./landing.css";
import type Flipbook from "./flipbook";

export function initLanding(bookContainer: HTMLElement, book: Flipbook) {
	const stage = document.getElementById("book-stage");
	const bookCanvas = bookContainer.querySelector<HTMLElement>("canvas.flipbook-canvas");
	if (!stage || !bookCanvas) return;

	const isBookInView = () => stage.getBoundingClientRect().top <= 1;

	const placeBook = () => {
		const stageCenter = stage.getBoundingClientRect().top + stage.offsetHeight / 2;
		bookCanvas.style.transform = `translate3d(0, ${stageCenter - window.innerHeight / 2}px, 0)`;
		document.body.classList.toggle("book-pending", !isBookInView());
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
