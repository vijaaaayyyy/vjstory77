import "./landing.css";

export function initLanding(bookContainer: HTMLElement) {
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

	window.addEventListener(
		"wheel",
		event => {
			if (isBookInView()) return;
			event.stopImmediatePropagation();
		},
		{ capture: true },
	);

	openButton?.addEventListener("click", () => {
		window.scrollTo({ top: stage.offsetTop, behavior: "smooth" });
	});

	placeBook();
}
