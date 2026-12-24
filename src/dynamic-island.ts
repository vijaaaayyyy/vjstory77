import type Flipbook from "./flipbook";
import { CHAPTERS, READ_PATH, isReaderPath, syncChapterUrl } from "./chapter-routes";

type Action = { label: string; icon: string; run: () => void };
type DockContent = {
	element: HTMLElement;
	onOpen: () => void;
	onClose: () => void;
};

type Section = {
	id: string;
	label: string;
	icon: string;
	actions?: Action[];
	content?: DockContent;
	run?: () => void;
};

const svg = (body: string) =>
	`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;

const ICONS = {
	home: svg(
		'<path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4v-5.5H9V20H5a1 1 0 0 1-1-1z"/>',
	),
	quick: svg('<path d="M13 3 5 13.5h6L10 21l8-10.5h-6z"/>'),
	settings: svg(
		'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
	),
	contact: svg(
		'<path d="M4 6h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1z"/><path d="m3.5 7.5 8.5 6 8.5-6"/>',
	),
	book: svg(
		'<path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z"/><path d="M5 19.5A1.5 1.5 0 0 0 6.5 21H19v-3"/>',
	),
	list: svg('<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>'),
	user: svg('<circle cx="12" cy="8" r="4"/><path d="M4 20a8 8 0 0 1 16 0"/>'),
	heart: svg(
		'<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
	),
	folder: svg(
		'<path d="M3 7a1 1 0 0 1 1-1h5l2 2h8a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/>',
	),
	share: svg(
		'<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="m8.2 10.8 7.6-3.6M8.2 13.2l7.6 3.6"/>',
	),
	grad: svg(
		'<path d="m3 9 9-5 9 5-9 5z"/><path d="M7 11.5V16c0 1.2 2.2 2.5 5 2.5s5-1.3 5-2.5v-4.5"/>',
	),
	github: svg(
		'<path d="M9 19c-4.3 1.4-4.3-2.5-6-3m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12 12 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21"/>',
	),
	mail: svg(
		'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 7 8.5 6 8.5-6"/>',
	),
};

const copyText = async (text: string) => {
	try {
		await navigator.clipboard.writeText(text);
		return true;
	} catch {
		const field = document.createElement("textarea");
		field.value = text;
		field.style.position = "fixed";
		field.style.opacity = "0";
		document.body.appendChild(field);
		field.select();
		const copied = document.execCommand("copy");
		field.remove();
		return copied;
	}
};

const showToast = (message: string) => {
	const toast = document.createElement("div");
	toast.textContent = message;
	Object.assign(toast.style, {
		position: "fixed",
		left: "50%",
		bottom: "96px",
		transform: "translateX(-50%)",
		maxWidth: "90vw",
		padding: "10px 14px",
		borderRadius: "10px",
		background: "rgba(20, 20, 24, 0.92)",
		color: "#fff",
		font: "14px system-ui, sans-serif",
		wordBreak: "break-all",
		userSelect: "text",
		zIndex: "1000",
	});
	document.body.appendChild(toast);
	setTimeout(() => toast.remove(), 4000);
};

const shareCurrentLink = async () => {
	const url = window.location.href;
	if (navigator.share) {
		try {
			await navigator.share({ title: document.title, url });
			return;
		} catch (error) {
			if (error instanceof DOMException && error.name === "AbortError")
				return;
		}
	}
	const copied = await copyText(url);
	showToast(copied ? "Link copied" : url);
};

export function initDynamicIsland(flipbook: Flipbook, settings: DockContent) {
	const chapter = (label: string, icon: string, page: number): Action => ({
		label,
		icon,
		run: () => {
			flipbook.goToPage(page);
			const destination = CHAPTERS.find(chapter => chapter.firstPage === page && chapter.title.toLowerCase() === label.toLowerCase())
				?? (label === "Contact Page" ? CHAPTERS.find(chapter => chapter.slug === "contact") : undefined);
			if (destination) syncChapterUrl(destination);
			else if (isReaderPath()) window.history.replaceState(null, "", READ_PATH);
		},
	});

	const sections: Section[] = [
		{
			id: "home",
			label: "Home",
			icon: ICONS.home,
			actions: [
				{
					label: "Website Top",
					icon: ICONS.home,
					run: () => window.scrollTo({ top: 0, behavior: "smooth" }),
				},
				chapter("Front Cover", ICONS.book, 0),
				chapter("Contents", ICONS.list, 4),
			],
		},
		{
			id: "quick",
			label: "Quick Access",
			icon: ICONS.quick,
			actions: [
				chapter("About Me", ICONS.user, 1),
				chapter("Life", ICONS.heart, 4),
				chapter("Portfolio", ICONS.folder, 11),
				chapter("Social Media", ICONS.share, 19),
				chapter("EDU & EXP", ICONS.grad, 27),
			],
		},
		{
			id: "settings",
			label: "Settings",
			icon: ICONS.settings,
			content: settings,
		},
		{
			id: "contact",
			label: "Contact",
			icon: ICONS.contact,
			actions: [
				chapter("Contact Page", ICONS.contact, 35),
				{
					label: "GitHub",
					icon: ICONS.github,
					run: () =>
						window.open(
							"https://github.com/vijaaaayyyy",
							"_blank",
							"noopener",
						),
				},
			],
		},
		{
			id: "share",
			label: "Share",
			icon: ICONS.share,
			run: () => {
				void shareCurrentLink();
			},
		},
	];

	const root = document.createElement("div");
	root.className = "dock";
	root.innerHTML = `<div class="dock-panel" id="dock-panel" role="menu" hidden></div>
