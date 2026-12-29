export function bakeArt(im: ImageBitmap, flip: number, glow: any, half: any) {
	const N = 1536,
		O = 256,
		mk = (w: number, h: number) =>
			typeof OffscreenCanvas > 'u'
				? Object.assign(document.createElement('canvas'), { width: w, height: h })
				: new OffscreenCanvas(w, h),
		cv = mk(N, N),
		g: any = cv.getContext('2d', { willReadFrequently: true });
	g!.imageSmoothingQuality = 'high';
	if (flip) {
		g!.translate(N, 0);
		g!.scale(-1, 1);
	}
	g!.drawImage(im, O, O, 1024, 1024);
	const id = g!.getImageData(0, 0, N, N),
		px = id.data,
		INF = 1e7;
	const f = new Float32Array(N),
		v = new Int32Array(N),
		z = new Float32Array(N + 1),
		edt = (a: Float32Array<ArrayBuffer>) => {
			const run = (o: number, s: number) => {
				let k = 0;
				for (let q = 0; q < N; q++) f[q] = a[o + q * s];
				v[0] = 0;
				z[0] = -1e30;
				z[1] = 1e30;
				for (let q = 1; q < N; q++) {
					let r;
					do {
						const w = v[k];
						r = (f[q] - f[w] + q * q - w * w) / (2 * (q - w));
					} while (r <= z[k] && --k > -1);
					k++;
					v[k] = q;
					z[k] = r;
					z[k + 1] = 1e30;
				}
				k = 0;
				for (let q = 0; q < N; q++) {
					while (z[k + 1] < q) k++;
					const w = v[k];
					a[o + q * s] = f[w] + (q - w) * (q - w);
				}
			};
			for (let x = 0; x < N; x++) run(x, N);
			for (let y = 0; y < N; y++) run(y * N, 1);
		};
	const ou = new Float32Array(N * N),
		inn = new Float32Array(N * N);
	for (let i = 0; i < N * N; i++) {
		const a = px[i * 4 + 3] / 255;
		if (a <= 0.004) ou[i] = INF;
		else if (a >= 0.996) inn[i] = INF;
		else {
			const d = 0.5 - a;
			ou[i] = d > 0 ? d * d : 0;
			inn[i] = d < 0 ? d * d : 0;
		}
	}
	edt(ou);
	edt(inn);
	let D = ou,
		G = inn;
	for (let i = 0; i < N * N; i++) D[i] = (Math.sqrt(ou[i]) - Math.sqrt(inn[i])) * 0.5;
	for (let y = 0; y < N; y++)
		for (let x = 0; x < N; x++) {
			const i = y * N + x;
			G[i] =
				px[i * 4 + 3] > 128 &&
				glow &&
				glow(((flip ? N - 1 - x : x) - O) / 2, (y - O) / 2, px[i * 4], px[i * 4 + 1], px[i * 4 + 2])
					? 1
					: 0;
		}
	let T = new Float32Array(N * N);
	const blur = (A: any, n: number) => {
		for (let p = 0; p < n; p++)
			for (const s of [1, N]) {
				for (let i = s; i < N * N - s; i++) T[i] = (A[i - s] + A[i] * 2 + A[i + s]) * 0.25;
				for (let i = 0; i < s; i++) {
					T[i] = A[i];
					T[N * N - 1 - i] = A[N * N - 1 - i];
				}
				const t = A;
				A = T;
				T = t;
			}
		return A;
	};
	D = blur(D, 7);
	G = blur(G, 3);
	const F = new Uint16Array(N * N * 2),
		M = new Uint8Array(384 * 384);
	for (let i = 0; i < N * N; i++) {
		F[i * 2] = half(D[i]);
		F[i * 2 + 1] = half(G[i]);
	}
	for (let y = 0; y < 384; y++)
		for (let x = 0; x < 384; x++) M[y * 384 + x] = D[y * 4 * N + x * 4] < 14 ? 1 : 0;
	// colour art: cropped, sharpened after the enlargement
	const A = new Uint8Array(1024 * 1024 * 4),
		c = (x: number, y: number, k: number) => px[((y + O) * N + x + O) * 4 + k];
	for (let y = 0; y < 1024; y++)
		for (let x = 0; x < 1024; x++) {
			const o = (y * 1024 + x) * 4,
				al = c(x, y, 3);
			for (let k = 0; k < 3; k++) {
				const m = c(x, y, k),
					b = (c(x - 2, y, k) + c(x + 2, y, k) + c(x, y - 2, k) + c(x, y + 2, k)) * 0.25;
				A[o + k] = Math.max(0, Math.min(255, al > 250 ? m + (m - b) * 0.9 : m));
			}
			A[o + 3] = al;
		}
	return { F, A, M };
}

