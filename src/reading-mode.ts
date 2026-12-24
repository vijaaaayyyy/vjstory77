import type Flipbook from "./flipbook";

const READ_PATH = "/readmode";
const HOME_PATH = "/";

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
	let enteredFromHome = false;

	const isReadPath = () =>
		window.location.pathname === READ_PATH ||
		window.location.pathname.startsWith(`${READ_PATH}/`);

	const isBookInView = () => stage.getBoundingClientRect().top <= 1;

	const openPrompt = () => {
		prompt.hidden = false;
		yesButton.focus();
	};

	const closePrompt = () => {
		prompt.hidden = true;
	};

	const startReading = (updateUrl = true) => {
		closePrompt();
		if (reading) return;
		savedScrollY = window.scrollY;
		reading = true;
		document.body.classList.add("reading");
		window.dispatchEvent(new Event("resize"));
		exitButton.hidden = false;
		exitButton.focus();
		if (updateUrl && !isReadPath()) {
			window.history.pushState(null, "", READ_PATH);
			enteredFromHome = true;
		}
	};

	const stopReading = (updateUrl = true) => {
		if (!reading) return;
		reading = false;
		document.body.classList.remove("reading");
		window.dispatchEvent(new Event("resize"));
		exitButton.hidden = true;
		window.scrollTo(0, savedScrollY);
		if (!updateUrl || !isReadPath()) {
			enteredFromHome = false;
			return;
		}
		if (enteredFromHome) {
			enteredFromHome = false;
			window.history.back();
		} else {
			window.history.replaceState(null, "", HOME_PATH);
		}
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

	openButton?.addEventListener("click", () => startReading());

	yesButton.addEventListener("click", () => startReading());
	noButton.addEventListener("click", closePrompt);
	exitButton.addEventListener("click", () => stopReading());

	window.addEventListener("keydown", event => {
		if (event.key !== "Escape") return;
		if (!prompt.hidden) closePrompt();
		else stopReading();
	});

	window.addEventListener("popstate", () => {
		if (isReadPath()) startReading(false);
		else stopReading(false);
	});

	if (isReadPath()) {
		startReading(false);
		window.scrollTo({ top: stage.offsetTop });
	}
}
