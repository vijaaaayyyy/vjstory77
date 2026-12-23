import * as THREE from "three";
import IntroOverlay from "./intro-overlay";
import "./loader.css";

const MIN_DISPLAY_MS = 1600;
const FORCE_DISMISS_MS = 20000;
const PROGRESS_EASE = 0.12;

export function startLoader(container: HTMLDivElement) {
	const overlay = new IntroOverlay(container);
	const manager = new THREE.LoadingManager();
	const startedAt = performance.now();

	let target = 0;
	let shown = 0;
	let assetsLoaded = false;
	let sceneReady = false;
	let fontsReady = false;
	let forced = false;
	let done = false;

	const blockInput = (event: Event) => {
		event.preventDefault();
		event.stopImmediatePropagation();
	};
	window.addEventListener("wheel", blockInput, { passive: false, capture: true });
	window.addEventListener("touchmove", blockInput, { passive: false, capture: true });

	manager.onProgress = (_url, loaded, total) => {
		target = Math.max(target, total ? loaded / total : 1);
	};
	manager.onLoad = () => {
		target = 1;
		assetsLoaded = true;
		requestAnimationFrame(() => requestAnimationFrame(() => (sceneReady = true)));
	};

	document.fonts.ready.then(() => (fontsReady = true));
	setTimeout(() => (forced = true), FORCE_DISMISS_MS);

	const finish = () => {
		done = true;
		window.removeEventListener("wheel", blockInput, { capture: true });
		window.removeEventListener("touchmove", blockInput, { capture: true });
		container.classList.add("is-done");
		container.setAttribute("aria-hidden", "true");
	};

	const tick = () => {
		if (done) return;
		shown += (target - shown) * PROGRESS_EASE;
		overlay.onProgress(shown);

		const elapsed = performance.now() - startedAt;
		const ready = assetsLoaded && sceneReady && fontsReady && shown > 0.99;
		if (forced || (ready && elapsed >= MIN_DISPLAY_MS)) {
			finish();
			return;
		}
		requestAnimationFrame(tick);
	};
	requestAnimationFrame(tick);

	return { manager };
}
