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

	const smooth = (n: number) => {
		const x = Math.max(0, Math.min(1, n));
		return x * x * (3 - 2 * x);
	};
	let previous = "";
	let previousTransform = "";
	const placeBook = () => {
		const reading = document.body.classList.contains("reading");
		const bounds = bookSection.getBoundingClientRect();
		const stageRect = reading
			? new DOMRect(0, 0, innerWidth, innerHeight)
			: stage.getBoundingClientRect();
		const canvasWidth = bookCanvas.offsetWidth;
		const canvasHeight = bookCanvas.offsetHeight;
		if (!stageRect.width || !stageRect.height || !canvasWidth || !canvasHeight) return;
		const travel = Math.max(1, bounds.height - stageRect.height);
		const progress = Math.min(1, Math.max(0, -bounds.top / travel));
		const focus = reading || reduceMotion.matches ? 0 :
			smooth(progress / .25) * (1 - smooth((progress - .75) / .25));
		const gap = Math.min(24, Math.max(14, innerWidth * .02));
		const restWidth = Math.min(1100, Math.max(1, stageRect.width - gap * 2));
		const restHeight = stageRect.height * (innerWidth / innerHeight <= .75 ? .68 : .79);
		const frameWidth = reading ? stageRect.width : restWidth + (stageRect.width - restWidth) * focus;
		const frameHeight = reading ? stageRect.height : restHeight + (stageRect.height - restHeight) * focus;
		const turn = reading || reduceMotion.matches ? 1 : Math.min(1, progress / .85);
		const fit = Math.min(1, frameHeight / canvasHeight, frameWidth / canvasWidth);
		const lift = reading ? 0 : Math.max(0, innerHeight * .74 - innerWidth) * .28 * (1 - turn);
		const y = stageRect.top + stageRect.height / 2 - lift - canvasHeight / 2;
		// All geometry reads above precede writes. Only the decorative frame and
		// the canvas transform change; no per-scroll layout resizing.
		const frameState = [frameWidth / stageRect.width, frameHeight / stageRect.height, 35 * (1 - focus)].map(n => n.toFixed(4));
		if (frameState.join() !== previous) {
			stage.style.setProperty("--book-sx", frameState[0]);
			stage.style.setProperty("--book-sy", frameState[1]);
			stage.style.setProperty("--book-radius", frameState[2] + "px");
			previous = frameState.join();
		}
		book.setLandingRotation(landingTurnRadians(progress, reading || reduceMotion.matches));
		const transform = `translate3d(0, ${y.toFixed(3)}px, 0) scale(${(fit * (.91 + .09 * turn)).toFixed(5)})`;
		if (transform !== previousTransform) {
			bookCanvas.style.transform = transform;
			previousTransform = transform;
		}
		document.body.classList.toggle(
			"book-pending", stageRect.bottom < 0 || stageRect.top > innerHeight,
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
