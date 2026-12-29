import type { Pokemon, Species } from '#lib/api/types.ts';
import { CDN, PIN, fast } from '#lib/api/art.ts';
import { get } from '#lib/api/poke.ts';
import { PAD2, PADT, PADV } from '#lib/components/pad/data.ts';
import { dlg } from '#lib/components/pad/dialog.ts';
import { padCol, padEff, padInfo, padMake, padPx } from '#lib/components/pad/forms.ts';
import { padArt, padFit, padHolo } from '#lib/components/pad/gif.ts';
import { padHas, padSave, padStore } from '#lib/components/pad/store.ts';
import { sym } from '#lib/components/plate.ts';
import { DX, TY } from '#lib/data/dx.ts';
import { NEO } from '#lib/data/look.ts';
import { ODD } from '#lib/data/names.ts';
import { hrefOf, moved, visitPath } from '#lib/nav.ts';
import { $, still } from '#lib/util/dom.ts';
import { cap, esc, nice } from '#lib/util/text.ts';
import { throwOdds } from '#lib/data/odds.ts';
import { motion } from '#lib/motion.ts';

export let padFlat = false;

export async function device(P: Pokemon, sp: Species) {
	if (dlg.open) return;
	// reopened before the browser reported the last closing: tidy up now, and ignore the late report below
	(dlg.onclose as any)?.();
	const D = padStore(),
		me = padMake(P, sp),
		mini = $('.mini'),
		root = document.documentElement,
		tms = new Set(),
		nf = (n: any) => n.toLocaleString('en-US'),
		clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)),
		R = Math.random;
	let seq = 0,
		app = '',
		act = () => {},
		off = () => {},
		closing = false,
		away = false,
		fs = 16,
		au: any = null,
		list = null,
		wild: any = null,
		foe: any = null,
		names: any = null;
	// a wait that simply never ends once the pad moves on
	const T = (ms: number) =>
			new Promise<void>((f) => {
				const i = setTimeout(() => {
					tms.delete(i);
					f();
				}, ms);
				tms.add(i);
			}),
		halt = () => {
			seq++;
			tms.forEach((t: any) => clearTimeout(t));
			tms.clear();
			parts.length = 0;
			au?.pause();
		};
	const nameList = () =>
		(list ??= get('pokemon-species?limit=1025')
			.then(
				(d) =>
					(names = d.results.map((r: any, i: number) => ({
						id: i + 1,
						s: r.name,
						n: ODD[r.name] || nice(r.name).replace(/(^| )\w/g, (c) => c.toUpperCase())
					})))
			)
			.catch(() => {
				list = null;
				return [];
			}));
	const I = (d: string, w = 2) =>
		`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
	dlg.setAttribute('aria-label', 'Data pad');
	dlg.classList.remove('out');
	dlg.innerHTML = `<div class="p9"><div class="p9t"><div class="p9slab shell"></div><svg class="p9edge" viewBox="0 0 700 400" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M210 399H26A25 25 0 0 1 1 374V26A25 25 0 0 1 26 1H674A25 25 0 0 1 699 26V340A59 59 0 0 1 640 399H210"/></svg><i class="p9ch"></i>
 <div class="p9glass"><div class="p9app"></div></div>
 <div class="p9rail" role="group" aria-label="Apps">${[
		[
			'catch',
			'Catch',
			'<circle cx="12" cy="12" r="9"/><path d="M3 12h5.500M15.500 12H21"/><circle cx="12" cy="12" r="3.300"/>'
		],
		['versus', 'Versus', '<path d="M3 5l6.500 7L3 19M21 5l-6.500 7L21 19"/>'],
		[
			'team',
			'Team',
			'<path d="M12 3l3.600 2.100v4.200L12 11.400 8.400 9.300V5.100zM6.600 12.600l3.600 2.100v4.200L6.600 21 3 18.900v-4.200zM17.400 12.600l3.600 2.100v4.200L17.400 21l-3.600-2.100v-4.200z"/>'
		]
 ]
		.map(([k, t, d]) => `<button data-app="${k}" aria-pressed="false">${I(d, 1.8)}<span>${t}</span></button>`)
		.join('')}</div>
 <button class="p9go"></button><button class="p9x" aria-label="Close">${I('<path d="M6 6l12 12M18 6 6 18"/>')}</button></div><p class="sr" aria-live="polite"></p></div>`;
	const pad = $('.p9', dlg),
		tilt = $('.p9t', dlg),
		A = $('.p9app', dlg),
		go = $('.p9go', dlg),
		live = $('.sr', dlg),
		say = (t: string) => {
			live.textContent = '';
			setTimeout(() => (live.textContent = t), 60);
		};
	const tint = (o?: any) => {
		const c = o ? padCol(o) : null;
		['--neon', '--neon-soft', '--ground', '--mid'].forEach((k, i) =>
			c
				? pad.style.setProperty(
						k,
						[c[0], c[1], c[2], c[4] || 'color-mix(in srgb,' + c[2] + ' 58%,' + c[0] + ')'][i]
					)
				: pad.style.removeProperty(k)
		);
	};
	const label = (t: string, o: any = {}) => {
		const k = t.replace(/<[^>]+>/g, ''),
			n = Math.max(...k.split(/[\s-]/).map((w: any) => w.length));
		go.innerHTML =
			(o.ball ? `<img src="${CDN}${PIN}/sprites/items/poke-ball.png" alt="">` : '') +
			`<b style="font-size:${Math.min(1.06, 9.6 / n).toFixed(2)}em">${t}</b>`;
		go.setAttribute('aria-disabled', !!o.off);
	};
	const cry = (u: string | null, v = 0.2) => {
		if (!u) return;
		au?.pause();
		au = new Audio(fast(u));
		au.volume = v;
		au.play().catch(() => {});
	};

	// ---- light: one canvas over the app, awake only while something moves
	let fx: any,
		g: any,
		raf = 0,
		draw: any = null,
		k = 1;
	const parts: any[] = [],
		size = () => {
			fs = parseFloat(getComputedStyle(dlg).fontSize) || 16;
			if (!fx) return;
			const w = A.clientWidth,
				h = A.scrollHeight;
			k = Math.min(devicePixelRatio || 1, 2, Math.sqrt(2.2e6 / (w * h || 1)));
			const a = Math.round(w * k),
				b = Math.round(h * k);
			if (fx.width !== a || fx.height !== b) {
				fx.width = a;
				fx.height = b;
				fx.style.width = w + 'px';
				fx.style.height = h + 'px';
			}
			kick();
		};
	const star = (x: number, y: number, r: number, a: number) => {
		g.beginPath();
		for (let i = 0; i < 8; i++) {
			const q = i % 2 ? r * 0.24 : r,
				t = a + (i * Math.PI) / 4;
			g.lineTo(x + Math.cos(t) * q, y + Math.sin(t) * q);
		}
		g.fill();
	};
	const loop = (t: number) => {
			raf = 0;
			if (!fx || closing) return;
			g.setTransform(1, 0, 0, 1, 0, 0);
			g.clearRect(0, 0, fx.width, fx.height);
			g.setTransform(fs * k, 0, 0, fs * k, 0, 0);
			const more = draw ? draw(t) : false;
			for (let i = parts.length - 1; i >= 0; i--) {
				const p = parts[i],
					u = (t - (p.t ??= t)) / p.d;
				if (u < 0) continue;
				if (u >= 1) {
					parts.splice(i, 1);
					p.end?.();
					continue;
				}
				g.fillStyle = g.strokeStyle = p.c;
				if (p.k === 'ring') {
					const e = 1 - (1 - u) ** 3;
					g.globalAlpha = (1 - u) * 0.9;
					g.lineWidth = 0.22 * (1 - u) + 0.04;
					g.beginPath();
					g.ellipse(p.x, p.y, p.r * e + 0.1, p.r * e * (p.q ?? 0.26) + 0.05, 0, 0, 7);
					g.stroke();
				} else if (p.k === 'flash') {
					const e = 1 - (1 - u) ** 2,
						q = p.r * (0.3 + 0.7 * e),
						l = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, q);
					l.addColorStop(0, '#fff');
					l.addColorStop(0.22, p.c + 'cc');
					l.addColorStop(1, p.c + '00');
					g.globalAlpha = (1 - u) ** 1.5;
					g.fillStyle = l;
					g.fillRect(p.x - q, p.y - q, q * 2, q * 2);
					g.fillStyle = p.c;
					for (let j = 0; j < 12; j++) {
						const a = j * 0.5236 + p.a,
							z = q * (j % 2 ? 1.15 : 0.8);
						g.globalAlpha = (1 - u) * 0.55;
						g.beginPath();
						g.moveTo(p.x + Math.cos(a - 0.035) * q * 0.12, p.y + Math.sin(a - 0.035) * q * 0.12);
						g.lineTo(p.x + Math.cos(a) * z, p.y + Math.sin(a) * z);
						g.lineTo(p.x + Math.cos(a + 0.035) * q * 0.12, p.y + Math.sin(a + 0.035) * q * 0.12);
						g.fill();
					}
				} else if (p.k === 'beam') {
					const e = u * u * (3 - 2 * u),
						x = p.x + (p.x1 - p.x) * e,
						y = p.y + (p.y1 - p.y) * e - Math.sin(e * Math.PI) * p.b;
					for (let j = 0; j < 9; j++) {
						const z = clamp(e - j * 0.03, 0, 1),
							X = p.x + (p.x1 - p.x) * z,
							Y = p.y + (p.y1 - p.y) * z - Math.sin(z * Math.PI) * p.b;
						g.globalAlpha = (1 - j / 9) * 0.8;
						g.beginPath();
						g.arc(X, Y, p.r * (1 - j / 11), 0, 7);
						g.fill();
					}
					g.globalAlpha = 1;
					g.fillStyle = '#fff';
					star(x, y, p.r * 2.2, u * 5);
				} else {
					const s = (u * p.d) / 1000,
						x = p.to ? p.x + (p.to[0] - p.x) * u * u : p.x + p.vx * s * (1 - u * 0.4),
						y = p.to ? p.y + (p.to[1] - p.y) * u * u : p.y + p.vy * s * (1 - u * 0.4) + (p.g ?? 5) * s * s;
					g.globalAlpha = Math.min(1, (1 - u) * 2);
					p.k === 'star'
						? star(x, y, p.r * (1 - u * 0.5), p.a + u * 2)
						: (g.beginPath(), g.arc(x, y, p.r * (1 - u * 0.6), 0, 7), g.fill());
				}
			}
			g.globalAlpha = 1;
			if (more || parts.length) kick();
		},
		kick = () => {
			if (!raf && fx && !closing) raf = requestAnimationFrame(loop);
		};
	const spray = (x: number, y: number, n: any, cs: any, o: any = {}) => {
			if (still.matches) return;
			for (let i = 0; i < n; i++) {
				const a = R() * 6.283,
					v = (o.v || 13) * (0.35 + R() * 0.8);
				parts.push({
					k: i % 3 ? 'dot' : 'star',
					x,
					y,
					vx: Math.cos(a) * v,
					vy: Math.sin(a) * v * (o.f || 1) - (o.up || 0),
					r: i % 3 ? 0.1 + R() * 0.16 : 0.4 + R() * 0.55,
					a: R() * 3,
					c: cs[i % cs.length],
					d: (o.d || 900) * (0.6 + R() * 0.6),
					g: o.g
				});
			}
			kick();
		},
		pulse = (x: number, y: number, r: any, c: any, d = 700, q?: any) => {
			if (!still.matches) {
				parts.push({ k: 'ring', x, y, r, c, d, q });
				kick();
			}
		};
	// where an element's own origin sits, in em, whatever the tilt
	const at = (e: any) => {
		let x = 0,
			y = 0,
			z = e;
		while (z && z !== A) {
			x += z.offsetLeft;
			y += z.offsetTop;
			z = z.offsetParent;
		}
		return [x / fs, y / fs];
	};
	// ---- a Pokémon made of light. h and w in em
	const fig = async (o: any, h: number, mw: number, shiny: boolean) => {
		const e: any = document.createElement('span');
		e.className = 'p9m';
		e.innerHTML = '<span class="p9k"><span class="p9b"></span></span>';
		const a = await padArt(o.id, shiny),
			z = padFit(a, mw * fs, h * fs) / fs,
			b = $('.p9b', e);
		b.append(padHolo(a, o.col || padCol(o), z * fs));
		const w = (z * a.width) / a.height;
		e.style.cssText = `width:${w.toFixed(3)}em;height:${z.toFixed(3)}em`;
		e.h = z;
		e.w = w;
		return e;
	};
	const proj = `<span class="p9disc"><svg viewBox="-100 -100 200 200" aria-hidden="true"><circle r="98"/><circle r="84" stroke-dasharray="3 5.795" stroke-width="7"/><circle r="66" stroke-dasharray="70 33.670"/><circle r="40"/></svg></span><span class="p9cone"></span>`;

	const apps: any = {
		// ================= Catch
		catch() {
			const my = seq;
			A.innerHTML = `<div class="p9fld"><div class="p9ttl"><h2></h2><p></p></div><div class="p9sp"><i class="p9lens"></i>${proj}<img class="p9ball" src="${CDN}${PIN}/sprites/items/poke-ball.png" alt=""><b class="p9word" aria-hidden="true"></b></div><div class="p9odds"><span>Chance</span><b></b></div><button class="p9hit" tabindex="-1" aria-hidden="true"></button></div>
  <div class="p9col"><div class="p9num"><b></b><span></span></div><div class="p9mx"><canvas role="img"></canvas><i></i></div><div class="p9rec"></div></div><canvas class="p9fx" aria-hidden="true"></canvas>`;
			fx = $('.p9fx', A);
			g = fx.getContext('2d');
			const sp_ = $('.p9sp', A),
				ball = $('.p9ball', A),
				odds = $('.p9odds b', A),
				word = $('.p9word', A),
				tt = $('.p9ttl', A),
				mx = $('.p9mx canvas', A),
				new_ = $('.p9mx i', A);
			let W = wild,
				mon: any = null,
				t0 = 0,
				tR = 0,
				hop: any = { x0: 0, x1: 0, y0: 0, y1: 0, t: 0, d: 1 },
				next = 0,
				mxy = [0, 0],
				pc = -1,
				C = padCol(me),
				org = [21, 31];
			const odd = (t: number) => {
				const f = 1.15 ** W.fails,
					p = throwOdds(W.o.r, t);
				return clamp(Math.max(p, 0.045 + 0.075 * t) * f, 0, 1);
			};
			const hint = (h: string, s: string) => {
					$('h2', tt).innerHTML = h;
					$('p', tt).textContent = s;
				},
				title = () => (W.o.sid === me.sid ? esc(W.o.n) : `<a href="${hrefOf(W.o.sid)}">${esc(W.o.n)}</a>`);
			// the collection
			const cells = () => {
				const w = mx.clientWidth,
					h = mx.clientHeight,
					r = Math.min(2, devicePixelRatio || 1);
				if (!w) return;
				mx.width = w * r;
				mx.height = h * r;
				const c = mx.getContext('2d'),
					cw = mx.width / 41.3,
					ch = mx.height / 25,
					has = new Set(D.got.map((q: any[]) => q[0]));
				for (let i = 0; i < 1025; i++) {
					const x = ((i % 41) + 0.3) * cw,
						y = ((i / 41) | 0) * ch,
						b = cw * 0.74,
						d = ch * 0.7,
						s = cw * 0.3;
					c.beginPath();
					c.moveTo(x, y);
					c.lineTo(x + b, y);
					c.lineTo(x + b - s, y + d);
					c.lineTo(x - s, y + d);
					c.closePath();
					const on = has.has(i + 1);
					c.fillStyle = on ? NEO[TY[DX.t[i]]]?.[0] || '#fff' : 'rgba(255,255,255,.17)';
					c.fill();
					if (on) {
						c.save();
						c.globalAlpha = 0.5;
						c.shadowColor = c.fillStyle;
						c.shadowBlur = cw * 0.9;
						c.fill();
						c.restore();
					}
					if (i === W.o.sid - 1 && !on) {
						c.lineWidth = 1.5 * r;
						c.strokeStyle = '#fff';
						c.stroke();
					}
				}
				mx.setAttribute('aria-label', D.got.length + ' of 1,025 Pokémon caught');
			};
			const cell = (i: number) => [
					(((i % 41) + 0.6) * mx.clientWidth) / 41.3,
					((((i / 41) | 0) + 0.35) * mx.clientHeight) / 25
				],
				mark = () => {
					const l = D.got.at(-1);
					new_.hidden = !l;
					if (l) {
						const [x, y] = cell(l[0] - 1);
						new_.style.left = x + 'px';
						new_.style.top = y + 'px';
					}
				};
			const num = $('.p9num', A),
				cap0 = () => {
					$('b', num).textContent = nf(D.got.length);
					$('span', num).textContent = 'of 1,025 caught';
				},
				recent = () => {
					$('.p9rec', A).innerHTML = D.got.length
						? D.got
								.slice(-8)
								.reverse()
								.map(
									([i, , s]: any) =>
										`<a href="${hrefOf(i)}" aria-label="${esc(names?.[i - 1]?.n || 'No. ' + i)}" title="${esc(names?.[i - 1]?.n || '')}"><img src="${padPx(i, s)}" alt=""></a>`
								)
								.join('')
						: '<p>Your catches land here</p>';
				};
			mx.onpointermove = (e: any) => {
				const b = mx.getBoundingClientRect(),
					i =
						Math.floor(((e.clientY - b.top) / b.height) * 25) * 41 +
						clamp(Math.floor(((e.clientX - b.left) / b.width) * 41.3 - 0.1), 0, 40);
				if (i >= 0 && i < 1025 && names) {
					$('span', num).textContent = names[i].n + (padHas(i + 1) ? '' : ', not caught');
					mx.dataset.i = i + 1;
				}
			};
			mx.onpointerleave = () => {
				cap0();
				mx.dataset.i = '';
			};
			mx.onclick = () => {
				if (mx.dataset.i) leave(hrefOf(+mx.dataset.i));
			};
			// the ring closes, rests a moment, starts again
			const CL = motion.pad.ring,
				HO = 330,
				GAP = 260,
				ringT = (t: number) => {
					const q = (t - t0) % (CL + HO + GAP);
					if (still.matches) return clamp(Math.floor(((t - t0) % 4200) / 600) / 5, 0, 1);
					return q < 0 ? -1 : q < CL ? (q / CL) ** 1.12 : q < CL + HO ? 1 : -1;
				};
			const middle = () => [org[0] + mxy[0], org[1] - (mon?.h || 14) * 0.5 + mxy[1]];
			draw = (t: number) => {
				if (!W || W.s !== 'wild' || !mon) return false;
				if (!still.matches) {
					if (t > next) {
						hop = {
							x0: mxy[0],
							x1: clamp(mxy[0] + (R() < 0.5 ? -1 : 1) * (1.6 + R() * 2.8), -4.2, 4.2),
							t,
							d: 430
						};
						next = t + 1500 + R() * 2100;
					}
					const u = clamp((t - hop.t) / hop.d, 0, 1);
					if (hop.t) mxy = [hop.x0 + (hop.x1 - hop.x0) * u, -Math.sin(u * Math.PI) * 1.7];
					mon.style.transform = `translate(${mxy[0].toFixed(3)}em,${mxy[1].toFixed(3)}em)`;
				}
				const q = ringT(t),
					[x, y] = middle(),
					r0 = clamp(mon.h * 0.2, 2.2, 3.6),
					r1 = clamp(mon.h * 0.72, 8, 13.5),
					v = q < 0 ? 0 : q,
					r = r1 + (r0 - r1) * v;
				tR = v;
				const p = Math.round(odd(v) * 100);
				if (p !== pc) {
					pc = p;
					odds.textContent = p + '%';
				}
				if (t < t0) return true;
				g.lineCap = 'butt';
				g.strokeStyle = C[1];
				g.globalAlpha = 0.7;
				g.lineWidth = 0.1;
				g.setLineDash([0.5, 0.36]);
				g.beginPath();
				g.arc(x, y, r0, 0, 7);
				g.stroke();
				g.setLineDash([]);
				if (q >= 0) {
					const a = Math.min(1, v * 6 + 0.12),
						hot = v > 0.9;
					g.globalAlpha = a * 0.5;
					g.strokeStyle = '#03060f';
					g.lineWidth = 0.62;
					g.beginPath();
					g.arc(x, y, r, 0, 7);
					g.stroke();
					g.globalAlpha = a;
					g.strokeStyle = v > 0.5 ? C[1] : C[0];
					g.lineWidth = 0.2 + v * 0.2;
					g.beginPath();
					g.arc(x, y, r, 0, 7);
					g.stroke();
					g.lineWidth = 0.16;
					for (let j = 0; j < 4; j++) {
						const h = (j * Math.PI) / 2 + v * 1.4;
						g.beginPath();
						g.arc(x, y, r + 0.55, h, h + 0.42);
						g.stroke();
					}
					if (hot) {
						g.globalAlpha = 0.28;
						g.fillStyle = C[1];
						g.beginPath();
						g.arc(x, y, r0, 0, 7);
						g.fill();
					}
				}
				return true;
			};
			const rise = (m: any, ms = motion.pad.rise) => {
				if (!still.matches)
					m.firstChild!.animate(
						[
							{ transform: 'scale(.9,0)', opacity: 0 },
							{ transform: 'scale(.97,1.05)', opacity: 1, offset: 0.7 },
							{ transform: 'none', opacity: 1 }
						],
						{ duration: ms, easing: motion.ease.out }
					);
			};
			const rest = () => {
				const q = padHas(W.o.sid);
				A.dataset.s = 'won';
				hint(
					title(),
					(q?.[2] ? 'Shiny, caught' : 'Caught') +
						(q?.[1] === 1 ? ' on the first throw' : q?.[1] ? ` in ${q[1]} throws` : '')
				);
				label('Find another');
				act = another;
			};
			const ready = (wait = 250) => {
				W.s = 'wild';
				A.dataset.s = 'wild';
				label('Throw', { ball: 1 });
				act = toss;
				t0 = performance.now() + wait;
				next = t0 + 900;
				hop.t = 0;
				kick();
			};
			const show = async (first?: any) => {
				const z = seq;
				C = padCol(W.o);
				W.o.col = C;
				W.o.id === me.id ? tint() : tint(W.o);
				const H = clamp(9.5 + 11.5 * Math.sqrt(W.o.h / 22), 10.5, 20.5),
					m = await fig(W.o, small() ? H * 0.88 : H, small() ? 17 : 23, W.shiny).catch(() => null);
				if (z !== seq) return;
				mon?.remove();
				mon =
					m ||
					Object.assign(document.createElement('span'), {
						h: 14,
						className: 'p9m',
						innerHTML: '<span class="p9k"></span>'
					});
				mxy = [0, 0];
				sp_.insertBefore(mon, ball);
				org = at(sp_);
				rise(mon, first ? motion.pad.riseFirst : motion.pad.rise);
				if (W.shiny)
					setTimeout(() => (spray as any)(...middle(), 16, ['#fff', C[1]], { v: 9, g: 0, d: 1300 }), 300);
				cells();
				if ((padHas(W.o.sid) && W.s !== 'wild') || W.s === 'won') return rest();
				hint(
					title(),
					W.shiny ? 'A rare shiny one. Throw when the ring is small' : 'Throw when the ring is small'
				);
				ready(480);
			};
			const another = async () => {
				const z = seq;
				if (W.s === 'find') return;
				W.s = 'find';
				label('Finding', { off: 1 });
				say('Looking for another Pokémon');
				mon?.firstChild.animate(
					[
						{ transform: 'none', opacity: 1 },
						{ transform: 'scale(.9,0)', opacity: 0 }
					],
					{ duration: still.matches ? 1 : motion.pad.leave, easing: 'ease-in', fill: 'forwards' }
				);
				const free = [];
				for (let i = 1; i < 1026; i++) if (!padHas(i) && i !== W.o.sid) free.push(i);
				const id = free.length ? free[(R() * free.length) | 0] : 1 + ((R() * 1025) | 0);
				try {
					const [o] = await Promise.all([padInfo(id), T(still.matches ? 0 : 260)]);
					if (z !== seq) return;
					W = wild = { o, shiny: R() < 1 / 40, fails: 0, n: 0, s: 'wild' };
					await show();
					if (z !== seq) return;
					cry(o.c);
					say(`A wild ${o.n} appeared`);
				} catch {
					if (z !== seq) return;
					W.s = 'won';
					hint(title(), 'The signal dropped. Try again.');
					label('Find another');
				}
			};
			// ---- the throw
			const anim = (e: any, f: any, d: number, n = 26) =>
					e.animate(
						Array.from({ length: n + 1 }, (_, i) => f(i / n)),
						{ duration: d, fill: 'forwards' }
					),
				bt = (x: number, y: number, r = 0, s = 1) =>
					`translate(${x.toFixed(2)}em,${y.toFixed(2)}em) rotate(${r.toFixed(0)}deg) scale(${s.toFixed(3)})`;
			const toss = async () => {
				if (W.s !== 'wild' || !mon) return;
				const v = tR,
					p = odd(v),
					q = p ** (1 / 3),
					still_ = still.matches;
				W.s = 'throw';
				A.dataset.s = 'throw';
				W.n++;
				label('Throw', { ball: 1, off: 1 });
				au?.pause();
				const w = v > 0.93 ? 'Perfect' : v > 0.74 ? 'Great' : v > 0.48 ? 'Nice' : '',
					cx = mxy[0],
					cy = mxy[1] - mon.h * 0.5,
					k_ = mon.firstChild;
				if (w) {
					word.textContent = w;
					word.style.left = clamp(cx, -8, 8) * fs + 'px';
					word.style.top = (cy - mon.h * 0.3) * fs + 'px';
				}
				let sh = 0;
				while (sh < 3 && R() < q) sh++;
				const won = sh === 3;
				if (still_) {
					mon.style.visibility = 'hidden';
					ball.style.opacity = 1;
					hint(title(), (w ? w + ' throw. ' : '') + 'The ball is shaking');
					await T(900);
				} else {
					ball.style.opacity = 1;
					const sx = small() ? 9 : 17,
						sy = small() ? 7 : 5;
					anim(
						ball,
						(u: number) => ({
							transform: bt(
								sx + (cx - sx) * u,
								sy + (cy - sy) * u - (small() ? 26 : 34) * u * (1 - u),
								-900 * u,
								1.9 - 0.9 * u
							)
						}),
						540
					);
					await T(530);
					const [mx_, my_] = middle();
					if (w)
						word.animate(
							[
								{ opacity: 0, transform: 'translate(-50%,1em) scale(.7)' },
								{ opacity: 1, transform: 'translate(-50%,-1.4em) scale(1)', offset: 0.25 },
								{ opacity: 1, transform: 'translate(-50%,-2em)', offset: 0.75 },
								{ opacity: 0, transform: 'translate(-50%,-3em)' }
							],
							{ duration: motion.pad.word }
						);
					pulse(mx_, my_, mon.h * 0.62, C[1], 520, 1);
					spray(mx_, my_, 14, ['#fff', C[1]], { v: 15, d: 520, g: 0 });
					mon.classList.add('lit');
					const up = cy - mon.h * 0.3 - 1.2;
					anim(
						ball,
						(u: number) => ({
							transform: bt(
								cx - 1.6 * Math.sin((u * Math.PI) / 2),
								cy + (up - cy) * Math.sin((u * Math.PI) / 2),
								-900 - 120 * u
							)
						}),
						240,
						10
					);
					await T(200);
					k_.style.transformOrigin = `${50 - 160 / mon.w}% ${100 * (1 - -up / mon.h)}%`;
					k_.animate(
						[
							{ transform: 'none', opacity: 1 },
							{ transform: 'scale(.5,.62)', opacity: 1, offset: 0.6 },
							{ transform: 'scale(0)', opacity: 0.9 }
						],
						{ duration: motion.pad.intoBall, easing: motion.ease.in, fill: 'forwards' }
					);
					for (let i = 0; i < 16; i++)
						parts.push({
							k: 'dot',
							x: mx_ + (R() - 0.5) * mon.w,
							y: my_ + (R() - 0.5) * mon.h,
							to: [org[0] + cx - 1.6, org[1] + up],
							r: 0.1 + R() * 0.2,
							c: i % 2 ? '#fff' : C[1],
							d: 260 + R() * 160
						});
					kick();
					await T(350);
					const bx = cx - 1.6;
					pulse(org[0] + bx, org[1] + up, 2.4, '#fff', 300, 1);
					anim(
						ball,
						(u: number) => {
							const a = u < 0.5 ? u / 0.5 : u < 0.78 ? (u - 0.5) / 0.28 : (u - 0.78) / 0.22,
								h = u < 0.5 ? 1 - a * a : u < 0.78 ? 0.26 * 4 * a * (1 - a) : 0.07 * 4 * a * (1 - a);
							return { transform: bt(bx, up * h - 1.7 * (1 - h), -1020 - 60 * Math.min(1, u * 1.3)) };
						},
						760,
						34
					);
					T(380).then(() => pulse(org[0] + bx, org[1] - 0.2, 5, C[1], 500));
					await T(900);
					for (let i = 0; i < Math.max(sh, 1); i++) {
						const s = i % 2 ? -1 : 1;
						hint(title(), ['The ball shakes', 'Still in there', 'Almost'][i]);
						ball.animate(
							[0, -24, 20, -12, 6, 0].map((a) => ({
								transform: `translate(${s * a * 0.018}em,0) ` + bt(bx, -1.7, -1080) + ` rotate(${a * s}deg)`
							})),
							{ duration: motion.pad.shake, easing: 'ease-out' }
						);
						pulse(org[0] + bx, org[1] - 0.2, 3.6 + i * 1.4, C[1], 650);
						await T(i === 2 ? 640 : 800);
					}
				}
				const bx = still_ ? 0 : cx - 1.6;
				if (!won) {
					W.fails++;
					W.s = 'wild';
					ball.getAnimations().forEach((a: any) => a.cancel());
					ball.style.opacity = 0;
					k_.getAnimations().forEach((a: any) => a.cancel());
					mon.style.visibility = '';
					k_.style.transformOrigin = '';
					mon.classList.remove('lit');
					if (!still_) {
						parts.push({ k: 'flash', x: org[0] + bx, y: org[1] - 1.6, r: 9, a: R(), c: C[1], d: 420 });
						spray(org[0] + bx, org[1] - 1.4, 22, ['#fff', C[1], C[0]], { v: 16, d: 650 });
						pulse(org[0] + bx, org[1] - 0.3, 11, '#fff', 560);
						mon.classList.add('lit');
						setTimeout(() => mon.classList.remove('lit'), 160);
						k_.animate(
							[
								{ transform: 'scale(.1)', opacity: 1 },
								{ transform: 'scale(1.08)', opacity: 1, offset: 0.6 },
								{ transform: 'none' }
							],
							{ duration: motion.pad.appear, easing: motion.ease.caught }
						);
					}
					cry(W.o.c, 0.12);
					hint(
						title(),
						[
							'It broke free. It’s tiring, so your odds went up',
							'It broke free. It’s tiring, so your odds went up',
							'So close. It’s tiring, so your odds went up'
						][sh]
					);
					say(`${W.o.n} broke free. Your odds went up.`);
					return ready(still_ ? 0 : 520);
				}
				// caught
				W.s = 'won';
				const fresh = !padHas(W.o.sid),
					i = W.o.sid;
				if (fresh) D.got.push([i, W.n, W.shiny ? 1 : 0]);
				padSave();
				lamp();
				const b0 = [org[0] + bx, org[1] - 1.7];
				if (!still_) {
					ball.animate([{ filter: 'brightness(.45)' }, { filter: 'brightness(1.5)' }, { filter: 'none' }], {
						duration: motion.pad.caught
					});
					for (let j = 0; j < 5; j++)
						parts.push({
							k: 'star',
							x: b0[0],
							y: b0[1] - 1,
							vx: (j - 2) * 3.6,
							vy: -9 - R() * 4,
							g: 14,
							r: 0.75,
							a: 0,
							c: C[1],
							d: 900
						});
					kick();
					await T(560);
					parts.push({
						k: 'flash',
						x: b0[0],
						y: b0[1] - 1,
						r: 17,
						a: R(),
						c: C[0].length === 7 ? C[0] : '#ffffff',
						d: 800
					});
					(spray as any)(...b0, 48, [C[0], C[1], '#fff'], { v: 27, d: 1300, up: 8, g: 9 });
					pulse(b0[0], org[1] - 0.2, 17, C[0], 900);
					pulse(b0[0], org[1] - 0.2, 11, '#fff', 700);
					ball.animate([{ opacity: 1 }, { opacity: 0 }], { duration: motion.pad.ballFade, fill: 'forwards' });
				}
				if (still_) ball.style.opacity = 0;
				setTimeout(() => {
					ball.getAnimations().forEach((a: any) => a.cancel());
					ball.style.opacity = 0;
				}, 280);
				mon.style.visibility = '';
				mon.classList.remove('lit');
				k_.getAnimations().forEach((a: any) => a.cancel());
				k_.style.transformOrigin = '';
				mon.style.transform = '';
				mxy = [0, 0];
				rise(mon, 640);
				rest();
				say(`${W.o.n} ${$('p', tt).textContent.toLowerCase()}. ${D.got.length} of 1,025.`);
				const land = () => {
					cells();
					mark();
					cap0();
					recent();
					new_.classList.remove('hit');
					void new_.offsetWidth;
					new_.classList.add('hit');
					$('b', num).animate(
						[{ transform: 'scale(1.25)', color: 'var(--neon-soft)' }, { transform: 'none' }],
						{ duration: still.matches ? 1 : motion.pad.count, easing: 'ease-out' }
					);
				};
				if (still_ || !fresh) return land();
				const m0 = at(mx),
					[u, v_] = cell(i - 1);
				parts.push({
					k: 'beam',
					x: b0[0],
					y: b0[1] - 3,
					x1: m0[0] + u / fs,
					y1: m0[1] + v_ / fs,
					b: 7,
					r: 0.34,
					c: NEO[TY[DX.t[i - 1]]]?.[0] || C[1],
					d: 800,
					end: () => {
						const e = [m0[0] + u / fs, m0[1] + v_ / fs];
						(pulse as any)(...e, 2.4, '#fff', 500, 1);
						(spray as any)(...e, 8, ['#fff', C[1]], { v: 6, d: 500 });
					}
				});
				kick();
				await T(800);
				land();
			};
			$('.p9hit', A).onclick = () => act();
			if (!W)
				W = wild = { o: { ...me }, shiny: R() < 1 / 40, fails: 0, n: 0, s: padHas(me.sid) ? 'won' : 'wild' };
			else if (W.s === 'throw') W.s = 'wild';
			else if (W.s === 'find') W.s = 'won';
			if (W.s === 'won' && W.o.sid === me.sid) W.shiny = !!padHas(me.sid)?.[2];
			label(W.s === 'won' ? 'Find another' : 'Throw', { ball: W.s !== 'won' });
			hint(title(), '');
			cap0();
			recent();
			nameList().then(() => my === seq && recent());
			return show(true).then(() => {
				if (my !== seq) return;
				cells();
				mark();
				return {
					size() {
						org = at(sp_);
						cells();
						mark();
					}
				};
			});
		},

		// ================= Versus
		async versus() {
			const my = seq,
				row = ['HP', 'Attack', 'Defense', 'Sp. Atk', 'Sp. Def', 'Speed'];
			A.innerHTML = `<div class="p9side a"><div class="p9nm"><h2>${esc(me.n)}</h2><p></p><i class="p9hp"><u></u></i></div><div class="p9sp">${proj}</div></div>
  <div class="p9mid" role="img">${row.map((t, i) => `<div><span>${t}</span><b></b><i><u></u></i><i><u></u></i><b></b></div>`).join('')}</div>
  <div class="p9side b"><div class="p9nm"><div class="p9pick"><input type="text" role="combobox" aria-expanded="false" aria-controls="p9ls" aria-autocomplete="list" aria-label="Opponent" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Name an opponent">${I('<circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500 21 21"/>')}<ul id="p9ls" role="listbox" aria-label="Pokémon" hidden></ul></div><p></p><i class="p9hp"><u></u></i></div><div class="p9sp">${proj}</div></div>
  <div class="p9say" aria-live="polite"><p></p><span></span></div><canvas class="p9fx" aria-hidden="true"></canvas>`;
			fx = $('.p9fx', A);
			g = fx.getContext('2d');
			draw = null;
			const [sa, sb] = A.querySelectorAll('.p9side'),
				inp = $('input', A),
				ul = $('ul', A),
				mid = $('.p9mid', A),
				vt = $('.p9say', A);
			let ma: any,
				mb: any,
				run_ = 0,
				opts: any[] = [],
				sel = -1;
			const L50 = (o: any) =>
					o.s.map((b: number, i: any) =>
						i ? Math.floor((2 * b + 31) / 2) + 5 : o.sid === 292 ? 1 : Math.floor((2 * b + 31) / 2) + 60
					),
				best = (a: any, b: any) => {
					const x = L50(a),
						y = L50(b);
					let m: any = { d: 0, t: a.t[0], e: 0 };
					for (const t of a.t) {
						const e = padEff(t, b.t);
						for (const [i, j] of [
							[1, 2],
							[3, 4]
						]) {
							const d = e ? ((22 * 80 * x[i]) / y[j] / 50 + 2) * 1.5 * e * 0.925 : 0;
							if (d > m.d) m = { d, t, e };
						}
						if (!m.d && !m.e) m.t = t;
					}
					m.n = m.d ? Math.ceil(y[0] / m.d) : Infinity;
					return m;
				};
			const why = (m: any, o: any) =>
				m.e === 0
					? `${cap(m.t)} cannot touch ${o.n}`
					: m.e > 1
						? `${cap(m.t)} hits ${o.n} ${m.e === 4 ? 'four times' : 'twice'} as hard`
						: m.e < 1
							? `${cap(m.t)} does ${m.e === 0.5 ? 'half' : 'a quarter of the'} damage to ${o.n}`
							: '';
			const meta = (el: any, o: any) => {
				$('p', el).innerHTML =
					o.t
						.map((t: string) => `<span style="color:${NEO[t][0]}" title="${cap(t)}">${sym(t)}</span>`)
						.join('') + `<em>${(o.h / 10).toFixed(1)} m</em>`;
				$('p', el).setAttribute(
					'aria-label',
					o.t.map(cap).join(' and ') + ', ' + (o.h / 10).toFixed(1) + ' meters'
				);
			};
			const hp = (el: any, v: number) => {
				const u = $('.p9hp u', el);
				u.style.transform = `scaleX(${v})`;
				u.dataset.l = v < 0.22 ? 'low' : v < 0.5 ? 'mid' : '';
			};
			const match = async (o: any) => {
				const z = seq,
					rn = ++run_;
				foe = o;
				inp.value = o.n;
				hide();
				const c = padCol(o),
					c0 = padCol(me);
				let c1 = c[0] === c0[0] ? [c[1], c[1]] : c;
				sb.style.setProperty('--neon', c1[0]);
				sb.style.setProperty('--neon-soft', c[1]);
				mid.style.setProperty('--foe', c1[0]);
				meta(sb, o);
				hp(sa, 1);
				hp(sb, 1);
				vt.classList.remove('on');
				ma?.classList.remove('out');
				label('Shuffle');
				const S0 = me.s,
					S1 = o.s,
					mxs = Math.max(...S0, ...S1);
				[...mid.children].forEach((r, i) => {
					const [, b0, i0, i1, b1] = r.children;
					b0.textContent = S0[i];
					b1.textContent = S1[i];
					i0.firstChild.style.transform = `scaleX(${S0[i] / mxs})`;
					i1.firstChild.style.transform = `scaleX(${S1[i] / mxs})`;
					r.className = S0[i] > S1[i] ? 'l' : S0[i] < S1[i] ? 'r' : 'l r';
				});
				mid.setAttribute('aria-label', row.map((t, i) => `${t}: ${S0[i]} against ${S1[i]}`).join('. '));
				const top = Math.max(me.h, o.h),
					F = small() ? 11 : 17.5,
					hh = (h: number) => Math.max(F * 0.24, F * (h / top) ** 0.5),
					old = mb;
				old?.firstChild.animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(.9,0)' }], {
					duration: still.matches ? 1 : motion.pad.swap,
					fill: 'forwards'
				});
				const ln = ma,
					[a, b]: any = await Promise.all([
						fig({ ...me, col: c0 }, hh(me.h), small() ? 11 : 18, false).catch(() => null),
						fig({ ...o, col: c }, hh(o.h), small() ? 11 : 18, false).catch(() => null)
					]);
				if (z !== seq || rn !== run_) return;
				const up = (m: any, el: any, go_: boolean) => {
					if (!m) return;
					const s = $('.p9sp', el);
					s.querySelectorAll('.p9m').forEach((q: any) => q.remove());
					s.append(m);
					if (go_ && !still.matches)
						m.firstChild.animate(
							[
								{ transform: 'scale(.9,0)', opacity: 0 },
								{ transform: 'scale(.97,1.04)', opacity: 1, offset: 0.7 },
								{ transform: 'none' }
							],
							{ duration: motion.pad.foe, easing: motion.ease.out }
						);
				};
				up(a, sa, !ln || Math.abs(ln.h - a!.h) > 0.2);
				up(b, sb, true);
				ma = a;
				mb = b;
				const x: any = best(me, o),
					y: any = best(o, me),
					fa = me.s[5] > o.s[5],
					tie = me.s[5] === o.s[5],
					w =
						x.n < y.n || (x.n === y.n && fa && x.n < 1 / 0)
							? 0
							: y.n < x.n || (x.n === y.n && !tie && x.n < 1 / 0)
								? 1
								: -1,
					[Wn, Lo, wx, lx]: any = w === 1 ? [o, me, y, x] : [me, o, x, y];
				const N = (n: number) => n + (n === 1 ? ' turn' : ' turns'),
					big =
						w < 0
							? x.n === 1 / 0
								? 'Neither can land a hit'
								: 'Too close to call'
							: `${Wn.n} wins in ${N(wx.n)}`,
					rs = [];
				if (w < 0)
					rs.push(
						x.n === 1 / 0
							? `${why(x, o)}, and ${why(y, me)}`
							: `Both would fall in ${N(x.n)}, at the same speed`
					);
				else {
					const p = why(wx, Lo),
						q = lx.e < 1 ? why(lx, Wn) : '';
					if (wx.e > 1) rs.push(p);
					if (q) rs.push(q);
					if (wx.n === lx.n) rs.push(`${Wn.n} moves first`);
					else if (rs.length < 2 && lx.n < 1 / 0) rs.push(`${Lo.n} would need ${N(lx.n)}`);
				}
				$('p', vt).textContent = big;
				$('span', vt).textContent = rs
					.slice(0, 2)
					.map((t) => t + '.')
					.join(' ');
				vt.classList.toggle('foe', w === 1);
				// the exchange, played quickly
				const H0 = L50(me)[0],
					H1 = L50(o)[0];
				let h0 = H0,
					h1 = H1;
				if (!still.matches && Math.min(x.n, y.n) < 1 / 0) {
					await T(520);
					const first = fa || tie ? 0 : 1,
						hits = Math.min(x.n, y.n) * 2,
						lap = clamp(1700 / hits, 110, 360);
					for (let i = 0; i < hits && h0 > 0 && h1 > 0 && i < 16; i++) {
						const s = (i + first) % 2,
							[f, t_, m] = s ? [sb, sa, y] : [sa, sb, x];
						if (!m.d) continue;
						const [p, q] = [at($('.p9sp', f)), at($('.p9sp', t_))],
							A0 = s ? mb : ma,
							B0 = s ? ma : mb;
						parts.push({
							k: 'beam',
							x: p[0],
							y: p[1] - (A0?.h || 8) * 0.55,
							x1: q[0],
							y1: q[1] - (B0?.h || 8) * 0.5,
							b: s ? -1.2 : 1.6,
							r: 0.22 + 0.08 * Math.min(4, m.e),
							c: NEO[m.t][0],
							d: lap * 0.8
						});
						kick();
						await T(lap * 0.75);
						if (s) h0 -= m.d;
						else h1 -= m.d;
						hp(sa, Math.max(0, h0 / H0));
						hp(sb, Math.max(0, h1 / H1));
						spray(q[0], q[1] - (B0?.h || 8) * 0.5, 8, ['#fff', NEO[m.t][0]], { v: 9, d: 380, g: 0 });
						B0?.firstChild.animate(
							[{ transform: `translateX(${s ? -0.9 : 0.9}em)` }, { transform: 'none' }],
							{ duration: motion.pad.hit, easing: 'ease-out' }
						);
						await T(lap * 0.35);
					}
				}
				if (w >= 0) {
					hp(w ? sa : sb, 0);
					hp(w ? sb : sa, Math.max(0.04, 1 - (lx.d * (wx.n - (Wn.s[5] > Lo.s[5] ? 1 : 0))) / L50(Wn)[0]));
					(w ? ma : mb)?.classList.add('out');
				} else if (x.n < 1 / 0) {
					hp(sa, 0);
					hp(sb, 0);
				}
				vt.classList.add('on');
			};
			// ---- choosing an opponent
			const hide = () => {
					ul.hidden = true;
					inp.setAttribute('aria-expanded', 'false');
					inp.removeAttribute('aria-activedescendant');
					sel = -1;
				},
				near = (a: any, b: any) => {
					let p: any = Array.from({ length: b.length + 1 }, (_, i) => i);
					for (let i = 1; i <= a.length; i++) {
						const c = [i];
						for (let j = 1; j <= b.length; j++)
							c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1]));
						p = c;
					}
					return p[b.length];
				};
			const find = (v: string) => {
				v = v
					.toLowerCase()
					.normalize('NFD')
					.replace(/[\u0300-\u036f’'.:]/g, '')
					.trim()
					.replace(/\s+/g, '-');
				if (!v) return [];
				if (/^\d+$/.test(v)) return names.filter((q: any) => String(q.id).startsWith(v)).slice(0, 6);
				const h = names
					.map((q: any) => [
						q.s === v
							? 0
							: q.s.startsWith(v)
								? 1
								: q.s.includes('-' + v)
									? 2
									: v.length > 2 && q.s.includes(v)
										? 3
										: v.length > 3
											? 4 + Math.min(near(v, q.s), near(v, q.s.slice(0, v.length)) + 0.5)
											: 99,
						q
					])
					.filter((q: number[]) => q[0] < (v.length > 6 ? 6.6 : 5.6));
				return h
					.sort((a: any[], b: any[]) => a[0] - b[0] || a[1].id - b[1].id)
					.slice(0, 6)
					.map((q: any[]) => q[1]);
			};
			const opt = (i: any) => {
					sel = i;
					[...ul.children].forEach((l, j) => l.setAttribute('aria-selected', j === i));
					i >= 0
						? inp.setAttribute('aria-activedescendant', 'p9o' + i)
						: inp.removeAttribute('aria-activedescendant');
				},
				choose = async (i: number) => {
					const z = seq;
					hide();
					inp.blur();
					go.focus({ preventScroll: true });
					try {
						const o = await padInfo(i);
						z === seq && match(o);
					} catch {
						inp.value = foe?.n || '';
					}
				};
			inp.onfocus = () => {
				nameList();
				inp.select();
			};
			inp.oninput = async () => {
				await nameList();
				const v = inp.value;
				opts = names ? find(v) : [];
				ul.innerHTML =
					opts
						.map(
							(q: any, i: any) =>
								`<li role="option" id="p9o${i}" data-i="${q.id}"><img src="${padPx(q.id)}" alt="">${esc(q.n)}</li>`
						)
						.join('') || (v.trim() ? '<li class="no9">No Pokémon by that name</li>' : '');
				ul.hidden = !v.trim();
				inp.setAttribute('aria-expanded', !ul.hidden);
				opt(opts.length ? 0 : -1);
			};
			inp.onkeydown = (e: any) => {
				if (ul.hidden) {
					if (e.key === 'Escape' && inp.value !== foe?.n) {
						e.preventDefault();
						e.stopPropagation();
						inp.value = foe?.n || '';
					}
					return;
				}
				const n = opts.length;
				if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
					e.preventDefault();
					n && opt((sel + (e.key === 'ArrowDown' ? 1 : -1) + n) % n);
				} else if (e.key === 'Enter') {
					e.preventDefault();
					sel >= 0 && choose(opts[sel].id);
				} else if (e.key === 'Escape') {
					e.preventDefault();
					e.stopPropagation();
					hide();
					inp.value = foe?.n || '';
				}
			};
			inp.onblur = () =>
				setTimeout(() => {
					if (my === seq && document.activeElement !== inp) {
						hide();
						inp.value = foe?.n || '';
					}
				}, 120);
			ul.onpointerdown = (e: any) => {
				e.preventDefault();
				const l = e.target.closest('[data-i]');
				l && choose(+l.dataset.i);
			};
			const tot = me.s.reduce((a: any, b: any) => a + b),
				near_ = (L: any[], f: number) =>
					L.filter((i: number) => i !== me.sid && i !== foe?.sid && Math.abs(PADT[i - 1] - tot) <= tot * f),
				rate = (i: number) => {
					const t = [TY[DX.t[i - 1]]];
					return (
						(Math.max(...me.t.map((a: any) => padEff(a, t))) > 1 ? 1 : 0) +
						(Math.max(...t.map((a) => padEff(a, me.t))) > 1 ? 1 : 0) +
						(t[0] === me.t[0] ? -2 : 0)
					);
				};
			const start = () => {
				const r = (
					{
						6: 9,
						9: 6,
						3: 6,
						25: 26,
						26: 25,
						150: 384,
						384: 150,
						94: 65,
						65: 94,
						448: 445,
						445: 448,
						133: 25,
						1: 4,
						4: 7,
						7: 1,
						129: 19,
						249: 250,
						250: 249,
						382: 383,
						383: 382,
						149: 248,
						143: 68,
						130: 145
					} as any
				)[me.sid];
				if (r) return r;
				let L = [];
				for (let f = 0.06; L.length < 4 && f < 1; f += 0.06) L = near_(PADV, f);
				return (
					L.sort(
						(a: number, b: number) => rate(b) - rate(a) || ((a * 7 + me.sid) % 31) - ((b * 7 + me.sid) % 31)
					)[0] || 9
				);
			};
			act = async () => {
				const z = seq;
				if (A.dataset.b) return;
				A.dataset.b = 1;
				label('Shuffle', { off: 1 });
				try {
					let L = [];
					for (let f = 0.12; L.length < 8 && f < 2; f += 0.1)
						L = near_(
							Array.from({ length: 1025 }, (_, i) => i + 1),
							f
						);
					const o = await padInfo(L[(R() * L.length) | 0]);
					if (z === seq) {
						delete A.dataset.b;
						match(o);
					}
				} catch {
					if (z === seq) {
						delete A.dataset.b;
						label('Shuffle');
					}
				}
			};
			label('Shuffle');
			meta(sa, me);
			try {
				const o = foe || (await padInfo(start()));
				if (my !== seq) return;
				match(o);
			} catch {
				$('p', vt).textContent = 'The signal dropped. Try Shuffle.';
				vt.classList.add('on');
			}
		},

		// ================= Team
		async team() {
			const my = seq;
			let M: any[] = [],
				busy = false;
			A.innerHTML = `<div class="p9bays"></div><div class="p9cov"><div class="p9ax" aria-hidden="true"><span>Resist</span><span>Weak</span></div><div class="p9ty" role="img">${TY.slice(
				1
			)
				.map(
					(t) => `<div style="--c:${NEO[t][0]}" title="${cap(t)}"><i><u></u></i>${sym(t)}<i><u></u></i></div>`
				)
				.join(
					''
				)}</div></div><div class="p9gap"><p aria-live="polite"></p><span></span><div class="p9help"></div></div>`;
			fx = null;
			draw = null;
			const bays = $('.p9bays', A),
				gap = $('.p9gap', A),
				eff = (o: any, t: string) => padEff(t, o.t);
			const bay = async (o: any, i: number, rise: number, ghost?: any) => {
				const b = bays.children[i];
				b.className = ghost ? 'gh9' : 'on';
				b.style.setProperty('--neon', padCol(o)[0]);
				b.style.setProperty('--neon-soft', padCol(o)[1]);
				b.innerHTML =
					`<div class="p9sp">${proj}</div>` +
					(ghost
						? ''
						: `<a href="${hrefOf(o.id)}">${esc(o.n)}</a><button aria-label="Remove ${esc(o.n)}" data-rm="${o.id}">${I('<path d="M6 6l12 12M18 6 6 18"/>', 2.4)}</button>`);
				const F = small() ? 6.6 : 14,
					m: any = await fig(
						o,
						clamp(F * 0.5 + F * 0.5 * Math.sqrt(o.h / 20), F * 0.5, F),
						small() ? 6.4 : 9.2,
						false
					).catch(() => null);
				if (m && b.isConnected && my === seq) {
					$('.p9sp', b).append(m);
					if (rise && !still.matches)
						m.firstChild!.animate(
							[
								{ transform: 'scale(.9,0)', opacity: 0 },
								{ transform: 'scale(.97,1.05)', opacity: 1, offset: 0.7 },
								{ transform: 'none' }
							],
							{
								duration: motion.pad.team,
								delay: rise === 2 ? i * 60 : 0,
								fill: 'backwards',
								easing: motion.ease.out
							}
						);
				}
			};
			const inTeam = () => D.team.includes(me.id),
				lay = (mode?: any) => {
					bays.innerHTML = '<div></div>'.repeat(6);
					[...bays.children].forEach((b, i) => {
						b.innerHTML = `<div class="p9sp">${proj}</div>`;
					});
					M.forEach((o, i) => bay(o, i, mode === 'all' ? 2 : mode === o.id ? 1 : 0));
					if (!inTeam() && M.length < 6) bay(me, M.length, 0, true);
				};
			const read = () => {
				const n = M.length,
					has = inTeam();
				A.dataset.n = n;
				if (has) label('Remove ' + esc(me.n));
				else label(n < 6 ? 'Add ' + esc(me.n) : 'Team is full', { off: n > 5 });
				const T_ = TY.slice(1).map((t) => ({
					t,
					w: M.filter((o) => eff(o, t) > 1).length,
					r: M.filter((o) => eff(o, t) < 1).length
				}));
				[...$('.p9ty', A).children].forEach((d, i) => {
					const [a, , b] = d.children;
					a.firstChild.style.height = Math.max(0, T_[i].r * 0.92 - 0.24) + 'em';
					b.firstChild.style.height = Math.max(0, T_[i].w * 0.92 - 0.24) + 'em';
					d.classList.toggle('hot', T_[i].w > T_[i].r && T_[i].w > 0);
				});
				$('.p9ty', A).setAttribute(
					'aria-label',
					T_.filter((q) => q.w || q.r)
						.map((q) => `${cap(q.t)}: ${q.w} weak, ${q.r} resist`)
						.join('. ') || 'No team yet'
				);
				const p = $('p', gap),
					s = $('span', gap),
					h = $('.p9help', gap);
				if (!n) {
					p.textContent = `Your team is empty. Add ${me.n} to start.`;
					s.textContent = '';
					h.innerHTML = '';
					return;
				}
				const G = [...T_].sort((a, b) => b.w - b.r * 0.6 - (a.w - a.r * 0.6) || b.w - a.w)[0],
					bad = G.w > 0 && G.w >= G.r;
				p.textContent = bad
					? `${cap(G.t)} hits ${n === 1 ? M[0].n : G.w === n ? (n === 2 ? 'both of your team' : 'all ' + n + ' of your team') : G.w + ' of your ' + n} hard`
					: 'No big gaps. Your team is well covered';
				if (n > 5) {
					s.textContent = '';
					h.innerHTML = '';
					return;
				}
				const ids = new Set(M.map((o) => o.sid)),
					tys = new Set(M.flatMap((o) => o.t)),
					avg = M.reduce((a, o) => a + o.s.reduce((x: any, y: any) => x + y), 0) / n,
					C = PADV.filter(
						(i) =>
							!ids.has(i) &&
							!(names?.[i - 1]?.n.length > 10) &&
							PADT[i - 1] > 420 &&
							PADT[i - 1] <= Math.max(540, avg * 1.06)
					)
						.map((i) => {
							const t = [TY[DX.t[i - 1]], TY[parseInt(PAD2[i - 1], 19)]].filter(Boolean);
							let v = 0;
							T_.forEach((q) => {
								const e = padEff(q.t, t),
									need = Math.max(0, q.w - q.r) + (bad && q === G ? 3 : 0);
								v += e < 1 ? need + 0.12 : e > 1 ? -(need * 1.2 + 0.35) : 0;
							});
							t.forEach((z) => {
								if (tys.has(z)) v -= 1.2;
							});
							return { i, t, v: v + ((i * 13) % 17) / 60 };
						})
						.sort((a, b) => b.v - a.v),
					pick: any[] = [];
				for (const c of C) {
					if (pick.length > 2) break;
					if (!pick.some((q) => q.t[0] === c.t[0] || q.t.join() === c.t.join())) pick.push(c);
				}
				s.textContent = 'These would help';
				h.innerHTML = pick
					.map(({ i, t }) => {
						const q = names?.[i - 1]?.n || '';
						return `<button data-add="${i}" style="--neon:${NEO[t[0]][0]}" aria-label="Add ${esc(q)}"><img src="${padPx(i)}" alt=""><b>${esc(q)}</b>${I('<path d="M12 5v14M5 12h14"/>', 2.6)}</button>`;
					})
					.join('');
			};
			const add = async (i: number) => {
					if (busy || D.team.includes(i) || D.team.length > 5) return;
					busy = true;
					try {
						const o = i === me.id ? me : await padInfo(i);
						if (my !== seq) return;
						D.team.push(i);
						M.push(o);
						padSave();
						lay(i);
						read();
						say(`${o.n} joined your team`);
					} catch {}
					busy = false;
				},
				rm = (i: number) => {
					const o = M.find((q) => q.id === i);
					D.team = D.team.filter((q: any) => q !== i);
					M = M.filter((q) => q.id !== i);
					padSave();
					lay();
					read();
					say(`${o?.n || 'Pokémon'} left your team`);
				};
			act = () => (inTeam() ? rm(me.id) : add(me.id));
			A.onclick = (e: any) => {
				const b = e.target.closest('[data-rm],[data-add]');
				if (!b) return;
				if (b.dataset.rm) {
					rm(+b.dataset.rm);
					go.focus({ preventScroll: true });
				} else {
					add(+b.dataset.add);
					go.focus({ preventScroll: true });
				}
			};
			await Promise.all([
				nameList(),
				...D.team.map((i: any) => (i === me.id ? me : padInfo(i).catch(() => null)))
			]).then(([, ...L]) => {
				if (my !== seq) return;
				M = L.filter(Boolean);
				lay('all');
				read();
			});
		}
	};

	const small = () =>
			pad.offsetWidth < 940 && matchMedia('(max-width:940px) and (max-aspect-ratio:13/10)').matches,
		lamp = () => {
			document
				.querySelectorAll('.mini')
				.forEach((m: any) => m.classList.toggle('got', !!padHas(+m.dataset.sid)));
		};
	let api: any = null;
	const pickApp = async (n: any, first?: any) => {
		if (app === n && !first) return;
		halt();
		const z = seq;
		app = D.app = n;
		padSave();
		api = null;
		fx = null;
		draw = null;
		act = () => {};
		A.onclick = null;
		A.dataset.b && delete A.dataset.b;
		delete A.dataset.s;
		A.className = 'p9app ' + n;
		pad.dataset.app = n;
		$('.p9glass', dlg).scrollTop = 0;
		if (n !== 'catch') tint();
		dlg
			.querySelectorAll('button[data-app]')
			.forEach((b: any) => b.setAttribute('aria-pressed', b.dataset.app === n));
		if (!first && !still.matches)
			A.animate(
				[
					{ opacity: 0, transform: 'translateY(1.2em)' },
					{ opacity: 1, transform: 'none' }
				],
				{ duration: motion.pad.app, easing: motion.ease.out }
			);
		const p = apps[n]();
		size();
		const r = await p;
		if (z === seq) {
			api = r;
			size();
			requestAnimationFrame(() => z === seq && (size(), api?.size?.()));
		}
	};
	// ---- in and out: the pad is the corner button, grown
	const from = () => {
		const a = mini?.getBoundingClientRect(),
			b = pad.getBoundingClientRect(),
			s = a?.width ? a.width / b.width : 0.14;
		return a?.width && a.bottom > 0 && a.top < innerHeight
			? `translate(${a.left + a.width / 2 - b.left - b.width / 2}px,${a.top + a.height / 2 - b.top - b.height / 2}px) scale(${s})`
			: 'translate(0,12vh) scale(.8)';
	};
	const shut = () => {
			if (closing) return;
			closing = true;
			halt();
			if (still.matches) return dlg.close();
			dlg.classList.add('out');
			pad.style.pointerEvents = 'none';
			pad.getAnimations().forEach((a: any) => a.cancel());
			tilt.style.transform = '';
			const a = pad.animate(
				[
					{ transform: 'none', opacity: 1 },
					{ transform: from(), opacity: 0.9 }
				],
				{ duration: motion.pad.shut, easing: motion.ease.padShut, fill: 'forwards' }
			);
			a.onfinish = () => dlg.close();
			// in case the animation never reports back. a pad opened in the meantime is not this one's to close
			setTimeout(() => dlg.open && pad.isConnected && dlg.close(), 400);
		},
		leave = (h: string) => {
			away = closing = true;
			dlg.close();
			visitPath(h);
		},
		gone = () => {
			if (dlg.open) {
				away = closing = true;
				dlg.close();
			}
		};
	dlg.onclick = (e: any) => {
		if (e.target === dlg || e.target === pad) return shut();
		const b = e.target!.closest('button,a');
		if (!b) return;
		if (b.dataset.app) pickApp(b.dataset.app);
		else if (b === go) {
			if (go.getAttribute('aria-disabled') !== 'true') act();
		} else if (b.classList.contains('p9x')) shut();
		else if (b.tagName === 'A') {
			e.preventDefault();
			leave(b.getAttribute('href'));
		}
	};
	dlg.oncancel = (e) => {
		e.preventDefault();
		shut();
	};
	const key = (e: any) => {
			if (e.key === ' ' && app === 'catch' && !e.target.closest?.('button,a,input')) {
				e.preventDefault();
				if (!e.repeat) act();
			}
		},
		wheel = (e: any) => {
			const s = $('.p9glass', dlg);
			if (!s || s.scrollHeight <= s.clientHeight + 1 || !s.contains(e.target)) e.preventDefault();
		};
	dlg.addEventListener('keydown', key);
	dlg.addEventListener('wheel', wheel, { passive: false });
	// ---- a slight lean towards the pointer
	// the tilt is dropped for good on computers that can't draw it smoothly
	let tx = 0,
		ty = 0,
		cx = 0,
		cy = 0,
		tr = 0,
		pn = 0,
		pt = 0;
	const probe = (n: number) => {
		if (closing || padFlat || document.hidden) {
			pt = 0;
			return;
		}
		if (!pt) {
			pt = n;
			pn = 0;
		} else if (++pn && n - pt > 1200) {
			if ((pn / (n - pt)) * 1e3 < 42) {
				padFlat = true;
				cancelAnimationFrame(tr);
				tr = 0;
				tilt.style.transition = 'transform .3s';
				tilt.style.transform = 'none';
			}
			pt = 0;
			return;
		}
		requestAnimationFrame(probe);
	};
	const lean = () => {
			tr = 0;
			cx += (tx - cx) * 0.14;
			cy += (ty - cy) * 0.14;
			const d = Math.abs(tx - cx) + Math.abs(ty - cy);
			tilt.style.transform = `perspective(110em) rotateX(${(-cy * 2.2).toFixed(3)}deg) rotateY(${(cx * 2.8).toFixed(3)}deg)`;
			if (d > 0.004 && !closing) tr = requestAnimationFrame(lean);
		},
		move = (e: any) => {
			if (e.pointerType !== 'mouse' || still.matches || small() || closing || padFlat) return;
			if (!pt) requestAnimationFrame(probe);
			tx = clamp((e.clientX / innerWidth) * 2 - 1, -1, 1);
			ty = clamp((e.clientY / innerHeight) * 2 - 1, -1, 1);
			tr ||= requestAnimationFrame(lean);
		};
	dlg.addEventListener('pointermove', move);
	const resized = () => {
		size();
		api?.size?.();
	};
	addEventListener('resize', resized);
	moved.add(gone);
	dlg.onclose = () => {
		if (dlg.open) return;
		closing = true;
		halt();
		cancelAnimationFrame(raf);
		cancelAnimationFrame(tr);
		removeEventListener('resize', resized);
		moved.delete(gone);
		dlg.removeEventListener('pointermove', move);
		dlg.removeEventListener('keydown', key);
		dlg.removeEventListener('wheel', wheel);
		dlg.onclick = dlg.oncancel = dlg.onclose = null;
		dlg.classList.remove('out');
		dlg.innerHTML = '';
		if (mini) {
			mini.style.visibility = '';
			if (!away) mini.focus({ preventScroll: true });
		}
		lamp();
	};
	dlg.showModal();
	size();
	if (!still.matches) {
		const a = pad.animate([{ transform: from() }, { transform: 'none' }], {
			duration: motion.pad.open,
			easing: motion.ease.padOpen
		});
		pad.classList.add('boot');
		a.onfinish = () => pad.classList.add('up');
	} else pad.classList.add('up');
	if (mini) mini.style.visibility = 'hidden';
	go.focus({ preventScroll: true });
	await pickApp(D.app, true);
}
