// Complete one full, reversible rotation over the pinned homepage section.
export function landingTurnRadians(progress: number, disabled = false) {
	if (disabled) return 0;
	const t = Math.max(0, Math.min(1, progress / 0.85));
	const eased = t * t * (3 - 2 * t);
	return eased * Math.PI * 2;
}
