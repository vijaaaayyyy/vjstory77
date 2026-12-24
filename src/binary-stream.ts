// One continuous, reversible path shared by every paper and binary character.
export const smoothUnit = (n: number) => {
	const t = Math.max(0, Math.min(1, n));
	return t * t * (3 - 2 * t);
};

export function streamPoint(u: number, width: number, height: number) {
	const s = u - .5;
	return {
		x: s * width * 1.10,
		y: height * (1.06 * s + .19 * Math.sin(s * Math.PI * 4) * Math.cos(s * Math.PI)),
	};
}

// Repeat the same typewriter cycle for every paper. The binary stream is
// the connector; sheets themselves remain centered, with no diagonal travel.
export function paperState(t: number) {
	const open = smoothUnit((t - .06) / .29);
	const close = smoothUnit((t - .84) / .16);
	return {
		visible: t > 0 && t < 1,
		curl: Math.max(1 - open, close),
		typing: smoothUnit((t - .30) / .34),
		scale: .18 + .82 * open * (1 - close),
		rise: -.055 * (1 - open) + .055 * close,
	};
}

export function paintBinaryStream(
	context: CanvasRenderingContext2D, width: number, height: number, phase: number,
) {
	context.clearRect(0, 0, width, height);
	const count = Math.max(32, Math.ceil(Math.hypot(width, height) / 16));
	const pattern = "01001101011010010110101001100001";
	const offset = phase * 12;
	context.font = "500 " + (width < 600 ? 13 : 15) + "px monospace";
	context.textAlign = "center";
	context.textBaseline = "middle";
	for (let i = -2; i < count + 2; ++i) {
		const u = (i + offset % 1) / count;
		const p = streamPoint(u, width, height);
		const next = streamPoint(u + .001, width, height);
		context.save();
		context.translate(width / 2 + p.x, height / 2 - p.y);
		context.rotate(Math.atan2(p.y - next.y, next.x - p.x));
		const pulse = Math.exp(-Math.pow((u - (phase % 1)) / .11, 2));
		context.fillStyle = pulse > .45 || i % 5 === 0 ? "#b9e4c5" : "#86b9e3";
		context.globalAlpha = .50 + .48 * pulse;
		const index = ((i - Math.floor(offset)) % pattern.length + pattern.length) % pattern.length;
		context.fillText(pattern[index], 0, 0);
		context.restore();
	}
}
