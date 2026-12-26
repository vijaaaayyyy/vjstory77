import type Flipbook from "./flipbook";
import { isReaderPath } from "./chapter-routes";
import {
	answerFor,
	contactHref,
	FALLBACK_ANSWER,
	fallbackFor,
	plainText,
	SCRIPTED,
	type ChatMessage,
} from "./socialbook-story";
import "./socialbook.css";

const SPARK = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M12 2.5v19M2.5 12h19M5.2 5.2l13.6 13.6M18.8 5.2 5.2 18.8"/><circle cx="12" cy="12" r="2.1" fill="currentColor" stroke="none"/></svg>`;

const EXPAND_END = 0.16;
const CONVO_START = 0.2;
const CONVO_END = 0.9;
const REVEAL_SPAN = 0.052;
const REVEAL_FEATHER = 2.8;
const SEND_AT = 0.48;
const CTA_AT = 0.925;
const READER_AT = 0.965;

const clamp = (value: number, min: number, max: number) =>
	Math.min(max, Math.max(min, value));
const smooth = (t: number) => t * t * (3 - 2 * t);
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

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
	const composerBox = composer?.querySelector<HTMLElement>(".sb-composer-box");
	const typingPreview = document.getElementById("sb-composer-typing");
	const sendIndicator = document.getElementById("sb-send");
	const composerWho = composer?.querySelector<HTMLElement>(".sb-composer-who");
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
	let geoKey = "";
	let cardGeometry = { cardW: 0, cardH: 0, cardCenterY: 0 };
	let lastExpand = -1;
	let lastPinnedTop = -1;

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
	const scriptedQuestions = SCRIPTED.map(message => plainText(message.html));
	const firstQuestion = scriptedQuestions[0].split(/[.!?]/)[0] || scriptedQuestions[0];
	const defaultPlaceholder = "Ask about his projects, quantum, PQC, or roles";
	input.placeholder = firstQuestion;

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

	const createMessageEl = (message: ChatMessage) => {
		if (message.role === "assistant") return createAssistantRow(message.html);
		const el = createUserRow("");
		const body = el.querySelector<HTMLElement>(".sb-msg-body");
		if (body) body.innerHTML = message.html;
		return el;
	};

	/** Wrap each word in a reveal span while preserving inline HTML markup. */
	const prepareReveal = (body: HTMLElement): HTMLElement[] => {
		const steps: HTMLElement[] = [];
		const walker = document.createTreeWalker(
			body,
			NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT,
		);
		let node = walker.nextNode();
		while (node) {
			if (node.nodeType === Node.TEXT_NODE) {
				const textNode = node as Text;
				const text = textNode.nodeValue ?? "";
				if (text.trim()) {
					const frag = document.createDocumentFragment();
					for (const part of text.split(/(\s+)/)) {
						if (!part) continue;
						if (/^\s+$/.test(part)) {
							frag.appendChild(document.createTextNode(part));
						} else {
							const span = document.createElement("span");
							span.className = "sb-word";
							span.textContent = part;
							frag.appendChild(span);
							steps.push(span);
						}
					}
					const next = walker.nextNode();
					textNode.replaceWith(frag);
					node = next;
					continue;
				}
				} else if (
				(node as HTMLElement).matches?.(".sb-card, .sb-shots, .sb-tags, .sb-links, .sb-files, .sb-star")
			) {
				// Structured blocks reveal as one unit; skip their inner text.
				const decor = node as HTMLElement;
				decor.classList.add("sb-reveal-step");
				steps.push(decor);
				let next = walker.nextSibling();
				while (!next && walker.parentNode() && walker.currentNode !== body) {
					next = walker.nextSibling();
				}
				node = next;
				continue;
			}
			node = walker.nextNode();
		}
		return steps;
	};

	const messageEls = SCRIPTED.map((message, index) => {
		const el = createMessageEl(message);
		el.dataset.index = String(index);
		el.hidden = true;
		thread.appendChild(el);
		return el;
	});
	const revealSteps = messageEls.map(el =>
		prepareReveal(el.querySelector<HTMLElement>(".sb-msg-body") ?? el),
	);
	const completed = new Set<number>();

	/** Continuous fade + rise for each word, quantized finely so scroll feels fluid. */
	const setStepReveal = (step: HTMLElement, amount: number) => {
		const q = Math.round(clamp(amount, 0, 1) * 200) / 200;
		if (step.dataset.reveal === String(q)) return;
		step.dataset.reveal = String(q);
		step.style.opacity = String(q);
		step.style.transform = `translate3d(0, ${((1 - q) * 0.3).toFixed(3)}em, 0)`;
	};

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
		// Return to the end of the chat so "Back to chat" lands in the conversation.
		scrollToY(docTop(bookSection) - 2, true);
		lastVisible = -1;
		followThread = true;
		schedule();
		window.setTimeout(() => {
			sequence.querySelector<HTMLElement>(".sb-brand")?.focus({ preventScroll: true });
		}, 0);
	};

	/* Topic jumps & email fallback ----------------------------------------- */

	const scrollToLatest = (force = false, animate = false) => {
		if (!force && !followThread) return;
		if (chatScroll.clientHeight <= 0) return;
		lastPinnedTop = -1;
		if (animate && !reduceMotion.matches) {
			chatScroll.scrollTo({ top: chatScroll.scrollHeight, behavior: "smooth" });
		} else {
			chatScroll.scrollTop = chatScroll.scrollHeight;
		}
	};

	let emailCard: HTMLElement | null = null;
	const showEmailFallback = (openMail = false) => {
		if (!emailCard) {
			emailCard = document.createElement("div");
			emailCard.className = "sb-email-card";
			emailCard.innerHTML =
				'<p>This chat only covers Vijay&apos;s story. For anything else, write to him directly.</p>' +
				`<a href="${contactHref()}">Email Vijay <span aria-hidden="true">↗</span></a>`;
			thread.appendChild(emailCard);
		}
		emailCard.hidden = false;
		followThread = true;
		scrollToLatest(true, true);
		if (openMail) window.location.href = contactHref();
	};

	/** Visitors don't type questions: chips jump to an existing scripted Q&A. */
	const jumpToIndex = (index: number) => {
		if (index < 0 || index >= messageEls.length) {
			showEmailFallback(true);
			return;
		}
		emailCard?.setAttribute("hidden", "");
		scrollToChat(startAt[index] + REVEAL_SPAN * (SEND_AT + 0.12));
	};

	chatScroll.addEventListener(
		"scroll",
		() => {
			// During the scripted word-by-word reveal the chat viewport is
			// positioned by scroll progress, not by manual chat scrolling.
			if (chatProgress() < CTA_AT) {
				followThread = true;
				return;
			}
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
		const nextGeoKey = `${Math.round(vw)}x${Math.round(vh)}:${shortLandscape}`;
		if (nextGeoKey !== geoKey) {
			geoKey = nextGeoKey;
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
			cardGeometry = { cardW, cardH, cardCenterY };
			lastExpand = -1;
		}
		if (Math.abs(e - lastExpand) > 0.0004 || lastExpand < 0) {
			lastExpand = e;
			const { cardW, cardH, cardCenterY } = cardGeometry;
			frame.style.width = `${(cardW + (vw - cardW) * e).toFixed(1)}px`;
			frame.style.height = `${(cardH + (vh - cardH) * e).toFixed(1)}px`;
			frame.style.top = `${(cardCenterY + (vh / 2 - cardCenterY) * e).toFixed(1)}px`;
			frame.style.borderRadius = `${(36 * (1 - e)).toFixed(1)}px`;
		}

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

		if (p < CONVO_START - 0.03 && completed.size) completed.clear();

		const placeholder = p < startAt[0] ? firstQuestion : defaultPlaceholder;
		if (input.placeholder !== placeholder) input.placeholder = placeholder;
		let visibleCount = 0;
		let activeLocal = 0;
		let typingQuestion: string | null = null;
		let aboutToSend = false;
		messageEls.forEach((el, index) => {
			const local = rm
				? p >= startAt[index]
					? 1
					: 0
				: clamp((p - startAt[index]) / REVEAL_SPAN, 0, 1);
			if (local <= 0) {
				if (!el.hidden) el.hidden = true;
				return;
			}
			visibleCount = index + 1;
			activeLocal = local;
			const steps = revealSteps[index];
			const full = completed.has(index) || local >= 1;
			if (SCRIPTED[index].role === "user") {
				// Vijay's questions type into the composer first, then send.
				const sent = full || local >= SEND_AT;
				if (!sent) {
					el.hidden = true;
					const typed = clamp(local / SEND_AT, 0, 1);
					typingQuestion = scriptedQuestions[index].slice(
						0,
						Math.ceil(typed * scriptedQuestions[index].length),
					);
					aboutToSend = typed > 0.85;
					return;
				}
				if (el.hidden) el.hidden = false;
				const sendIn = full
					? 1
					: smooth(clamp((local - SEND_AT) / (1 - SEND_AT), 0, 1));
				steps.forEach(step => setStepReveal(step, sendIn));
				el.style.transform = `translate3d(0, ${((1 - sendIn) * 10).toFixed(2)}px, 0)`;
				return;
			}
			if (el.hidden) el.hidden = false;
			const feather = clamp(REVEAL_FEATHER / Math.max(1, steps.length), 0.04, 0.55);
			const staggerSpan = 1 - feather;
			steps.forEach((step, i) => {
				const start = steps.length > 1 ? (i / (steps.length - 1)) * staggerSpan : 0;
				const wordIn = full
					? 1
					: smooth(clamp((local - start) / feather, 0, 1));
				setStepReveal(step, wordIn);
			});
			const rowIn = full ? 1 : smooth(clamp(local * 5, 0, 1));
			el.style.transform = `translate3d(0, ${((1 - rowIn) * 10).toFixed(2)}px, 0)`;
		});

		if (typingPreview) {
			// A visitor drafting their own question owns the composer.
			const visitorDrafting = document.activeElement === input || input.value.length > 0;
			const isTyping = typingQuestion !== null && !visitorDrafting;
			typingPreview.hidden = !isTyping;
			input.hidden = isTyping;
			if (isTyping) typingPreview.textContent = typingQuestion;
			const who = isTyping ? "Vijay" : "Ask";
			if (composerWho && composerWho.textContent !== who) composerWho.textContent = who;
			composerBox?.classList.toggle("is-typing", isTyping);
			sendIndicator?.classList.toggle("is-sending", aboutToSend);
		}

		const ctaLocal = rm ? (p >= CTA_AT ? 1 : 0) : clamp((p - CTA_AT) / 0.03, 0, 1);
		cta.hidden = ctaLocal <= 0;
		cta.style.opacity = String(ctaLocal);
		cta.style.transform = `translate3d(0, ${((1 - ctaLocal) * 8).toFixed(2)}px, 0)`;

		const full = state === "full";
		const becameFull = full && !wasFull;
		if (becameFull) followThread = true;
		if (full) {
			if (p < CTA_AT && visibleCount > 0) {
				const activeEl = messageEls[visibleCount - 1];
				// While Vijay is typing in the composer, keep the chat pinned to
				// the bottom so the typing bar and latest reply stay in view.
				if (activeEl.hidden || activeLocal >= 1) {
					const latest = chatScroll.scrollHeight;
					if (Math.abs(latest - lastPinnedTop) > 0.5) {
						lastPinnedTop = latest;
						chatScroll.scrollTop = latest;
					}
				} else {
					const top =
						activeEl.getBoundingClientRect().top -
						chatScroll.getBoundingClientRect().top +
						chatScroll.scrollTop -
						16;
					chatScroll.scrollTop = Math.max(0, top);
				}
			} else if (becameFull || (visibleCount !== lastVisible && followThread)) {
				scrollToLatest(true);
			}
		} else {
			followThread = true;
			if (chatScroll.scrollTop !== 0) chatScroll.scrollTop = 0;
		}
		lastVisible = visibleCount;

		const note =
			p >= CTA_AT
				? "Ask like an interviewer would · anything I can't verify goes to Vijay's inbox"
				: state === "full"
					? "Vijay vs. the AI — scroll to follow the audit, or ask your own question"
					: "Scroll and the audit takes over the screen";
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
		const emailLink = event.target.closest<HTMLElement>("[data-sb-email]");
		if (emailLink) {
			event.preventDefault();
			showEmailFallback(true);
			return;
		}
		const jumpButton = event.target.closest<HTMLElement>("[data-sb-jump]");
		if (jumpButton) {
			event.preventDefault();
			jumpToIndex(Number(jumpButton.dataset.sbJump));
		}
	});

	// A tap/click completes the full reply for the current question instead of
	// waiting for the scroll-driven word-by-word reveal to finish.
	const completeReply = (index: number) => {
		if (index < 0 || index >= messageEls.length) return;
		const qaStart = SCRIPTED[index].role === "assistant" ? index - 1 : index;
		const qaEnd = SCRIPTED[index].role === "user" ? index + 1 : index;
		for (let i = qaStart; i <= qaEnd; i++) {
			if (i >= 0 && i < messageEls.length) completed.add(i);
		}
		schedule();
	};

	document.addEventListener("click", event => {
		if (reading || drawer?.classList.contains("is-open")) return;
		if (!(event.target instanceof Element) || !pin.contains(event.target)) return;
		if (
			event.target.closest(
				"button, a, input, textarea, select, label, .dock, .sb-drawer, .chapter-code, [contenteditable='true']",
			)
		) {
			return;
		}
		const msg = event.target.closest<HTMLElement>(".sb-msg[data-index]");
		if (msg) {
			completeReply(Number(msg.dataset.index));
			return;
		}
		const p = chatProgress();
		let active = -1;
		for (let i = 0; i < messageEls.length; i++) {
			if (p >= startAt[i]) active = i;
		}
		if (active >= 0) completeReply(active);
	});

	diaryShortcut?.addEventListener("click", scrollToDiary);
	cta.addEventListener("click", scrollToDiary);
	document.getElementById("sb-chat-back")?.addEventListener("click", () => {
		scrollToY(docTop(sequence), true);
	});

	const advanceConversation = () => {
		const p = chatProgress();
		const nextIndex = startAt.findIndex(start => start + REVEAL_SPAN > p + 0.004);
		if (nextIndex === -1) scrollToDiary();
		else scrollToChat(startAt[nextIndex] + REVEAL_SPAN + 0.004);
	};

	/* Visitor questions ------------------------------------------------------ */

	let answering = false;
	const syncSendState = () => {
		sendIndicator?.classList.toggle("is-ready", input.value.trim().length > 0);
		schedule();
	};

	const askQuestion = (raw: string) => {
		const question = raw.trim().slice(0, 240);
		if (!question || answering) return;
		answering = true;
		revealConversation();
		emailCard?.setAttribute("hidden", "");

		const userRow = createUserRow(question, " sb-msg--live sb-msg--visitor");
		thread.insertBefore(userRow, cta);
		const typingRow = createAssistantRow(
			'<span class="sb-typing-dots" role="status" aria-label="AI is checking Vijay&apos;s files"><i></i><i></i><i></i></span>',
			" sb-msg--typing",
		);
		thread.insertBefore(typingRow, cta);
		followThread = true;
		requestAnimationFrame(() => scrollToLatest(true, true));

		const answer = answerFor(question);
		const html = answer === FALLBACK_ANSWER ? fallbackFor(question) : answer;
		window.setTimeout(
			() => {
				const reply = createAssistantRow(html, " sb-msg--live");
				reply.setAttribute("aria-live", "polite");
				typingRow.replaceWith(reply);
				answering = false;
				followThread = true;
				requestAnimationFrame(() => scrollToLatest(true, true));
			},
			reduceMotion.matches ? 0 : 650,
		);
	};

	input.addEventListener("input", syncSendState);
	input.addEventListener("focus", schedule);
	input.addEventListener("blur", schedule);

	// Typed questions get a live answer; an empty send advances the scripted audit.
	composer.addEventListener("submit", event => {
		event.preventDefault();
		const value = input.value;
		if (!value.trim()) {
			advanceConversation();
			return;
		}
		input.value = "";
		syncSendState();
		askQuestion(value);
	});

	sequence.addEventListener("click", event => {
		if (!(event.target instanceof Element)) return;
		const ask = event.target.closest<HTMLElement>("[data-sb-ask]");
		if (!ask) return;
		event.preventDefault();
		askQuestion(ask.dataset.sbAsk ?? ask.textContent ?? "");
	});

	topicsButton?.addEventListener("click", () => {
		if (frame.dataset.state !== "full") {
			revealConversation();
			return;
		}
		const collapsed = suggestBar.classList.toggle("is-collapsed");
		topicsButton.setAttribute("aria-expanded", String(!collapsed));
	});

	for (const el of [composer, topicsButton, diaryShortcut, document.getElementById("sb-chat-back"), ...sequence.querySelectorAll<HTMLElement>("[data-sb-scroll]")]) {
		el?.addEventListener("keydown", event => {
			if (event instanceof KeyboardEvent && event.key !== "Escape") {
				event.stopPropagation();
			}
		});
	}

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
				// Scrolling up on the book's first page returns to the chat.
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
				// Let the browser handle wheel scrolling natively for smooth
				// momentum; only stop other window-level handlers from stealing it.
				if (canScroll) {
					event.stopImmediatePropagation();
					return;
				}
			}
			event.stopImmediatePropagation();
		},
		{ capture: true, passive: false },
	);

	// On touch devices, a swipe down or right from the book's cover returns
	// to the chat (desktop uses wheel-up; both also have "Back to chat").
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
