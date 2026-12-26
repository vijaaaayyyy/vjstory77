import type Flipbook from "./flipbook";
import "./socialbook.css";

type ChatRole = "user" | "assistant";
type ChatMessage = { role: ChatRole; html: string };

const SPARK = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M12 2.5v19M2.5 12h19M5.2 5.2l13.6 13.6M18.8 5.2 5.2 18.8"/><circle cx="12" cy="12" r="2.1" fill="currentColor" stroke="none"/></svg>`;

const MESSAGES: ChatMessage[] = [
	{ role: "user", html: "Hey — who are you?" },
	{
		role: "assistant",
		html: "<p>I'm Vijay, a quantum software engineer. Most of my time goes into Python, C++, quantum and classical computing, and small experiments that probably shouldn't work — but do.</p>",
	},
	{ role: "user", html: "So this is your portfolio?" },
	{
		role: "assistant",
		html: "<p>Sort of. It's my personal website, built as a conversation instead of a menu. Keep scrolling and this chat takes over the whole screen.</p>",
	},
	{ role: "user", html: "And the book?" },
	{
		role: "assistant",
		html: "<p>That's the diary — <em>Hope on Him: The Social Diary of a Young Man</em>. Six chapters: About Me, Life, Portfolio, Social Media, Edu &amp; Exp, and Contact. Every chapter is a page you can turn.</p>",
	},
	{ role: "user", html: "What have you built?" },
	{
		role: "assistant",
		html: "<p>QYou, IQ Tester, Betting Tarot, AutoPoster, ExportRobot, Six Dot Bot, Autoreply, Time Recorder and Fifteen.js — with demos where the diary has them.</p>",
	},
	{ role: "user", html: "Why make it a book?" },
	{
		role: "assistant",
		html: "<p>Because a portfolio lists things, while a diary keeps them in order — messy parts included. Ready? Keep scrolling and the diary swings in from the right.</p>",
	},
];

