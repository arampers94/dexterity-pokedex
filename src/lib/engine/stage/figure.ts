import { S, slow } from '#lib/api/art.ts';
import { dex } from '#lib/engine/shared/job.ts';
import { outline, unhalf } from '#lib/engine/shared/shape.ts';

export const FIGS = new Map();

export const make = (id: string, flip: number, sh: any) => {
	const key = id + (sh ? 's' : ''),
		had = FIGS.get(key);
	if (had) {
		FIGS.delete(key);
		FIGS.set(key, had);
		return had;
	}
	if (FIGS.size > 7) FIGS.delete(FIGS.keys().next().value);
	const p = (async () => {
		const h = sh ? 'shiny/' : '',
			urls = [
				S + 'other/home/' + h + id + '.png',
				S + 'other/official-artwork/' + h + id + '.png',
				S + h + id + '.png'
			].flatMap((u) => [u, slow(u)]);
		let im;
		for (const u of urls) {
			try {
				const q = new Image();
				q.crossOrigin = 'anonymous';
				q.src = u;
				await q.decode();
				im = q;
				break;
			} catch {}
		}
		if (!im) return null;
		const r = await dex.bake(await createImageBitmap(im), flip);
		const D = new Float32Array(384 * 384);
		let x0 = 512,
			y0 = 512,
			x1 = 0,
			y1 = 0;
		for (let y = 0; y < 384; y++)
			for (let x = 0; x < 384; x++) {
				const d = (D[y * 384 + x] = unhalf(r.F[(y * 4 * 1536 + x * 4) * 2]));
				if (d < 0) {
					const X = x * 2 - 128,
						Y = y * 2 - 128;
					x0 = Math.min(x0, X);
					x1 = Math.max(x1, X);
					y0 = Math.min(y0, Y);
					y1 = Math.max(y1, Y);
				}
			}
		const M = 516,
			fine = new Float32Array(M * M).fill(9);
		for (let y = 1; y < M - 1; y++)
			for (let x = 1; x < M - 1; x++)
				fine[y * M + x] = unhalf(r.F[(Math.min(1535, (y - 2) * 2 + 256) * 1536 + (x - 2) * 2 + 256) * 2]);
		const art = document.createElement('canvas');
		art.width = art.height = 1024;
		art.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(r.A.buffer), 1024, 1024), 0, 0);
		// strongest colour in the artwork, as a hue
		const bins = new Float32Array(36);
		for (let i = 0; i < r.A.length; i += 64) {
			if (r.A[i + 3] < 250) continue;
			const a = r.A[i] / 255,
				b = r.A[i + 1] / 255,
				c = r.A[i + 2] / 255,
				mx = Math.max(a, b, c),
				mn = Math.min(a, b, c),
				d = mx - mn;
			if (d < 0.18) continue;
			const H = mx === a ? ((b - c) / d + 6) % 6 : mx === b ? (c - a) / d + 2 : (a - b) / d + 4;
			bins[Math.floor(H * 6) % 36] += d * d;
		}
		let bi = 0;
		bins.forEach((v, i) => {
			if (v > bins[bi]) bi = i;
		});
		return {
			D,
			x0,
			y0,
			x1,
			y1,
			art,
			hue: bi * 10 + 5,
			path: outline(fine, M, M, 0, (x: number, y: number) => [x - 2, y - 2])
		};
	})();
	FIGS.set(key, p);
	p.then(
		(f) => f || FIGS.delete(key),
		() => FIGS.delete(key)
	);
	return p;
};

export const trimArt = (id: string) =>
	new Promise((ok, no) => {
		const m = new Image();
		m.crossOrigin = 'anonymous';
		let n = 0;
		m.onload = () => {
			const c = document.createElement('canvas'),
				z = m.naturalWidth;
			c.width = c.height = z;
			const g = c.getContext('2d', { willReadFrequently: true });
			g!.drawImage(m, 0, 0);
			const d = g!.getImageData(0, 0, z, z).data;
			let x0 = z,
				y0 = z,
				x1 = 0,
				y1 = 0;
			for (let y = 0; y < z; y += 2)
				for (let x = 0; x < z; x += 2)
					if (d[(y * z + x) * 4 + 3] > 60) {
						x0 = Math.min(x0, x);
						x1 = Math.max(x1, x);
						y0 = Math.min(y0, y);
						y1 = Math.max(y1, y);
					}
			const o = document.createElement('canvas');
			o.width = x1 - x0 + 2;
			o.height = y1 - y0 + 2;
			o.getContext('2d')!.drawImage(m, -x0, -y0);
			ok(o);
		};
		m.onerror = () => (n++ ? no() : (m.src = slow(m.src)));
		m.src = S + 'other/home/' + id + '.png';
	});
