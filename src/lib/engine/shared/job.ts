import { bakeArt, bakeLand } from './bake.ts';
import { half } from './half.ts';

let w: any;
let n = 0;
const wait = new Map();
const worker = () => {
	if (w !== undefined) return w;
	try {
		w = new Worker(new URL('./bake.worker.ts', import.meta.url), { type: 'module' });
		w.onmessage = (e: any) => {
			const [ok, no] = wait.get(e.data.i);
			wait.delete(e.data.i);
			if (e.data.x) no(e.data.x);
			else ok(e.data.r);
		};
		w.onerror = () => {
			w = null;
			for (const [, no] of wait.values()) no('worker');
			wait.clear();
		};
	} catch {
		w = null;
	}
	return w;
};
/** Runs in the shared worker, or `here` on this thread when there is none. */
export const job = async (d: any, here: any) => {
	if (worker())
		try {
			return await new Promise((ok, no) => {
				wait.set(++n, [ok, no]);
				w.postMessage({ ...d, i: n });
			});
		} catch {}
	return here();
};
/** Used by both the landing scene and the Pokémon stage. */
export const dex = {
	land: (w: any) => bakeLand(2048, (x: any) => x, w),
	bake: (im: ImageBitmap, flip: number) => job({ im, flip }, () => bakeArt(im, flip, null, half))
};
