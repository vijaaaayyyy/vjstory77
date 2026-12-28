import "./style.css";
import "./sections.css";
import "./loader.css";
import "./reader-island.css";
import { isReaderPath } from "./chapter-routes";
import { initSocialbook } from "./socialbook";

const intro = document.querySelector<HTMLDivElement>("#intro")!;
const direct = isReaderPath();
if (direct) document.body.classList.add("reading");
else document.querySelector(".book-pin")?.append(intro);

const connect = initSocialbook();
let started = false;
function loadDiary() {
	if (started) return;
	started = true;
	intro.hidden = false;
	import("./main").then(({ startBook }) => startBook(direct, connect)).catch(error => {
		console.error("Diary module unavailable", error);
		intro.querySelector(".loader-status")!.textContent = "Could not load the diary.";
		intro.querySelector<HTMLElement>(".loader-actions")!.hidden = false;
		intro.querySelector<HTMLElement>(".loader-continue")!.hidden = true;
		intro.querySelector(".loader-retry")?.addEventListener("click", () => location.reload());
	});
}

if (direct || location.hash === "#book" || !("IntersectionObserver" in window)) {
	loadDiary();
} else {
	const observer = new IntersectionObserver(entries => {
		if (!entries.some(entry => entry.isIntersecting)) return;
		observer.disconnect();
		loadDiary();
	}, { rootMargin: "850px 0px" });
	observer.observe(document.getElementById("book")!);
	document.querySelector(".journey-next")?.addEventListener("click", loadDiary, { once: true });
}
