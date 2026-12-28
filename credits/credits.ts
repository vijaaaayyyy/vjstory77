const play = document.querySelector<HTMLButtonElement>("#play")!;
const speed = document.querySelector<HTMLButtonElement>("#speed")!;
const restart = document.querySelector<HTMLButtonElement>("#restart")!;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let rate = 1;
let frame = 0;
let lastTime = 0;
let position = 0;
let timer = 0;

function pause() {
	clearTimeout(timer);
	timer = 0;
	cancelAnimationFrame(frame);
	frame = 0;
	play.textContent = "Play credits";
}

function tick(now: number) {
	const end = document.documentElement.scrollHeight - innerHeight;
	position += Math.min(80, now - lastTime) * 0.036 * rate;
	lastTime = now;
	window.scrollTo(0, position);
	if (position >= end) {
		pause();
		play.textContent = "Replay";
	} else {
		frame = requestAnimationFrame(tick);
	}
}

function start(fromTop = false) {
	pause();
	if (fromTop || scrollY + innerHeight >= document.documentElement.scrollHeight - 1) scrollTo(0, 0);
	position = scrollY;
	lastTime = performance.now();
	play.textContent = "Pause";
	frame = requestAnimationFrame(tick);
}

document.querySelector("footer")!.hidden = false;
play.onclick = () => (frame || timer) ? pause() : start();
restart.onclick = () => start(true);
speed.onclick = () => {
	rate = rate === 1 ? 2 : rate === 2 ? 0.5 : 1;
	speed.textContent = rate + "×";
	speed.setAttribute("aria-label", "Playback speed, " + rate + " times");
};
window.addEventListener("wheel", pause, { passive: true });
window.addEventListener("touchmove", pause, { passive: true });
window.addEventListener("pointerdown", event => {
	if (!(event.target instanceof Element && event.target.closest("footer"))) pause();
});
window.addEventListener("keydown", event => {
	if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", "Tab", "Escape"].includes(event.key)) pause();
	if (event.code === "Space" && event.target === document.body) {
		event.preventDefault();
		play.click();
	}
});
reduced.addEventListener("change", pause);
document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });
if (!reduced.matches && !location.hash && !scrollY && !document.hidden) {
	play.textContent = "Pause";
	timer = window.setTimeout(start, 2200);
}
export {};
