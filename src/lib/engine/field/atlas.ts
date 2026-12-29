import { S, slow } from '#lib/api/art.ts';
import { file } from '#lib/files.ts';

export const FLD = (() => {
	let o;
	return () =>
		(o ??= (() => {
			const n = 1025,
				C = 96,
				AC = 33,
				at = [96, 48, 24].map((c) => {
					const a = document.createElement('canvas');
					a.width = AC * c;
					a.height = 32 * c;
					const g = a.getContext('2d');
					g!.imageSmoothingQuality = 'high';
					return { a, g, c };
				}),
				have = new Uint8Array(n),
				born = new Float32Array(n),
				hue = new Float32Array(n).fill(999),
				R = (i: number) => {
					const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
					return s - Math.floor(s);
				},
				tc = document.createElement('canvas'),
				tx = tc.getContext('2d', { willReadFrequently: true }),
				box = (m: CanvasImageSource, mw: number, mh: number) => {
					tc.width = mw;
					tc.height = mh;
					tx!.drawImage(m, 0, 0, mw, mh);
					const d = tx!.getImageData(0, 0, mw, mh).data;
					let x0 = mw,
						y0 = mh,
						x1 = 0,
						y1 = 0;
					for (let y = 0; y < mh; y++)
						for (let u = 0; u < mw; u++)
							if (d[(y * mw + u) * 4 + 3] > 20) {
								if (u < x0) x0 = u;
								if (u > x1) x1 = u;
								if (y < y0) y0 = y;
								if (y > y1) y1 = y;
							}
					return { d, x0, y0, x1, y1 };
				};
			let q = 0,
				live = 0;
			const F: any = {
				n,
				C,
				AC,
				at,
				have,
				born,
				hue,
				R,
				box,
				fresh: () => {},
				done: () => q >= n && !live,
				pump() {
					while (live < 28 && q < n) {
						const i = q++;
						live++;
						const m = new Image();
						m.crossOrigin = 'anonymous';
						let tried = 0;
						m.onload = () => {
							const mw = m.naturalWidth,
								mh = m.naturalHeight,
								{ d, x0, y0, x1, y1 } = box(m, mw, mh),
								bins = new Float32Array(24);
							let gs = 0,
								gn = 0,
								cs = 0;
							for (let o = 0; o < d.length; o += 4)
								if (d[o + 3] > 20) {
									const a = d[o] / 255,
										b = d[o + 1] / 255,
										c = d[o + 2] / 255,
										M = Math.max(a, b, c),
										l = M - Math.min(a, b, c);
									gn++;
									gs += M;
									if (l > 0.16 && M > 0.25) {
										const h = M === a ? ((b - c) / l + 6) % 6 : M === b ? (c - a) / l + 2 : (a - b) / l + 4;
										bins[Math.floor(h * 4) % 24] += l;
										cs += l;
									}
								}
							let bi = 0;
							bins.forEach((v, j) => {
								if (v > bins[bi]) bi = j;
							});
							hue[i] = cs / gn < 0.1 ? 24 + gs / gn : bi + R(i);
							const z = Math.max(x1 - x0 + 1, y1 - y0 + 1, mw * 0.42);
							for (const { g, c } of at) {
								const p = c / 48;
								g!.drawImage(
									m,
									(x0 + x1 + 1 - z) / 2,
									(y0 + y1 + 1 - z) / 2,
									z,
									z,
									(i % AC) * c + p,
									Math.floor(i / AC) * c + p,
									c - p * 2,
									c - p * 2
								);
							}
							have[i] = 1;
							born[i] = performance.now();
							live--;
							F.fresh();
							F.pump();
						};
						m.onerror = () => {
							if (!tried++) m.src = slow(S + (i + 1) + '.png');
							else {
								live--;
								F.pump();
							}
						};
						m.src = S + (i + 1) + '.png';
					}
				}
			};
			// large results swap their sprite for the full artwork as soon as it arrives
			const hd = new Map();
			let hl = 0;
			F.art = (i: number, v: number, s = 512) => {
				s = Math.min(512, Math.ceil(s / 64) * 64);
				const k = i * 2 + (v === 1 ? 1 : 0),
					h = hd.get(k);
				if (h) {
					hd.delete(k);
					hd.set(k, h);
					if (h.z >= s || h.b) return h.c ? h : null;
				}
				if (hl >= 6) return h?.c ? h : null;
				hl++;
				const o = h || { c: null, t: 0 };
				o.z = s;
				o.b = true;
				hd.set(k, o);
				if (hd.size > 150) hd.delete(hd.keys().next().value);
				const m = new Image(),
					u = S + (v === 1 ? 'other/official-artwork/' : 'other/home/') + (i + 1) + '.png';
				m.crossOrigin = 'anonymous';
				let tried = 0;
				m.onload = async () => {
					try {
						await m.decode();
					} catch {}
					const e = box(m, 128, 128),
						f = m.naturalWidth / 128,
						z = Math.max(e.x1 - e.x0 + 1, e.y1 - e.y0 + 1) * f * 1.03,
						c = document.createElement('canvas');
					c.width = c.height = s;
					const g = c.getContext('2d');
					g!.imageSmoothingQuality = 'high';
					g!.drawImage(
						m,
						((e.x0 + e.x1 + 1) * f) / 2 - z / 2,
						((e.y0 + e.y1 + 1) * f) / 2 - z / 2,
						z,
						z,
						0,
						0,
						c.width,
						c.width
					);
					o.c = c;
					o.w = ((e.x1 - e.x0 + 1) * f) / z;
					o.h = ((e.y1 - e.y0 + 1) * f) / z;
					o.t ||= performance.now();
					o.b = false;
					hl--;
					F.fresh();
				};
				m.onerror = () => {
					if (!tried++) m.src = slow(u);
					else {
						hl--;
						o.b = false;
						if (!o.c) hd.delete(k);
					}
				};
				m.src = u;
				return o.c ? o : null;
			};
			// for computers without graphics acceleration: the crowd is written straight into one frame, in WebAssembly
			let N: any = null;
			F.native = async () => {
				if (N) return N;
				N = false;
				try {
					const b = await (await fetch(file('crowd.wasm'))).arrayBuffer();
					const w: any = (await WebAssembly.instantiate(b, {})).instance.exports,
						T: any[] = [],
						tmp = w.alloc(33 * 96 * 96 * 4);
					for (const { a, c } of at) {
						tc.width = a.width;
						tc.height = c;
						const p = w.alloc(a.width * a.height * 4);
						if (!p) return false;
						T.push(p);
						for (let y = 0; y < 32; y++) {
							tc.width = a.width;
							tc.height = c;
							tx!.drawImage(a, 0, -y * c);
							const d = tx!.getImageData(0, 0, a.width, c).data;
							new Uint8Array(w.memory.buffer, tmp, d.length).set(d);
							w.cells(p + y * 33 * c * c * 4, tmp, c, y);
							if (y % 4 === 3) await new Promise((f) => setTimeout(f, 0));
						}
					}
					const q = w.alloc(n * 20),
						lut = w.alloc(4096);
					let cap = 0,
						out: any,
						map: any,
						bk: any,
						W = 0,
						H = 0,
						im: ImageData,
						key = '',
						bkey = '',
						m = 0;
					const B = {
						ready: true,
						size(a: number, b: number) {
							if (a === W && b === H && im.data.buffer === w.memory.buffer) return true;
							if (a !== W || b !== H) {
								if (a * b > cap) {
									cap = a * b;
									out = w.alloc(cap * 4);
									bk = w.alloc(cap * 4);
									map = w.alloc(cap * 2);
									if (!out || !bk || !map) return (B.ready = false);
								}
								W = a;
								H = b;
								w.room(map, W, H);
								bkey = '';
							}
							im = new ImageData(new Uint8ClampedArray(w.memory.buffer, out, W * H * 4), W, H);
							return true;
						},
						begin(c: any[]) {
							key = c.join();
							m = 0;
							if (key !== bkey) {
								const L = new Uint32Array(w.memory.buffer, lut, 1024);
								for (let i = 0; i < 1024; i++) {
									const e = (i / 1023) * 0.4;
									L[i] =
										(3 + (c[0] - 3) * e + 0.5) |
										0 |
										(((6 + (c[1] - 6) * e + 0.5) | 0) << 8) |
										(((15 + (c[2] - 15) * e + 0.5) | 0) << 16) |
										(255 << 24);
								}
								w.lit(bk, map, lut, W * H);
								bkey = key;
							}
							w.copy(out, bk, W * H * 4);
						},
						add(i: any, x: any, y: any, z: any, a: any, k: any) {
							const Q = new Float32Array(w.memory.buffer, q, n * 5);
							B.add = (i, x, y, z, a, k) => {
								if (m >= n) return;
								const o = m++ * 5;
								Q[o] = x;
								Q[o + 1] = y;
								Q[o + 2] = z;
								Q[o + 3] = k < 0 ? -a : a;
								Q[o + 4] = i;
							};
							B.add(i, x, y, z, a, k);
						},
						end(x: any, f: any) {
							w.crowd(out, W, H, q, m, ...T, f);
							x.putImageData(im, 0, 0);
						}
					};
					return (N = B);
				} catch (e) {
					console.warn(e);
					return false;
				}
			};
			return F;
		})());
})();
