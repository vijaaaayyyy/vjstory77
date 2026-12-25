/* Scroll-driven AI conversation that introduces Vijay and his portfolio
   before the 3D book. Purely presentational: no network calls, no uploads. */

export type ChatBeat = {
	role: "ai" | "user";
	text: string;
	label?: string;
};

export const CHAT_BEATS: ChatBeat[] = [
	{
		role: "ai",
		label: "4 files received",
		text: "Got them — toys.png, chapter-2.png, contents.png and heart.png. These are sample pages from VJ Story, the 3D diary Vijay built as his portfolio. Keep scrolling and I’ll walk you through all of it.",
	},
	{ role: "user", text: "Start with who’s behind this." },
	{
		role: "ai",
		text: "Hi, I’m Vijay. I like figuring out how things work — from the way an algorithm sorts a list to the way a page bends as you turn it. I’m exploring Python, C++, data structures and algorithms as I work toward becoming a quantum software engineer.",
	},
	{ role: "user", text: "So what are these four files?" },
	{
		role: "ai",
		text: "They’re previews from the diary: toys.png and chapter-2.png come from Chapter 2, Life — childhood memories and the moments that shaped me. contents.png is the six-chapter contents page. heart.png is a heart made of leaves, drawn for the pages. Nothing is uploaded anywhere; they’re just samples.",
	},
	{ role: "user", text: "Tell me about the work you’ve built." },
	{
		role: "ai",
		text: "Two projects are featured. Cricket Review is a replay tool for local matches: it keeps the last two minutes of video ready so you can replay a close call, slow it to 0.25× and step through it frame by frame from a phone or webcam. The Interactive Diary is this site itself — the 3D book, page curls and scroll animation, built with TypeScript and Three.js.",
	},
	{ role: "user", text: "And the things you’re learning?" },
	{
		role: "ai",
		text: "Two small experiments show how I think. A bubble-sort visualizer compares adjacent values and moves the largest to the end, one step at a time — starting from a tiny example and following the data. A four-bit switch shows how classical bits represent a number in binary, which is where the move toward qubits begins.",
	},
	{ role: "user", text: "What’s actually inside the diary?" },
	{
		role: "ai",
		text: "Six chapters across 43 pages: About me (1–3), Life (4–11), Portfolio (11–18), Social media (19–26), Education & experience (27–34), and Contact (35–43). Every page, illustration and bit of writing in the book is mine.",
	},
	{ role: "user", text: "Does the prompt send anything to an AI?" },
	{
		role: "ai",
		text: "No. The prompt at the top is a playful challenge, not a live model. The arrow only scrolls to the book, and this conversation is prepared to explain the portfolio — no files, messages or data are uploaded.",
	},
	{ role: "user", text: "How do I read the book when I get there?" },
	{
		role: "ai",
		text: "Keep scrolling — the 3D book is right below this chat. Scroll to turn pages, drag the book to rotate it, or choose “Full screen reader” for a closer look. Inside the reader you can pick a chapter, zoom, adjust brightness, and press Escape or “Exit reading” to come back.",
	},
	{ role: "user", text: "What’s next for you?" },
	{
		role: "ai",
		text: "From bits to qubits: building up classical algorithms while exploring what changes when you compute with qubits. That’s the story in these pages. Scroll on — the book is ready when you are.",
	},
];

export function chatCursor(progress: number, beats: number): number {
	return Math.max(0, Math.min(1, progress)) * (beats + 1);
}

export function chatBeatEnter(cursor: number, beat: number): number {
	return Math.max(0, Math.min(1, cursor - beat));
}

export function initChatScroll() {
	const section = document.getElementById("chat");
	const messages = document.getElementById("chat-messages");
	const typing = section?.querySelector<HTMLElement>(".chat-typing");
	const progressBar = section?.querySelector<HTMLElement>(".chat-progress span");
	if (!section || !messages || !typing) return;

	const first = messages.querySelector<HTMLElement>(".chat-msg--user");
	const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
	const nodes = CHAT_BEATS.map((beat, index) => {
		const el = document.createElement("article");
		el.className = `chat-msg chat-msg--${beat.role}`;
		el.dataset.beat = String(index + 1);

		const avatar = document.createElement("div");
		avatar.className = "chat-avatar";
		avatar.setAttribute("aria-hidden", "true");
		avatar.textContent = beat.role === "ai" ? "✳" : "V";

		const content = document.createElement("div");
		content.className = "chat-content";
		const bubble = document.createElement("div");
		bubble.className = `chat-bubble chat-bubble--${beat.role}`;
		if (beat.label) {
			const label = document.createElement("span");
			label.className = "chat-label";
			label.textContent = beat.label;
			bubble.append(label);
		}
		const text = document.createElement("p");
		text.className = "chat-text";
		text.textContent = beat.text;
		bubble.append(text);
		content.append(bubble);
		el.append(avatar, content);
		messages.append(el);
		return { el, text, full: beat.text };
	});

	// Typing indicator travels with the conversation as it climbs.
	messages.append(typing);

	let raf = 0;
	const update = () => {
		raf = 0;
		if (reduceMotion.matches) {
			section.classList.add("chat-static");
			section.style.removeProperty("height");
			section.style.removeProperty("--chat-grow");
			section.style.removeProperty("--chat-progress");
			messages.style.removeProperty("transform");
			nodes.forEach(({ el, text, full }) => {
				text.textContent = full;
				el.style.removeProperty("--enter");
			});
			typing.hidden = true;
			return;
		}

		section.classList.remove("chat-static");
		typing.hidden = false;
		const total = nodes.length + 1;
		section.style.height = `${total * 56}svh`;

		const bounds = section.getBoundingClientRect();
		const travel = Math.max(1, bounds.height - section.querySelector<HTMLElement>(".chat-pin")!.offsetHeight);
		const progress = Math.max(0, Math.min(1, -bounds.top / travel));
		const cursor = chatCursor(progress, nodes.length);
		const grow = Math.min(1, progress / 0.08);
		section.style.setProperty("--chat-grow", grow.toFixed(4));
		section.style.setProperty("--chat-progress", progress.toFixed(4));
		section.classList.toggle("is-sent", cursor >= 0.45);
		progressBar?.style.setProperty("--chat-progress", progress.toFixed(4));

		let stackHeight = (first?.offsetHeight ?? 0) + 20;
		let typingShown = false;
		nodes.forEach(({ el, text, full }, index) => {
			const beat = index + 1;
			const enter = chatBeatEnter(cursor, beat);
			const type = Math.min(1, enter / 0.82);
			const length = Math.round(full.length * type);
			text.textContent = length >= full.length ? full : full.slice(0, length);
			el.style.setProperty("--enter", enter.toFixed(4));
			stackHeight += el.offsetHeight * enter + 20;
			const fraction = cursor - beat;
			if (!typingShown && fraction > -0.12 && fraction < 0.02 && progress < 0.99) {
				typingShown = true;
			}
		});
		typing.style.opacity = typingShown ? "1" : "0";

		const thread = section.querySelector<HTMLElement>(".chat-thread");
		if (thread) {
			const offset = Math.max(0, stackHeight - thread.clientHeight + 12);
			messages.style.transform = `translate3d(0, ${(-offset).toFixed(2)}px, 0)`;
		}
	};

	const schedule = () => {
		if (!raf) raf = requestAnimationFrame(update);
	};
	window.addEventListener("scroll", schedule, { passive: true });
	window.addEventListener("resize", schedule);
	reduceMotion.addEventListener("change", schedule);
	update();
}