<nav class="dock-bar" aria-label="Main navigation"></nav>`;
	const panel = root.querySelector<HTMLDivElement>(".dock-panel")!;
	const bar = root.querySelector<HTMLElement>(".dock-bar")!;

	const tabs = new Map<string, HTMLButtonElement>();
	let openId: string | null = null;
	let openContent: DockContent | null = null;

	const close = () => {
		if (!openId) return;
		tabs.get(openId)?.setAttribute("aria-expanded", "false");
		tabs.get(openId)?.classList.remove("is-open");
		openId = null;
		if (openContent) {
			openContent.element.hidden = true;
			document.body.appendChild(openContent.element);
			openContent.onClose();
			openContent = null;
		}
		panel.classList.remove("is-open");
		panel.hidden = true;
	};

	const open = (section: Section, tab: HTMLButtonElement) => {
		close();
		openId = section.id;
		panel.innerHTML = "";
		panel.setAttribute("aria-label", section.label);

		const title = document.createElement("div");
		title.className = "dock-title";
		title.textContent = section.label;
		panel.appendChild(title);

		if (section.content) {
			panel.appendChild(section.content.element);
			section.content.element.hidden = false;
			openContent = section.content;
			section.content.onOpen();
		}

		for (const action of section.actions ?? []) {
			const item = document.createElement("button");
			item.type = "button";
			item.className = "dock-item";
			item.setAttribute("role", "menuitem");
			item.innerHTML = `<span class="dock-item-icon">${action.icon}</span><span class="dock-item-label"></span>`;
			item.querySelector(".dock-item-label")!.textContent = action.label;
			item.addEventListener("click", () => {
				action.run();
				close();
			});
			panel.appendChild(item);
		}

		panel.hidden = false;
		const tabRect = tab.getBoundingClientRect();
		const half = panel.offsetWidth / 2;
		const center = tabRect.left + tabRect.width / 2;
		const clamped = Math.min(
			Math.max(center, half + 12),
			window.innerWidth - half - 12,
		);
		panel.style.left = `${clamped}px`;
		panel.style.setProperty("--origin-x", `${center - clamped + half}px`);
		panel.classList.remove("is-open");
		void panel.offsetWidth;
		panel.classList.add("is-open");

		tab.setAttribute("aria-expanded", "true");
		tab.classList.add("is-open");
	};

	for (const section of sections) {
		const tab = document.createElement("button");
		tab.type = "button";
		tab.title = section.label;
		tab.className = "dock-tab";
		tab.setAttribute("aria-label", section.label);
		tab.setAttribute("aria-haspopup", "menu");
		tab.setAttribute("aria-expanded", "false");
		tab.setAttribute("aria-controls", "dock-panel");
		tab.innerHTML = section.icon;
		tab.addEventListener("click", event => {
			event.stopPropagation();
			if (section.run) {
				close();
				section.run();
			} else if (openId === section.id) close();
			else open(section, tab);
		});
		tabs.set(section.id, tab);
		bar.appendChild(tab);
	}

	document.addEventListener(
		"pointerdown",
		event => {
			if (openId && !root.contains(event.target as Node)) close();
		},
		true,
	);
	document.addEventListener("keydown", event => {
		if (event.key === "Escape") close();
	});
	for (const type of ["pointerdown", "keydown"]) {
		root.addEventListener(type, event => event.stopPropagation());
	}

	document.body.appendChild(root);
	document.getElementById("read-exit")?.addEventListener("click", close);
	window.addEventListener("popstate", close);
	initPageIsland();
}

// Show only the shortcuts relevant to the visible part of the portfolio.
function initPageIsland() {
	const nav = document.createElement("nav");
	nav.className = "page-island";
	nav.setAttribute("aria-label", "Page navigation");
	document.body.appendChild(nav);
	const book = document.getElementById("book")!;
	const paper = document.getElementById("paper-section")!;
	const notes = Array.from(paper.querySelectorAll("article"));
	const work = document.getElementById("work")!;
	const chapters = document.getElementById("chapters")!;
	const faq = document.getElementById("faq")!;
	const reduced = matchMedia("(prefers-reduced-motion: reduce)");
	let last = "";
	let current = 0;
	const behavior = () =>
		reduced.matches ? ("instant" as const) : ("smooth" as const);
	function jump(step: number) {
		const next = current + step;
		if (next < 0 || next >= notes.length) {
			(next < 0 ? book : work).scrollIntoView({ behavior: behavior() });
		} else if (reduced.matches)
			notes[next].scrollIntoView({ behavior: "instant" });
		else
			window.scrollTo({
				top:
					paper.offsetTop +
					((paper.offsetHeight - innerHeight) * (next + 0.66)) /
						(notes.length + 0.42),
				behavior: behavior(),
			});
	}
	const update = () => {
		const middle = innerHeight * 0.54;
		const reached = (el: Element) =>
			el.getBoundingClientRect().top <= middle;
		const area = reached(faq)
			? "footer"
			: reached(chapters)
				? "chapters"
				: reached(work)
					? "work"
					: reached(paper)
						? "notes"
						: reached(book)
							? "book"
							: "prompt";
		if (area !== last) {
			last = area;
			nav.hidden = area === "prompt";
			nav.dataset.area = area;
			const actions = {
				prompt: "",
				book: '<a href="#landing">Home</a><button class="open">Read</button><a href="#paper-section">Notes ↓</a>',
				notes: '<a href="#book">Book</a><button aria-label="Previous note">←</button><span></span><button aria-label="Next note">→</button><a href="#work">Work</a>',
				work: '<a href="#book">Book</a><a href="https://github.com/vijaaaayyyy">GitHub ↗</a><a href="#chapters">Chapters</a>',
				chapters:
					'<a href="#work">Work</a><button class="open">Read</button><a href="#faq">FAQ</a>',
				footer: '<a href="#landing">Top ↑</a><button class="open">Read</button><a href="https://github.com/vijaaaayyyy">GitHub ↗</a>',
			};
			nav.innerHTML = actions[area];
			nav
				.querySelector(".open")
				?.addEventListener("click", () =>
					document.getElementById("landing-open")!.click(),
				);
			if (area === "notes")
				nav.querySelectorAll("button").forEach(
					(btn, i) => (btn.onclick = () => jump(i ? 1 : -1)),
				);
		}
		if (area === "notes") {
			const phase =
				((scrollY - paper.offsetTop) /
					(paper.offsetHeight - innerHeight)) *
				(notes.length + 0.42);
			current = reduced.matches
				? Math.max(0, notes.filter(reached).length - 1)
				: Math.max(
						0,
						Math.min(notes.length - 1, Math.floor(phase - 0.16)),
					);
			nav.querySelector("span")!.textContent =
				current + 1 + " / " + notes.length;
		}
	};
	window.addEventListener("scroll", update, { passive: true });
	window.addEventListener("resize", update);
	update();
}
