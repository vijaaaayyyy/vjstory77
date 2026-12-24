import * as THREE from "three";
import IntroOverlay from "./intro-overlay";
import "./loader.css";

const MIN_DISPLAY_MS = 900;
const SLOW_LOAD_MS = 25000;
const STARTUP_ITEM = "book-initialization";

export function startLoader(container: HTMLDivElement) {
	const overlay = new IntroOverlay(container);
	const manager = new THREE.LoadingManager();
	const startedAt = performance.now();
	const errors = new Set<string>();
	let loaded = 0;
	let total = 0;
	let assetsLoaded = false;
	let sceneReady = false;
	let fontsReady = false;
	let fatal = false;
	let approvedFallback = false;
	let done = false;
	let sealed = false;
	let shown = 0;

	const status = container.querySelector<HTMLElement>(".loader-status")!;
	const count = container.querySelector<HTMLElement>(".loader-count")!;
	const actions = container.querySelector<HTMLElement>(".loader-actions")!;
	const retry = container.querySelector<HTMLButtonElement>(".loader-retry")!;
	const continueButton = container.querySelector<HTMLButtonElement>(".loader-continue")!;
	const background = Array.from(document.body.children).filter(
		(el): el is HTMLElement => el instanceof HTMLElement && el !== container && el.tagName !== "SCRIPT" && !el.inert,
	);
	background.forEach(el => { el.inert = true; });
	document.body.classList.add("book-loading");

	const blockScroll = (event: Event) => {
		event.preventDefault();
		event.stopImmediatePropagation();
	};
	window.addEventListener("wheel", blockScroll, { passive: false, capture: true });
	window.addEventListener("touchmove", blockScroll, { passive: false, capture: true });

	manager.itemStart(STARTUP_ITEM);
	manager.onProgress = (_url, completed, items) => {
		loaded = completed;
		total = items;
	};
	manager.onError = (url) => {
		errors.add(url);
		console.warn("Book asset unavailable:", url);
	};
	manager.onLoad = () => { assetsLoaded = true; };
	document.fonts.ready.then(() => { fontsReady = true; }, () => {
		errors.add("fonts");
		fontsReady = true;
	});
	retry.addEventListener("click", () => location.reload());
	continueButton.addEventListener("click", () => { approvedFallback = true; });

	const markSceneReady = () => { sceneReady = true; };
	const markFatal = (error: unknown) => {
		console.error("Unable to initialize the 3D book:", error);
		fatal = true;
	};
	const finish = () => {
		done = true;
		overlay.onProgress(1);
		count.textContent = "100%";
		background.forEach(el => { el.inert = false; });
		document.body.classList.remove("book-loading");
		window.removeEventListener("wheel", blockScroll, { capture: true });
		window.removeEventListener("touchmove", blockScroll, { capture: true });
		container.classList.add("is-done");
		container.setAttribute("aria-hidden", "true");
		container.inert = true;
	};
	const tick = () => {
		if (done) return;
		const elapsed = performance.now() - startedAt;
		const allReady = assetsLoaded && sceneReady && fontsReady && !fatal;
		const canFinish = allReady && (!errors.size || approvedFallback);
		const progress = total ? loaded / total : 0;
		const target = canFinish ? 1 : Math.min(0.95, progress * 0.95);
		shown += (target - shown) * 0.15;
		overlay.onProgress(shown);
		count.textContent = `${Math.min(99, Math.round(shown * 100))}%`;
		let message = "Loading book artwork";
		if (fatal) message = "The 3D book could not start. Please retry.";
		else if (allReady && errors.size && !approvedFallback) message = `${errors.size} asset${errors.size === 1 ? "" : "s"} could not load.`;
		else if (assetsLoaded && !sceneReady) message = "Preparing the 3D book";
		else if (assetsLoaded && !fontsReady) message = "Loading fonts";
		else if (canFinish) message = "Ready";
		else if (elapsed >= SLOW_LOAD_MS) message = "Still loading — some assets are taking longer.";
		if (status.textContent !== message) status.textContent = message;
		actions.hidden = !(fatal || elapsed >= SLOW_LOAD_MS || (allReady && errors.size));
		continueButton.hidden = !allReady || !errors.size || approvedFallback;
		if (canFinish && shown >= 0.99 && elapsed >= MIN_DISPLAY_MS) {
			finish();
			return;
		}
		requestAnimationFrame(tick);
	};
	requestAnimationFrame(tick);

	return {
		manager,
		markSceneReady,
		markFatal,
		seal() {
			if (sealed) return;
			sealed = true;
			manager.itemEnd(STARTUP_ITEM);
		},
	};
}
