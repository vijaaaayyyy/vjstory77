import "./reader-island.css";
import type Flipbook from "./flipbook";
import { CHAPTERS, READ_PATH, isReaderPath, syncChapterUrl } from "./chapter-routes";

type Action = { label: string; icon: string; pages?: string; run: () => void };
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
	settings: svg('<path d="M4 7h16M4 12h16M4 17h16"/><circle cx="9" cy="7" r="2" fill="currentColor" stroke="none"/><circle cx="15" cy="12" r="2" fill="currentColor" stroke="none"/><circle cx="10" cy="17" r="2" fill="currentColor" stroke="none"/>'),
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

export function initDynamicIsland(flipbook: Flipbook, settings: DockContent) {
	const chapter = (label: string, icon: string, page: number, pages?: string): Action => ({
		label,
		icon,
		pages,
		run: () => {
			flipbook.goToPage(page);
			const destination = CHAPTERS.find(chapter => chapter.firstPage === page && chapter.title.toLowerCase() === label.toLowerCase())
				?? (label === "Contact Page" ? CHAPTERS.find(chapter => chapter.slug === "contact") : undefined);
			if (destination) syncChapterUrl(destination);
			else if (isReaderPath()) window.history.replaceState(null, "", READ_PATH);
		},
	});

	const sections: Section[] = [
		{ id: "home", label: "Home", icon: ICONS.home,
			run: () => document.getElementById("read-exit")?.click() },
		{ id: "chapters", label: "Chapters", icon: ICONS.book,
			actions: [
				chapter("Front Cover", ICONS.book, 0),
				...CHAPTERS.map(entry =>
					chapter(entry.title, ICONS.list, entry.firstPage, entry.pages)),
			] },
		{ id: "settings", label: "View", icon: ICONS.settings, content: settings },
	];

	const root = document.createElement("div");
	root.className = "dock";
	root.innerHTML = `<div class="dock-panel" id="dock-panel" role="region" hidden></div>
<nav class="dock-bar" aria-label="Reading controls"></nav>`;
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
			item.innerHTML = `<span class="dock-item-icon">${action.icon}</span><span class="dock-item-label"></span>`;
			item.querySelector(".dock-item-label")!.textContent = action.label;
			if (action.pages) {
				const pages = document.createElement("span");
				pages.className = "dock-item-pages";
				pages.textContent = action.pages;
				item.appendChild(pages);
			}
			item.addEventListener("click", () => {
				action.run();
				close();
			});
			panel.appendChild(item);
		}

		panel.hidden = false;
		const half = panel.offsetWidth / 2;
		const center = window.innerWidth / 2;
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
		if (!section.run) {
			tab.setAttribute("aria-expanded", "false");
			tab.setAttribute("aria-controls", "dock-panel");
		}
		tab.innerHTML = section.icon + '<span class="dock-tab-label"></span>';
		tab.querySelector(".dock-tab-label")!.textContent = section.label;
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
		if (event.key === "Escape" && openId) {
			event.stopPropagation();
			const tab = tabs.get(openId);
			close();
			tab?.focus();
		}
	});
	for (const type of ["pointerdown", "keydown"]) {
		root.addEventListener(type, event => {
			if (event instanceof KeyboardEvent && event.key === "Escape" && openId) {
				const tab = tabs.get(openId);
				close();
				tab?.focus();
			}
			event.stopPropagation();
		});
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
	const book = document.getElementById("book");
	const footer = document.getElementById("site-footer");
	if (!book) return;
	let last = "";
	const update = () => {
		const middle = innerHeight * 0.54;
		const reached = (el: Element | null) =>
			!!el && el.getBoundingClientRect().top <= middle;
		const area = reached(footer)
			? "footer"
			: reached(book)
				? "book"
				: "prompt";
		if (area === last) return;
		last = area;
		nav.hidden = area === "prompt";
		nav.dataset.area = area;
		nav.innerHTML = area === "book"
			? '<a href="#landing">Chat ↑</a><button class="open">Read</button><a href="#site-footer">About</a>'
			: '<a href="#landing">Top ↑</a><button class="open">Read</button><a href="https://github.com/vijaaaayyyy">GitHub ↗</a>';
		nav.querySelector(".open")?.addEventListener("click", () =>
			document.getElementById("landing-open")?.click(),
		);
	};
	window.addEventListener("scroll", update, { passive: true });
	window.addEventListener("resize", update);
	update();
}
