import type Flipbook from "./flipbook";
import { isReaderPath } from "./chapter-routes";
import { answerFor, SCRIPTED, type ChatMessage } from "./socialbook-story";
import "./socialbook.css";

const SPARK = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M12 2.5v19M2.5 12h19M5.2 5.2l13.6 13.6M18.8 5.2 5.2 18.8"/><circle cx="12" cy="12" r="2.1" fill="currentColor" stroke="none"/></svg>`;

const EXPAND_END = 0.16;
const CONVO_START = 0.2;
const CONVO_END = 0.9;
const REVEAL_SPAN = 0.035;
const CTA_AT = 0.925;
const READER_AT = 0.965;
const MAX_QUESTION_LENGTH = 200;
const TYPING_DELAY = 520;

const clamp = (value: number, min: number, max: number) =>
	Math.min(max, Math.max(min, value));
const smooth = (t: number) => t * t * (3 - 2 * t);
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const wait = (ms: number) =>
	new Promise<void>(resolve => window.setTimeout(resolve, ms));

export function initSocialbook(book: Flipbook, containerEl: HTMLElement) {
	const sequence = document.getElementById("socialbook");
	const bookSection = document.getElementById("book");
	const frame = document.getElementById("sb-frame");
	const hero = document.getElementById("sb-hero");
	const topbar = sequence?.querySelector<HTMLElement>(".sb-topbar");
	const pin = sequence?.querySelector<HTMLElement>(".sb-pin");
	const welcome = document.getElementById("sb-welcome");
	const welcomeTitle = document.getElementById("sb-welcome-title");
	const suggestBar = sequence?.querySelector<HTMLElement>(".sb-chat-suggest");
	const thread = document.getElementById("sb-thread");
	const chatScroll = document.getElementById("sb-chat-scroll");
	const composer = document.getElementById("sb-composer") as HTMLFormElement | null;
	const input = document.getElementById("sb-input") as HTMLInputElement | null;
	const topicsButton = document.getElementById("sb-topics");
	const diaryShortcut = document.getElementById("sb-diary-shortcut");
	const composerNote = document.getElementById("sb-composer-note");
	const caption = document.getElementById("sb-book-caption");
	const canvas = containerEl.querySelector<HTMLCanvasElement>("canvas.flipbook-canvas");
	if (
		!sequence ||
		!bookSection ||
		!frame ||
		!hero ||
		!topbar ||
		!pin ||
		!welcome ||
		!suggestBar ||
		!thread ||
		!chatScroll ||
		!composer ||
		!input ||
		!composerNote ||
		!caption ||
		!canvas
	) {
		return;
	}

	const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
	let reading = document.body.classList.contains("reading");
	let raf = 0;
	let followThread = true;
	let lastVisible = -1;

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

	// The chat lives inside the sticky pin, so its visible box — not
	// window.innerHeight — is the real "full screen" on mobile browsers.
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

	const startAt = SCRIPTED.map(
		(_, index) => CONVO_START + (index / (SCRIPTED.length - 1)) * (CONVO_END - CONVO_START),
	);

	const createAssistantRow = (html: string, extraClass = "") => {
		const el = document.createElement("div");
		el.className = `sb-msg sb-msg--assistant${extraClass}`;
		el.innerHTML = `<span class="sb-avatar" aria-hidden="true">${SPARK}</span><div class="sb-msg-body">${html}</div>`;
		return el;
	};

	const createUserRow = (text: string, extraClass = "") => {
		const el = document.createElement("div");
		el.className = `sb-msg sb-msg--user${extraClass}`;
		const body = document.createElement("div");
		body.className = "sb-msg-body";
		body.textContent = text;
		el.appendChild(body);
		return el;
	};

	const createMessageEl = (message: ChatMessage) =>
		message.role === "assistant"
			? createAssistantRow(message.html)
			: createUserRow(message.html);

	const messageEls = SCRIPTED.map((message, index) => {
		const el = createMessageEl(message);
		el.dataset.index = String(index);
		el.hidden = true;
		thread.appendChild(el);
		return el;
	});

	const cta = document.createElement("button");
	cta.type = "button";
	cta.className = "sb-thread-cta";
	cta.hidden = true;
	cta.innerHTML = `Open the diary <span aria-hidden="true">↓</span>`;
	thread.appendChild(cta);

	const docTop = (el: HTMLElement) => el.getBoundingClientRect().top + window.scrollY;
	const chatTravel = () => Math.max(1, sequence.offsetHeight - window.innerHeight);
	const bookTravel = () => Math.max(1, bookSection.offsetHeight - window.innerHeight);
	const chatProgress = () =>
		clamp(-sequence.getBoundingClientRect().top / chatTravel(), 0, 1);
	const scrollToY = (top: number, immediate = false) =>
		window.scrollTo({
			top,
			behavior: immediate || reduceMotion.matches ? "auto" : "smooth",
		});
	const scrollToChat = (progress: number) =>
		scrollToY(docTop(sequence) + clamp(progress, 0, 1) * chatTravel());
	const scrollToDiary = () => scrollToY(docTop(bookSection));
	const revealConversation = () => {
		if (chatProgress() < CTA_AT - 0.01) {
			scrollToY(docTop(sequence) + (CTA_AT + 0.034) * chatTravel(), true);
		}
	};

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
		canvas.style.opacity = String(clamp(progress / 0.05, 0, 1));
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
		window.scrollTo({ top: 0, behavior: "auto" });
		lastVisible = -1;
		followThread = true;
		schedule();
		window.setTimeout(() => {
			sequence.querySelector<HTMLElement>(".sb-brand")?.focus({ preventScroll: true });
		}, 0);
	};

	/* Live questions ------------------------------------------------------- */

	const pendingQuestions: string[] = [];
	let answering = false;
	let typingEl: HTMLElement | null = null;

	const scrollToLatest = (force = false) => {
		if (!force && !followThread) return;
		if (chatScroll.clientHeight <= 0) return;
		chatScroll.scrollTop = chatScroll.scrollHeight;
	};

	const showTyping = () => {
		typingEl = createAssistantRow(
			`<span class="sb-typing-dots" role="status" aria-label="Typing a reply"><i></i><i></i><i></i></span>`,
			" sb-msg--typing",
		);
		thread.appendChild(typingEl);
		scrollToLatest(true);
	};

	const finishTypingWith = (answer: string) => {
		const el = createAssistantRow(answer, " sb-msg--live");
		if (typingEl) {
			typingEl.replaceWith(el);
			typingEl = null;
		} else {
			thread.appendChild(el);
		}
		scrollToLatest(true);
	};

	const drainQuestions = async () => {
		if (answering) return;
		answering = true;
		while (pendingQuestions.length) {
			const question = pendingQuestions.shift()!;
			thread.appendChild(createUserRow(question, " sb-msg--live"));
			scrollToLatest(true);
			await wait(200);
			showTyping();
			await wait(TYPING_DELAY);
			finishTypingWith(answerFor(question));
			await wait(120);
		}
		answering = false;
	};

	const ask = (question: string) => {
		const text = question.trim().slice(0, MAX_QUESTION_LENGTH);
		if (!text) return;
		followThread = true;
		revealConversation();
		pendingQuestions.push(text);
		void drainQuestions();
	};

	chatScroll.addEventListener(
		"scroll",
		() => {
			const distance =
				chatScroll.scrollHeight - chatScroll.clientHeight - chatScroll.scrollTop;
			followThread = distance < 48;
		},
		{ passive: true },
	);

	/* Scroll-driven landing, chat and book reveal --------------------------- */

	const update = () => {
		raf = 0;
		if (reading) {
			placeReading();
			return;
		}

		const rm = reduceMotion.matches;
		const { width: vw, height: vh } = visibleViewport();

		const p = clamp(-sequence.getBoundingClientRect().top / chatTravel(), 0, 1);
		const e = rm ? (p >= EXPAND_END ? 1 : 0) : smooth(clamp(p / EXPAND_END, 0, 1));

		const compact = vh < 640;
		// On landscape phones there is no room for hero + card, so the card
		// starts right under the top bar and takes the space instead.
		const shortLandscape = compact && vh < 520;
		if (!shortLandscape && hero.style.display) hero.style.display = "";
		const cardW = Math.min(1100, vw - (vw < 480 ? 24 : 32));
		const heroBottom = shortLandscape
			? topbar.offsetTop + topbar.offsetHeight
			: hero.offsetTop + hero.offsetHeight;
		const cardGapTop = compact ? 18 : 28;
		const cardGapBottom = Math.min(48, Math.max(compact ? 16 : 22, vh * 0.045));
		const freeHeight = vh - heroBottom - cardGapTop - cardGapBottom;
		const cardH = Math.min(660, Math.max(300, freeHeight));
		const cardCenterY = Math.min(
			vh - cardH / 2 - cardGapBottom,
			heroBottom + cardGapTop + cardH / 2,
		);
		const width = cardW + (vw - cardW) * e;
		const height = cardH + (vh - cardH) * e;
		const centerY = cardCenterY + (vh / 2 - cardCenterY) * e;
		frame.style.width = `${width.toFixed(1)}px`;
		frame.style.height = `${height.toFixed(1)}px`;
		frame.style.top = `${centerY.toFixed(1)}px`;
		frame.style.borderRadius = `${(36 * (1 - e)).toFixed(1)}px`;

		const state = e > 0.985 ? "full" : e > 0.05 ? "moving" : "card";
		const wasFull = frame.dataset.state === "full";
		frame.dataset.state = state;

		const showHero = !shortLandscape || state === "full";
		if (showHero) {
			if (hero.style.display) hero.style.display = "";
		} else {
			hero.style.display = "none";
		}

		const heroOut = clamp(p / (EXPAND_END * 0.8), 0, 1);
		hero.style.opacity = String(1 - heroOut);
		hero.style.visibility = heroOut >= 0.999 ? "hidden" : "visible";
		hero.style.transform = `translate3d(0, ${(-22 * heroOut).toFixed(1)}px, 0)`;
		hero.style.pointerEvents = heroOut > 0.35 ? "none" : "";

		const topbarOut = clamp(p / (EXPAND_END * 0.6), 0, 1);
		topbar.style.opacity = String(1 - topbarOut);
		topbar.style.pointerEvents = topbarOut >= 0.999 ? "none" : "";

		const welcomeOut = clamp((p - (CONVO_START - 0.03)) / 0.03, 0, 1);
		welcome.style.opacity = String(1 - welcomeOut);
		welcome.style.visibility = welcomeOut >= 0.999 ? "hidden" : "visible";
		welcome.style.pointerEvents = welcomeOut > 0.5 ? "none" : "";

		let visibleCount = 0;
		messageEls.forEach((el, index) => {
			const local = rm
				? p >= startAt[index]
					? 1
					: 0
				: clamp((p - startAt[index]) / REVEAL_SPAN, 0, 1);
			if (local <= 0) {
				if (!el.hidden) {
					el.hidden = true;
					el.style.opacity = "0";
				}
				return;
			}
			visibleCount = index + 1;
			if (el.hidden) {
				el.hidden = false;
			}
			el.style.opacity = String(local);
			el.style.transform = `translate3d(0, ${((1 - local) * 12).toFixed(2)}px, 0)`;
		});

		const ctaLocal = rm ? (p >= CTA_AT ? 1 : 0) : clamp((p - CTA_AT) / 0.03, 0, 1);
		cta.hidden = ctaLocal <= 0;
		cta.style.opacity = String(ctaLocal);
		cta.style.transform = `translate3d(0, ${((1 - ctaLocal) * 8).toFixed(2)}px, 0)`;

		const full = state === "full";
		const becameFull = full && !wasFull;
		if (becameFull) followThread = true;
		if (full) {
			if (becameFull || (visibleCount !== lastVisible && followThread)) {
				scrollToLatest(true);
			}
		} else {
			followThread = true;
			if (chatScroll.scrollTop !== 0) chatScroll.scrollTop = 0;
		}
		lastVisible = visibleCount;

		const note =
			p >= CTA_AT
				? "Ask anything — or scroll once more to open the diary"
				: state === "full"
					? "Scroll to keep the conversation going · or ask your own question"
					: "Ask a question — or scroll and the chat takes over";
		if (composerNote.textContent !== note) composerNote.textContent = note;

		const bp = clamp(-bookSection.getBoundingClientRect().top / bookTravel(), 0, 1);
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

	sequence.addEventListener("click", event => {
		if (!(event.target instanceof Element)) return;
		const askButton = event.target.closest<HTMLElement>("[data-sb-ask]");
		if (askButton) {
			event.preventDefault();
			ask(askButton.dataset.sbAsk ?? askButton.textContent ?? "");
		}
	});

	diaryShortcut?.addEventListener("click", scrollToDiary);
	cta.addEventListener("click", scrollToDiary);

	const advanceConversation = () => {
		const p = chatProgress();
		const nextIndex = startAt.findIndex(start => start + REVEAL_SPAN > p + 0.004);
		if (nextIndex === -1) scrollToDiary();
		else scrollToChat(startAt[nextIndex] + REVEAL_SPAN + 0.004);
	};

	const submitComposer = () => {
		const value = input.value.trim();
		if (value) {
			input.value = "";
			ask(value);
		} else {
			advanceConversation();
		}
	};

	composer.addEventListener("submit", event => {
		event.preventDefault();
		submitComposer();
	});

	input.addEventListener("keydown", event => {
		if (event.key !== "Enter") return;
		// CJK IMEs use Enter to confirm a composition; Safari also reports
		// keyCode 229 on that final confirming keydown.
		if (event.isComposing || event.keyCode === 229) return;
		event.preventDefault();
		submitComposer();
	});

	topicsButton?.addEventListener("click", () => {
		if (frame.dataset.state !== "full") {
			revealConversation();
			return;
		}
		const collapsed = suggestBar.classList.toggle("is-collapsed");
		topicsButton.setAttribute("aria-expanded", String(!collapsed));
	});

	for (const el of [composer, topicsButton, diaryShortcut, ...sequence.querySelectorAll<HTMLElement>("[data-sb-scroll]")]) {
		el?.addEventListener("keydown", event => {
			if (event instanceof KeyboardEvent && event.key !== "Escape") {
				event.stopPropagation();
			}
		});
	}

	document.addEventListener("click", event => {
		if (!(event.target instanceof Element)) return;
		if (!event.target.closest("[data-sb-exit]")) return;
		event.preventDefault();
		leaveReader();
	});

	window.addEventListener("socialbook:leave", leaveReader);

	document.addEventListener("keydown", event => {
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
				event.preventDefault();
				return;
			}
			if (
				frame.dataset.state === "full" &&
				event.target instanceof Node &&
				chatScroll.contains(event.target)
			) {
				const delta = event.deltaMode === 1 ? event.deltaY * 16 : event.deltaY;
				const canScroll =
					delta > 0
						? chatScroll.scrollTop + chatScroll.clientHeight < chatScroll.scrollHeight - 1
						: delta < 0 && chatScroll.scrollTop > 1;
				if (canScroll) {
					event.preventDefault();
					event.stopImmediatePropagation();
					chatScroll.scrollTop += delta;
					return;
				}
			}
			event.stopImmediatePropagation();
		},
		{ capture: true, passive: false },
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
