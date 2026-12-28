// src/lib/engine/field/eye.ts
type Match = { id: number; s: number; flip: boolean; view: number };
let worker: Worker | undefined;
let last = 0;
let answer: ((r: Match[] | null) => void) | null = null;
/** Ranks every species against the strokes. Only the newest question is answered. */
export const EYE = (strokes: unknown, f: (r: Match[] | null) => void) => {
	answer = f;
	if (!worker) {
		worker = new Worker(new URL('./eye.worker.ts', import.meta.url), { type: 'module' });
		worker.onmessage = (e) => {
			if (e.data.id === last) answer?.(e.data.r);
		};
	}
	worker.postMessage({ s: strokes, id: ++last });
};
