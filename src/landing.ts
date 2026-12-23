import "./landing.css";
import type Flipbook from "./flipbook";

export function initLanding(bookContainer: HTMLElement, book: Flipbook) {
	const stage = document.getElementById("book-stage");
	const openButton = document.getElementById("landing-open") as HTMLButtonElement | null;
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

	// Wheel scrolling always scrolls the page; only Free view lets it reach the book.
	window.addEventListener(
		"wheel",
		event => {
			if (isBookInView() && book.settings.freeView) return;
			event.stopImmediatePropagation();
		},
		{ capture: true },
	);

	openButton?.addEventListener("click", () => {
		window.scrollTo({ top: stage.offsetTop, behavior: "smooth" });
	});

	placeBook();
}
