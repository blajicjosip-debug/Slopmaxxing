export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const lerp = (t: number, [a, b]: [number, number], [c, d]: [number, number], ease: (x: number) => number = (x) => x) =>
	c + (d - c) * ease(clamp01((t - a) / (b - a || 1)));
export const smooth = (x: number) => x * x * (3 - 2 * x);
export const easeOut = (x: number) => 1 - (1 - x) ** 3;
export const easeIn = (x: number) => x ** 3;
/** Hash a string to a stable float in [0, 1). Deterministic, so preview and render match. */
export const rand = (seed: string) => {
	let h = 2166136261;
	for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
	h ^= h >>> 13;
	h = Math.imul(h, 0x5bd1e995);
	h ^= h >>> 15;
	return (h >>> 0) / 4294967296;
};
/** Stop-motion time: quantise seconds to `fps` steps (12 fps feels hand-animated). */
export const stepT = (t: number, fps = 12) => Math.floor(t * fps) / fps;
