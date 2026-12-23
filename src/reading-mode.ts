import type Flipbook from "./flipbook";

export function initReadingMode(book: Flipbook, bookContainer: HTMLElement) {
	const stage = document.getElementById("book-stage");
	const bookCanvas = bookContainer.querySelector<HTMLElement>("canvas.flipbook-canvas");
	const prompt = document.getElementById("read-prompt");
	const yesButton = document.getElementById("read-yes") as HTMLButtonElement | null;
	const noButton = document.getElementById("read-no") as HTMLButtonElement | null;
	const exitButton = document.getElementById("read-exit") as HTMLButtonElement | null;
	const openButton = document.getElementById("landing-open") as HTMLButtonElement | null;
	if (!stage || !bookCanvas || !prompt || !yesButton || !noButton || !exitButton) return;

	let reading = false;
	let savedScrollY = 0;

	const isBookInView = () => stage.getBoundingClientRect().top <= 1;

	const openPrompt = () => {
		prompt.hidden = false;
		yesButton.focus();
	};

	const closePrompt = () => {
		prompt.hidden = true;
	};

	const startReading = () => {
		closePrompt();
		savedScrollY = window.scrollY;
		reading = true;
		document.body.classList.add("reading");
		exitButton.hidden = false;
		exitButton.focus();
	};

	const stopReading = () => {
		if (!reading) return;
		reading = false;
		document.body.classList.remove("reading");
		exitButton.hidden = true;
		window.scrollTo(0, savedScrollY);
	};

	bookContainer.addEventListener(
		"click",
		event => {
			if (reading || event.target !== bookCanvas) return;
			if (!isBookInView() || !book.isPointOverBook(event.clientX, event.clientY)) return;
			event.preventDefault();
			event.stopImmediatePropagation();
			openPrompt();
		},
		{ capture: true },
	);

	openButton?.addEventListener("click", () => {
		if (!reading) startReading();
		window.scrollTo({ top: stage.offsetTop, behavior: "smooth" });
	});

	yesButton.addEventListener("click", startReading);
	noButton.addEventListener("click", closePrompt);
	exitButton.addEventListener("click", stopReading);

	window.addEventListener("keydown", event => {
		if (event.key !== "Escape") return;
		if (!prompt.hidden) closePrompt();
		else stopReading();
	});
}
