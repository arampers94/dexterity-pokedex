import { S, slow } from '#lib/api/art.ts';
import { CAST } from '#lib/engine/landing/cast.ts';
import { bakeArt } from '#lib/engine/shared/bake.ts';
import { flameWorker } from '#lib/engine/shared/flames.ts';
import { half } from '#lib/engine/shared/half.ts';
import { job } from '#lib/engine/shared/job.ts';
import { soft } from '#lib/util/soft.ts';
import { flameGrid, smooth, trace, unhalf } from '#lib/engine/shared/shape.ts';
import { file } from '#lib/files.ts';
import { hooks } from '#lib/hooks.ts';
import { hrefOf, visit } from '#lib/nav.ts';
import { theme } from '#lib/theme.ts';
import { motion } from '#lib/motion.ts';

export const S_ = S;

export const landing = (top: HTMLElement) => {
	let off = () => {};
	const api: any = { destroy: () => off(), ready: () => {}, guess: () => false, started: null };
	api.started = start();
	return api;
	async function start() {
		let dead = false,
			raf = 0,
			ro: ResizeObserver;
		const un: any[] = [];
		off = () => {
			dead = true;
			cancelAnimationFrame(raf);
			ro?.disconnect();
			un.forEach((f) => f());
		};
		const $ = (q: string): any => top.querySelector(q),
			root = $('#fig'),
			still = matchMedia('(prefers-reduced-motion: reduce)').matches,
			url = (i: any) => [S_ + 'other/home/' + i + '.png', slow(S_ + 'other/home/' + i + '.png')];
		let src = '';
		const load = async (id: number) => {
			for (const u of [...url(id), ...url(id)]) {
				try {
					const i = new Image();
					i.crossOrigin = 'anonymous';
					i.src = u;
					await i.decode();
					src ||= u;
					return i;
				} catch {}
			}
			throw Error('Artwork did not load');
		};
		const flat = () => {
			if (dead) return;
			off();
			root.innerHTML = src
				? `<img src="${src}" crossorigin="anonymous" alt="">`
				: '<p>The artwork did not load.</p>';
			top.classList.remove('gl');
			root.classList.add('on');
		};
		const cast = $('#cast'),
			who = $('#who');
		// lazy, because the pictures in this row are never shown (as in the mockup), so they are never fetched either
		cast.innerHTML = CAST.map(
			(c, i) =>
				`<button role="radio" aria-checked="${!i}" aria-label="${c.n}" tabindex="${i ? -1 : 0}"><img loading="lazy" src="${url(c.id)[0]}" alt=""><i><b></b></i></button>`
		).join('');
		const paintUI = (i: number) => {
			const c = CAST[i],
				css = (v: any[]) => `rgb(${v.map((x: number) => Math.round(Math.sqrt(x) * 255))})`;
			[...cast.children].forEach((b, j) => {
				b.setAttribute('aria-checked', j === i);
				b.tabIndex = j === i ? 0 : -1;
			});
			who.href = hrefOf(c.id);
			who.dataset.i = c.id;
			theme(css(c.k[2]), css(c.k[3]));
		};
		paintUI(0);
		try {
			const mk = (c: string) => {
					const q = document.createElement('canvas');
					q.className = c;
					return q;
				},
				cl = (x: number) => Math.min(1, Math.max(0, x)),
				ez = (x: number) => x * x * (3 - 2 * x),
				up = (a: number, b: number, x: number) => ez(cl((x - a) / (b - a))),
				dn = (a: number, b: number, x: number) => 1 - up(a, b, x),
				mixv = (a: any[], b: number[], m: number) => a.map((v: number, i: any) => v + (b[i] - v) * m),
				css = (v: any, a = 1) => `rgba(${v.map((x: any) => Math.round(Math.sqrt(cl(x)) * 255))},${a})`,
				wait = (ms: any) => new Promise((r) => setTimeout(r, ms)),
				raf_ = () =>
					new Promise<void>((r) => {
						const k = setTimeout(r, 60);
						requestAnimationFrame(() => {
							clearTimeout(k);
							r();
						});
					});
			// The whole hero is one opaque picture. Everything still is flattened into a "plate" per world,
			// and each frame repaints only the box around the figure. No graphics card needed.
			const S = { width: 0, height: 0 },
				CP = { alpha: false, willReadFrequently: true },
				G = mk('').getContext('2d'),
				h1 = $('h1.wm'),
				F0 = mk('live'),
				FT = mk('live');
			let F = F0,
				FG: any = F0.getContext('2d', CP),
				hw: any = null;
			const FGs = [FG, FT.getContext('2d', { willReadFrequently: true })];
			FT.hidden = true;
			let fb: any = null;
			// the still picture is cut into pieces around the living part, so nothing hidden is ever repainted
			const bits = [0, 1, 2, 3].map(() => {
					const q = mk('still');
					q.hidden = true;
					return { q, g: q.getContext('2d', CP), x: 0, y: 0 };
				}),
				me = { q: F, g: FG, x: 0, y: 0 };
			// empty until first drawn, so growing to size does not count as the page moving
			F0.width = F0.height = FT.width = FT.height = 0;
			root.replaceChildren(...bits.map((b) => b.q), F0, FT);
			const paint = (f: any, all?: any) => {
					if (hw) return;
					for (const b of all ? [...bits, me] : bits)
						if (!b.q.hidden) {
							b.g!.save();
							b.g!.setTransform(1, 0, 0, 1, -b.x, -b.y);
							f(b.g);
							b.g!.restore();
						}
				},
				cutUp = () => {
					const [x, y, w, h] = fb,
						W = S.width,
						H = S.height;
					[
						[0, 0, x + 1, H],
						[x + w - 1, 0, W - x - w + 1, H],
						[x, y + h - 1, w, H - y - h + 1],
						[x, 0, w, y ? y + 1 : 0]
					].forEach(([a, b, c, d], i) => {
						const t = bits[i];
						t.q.hidden = c < 2 || d < 2;
						if (t.q.hidden) return;
						t.x = a;
						t.y = b;
						t.q.width = c;
						t.q.height = d;
						Object.assign(t.q.style, {
							left: a / dpr + 'px',
							top: b / dpr + 'px',
							width: c / dpr + 'px',
							height: d / dpr + 'px'
						});
					});
					me.x = x;
					me.y = y;
				};
			let cw = 0,
				chh = 0,
				dpr = 1,
				// what this computer settled on earlier in the visit
				q_ = (() => {
					try {
						return Math.min(1, Math.max(0.6, +sessionStorage.dexScale || 1));
					} catch {
						return 1;
					}
				})(),
				cur = 0,
				next = -1,
				want = 0,
				T_ = 0.2,
				last = 0,
				mx = 0,
				my = 0,
				cx = 0,
				cy = 0,
				px_ = -1e4,
				py_ = -1e4,
				hv = false,
				rv = 0,
				full_ = 0,
				go: any = null,
				sc = 0,
				ver = 0,
				// true from the moment the page has a new size until its picture is ready. Nothing may start in between
				sizing = false,
				// the picture on screen was made for the size below
				made = false,
				Z = 1,
				PB = null,
				lit = 0,
				intro = 0,
				see = true;
			// ---- layout: figure and landscape share one scale, so feet always meet the shoreline
			const lay = () => {
				const tall = cw < chh * 1.05,
					s = tall
						? Math.max((chh * 0.5) / 1135, (chh * 0.5) / 1274, cw / 1150)
						: Math.max(chh / 1440, cw / 5150),
					X = cw * 0.5,
					Y = chh * (tall ? 0.5 : 0.436);
				return {
					X,
					Y,
					Z: s * (tall ? 2.221 : 2.1774),
					s,
					tall,
					ax: tall ? 576 : 2578,
					ay: tall ? 1135.8 : 645.8,
					k: tall ? 't' : 'w'
				};
			};
			// one figure's own place: as large as the scene allows, but its aura always stops short of the sides. its feet stay on the shore
			const LF = (i: number) => {
				const L = lay(),
					b = figs[i]?.v?.b;
				if (!b) return L;
				const AU = 40,
					pad = Math.max(12, cw * 0.035),
					Z = Math.min(L.Z, (cw - pad * 2) / (b[2] - b[0] + AU * 2)),
					l = pad - (b[0] - AU - 256) * Z,
					r = cw - pad - (b[2] + AU - 256) * Z,
					an = CAST[i].fl ? (b[1] + b[3]) / 2 - 256 : 234;
				return {
					...L,
					Z,
					X: Math.min(Math.max(L.X, Math.min(l, r)), Math.max(l, r)),
					Y: L.Y + an * (L.Z - Z)
				};
			};
			const blobs: any = {},
				blob = async (i: number, k: string) =>
					(blobs[k + i] ??= (async () => {
						const r = await fetch(file(`landscape-${k === 'w' ? 'wide' : 'tall'}-${i}.webp`));
						if (!r.ok) throw Error('Landscape did not load');
						return r.blob();
					})());
			const FN = 36,
				GW = 140,
				GS = 256,
				ST = 3;
			const grids = (D: any, prog_: any, pace = 0) =>
				new Promise((ok) => {
					const out: any = [];
					let w: Worker;
					const slow_ = () => {
						const n = out.length;
						if (dead || n >= FN) return ok(out);
						out.push(flameGrid(D, n / FN, GW));
						setTimeout(slow_, 20);
					};
					try {
						w = flameWorker();
						w.onmessage = (e) => {
							out.push(e.data);
							prog_?.(out);
							if (out.length === FN) {
								w.terminate();
								ok(out);
							}
						};
						w.onerror = () => {
							w.terminate();
							out.length = 0;
							slow_();
						};
						w.postMessage([D, pace]);
					} catch {
						slow_();
					}
				});
			const eyesOf = (im: any, c: any) =>
				(c.ey || []).map(({ b: [x0, y0, x1, y1], p, l }: any) => {
					const Q = 6,
						w = x1 - x0,
						h = y1 - y0,
						W = w * Q,
						H = h * Q,
						n = W + 2,
						cv = mk('');
					cv.width = W;
					cv.height = H;
					const g = cv.getContext('2d', { willReadFrequently: true }),
						k = im.width / 512;
					g!.imageSmoothingQuality = 'high';
					g!.drawImage(im, x0 * k, y0 * k, w * k, h * k, 0, 0, W, H);
					const d = g!.getImageData(0, 0, W, H).data;
					let on = null;
					if (p) {
						g!.clearRect(0, 0, W, H);
						g!.beginPath();
						p.forEach(([x, y]: any) => g!.lineTo((x - x0) * Q, (y - y0) * Q));
						g!.fill();
						on = g!.getImageData(0, 0, W, H).data;
					}
					const at = (x: number, y: number) => {
							const X = x0 + (x - 1) / Q;
							return [c.flip ? 512 - X : X, y0 + (y - 1) / Q];
						},
						area = (q: any[]) =>
							Math.abs(
								q.reduce((s: number, a: number[], i: number) => {
									const b = q[(i + 1) % q.length];
									return s + a[0] * b[1] - b[0] * a[1];
								}, 0) / 2
							);
					const L = l.map(([fn, col, rim]: any) => {
						let F = new Float32Array(n * (H + 2)).fill(1),
							s = [0, 0, 0, 0];
						for (let y = 0; y < H; y++)
							for (let x = 0; x < W; x++) {
								const o = (y * W + x) * 4,
									v =
										d[o + 3] < 90 || (on && on[o + 3] < 128)
											? -1
											: Math.max(-1, Math.min(1, fn(d[o], d[o + 1], d[o + 2]) / 45));
								F[(y + 1) * n + x + 1] = -v;
								if (v >= 1) {
									s[0] += d[o];
									s[1] += d[o + 1];
									s[2] += d[o + 2];
									s[3]++;
								}
							}
						for (let q = 0; q < 5; q++)
							for (const st of [1, n]) {
								const T = F.slice();
								for (let i = n + 1; i < F.length - n - 1; i++) F[i] = (T[i - st] + T[i] * 2 + T[i + st]) / 4;
							}
						return {
							rim,
							q: trace(F, n, H + 2, 0, at)
								.filter((q) => q.length > 6 && area(q) > 1.2)
								.map((q) => q.filter((_, j) => !(j % 3)))
								.filter((q) => q.length > 3),
							c: col || s[3] ? col || `rgb(${s.slice(0, 3).map((v) => Math.round(v / s[3]))})` : '#fff'
						};
					});
					return { c: at(W / 2 + 1, H / 2 + 1), L };
				});
			const nest = (L: any[]) => {
				const inn = (q: any, [x, y]: any) => {
						let o = false;
						for (let i = 0, j = q.length - 1; i < q.length; j = i++) {
							const [a, b] = q[i],
								[c, d] = q[j];
							if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) o = !o;
						}
						return o;
					},
					up_ = L.map((l: any[], i: any) => L.findIndex((q: any, j: any) => j !== i && inn(q, l[0])));
				return L.map((l: any, i: any) => ({ l, s: [l, ...L.filter((_: any, j: any) => up_[j] === i)] }))
					.filter((_: any, i: any) => up_[i] < 0)
					.map(({ l, s }) => {
						let u = 0,
							v = 0;
						l.forEach((z: number[]) => {
							u += z[0];
							v += z[1];
						});
						return { s, c: [u / l.length, v / l.length] };
					});
			};

			const raws: any[] = [],
				raw = (i: number) =>
					(raws[i] ??= (async () => {
						const c = CAST[i],
							im = await load(c.id);
						await wait(0);
						return {
							im,
							r: await job({ im: await createImageBitmap(im), flip: c.flip, glow: c.glow ? i : -1 }, () => {
								throw Error('no worker');
							}).catch(async () => bakeArt(await createImageBitmap(im), c.flip, c.glow, half))
						};
					})());
			const figs: any[] = [],
				fig = (i: number) =>
					(figs[i] ??= (async () => {
						const c = CAST[i],
							{ im, r } = await raw(i),
							D = new Float32Array(384 * 384),
							M = 516,
							fine = new Float32Array(M * M).fill(9),
							gl_ = new Float32Array(M * M).fill(1);
						for (let y = 0; y < 384; y++)
							for (let x = 0; x < 384; x++) D[y * 384 + x] = unhalf(r.F[(y * 4 * 1536 + x * 4) * 2]);
						await wait(0);
						for (let y = 1; y < M - 1; y++) {
							if (y % 90 === 0) await wait(0);
							for (let x = 1; x < M - 1; x++) {
								const o = (Math.min(1535, (y - 2) * 2 + 256) * 1536 + (x - 2) * 2 + 256) * 2;
								fine[y * M + x] = unhalf(r.F[o]);
								gl_[y * M + x] = 0.5 - unhalf(r.F[o + 1]);
							}
						}
						await wait(0);
						const pt = (x: number, y: number) => [x - 2, y - 2],
							S = new Float32Array(GS * GS);
						let x0 = 512,
							y0 = 512,
							x1 = 0,
							y1 = 0;
						const body = trace(fine, M, M, 0, pt);
						body.forEach((l) =>
							l.forEach(([x, y]) => {
								x0 = Math.min(x0, x);
								x1 = Math.max(x1, x);
								y0 = Math.min(y0, y);
								y1 = Math.max(y1, y);
							})
						);
						for (let y = 0; y < GS; y++)
							for (let x = 0; x < GS; x++)
								S[y * GS + x] =
									D[Math.min(383, Math.round(y * 1.5)) * 384 + Math.min(383, Math.round(x * 1.5))];
						await wait(0);
						const art = document.createElement('canvas');
						art.width = art.height = 1024;
						art
							.getContext('2d')!
							.putImageData(new ImageData(new Uint8ClampedArray(r.A.buffer), 1024, 1024), 0, 0);
						const wide = document.createElement('canvas');
						wide.width = wide.height = 1024;
						const wg = wide.getContext('2d');
						for (const [a, b] of [
							[-5, 0],
							[5, 0],
							[0, -5],
							[0, 5],
							[0, 0]
						])
							wg!.drawImage(art, a, b);
						await wait(0);
						const thin = (l: any[]) => l.filter((_: any, j: number) => !(j & 1));
						const tr_ = async (v: number) => {
							await wait(0);
							return trace(fine, M, M, v, pt).map(thin);
						};
						const F_ = {
							in2: await tr_(-4.5),
							o3: await tr_(3.5),
							o10: trace(D, 384, 384, 10, (x: number, y: number) => [x * 2 - 128, y * 2 - 128]),
							in1: await tr_(-1.2),
							eyes: eyesOf(im, c).map((e: any) => ({
								...e,
								L: e.L.map((l: any) => ({ ...l, p: smooth(l.q) }))
							})),
							body: body.map(thin),
							marks: c.glow ? nest(trace(gl_, M, M, 0, pt)) : [],
							D,
							S,
							M: r.M,
							F: r.F,
							art: wide,
							b: [x0, y0, x1, y1]
						};
						tint(F_);
						return F_;
					})());

			const tint = (f: any) => {
				const d = f.art.getContext('2d').getImageData(0, 0, 1024, 1024).data;
				for (const l of f.marks) {
					const xs = l.s[0].map((p: any[]) => p[0]),
						ys = l.s[0].map((p: any[]) => p[1]),
						a = Math.min(...xs),
						b = Math.max(...xs);
					l.y0 = Math.min(...ys);
					l.y1 = Math.max(...ys);
					const N = l.y1 - l.y0 > 60 ? 6 : 1,
						inn = (x: number, y: number) => {
							let o = false;
							for (const q of l.s)
								for (let i = 0, j = q.length - 1; i < q.length; j = i++) {
									const [A, B] = q[i],
										[C, D] = q[j];
									if (B > y !== D > y && x < ((C - A) * (y - B)) / (D - B) + A) o = !o;
								}
							return o;
						};
					l.t = [];
					for (let n = 0; n < N; n++) {
						const s = [0, 0, 0, 0];
						for (
							let y = l.y0 + ((l.y1 - l.y0) * n) / N;
							y <= l.y0 + ((l.y1 - l.y0) * (n + 1)) / N;
							y += N > 1 ? 3 : 1.5
						)
							for (let x = a; x <= b; x += 1.5)
								if (inn(x, y)) {
									const o = ((Math.round(y * 2) | 0) * 1024 + (Math.round(x * 2) | 0)) * 4;
									if (d[o + 3] > 200) {
										s[0] += d[o];
										s[1] += d[o + 1];
										s[2] += d[o + 2];
										s[3]++;
									}
								}
						if (s[3]) l.t.push(s.slice(0, 3).map((v) => v / s[3]));
					}
					if (!l.t.length) l.t.push([255, 255, 255]);
				}
				f.groups = [];
				f.marks.forEach((l: any, j: any) => {
					const m =
						l.t.length === 1 &&
						f.groups.find(
							(g: any) =>
								g.l.t.length === 1 &&
								(f.groups.length > 2 ||
									Math.hypot(...g.l.t[0].map((v: number, i: any) => v - l.t[0][i])) < 46)
						);
					m ? m.on.push(j) : f.groups.length < 3 ? f.groups.push({ l, on: [j] }) : f.groups[2].on.push(j);
				});
			};
			const flames: any[] = [],
				flame = (i: number, prog?: any) =>
					(flames[i] ??= fig(i).then((f: any) => {
						f.g = [];
						return grids(
							f.D,
							(o: any) => {
								f.g = o;
								prog?.(o);
							},
							i === cur || i === want ? 0 : 30
						).then((o) => (f.g = o));
					}));
			// the body's own movement: breathing, swaying hair and tail, the odd nod
			const bend = (x: number, y: number, t: number, pk: number, br: number, hd: number, flo: number) => {
				const X = x,
					Y = y,
					ha = dn(80, 215, x) * dn(150, 178, y) * pk,
					hb = up(328, 382, x) * dn(150, 175, y) * up(60, 85, y) * pk,
					ta = dn(95, 185, x) * up(192, 220, y) * dn(330, 362, y) * pk,
					s = Math.sin,
					c = Math.cos;
				y +=
					ha * (s(t * 2.1 + x * 0.034) * 8 + s(t * 3.7 + x * 0.07) * 2.5) +
					hb * s(t * 2.4 + x * 0.05) * 4 +
					ta * (s(t * 1.5 + x * 0.026) * 9 + s(t * 3.1 + y * 0.05) * 2);
				x += ha * c(t * 1.8 + y * 0.05) * 3.5 + ta * c(t * 1.7 + y * 0.03) * 4;
				const ax = Math.abs(x - 256),
					ex = up(95, 250, ax) * dn(400, 470, y) * (1 - pk);
				y += ex * (s(t * 1.9 - ax * 0.022) * 10 + s(t * 3.3 - ax * 0.05) * 2);
				const hi = cl((492 - y) / 492),
					bo = dn(235, 455, y),
					he = dn(135, 190, y),
					ch = up(120, 185, y) * dn(225, 315, y),
					sh = up(130, 165, y) * dn(190, 235, y),
					kn = up(300, 365, y) * dn(395, 470, y),
					dx = x - (262 + 43 * pk);
				x += s(t * 0.61) * 6.5 * hi ** 1.35 - dx * (ch * 0.062 * br + sh * 0.02 * br - kn * 0.03 * (1 - br));
				y += bo * 9.5 * br + sh * 4 * br * up(20, 95, Math.abs(dx)) + he * 4.5 * hd;
				x += he * (4 * hd - 2);
				y += flo * (1 + 0.5 * s(t * 1.1));
				return [2 * X - x, 2 * Y - y];
			};

			const SP: any[] = [],
				mixG = new Float32Array(GW * GW);
			const eye = (g: any, c: any, q: any, vis: number, P: any, bl: number, sc_ = 0) => {
				const D_ = sc_ || Z * dpr;
				if (sc_) g.scale(sc_, sc_);
				if (vis < 0.02) return;
				for (const e of q.eyes) {
					const [X, Y] = P(...e.c);
					g.save();
					g.translate(X, Y);
					g.scale(1, Math.max(0.05, 1 - bl * 0.96));
					g.translate(-e.c[0], -e.c[1]);
					g.globalAlpha = vis;
					g.shadowColor = css(c.ec, 0.9);
					for (const l of e.L) {
						g.shadowBlur = l === e.L[0] ? 13 * D_ : 0;
						if (l.rim) {
							g.fillStyle = '#000';
							g.fill(l.p, 'evenodd');
							g.shadowBlur = 6 * D_;
							g.strokeStyle = css(c.k[3]);
							g.lineWidth = 1.5;
							g.lineJoin = 'round';
							g.stroke(l.p);
						} else {
							g.fillStyle = l.c;
							g.fill(l.p, 'evenodd');
						}
					}
					g.restore();
				}
			};

			const blendG = (q: any, i: any, t: number, l: number) => {
				const u = ((t / 5.4) % 1) * FN,
					n = Math.floor(u),
					f = u - n,
					w = [
						(1 - f) ** 3 / 6,
						(3 * f ** 3 - 6 * f * f + 4) / 6,
						(-3 * f ** 3 + 3 * f * f + 3 * f + 1) / 6,
						f ** 3 / 6
					],
					[a, b, c, d] = w.map((_, j) => (i[(n + j + FN - 1) % FN] || i[i.length - 1])[l]);
				for (let k = 0; k < q.length; k++) q[k] = a[k] * w[0] + b[k] * w[1] + c[k] * w[2] + d[k] * w[3];
			};

			const box = (f: any, L: any) => {
				const x = Math.max(0, Math.floor((L.X + (f.b[0] - 112 - 256) * L.Z) * dpr)),
					y = Math.max(0, Math.floor((L.Y + (Math.max(-150, f.b[1] - 160) - 256) * L.Z) * dpr)),
					X = Math.min(S.width, Math.ceil((L.X + (f.b[2] + 112 - 256) * L.Z) * dpr)),
					Y = Math.min(S.height, Math.ceil((L.Y + (f.b[3] + 46 - 256) * L.Z) * dpr));
				return [x, y, X - x, Y - y];
			};
			// the pose at time t, as a function that moves any point of the figure
			const pose = (c: any, t: number) => {
				const B_ = (v: number) => {
						const x = (((v / 4.1) % 1) + 1) % 1;
						return x < 0.4 ? ez(x / 0.4) : x < 0.92 ? 1 - ez((x - 0.4) / 0.52) : 0;
					},
					br = B_(t),
					hd = B_(t - 0.22),
					bk = ((t + 2) % 5.7) / 0.17,
					bl = bk < 1 ? Math.sin(bk * Math.PI) : 0,
					hh = c.rg && bend(c.rg[4], c.rg[5], t, c.pk, br, hd, c.fl),
					dx = hh ? hh[0] - c.rg[4] : 0,
					dy = hh ? hh[1] - c.rg[5] : 0,
					P = (x: number, y: number) => {
						if (full_ === 2) return [x, y];
						const q = bend(x, y, t, c.pk, br, hd, c.fl);
						if (hh) {
							const e = dn(c.rg[2], c.rg[3], Math.hypot(x - c.rg[0], y - c.rg[1]));
							if (e > 0) {
								q[0] += (x + dx - q[0]) * e;
								q[1] += (y + dy - q[1]) * e;
							}
						}
						return q;
					};
				return { br, bl, P, all: (L: any[]) => L.map((l: any[]) => l.map((p: any[]) => P(p[0], p[1]))) };
			};
			// eyes are drawn once, sharp, and then only moved and blinked
			const eyes = (f: any, c: any, k: any) => {
				if (f.ek === k) return f.es;
				f.ek = k;
				return (f.es = f.eyes.map((e: any) => {
					let a = 0,
						b = 0;
					e.L.forEach((l: any) =>
						l.q.forEach((q: any[]) =>
							q.forEach(([x, y]) => {
								a = Math.max(a, Math.abs(x - e.c[0]));
								b = Math.max(b, Math.abs(y - e.c[1]));
							})
						)
					);
					a += 15;
					b += 15;
					const q = mk('');
					q.width = Math.ceil(a * 2 * k);
					q.height = Math.ceil(b * 2 * k);
					eye(q.getContext('2d'), c, { eyes: [e] }, 1, () => [a, b], 0, k);
					return { q, a, b, c: e.c };
				}));
			};
			// ---- one figure. rise: how much of it has been drawn so far, from the ground up
			const figure = (g: any, i: any, t: number, L: any, ox: number, oy: number, rise = 1, sh = true) => {
				const f = figs[i]?.v;
				if (!f) return;
				const c = CAST[i],
					k = c.k,
					s = L.Z * dpr,
					p = pose(c, t),
					lo = c.fl ? 700 : 497,
					hi = 524 - (524 + 150) * rise;
				PB = p.all;
				g.save();
				g.setTransform(s, 0, 0, s, (L.X + ox - 256 * L.Z) * dpr, (L.Y + oy - 256 * L.Z) * dpr);
				let outer;
				if (f.g?.length && full_ !== 3) {
					g.save();
					g.beginPath();
					g.rect(-400, hi, 1400, lo - hi);
					g.clip();
					const C_ = [css(mixv(k[1], k[2], 0.32)), css(k[2]), css(mixv(k[3], [1, 1, 1], 0.25))];
					for (let l = 0; l < 3; l++) {
						blendG(mixG, f.g, t, l);
						g.fillStyle = C_[l];
						const q = smooth(
							p.all(trace(mixG, GW, GW, 0, (x: number, y: number) => [x * 5 - 94, y * 5 - 124]))
						);
						outer ||= q;
						g.fill(q);
					}
					g.beginPath();
					for (let i = 0; i < 44; i++) {
						const h = (j: number) => {
								const v = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453;
								return v - Math.floor(v);
							},
							l = (h(1) + t * (0.07 + h(2) * 0.12)) % 1,
							x = 256 + (h(3) - 0.5) * 440 * (1 - l * 0.25) + Math.sin(t * (1 + h(4)) + i) * 14,
							y = 490 - l * 600,
							r = (1.2 + h(5) * 2.6) * Math.sin(Math.PI * l);
						g.moveTo(x, y - r * 1.8);
						g.lineTo(x + r, y);
						g.lineTo(x, y + r * 1.8);
						g.lineTo(x - r, y);
					}
					g.fill();
					g.restore();
				}
				g.fillStyle = css(mixv([0, 0, 0], k[0], 0.1));
				g.fill(smooth(p.all(f.body)));
				for (const l of f.marks) {
					g.fillStyle = `rgb(${l.t[l.t.length >> 1].map(Math.round)})`;
					g.fill(smooth(p.all(l.s)), 'evenodd');
				}
				g.restore();
			};
			// ---- the renderer: 13 KB of WebAssembly that fills flat shapes with soft edges, straight into memory
			const wasm = await (async () => {
				for (const k of ['s', 'p'])
					try {
						return await WebAssembly.compileStreaming(
							fetch(file(k === 's' ? 'landing-simd.wasm' : 'landing-plain.wasm'))
						);
					} catch {}
				throw Error('no WebAssembly');
			})();
			const flat_ = (q: any, step = 1.6) => {
				const V = [],
					n = [];
				for (const l of q) {
					const N = l.length,
						m = (a: any[], b: any[]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
						o = [];
					for (let i = 0; i < N; i++) {
						const a = m(l[(i - 1 + N) % N], l[i]),
							c = l[i],
							b = m(l[i], l[(i + 1) % N]),
							k = Math.max(1, Math.min(6, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)));
						for (let j = 0; j < k; j++) {
							const t = j / k,
								u = 1 - t;
							o.push(
								u * u * a[0] + 2 * u * t * c[0] + t * t * b[0],
								u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]
							);
						}
					}
					V.push(...o);
					n.push(o.length / 2);
				}
				return { v: new Float32Array(V), n: new Int32Array(n) };
			};
			const rgb = (v: any[], h = 1) => v.map((x: number) => Math.min(255, Math.round(x * h))),
				u32 = (c: number[]) => ((255 << 24) | (c[2] << 16) | (c[1] << 8) | c[0]) >>> 0,
				tone = (v: any) => v.map((x: any) => Math.round(Math.sqrt(cl(x)) * 255));
			const HS = new Float32Array(220);
			for (let i = 0; i < 44; i++)
				for (let j = 1; j < 6; j++) {
					const v = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453;
					HS[i * 5 + j - 1] = v - Math.floor(v);
				}
			let R: any = null,
				lean = [0, 0];
			const engine = () => {
				const L = lay(),
					x = Math.max(0, Math.floor((L.X - 306 * L.Z) * dpr)),
					y = Math.max(0, Math.floor((L.Y - 408 * L.Z) * dpr)),
					w = Math.min(S.width, Math.ceil((L.X + 306 * L.Z) * dpr)) - x,
					h = Math.min(S.height, Math.ceil((L.Y + 292 * L.Z) * dpr)) - y,
					e: any = new WebAssembly.Instance(wasm).exports,
					out = e.init(w, h);
				fb = [x, y, w, h];
				F.width = w;
				F.height = h;
				Object.assign(F.style, {
					left: x / dpr + 'px',
					top: y / dpr + 'px',
					width: w / dpr + 'px',
					height: h / dpr + 'px'
				});
				cutUp();
				R = { e, out, w, h, L, id: null, figs: [], slots: [], n: 0, sp: 0, o: e.alloc(16) };
				R.sp = send(HS);
			};
			const send = (a: any) => {
					const p = R.e.alloc(a.byteLength);
					new a.constructor(R.e.memory.buffer, p, a.length).set(a);
					return p;
				},
				shp = (q: any) => ({ v: send(q.v), n: send(q.n), k: q.n.length });
			// artwork data for one figure moves into the renderer's memory once
			const FS = GW * GW * 3,
				figR = (i: number) => {
					const f = figs[i].v;
					let q = R.figs[i];
					if (!q) {
						f.fl ??= {
							o10: flat_(f.o10),
							o3: flat_(f.o3),
							b0: flat_(f.body),
							b1: flat_(f.in1),
							b2: flat_(f.in2),
							m: f.marks.map((l: any) => flat_(l.s))
						};
						q = R.figs[i] = { have: 0, fire: R.e.alloc(FS * 2 * FN), m: f.fl.m.map(shp) };
						for (const k of ['o10', 'o3', 'b0', 'b1', 'b2']) q[k] = shp(f.fl[k]);
					}
					const N = Math.min(FN, f.g?.length || 0);
					if (q.have < N) {
						const m = new Int16Array(R.e.memory.buffer, q.fire, FS * FN);
						for (let j = q.have, c = 0; j < N && c < 9; j++, c++) {
							for (let l = 0; l < 3; l++) {
								const s = f.g[j][l],
									o = (j * 3 + l) * GW * GW;
								for (let z = 0; z < s.length; z++) m[o + z] = Math.max(-2e3, Math.min(2e3, s[z] * 64));
							}
							q.have = j + 1;
						}
					}
					return q;
				};
			// a plate's middle, ready to sit behind the figure
			const slot = (P: any) => {
					if (P.tex) return 0;
					let s = R.slots.find((s: any) => s.P === P);
					if (!s) {
						if (R.slots.length < 4) {
							s = { p: R.e.alloc(R.w * R.h * 4) };
							R.slots.push(s);
						} else s = R.slots.reduce((a: any, b: any) => (a.u < b.u ? a : b));
						s.P = P;
						rows(s, 0, R.h);
					}
					s.u = ++R.n;
					return s.p;
				},
				rows = (s: any, a: number, b: number) => {
					if (b > a)
						new Uint8ClampedArray(R.e.memory.buffer, s.p + a * R.w * 4, (b - a) * R.w * 4).set(
							s.P.getContext('2d').getImageData(fb[0], fb[1] + a, R.w, b - a).data
						);
				};
			const lut = (q: number, a: any) => {
				const m = new Uint32Array(R.e.memory.buffer, R.e.lutp(), 64);
				for (let i = 0; i < 64; i++) m[i] = a(i / 63);
			};
			const look = (i: any) => {
				const f = figs[i].v;
				return (f.lk ??= (() => {
					const k = CAST[i].k,
						b = tone(mixv([0, 0, 0], k[0], 0.1)),
						on = (a: any[], c: any, m: number) => a.map((x: number, i: any) => x + (c[i] - x) * m),
						a2 = tone(k[2]),
						a3 = tone(k[3]),
						E = [0, 1].map((w) => (u: number) => {
							const [c, a] =
								u < 0.45
									? [a2, 0.75 - (0.63 * u) / 0.45]
									: [on(a2, a3, (u - 0.45) / 0.55), 0.12 + (0.48 * (u - 0.45)) / 0.55];
							let z = on(b, c, a * 0.42);
							if (w) z = on(z, c, a);
							return u32(rgb(z));
						});
					return {
						b: u32(b),
						E,
						f: [tone(mixv(k[1], k[2], 0.32)), a2, tone(mixv(k[3], [1, 1, 1], 0.25))].map(u32),
						k2: u32(a2),
						k3: u32(a3)
					};
				})());
			};
			const stand = (i: any, t: number, ox: number, oy: number, z = 1) => {
				const c = CAST[i],
					B_ = (v: number) => {
						const x = (((v / 4.1) % 1) + 1) % 1;
						return x < 0.4 ? ez(x / 0.4) : x < 0.92 ? 1 - ez((x - 0.4) / 0.52) : 0;
					},
					br = B_(t),
					bk = ((t + 2) % 5.7) / 0.17,
					g = c.rg || [0, 0, 0, 1, 0, 0],
					L = LF(i);
				R.e.pose(t, c.pk, br, B_(t - 0.22), c.fl, c.rg ? 1 : 0, ...g, full_ === 2 ? 1 : 0);
				R.e.view((L.X + ox) * dpr - fb[0], (L.Y + oy) * dpr - fb[1], L.Z * dpr, z);
				return { br, bl: bk < 1 ? Math.sin(bk * Math.PI) : 0 };
			};
			const add = (q: any, d = 1) => R.e.loops(q.v, q.n, q.k, d);
			// one living figure. rise: how much of it has been drawn so far, from the ground up
			const live = (i: number, t: number, ox: number, oy: any, rise = 1) => {
				const { e } = R,
					L = LF(i),
					c = CAST[i],
					f = figs[i].v,
					q = figR(i),
					K = look(i),
					s = L.Z * dpr,
					p = stand(i, t, ox, oy),
					X0 = (L.X + ox) * dpr - fb[0],
					Y0 = (L.Y + oy) * dpr - fb[1],
					row = (u: number) => Math.round(Y0 + (u - 256) * s),
					hi = rise < 1 ? row(504 - (504 + 150) * rise) : 0,
					lo = c.fl ? R.h : row(497),
					u = ((t / 5.4) % 1) * FN;
				// layers: 0 to 2 fire, 3 sparks, 4 to 6 body and its two edge lines, 7 to 9 markings, 10 to 12 the drawing edge
				if (q.have) {
					e.clip(hi, lo);
					for (let l = 0; l < 3; l++) {
						e.layer(l);
						e.fire(q.fire, q.have, l, u, 1 / 64);
						e.fill(l, K.f[l], 1, 0, 0, 0, 0);
					}
					e.layer(3);
					e.sparks(R.sp, t);
					e.fill(3, K.f[2], 1, 0, 0, 0, 0);
				}
				e.clip(hi, R.h);
				[q.b0, q.b1, q.b2].forEach((l, n) => {
					e.layer(4 + n);
					add(l);
				});
				const kx = (390 / 171700 / s) * 63,
					ky = (140 / 171700 / s) * 63,
					k0 = ((196 * 390 + 196 * 140) / 171700) * 63 + 0.5 - X0 * kx - Y0 * ky;
				lut(0, K.E[1]);
				e.fill(4, 0, 1, 1, k0, kx, ky);
				lut(0, K.E[0]);
				e.fill(5, 0, 1, 1, k0, kx, ky);
				e.fill(6, K.b, 1, 0, 0, 0, 0);
				const h = 1.2 + 0.25 * p.br;
				f.groups.forEach((g: any, n: number) => {
					e.layer(7 + n);
					for (const j of g.on) add(q.m[j]);
					const l = g.l;
					if (l.t.length === 1) e.fill(7 + n, u32(rgb(l.t[0], h)), 1, 0, 0, 0, 0);
					else {
						const n_ = l.t.length - 1;
						lut(0, (v: number) => {
							const x = v * n_,
								a = Math.min(n_ - 1, Math.floor(x));
							return u32(
								rgb(
									l.t[a].map((z: number, m: any) => z + (l.t[a + 1][m] - z) * (x - a)),
									h
								)
							);
						});
						e.at(l.c[0], l.c[1], R.o);
						const y = new Float32Array(e.memory.buffer, R.o, 2)[1],
							a = y + (l.y0 - l.c[1]) * s,
							b = y + (l.y1 - l.c[1]) * s;
						e.fill(7 + n, 0, 1, 1, (-a / (b - a)) * 63, 0, 63 / (b - a));
					}
				});
				if (rise < 1 && rise > 0) {
					const w = 1 - up(0.86, 1, rise);
					[
						[26, 0.16, K.k3],
						[12, 0.3, K.k3],
						[3, 1, 0xffffffff]
					].forEach(([n, a, o], j) => {
						e.clip(hi, hi + Math.ceil(n * s * 0.6));
						e.layer(10 + j);
						q.have ? e.fire(q.fire, q.have, 0, u, 1 / 64) : add(q.b0);
						e.fill(10 + j, o, a * w, 0, 0, 0, 0);
					});
				}
				e.clip(0, R.h);
				return { ...p, hi, s, ox, oy };
			};
			const flash = (i: number, t: number, a: number, z: number, k = 13) => {
				if (a <= 0) return;
				const q = figR(i),
					K = look(i);
				(stand as any)(i, t, ...lean, z);
				R.e.layer(k);
				add(q.o10);
				R.e.fill(k, K.k3, a * 0.5, 0, 0, 0, 0);
				R.e.layer(k + 1);
				add(q.o3);
				R.e.fill(k + 1, 0xffffffff, a, 0, 0, 0, 0);
			};
			const under = (a: number, b = 0, x = 0, y = 0, r = 0) => {
				R.e.mode(hw ? 1 : 0);
				R.e.flush(hw ? 0 : a, b, x, y, r);
			};
			const show = () => {
				const n = R.w * R.h * 4;
				if (!R.id || !R.id.data.length)
					R.id = new ImageData(new Uint8ClampedArray(R.e.memory.buffer, R.out, n), R.w, R.h);
				FG!.putImageData(R.id, 0, 0);
			};
			// eyes and the colour peek sit on top as ordinary drawing
			const face = (i: number, p: any) => {
				const f = figs[i].v,
					L = LF(i);
				FG!.save();
				if (p.hi) {
					FG!.beginPath();
					FG!.rect(0, p.hi, R.w, R.h);
					FG!.clip();
				}
				if (full_ === 2) {
					const n = Math.round(512 * p.s);
					if (f.big?.width !== n) {
						f.big = mk('');
						f.big.width = f.big.height = n;
						const g = f.big.getContext('2d');
						g.imageSmoothingQuality = 'high';
						g.drawImage(f.art0 || f.art, 0, 0, n, n);
					}
					FG!.drawImage(
						f.big,
						Math.round((L.X + p.ox - 256 * L.Z) * dpr) - fb[0],
						Math.round((L.Y + p.oy - 256 * L.Z) * dpr) - fb[1]
					);
				} else
					for (const e of eyes(f, CAST[i], p.s)) {
						R.e.at(e.c[0], e.c[1], R.o);
						const [x, y] = new Float32Array(R.e.memory.buffer, R.o, 2),
							w = e.a * p.s,
							h = e.b * p.s * Math.max(0.05, 1 - p.bl * 0.96);
						FG!.drawImage(e.q, x - w, y - h, w * 2, h * 2);
					}
				FG!.restore();
				if (rv > 0.5 && full_ !== 2) {
					const g: any = FG,
						c = CAST[i],
						q = pose(c, T_),
						X = (px_ - L.X - p.ox) / L.Z + 256,
						Y = (py_ - L.Y - p.oy) / L.Z + 256,
						ring = () => {
							g!.beginPath();
							for (let i = 0; i <= 60; i++) {
								const a = (i / 60) * 6.2832,
									r = rv + Math.sin(a * 5 + T_ * 3) * rv * 0.035 + Math.sin(a * 8 - T_ * 4) * rv * 0.02;
								g!.lineTo(X + Math.cos(a) * r, Y + Math.sin(a) * r);
							}
							g!.closePath();
						},
						[ax, ay] = q.P(X, Y);
					g!.save();
					g!.setTransform(
						p.s,
						0,
						0,
						p.s,
						(L.X + p.ox - 256 * L.Z) * dpr - fb[0],
						(L.Y + p.oy - 256 * L.Z) * dpr - fb[1]
					);
					g!.clip(smooth(q.all(f.body)));
					g!.save();
					ring();
					g!.clip();
					g!.drawImage(f.art, ax - X, ay - Y, 512, 512);
					g!.restore();
					ring();
					g!.strokeStyle = css(c.k[3]);
					g!.lineWidth = 3;
					g!.stroke();
					g!.restore();
				}
			};
			// ---- plates
			const blurTo = (w: number, h: number, s: number, draw: any) => {
				const q = mk('');
				q.width = Math.max(1, Math.ceil(w * s));
				q.height = Math.max(1, Math.ceil(h * s));
				const g = q.getContext('2d');
				draw(g, s, q);
				return q;
			};
			let wm: any = null;
			const font = () => {
				const cs = getComputedStyle(h1),
					fs = parseFloat(cs.fontSize),
					r = h1.firstElementChild.getBoundingClientRect(),
					o = root.getBoundingClientRect();
				wm = { fs, fam: cs.fontFamily, top: r.top - o.top };
				G!.font = `300 ${fs}px ${wm.fam}`;
				if ('letterSpacing' in G!) G.letterSpacing = -0.045 * fs + 'px';
				const m = G!.measureText('Dexterity');
				$('#pin').style.setProperty(
					'--tl',
					Math.max(20, (cw - m.width - 0.045 * fs) / 2 - m.actualBoundingBoxLeft) + 'px'
				);
			};
			const masks: any = {};
			const title = (g: any, txt: any, k: any[], fit?: any, slow?: any) => {
				const set = (c: any, z: number, fs: number) => {
					c.font = `300 ${fs * z}px ${wm.fam}`;
					if ('letterSpacing' in c) c.letterSpacing = -0.045 * fs * z + 'px';
					c.textBaseline = 'alphabetic';
				};
				let fs = wm.fs * dpr;
				set(g, 1, fs);
				let m = g.measureText(txt);
				if (fit) {
					const f = Math.min(1.12, (S.width * 0.93) / m.width);
					fs *= f;
					set(g, 1, fs);
					m = g.measureText(txt);
				}
				const A = m.fontBoundingBoxAscent,
					D = m.fontBoundingBoxDescent,
					x = (S.width - m.width - 0.045 * fs) / 2 + 0.0 * fs,
					y = wm.top * dpr + wm.fs * dpr * 0.5 + (A - D) / 2,
					pd = fs * 0.3,
					X = x - pd,
					Y = y - fs * 0.86 - pd,
					w = m.width + pd * 2,
					h = fs * 1.16 + pd * 2;
				const key = txt + fs + '|' + S.width,
					mk3 =
						masks.k === key
							? masks.v
							: [
									[0.1, 0.26],
									[0.25, 0.09],
									[0.5, 0.022]
								].map(
									([z, bl]) =>
										() =>
											blurTo(w, h, z, (c2: any, s: any, q: any) => {
												set(c2, z, fs);
												c2.shadowColor = '#fff';
												c2.shadowBlur = bl * fs * z;
												c2.shadowOffsetX = q.width * 2;
												c2.fillStyle = '#000';
												c2.fillText(txt, (x - X) * z - q.width * 2, (y - Y) * z);
											})
								),
					steps = [k[2], k[2], k[3]].map((c, n) => () => {
						const m = (mk3[n] = typeof mk3[n] === 'function' ? mk3[n]() : mk3[n]),
							q = mk('');
						q.width = m.width;
						q.height = m.height;
						const t = q.getContext('2d');
						t!.drawImage(m, 0, 0);
						t!.globalCompositeOperation = 'source-in';
						t!.fillStyle = css(c);
						t!.fillRect(0, 0, q.width, q.height);
						g.imageSmoothingQuality = n ? 'medium' : 'low';
						g.drawImage(q, X, Y, w, h);
					});
				if (txt === 'Dexterity') {
					masks.k = key;
					masks.v = mk3;
				}
				const end = () => {
					set(g, 1, fs);
					g.fillStyle = '#fff';
					g.fillText(txt, x, y);
					return [Math.floor(X), Math.floor(Y), Math.ceil(w) + 1, Math.ceil(h) + 1];
				};
				if (!slow) return (steps.forEach((f) => f()), end());
				return (async () => {
					for (const f of steps) {
						f();
						await raf_();
					}
					return end();
				})();
			};
			const halo = (g: any, i: any, L: any) => {
				L = LF(i);
				const f = figs[i].v,
					k = CAST[i].k,
					b = box(f, L),
					z = 0.2;
				return [
					[70, 0.9, k[1]],
					[70, 0.8, k[2]],
					[26, 0.7, k[2]]
				].map(([bl, a, c]: any) => () => {
					const q = blurTo(b[2], b[3], z, (g2: any, s: number, q: any) => {
						const u = L.Z * dpr * s;
						g2.shadowColor = css(c, a);
						g2.shadowBlur = bl * u;
						g2.shadowOffsetX = q.width * 2;
						g2.setTransform(
							u,
							0,
							0,
							u,
							((L.X - 256 * L.Z) * dpr - b[0]) * s - q.width * 2,
							((L.Y - 256 * L.Z) * dpr - b[1]) * s
						);
						g2.fill(smooth(f.body));
					});
					g.globalAlpha = 0.9;
					g.imageSmoothingQuality = 'high';
					g.drawImage(q, ...b);
					g.globalAlpha = 1;
				});
			};
			// the figure's reflection, broken up by the water
			const water = (i: number, L0: any, slow?: any) => {
				const c = CAST[i];
				if (c.gd > 0.1) return null;
				const L = LF(i),
					f = figs[i].v,
					b = box(f, L),
					sy = Math.round((L0.Y + (0.457 + 0.021 + c.gd) * 512 * L0.Z) * dpr),
					h = S.height - sy;
				if (h < 8) return null;
				const t = mk('');
				t.width = b[2];
				t.height = b[3];
				const g = t.getContext('2d');
				figure(g, i, 0.9, L, -b[0] / dpr, -b[1] / dpr, 1, false);
				const R = mk('');
				R.width = b[2];
				R.height = h;
				const r = R.getContext('2d'),
					st = Math.max(2, Math.round(2 * dpr)),
					base = sy - b[1] - 9 * L.Z * dpr,
					row = (v: number) => {
						const u = v / dpr;
						r!.globalAlpha = 0.58 * (1 - v / h);
						r!.drawImage(
							t,
							0,
							Math.max(0, base - v * 1.08 - st),
							b[2],
							st,
							Math.sin(u * 0.17 + Math.sin(u * 0.05) * 2) * (1.5 + u * 0.06) * dpr,
							v,
							b[2],
							st
						);
					},
					out = { R, x: b[0], y: sy, h };
				if (!slow) {
					for (let v = 0; v < h; v += st) row(v);
					return out;
				}
				return (async () => {
					await nap(i);
					for (let v = 0, n = 0; v < h; v += st) {
						row(v);
						if (++n % 40 === 0) await nap(i);
					}
					return out;
				})();
			};
			const base = async (i: number, L: any, bare?: any) => {
				const w = S.width / dpr / L.s,
					h = S.height / dpr / L.s,
					x = L.ax - L.X / L.s,
					y = L.ay - L.Y / L.s,
					b = await blob(i, L.k),
					P = mk('');
				P.width = S.width;
				P.height = S.height;
				const g: any = P.getContext('2d', CP);
				try {
					const m = await createImageBitmap(b, Math.round(x), Math.round(y), Math.round(w), Math.round(h), {
						resizeWidth: P.width,
						resizeHeight: P.height,
						resizeQuality: 'high'
					});
					await raf_();
					g!.drawImage(m, 0, 0);
					m.close();
				} catch {
					const im = new Image();
					im.src = URL.createObjectURL(b);
					await im.decode();
					g!.drawImage(im, x, y, w, h, 0, 0, P.width, P.height);
				}
				// the ground settles into the page, which also quiets the picture behind the search bar
				const q = g!.createLinearGradient(0, P.height * 0.72, 0, P.height);
				q.addColorStop(0, 'rgba(3,6,15,0)');
				q.addColorStop(0.55, 'rgba(3,6,15,.42)');
				q.addColorStop(1, 'rgba(3,6,15,1)');
				g!.fillStyle = q;
				g!.fillRect(0, P.height * 0.72, P.width, P.height * 0.28 + 1);
				if (!bare) clouds(g, i, L);
				return P;
			};
			// ---- sky: skylines and stars measured from the artwork, clouds from one small looping noise field
			const SKY = await (await fetch(file('sky.json'))).json(),
				bin = (s: string, T: Uint16ArrayConstructor) => {
					const b = atob(s),
						a = new Uint8Array(b.length);
					for (let j = 0; j < a.length; j++) a[j] = b.charCodeAt(j);
					return new T(a.buffer);
				};
			const rim_ = (i: any, L: any) => {
					const c = L.k + i;
					return (SKY['c' + c] ??= Float32Array.from(bin(SKY.h[c], Uint16Array), (v) => v / 16));
				},
				pin = (L: any) => ({ x: L.ax - L.X / L.s, y: L.ay - L.Y / L.s, z: 1 / (L.s * dpr) });
			const NF = 256,
				fog = (() => {
					let f;
					return () =>
						(f ??= (() => {
							const r = new Float32Array(4096);
							let s = 7;
							for (let i = 0; i < 4096; i++) {
								s = (s * 16807) % 2147483647;
								r[i] = s / 2147483647;
							}
							const n = (x: number, y: number, p: number, o: number) => {
									const i = Math.floor(x),
										j = Math.floor(y),
										a = ez(x - i),
										b = ez(y - j),
										v = (u: number, w: number) =>
											r[((((u % p) + p) % p) + (((w % p) + p) % p) * p + o) & 4095],
										m = (p: number, q: number, t: number) => p + (q - p) * t;
									return m(m(v(i, j), v(i + 1, j), a), m(v(i, j + 1), v(i + 1, j + 1), a), b);
								},
								A = new Float32Array(NF * NF),
								B = new Float32Array(NF * NF);
							for (let y = 0; y < NF; y++)
								for (let x = 0; x < NF; x++) {
									const u = x / NF,
										v = y / NF,
										k = y * NF + x;
									A[k] = n(u * 8, v * 8, 8, 0);
									B[k] = n(u * 16, v * 16, 16, 100) * 0.7 + n(u * 32, v * 32, 32, 900) * 0.3;
								}
							return [A, B];
						})());
				})();
			const clouds = (g: any, i: any, L: any) => {
				const [A, B] = fog(),
					k = CAST[i].k,
					U = 512 * L.Z * dpr,
					z = 8,
					w = Math.ceil(S.width / z),
					h = Math.ceil((L.Y * dpr + 0.42 * U) / z),
					c1 = tone(mixv([0, 0, 0], k[0], 0.8).map((v: number, j: any) => v + k[1][j] * 0.56)),
					c2 = tone(k[2]),
					q = mk('');
				q.width = w;
				q.height = h;
				const x = q.getContext('2d'),
					m = x!.createImageData(w, h),
					at = (F: any[], u: number, v: number) => {
						u *= NF;
						v *= NF;
						const i = Math.floor(u),
							j = Math.floor(v),
							a = u - i,
							b = v - j,
							o = (p: number, q: number) => F[(((q % NF) + NF) % NF) * NF + (((p % NF) + NF) % NF)];
						return (
							(o(i, j) * (1 - a) + o(i + 1, j) * a) * (1 - b) +
							(o(i, j + 1) * (1 - a) + o(i + 1, j + 1) * a) * b
						);
					};
				for (let y = 0; y < h; y++)
					for (let X = 0; X < w; X++) {
						const e = ((X + 0.5) * z - L.X * dpr) / U,
							Y = ((y + 0.5) * z - L.Y * dpr) / U,
							u = (e * 1.25) / 8,
							v = (Y * 7.5 + 3) / 8,
							f = at(A, u, v) * 0.6 + at(B, u, v) * 0.4,
							a = up(0.46, 0.68, f) * up(-0.5, -0.12, Y) * dn(0.2, 0.42, Y) * 0.72,
							b = up(0.43, 0.52, f) * dn(0.52, 0.64, f) * up(-0.45, -0.08, Y) * dn(0.2, 0.4, Y) * 0.3,
							o = a + b - a * b,
							p = (y * w + X) * 4;
						if (o <= 0) continue;
						for (let j = 0; j < 3; j++) m.data[p + j] = (c1[j] * a * (1 - b) + c2[j] * b) / o;
						m.data[p + 3] = o * 255;
					}
				x!.putImageData(m, 0, 0);
				const H = rim_(i, L),
					t = pin(L);
				g.save();
				g.beginPath();
				g.moveTo(0, 0);
				for (let X = 0; X <= S.width; X += 1) {
					const n = Math.min(H.length - 1, Math.max(0, Math.round(t.x + X * t.z)));
					g.lineTo(X, (H[n] - t.y) / t.z);
				}
				g.lineTo(S.width, 0);
				g.closePath();
				g.clip();
				g.imageSmoothingQuality = 'high';
				g.drawImage(q, 0, 0, w * z, h * z);
				g.restore();
			};
			// ---- enhanced backdrop. Only for real graphics cards: the still picture becomes a live one
			let pace0 = 0,
				bad = 0,
				lifting = false;
			const never = () => {
				try {
					return sessionStorage.dexLite === '1';
				} catch {
					return false;
				}
			};
			const card = () => {
				const cv = mk('full'),
					trc = mk('full'),
					TG: any = trc.getContext('2d');
				TG!.ox = TG!.oy = 0;
				trc.style.display = 'none';
				const gl: any = cv.getContext('webgl2', {
					alpha: false,
					antialias: false,
					depth: false,
					stencil: false,
					powerPreference: 'high-performance',
					failIfMajorPerformanceCaveat: !hooks.__forceGL
				});
				if (!gl) return null;
				const di = gl.getExtension('WEBGL_debug_renderer_info'),
					nm = di ? gl.getParameter(di.UNMASKED_RENDERER_WEBGL) : '';
				if (
					(!hooks.__forceGL && /swiftshader|llvmpipe|softpipe|basic render|software/i.test(nm)) ||
					gl.getParameter(gl.MAX_TEXTURE_SIZE) < 8192
				)
					return null;
				const HD = '#version 300 es\nprecision highp float;precision highp sampler2D;\n',
					CM = `uniform sampler2D A,B,Z,N,HA,HB;uniform vec2 R,C;uniform float U,t,rr,ra,z,am;uniform vec3 im,k0[2],k1[2],k2[2],k3[2];uniform vec4 em[2];uniform float gd[2];
float up(float a,float b,float x){return smoothstep(a,b,x);}float dn(float a,float b,float x){return 1.-smoothstep(a,b,x);}float core(vec3 c){return up(.80,.96,min(c.r,min(c.g,c.b)));}
`,
					FM =
						HD +
						CM +
						`out vec4 o;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float rim(sampler2D H,float x){float u=clamp(im.x+x*im.z-.5,0.,float(textureSize(H,0).x)-2.),i=floor(u);return(mix(texelFetch(H,ivec2(i,0),0).r,texelFetch(H,ivec2(i+1.,0),0).r,u-i)-im.y)/im.z;}
vec3 world(sampler2D P,sampler2D H,int j,vec2 f){vec2 e=(f-C)/U,q=f;float sh=.478+.009*sin(e.x*2.3+1.)+.004*sin(e.x*7.1)+gd[j],dep=e.y-sh,g=0.;
 // water: the same picture, carried by two slow ripples that stretch toward the viewer
 if(dep>0.&&gd[j]<.1){float per=dep/(.05+dep*1.4);vec2 a=texture(N,vec2(e.x*.9+t*.030,per*3.2-t*.085)).rg,b=texture(N,vec2(e.x*2.4-t*.040,per*8.7-t*.19)).rg;float w=up(0.,.03,dep)*am;q.x+=((a.r-.5)*.046+(b.r-.5)*.020)*(.30+dep*5.)*U*w;q.y+=(b.g-.5)*.055*(.30+dep*2.5)*U*w;q.y=max(q.y,(sh+.002)*U+C.y);g=up(.56,.74,b.r)*up(.42,.62,a.r)*w;}
 vec3 c=texture(P,q/R).rgb;c+=sqrt(k2[j]*.6+k3[j]*.4)*g*exp(-e.x*e.x*1.3)*exp(-dep*5.)*.62;
 if(dep<0.){float w=1.-core(c),y=rim(H,f.x),m=clamp(.5+y-f.y,0.,1.)*w,Y=e.y;
  if(m>0.){vec2 p=vec2(e.x*1.25+t*.085,Y*7.5+3.)/8.;float v=texture(N,p).r*.6+texture(N,p+vec2(t*.0055,t*.0016)).g*.4,a=up(.42,.64,v)*up(-.5,-.12,Y)*dn(.2,.42,Y)*.88,b=up(.43,.52,v)*dn(.52,.64,v)*up(-.45,-.08,Y)*dn(.2,.4,Y)*.44;c=mix(c,sqrt(k0[j]*.8+k1[j]*.56),a*m);c=mix(c,sqrt(k2[j]),b*m);}
  // mist along the shore
  float s=texture(N,vec2(e.x*.34-t*.026,Y*.9+t*.004)).r*.65+texture(N,vec2(e.x*.8-t*.042,Y*1.9)).r*.35;c=mix(c,sqrt(k0[j]*.7+k1[j]*.6),up(.46,.78,s)*up(.20,.40,Y)*dn(.45,.478,Y)*exp(-e.x*e.x*.35)*.46*w*am);
  if(em[j].w==1.){float l=length((e-em[j].xy)*vec2(1.,.75));c+=sqrt(k2[j]+k3[j]*.4)*exp(-l/em[j].z)*(.20*sin(t*1.7)+.10*sin(t*4.3+1.))*w*am;}
  if(em[j].w==2.&&abs(e.x-em[j].x)<.17&&f.y>y&&Y<.32&&c.g>.55&&c.b<.8)c*=1.-w*am*.62*(.5+.5*sin(t*2.1+h(floor((e-em[j].xy)*vec2(46.,30.)))*40.));}
 return c;}
void main(){vec2 f=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y);float d=distance(f,C);vec3 c;if(rr<=0.||d>rr)c=world(A,HA,0,f);else c=world(B,HB,1,f);if(z>0.)c=mix(c,texture(Z,f/R).rgb,z);
 if(rr>0.&&d<rr&&rr<9e5){float q=rr-d;vec3 a=sqrt(k2[1]),b=sqrt(k3[1]);c=mix(c,a,.22*ra*step(q,rr*.16));c=mix(c,a,.45*ra*step(q,rr*.07));c=mix(c,b,ra*clamp(rr*.02+3.-q,0.,1.)*clamp(q,0.,1.));}
 o=vec4(c+(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.,1.);}`,
					VQ =
						HD +
						`void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}`,
					VS =
						HD +
						CM +
						`uniform float j,dp;layout(location=0) in vec3 s;out vec2 v;out float w,x;out vec2 p;void main(){float q=fract(sin(s.x*12.9898+s.y*78.233)*43758.5453),r=(s.z>120.||q>.60?22.:10.)*dp;w=pow(.5+.5*sin(t*(.9+fract(q*13.)*2.3)+q*90.),2.6)*min(1.,s.z/70.)*1.35;x=r>14.*dp?1.:0.;v=(vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.);p=(s.xy+.5-im.xy)/im.z;vec2 c=(p+v*r)/R*2.-1.;gl_Position=vec4(c.x,-c.y,0.,1.);v*=r/dp;}`,
					FS =
						HD +
						CM +
						`uniform float j,dp;in vec2 v,p;in float w,x;out vec4 o;void main(){vec2 f=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y);bool in_=rr>0.&&distance(f,C)<=rr;if(in_!=(j>.5))discard;vec3 b=j>.5?texture(B,f/R).rgb:texture(A,f/R).rgb;float l=length(v),g=exp(-l*l*.55)+x*(exp(-abs(v.x)*1.3)*exp(-abs(v.y)*.30)+exp(-abs(v.y)*1.3)*exp(-abs(v.x)*.30))*.55;int i=j>.5?1:0;o=vec4(mix(sqrt(k3[i]),vec3(1.),.6)*g*w*am*(1.-core(b))*(1.-z),0.);}`,
					VL =
						HD +
						CM +
						`uniform vec4 l;uniform float dp;out vec2 v;void main(){vec2 d=normalize(l.zw-l.xy),n=vec2(-d.y,d.x);v=vec2(gl_VertexID&1,(gl_VertexID>>1)*2-1);vec2 c=(mix(l.xy,l.zw,v.x)+n*v.y*3.*dp)/R*2.-1.;gl_Position=vec4(c.x,-c.y,0.,1.);}`,
					FL =
						HD +
						CM +
						`uniform float la,dp;in vec2 v;out vec4 o;void main(){vec2 f=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y);if(rr>0.)discard;vec3 b=texture(A,f/R).rgb;o=vec4(mix(sqrt(k3[0]),vec3(1.),.6)*pow(v.x,2.2)*exp(-v.y*v.y*5.)*la*(1.-core(b)),0.);}`;
				const mkp = (a: string, b: string) => {
					const p = gl.createProgram();
					for (const [y, x] of [
						[gl.VERTEX_SHADER, a],
						[gl.FRAGMENT_SHADER, b]
					]) {
						const q: any = gl.createShader(y);
						gl.shaderSource(q, x);
						gl.compileShader(q);
						if (!gl.getShaderParameter(q, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(q));
						gl.attachShader(p, q);
					}
					gl.linkProgram(p);
					if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
					const u: any = {};
					for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
						const n = gl.getActiveUniform(p, i)!.name.replace('[0]', '');
						u[n] = gl.getUniformLocation(p, n);
					}
					return { p, u };
				};
				const pw = mkp(VQ, FM),
					ps: any = mkp(VS, FS),
					pl: any = mkp(VL, FL),
					tex = (w: number, h: number, f: number, lin: boolean, rep?: any) => {
						const x = gl.createTexture();
						gl.activeTexture(gl.TEXTURE7);
						gl.bindTexture(gl.TEXTURE_2D, x);
						gl.texStorage2D(gl.TEXTURE_2D, 1, f, w, h);
						for (const [k, v] of [
							[gl.TEXTURE_MIN_FILTER, lin ? gl.LINEAR : gl.NEAREST],
							[gl.TEXTURE_MAG_FILTER, lin ? gl.LINEAR : gl.NEAREST],
							[gl.TEXTURE_WRAP_S, rep ? gl.REPEAT : gl.CLAMP_TO_EDGE],
							[gl.TEXTURE_WRAP_T, rep ? gl.REPEAT : gl.CLAMP_TO_EDGE]
						])
							gl.texParameteri(gl.TEXTURE_2D, k, v);
						return x;
					};
				gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
				const [fa, fb_] = fog(),
					n16 = new Uint16Array(NF * NF * 2);
				for (let i = 0; i < NF * NF; i++) {
					n16[i * 2] = half(fa[i]);
					n16[i * 2 + 1] = half(fb_[i]);
				}
				const TN = tex(NF, NF, gl.RG16F, true, true);
				gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, NF, NF, gl.RG, gl.HALF_FLOAT, n16);
				const v0 = gl.createVertexArray(),
					W: any = {},
					wd = (i: any, L: any) =>
						(W[L.k + i] ??= (() => {
							const h = rim_(i, L),
								H = tex(h.length, 1, gl.R32F, false, false);
							gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, h.length, 1, gl.RED, gl.FLOAT, h);
							const s = Float32Array.from(bin(SKY.s[L.k + i], Uint16Array)),
								va = gl.createVertexArray();
							gl.bindVertexArray(va);
							gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
							gl.bufferData(gl.ARRAY_BUFFER, s, gl.STATIC_DRAW);
							gl.enableVertexAttribArray(0);
							gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
							gl.vertexAttribDivisor(0, 1);
							gl.bindVertexArray(null);
							return { H, va, n: s.length / 3 };
						})());
				let t = 0,
					am = 0,
					z = 0,
					tz: any = null,
					n = 0,
					sky_ = 3.5,
					line: any = null;
				const H = {
					every: 1,
					TG,
					nm,
					cv,
					trc,
					off: false,
					// pictures travel to the card in slices, a little per frame
					load: async (P: any) => {
						const w = P.width,
							h = P.height,
							x = tex(w, h, gl.RGBA8, true),
							g = P.getContext('2d'),
							st = Math.ceil(h / 14);
						for (let y = 0; y < h; y += st) {
							const q = Math.min(st, h - y),
								d = g.getImageData(0, y, w, q).data;
							gl.activeTexture(gl.TEXTURE7);
							gl.bindTexture(gl.TEXTURE_2D, x);
							gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, w, q, gl.RGBA, gl.UNSIGNED_BYTE, d);
							await raf_();
							if (dead) break;
						}
						return x;
					},
					drop: (x: any) => gl.deleteTexture(x),
					from: (x: any) => {
						tz = x;
						z = 1;
						am = 0;
						t = 0;
					},
					trail: (d: any) => {
						const on = SP.length > 0;
						if (trc.width !== S.width || trc.height !== S.height) {
							trc.width = S.width;
							trc.height = S.height;
						}
						if ((trc.style.display !== 'none') !== on) trc.style.display = on ? '' : 'none';
						tail(d, [TG]);
					},
					draw: (d: number, a: any, b: any, rr = 0, ra = 0) => {
						t += d / 1000;
						am = Math.min(1, am + d / 2200);
						if (z > 0) {
							z = Math.max(0, z - d / 1400);
							if (!z && tz) {
								const x = tz;
								tz = null;
								setTimeout(() => gl.deleteTexture(x), 300);
							}
						}
						if (H.off || (!b && z <= 0 && ++n % H.every)) return;
						if (!a.tex || (b && !b.tex)) return;
						const L = lay(),
							i = a.i,
							j = b ? b.i : a.i,
							p = pin(L),
							A = wd(i, L),
							B = wd(j, L);
						if (cv.width !== S.width || cv.height !== S.height) {
							cv.width = S.width;
							cv.height = S.height;
						}
						const cat = (k: number) => [...CAST[i].k[k], ...CAST[j].k[k]],
							set = (P: any) => {
								gl.useProgram(P.p);
								const u = P.u,
									f = (n: string, k: string, v: number[]) => u[n] && gl['uniform' + k](u[n], ...v);
								[
									['A', 0],
									['B', 1],
									['Z', 2],
									['N', 3],
									['HA', 4],
									['HB', 5]
								].forEach(([n, k]: any) => u[n] && gl.uniform1i(u[n], k));
								f('R', '2f', [cv.width, cv.height]);
								f('C', '2f', [L.X * dpr, L.Y * dpr]);
								f('U', '1f', [512 * L.Z * dpr]);
								f('t', '1f', [t]);
								f('rr', '1f', [rr]);
								f('ra', '1f', [ra]);
								f('z', '1f', [ez(z)]);
								f('am', '1f', [ez(am)]);
								f('im', '3f', [p.x, p.y, p.z]);
								f('dp', '1f', [Math.max(1, L.s * dpr)]);
								for (let k = 0; k < 4; k++) u['k' + k] && gl.uniform3fv(u['k' + k], cat(k));
								u.em && gl.uniform4fv(u.em, [...CAST[i].em, ...CAST[j].em]);
								u.gd && gl.uniform1fv(u.gd, [CAST[i].gd, CAST[j].gd]);
							};
						[a.tex, (b || a).tex, tz || a.tex, TN, A.H, B.H].forEach((x, k) => {
							gl.activeTexture(gl.TEXTURE0 + k);
							gl.bindTexture(gl.TEXTURE_2D, x);
						});
						gl.viewport(0, 0, cv.width, cv.height);
						gl.disable(gl.BLEND);
						gl.bindVertexArray(v0);
						set(pw);
						gl.drawArrays(gl.TRIANGLES, 0, 3);
						gl.enable(gl.BLEND);
						gl.blendFunc(gl.ONE, gl.ONE);
						set(ps);
						for (const [q, o] of b
							? [
									[0, A],
									[1, B]
								]
							: [[0, A]]) {
							gl.uniform1f(ps.u.j, q);
							gl.bindVertexArray(o.va);
							gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, o.n);
						}
						// a shooting star now and then
						sky_ -= d / 1000;
						if (sky_ < 0 && !line && !b) {
							const x = (0.08 + Math.random() * 0.8) * cv.width,
								s = Math.random() < 0.5 ? -1 : 1;
							line = {
								x,
								y: (0.02 + Math.random() * 0.1) * cv.height,
								s,
								a: 0,
								l: (0.16 + Math.random() * 0.1) * cv.height
							};
						}
						if (line) {
							line.a += d / 820;
							const q = line.a,
								e = 1 - (1 - Math.min(1, q)) ** 2,
								hx = line.x + line.s * e * line.l * 1.9,
								hy = line.y + e * line.l * 0.62,
								k = Math.min(1, e * 2) * line.l * 0.55 * (1 - 0.6 * Math.max(0, q - 0.5));
							if (q >= 1) {
								line = null;
								sky_ = 5 + Math.random() * 7;
							} else if (!b) {
								set(pl);
								gl.uniform4f(pl.u.l, hx - line.s * k * 1.9, hy - k * 0.62, hx, hy);
								gl.uniform1f(pl.u.la, Math.sin(Math.PI * Math.min(1, q)) * 0.95);
								gl.bindVertexArray(v0);
								gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
							}
						}
					},
					end: () => {
						H.off = true;
						gl.getExtension('WEBGL_lose_context')?.loseContext();
						cv.remove();
						trc.remove();
					}
				};
				cv.addEventListener('webglcontextlost', (e) => {
					e.preventDefault();
					if (hw === H) sink(true);
				});
				return H;
			};
			const wear = (H: any) => {
				const on = !!H;
				hw = H;
				F.hidden = true;
				F = on ? FT : F0;
				FG = FGs[on ? 1 : 0];
				F.hidden = false;
				me.q = F;
				me.g = FG;
				F.width = fb[2];
				F.height = fb[3];
				Object.assign(F.style, {
					left: fb[0] / dpr + 'px',
					top: fb[1] / dpr + 'px',
					width: fb[2] / dpr + 'px',
					height: fb[3] / dpr + 'px'
				});
				root.classList.toggle('hw', on);
			};
			// step up: everything is made ready in the background, then swapped in on one frame
			const lift = async (asked?: any) => {
				if (
					hw ||
					lifting ||
					still ||
					dead ||
					(!asked &&
						(never() ||
							(navigator.hardwareConcurrency || 8) < 4 ||
							(navigator.deviceMemory || 8) < 4 ||
							navigator.connection?.saveData))
				)
					return;
				lifting = true;
				let H = null;
				try {
					H = card();
					if (!H) return;
					for (let tr = 0; tr < 6 && !dead; tr++) {
						while ((act || still_ || sizing || !P1 || !see) && !dead) await wait(200);
						const v = ver,
							i = cur,
							p = await plate(i, 'Dexterity', H),
							q = await H.load(P1);
						if (dead) return;
						if (act || v !== ver || i !== cur || go) {
							H.drop(q);
							continue;
						}
						H.from(q);
						root.insertBefore(H.cv, F0);
						root.append(H.trc);
						wear(H);
						P1 = p;
						SP.length = 0;
						dirty = null;
						bad = 0;
						[...plates.keys()].filter((k) => !k.endsWith('*')).forEach(toss);
						R.slots.forEach((s: any) => {
							s.P = null;
						});
						prep((cur + 1) % CAST.length);
						H = null;
						// the new canvas is black until drawn, and this frame's step may already have run
						step(0, last);
						return;
					}
				} catch (e) {
					console.warn(e);
				} finally {
					lifting = false;
					H?.end();
				}
			};
			// step down: back to the standard picture, on request or when the card cannot keep the pace
			const sink = async (lost?: any) => {
				if (!hw) return;
				const H = hw;
				H.off = true;
				while ((act || sizing) && !dead) await wait(50);
				if (dead) return;
				still_ = true;
				const v = ver;
				let again = false;
				try {
					const p = await plate(cur, 'Dexterity', null).catch((e: any) => {
						if (v === ver) throw e;
					});
					if (dead) return;
					// the page changed size meanwhile, so this picture is the wrong one
					if (v !== ver) {
						again = true;
						return;
					}
					[...plates.keys()].filter((k) => k.endsWith('*')).forEach((k) => plates.delete(k));
					wear(null);
					P1 = p;
					dirty = null;
					SP.length = 0;
					paint((g: any) => g.drawImage(p, 0, 0), true);
				} catch {
				} finally {
					still_ = sizing;
					if (again) sink();
					else {
						H.end();
						prep((cur + 1) % CAST.length);
					}
				}
			};
			const guard = (a: number) => {
				const lim = Math.max(pace0 * 1.12, pace0 + 1);
				if (pace0 && a > lim) {
					if (++bad >= 3) {
						bad = 0;
						if (hw.every === 1) hw.every = 2;
						else {
							try {
								sessionStorage.dexLite = '1';
							} catch {}
							sink();
						}
					}
				} else bad = Math.max(0, bad - 1);
			};

			const plates = new Map(),
				kk = (i: any, t = 'Dexterity', H = hw) => i + t + (H ? '*' : ''),
				KEEP = (navigator.deviceMemory || 8) >= 8 ? 7 : 4;
			const nap = (i: number) => (i === want && i !== cur ? Promise.resolve() : raf_()),
				plate = (i: number, txt = 'Dexterity', H = hw) => {
					const v = ver,
						key = kk(i, txt, H);
					if (plates.has(key)) {
						const p = plates.get(key);
						plates.delete(key);
						plates.set(key, p);
						return p;
					}
					const p = (async () => {
						const L = lay(),
							P = await base(i, L, !!H),
							g = P.getContext('2d');
						await nap(i);
						for (const f of halo(g, i, L)) {
							f();
							await nap(i);
						}
						await title(g, txt, CAST[i].k, txt !== 'Dexterity', txt === 'Dexterity' && P1);
						await nap(i);
						const w: any = txt === 'Dexterity' && (P1 ? await water(i, L, true) : water(i, L));
						if (w) g!.drawImage(w.R, w.x, w.y);
						if (v !== ver || dead) throw Error('stale');
						if (!H) return P;
						const T = await H.load(P);
						if (v !== ver || dead) {
							H.drop(T);
							throw Error('stale');
						}
						return { tex: T, i, txt, H };
					})();
					plates.set(key, p);
					p.catch(() => plates.delete(key));
					for (const k of plates.keys()) {
						if (plates.size <= (H ? 4 : KEEP)) break;
						if (k !== key && k !== kk(cur)) toss(k);
					}
					return p;
				};
			const toss = (k: any) => {
				const p = plates.get(k);
				plates.delete(k);
				p?.then((o: any) => o.tex && setTimeout(() => o.H.drop(o.tex), 1200)).catch(() => {});
			};
			let still_ = false,
				P0: any = null,
				P1: any = null,
				WR: any = null,
				TL: any = null;
			// ---- cursor flame, part of the same picture
			const spark = (x0: number, y0: number, x1: number, y1: number) => {
				const d = Math.hypot(x1 - x0, y1 - y0),
					n = Math.min(26, Math.ceil(d / (chh * 0.007)));
				for (let i = 0; i < n && SP.length < 190; i++) {
					const u = (i + Math.random()) / n;
					SP.push({
						x: x0 + (x1 - x0) * u,
						y: y0 + (y1 - y0) * u,
						vx: (x1 - x0) * 0.8 + (Math.random() - 0.5) * 18,
						vy: (y1 - y0) * 0.6 - 26,
						r: Math.min(1.2, 0.7 + d * 0.012) * chh * 0.0165 * (0.75 + Math.random() * 0.5),
						a: 0,
						l: 380 + Math.random() * 340,
						s: Math.random() * 6
					});
				}
			};

			let dirty: any = null;
			const tail = (dt: number, gs: any) => {
				dirty = null;
				for (let i = SP.length; i--;) {
					const p = SP[i];
					p.a += dt / p.l;
					if (p.a >= 1) {
						SP.splice(i, 1);
						continue;
					}
					p.x += (p.vx * dt) / 1000;
					p.y += ((p.vy - 60 * p.a) * dt) / 1000;
					p.vx *= 0.96;
					p.vy *= 0.96;
				}
				if (!SP.length) return;
				const k = CAST[cur].k,
					b = [1e9, 1e9, -1e9, -1e9];
				for (const g of gs) {
					g.save();
					g.setTransform(dpr, 0, 0, dpr, -g.ox, -g.oy);
					for (const [q, z] of [
						[mixv(k[1], k[2], 0.5), 1.35],
						[k[2], 1],
						[k[3], 0.5]
					]) {
						g.fillStyle = css(q);
						g.beginPath();
						for (const p of SP) {
							const r = p.r * (z as number) * (1 - p.a) * (1 - p.a * 0.3),
								h = r * (2.1 + p.a * 1.6),
								w = Math.sin(p.a * 9 + p.s) * r * 0.7;
							if (r < 0.4) continue;
							g.moveTo(p.x - r, p.y);
							g.bezierCurveTo(p.x - r, p.y + r * 1.35, p.x + r, p.y + r * 1.35, p.x + r, p.y);
							g.quadraticCurveTo(p.x + r * 0.8, p.y - h * 0.45, p.x + w, p.y - h);
							g.quadraticCurveTo(p.x - r * 0.9, p.y - h * 0.4, p.x - r, p.y);
							b[0] = Math.min(b[0], p.x - r * 2);
							b[1] = Math.min(b[1], p.y - h);
							b[2] = Math.max(b[2], p.x + r * 2);
							b[3] = Math.max(b[3], p.y + r * 2);
						}
						g.fill();
					}
					g.restore();
				}
				if (b[2] > b[0]) {
					const x = Math.max(0, Math.floor(b[0] * dpr) - 3),
						y = Math.max(0, Math.floor(b[1] * dpr) - 3);
					dirty = [
						x,
						y,
						Math.min(S.width, Math.ceil(b[2] * dpr) + 3) - x,
						Math.min(S.height, Math.ceil(b[3] * dpr) + 3) - y
					];
				}
			};
			const blit = (g: any, P: any, b: number[]) => {
				if (b && b[2] > 0 && b[3] > 0) g.drawImage(P, ...b, ...b);
			};
			// ---- the two set pieces: changing world, and the right answer
			let act: any = null;
			const DUR = motion.landing.change,
				play = (d: number) => {
					const L = R.L,
						A = act,
						e = R.e;
					A.t += d;
					const t = A.t,
						far = Math.hypot(Math.max(L.X, cw - L.X), Math.max(L.Y, chh - L.Y)) + 60,
						tn = (A.n = (A.n || 0) + 1),
						mv_ = hw || tn % 2 === 1 || t >= 790,
						u = mv_ ? (A.u = cl((t - 150) / 640)) : A.u,
						r = far * (u * u * (1.6 - 0.6 * u)),
						X = L.X * dpr,
						Y = L.Y * dpr,
						k = CAST[A.i].k;
					const bands = [
							[r * 0.16, k[2], 0.22],
							[r * 0.07, k[2], 0.45],
							[r * 0.02 + 3, k[3], 1]
						],
						a = 1 - u * 0.5;
					if (hw) hw.draw(d, A.from, A.to, r >= far ? 1e6 : r * dpr, a);
					else if (mv_ && r > 1 && !A.wide) {
						paint((G: any) => {
							G.save();
							G.beginPath();
							if (r < far) {
								G.arc(X, Y, r * dpr, 0, 6.28318);
								const w = Math.max(0, (A.r || 0) * 0.82 - 4) * dpr;
								if (w > 0) {
									G.moveTo(X + w, Y);
									G.arc(X, Y, w, 0, 6.28318, true);
								}
								G.clip();
							}
							G.drawImage(A.to, 0, 0);
							G.restore();
							if (r < far)
								for (const [w, c, o] of bands as any[]) {
									G.globalAlpha = o * a;
									G.strokeStyle = css(c);
									G.lineWidth = w * dpr;
									G.beginPath();
									G.arc(X, Y, Math.max(1, (r - w / 2) * dpr), 0, 7);
									G.stroke();
								}
							G.globalAlpha = 1;
						});
						A.r = r;
						A.wide = r >= far;
					}
					const x = X - fb[0],
						y = Y - fb[1];
					const bg = () => (r >= far ? under(slot(A.to)) : under(slot(A.from), slot(A.to), x, y, r * dpr));
					if (!hw && r > 1 && r < far) {
						bands.forEach(([w, c, o]: any, j) => {
							e.layer(10 + j);
							e.ring(x, y, r * dpr, 1);
							e.ring(x, y, Math.max(0, r - w) * dpr, -1);
							e.fill(10 + j, u32(tone(c)), o * a, 0, 0, 0, 0);
						});
					}
					let p = null,
						who = cur;
					if (A.win) {
						if (t >= 230 && full_ !== 2) {
							full_ = 2;
							A.show?.();
						}
						T_ += d / 1000;
						p = (live as any)(cur, T_, ...lean);
						if (t < 230) flash(cur, T_, ez(cl(t / 210)), 1);
						else {
							bg();
							show();
							face(cur, p);
							const v = 1 - ez(cl((t - 250) / 480));
							if (v > 0) {
								const g: any = FG;
								g!.save();
								const s = p.s * (1 + 0.07 * cl((t - 230) / 500));
								{
									const q = LF(cur);
									g!.setTransform(
										s,
										0,
										0,
										s,
										q.X * dpr - fb[0] + lean[0] * dpr - 256 * s,
										q.Y * dpr - fb[1] + lean[1] * dpr - 256 * s
									);
								}
								g!.globalAlpha = v;
								g!.fillStyle = '#fff';
								g!.fill((figs[cur].v.wp ??= smooth(figs[cur].v.o3)));
								g!.restore();
							}
							return t > 1000;
						}
					} else if (t < 215) {
						T_ += d / 1000;
						p = (live as any)(cur, T_, ...lean);
						flash(cur, T_, ez(cl(t / 200)), 1 + (0.02 * t) / 200);
					} else if (t < 470) {
						const m = cl((t - 215) / 210);
						flash(A.i, T_, ez(m), 1.06 - 0.06 * ez(m), 0);
						flash(cur, T_, 1 - ez(cl((m - 0.45) / 0.55)), 1.02 - 0.1 * m);
					} else {
						T_ += d / 1000;
						who = A.i;
						p = (live as any)(who, T_, ...lean);
						flash(who, T_, 1 - ez(cl((t - 480) / 400)), 1);
					}
					bg();
					show();
					if (p && (t < 120 || t > 700)) face(who, p);
					return t >= DUR;
				};
			// ---- sizes
			const room = () => {
				const w = root.clientWidth,
					h = root.clientHeight,
					d = Math.min(devicePixelRatio || 1, Math.sqrt(8.4e6 / (w * h || 1)), 2) * q_;
				return !w || !h || (made && w === cw && h === chh && d === dpr) ? null : { w, h, d };
			};
			const size = async () => {
				if (!sizing && !room()) return;
				const v = ++ver;
				sizing = true;
				try {
					await resize(v);
				} catch (e) {
					if (v === ver) throw e;
				} finally {
					if (v === ver) sizing = false;
				}
				if (v === ver && calm && !still) setTimeout(() => dead || v !== ver || ahead(), 350);
			};
			const resize = async (v: number) => {
				await wait(cw ? 140 : 0);
				if (v !== ver || dead) return;
				// measured after the wait, so a page that went back to its old size keeps its picture
				const to = room();
				if (!to) return;
				const { w, h, d } = to;
				// a change on its way arrives at once, so the name and the Pokémon stay together
				if (act && !act.win) act.done();
				act = null;
				next = -1;
				[...plates.keys()].forEach(toss);
				made = false;
				cw = w;
				chh = h;
				dpr = d;
				Z = lay().Z;
				const s = [Math.round(w * d), Math.round(h * d)],
					old = P1;
				S.width = s[0];
				S.height = s[1];
				font();
				const L = lay();
				engine();
				if (old && !old.tex) paint((g: any) => g.drawImage(old, 0, 0, ...s), true);
				if (figs[cur]?.v?.g && intro >= 1.6) {
					still_ = true;
					try {
						P1 = await plate(cur);
					} finally {
						still_ = v !== ver;
					}
					paint((g: any) => g.drawImage(P1, 0, 0), true);
				} else {
					P1 = null;
					const p = await base(cur, L);
					if (v !== ver || dead) return;
					P0 = p;
					TL = null;
					paint((g: any) => g.drawImage(P0, 0, 0), true);
				}
				made = true;
				if (still) paintStill();
			};
			const paintStill = () => {
				if (!P1) return;
				paint((g: any) => g.drawImage(P1, 0, 0));
				T_ = 6;
				while (figR(cur).have < figs[cur].v.g.length);
				const p = live(cur, 6, 0, 0);
				under(slot(P1));
				show();
				face(cur, p);
			};
			// ---- input
			const inside = () => {
				const L = LF(cur),
					x = (px_ - L.X) / L.Z + 384,
					y = (py_ - L.Y) / L.Z + 384;
				return x > 1 && y > 1 && x < 766 && y < 766 && figs[cur]?.v?.M[(y >> 1) * 384 + (x >> 1)] > 0;
			};
			const mv = (e: any) => {
				mx = (e.clientX / innerWidth) * 2 - 1;
				my = (e.clientY / innerHeight) * 2 - 1;
				const o = root.getBoundingClientRect(),
					X = e.clientX - o.left,
					Y = e.clientY - o.top;
				if (hv && intro >= 1.6 && !act && sc < 0.3 && !still && e.pointerType !== 'touch')
					spark(px_, py_, X, Y);
				hv = true;
				if (!go) {
					px_ = X;
					py_ = Y;
				}
			};
			addEventListener('pointermove', mv, { passive: true });
			const lv = () => {
				hv = false;
				if (!go) px_ = py_ = -1e4;
			};
			document.documentElement.addEventListener('pointerleave', lv);
			un.push(() => {
				removeEventListener('pointermove', mv);
				document.documentElement.removeEventListener('pointerleave', lv);
			});
			root.onclick = (e: any) => {
				const o = root.getBoundingClientRect();
				px_ = e.clientX - o.left;
				py_ = e.clientY - o.top;
				if (go || act || !P1 || !inside()) return;
				const id = CAST[cur].id;
				if (still) return void visit(id);
				full_ = 1;
				go = setTimeout(() => {
					visit(id);
				}, motion.landing.open);
				un.push(() => clearTimeout(go));
			};
			const hold = $('#hold');
			let turn = 0,
				paused = false;
			hold.hidden = still;
			hold.onclick = () => {
				paused = !paused;
				hold.setAttribute('aria-pressed', paused);
				hold.setAttribute('aria-label', paused ? 'Resume rotation' : 'Pause rotation');
			};
			const ready: any = {},
				prep = (i: any) =>
					(ready[kk(i, '|' + ver)] ??= (async () => {
						const v = ver;
						making++;
						try {
							const f = await fig(i);
							figs[i].v = f;
							const fl = f.g?.length === FN ? 0 : flame(i),
								P = await plate(i);
							await fl;
							if (v !== ver) return false;
							await raf_();
							slot(P);
							while (figR(i).have < FN) await raf_();
							return true;
						} finally {
							setTimeout(() => making--, 1500);
						}
					})().catch((e) => {
						if (!dead && e?.message !== 'stale') console.warn(e);
						for (const k in ready) if (k.startsWith(i + '|')) delete ready[k];
						if (figs[i] && !figs[i].v) figs[i] = flames[i] = raws[i] = undefined;
						return false;
					}));
			// asked for by hand: go as soon as there is enough to draw, the rest of the aura's frames join while it plays
			const quick = async (i: any) => {
				const v = ver,
					all = prep(i);
				return Promise.race([
					all,
					(async () => {
						const f = await figs[i].catch(() => null);
						if (!f) return all;
						while (!dead && v === ver && (f.g?.length || 0) < 8) await raf_();
						if (!(await plate(i).catch(() => null)) || v !== ver) return all;
						return true;
					})()
				]);
			};
			// the next two are kept ready, and the one after is already traced
			const ahead = async () => {
				const c = cur,
					n = (k: number) => (c + k) % CAST.length;
				if ((await prep(n(1))) === false || dead || cur !== c) return;
				await wait(250);
				if (dead || cur !== c) return;
				await prep(n(2));
				if (!dead && cur === c)
					raw(n(3)).catch(() => {
						raws[n(3)] = undefined;
					});
			};
			const isR = (i: number) => figs[i]?.v?.g?.length === FN && plates.has(kk(i));
			const pick = async (i: number): Promise<void> => {
				i = (i + CAST.length) % CAST.length;
				if (go) return;
				want = i;
				turn = 0;
				while (act || !P1 || sizing) {
					await wait(50);
					if (dead) return;
				}
				if (i === cur || want !== i) return;
				const v = ver,
					// the page changed size while this one was being made: make it again at the new size
					stale = () => sizing || v !== ver,
					sk = $('#skip'),
					tk = setTimeout(() => sk.classList.add('busy'), 140),
					got = await quick(i);
				clearTimeout(tk);
				if (want === i || !got) sk.classList.remove('busy');
				if (dead) return;
				if (stale()) return want === i ? pick(i) : undefined;
				if (!got) {
					if (want === i) want = cur;
					return;
				}
				const to = await plate(i).catch(() => null);
				if (dead || go || act || want !== i) return;
				if (stale()) return pick(i);
				if (!to) return;
				const from = P1,
					done = () => {
						cur = i;
						P1 = to;
						next = -1;
						SP.length = 0;
						setTimeout(() => dead || ahead(), 350);
					};
				paintUI(i);
				next = i;
				if (still) {
					done();
					return paintStill();
				}
				slot(from);
				slot(to);
				figR(i);
				act = { i, from, to, t: 0, done };
			};
			$('#skip').onclick = () => pick(want + 1);
			// the right name: a burst of light, then the Pokémon in full colour with its name lit behind it
			const nm = () => CAST[cur].n.replace('Mega ', '');
			api.ready = () => {
				if (P1 && !act && !go) plate(cur, nm()).catch(() => {});
			};
			api.guess = (id: number) => {
				const c = CAST[cur];
				if (dead || go || act || !P1 || id !== (c.id === 10059 ? 448 : c.id)) return false;
				go = 1;
				const n = nm(),
					T = (f: any, ms: any) => {
						const k = setTimeout(() => dead || f(), ms);
						un.push(() => clearTimeout(k));
					},
					end = () => {
						$('#say').textContent = 'It’s ' + n + '!';
					};
				$('#q').blur();
				$('#q').value = n;
				const named = async (): Promise<any> => {
					while (sizing && !dead) await wait(50);
					const v = ver,
						to = await plate(cur, n).catch(() => P1);
					return dead || (v === ver && !sizing) ? to : named();
				};
				named().then((to: any) => {
					if (dead) return;
					if (still) {
						P1 = to;
						full_ = 2;
						rv = 900;
						px_ = lay().X;
						py_ = lay().Y;
						paintStill();
						end();
						return T(() => visit(c.id), 1500);
					}
					slot(P1);
					slot(to);
					act = {
						i: cur,
						win: true,
						from: P1,
						to,
						t: 0,
						show: end,
						done: () => {
							P1 = to;
						}
					};
					T(() => visit(c.id), motion.landing.guess);
				});
				return true;
			};
			un.push(() => {
				api.guess = () => false;
				api.ready = () => {};
			});
			const io = new IntersectionObserver((e) => {
				const v = e[0].isIntersecting;
				if (v && !see && !still) {
					last = 0;
					raf = requestAnimationFrame(tick);
				}
				see = v;
			});
			io.observe(root);
			un.push(() => io.disconnect());
			const hud = $('#hud');
			const ky = (e: any) => {
				if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input,textarea,[role=radio]')) return;
				const k = e.key;
				if (k.toLowerCase() === 'f') hud.hidden = !hud.hidden;
				else if (k.toLowerCase() === 'g' && !still) hw ? sink() : lift(true);
				else if (k === '/') {
					e.preventDefault();
					$('#q')?.focus();
				} else if (scrollY < chh * 0.4 && k === 'ArrowRight') pick(want + 1);
				else if (scrollY < chh * 0.4 && k === 'ArrowLeft') pick(want - 1);
			};
			addEventListener('keydown', ky);
			un.push(() => removeEventListener('keydown', ky));
			// ---- the clock
			const FLICK = [
					[0, 0],
					[0.1, 0.75],
					[0.17, 0.12],
					[0.3, 1],
					[0.37, 0.35],
					[0.5, 1]
				],
				flick = (t: number) => {
					let v = 1;
					for (let i = 1; i < FLICK.length; i++)
						if (t < FLICK[i][0]) {
							const [a, b] = FLICK[i - 1],
								[c, d] = FLICK[i];
							v = b + ((d - b) * (t - a)) / (c - a);
							break;
						}
					return v;
				};
			let calm = false,
				making = 0,
				face_ = null,
				acc = 0,
				cnt = 0,
				work = 0,
				slow = 0,
				beat = 99,
				drawn = 0,
				pb = null,
				ry = 0,
				busy = false;
			const ask: any = () => {
				const f = $('#find');
				if (!f || document.activeElement === $('#q') || $('#q').value) return;
				f.classList.remove('ask');
				void f.offsetWidth;
				f.classList.add('ask');
				clearTimeout(ask.k);
				ask.k = setTimeout(() => f.classList.remove('ask'), 3700);
			};
			const say: any = (n: string, f: () => void) => {
				if (!say[n]) {
					say[n] = 1;
					f();
				}
			};
			const step = (d: number, now: any) => {
				if (still_) return;
				const e = 1 - Math.exp(-d * 0.005);
				cx += (mx - cx) * e;
				cy += (my - cy) * e;
				lean = [cx * 7, cy * 4];
				sc = cl(scrollY / (chh * 0.85));
				const L = lay();
				if (act) {
					if (hw && dirty) hw.TG.clearRect(...dirty);
					dirty = null;
					if (play(d)) {
						const A = act;
						act = null;
						A.done();
					}
					return;
				}
				// 1. the sign flickers on
				if (!P1) {
					if (!P0) return;
					if (!TL) {
						const q = mk('');
						q.width = S.width;
						q.height = S.height;
						const b: any = title(q.getContext('2d'), 'Dexterity', CAST[cur].k);
						const y = Math.max(0, b[1]);
						TL = { q, b: [0, y, S.width, Math.min(S.height - y, b[3] + b[1] - y)] };
						lit = Math.max(0, lit);
					}
					if (lit < 0.62) {
						lit += d / 1000;
						paint((g: any) => {
							blit(g, P0, TL.b);
							g.globalAlpha = flick(lit);
							blit(g, TL.q, TL.b);
						}, true);
						if (lit < 0.62) return;
						P0.getContext('2d').drawImage(TL.q, 0, 0);
						paint((g: any) => blit(g, P0, TL.b), true);
						TL.q = null;
						say('lit', () => top.classList.add('lit'));
					}
					// 2. the figure is drawn over it, from the ground up
					const f = figs[cur]?.v;
					if (!f || !(f.g?.length >= Math.min(FN, 14))) return;
					if (!WR) {
						WR = water(cur, L) || {};
						ry = 0;
						return;
					}
					if (!busy) {
						busy = true;
						const v = ver;
						setTimeout(
							() =>
								plate(cur)
									.then((p: any) => {
										if (v === ver) WR.P = p;
									})
									.catch(() => {
										busy = false;
									}),
							0
						);
					}
					intro = Math.min(intro + d / 1000, WR.P ? 9 : 1.45);
					T_ += d / 1000;
					const r = ez(cl(intro / 1.45));
					if (WR.R) {
						const y = Math.round(WR.h * cl((r - 0.02) / 0.6));
						if (y > ry) {
							const w = (g: any) =>
								g.drawImage(WR.R, 0, ry, WR.R.width, y - ry, WR.x, WR.y + ry, WR.R.width, y - ry);
							w(P0.getContext('2d'));
							paint(w);
							const s = R.slots.find((s: any) => s.P === P0),
								a = WR.y + ry - fb[1];
							if (s && a < R.h) rows(s, Math.max(0, a), Math.min(R.h, a + y - ry));
							ry = y;
						}
					}
					const a = ez(cl((intro - 1.45) / 0.7));
					{
						const b0 = slot(P0);
						if (a > 0 && WR.P) {
							const b1 = slot(WR.P);
							under(b0);
							R.e.fade(b1, a);
							b0;
						} else R.e.flush(b0, 0, 0, 0, 0);
					}
					const p = live(cur, T_, cx * 7, cy * 4, r);
					under(0);
					show();
					if (r > 0.62) face(cur, p);
					if (intro >= 2.15 && WR.P) {
						P1 = WR.P;
						P0 = WR = TL = null;
						paint((g: any) => g.drawImage(P1, 0, 0));
						say('up', () => {
							top.classList.add('up');
							ask();
							setTimeout(async () => {
								await prep((cur + 1) % CAST.length);
								ahead();
								await wait(1500);
								calm = true;
								await wait(1600);
								lift();
							}, 350);
						});
					}
					return;
				}
				// 3. alive
				T_ += d / 1000;
				const f = figs[cur].v,
					ins = !full_ && hv && inside();
				root.style.cursor = ins ? 'pointer' : '';
				const aim = full_ ? 900 : ins ? 74 : 0;
				rv += (aim - rv) * (1 - Math.exp(-d * (full_ === 1 ? 0.005 : 0.009)));
				if (!aim && rv < 0.6) rv = 0;
				if (hw) {
					hw.draw(d, P1);
					if (dirty) hw.TG.clearRect(...dirty);
				} else if (dirty) paint((g: any) => blit(g, P1, dirty));
				face_ = (live as any)(cur, T_, ...lean);
				under(slot(P1));
				show();
				face(cur, face_);
				hw
					? hw.trail(d)
					: tail(
							d,
							[...bits, me]
								.filter((b) => !b.q.hidden)
								.map((b: any) => ((b.g!.ox = b.x), (b.g!.oy = b.y), b.g))
						);
				if (!paused && !go && !ins && sc < 0.05 && document.activeElement !== $('#q') && !$('#q').value) {
					turn += d / motion.landing.hold;
					const n = (cur + 1) % CAST.length;
					if (turn >= 1 && isR(n)) pick(n);
				}
			};
			const tick = (now: number) => {
				if (dead || !see) return;
				raf = requestAnimationFrame(tick);
				if (last && now - last < 10.5) return;
				const dt = last ? now - last : 16.7;
				last = now;
				const q0 = performance.now();
				step(Math.min(dt, 50), now);
				work += performance.now() - q0;
				beat = Math.max(16.5, Math.min(beat, dt));
				if (dt < 250) {
					acc += dt;
					cnt++;
				}
				if (cnt === 60) {
					const a = acc / cnt,
						w = work / cnt;
					acc = cnt = work = 0;
					if (!hud.hidden)
						hud.textContent = `${(1000 / a).toFixed(0)} fps, ${w.toFixed(1)} ms of work per frame, ${S.width} × ${S.height}, ${hw ? 'enhanced' + (hw.every > 1 ? ' at half rate' : '') : 'standard'}`;
					if (P1 && !act && calm && !making) hw ? guard(a) : (pace0 = pace0 ? pace0 * 0.6 + a * 0.4 : a);
					// a machine that cannot keep up gets a slightly smaller picture, never a slower one.
					// Slow is measured against the screen's own rate, and one step is sized to the work
					const late = a > beat * (soft() ? 1.1 : 1.17) && (w > 9 || soft());
					if (late && !hooks.__noq && q_ > 0.6 && P1 && !act && calm && !making) {
						if (++slow >= (a > beat * 1.35 ? 1 : 3)) {
							slow = 0;
							q_ = Math.max(0.6, q_ * Math.min(0.8, Math.sqrt(11 / w)));
							try {
								sessionStorage.dexScale = q_;
							} catch {}
							size();
						}
					} else slow = 0;
				}
			};
			// ---- start: landscape and lettering first, the artwork joins when it arrives
			figs[0] = fig(0);
			const f0 = figs[0].then((f: any) => {
				figs[0].v = f;
				setTimeout(
					() =>
						dead ||
						raw(1).catch(() => {
							raws[1] = undefined;
						}),
					200
				);
				return flame(0);
			});
			f0.catch(() => {});
			paintUI(0);
			await Promise.race([
				Promise.all([
					document.fonts.load('300 200px Sora', 'Dextriy'),
					blob(0, innerWidth < innerHeight * 1.05 ? 't' : 'w')
				]).catch(() => {}),
				wait(1800)
			]);
			if (dead) return;
			await size();
			if (dead) return;
			root.classList.add('on');
			top.classList.add('gl');
			ro = new ResizeObserver(() => size());
			ro.observe(root);
			if (still) {
				lit = 1;
				top.classList.add('lit');
				await f0;
				intro = 9;
				P1 = await plate(0);
				paintStill();
				top.classList.add('up');
				for (let i = 1; i < 3 && !dead; i++) await prep(i);
			} else raf = requestAnimationFrame(tick);
			hooks.__act = () => (act ? act.t : -1);
			hooks.__hero = {
				id: () => CAST[cur].id,
				flip: () => CAST[cur].flip,
				lift: () => lift(true),
				hw: () => !!hw,
				at: (t: number) => {
					T_ = t;
				},
				eye: () => {
					const L = LF(cur),
						e = CAST[cur].flip,
						[x0, y0, x1, y1] = CAST[cur].ey[0].b,
						x = (x0 + x1) / 2;
					return [L.X + ((e ? 512 - x : x) - 256) * L.Z, L.Y + ((y0 + y1) / 2 - 256) * L.Z];
				},
				pick,
				ready: isR,
				// every picture on screen has the size of the canvas it is drawn on, and the name matches the Pokémon
				fits: () => still_ || [P1, act?.from, act?.to].every((p) => !p || p.tex || p.width === S.width),
				named: () => !!act || +who.dataset.i === CAST[cur].id,
				state: () => ({
					cur,
					next: act ? act.i : -1,
					T: T_,
					intro,
					lit,
					P: !!P1,
					q: q_,
					sc,
					plates: plates.size
				})
			};
			await f0.catch(async (e: any) => {
				console.warn(e);
				if (!dead && !P1) {
					for (let i = 1; i < CAST.length; i++)
						try {
							figs[i] ??= fig(i);
							figs[i].v = await figs[i];
							await flame(i);
							cur = want = i;
							paintUI(i);
							await size();
							ver++;
							const L = lay();
							P0 = await base(i, L);
							TL = null;
							lit = 0;
							return;
						} catch {}
					top.classList.add('up');
				}
			});
		} catch (e) {
			if (dead) return;
			console.warn(e);
			if (!src) await load(10059).catch(() => {});
			flat();
		}
	}
};
