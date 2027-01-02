import { initCardPanels } from "./card-panels";
import type Flipbook from "./flipbook";
import { isReaderPath } from "./chapter-routes";
import { contactHref } from "./socialbook-story";
import "./socialbook.css";
import "./persistent-nav.css";
import "./diary-footer.css";
import "./journey.css";
import "./journey-highlights.css";
import "./hero-deck.css";


const clamp = (value: number, min: number, max: number) =>
	Math.min(max, Math.max(min, value));
const smooth = (t: number) => t * t * (3 - 2 * t);
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

export function initSocialbook() {
	const sequence = document.getElementById("socialbook");
	const bookSection = document.getElementById("book");
	const frame = document.getElementById("sb-frame");
	const journey = document.getElementById("journey");
	const hero = document.getElementById("sb-hero");
	const topbar = sequence?.querySelector<HTMLElement>(".sb-topbar");
	const pin = sequence?.querySelector<HTMLElement>(".sb-pin");

	const caption = document.getElementById("sb-book-caption");
	let canvas: HTMLCanvasElement | undefined;
	let book: Flipbook | undefined;
	if (!journey || !sequence || !bookSection || !frame || !hero || !topbar || !pin || !caption) return;

	const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
	let reading = document.body.classList.contains("reading");
	let raf = 0;

	const cards = Array.from(frame.querySelectorAll("a"));
	const middle = Math.floor(cards.length / 2);
	const selectCard = (index: number) => {
		cards.forEach((card, i) => {
			card.classList.toggle("is-front", i === index);
			card.style.setProperty("--step", String(Math.abs(i - index)));
		});
	};
	const centerDeck = () => {
		selectCard(middle);
		frame.scrollLeft = (frame.scrollWidth - frame.clientWidth) / 2;
	};
	centerDeck();
	window.addEventListener("resize", centerDeck);
	frame.addEventListener("scroll", () => {
		if (frame.scrollWidth <= frame.clientWidth) return;
		const center = frame.scrollLeft + frame.clientWidth / 2;
		const distance = (a: HTMLAnchorElement) => Math.abs(a.offsetLeft + a.offsetWidth / 2 - center);
		const closest = cards.reduce((a, b) => distance(a) < distance(b) ? a : b);
		if (!closest.classList.contains("is-front")) selectCard(cards.indexOf(closest));
	});
	cards.forEach(card => card.addEventListener("click", event => {
		if (frame.scrollWidth <= frame.clientWidth || card.classList.contains("is-front") || !event.detail) return;
		event.preventDefault();
		frame.scrollTo({
			left: card.offsetLeft + (card.offsetWidth - frame.clientWidth) / 2,
			behavior: reduceMotion.matches ? "instant" : "smooth",
		});
	}));
	initCardPanels(cards, reduceMotion);
	frame.addEventListener("keydown", event => {
		if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
		const i = cards.indexOf(document.activeElement as HTMLAnchorElement);
		if (i < 0) return;
		event.preventDefault();
		cards[(i + (event.key === "ArrowRight" ? 1 : -1) + cards.length) % cards.length].focus();
	});

	const visibleViewport = () => ({
		width: Math.max(280, pin.clientWidth || window.innerWidth),
		height: Math.max(280, pin.clientHeight || window.innerHeight),
	});

	const footer = document.getElementById("diary-footer");
	const placeReading = () => {
		if (!canvas) return;
		markSection("book");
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

	const placeReveal = (progress: number, offset: number) => {
		if (!canvas || !book) return;
		const { width: vw, height: vh } = visibleViewport();
		const canvasWidth = canvas.offsetWidth || vw;
		const canvasHeight = canvas.offsetHeight || vh;
		const fit = Math.min(1, vh / canvasHeight, vw / canvasWidth);
		const rm = reduceMotion.matches;
		const eased = rm ? (progress > 0.01 ? 1 : 0) : easeOut(clamp(progress / 0.94, 0, 1));
		const x = rm ? 0 : (1 - eased) * vw * 0.72;
		const y = offset + (vh - canvasHeight) / 2 + (rm ? 0 : (1 - eased) * vh * 0.03);
		const scale = (0.82 + 0.18 * eased) * fit * 0.80;
		const tilt = rm ? 0 : (1 - eased) * 5;
		const yaw = rm ? 0 : (1 - eased) * 1.2;
		canvas.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${tilt.toFixed(3)}deg) scale(${scale.toFixed(4)})`;
		canvas.style.opacity = String(clamp(progress / 0.16, 0, 1));
		book.setLandingRotation(yaw);
		caption.style.opacity = String(
			clamp(progress / 0.08, 0, 1) * (1 - smooth(clamp((progress - 0.78) / 0.16, 0, 1))),
		);
	};

	const projects = document.getElementById("projects");
	const links = sequence.querySelectorAll<HTMLAnchorElement>(".sb-nav a, .sb-drawer-nav a");
	let current = "";
	const markSection = (id: string) => {
		if (current === id) return;
		current = id;
		links.forEach(link => {
			if (link.dataset.section === id) link.setAttribute("aria-current", "location");
			else link.removeAttribute("aria-current");
		});
	};

	const openDiary = document.getElementById("open-diary");

	const enterReader = () => {
		if (reading || !book) return;
		reading = true;
		markSection("book");
		document.body.classList.remove("book-pending");
		if (openDiary) openDiary.hidden = true;
		book.setLandingRotation(0);
		document.body.classList.add("reading");
		placeReading();
	};

	openDiary?.addEventListener("click", () => {
		enterReader();
		document.getElementById("sb-back")?.focus({ preventScroll: true });
	});

	const leaveReader = (destination?: HTMLElement) => {
		if (!reading || !book) return;
		reading = false;

		document.body.classList.remove("reading");
		if (isReaderPath()) window.history.replaceState(null, "", "/");
		book.setLandingRotation(0);
		scrollToY(destination ? docTop(destination) : 0, true);
		schedule();
		if (destination) {
			destination.querySelector<HTMLElement>(".end-email, button, a[href]")?.focus({ preventScroll: true });
			return;
		}
		window.setTimeout(() => {
			const home = topbar.querySelector<HTMLElement>(".sb-brand");
			(home?.offsetWidth ? home : menuBtn ?? home)?.focus({ preventScroll: true });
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
		const projectBox = projects?.getBoundingClientRect();
		const marker = Math.min(160, vh * 0.34);
		const footerTop = footer?.getBoundingClientRect().top ?? Infinity;
		if (footerTop <= vh * 0.55) markSection("diary-footer");
		else if (bookTop <= vh * 0.42) markSection("book");
		else if (projectBox && projectBox.top <= marker && projectBox.bottom > marker) markSection("projects");
		else if (journey.getBoundingClientRect().top <= vh * 0.5) markSection("journey");
		else markSection("socialbook");
		const lead = vh * 0.6;
		const exit = smooth(clamp((lead - bookTop) / (vh * 0.44), 0, 1));
		journey.style.visibility = !reduceMotion.matches && exit === 1 ? "hidden" : "";
		journey.style.setProperty("--exit", String(1 - exit));
		const bp = reduceMotion.matches
			? (bookTop <= 1 ? 1 : 0)
			: clamp((lead - bookTop) / (bookTravel() + lead), 0, 1);
		if (!book || !canvas) return;
		if (openDiary) openDiary.hidden = bp < 0.75;
		if (bp > 0.0005 && footerTop > 0) {
			document.body.classList.remove("book-pending");
			placeReveal(bp, Math.min(0, footerTop - vh));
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
			if (el.dataset.sbScroll === "diary") {
				if (!reading) scrollToDiary();
			} else if (reading) leaveReader();
			else scrollToY(docTop(sequence), true);
		});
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

	// Apply the same emphasis in the short preview and expanded entries.
	const keyFacts = /(8\.71 CGPA|96%|95%|WalletX|Turf DRS|120 (?:DSA )?problems|science fair prize|Qiskit)/gi;
	const walker = document.createTreeWalker(journey, NodeFilter.SHOW_TEXT);
	const facts: Text[] = [];
	while (walker.nextNode()) {
		const node = walker.currentNode as Text;
		if (node.parentElement?.closest(".journey-branches") && !node.parentElement.closest("a")) {
			facts.push(node);
		}
	}
	for (const node of facts) {
		const parts = node.data.split(keyFacts);
		if (parts.length === 1) continue;
		node.replaceWith(...parts.map((part, index) => {
			if (index % 2 === 0) return part;
			const emphasis = document.createElement("span");
			emphasis.className = "journey-key";
			emphasis.textContent = part;
			return emphasis;
		}));
	}

	/* Mobile side panel ---------------------------------------------------- */

	const menuBtn = document.getElementById("sb-menu-btn");
	const drawer = document.getElementById("sb-drawer");
	const drawerBackdrop = document.getElementById("sb-drawer-backdrop");
	const drawerClose = document.getElementById("sb-drawer-close");
	const drawerEmail = document.getElementById("sb-drawer-email");
	drawerEmail?.setAttribute("href", contactHref());

	// Keep navigation outside the fading hero and the hidden reader intro.
	sequence.before(topbar);
	if (drawer) sequence.before(drawer);
	const setMenuOpen = (open: boolean, restoreFocus = true) => {
		if (!drawer || !menuBtn) return;
		drawer.classList.toggle("is-open", open);
		drawer.setAttribute("aria-hidden", String(!open));
		menuBtn.setAttribute("aria-expanded", String(open));
		menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
		if (open) drawerClose?.focus();
		else if (restoreFocus) menuBtn.focus();
	};

	document.querySelectorAll<HTMLAnchorElement>('a[data-section="book"]').forEach(link => {
		link.addEventListener("click", event => {
			if (reading && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) event.preventDefault();
		});
	});

	// The inline reader hides landing sections until reading mode ends.
	links.forEach(link => {
		if (!link.hash) return;
		link.addEventListener("click", event => {
			if (!reading || !book || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
			const target = document.getElementById(link.hash.slice(1));
			if (!target) return;
			event.preventDefault();
			leaveReader(target === sequence ? undefined : target);
			window.history.replaceState(null, "", link.href);
		});
	});

	menuBtn?.addEventListener("click", () => setMenuOpen(!drawer?.classList.contains("is-open")));
	drawerClose?.addEventListener("click", () => setMenuOpen(false));
	drawerBackdrop?.addEventListener("click", () => setMenuOpen(false));
	drawer?.querySelectorAll("a[href]").forEach(link => {
		link.addEventListener("click", () => setMenuOpen(false, false));
	});

	document.addEventListener("click", event => {
		if (!(event.target instanceof Element)) return;
		if (!event.target.closest("[data-sb-exit]")) return;
		event.preventDefault();
		leaveReader();
	});

	window.addEventListener("socialbook:leave", () => leaveReader());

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
				if (event.target instanceof Element && event.target.closest(".dock, .sb-drawer")) {
					event.stopImmediatePropagation();
					return;
				}
				// Scrolling up on the book's first page returns to the introduction.
				if (event.deltaY < -8 && book && book.getProgress() <= 0.02) {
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
				inDock: event.target instanceof Element && !!event.target.closest(".dock, .chapter-code, .sb-drawer"),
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
			if (book && book.getProgress() <= 0.02 && (dy > 70 || dx > 100)) {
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

	update();
	return (reader: Flipbook, surface: HTMLCanvasElement) => {
		book = reader;
		canvas = surface;
		schedule();
	};
}
