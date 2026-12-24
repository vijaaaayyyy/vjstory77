// The first sheet starts fully rolled; the final sheet
// stays readable until the next section starts. No animated empty frames.
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const start = 0;
const end = (count: number) => Math.max(start, count - 0.16);
export const notePhase = (progress: number, count: number) =>
	start + clamp(progress) * (end(count) - start);
export const noteProgress = (index: number, count: number) =>
	clamp((index + 0.68 - start) / Math.max(0.001, end(count) - start));
