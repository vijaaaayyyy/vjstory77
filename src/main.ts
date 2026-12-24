import "./style.css";
import "./sections.css";
import Flipbook from "./flipbook";
import { initReveal } from "./reveal";
import { initChapterConsole } from "./chapter-console";
import { initDynamicIsland } from "./dynamic-island";
import { initPaperScroll } from "./paperScroll";
import { startLoader } from "./loader";
import { initLanding } from "./landing";
import { initReadingMode } from "./reading-mode";

declare global {
	interface Window {
		flipbook: Flipbook;
	}
}

document.addEventListener("DOMContentLoaded", () => {
	const containerEl = document.getElementById("flipbook-container");

	const pageWidth = 764;
	const pageHeight = 1080;
	if (!containerEl) {
		console.error("No container element found");
		return;
	}

	// TODO: replace this external asset host with your own when replacement
	// images/videos are available. Most page textures and all videos are still
	// loaded from here, so removing it now would break the required 3D book.
	const baseUrl = "https://qbject.github.io/tboq-assets";
	const _url = (path: string) => baseUrl + path;

	const intro = document.getElementById("intro") as HTMLDivElement;
	const loader = startLoader(intro);
	try {
	window.flipbook = new Flipbook({
		loadingManager: loader.manager,
		onSceneReady: loader.markSceneReady,
		onSceneError: loader.markFatal,
		containerEl,
		textureUrls: {
			pages: [
				"/img/pages/hhh-front-cover.png?v=1",
				"/img/pages/er-page-1.png?v=1",
				"/img/pages/sdfgh-page-2.png?v=1",
				_url("/img/pages/blank.jpg"),
				_url("/img/pages/blank.jpg"),
				_url("/img/pages/skills.jpg"),
				_url("/img/pages/interests.jpg"),
				_url("/img/pages/blank.jpg"),
				_url("/img/pages/journey.jpg"),
				_url("/img/pages/map-1.jpg"),
				_url("/img/pages/map-2.jpg"),
				"/img/pages/sdfg-spread-left.png?v=1",
				"/img/pages/sdfg-spread-right.png?v=1",
				"/img/pages/gv-spread-left.png?v=1",
				"/img/pages/gv-spread-right.png?v=1",
				_url("/img/pages/freelance.jpg"),
				_url("/img/pages/freelance-2.jpg"),
				_url("/img/pages/blank.jpg"),
				_url("/img/pages/projects.jpg"),
				_url("/img/pages/qyou.jpg"),
				_url("/img/pages/qyou-2.jpg"),
				_url("/img/pages/iq-tester.jpg"),
				_url("/img/pages/betting-tarot.jpg"),
				_url("/img/pages/autoposter.jpg"),
				_url("/img/pages/autoposter-2.jpg"),
				_url("/img/pages/export-robot.jpg"),
				_url("/img/pages/six-dot-bot.jpg"),
				_url("/img/pages/autoreply.jpg"),
				_url("/img/pages/time-recorder.jpg"),
				_url("/img/pages/fifteen-js.jpg"),
				_url("/img/pages/the-book.jpg"),
				_url("/img/pages/cover-back.jpg"),
			],
			spineInner: _url("/img/pages/spine.jpg"),
			spineOuter: _url("/img/pages/spine.jpg"),
			coverEdgeTB: _url("/img/pages/cover-edge-tb.jpg"),
			coverEdgeLR: _url("/img/pages/cover-edge-lr.jpg"),
			spineEdgeTB: _url("/img/pages/spine-edge-tb.jpg"),
			spineEdgeLR: _url("/img/pages/cover-edge-tb.jpg"),
		},
		pageEdgeColor: 0xd4b88f,
		pageWidth,
		pageHeight,
		coverThickness: 5,
		pageRootThickness: 5,
		pageThickness: 1,
		coverMarginX: 8,
		coverMarginY: 10,
		pageActiveAreas: [
			{
				faceIndex: 4,
				goToPage: 1,
				top: 267 / pageHeight,
				left: 382 / pageWidth,
				width: 76 / pageWidth,
				height: 48 / pageHeight,
				title: "About Me",
			},
			{
				faceIndex: 4,
				goToPage: 7,
				top: 318 / pageHeight,
				left: 382 / pageWidth,
				width: 59 / pageWidth,
				height: 34 / pageHeight,
				title: "Life",
			},
			{
				faceIndex: 4,
				goToPage: 14,
				top: 366 / pageHeight,
				left: 377 / pageWidth,
				width: 96 / pageWidth,
				height: 36 / pageHeight,
				title: "portfolio",
			},
			{
				faceIndex: 4,
				goToPage: 21,
				top: 707 / pageHeight,
				left: 291 / pageWidth,
				width: 81 / pageWidth,
				height: 55 / pageHeight,
				title: "social media",
			},
			{
					faceIndex: 4,
					goToPage: 28,
					top: 765 / pageHeight,
					left: 380 / pageWidth,
					width: 112 / pageWidth,
					height: 36 / pageHeight,
					title: "contact",
			},
			{
				faceIndex: 4,
				goToPage: 28,
				top: 819 / pageHeight,
				left: 287 / pageWidth,
				width: 86 / pageWidth,
				height: 50 / pageHeight,
				title: "EDU & EXP",
			},
			{
				faceIndex: 3,
				link: "https://github.com/vijaaaayyyy",
				top: 211 / pageHeight,
				left: 68 / pageWidth,
				width: 100 / pageWidth,
				height: 100 / pageHeight,
				title: "GitHub",
			},
			{
				faceIndex: 3,
				// simple spam crawler protection
				// TODO: replace this placeholder with your own obfuscated email.
				link: () =>
					atob(
						"=02bj5SZsBXbhhXZAxWah1WZtIXdvlnOvRHbpFWb"
							.split("")
							.reverse()
							.join(""),
					),
				top: 420 / pageHeight,
				left: 68 / pageWidth,
				width: 100 / pageWidth,
				height: 100 / pageHeight,
				title: "E-Mail",
			},
			// TODO: add your LinkedIn profile URL if you create one.
			{
				faceIndex: 3,
				top: 420 / pageHeight,
				left: 591 / pageWidth,
				width: 100 / pageWidth,
				height: 100 / pageHeight,
				title: "LinkedIn (not provided)",
			},
			// TODO: add your own employer/company URL for this printed link.
			{
				faceIndex: 13,
				top: 152 / pageHeight,
				left: 50 / pageWidth,
				width: 160 / pageWidth,
				height: 50 / pageHeight,
			},
			// TODO: add your Upwork profile URL if you create one.
			{
				faceIndex: 16,
				top: 264 / pageHeight,
				left: 400 / pageWidth,
				width: 190 / pageWidth,
				height: 50 / pageHeight,
			},
			{
				faceIndex: 18,
				link: "https://github.com/vijaaaayyyy",
				top: 820 / pageHeight,
				left: 365 / pageWidth,
				width: 115 / pageWidth,
				height: 50 / pageHeight,
			},
			// TODO: replace the printed project links below with your own URLs.
			{
				faceIndex: 21,
				top: 313 / pageHeight,
				left: 131 / pageWidth,
				width: 143 / pageWidth,
				height: 50 / pageHeight,
				title: "Project link — add your URL",
			},
			{
				faceIndex: 21,
				top: 313 / pageHeight,
				left: 288 / pageWidth,
				width: 143 / pageWidth,
				height: 50 / pageHeight,
				title: "Project demo — add your URL",
			},
			{
				faceIndex: 27,
				top: 313 / pageHeight,
				left: 131 / pageWidth,
				width: 143 / pageWidth,
				height: 50 / pageHeight,
				title: "Project link — add your URL",
			},
			{
				faceIndex: 29,
				top: 274 / pageHeight,
				left: 131 / pageWidth,
				width: 143 / pageWidth,
				height: 50 / pageHeight,
				title: "Project link — add your URL",
			},
			{
				faceIndex: 29,
				top: 274 / pageHeight,
				left: 288 / pageWidth,
				width: 143 / pageWidth,
				height: 50 / pageHeight,
				title: "Project demo — add your URL",
			},
			{
				faceIndex: 30,
				top: 351 / pageHeight,
				left: 131 / pageWidth,
				width: 143 / pageWidth,
				height: 50 / pageHeight,
				title: "Project link — add your URL",
			},
			{
				faceIndex: 30,
				link: ".",
				top: 351 / pageHeight,
				left: 288 / pageWidth,
				width: 143 / pageWidth,
				height: 50 / pageHeight,
			},
			{
				faceIndex: 19,
				video: _url("/video/qyou-demo.mp4"),
				top: 364 / pageHeight,
				left: 75 / pageWidth,
				width: 615 / pageWidth,
				height: 416 / pageHeight,
				title: "Watch the original demo (replacement pending)",
			},
			{
				faceIndex: 21,
				video: _url("/video/iq-tester-demo.mp4"),
				top: 399 / pageHeight,
				left: 50 / pageWidth,
				width: 664 / pageWidth,
				height: 365 / pageHeight,
				title: "Watch IQ Tester usage and features",
			},
			{
				faceIndex: 22,
				video: _url("/video/betting-tarot-demo.mp4"),
				top: 302 / pageHeight,
				left: 79 / pageWidth,
				width: 606 / pageWidth,
				height: 540 / pageHeight,
				title: "Watch Betting Tarot usage and features",
			},
			{
				faceIndex: 25,
				video: _url("/video/exportrobot-demo-saving.mp4"),
				top: 432 / pageHeight,
				left: 362 / pageWidth,
				width: 351 / pageWidth,
				height: 305 / pageHeight,
				title: "Watch how ExportRobot saves messages",
			},
			{
				faceIndex: 25,
				video: _url("/video/exportrobot-demo-browser.mp4"),
				top: 761 / pageHeight,
				left: 362 / pageWidth,
				width: 351 / pageWidth,
				height: 269 / pageHeight,
				title: "Watch how exported messages look in a browser",
			},
			{
				faceIndex: 26,
				video: _url("/video/six-dot-bot-demo.mp4"),
				top: 402 / pageHeight,
				left: 360 / pageWidth,
				width: 354 / pageWidth,
				height: 628 / pageHeight,
				title: "Watch Six Dot Bot usage and features",
			},
			{
				faceIndex: 27,
				video: _url("/video/autoreply-demo.mp4"),
				top: 410 / pageHeight,
				left: 50 / pageWidth,
				width: 664 / pageWidth,
				height: 354 / pageHeight,
				title: "Watch Autoreply configuration, usage and features",
			},
			{
				faceIndex: 28,
				video: _url("/video/time-recorder-demo.mp4"),
				top: 291 / pageHeight,
				left: 180 / pageWidth,
				width: 404 / pageWidth,
				height: 406 / pageHeight,
				title: "Watch Time Recorder usage and features",
			},
			{
				faceIndex: 29,
				video: _url("/video/fifteen-js-demo.mp4"),
				top: 365 / pageHeight,
				left: 99 / pageWidth,
				width: 567 / pageWidth,
				height: 629 / pageHeight,
				title: "Watch Fifteen.js usage and features",
			},
			{
				faceIndex: 30,
				video: _url("/video/the-book-demo.mp4"),
				top: 351 / pageHeight,
				left: 126 / pageWidth,
				width: 505 / pageWidth,
				height: 283 / pageHeight,
				// TODO: add a title/description for your own replacement video.
				title: "Watch the original demo (replacement pending)",
			},
			{
				faceIndex: 30,
				video: _url("/video/the-book-bloopers.mp4"),
				top: 742 / pageHeight,
				left: 126 / pageWidth,
				width: 505 / pageWidth,
				height: 280 / pageHeight,
				// TODO: add a title/description for your own replacement video.
				title: "Original behind-the-scenes demo (replacement pending)",
			},
			{
				faceIndex: 5,
				zoom: {
					top: 187 / pageHeight,
					left: 47 / pageWidth,
					width: 668 / pageWidth,
					height: 668 / pageHeight,
				},
				top: 0,
				left: 0,
				width: 1,
				height: 1,
				preserveDefaultCursor: true,
			},
		],
	});

	initChapterConsole(window.flipbook);
	initLanding(window.flipbook, containerEl);
	initReadingMode(window.flipbook, containerEl);

	/* View controls --------------------------------------------------------- */
	type ControlPair = {
		item: HTMLDivElement | null;
		button: HTMLButtonElement | null;
		drawer: HTMLDivElement | null;
	};

	const viewPanel = document.getElementById(
		"view-panel",
	) as HTMLDivElement;
	const zoomInput = document.getElementById(
		"camera-zoom",
	) as HTMLInputElement | null;
	const lightInput = document.getElementById(
		"spot-intensity",
	) as HTMLInputElement | null;
	const freeOrbitButton = document.getElementById(
		"free-orbit-button",
	) as HTMLButtonElement | null;
	const resetViewButton = document.getElementById(
		"reset-view-button",
	) as HTMLButtonElement | null;
	const fullscreenButton = document.getElementById(
		"fullscreen-button",
	) as HTMLButtonElement | null;

	const angle = document.querySelector<HTMLInputElement>("#camera-angle")!;
	const controlPairs: ControlPair[] = [
		{
			item: document.querySelector("#angle-item"),
			button: document.querySelector("#angle-button"),
			drawer: document.querySelector("#angle-drawer"),
		},
		{
			item: document.getElementById("zoom-item") as HTMLDivElement | null,
			button: document.getElementById("zoom-icon-button") as HTMLButtonElement | null,
			drawer: document.getElementById("zoom-drawer") as HTMLDivElement | null,
		},
		{
			item: document.getElementById("light-item") as HTMLDivElement | null,
			button: document.getElementById("light-icon-button") as HTMLButtonElement | null,
			drawer: document.getElementById("light-drawer") as HTMLDivElement | null,
		},
	];

	const clamp = (value: number, min: number, max: number) =>
		Math.min(max, Math.max(min, value));

	// Display zoom is an inverse of camera distance: larger number = closer view.
	const zoomToCameraDistance = (zoom: number) =>
		clamp(1.15 * Math.pow(0.95 / zoom, 0.8), 0.6, 1.6);
	const cameraDistanceToZoom = (distance: number) =>
		clamp(0.95 * Math.pow(1.15 / distance, 1.25), 0.5, 2);

	const setRangeFill = (input: HTMLInputElement) => {
		const min = Number(input.min);
		const max = Number(input.max);
		const percent = ((Number(input.value) - min) / (max - min)) * 100;
		input.style.setProperty("--fill", `${clamp(percent, 0, 100)}%`);
	};

	const syncControls = () => {
		angle.value = String(Math.round(window.flipbook.settings.cameraAngle * 180 / Math.PI));
		setRangeFill(angle);
		if (zoomInput) {
			const zoom = cameraDistanceToZoom(
				window.flipbook.settings.cameraDistance,
			);
			zoomInput.value = zoom.toFixed(2);
			setRangeFill(zoomInput);
		}

		if (lightInput) {
			lightInput.value = String(
				Math.round(window.flipbook.settings.spotLightIntensity),
			);
			setRangeFill(lightInput);
		}
	};

	const syncFreeView = () => {
			if (!freeOrbitButton) return;
			const on = window.flipbook.settings.freeView;
			freeOrbitButton.setAttribute("aria-checked", String(on));
			freeOrbitButton.classList.toggle("is-active", on);
		};

		const closeDrawers = () => {
		for (const pair of controlPairs) {
			if (pair.drawer) pair.drawer.hidden = true;
			pair.button?.setAttribute("aria-expanded", "false");
			pair.item?.classList.remove("is-active");
		}
	};

	const toggleDrawer = (active: ControlPair) => {
		const wasOpen = Boolean(active.drawer && !active.drawer.hidden);
		closeDrawers();
		if (wasOpen || !active.drawer) return;
		active.drawer.hidden = false;
		active.button?.setAttribute("aria-expanded", "true");
		active.item?.classList.add("is-active");
	};

	const paperCanvas = document.querySelector<HTMLCanvasElement>(".paper-canvas");
	if (paperCanvas && !matchMedia("(prefers-reduced-motion: reduce)").matches) initPaperScroll(paperCanvas);

	const lockBook = () => document.body.classList.add("ui-locked");

	const unlockBook = () => {
		closeDrawers();
		document.body.classList.remove("ui-locked");
	};

	window.addEventListener(
		"wheel",
		event => {
			if (document.body.classList.contains("ui-locked")) {
				event.stopImmediatePropagation();
			}
		},
		{ capture: true, passive: true },
	);

	fullscreenButton?.addEventListener("click", event => {
		event.stopPropagation();
		if (document.fullscreenElement) void document.exitFullscreen();
		else void document.documentElement.requestFullscreen?.();
	});

	for (const pair of controlPairs) {
		pair.button?.addEventListener("click", event => {
			event.stopPropagation();
			toggleDrawer(pair);
		});
	}

	zoomInput?.addEventListener("input", () => {
		const zoom = Number(zoomInput.value);
		window.flipbook.applySettings({
			cameraDistance: zoomToCameraDistance(zoom),
		});
		setRangeFill(zoomInput);
	});

	angle.addEventListener("input", () => {
		window.flipbook.applySettings({ cameraAngle: Number(angle.value) * Math.PI / 180 });
		setRangeFill(angle);
	});

	lightInput?.addEventListener("input", () => {
		const spotLightIntensity = Number(lightInput.value);
		window.flipbook.applySettings({ spotLightIntensity });
		setRangeFill(lightInput);
	});

	freeOrbitButton?.addEventListener("click", event => {
		event.stopPropagation();
		const next = !window.flipbook.settings.freeView;
		window.flipbook.applySettings({ freeView: next });
		freeOrbitButton.setAttribute("aria-checked", String(next));
		freeOrbitButton.classList.toggle("is-active", next);
	});

	resetViewButton?.addEventListener("click", event => {
		event.stopPropagation();
		window.flipbook.applySettings({ freeView: false, cameraDistance: 1.15, cameraAngle: Math.PI / 9, spotLightIntensity: 60 });
		freeOrbitButton?.setAttribute("aria-checked", "false");
		freeOrbitButton?.classList.remove("is-active");
		syncControls();
	});

	// Prevent book shortcuts/drag handlers from reacting to control interactions.
	const interactiveElements: (HTMLElement | null)[] = [
		viewPanel,
		zoomInput,
		lightInput,
		freeOrbitButton,
		resetViewButton,
	];
	for (const pair of controlPairs) {
		interactiveElements.push(pair.item, pair.button, pair.drawer);
	}
	for (const el of interactiveElements) {
		el?.addEventListener("pointerdown", event => event.stopPropagation());
		el?.addEventListener("keydown", event => event.stopPropagation());
	}

	initDynamicIsland(window.flipbook, {
		element: viewPanel,
		onOpen: () => {
				syncFreeView();
				syncControls();
				lockBook();
			},
		onClose: unlockBook,
	});

	initReveal();
	syncControls();
	loader.seal();
	} catch (error) {
		loader.markFatal(error);
	}
});
