export function initCardPanels(cards: HTMLAnchorElement[], reduced: MediaQueryList) {
	for (const card of cards) {
		card.addEventListener("pointermove", event => {
			if (event.pointerType !== "mouse" || reduced.matches) return;
			const rect = card.getBoundingClientRect();
			const x = (event.clientX - rect.left) / rect.width - .5;
			const y = (event.clientY - rect.top) / rect.height - .5;
			card.style.setProperty("--tilt", `rotateX(${-y * 13}deg) rotateY(${x * 16}deg)`);
		});
		card.addEventListener("pointerleave", () => card.style.removeProperty("--tilt"));

		const panel = document.getElementById(card.getAttribute("aria-controls") ?? "");
		if (!(panel instanceof HTMLDialogElement)) continue;
		const motion = (closing: boolean) => {
			const from = card.getBoundingClientRect();
			const to = panel.getBoundingClientRect();
			const x = from.left + from.width / 2 - to.left - to.width / 2;
			const y = from.top + from.height / 2 - to.top - to.height / 2;
			return panel.animate([
				{ transform: `translate(${x}px,${y}px) scale(${Math.min(.8, from.width / to.width)})`, opacity: 0 },
				{ transform: "none", opacity: 1 },
			], {
				duration: reduced.matches ? 0 : closing ? 180 : 300,
				direction: closing ? "reverse" : "normal",
				easing: "cubic-bezier(.22,.74,.32,1)",
			});
		};
		let closing = false;
		const dismiss = () => {
			if (closing) return;
			closing = true;
			motion(true).onfinish = () => {
				panel.close();
				closing = false;
				card.focus({ preventScroll: true });
			};
		};
		card.addEventListener("click", event => {
			if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
			event.preventDefault();
			panel.showModal();
			panel.scrollTop = 0;
			motion(false);
		});
		panel.querySelector("button")?.addEventListener("click", dismiss);
		panel.addEventListener("cancel", event => {
			event.preventDefault();
			dismiss();
		});
		panel.addEventListener("click", event => {
			if (event.target === panel) dismiss();
		});
	}
}