const EXPAND_END = 0.16;
const CONVO_START = 0.2;
const CONVO_END = 0.9;
const REVEAL_SPAN = 0.035;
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
	const welcome = document.getElementById("sb-welcome");
	const thread = document.getElementById("sb-thread");
	const chatScroll = document.getElementById("sb-chat-scroll");
	const sendButton = document.getElementById("sb-send");
	const composerText = document.getElementById("sb-composer-text");
	const composerNote = document.getElementById("sb-composer-note");
	const caption = document.getElementById("sb-book-caption");
	const canvas = containerEl.querySelector<HTMLCanvasElement>("canvas.flipbook-canvas");
	if (
		!sequence ||
		!bookSection ||
		!frame ||
		!hero ||
		!topbar ||
		!welcome ||
		!thread ||
		!chatScroll ||
		!sendButton ||
		!composerText ||
		!composerNote ||
		!caption ||
		!canvas
	) {
		return;
	}

	const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
	let reading = document.body.classList.contains("reading");
	let raf = 0;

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

	if (reading) {
		book.setLandingRotation(0);
		placeReading();
		window.addEventListener("resize", schedule);
		queueMicrotask(schedule);
		return;
	}

	canvas.style.opacity = "0";

	const startAt = MESSAGES.map(
		(_, index) => CONVO_START + (index / (MESSAGES.length - 1)) * (CONVO_END - CONVO_START),
	);

	const messageEls = MESSAGES.map((message, index) => {
		const el = document.createElement("div");
		el.className = `sb-msg sb-msg--${message.role}`;
		el.dataset.index = String(index);
		el.hidden = true;
		if (message.role === "assistant") {
			el.innerHTML = `<span class="sb-avatar" aria-hidden="true">${SPARK}</span><div class="sb-msg-body">${message.html}</div>`;
		} else {
			el.innerHTML = `<div class="sb-msg-body">${message.html}</div>`;
		}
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
	const scrollToY = (top: number) =>
		window.scrollTo({ top, behavior: reduceMotion.matches ? "auto" : "smooth" });
	const scrollToChat = (progress: number) =>
		scrollToY(docTop(sequence) + clamp(progress, 0, 1) * chatTravel());
	const scrollToDiary = () => scrollToY(docTop(bookSection));

	const placeReveal = (progress: number) => {
		const vw = window.innerWidth;
		const vh = window.innerHeight;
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

	const update = () => {
		raf = 0;
		if (reading) {
			placeReading();
			return;
		}

		const rm = reduceMotion.matches;
		const vw = document.documentElement.clientWidth || window.innerWidth;
		const vh = window.innerHeight;

		const p = clamp(-sequence.getBoundingClientRect().top / chatTravel(), 0, 1);
		const e = rm ? (p >= EXPAND_END ? 1 : 0) : smooth(clamp(p / EXPAND_END, 0, 1));

		const cardW = Math.min(820, vw - 32);
		const cardH = Math.min(460, Math.max(356, vh * 0.5));
		const cardGap = Math.min(60, Math.max(28, vh * 0.055));
		const cardCenterY = vh - cardH / 2 - cardGap;
		const width = cardW + (vw - cardW) * e;
		const height = cardH + (vh - cardH) * e;
		const centerY = cardCenterY + (vh / 2 - cardCenterY) * e;
		frame.style.width = `${width.toFixed(1)}px`;
		frame.style.height = `${height.toFixed(1)}px`;
		frame.style.top = `${centerY.toFixed(1)}px`;
		frame.style.borderRadius = `${(26 * (1 - e)).toFixed(1)}px`;
		frame.dataset.state = e > 0.985 ? "full" : e > 0.05 ? "moving" : "card";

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
				el.hidden = true;
				el.style.opacity = "0";
				return;
			}
			visibleCount = index + 1;
			el.hidden = false;
			el.style.opacity = String(local);
			el.style.transform = `translate3d(0, ${((1 - local) * 12).toFixed(2)}px, 0)`;
		});

		const ctaLocal = rm ? (p >= CTA_AT ? 1 : 0) : clamp((p - CTA_AT) / 0.03, 0, 1);
		cta.hidden = ctaLocal <= 0;
		cta.style.opacity = String(ctaLocal);
		cta.style.transform = `translate3d(0, ${((1 - ctaLocal) * 8).toFixed(2)}px, 0)`;

		if (p > EXPAND_END * 0.9 && visibleCount > 0) {
			const offset = Math.max(0, thread.offsetHeight - chatScroll.clientHeight + 18);
			thread.style.transform = `translate3d(0, ${-offset.toFixed(1)}px, 0)`;
		} else {
			thread.style.transform = "translate3d(0, 0, 0)";
		}

		const note =
			p >= CTA_AT
				? "Keep scrolling — the diary opens next"
				: "Scroll, or press the arrow, to keep the conversation going";
		if (composerNote.textContent !== note) composerNote.textContent = note;
		const placeholder = p >= CONVO_END ? "The diary is ready." : "How can I help you today?";
		if (composerText.textContent !== placeholder) composerText.textContent = placeholder;

		const bp = clamp(-bookSection.getBoundingClientRect().top / bookTravel(), 0, 1);
		if (bp > 0.0005) {
			document.body.classList.remove("book-pending");
			placeReveal(bp);
			if (bp >= READER_AT) enterReader();
		} else {
			canvas.style.opacity = "0";
			book.setLandingRotation(0);
			caption.style.opacity = "0";
		}
	};

	sequence.querySelectorAll<HTMLElement>("[data-sb-scroll]").forEach(el => {
		el.addEventListener("click", event => {
			event.preventDefault();
			if (el.dataset.sbScroll === "diary") scrollToDiary();
			else scrollToChat(0);
		});
	});

	sequence.querySelectorAll<HTMLButtonElement>("[data-sb-jump]").forEach(button => {
		button.addEventListener("click", () => {
			const index = clamp(Number(button.dataset.sbJump ?? 0), 0, MESSAGES.length - 1);
			scrollToChat(startAt[index] + REVEAL_SPAN + 0.004);
		});
	});

	cta.addEventListener("click", scrollToDiary);

	sendButton.addEventListener("click", () => {
		const p = chatProgress();
		const nextIndex = startAt.findIndex(start => start + REVEAL_SPAN > p + 0.004);
		if (nextIndex === -1) scrollToDiary();
		else scrollToChat(startAt[nextIndex] + REVEAL_SPAN + 0.004);
	});

	window.addEventListener(
		"wheel",
		event => {
			if (document.body.classList.contains("reading")) {
				if (event.target instanceof Element && event.target.closest(".dock")) {
					event.stopImmediatePropagation();
					return;
				}
				event.preventDefault();
				return;
			}
			event.stopImmediatePropagation();
		},
		{ capture: true, passive: false },
	);

	window.addEventListener("scroll", schedule, { passive: true });
	window.addEventListener("resize", schedule);
	reduceMotion.addEventListener("change", schedule);
	schedule();
}