export function bakeLand(W: number, half: any, only: any) {
	const D = 4,
		H = new Float32Array(W),
		out = only === undefined ? new Uint16Array(W * 30 * 2) : new Float32Array(W * 10),
		R = (s: number) => {
			s = Math.sin(s * 12.9898 + 4.1) * 43758.5453;
			return s - Math.floor(s);
		},
		vn = (x: number, f: number, s: number) => {
			const P = D * f,
				X = x * f,
				i = Math.floor(X),
				t = X - i,
				u = t * t * (3 - 2 * t),
				a = R((i % P) + s * 57.3),
				b = R(((i + 1) % P) + s * 57.3);
			return a + (b - a) * u;
		};
	const mt = (x: any, f: number, s: number) => {
			let v = 0,
				a = 0.56,
				w = 1,
				F = f;
			for (let o = 0; o < 7; o++) {
				const r = (1 - Math.abs(vn(x, F, s + o * 3.1) * 2 - 1)) ** 1.5 * w;
				v += r * a;
				w = 0.3 + 0.7 * r;
				a *= 0.47;
				F *= 2;
			}
			return v;
		},
		hill = (x: any, f: number, s: number) => vn(x, f, s) * 0.7 + vn(x, f * 2, s + 4) * 0.3;
	const cells = (x: number, d: number, s: number, fn: any) => {
		const n = D * d,
			c = Math.floor(x * d);
		let v = -1;
		for (let j = c - 3; j <= c + 3; j++) {
			const i = ((j % n) + n) % n;
			v = Math.max(
				v,
				fn(x * d - (j + 0.5 + (R(i + s * 31.7) - 0.5) * 0.8), R(i * 1.7 + s * 13.1), R(i * 2.3 + s * 7.7))
			);
		}
		return Math.max(0, v);
	};
	const pine = (x: any, d: number, s: number, h: number, p = 1) =>
		cells(x, d, s, (u: number, a: number, b: number) => {
			if (b > p) return 0;
			const w = 0.3 + 0.17 * a,
				k = Math.abs(u) / w,
				n = 7;
			if (k >= 1) return 0;
			const t = k * n,
				i = Math.floor(t);
			return h * (0.45 + 0.55 * a) * Math.pow(1 - (i + 0.42 * (t - i)) / n, 1.12);
		});
	const puff = (x: any, d: number, s: number, r: number) =>
			cells(x, d, s, (u: number, a: number) => {
				const q = 0.6 + 0.75 * a,
					e = q * q - u * u;
				return e > 0 ? Math.sqrt(e) * r : 0;
			}),
		shard = (x: any, d: number, s: number, h: number) =>
			cells(x, d, s, (u: number, a: number, b: number) => {
				const l = 0.5 + 0.7 * b,
					r = 1.4 - l,
					k = u < 0 ? 1 + u / (l * 0.62) : 1 - u / (r * 0.62);
				return k > 0 ? h * (0.25 + 0.75 * a * a) * k : 0;
			});
	const bld = (x: number, L: number[][]) => {
		let v = 0;
		for (const [c, w, h, r] of L) {
			const d = Math.abs(x - c);
			if (d < w) v = Math.max(v, h + r * (1 - d / w));
		}
		return v;
	};
	const manor = [
		[1.2, 0.1, 0.075, 0.045],
		[1.12, 0.022, 0.13, 0.075],
		[1.285, 0.028, 0.11, 0.06],
		[1.2, 0.014, 0.15, 0.06],
		[1.06, 0.05, 0.05, 0.025],
		[1.36, 0.045, 0.045, 0.03],
		[1.24, 0.006, 0.145, 0]
	];
	const Q = [
		[
			(x: any) => mt(x, 1, 1) * 0.4,
			(x: any) => mt(x, 1.5, 2) * 0.29,
			(x: any) => mt(x, 2, 9) * 0.2,
			(x: any) => hill(x, 2, 4) * 0.07 + pine(x, 64, 5, 0.04),
			(x: any) => hill(x, 1.5, 6) * 0.045 + pine(x, 38, 7, 0.092, 0.8)
		],
		[
			(x: any) => mt(x, 1.5, 11) * 0.27,
			(x: number) => {
				const d = Math.abs(x - 1.34),
					h = 0.4 * Math.exp(-d * 2.9) + 0.012 * mt(x, 8, 3);
				return Math.max(Math.min(h, 0.327 + 0.01 * vn(x, 30, 2)), mt(x, 2, 13) * 0.12);
			},
			(x: any) => mt(x, 2.5, 14) * 0.17,
			(x: any) => shard(x, 7, 15, 0.12) + hill(x, 2, 2) * 0.03,
			(x: any) => mt(x, 4, 16) * 0.075
		],
		[
			(x: any) => hill(x, 1.5, 21) * 0.2 + pine(x, 40, 20, 0.05, 0.6),
			(x: any) => hill(x, 2, 22) * 0.09 + pine(x, 24, 23, 0.11, 0.75),
			(x: number) => {
				const d = x - 1.2;
				return (
					0.07 * Math.exp(-(d - 0.17) * (d - 0.17) * 9) +
					Math.max(bld(x - 0.17, manor), 0) +
					hill(x, 3, 24) * 0.02
				);
			},
			(x: any) => hill(x, 2, 25) * 0.05 + pine(x, 20, 26, 0.13, 0.3),
			(x: number) =>
				0.012 +
				Math.max(
					cells(x, 17, 27, (u: number, a: number, b: number) => {
						const w = 0.2 + 0.12 * a;
						if (b > 0.5 || Math.abs(u) > w) return 0;
						const k = u / w;
						return 0.026 + 0.02 * a + 0.012 * Math.sqrt(1 - k * k);
					}),
					((t) => {
						const u = Math.abs(t - Math.floor(t) - 0.5);
						return u < 0.12 ? 0.03 + 0.012 * (1 - u / 0.12) : 0.02;
					})(x * 52)
				)
		],
		[
			(x: any) =>
				Math.max(
					puff(x, 6, 31, 0.1) - 0.05 + puff(x, 17, 41, 0.022),
					bld(x, [
						[1.28, 0.03, 0.2, 0.0],
						[1.28, 0.022, 0.29, 0],
						[1.28, 0.013, 0.35, 0.09]
					])
				),
			(x: any) => -0.055 + puff(x, 5, 32, 0.13) + puff(x, 15, 42, 0.026),
			(x: any) => -0.075 + puff(x, 4, 33, 0.17) + puff(x, 12, 43, 0.034),
			(x: any) => -0.12 + puff(x, 3.25, 34, 0.2) + puff(x, 10, 38, 0.04),
			(x: any) => -0.19 + puff(x, 2.75, 35, 0.24) + puff(x, 8, 36, 0.05)
		],
		[
			(x: any) => shard(x, 3, 41, 0.4) + 0.03,
			(x: any) => shard(x, 4, 42, 0.31) + 0.02,
			(x: any) => shard(x, 5, 43, 0.22),
			(x: any) => shard(x, 7, 44, 0.15),
			(x: any) => shard(x, 12, 45, 0.075)
		],
		[
			(x: any) => hill(x, 1.5, 51) * 0.18 + pine(x, 56, 52, 0.055),
			(x: any) => hill(x, 1.5, 53) * 0.09 + pine(x, 38, 54, 0.1),
			(x: any) => hill(x, 2, 55) * 0.05 + pine(x, 24, 56, 0.17),
			(x: any) => pine(x, 14, 57, 0.27, 0.8),
			(x: any) => pine(x, 40, 58, 0.07, 0.8)
		]
	];
	Q.forEach(
		(L, w) =>
			(only === undefined || w === only) &&
			L.forEach((fn, l) => {
				for (let i = 0; i < W; i++) H[i] = fn(((i + 0.5) / W) * D);
				const o = ((only === undefined ? w * 5 : 0) + l) * W * 2;
				for (let i = 0; i < W; i++) {
					out[o + i * 2] = half(H[i]);
					out[o + i * 2 + 1] = half(
						Math.max(-60, Math.min(60, ((H[(i + 1) % W] - H[(i - 1 + W) % W]) * W) / D / 2))
					);
				}
			})
	);
	return out;
}
