export function initReveal() {
	const targets = document.querySelectorAll<HTMLElement>(".reveal");
	if (!("IntersectionObserver" in window)) {
		targets.forEach(el => el.classList.add("is-visible"));
		return;
	}

	const observer = new IntersectionObserver(
		entries => {
			for (const entry of entries) {
				if (!entry.isIntersecting) continue;
				entry.target.classList.add("is-visible");
				observer.unobserve(entry.target);
			}
		},
		{ threshold: 0.15 },
	);

	targets.forEach(el => observer.observe(el));
}
