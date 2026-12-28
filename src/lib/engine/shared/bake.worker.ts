// @ts-nocheck
import { CAST } from '#lib/engine/landing/cast.ts';
import { bakeArt } from './bake.ts';
import { half } from './half.ts';

onmessage = (e) => {
	const { im, flip, glow = -1, i } = e.data;
	try {
		const r = bakeArt(im, flip, CAST[glow]?.glow, half);
		postMessage({ i, r }, [r.F.buffer, r.A.buffer, r.M.buffer]);
	} catch (x) {
		postMessage({ i, x: String(x) });
	}
};
