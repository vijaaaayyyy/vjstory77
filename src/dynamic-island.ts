import type Flipbook from "./flipbook";

type Action = { label: string; icon: string; run: () => void; pressedId?: string };
type Section = { id: string; label: string; icon: string; actions: Action[] };

const svg = (body: string) =>
	`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;

const ICONS = {
	home: svg('<path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4v-5.5H9V20H5a1 1 0 0 1-1-1z"/>'),
	quick: svg('<path d="M13 3 5 13.5h6L10 21l8-10.5h-6z"/>'),
	settings: svg('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
	contact: svg('<path d="M4 6h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1z"/><path d="m3.5 7.5 8.5 6 8.5-6"/>'),
	book: svg('<path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z"/><path d="M5 19.5A1.5 1.5 0 0 0 6.5 21H19v-3"/>'),
	list: svg('<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>'),
	user: svg('<circle cx="12" cy="8" r="4"/><path d="M4 20a8 8 0 0 1 16 0"/>'),
	heart: svg('<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>'),
	folder: svg('<path d="M3 7a1 1 0 0 1 1-1h5l2 2h8a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/>'),
	share: svg('<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="m8.2 10.8 7.6-3.6M8.2 13.2l7.6 3.6"/>'),
	grad: svg('<path d="m3 9 9-5 9 5-9 5z"/><path d="M7 11.5V16c0 1.2 2.2 2.5 5 2.5s5-1.3 5-2.5v-4.5"/>'),
	orbit: svg('<path d="M7 8 4 12l3 4M17 8l3 4-3 4M9 15l6-6"/>'),
	reset: svg('<path d="M7 7.5H4.5V5M4.8 7.2A7 7 0 1 0 6 5.7"/>'),
	expand: svg('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'),
	github: svg('<path d="M9 19c-4.3 1.4-4.3-2.5-6-3m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12 12 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21"/>'),
	mail: svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 7 8.5 6 8.5-6"/>'),
};

const EMAIL_ENCODED = "=02bj5SZsBXbhhXZAxWah1WZtIXdvlnOvRHbpFWb";
const decodeEmail = () =>
	atob(EMAIL_ENCODED.split("").reverse().join(""));

export function initDynamicIsland(flipbook: Flipbook) {
	const clickExisting = (id: string) =>
		document.getElementById(id)?.click();

	const chapter = (label: string, icon: string, page: number): Action => ({
		label,
		icon,
		run: () => flipbook.goToPage(page),
	});

	const sections: Section[] = [
		{
			id: "home",
			label: "Home",
			icon: ICONS.home,
			actions: [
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
			actions: [
				{
					label: "Free View",
					icon: ICONS.orbit,
					pressedId: "free-orbit-button",
					run: () => clickExisting("free-orbit-button"),
				},
				{
					label: "Reset View",
					icon: ICONS.reset,
					run: () => clickExisting("reset-view-button"),
				},
				{
					label: "Fullscreen",
					icon: ICONS.expand,
					run: () => {
						if (document.fullscreenElement) void document.exitFullscreen();
						else void document.documentElement.requestFullscreen?.();
					},
				},
			],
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
				{
					label: "E-Mail",
					icon: ICONS.mail,
					run: () => {
						window.location.href = decodeEmail();
					},
				},
			],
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

	const close = () => {
		if (!openId) return;
		tabs.get(openId)?.setAttribute("aria-expanded", "false");
		tabs.get(openId)?.classList.remove("is-open");
		openId = null;
		panel.classList.remove("is-open");
		panel.hidden = true;
	};

	const syncPressed = () => {
		panel
			.querySelectorAll<HTMLButtonElement>("[data-pressed-id]")
			.forEach(btn => {
				const src = document.getElementById(btn.dataset.pressedId!);
				const on = src?.getAttribute("aria-pressed") === "true";
				btn.classList.toggle("is-on", on);
				btn.setAttribute("aria-checked", String(on));
			});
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

		for (const action of section.actions) {
			const item = document.createElement("button");
			item.type = "button";
			item.className = "dock-item";
			item.setAttribute("role", "menuitem");
			item.innerHTML = `<span class="dock-item-icon">${action.icon}</span><span class="dock-item-label"></span>`;
			item.querySelector(".dock-item-label")!.textContent = action.label;
			if (action.pressedId) item.dataset.pressedId = action.pressedId;
			item.addEventListener("click", () => {
				action.run();
				if (action.pressedId) syncPressed();
				else close();
			});
			panel.appendChild(item);
		}

		// Center the panel over the tapped icon, clamped to the viewport.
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
		syncPressed();
	};

	for (const section of sections) {
		const tab = document.createElement("button");
		tab.type = "button";
		tab.className = "dock-tab";
		tab.setAttribute("aria-label", section.label);
		tab.setAttribute("aria-haspopup", "menu");
		tab.setAttribute("aria-expanded", "false");
		tab.setAttribute("aria-controls", "dock-panel");
		tab.innerHTML = section.icon;
		tab.addEventListener("click", event => {
			event.stopPropagation();
			if (openId === section.id) close();
			else open(section, tab);
		});
		tabs.set(section.id, tab);
		bar.appendChild(tab);
	}

	document.addEventListener("click", event => {
		if (openId && !root.contains(event.target as Node)) close();
	});
	document.addEventListener("keydown", event => {
		if (event.key === "Escape") close();
	});
	for (const type of ["pointerdown", "keydown"]) {
		root.addEventListener(type, event => event.stopPropagation());
	}

	document.body.appendChild(root);
}
