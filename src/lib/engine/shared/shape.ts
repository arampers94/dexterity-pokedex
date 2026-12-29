export function outline(...a: any) {
	return smooth((trace as any)(...a));
}

export function trace(g: any, w: any, h: any, lv: any, X: any) {
	const next = new Map(),
		pt = new Map(),
		P = (id: number, x0: number, y0: number, x1: number, y1: number) => {
			if (!pt.has(id)) {
				const a = g[y0 * w + x0],
					b = g[y1 * w + x1],
					t = (lv - a) / (b - a || 1e-6);
				pt.set(id, X(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t));
			}
			return id;
		};
	for (let y = 0; y < h - 1; y++)
		for (let x = 0; x < w - 1; x++) {
			const i = y * w + x,
				a: any = g[i] < lv,
				b: any = g[i + 1] < lv,
				c: any = g[i + w + 1] < lv,
				d: any = g[i + w] < lv,
				k = a * 8 + b * 4 + c * 2 + d;
			if (!k || k === 15) continue;
			const T = () => P(i * 2, x, y, x + 1, y),
				B = () => P((i + w) * 2, x, y + 1, x + 1, y + 1),
				L = () => P(i * 2 + 1, x, y, x, y + 1),
				R = () => P((i + 1) * 2 + 1, x + 1, y, x + 1, y + 1),
				s = (p: any, q: any) => next.set(p, q);
			if (k === 8) s(L(), T());
			else if (k === 4) s(T(), R());
			else if (k === 2) s(R(), B());
			else if (k === 1) s(B(), L());
			else if (k === 12) s(L(), R());
			else if (k === 6) s(T(), B());
			else if (k === 3) s(R(), L());
			else if (k === 9) s(B(), T());
			else if (k === 7) s(T(), L());
			else if (k === 11) s(R(), T());
			else if (k === 13) s(B(), R());
			else if (k === 14) s(L(), B());
			else if (k === 10) {
				s(L(), T());
				s(R(), B());
			} else {
				s(T(), R());
				s(B(), L());
			}
		}
	const out = [];
	while (next.size) {
		const st = next.keys().next().value,
			L = [];
		let c = st;
		do {
			L.push(pt.get(c));
			const n = next.get(c);
			next.delete(c);
			c = n;
		} while (c !== st && c !== undefined);
		if (L.length < 5) continue;
		out.push(L);
	}
	return out;
}

export function smooth(Ls: any[]) {
	const path = new Path2D();
	for (const L of Ls) {
		const m = (p: any[], q: any[]) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2],
			s = m(L[L.length - 1], L[0]);
		(path.moveTo as any)(...s);
		L.forEach((p: any, i: number) => (path.quadraticCurveTo as any)(...p, ...m(p, L[(i + 1) % L.length])));
		path.closePath();
	}
	return path;
}

export const unhalf = (h: number) => {
	const s = h & 0x8000 ? -1 : 1,
		e = (h >> 10) & 31,
		f = h & 1023;
	return s * (e ? 2 ** (e - 15) * (1 + f / 1024) : f * 2 ** -24);
};

export function flameGrid(D: any, ph: number, gw: number) {
	const st = 5,
		gh = gw,
		A = [0, 1, 2].map(() => new Float32Array(gw * gh).fill(90)),
		fr = (v: number) => v - Math.floor(v),
		vn = (x: number, y: number, py: number, s: number) => {
			const i = Math.floor(x),
				j = Math.floor(y),
				f = x - i,
				q = y - j,
				u = f * f * (3 - 2 * f),
				v = q * q * (3 - 2 * q),
				h = (a: number, b: number) =>
					fr(Math.sin(a * 127.1 + (((b % py) + py) % py) * 311.7 + s) * 43758.5453);
			return (
				(h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v
			);
		},
		sd = (x: number, y: number) => {
			const X = Math.min(382.9, Math.max(0, (x + 128) / 2)),
				Y = Math.min(382.9, Math.max(0, (y + 128) / 2)),
				i = X | 0,
				j = Y | 0,
				f = X - i,
				q = Y - j,
				o = j * 384 + i;
			return (D[o] * (1 - f) + D[o + 1] * f) * (1 - q) + (D[o + 384] * (1 - f) + D[o + 385] * f) * q;
		};
	for (let j = 1; j < gh - 1; j++)
		for (let i = 1; i < gw - 1; i++) {
			const x = i * st - 94,
				y = j * st - 124,
				d0 = sd(x, y),
				far = Math.max(0, d0 - 46) * 0.8,
				lk = vn(x * 0.017, y * 0.0085 + ph * 3, 3, 1),
				lf = vn(x * 0.043 + 5, y * 0.021 + ph * 6, 6, 2),
				sw = vn(3, y * 0.012 + ph * 2, 2, 3) - 0.5;
			let a = 99,
				b = 99,
				c = 99;
			for (let m = 0; m < 4; m++) {
				const f = m / 3,
					sx = (lk - 0.5) * 46 * f + sw * 36 * f;
				a = Math.min(a, sd(x + sx, y + f * 100) + f * f * (26 + 60 * (1 - lk)) - 4);
				b = Math.min(b, sd(x + sx, y + f * 62) + f * f * (14 + 56 * (1 - lf)));
				c = Math.min(c, sd(x + sx * 0.6, y + f * 30) + f * f * (8 + 40 * (1 - lf)));
			}
			A[2][j * gw + i] = c - lf * 7 - 2 + far * 0.4;
			const o = j * gw + i;
			A[0][o] = a - lk * 27 - lf * 8 + far;
			A[1][o] = b - lf * 15 - lk * 7 + far * 0.5;
		}
	return A;
}
