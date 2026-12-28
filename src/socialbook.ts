import type Flipbook from "./flipbook";
import { isReaderPath } from "./chapter-routes";
import { contactHref } from "./socialbook-story";
import "./socialbook.css";
import "./journey.css";
import "./journey-highlights.css";

const READER_AT = 0.965;

const clamp = (value: number, min: number, max: number) =>
	Math.min(max, Math.max(min, value));
const smooth = (t: number) => t * t * (3 - 2 * t);
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

export function initSocialbook(book: Flipbook, containerEl: HTMLElement) {
	const sequence = document.getElementById("socialbook");
	const bookSection = document.getElementById("book");
	const frame = document.getElementById("sb-frame");
	const journey = document.getElementById("journey");
	const hero = document.getElementById("sb-hero");
	const topbar = sequence?.querySelector<HTMLElement>(".sb-topbar");
	const pin = sequence?.querySelector<HTMLElement>(".sb-pin");
	const welcomeTitle = document.getElementById("sb-welcome-title");
	const caption = document.getElementById("sb-book-caption");
	const canvas = containerEl.querySelector<HTMLCanvasElement>("canvas.flipbook-canvas");
	if (!journey || !sequence || !bookSection || !frame || !hero || !topbar || !pin || !caption || !canvas) return;

	const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
	let reading = document.body.classList.contains("reading");
	let raf = 0;

	if (welcomeTitle) {
		const hour = new Date().getHours();
		welcomeTitle.textContent =
			hour < 5
				? "Still up?"
				: hour < 12
					? "Good morning."
					: hour < 17
						? "Good afternoon."
						: "Good evening.";
	}

	const visibleViewport = () => ({
		width: Math.max(280, pin.clientWidth || window.innerWidth),
		height: Math.max(280, pin.clientHeight || window.innerHeight),
	});

	const placeReading = () => {
		const vw = window.innerWidth;
		const vh = window.innerHeight;
		const canvasWidth = canvas.offsetWidth || vw;
		const canvasHeight = canvas.offsetHeight || vh;
		const fit = Math.min(1, vh / canvasHeight, vw / canvasWidth);
		const y = (vh - canvasHeight) / 2;
		canvas.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0) scale(${fit.toFixed(4)})`;
		canvas.style.opacity = "1";
	};

	const schedule = () => {
		if (!raf) raf = requestAnimationFrame(update);
	};

	const docTop = (el: HTMLElement) => el.getBoundingClientRect().top + window.scrollY;
	const bookTravel = () => Math.max(1, bookSection.offsetHeight - window.innerHeight);
	const scrollToY = (top: number, immediate = false) =>
		window.scrollTo({
			top,
			behavior: immediate || reduceMotion.matches ? "auto" : "smooth",
		});
	const scrollToDiary = () => scrollToY(docTop(bookSection) + bookTravel());

	const placeReveal = (progress: number) => {
		const { width: vw, height: vh } = visibleViewport();
		const canvasWidth = canvas.offsetWidth || vw;
		const canvasHeight = canvas.offsetHeight || vh;
		const fit = Math.min(1, vh / canvasHeight, vw / canvasWidth);
		const rm = reduceMotion.matches;
		const eased = rm ? (progress > 0.01 ? 1 : 0) : easeOut(clamp(progress / 0.94, 0, 1));
		const x = rm ? 0 : (1 - eased) * vw * 0.72;
		const y = (vh - canvasHeight) / 2 + (rm ? 0 : (1 - eased) * vh * 0.03);
		const scale = (0.82 + 0.18 * eased) * fit;
		const tilt = rm ? 0 : (1 - eased) * 5;
		const yaw = rm ? 0 : (1 - eased) * 1.2;
		canvas.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${tilt.toFixed(3)}deg) scale(${scale.toFixed(4)})`;
		canvas.style.opacity = String(clamp(progress / 0.16, 0, 1));
		book.setLandingRotation(yaw);
		caption.style.opacity = String(
			clamp(progress / 0.08, 0, 1) * (1 - smooth(clamp((progress - 0.78) / 0.16, 0, 1))),
		);
	};

	const enterReader = () => {
		if (reading) return;
		reading = true;
		document.body.classList.remove("book-pending");
		book.setLandingRotation(0);
		document.body.classList.add("reading");
		placeReading();
	};

	const leaveReader = () => {
		if (!reading) return;
		reading = false;
		document.body.classList.remove("reading");
		if (isReaderPath()) window.history.replaceState(null, "", "/");
		book.setLandingRotation(0);
		scrollToY(0, true);
		schedule();
		window.setTimeout(() => {
			sequence.querySelector<HTMLElement>(".sb-brand")?.focus({ preventScroll: true });
		}, 0);
	};
	const update = () => {
		raf = 0;
		if (reading) {
			placeReading();
			return;
		}


		const { height: vh } = visibleViewport();
		const distance = -sequence.getBoundingClientRect().top / vh;
		const fade = reduceMotion.matches ? 0 : smooth(clamp(distance / 0.42, 0, 1));
		pin.style.opacity = String(1 - fade);
		pin.style.translate = fade ? `0 ${-26 * fade}px` : "";
		pin.style.visibility = fade === 1 ? "hidden" : "";
		journey.style.setProperty("--enter", String(smooth(clamp((distance - 0.12) / 0.34, 0, 1))));

		const bookTop = bookSection.getBoundingClientRect().top;
		const lead = vh * 0.6;
		const exit = smooth(clamp((lead - bookTop) / (vh * 0.44), 0, 1));
		journey.style.visibility = !reduceMotion.matches && exit === 1 ? "hidden" : "";
		journey.style.setProperty("--exit", String(1 - exit));
		const bp = reduceMotion.matches
			? (bookTop <= 1 ? 1 : 0)
			: clamp((lead - bookTop) / (bookTravel() + lead), 0, 1);
		if (bp > 0.0005) {
			document.body.classList.remove("book-pending");
			placeReveal(bp);
			if (bp >= READER_AT) enterReader();
		} else {
			document.body.classList.add("book-pending");
			canvas.style.opacity = "0";
			book.setLandingRotation(0);
			caption.style.opacity = "0";
		}
	};

	/* Wiring ---------------------------------------------------------------- */

	sequence.querySelectorAll<HTMLElement>("[data-sb-scroll]").forEach(el => {
		el.addEventListener("click", event => {
			event.preventDefault();
			if (el.dataset.sbScroll === "diary") scrollToDiary();
			else scrollToY(docTop(sequence), true);
		});
	});

	sequence.querySelectorAll<HTMLAnchorElement>("[data-sb-email]").forEach(link => {
		link.href = contactHref();
	});
	const highlights: Record<string, string[]> = {
		"education-details": ["8.71 CGPA in my first year", "96% in Class XII · 95% in Class X"],
		"projects-details": [
			"WalletX · A payment search tool with a Grover’s algorithm demo",
			"Turf DRS · A way to review close calls in local cricket",
		],
		"skills-details": ["C, C++, Python, JavaScript and TypeScript", "HTML, CSS, React, Three.js and PyQt5"],
		"learning-details": ["120 DSA problems solved in C++", "Quantum circuits with Qiskit"],
		"clubs-details": ["Science fair prize in Class X", "Public speaking on Maths Day"],
	};

	journey.querySelectorAll<HTMLButtonElement>(".journey-card").forEach(button => {
		const panel = document.getElementById(button.getAttribute("aria-controls")!);
		if (!panel) return;
		const items = highlights[panel.id];
		if (items) {
			const preview = document.createElement("ul");
			preview.className = "journey-branches journey-highlights";
			for (const text of items) {
				const branch = document.createElement("li");
				branch.textContent = text;
				preview.append(branch);
			}
			button.after(preview);
			const hint = document.createElement("span");
			hint.className = "journey-toggle-label";
			button.querySelector(".journey-copy")?.append(hint);
			hint.textContent = "Show details";
		}
		button.addEventListener("click", () => {
			panel.hidden = !panel.hidden;
			button.setAttribute("aria-expanded", String(!panel.hidden));
			const hint = button.querySelector(".journey-toggle-label");
			if (hint) hint.textContent = panel.hidden ? "Show details" : "Show highlights";
			schedule();
		});
	});

	/* Mobile side panel ---------------------------------------------------- */

	const menuBtn = document.getElementById("sb-menu-btn");
	const drawer = document.getElementById("sb-drawer");
	const drawerBackdrop = document.getElementById("sb-drawer-backdrop");
	const drawerClose = document.getElementById("sb-drawer-close");
	const drawerEmail = document.getElementById("sb-drawer-email");
	drawerEmail?.setAttribute("href", contactHref());

	const setMenuOpen = (open: boolean, restoreFocus = true) => {
		if (!drawer || !menuBtn) return;
		drawer.classList.toggle("is-open", open);
		drawer.setAttribute("aria-hidden", String(!open));
		menuBtn.setAttribute("aria-expanded", String(open));
		menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
		if (open) drawerClose?.focus();
		else if (restoreFocus) menuBtn.focus();
	};

	menuBtn?.addEventListener("click", () => setMenuOpen(!drawer?.classList.contains("is-open")));
	drawerClose?.addEventListener("click", () => setMenuOpen(false));
	drawerBackdrop?.addEventListener("click", () => setMenuOpen(false));
	drawer?.querySelectorAll("a").forEach(link => {
		link.addEventListener("click", () => setMenuOpen(false, false));
	});

	document.addEventListener("click", event => {
		if (!(event.target instanceof Element)) return;
		if (!event.target.closest("[data-sb-exit]")) return;
		event.preventDefault();
		leaveReader();
	});

	window.addEventListener("socialbook:leave", leaveReader);

	document.addEventListener("keydown", event => {
		if (event.key === "Escape" && drawer?.classList.contains("is-open")) {
			setMenuOpen(false);
			return;
		}
		if (event.key !== "Escape" || !reading || document.fullscreenElement) return;
		const target = event.target instanceof HTMLElement ? event.target : null;
		if (target?.closest(".dock, .chapter-code, input, textarea, [contenteditable='true']")) return;
		leaveReader();
	});

	window.addEventListener(
		"wheel",
		event => {
			if (reading) {
				if (event.target instanceof Element && event.target.closest(".dock")) {
					event.stopImmediatePropagation();
					return;
				}
				// Scrolling up on the book's first page returns to the introduction.
				if (event.deltaY < -8 && book.getProgress() <= 0.02) {
					event.preventDefault();
					event.stopImmediatePropagation();
					leaveReader();
					return;
				}
				event.preventDefault();
				return;
			}
			if (
				drawer?.classList.contains("is-open") &&
				event.target instanceof Node &&
				drawer.contains(event.target)
			) {
				event.preventDefault();
				event.stopImmediatePropagation();
				return;
			}
			event.stopImmediatePropagation();
		},
		{ capture: true, passive: false },
	);

	// On touch devices, a swipe down or right from the book's cover returns
	// to the introduction.
	let touchOrigin: { x: number; y: number; inDock: boolean } | null = null;
	window.addEventListener(
		"touchstart",
		event => {
			if (!reading || event.touches.length !== 1) return;
			const touch = event.touches[0];
			touchOrigin = {
				x: touch.clientX,
				y: touch.clientY,
				inDock: event.target instanceof Element && !!event.target.closest(".dock, .chapter-code"),
			};
		},
		{ passive: true },
	);
	window.addEventListener(
		"touchend",
		event => {
			if (!reading || !touchOrigin || touchOrigin.inDock) return;
			const touch = event.changedTouches[0];
			const dx = touch.clientX - touchOrigin.x;
			const dy = touch.clientY - touchOrigin.y;
			touchOrigin = null;
			if (book.getProgress() <= 0.02 && (dy > 70 || dx > 100)) {
				leaveReader();
			}
		},
		{ passive: true },
	);

	window.addEventListener("scroll", schedule, { passive: true });
	window.addEventListener("resize", schedule);
	window.addEventListener("orientationchange", schedule);
	window.visualViewport?.addEventListener("resize", schedule);
	if ("ResizeObserver" in window) {
		const observer = new ResizeObserver(schedule);
		observer.observe(pin);
		observer.observe(sequence);
	}
	reduceMotion.addEventListener("change", schedule);

	if (reading) {
		book.setLandingRotation(0);
		placeReading();
	}
	schedule();
}
