// @ts-nocheck
import { S } from '#lib/api/art.ts';
import { get } from '#lib/api/poke.ts';
import { DX, TY } from '#lib/data/dx.ts';
import { GL, NEO, OWN } from '#lib/data/look.ts';
import { GEN, ODD } from '#lib/data/names.ts';
import { FLD } from '#lib/engine/field/atlas.ts';
import { EYE } from '#lib/engine/field/eye.ts';
import { rgb } from '#lib/engine/shared/color.ts';
import { hooks } from '#lib/hooks.ts';
import { hrefOf, swapPath, visit } from '#lib/nav.ts';
import { theme } from '#lib/theme.ts';
import { still } from '#lib/util/dom.ts';
import { cap, idOf, nice } from '#lib/util/text.ts';
import DEMO from '#lib/data/draw-demo.json';
import { motion } from '#lib/motion.ts';
let kept;

export const INK = [
	['Any color', ''],
	['Red', '#ff4d4d'],
	['Orange', '#ff9a3d'],
	['Yellow', '#ffdc3c'],
	['Green', '#4fd96a'],
	['Blue', '#4aa3ff'],
	['Purple', '#a36bff'],
	['Pink', '#ff86c3'],
	['Brown', '#b57a4a'],
	['Gray', '#7d8799'],
	['White', '#ffffff']
];

/** The field of all 1,025 Pokémon. `edge` gives the page margin in px, `failed` runs when the names cannot be loaded. */
export function search(root, { mode: k, edge: margin, failed }) {
	const $ = (q, r = root) => r.querySelector(q);
	const FD = FLD(),
		{ n, AC, at, have, born, hue, R } = FD,
		mem_ = (kept ??= { mode: '', q: '', ink: 0, strokes: null, form: 0, shown: false }),
		MODES = ['name', 'draw', 'sort'];
	let mode = MODES.includes(k) ? k : mem_.mode || 'name';
	const ic = {
			name: '<circle cx="10" cy="10" r="6.500"/><path d="M15 15l5.500 5.500"/>',
			draw: '<path d="M4 20l1.200-5L16.500 3.700a1.800 1.800 0 0 1 2.600 0l1.200 1.200a1.800 1.800 0 0 1 0 2.600L9 18.800z"/><path d="M14 6.200 17.800 10"/>',
			sort: '<path d="M4 20v-5M9.300 20V10M14.700 20v-7M20 20V4"/>'
		},
		svg = (d, c = '') =>
			`<svg class="${c}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
	root.innerHTML = `<section id="sx"><h1 class="sr">Search all 1,025 Pokémon</h1><canvas class="fd" aria-hidden="true"></canvas><div class="ws"><div class="wsi"></div><div class="lk"></div></div><div class="wt" aria-hidden="true"></div><div class="wb" aria-hidden="true" hidden><i></i><b></b></div>
 <div class="md" role="group" aria-label="Ways to search">${[
		['name', 'Type a name'],
		['draw', 'Draw it'],
		['sort', 'Rearrange']
 ]
		.map(([m, t]) => `<button data-m="${m}" aria-pressed="false">${svg(ic[m])}<span>${t}</span></button>`)
		.join('')}</div>
 <form class="sf" data-p="name" role="search"><input id="sq" type="search" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Name, number, type or color" placeholder="Name, number, type or color"><output aria-live="polite"></output></form>
 <div class="pd" data-p="draw"><canvas aria-label="Drawing pad. Draw a rough shape and the closest Pokémon appear beside it." role="img"></canvas><p aria-live="polite"></p></div>
 <div class="ik" data-p="draw"><div role="group" aria-label="Color">${INK.map(([t, c], i) => `<button data-c="${i}" aria-pressed="false" aria-label="${t}" title="${t}" ${c ? `style="--c:${c}"` : 'class="any"'}></button>`).join('')}</div><button data-a="undo">${svg('<path d="M9 5 4 10l5 5M4 10h10a5.500 5.500 0 0 1 0 11h-3"/>')}<span>Undo</span></button><button data-a="clear">${svg('<path d="M6 6l12 12M18 6 6 18"/>')}<span>Clear</span></button></div>
 <div class="gp form9" data-p="sort" role="group" aria-label="Arrange by">${['Color', 'Type', 'Region', 'Height', 'Speed and power', 'Number', 'All as one'].map((t) => `<button aria-pressed="false">${t}</button>`).join('')}</div>
 <div class="no" hidden><p></p><button>Draw it instead</button></div><div id="tip" aria-hidden="true"></div></section>`;
	const sx = $('#sx'),
		cv = $('.fd'),
		x = cv.getContext('2d', { alpha: false }),
		lk = $('.lk'),
		sq = $('#sq'),
		out = $('.sf output'),
		pad = $('.pd'),
		pc = $('.pd canvas'),
		pg = pc.getContext('2d'),
		say = $('.pd p'),
		gp = $('.gp'),
		tip = $('#tip'),
		no = $('.no'),
		ws = $('.ws'),
		wsi = $('.wsi'),
		wt = $('.wt'),
		wb = $('.wb');
	const f32 = () => new Float32Array(n),
		X = f32(),
		Y = f32(),
		Z = f32(),
		A = f32().fill(1),
		VX = f32(),
		VY = f32(),
		VZ = f32(),
		X0 = f32(),
		Y0 = f32(),
		Z0 = f32(),
		A0 = f32(),
		X1 = f32(),
		Y1 = f32(),
		Z1 = f32(),
		A1 = f32().fill(1),
		D = f32(),
		lit = f32(),
		FL = new Int8Array(n).fill(1),
		VW = new Uint8Array(n),
		OR = Int16Array.from({ length: n }, (_, i) => i),
		all = [...OR];
	let rgbs = '#b8f7ff',
		ST = mem_.strokes || [],
		cur = null,
		PW = 0,
		PH = 0,
		pk = 1,
		base = null,
		W = 0,
		H = 0,
		k0 = 1,
		q = 1,
		raf = 0,
		dead = false,
		need = true,
		moving = false,
		twe = false,
		t0 = -1e9,
		last = 0,
		names = null,
		slugs = [],
		two = new Uint8Array(n),
		labs = [],
		lab0 = 0,
		top_ = new Set(),
		mx = -1,
		my = -1,
		hot = -1,
		peek = -1,
		mask = null,
		lh = 20,
		slowf = 0,
		walled = false,
		HD = [],
		burst = false,
		fd = 1400,
		SY = 0,
		SH = 0,
		secs = [],
		pre_ = -1;
	const YS = f32(),
		GI = f32(),
		touch_ = matchMedia('(hover:none) and (pointer:coarse)');
	const kick = () => {
		need = true;
		if (!raf && !dead) raf = requestAnimationFrame(draw);
	};
	FD.fresh = kick;
	// ---- the room: a dark floor lit by the current neon, painted once per colour
	let bg = null,
		bg0 = null,
		bgt = 0,
		neon = '',
		old = null,
		rm = null,
		nat = null,
		ask_ = false;
	const tint = (c) => {
			const key = c[0];
			if (key === neon && bg) return;
			old = neon ? mix3(performance.now()) : null;
			neon = key;
			theme(c[0], c[1]);
			rgbs = c[1];
			if (base && PW) bake();
			room();
		},
		room = () => {
			if (!W) return;
			if (nat?.ready) {
				bg0 = null;
				bgt = performance.now();
				kick();
				return;
			}
			const s = document.createElement('canvas'),
				w = (s.width = Math.ceil((W * k0) / 3)),
				h = (s.height = Math.ceil((H * k0) / 3)),
				g = s.getContext('2d'),
				m = g.createImageData(w, h),
				c = rgb(neon),
				v = [3, 6, 15];
			if (!rm || rm.w !== w || rm.h !== h) {
				rm = { w, h, m: new Uint16Array(w * h) };
				for (let y = 0, o = 0; y < h; y++)
					for (let u = 0; u < w; u++) {
						const d = Math.hypot((u / w - 0.5) / 0.78, (y / h - 1.14) / 0.86),
							a = Math.max(0, 1 - d),
							j = ((52.9829189 * ((u * 0.06711056 + y * 0.00583715) % 1)) % 1) - 0.5;
						rm.m[o++] = Math.max(0, Math.min(1023, a * a * (3 - 2 * a) * 1023 + j * 10));
					}
			}
			const lu = new Uint32Array(1024),
				px = new Uint32Array(m.data.buffer);
			for (let i = 0; i < 1024; i++) {
				const e = (i / 1023) * 0.4;
				lu[i] =
					(v[0] + (c[0] - v[0]) * e + 0.5) |
					0 |
					(((v[1] + (c[1] - v[1]) * e + 0.5) | 0) << 8) |
					(((v[2] + (c[2] - v[2]) * e + 0.5) | 0) << 16) |
					(255 << 24);
			}
			for (let i = 0; i < px.length; i++) px[i] = lu[rm.m[i]];
			g.putImageData(m, 0, 0);
			const f = document.createElement('canvas');
			f.width = Math.round(W * k0);
			f.height = Math.round(H * k0);
			const z = f.getContext('2d', { alpha: false });
			z.imageSmoothingQuality = 'high';
			z.drawImage(s, 0, 0, f.width, f.height);
			bg0 = bg && !still.matches && bg.width === f.width ? bg : null;
			bg = f;
			bgt = performance.now();
			kick();
		};
	const el_ = () => performance.now() - lab0;
	const mix3 = (t) => {
		const c = rgb(neon);
		if (!old) return c;
		const f = Math.min(1, (t - bgt) / motion.search.ground);
		return f >= 1 ? c : old.map((v, i) => Math.round((v + (c[i] - v) * f) / 6) * 6);
	};
	const DEF = ['#39adff', '#b8f7ff'],
		hueOf = (i) => OWN[i + 1] || NEO[TY[DX.t[i]]];
	// ---- where things go
	const rc = (e) => {
			const a = e.getBoundingClientRect(),
				b = sx.getBoundingClientRect();
			return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height };
		},
		small = () => W < 760,
		wl = () => small() || touch_.matches,
		edge = () => (rc($('.md')).x && parseFloat(getComputedStyle(sx).getPropertyValue('--e'))) || 24;
	let E_ = 24;
	const floorH = () => (small() ? H * 0.07 : H * 0.115);
	const grid = (L, a, z = 1.04) => {
		const m = L.length;
		let c = Math.max(1, Math.ceil(Math.sqrt((m * a.w) / a.h)));
		while (Math.ceil(m / c) * (a.w / c) > a.h) c++;
		const s = a.w / c,
			rows = Math.ceil(m / c),
			y0 = a.y + (a.h - rows * s) / 2;
		L.forEach((i, j) => {
			X1[i] = a.x + ((j % c) + 0.5) * s;
			Y1[i] = y0 + (Math.floor(j / c) + 0.5) * s;
			Z1[i] = s * z;
			A1[i] = 1;
		});
	};
	const floor = () => {
		const h = floorH();
		grid(all, { x: 0, y: H - h - E_ * 0.3, w: W, h }, 1.12);
		A1.fill(0.42);
	};
	// results: rows centred, as large as the space allows, room under each for its name
	const rows = (L, a, cap, named = true) => {
		const m = L.length;
		let b = 0,
			c = 1,
			lb = 0;
		for (let j = 1; j <= m; j++) {
			const r = Math.ceil(m / j);
			for (const l of [lh, 0]) {
				const s = Math.min(a.w / j, a.h / r - l, cap);
				if (l ? s >= lh * 4.2 : s < lh * 4.2 || !named)
					if (s > b + 0.01) {
						b = s;
						c = j;
						lb = l;
					}
			}
		}
		const r = Math.ceil(m / c),
			st = b + lb,
			y0 = a.y + Math.max(0, (a.h - r * st) * 0.42);
		L.forEach((i, j) => {
			const w = Math.floor(j / c),
				inrow = w === r - 1 ? m - w * c : c;
			X1[i] = a.x + a.w / 2 + ((j % c) - (inrow - 1) / 2) * Math.min(a.w / c, b * 1.16);
			Y1[i] = y0 + w * st + b / 2;
			Z1[i] = b * 0.93;
			A1[i] = 1;
		});
		return lb > 0;
	};
	const cols = (G, a) => {
		const g = G.length,
			gap = (a.w / g) * 0.12,
			w = a.w / g - gap,
			mxn = Math.max(...G.map((z) => z.L.length));
		let c = 1;
		while (Math.ceil(mxn / c) * (w / c) > a.h - 34) c++;
		const s = w / c;
		labs = [];
		G.forEach((z, j) => {
			const u = a.x + j * (w + gap) + gap / 2;
			z.L.forEach((i, m) => {
				X1[i] = u + ((m % c) + 0.5) * s;
				Y1[i] = a.y + a.h - 34 - (Math.floor(m / c) + 0.5) * s;
				Z1[i] = s * 1.08;
				A1[i] = 1;
			});
			labs.push({ t: z.t, s: z.s, c: z.c, x: u + w / 2, y: a.y + a.h - 6, w });
		});
	};
	const go = (tw) => {
		let s = 0;
		const T = [],
			fl = [];
		for (let i = 0; i < n; i++) (top_.has?.(i) ? T : fl).push(i);
		if (tw && !still.matches) {
			X0.set(X);
			Y0.set(Y);
			Z0.set(Z);
			A0.set(A);
			VX.fill(0);
			VY.fill(0);
			VZ.fill(0);
			twe = true;
			t0 = performance.now();
			const into = HD.length,
				out_ = burst;
			fd = into ? motion.search.gather : out_ ? motion.search.part : motion.search.fly;
			for (let i = 0; i < n; i++)
				D[i] =
					into || out_
						? GI[i] * 0.35 + R(i + 3) * 0.2
						: (labs.length > 4 ? (X1[i] / W) * 0.5 : R(i + 3) * 0.5) + R(i) * 0.15;
		} else {
			twe = false;
			if (still.matches) {
				X.set(X1);
				Y.set(Y1);
				Z.set(Z1);
				A.set(A1);
			}
		}
		burst = false;
		lab0 = performance.now();
		moving = true;
		last = 0;
		kick();
	};
	// draw order: the crowd first, then results from last to best
	const order = (L) => {
		const s = new Set(L);
		top_ = s;
		let o = 0;
		for (let i = 0; i < n; i++) if (!s.has(i)) OR[o++] = i;
		for (let j = L.length - 1; j >= 0; j--) OR[o++] = L[j];
	};
	const links = (L, on) => {
		const want = on ? L : [],
			by = new Map([...lk.children].map((a) => [+a.dataset.i, a]));
		want.forEach((i, j) => {
			let a = by.get(i);
			if (!a) {
				a = document.createElement('a');
				a.dataset.i = i;
				a.href = hrefOf(i + 1);
				a.setAttribute('aria-label', names?.[i] || 'No. ' + (i + 1));
			}
			by.delete(i);
			const z = Z1[i] * 1.04;
			Object.assign(a.style, {
				left: X1[i] - z / 2 + 'px',
				top: Y1[i] - z / 2 + 'px',
				width: z + 'px',
				height: z + lh + 'px'
			});
			if (lk.children[j] !== a) lk.insertBefore(a, lk.children[j] || null);
		});
		by.forEach((a) => a.remove());
	};
	// ---- on phones the field is taller than the screen: finger sized, scrolled by the browser itself, with the canvas following
	const tallTo = (h, top) => {
			walled = !!h;
			{
				const y = ws.getBoundingClientRect().top;
				HD.forEach((q) => (q.sy = q.b.getBoundingClientRect().top - y));
			}
			if (!h) heads([]);
			const on = h > H + 2,
				nx = on ? h : 0;
			if (!on && !SH && !SY) {
				wt.hidden = wb.hidden = true;
				return;
			}
			if (SY) {
				for (let i = 0; i < n; i++) Y[i] -= SY;
				SY = 0;
			}
			SH = nx;
			wsi.style.height = on ? h + 'px' : '0';
			sx.classList.toggle('tall', on);
			ws.scrollTop = 0;
			wt.hidden = wb.hidden = !on;
			if (on) {
				wt.style.height = top + 16 + 'px';
				wb.style.top = top + 6 + 'px';
				thumb();
			}
		},
		thumb = () => {
			const t = wb.clientHeight - 52;
			wb.firstChild.style.transform = `translateY(${SH > H ? (SY / (SH - H)) * t : 0}px)`;
		},
		// group headers are real buttons. they stay pinned while their group is on screen, so it can be closed from anywhere inside it
		HH = 54,
		opened = () => ((mem_.open ??= {})[mem_.form] ??= new Set()),
		paintH = (h) => {
			const g = h.pv.getContext('2d'),
				{ a, c } = at[0];
			g.clearRect(0, 0, h.pv.width, h.pv.height);
			g.imageSmoothingQuality = 'high';
			h.L.slice(0, h.k).forEach(
				(i, j) => have[i] && g.drawImage(a, (i % AC) * c, Math.floor(i / AC) * c, c, c, j * 80, 0, 80, 80)
			);
		},
		// a group's Pokémon fly into its header, which fills with light as they land. on the way out the header wipes off and they burst from where it was
		WIPE = [
			'polygon(0 0,0 0,-30px 100%,-30px 100%)',
			'polygon(0 0,calc(100% + 30px) 0,100% 100%,-30px 100%)',
			'polygon(calc(100% + 30px) 0,calc(100% + 30px) 0,100% 100%,100% 100%)'
		],
		slot = (j) => Math.min(j, 12) / 12,
		heads = (G) => {
			const by = new Map(HD.map((h) => [h.key, h]));
			HD = G.map((g) => {
				const key = mem_.form + g.t;
				let h = by.get(key);
				by.delete(key);
				const born_ = !h;
				if (!h) {
					const el = document.createElement('div');
					el.className = 'gh';
					el.innerHTML = `<button>${g.s ? `<svg viewBox="0 0 24 24" aria-hidden="true" style="color:${g.c}"><path fill="currentColor" fill-rule="evenodd" d="${GL[g.s]}"/></svg>` : ''}<span>${g.t}</span><small>${g.L.length}</small><canvas height="80" aria-hidden="true"></canvas><svg class="cv" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9.500l6 6 6-6"/></svg></button>`;
					h = { key, t: g.t, el, b: el.firstChild, pv: el.querySelector('canvas') };
					h.b.onclick = () => flip_(h);
					ws.append(el);
				}
				Object.assign(h, {
					L: g.L,
					y0: h.y,
					y: g.y,
					h: g.h,
					open: g.open,
					k: Math.min(10, Math.max(2, Math.floor((W - 264) / 40)))
				});
				if (h.pv.width !== h.k * 80) {
					h.pv.width = h.k * 80;
					h.pv.style.width = h.k * 40 + 'px';
				}
				paintH(h);
				Object.assign(h.el.style, { top: g.y + 'px', height: g.h + 'px' });
				h.b.style.top = g.top + 'px';
				h.b.setAttribute('aria-expanded', g.open);
				if (born_ && !still.matches) {
					const d = motion.search.gather * (slot(g.j) * 0.35 + 0.92);
					h.b.animate([{ clipPath: WIPE[0] }, { clipPath: WIPE[1] }], {
						duration: motion.search.groupIn,
						delay: d,
						easing: motion.ease.out,
						fill: 'backwards'
					});
					h.b.animate(
						[
							{ backgroundColor: 'var(--neon-soft)' },
							{ backgroundColor: 'var(--neon-soft)', offset: 0.3 },
							{}
						],
						{ duration: motion.search.groupGlow, delay: d, easing: 'ease-out', fill: 'backwards' }
					);
				}
				return h;
			});
			let gone = 0;
			by.forEach((h) => {
				burst = true;
				if (
					still.matches ||
					h.sy === undefined ||
					h.sy > H ||
					h.sy < -HH ||
					h.b.getAnimations().some((a) => a.currentTime < a.effect.getTiming().delay)
				) {
					h.el.remove();
					return;
				}
				Object.assign(h.el.style, { top: h.sy + 'px', height: HH + 'px', pointerEvents: 'none' });
				h.b.style.pointerEvents = 'none';
				h.b.style.top = 0;
				h.b.getAnimations().forEach((a) => a.cancel());
				sx.insertBefore(h.el, wt);
				h.el.classList.add('out');
				h.b
					.animate([{ clipPath: WIPE[1] }, { clipPath: WIPE[2] }], {
						duration: motion.search.groupOut,
						delay: gone++ * 22,
						easing: motion.ease.in,
						fill: 'both'
					})
					.finished.then(
						() => h.el.remove(),
						() => h.el.remove()
					);
			});
		},
		flip_ = (h) => {
			const o = opened(),
				y = h.b.getBoundingClientRect().top - ws.getBoundingClientRect().top,
				s0 = SY;
			o.has(h.t) ? o.delete(h.t) : o.add(h.t);
			bySort(false, () => {
				const n_ = Math.max(0, Math.min(SH - H, h.y - (h.open ? Math.min(y, H * 0.42) : y)));
				if (SH && n_) {
					ws.scrollTop = n_;
					SY = n_;
					for (let i = 0; i < n; i++) Y[i] += n_;
					thumb();
				}
			});
			mem_.sy = SY;
			if (!still.matches)
				for (const q of HD) {
					const d = q.y0 - s0 - (q.y - SY);
					if (Math.abs(d) > 1)
						q.el.animate(
							[{ transform: `translateY(${Math.max(-H, Math.min(H, d))}px)` }, { transform: 'none' }],
							{ duration: motion.search.groupMove, easing: motion.ease.out }
						);
				}
		},
		wall = (G, top, c = W < 350 ? 4 : Math.max(5, Math.round(W / 104))) => {
			const s = (W - 34) / c,
				hs = [],
				k = Math.min(10, Math.max(2, Math.floor((W - 264) / 40)));
			let y = top + 10;
			labs = [];
			secs = [];
			for (const g of G) {
				const op = !g.t || opened().has(g.t),
					y0 = y;
				if (g.t) {
					secs.push([y, g.t]);
					y += HH + (op ? 8 : 0);
				}
				g.L.forEach((i, j) => {
					if (g.t) GI[i] = slot(hs.length);
					if (op) {
						X1[i] = 12 + ((j % c) + 0.5) * s;
						Y1[i] = y + (Math.floor(j / c) + 0.5) * s;
						Z1[i] = s * 0.94;
						A1[i] = 1;
					} else {
						X1[i] = W - 76 - (k - (j % k) - 0.5) * 40;
						Y1[i] = y0 + HH / 2;
						Z1[i] = 30;
						A1[i] = 0;
					}
				});
				if (op) y += Math.ceil(g.L.length / c) * s + (g.t ? 10 : 0);
				if (g.t) hs.push({ ...g, j: hs.length, y: y0, h: y - y0, top: top + 4, open: op });
				if (g.t) y += 8;
			}
			tallTo(y + 34, top);
			heads(hs);
			wt.classList.toggle('full', !!hs.length);
			if (hs.length) wt.style.height = top + 4 + 'px';
		},
		many = (L, top) => {
			heads([]);
			const c = Math.max(3, Math.round(W / 170)),
				s = (W - 34) / c,
				st = s * 0.86 + lh;
			A1.fill(0);
			secs = [];
			L.forEach((i, j) => {
				X1[i] = 12 + ((j % c) + 0.5) * s;
				Y1[i] = top + 12 + Math.floor(j / c) * st + s * 0.43;
				Z1[i] = s * 0.8;
				A1[i] = 1;
			});
			tallTo(top + 12 + Math.ceil(L.length / c) * st + 30, top);
			return true;
		};
	ws.onscroll = () => {
		if (!SH) return;
		SY = Math.max(0, Math.min(SH - H, ws.scrollTop));
		mem_.sy = SY;
		thumb();
		kick();
	};
	{
		const say_ = () => {
			let t = '';
			if (secs.length) {
				for (const [a, q] of secs) if (a <= SY + wt.clientHeight + 60) t = q;
			} else {
				let m = 1e9,
					k_ = -1;
				for (let i = 0; i < n; i++)
					if (A1[i] > 0.5) {
						const d = Math.abs(Y1[i] - SY - H * 0.45) + X1[i] * 0.01;
						if (d < m) {
							m = d;
							k_ = i;
						}
					}
				if (k_ >= 0) t = mode === 'sort' && mem_.form === 0 ? '' : 'No. ' + (k_ + 1);
			}
			wb.lastChild.textContent = t;
			wb.lastChild.style.display = t ? '' : 'none';
		};
		let g = null;
		wb.onpointerdown = (e) => {
			g = e.pointerId;
			wb.setPointerCapture(g);
			wb.classList.add('on');
			wb.onpointermove(e);
			e.preventDefault();
		};
		wb.onpointermove = (e) => {
			if (e.pointerId !== g) return;
			const b = wb.getBoundingClientRect();
			ws.scrollTop = Math.min(1, Math.max(0, (e.clientY - b.top - 26) / (b.height - 52))) * (SH - H);
			SY = Math.max(0, Math.min(SH - H, ws.scrollTop));
			thumb();
			say_();
			kick();
		};
		wb.onpointerup = wb.onpointercancel = () => {
			g = null;
			wb.classList.remove('on');
		};
	}
	let named = false,
		best = -1;
	// ---- type a name
	const words = (() => {
		const o = {};
		TY.forEach((t, i) => t && (o[t] = (j) => DX.t[j] === i || two[j] === i));
		GEN.forEach((g) => (o[g[0].toLowerCase()] = (j) => j + 1 >= g[1] && j + 1 <= g[2]));
		const c = (a, b) => (j) => hue[j] < 24 && (a < b ? hue[j] >= a && hue[j] < b : hue[j] >= a || hue[j] < b);
		Object.assign(o, {
			red: c(23, 1),
			orange: c(1, 2.8),
			yellow: c(2.8, 4.4),
			green: c(4.4, 11),
			blue: c(11, 17),
			purple: c(17, 20),
			pink: c(20, 23)
		});
		const g = (a, b) => (j) => hue[j] >= 24 + a && hue[j] < 24 + b;
		o.black = g(0, 0.42);
		o.grey = o.gray = g(0.42, 0.72);
		o.white = g(0.72, 1.01);
		return o;
	})();
	const near = (a, b) => {
		let p = Array.from({ length: b.length + 1 }, (_, i) => i),
			pp = null,
			m = 9;
		for (let i = 1; i <= a.length; i++) {
			const c = [i];
			for (let j = 1; j <= b.length; j++) {
				c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1]));
				if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
					c[j] = Math.min(c[j], pp[j - 2] + 1);
			}
			pp = p;
			p = c;
		}
		for (let j = Math.max(1, a.length - 1); j <= Math.min(b.length, a.length + 1); j++)
			m = Math.min(m, p[j] + (j < b.length && j < a.length ? 0.2 : 0));
		return Math.min(m, p[b.length]);
	};
	const find = (v) => {
		v = v
			.toLowerCase()
			.trim()
			.normalize('NFD')
			.replace(/[\u0300-\u036f’'.]/g, '');
		if (!v) return null;
		if (/^#?\d+$/.test(v)) {
			const d = String(+v.replace('#', ''));
			return all.filter((i) => String(i + 1).startsWith(d));
		}
		if (!names) return [];
		const s = v.replace(/[ :]+/g, '-'),
			tk = v.split(/\s+/),
			hit = [];
		slugs.forEach((m, i) => {
			const p = m === s ? 0 : m.startsWith(s) ? 1 : m.includes('-' + s) ? 2 : m.includes(s) ? 3 : 9;
			if (p < 9) hit.push([p, i]);
		});
		if (hit.length && !words[v]) return hit.sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((h) => h[1]);
		if (tk.every((t) => words[t] || slugs.some((m) => m.includes(t))) && tk.some((t) => words[t]))
			return all.filter((i) => tk.every((t) => (words[t] ? words[t](i) : slugs[i].includes(t))));
		const w = Object.keys(words).filter((o) => v.length > 2 && o.startsWith(v));
		if (w.length) return all.filter((i) => w.some((o) => words[o](i)));
		const lim = s.length < 4 ? 0 : s.length < 7 ? 1.3 : 2.3;
		return all
			.map((i) => [near(s, slugs[i]), i])
			.filter((a) => a[0] <= lim)
			.sort((a, b) => a[0] - b[0] || a[1] - b[1])
			.slice(0, 8)
			.map((a) => a[1]);
	};
	const under = (e) => {
			const r = rc(e);
			return r.y + r.h;
		},
		area = (y0, b) => ({ x: E_, y: y0, w: W - E_ * 2, h: H - b - y0 });
	const byName = (tw) => {
		labs = [];
		FL.fill(1);
		VW.fill(0);
		const v = (mem_.q = sq.value),
			L = find(v),
			y = under($('.sf')) + E_ * 0.5;
		no.hidden = !(L && !L.length && names);
		out.textContent = L && L.length ? L.length.toLocaleString('en-US') : '';
		out.setAttribute('aria-label', L ? L.length + ' Pokémon found' : '');
		if (!L) {
			named = false;
			best = -1;
			order([]);
			if (wl()) wall([{ L: all }], under($('.sf')));
			else {
				tallTo(0);
				grid(all, area(y, E_ * 0.6));
			}
			links([], false);
			tint(DEF);
		} else {
			floor();
			best = L.length ? L[0] : -1;
			if (L.length) {
				named = rows(L, area(y, floorH() + E_ * 0.9), H * 0.42);
				if (wl() && Z1[L[0]] < (small() ? 92 : 120) && L.length > 4) named = many(L, under($('.sf')));
				else tallTo(0);
			} else {
				tallTo(0);
				named = false;
				$('p', no).textContent = `No Pokémon matches “${v.trim()}”.`;
			}
			order(L);
			links(L, named);
			if (L.length) tint(hueOf(L[0]));
		}
		go(tw);
	};
	sq.oninput = () => byName(false);
	$('.sf').onsubmit = (e) => {
		e.preventDefault();
		if (best >= 0) visit(best + 1);
	};
	$('button', no).onclick = () => set('draw');
	// ---- draw it
	let ink = mem_.ink,
		res = mem_.res || null,
		demo = 0,
		asked = 0,
		ptm = 0,
		praf = 0;
	const inkc = (c) => (c < 0 ? rgbs : INK[c + 1][1]);
	// points are kept relative to the pad's height, so a drawing survives a resize
	const line = (g, s) => {
		const p = s.p,
			m = p.length;
		if (m < 2) return;
		const P = new Path2D(),
			a = (i) => p[i] * PH;
		P.moveTo(a(0), a(1));
		if (m <= 4) P.lineTo(a(m - 2) + 0.01, a(m - 1));
		else {
			for (let i = 2; i < m - 2; i += 2)
				P.quadraticCurveTo(a(i), a(i + 1), (a(i) + a(i + 2)) / 2, (a(i + 1) + a(i + 3)) / 2);
			P.lineTo(a(m - 2), a(m - 1));
		}
		const w = Math.max(3.5, PH * 0.0085);
		g.lineCap = g.lineJoin = 'round';
		g.strokeStyle = inkc(s.c);
		for (const [o, z] of [
			[0.07, 7],
			[0.13, 3.8],
			[0.24, 2.1],
			[1, 1]
		]) {
			g.globalAlpha = o;
			g.lineWidth = w * z;
			g.stroke(P);
		}
		g.globalAlpha = 1;
	};
	const bake = () => {
			base.width = pc.width;
			base.height = pc.height;
			const g = base.getContext('2d');
			g.setTransform(pk, 0, 0, pk, 0, 0);
			ST.forEach((s) => line(g, s));
			pd();
		},
		pd = () => {
			if (!praf)
				praf = requestAnimationFrame(() => {
					praf = 0;
					if (dead || !PW) return;
					pg.setTransform(1, 0, 0, 1, 0, 0);
					pg.clearRect(0, 0, pc.width, pc.height);
					// pointing at a result lays its artwork under the drawing
					const h = peek >= 0 && FD.art(peek, VW[peek]);
					if (h && ST.length) {
						let a = 9,
							b = 9,
							c = 0,
							d = 0;
						ST.forEach((s) =>
							s.p.forEach((v, i) => {
								if (i % 2) {
									b = Math.min(b, v);
									d = Math.max(d, v);
								} else {
									a = Math.min(a, v);
									c = Math.max(c, v);
								}
							})
						);
						const z = Math.min((c - a) / h.w, (d - b) / h.h) * 1.12 * PH * pk;
						pg.save();
						pg.translate(((a + c) / 2) * PH * pk, ((b + d) / 2) * PH * pk);
						pg.scale(FL[peek], 1);
						pg.globalAlpha = 0.5;
						pg.drawImage(h.c, -z / 2, -z / 2, z, z);
						pg.restore();
					}
					pg.drawImage(base, 0, 0);
					if (cur) {
						pg.setTransform(pk, 0, 0, pk, 0, 0);
						line(pg, cur);
					}
				});
		};
	const psize = () => {
		const w = pad.clientWidth,
			h = pad.clientHeight;
		if (!w || (w === PW && h === PH)) return;
		PW = w;
		PH = h;
		pk = Math.min(2, devicePixelRatio || 1);
		pc.width = Math.round(w * pk);
		pc.height = Math.round(h * pk);
		base ??= document.createElement('canvas');
		bake();
	};
	const ask = () => {
		asked = performance.now();
		const s = cur ? [...ST, cur] : ST;
		if (!s.length) {
			res = null;
			byDraw();
			return;
		}
		EYE(
			s.map((z) => ({ p: z.p.map((v) => v * 100), c: z.c })),
			(r) => {
				if (dead || mode !== 'draw') return;
				if (!ST.length && !cur) return;
				res = r && r.slice(0, small() ? 7 : 13);
				mem_.res = res;
				byDraw();
			}
		);
	};
	const byDraw = (tw) => {
		labs = [];
		no.hidden = true;
		out.textContent = '';
		FL.fill(1);
		tallTo(0);
		floor();
		if (!res) {
			named = false;
			best = -1;
			order([]);
			links([], false);
			go(tw);
			return;
		}
		const L = res.map((r) => r.id - 1);
		res.forEach((r) => {
			FL[r.id - 1] = r.flip ? -1 : 1;
			VW[r.id - 1] = r.view;
		});
		best = L[0];
		const p = rc(pad),
			ib = under($('.ik'));
		let a = small()
			? { x: E_ * 0.5, y: ib + 6, w: W - E_, h: H - floorH() - E_ * 0.6 - ib - 6 }
			: { x: p.x + p.w + E_ * 0.6, y: p.y, w: W - E_ - (p.x + p.w + E_ * 0.6), h: ib - p.y };
		// closest first and largest, the rest beside it in order
		if (small()) {
			named = rows(L.slice(0, Math.floor(a.w / Math.max(74, a.h / 2.6)) * 2), a, H * 0.3);
			const m = Math.floor(a.w / Math.max(74, a.h / 2.6)) * 2;
			L.length = Math.min(L.length, m);
			res = res.slice(0, m);
		} else {
			const bs = Math.min(a.h - lh * 2.4, a.w * 0.42),
				rest = L.slice(1);
			X1[best] = a.x + bs / 2;
			Y1[best] = a.y + (a.h - lh * 2.4) / 2;
			Z1[best] = bs * 0.96;
			A1[best] = 1;
			const g = { x: a.x + bs + E_ * 0.4, y: a.y, w: a.w - bs - E_ * 0.4, h: a.h };
			let c = 1,
				b = 0;
			for (let j = 2; j <= 6; j++) {
				const r = Math.ceil(12 / j),
					s = Math.min(g.w / j, g.h / r - lh);
				if (s > b) {
					b = s;
					c = j;
				}
			}
			const r = Math.ceil(12 / c),
				sw = g.w / c,
				sh = g.h / r;
			rest.forEach((i, j) => {
				X1[i] = g.x + ((j % c) + 0.5) * sw;
				Y1[i] = g.y + Math.floor(j / c) * sh + (sh - lh) / 2;
				Z1[i] = Math.min(sw, sh - lh) * 0.92;
				A1[i] = 1;
			});
			named = b > 50;
		}
		order(L);
		links(L, true);
		if (!cur) tint(hueOf(best));
		go(tw);
	};
	const bt = () => {
		document
			.querySelectorAll('.ik [data-c]')
			.forEach((b) => b.setAttribute('aria-pressed', +b.dataset.c === ink));
		root.querySelectorAll('.ik [data-a]').forEach((b) => (b.disabled = !ST.length || !!demo));
	};
	const own = () => {
		if (!demo) return false;
		clearInterval(ptm);
		demo = 0;
		ST = [];
		cur = null;
		res = null;
		say.textContent = '';
		mem_.shown = true;
		bake();
		return true;
	};
	const at_ = (e) => {
		const r = pc.getBoundingClientRect();
		return [
			Math.min(PW / PH, Math.max(0, (e.clientX - r.left) / PH)),
			Math.min(1, Math.max(0, (e.clientY - r.top) / PH))
		];
	};
	pc.onpointerdown = (e) => {
		if (e.button || (cur && !demo)) return;
		own();
		say.textContent = '';
		pc.setPointerCapture(e.pointerId);
		cur = { p: at_(e), c: ink - 1, id: e.pointerId };
		asked = performance.now();
		pd();
		e.preventDefault();
	};
	pc.onpointermove = (e) => {
		if (!cur || cur.id !== e.pointerId) return;
		for (const v of e.getCoalescedEvents?.() || [e]) {
			const [a, b] = at_(v),
				m = cur.p.length;
			if (Math.hypot(a - cur.p[m - 2], b - cur.p[m - 1]) > 0.004) cur.p.push(a, b);
		}
		pd();
		if (!nat && q === 1 && performance.now() - asked > 260 && cur.p.length > 24) ask();
	};
	const lift_ = (e) => {
		if (!cur || cur.id !== e.pointerId) return;
		const s = cur;
		cur = null;
		if (s.p.length > 4) ST.push({ p: s.p, c: s.c });
		keep();
		bake();
		ask();
		bt();
		if (!ST.length) idle();
	};
	pc.onpointerup = lift_;
	pc.onpointercancel = lift_;
	const keep = () => {
			mem_.strokes = ST.length ? ST : null;
			mem_.ink = ink;
		},
		idle = () => {
			say.textContent = 'Draw a rough shape';
		};
	const act = {
		undo() {
			ST.pop();
			keep();
			bake();
			ask();
			bt();
			if (!ST.length) idle();
		},
		clear() {
			ST = [];
			keep();
			bake();
			ask();
			bt();
			idle();
		}
	};
	$('.ik').onclick = (e) => {
		const b = e.target.closest('button');
		if (!b) return;
		if (b.dataset.c) {
			ink = +b.dataset.c;
			mem_.ink = ink;
			if (demo) {
				own();
				idle();
				byDraw();
			}
			bt();
		} else act[b.dataset.a]();
	};
	// the first visit shows how: a shape draws itself and the field answers
	const show = () => {
		const d = structuredClone(DEMO);
		demo = 1;
		ST = [];
		say.textContent = 'Draw a rough shape';
		bt();
		let a = 1e9,
			b = 1e9,
			c = 0,
			e = 0;
		d.forEach((s) =>
			s.p.forEach((v, i) => {
				if (i % 2) {
					b = Math.min(b, v);
					e = Math.max(e, v);
				} else {
					a = Math.min(a, v);
					c = Math.max(c, v);
				}
			})
		);
		const z = Math.min(0.62 / (e - b), (0.7 * PW) / PH / (c - a)),
			ox = PW / PH / 2 - ((a + c) / 2) * z,
			oy = 0.54 - ((b + e) / 2) * z,
			Q = d.map((s) => ({ c: s.c ?? -1, p: s.p.map((v, i) => v * z + (i % 2 ? oy : ox)) })),
			end = () => {
				clearInterval(ptm);
				ptm = 0;
				cur = null;
				say.textContent = 'Your turn, draw here';
				mem_.shown = true;
				bake();
				ask();
			};
		if (still.matches) {
			ST = Q;
			end();
			return;
		}
		let i = 0,
			j = 2,
			w = 26;
		ptm = setInterval(() => {
			if (dead || mode !== 'draw') return clearInterval(ptm);
			if (w > 0) {
				w--;
				return;
			}
			const s = Q[i];
			if (!s) return end();
			j = Math.min(s.p.length, j + 2);
			cur = { p: s.p.slice(0, j), c: s.c };
			pd();
			if (j >= s.p.length) {
				ST.push(s);
				cur = null;
				bake();
				ask();
				i++;
				j = 2;
				w = 11;
			}
		}, 24);
	};
	// ---- rearrange
	const outlineOf = async () => {
		const h = [6, 94, 150, 384, 448, 25, 149][Math.floor(Math.random() * 7)];
		try {
			const m = new Image();
			m.crossOrigin = 'anonymous';
			m.src = S + 'other/home/' + h + '.png';
			await m.decode();
			const c = document.createElement('canvas');
			c.width = c.height = 256;
			const g = c.getContext('2d');
			g.drawImage(m, 0, 0, 256, 256);
			const d = g.getImageData(0, 0, 256, 256).data,
				a = new Uint8Array(65536);
			let b = [256, 256, 0, 0],
				s = 0;
			for (let i = 0; i < 65536; i++)
				if (d[i * 4 + 3] > 110) {
					a[i] = 1;
					s++;
					const u = i % 256,
						v = i >> 8;
					b = [Math.min(b[0], u), Math.min(b[1], v), Math.max(b[2], u), Math.max(b[3], v)];
				}
			return { a, b, s, id: h };
		} catch {
			return null;
		}
	};
	const bySort = (tw, after) => {
		const m = mem_.form,
			y = under(gp) + E_ * 0.6,
			a = area(y, E_ * 0.7);
		labs = [];
		no.hidden = true;
		named = false;
		best = -1;
		FL.fill(1);
		VW.fill(0);
		links([], false);
		let oo = [];
		const sm = wl(),
			top = sm && under(gp);
		if (!sm || m === 4 || m === 6) tallTo(0);
		if (sm && m === 0) wall([{ L: all.slice().sort((p, q_) => hue[p] - hue[q_] || p - q_) }], top);
		else if (sm && m === 1)
			wall(
				TY.slice(1)
					.map((t, j) => ({ t: cap(t), s: t, c: NEO[t][0], L: all.filter((i) => DX.t[i] === j + 1) }))
					.sort((p, q_) => q_.L.length - p.L.length),
				top
			);
		else if (sm && m === 2)
			wall(
				GEN.map((g) => ({ t: g[0], L: all.filter((i) => i + 1 >= g[1] && i + 1 <= g[2]) })),
				top
			);
		else if (sm && m === 3)
			wall(
				[
					[0, 5, 'Under 0.5 m'],
					[5, 10, '0.5 to 1 m'],
					[10, 15, '1 to 1.5 m'],
					[15, 20, '1.5 to 2 m'],
					[20, 40, '2 to 4 m'],
					[40, 1e4, '4 m and over']
				].map(([p, q_, t]) => ({
					t,
					L: all.filter((i) => DX.h[i] >= p && DX.h[i] < q_).sort((u, v) => DX.h[u] - DX.h[v] || u - v)
				})),
				top
			);
		else if (sm && m === 5) wall([{ L: all }], top);
		else if (m === 0)
			grid(
				all.slice().sort((p, q_) => hue[p] - hue[q_] || p - q_),
				a
			);
		else if (m === 1)
			cols(
				TY.slice(1)
					.map((t, j) => ({ t: cap(t), s: t, c: NEO[t][0], L: all.filter((i) => DX.t[i] === j + 1) }))
					.sort((p, q_) => q_.L.length - p.L.length),
				a
			);
		else if (m === 2)
			cols(
				GEN.map((g) => ({ t: g[0], L: all.filter((i) => i + 1 >= g[1] && i + 1 <= g[2]) })),
				a
			);
		else if (m === 3) {
			const o = all.slice().sort((p, q_) => DX.h[p] - DX.h[q_] || p - q_);
			o.forEach((i, j) => {
				const u = j / (n - 1),
					z = a.h * Math.min(0.94, 0.9 * Math.pow(DX.h[i] / 200, 0.72) * (small() ? 0.7 : 1) + 0.03),
					dp = R(i);
				X1[i] = Math.min(
					a.x + a.w - z * 0.5,
					Math.max(a.x + z * 0.5, a.x + a.w * (0.015 + 0.93 * (Math.pow(u, 2.6) * 0.62 + u * 0.38)))
				);
				Z1[i] = z;
				Y1[i] = a.y + a.h - 18 - z / 2 - (1 - Math.pow(u, 3)) * dp * a.h * 0.52;
				A1[i] = 1;
			});
			labs = [
				{ t: DX.h[o[0]] / 10 + ' m', x: a.x + 24, y: a.y + a.h + 4 },
				{ t: DX.h[o[n - 1]] / 10 + ' m', x: a.x + a.w - 34, y: a.y + a.h + 4 }
			];
		} else if (m === 4) {
			const s = Math.min(a.w, a.h * 1.6) * 0.042,
				q95 = (V, v) => Math.min(1, (V[v] - 5) / 155);
			all.forEach((i) => {
				X1[i] = a.x + s + (a.w - s * 2) * q95(DX.v, i) + (R(i) - 0.5) * s * 0.8;
				Y1[i] = a.y + a.h - 24 - s / 2 - (a.h - 24 - s) * q95(DX.p, i) + (R(i + 9) - 0.5) * s * 0.8;
				Z1[i] = s;
				A1[i] = 1;
			});
			labs = [
				{ t: 'Slow', x: a.x + 20, y: a.y + a.h + 4 },
				{ t: 'Fast', x: a.x + a.w - 20, y: a.y + a.h + 4 },
				{ t: 'Strong', x: a.x + 28, y: a.y + 10 }
			];
		} else if (m === 6 && mask) {
			const { a: M, b, s } = mask,
				bw = b[2] - b[0],
				bh = b[3] - b[1],
				sc = Math.min(a.h / bh, a.w / bw),
				L = [];
			let st = Math.sqrt(s / n) * 1.02;
			for (let tr = 0; tr < 30; tr++) {
				L.length = 0;
				for (let v = b[1] + st / 2; v < b[3]; v += st)
					for (let u = b[0] + st / 2; u < b[2]; u += st) if (M[(v | 0) * 256 + (u | 0)]) L.push([u, v]);
				if (L.length >= n) break;
				st *= 0.985;
			}
			all
				.slice()
				.sort((p, q_) => R(p + 7) - R(q_ + 7))
				.forEach((i, j) => {
					const p = L[Math.floor((j * L.length) / n)] || L[j % L.length];
					X1[i] = a.x + a.w / 2 + (p[0] - (b[0] + b[2]) / 2) * sc;
					Y1[i] = a.y + a.h / 2 + (p[1] - (b[1] + b[3]) / 2) * sc;
					Z1[i] = st * sc * 1.32;
					A1[i] = 1;
				});
		} else grid(all, a);
		tint(m === 6 && mask ? hueOf(mask.id - 1) : DEF);
		order(oo);
		if (m === 3 && !sm) OR.sort((p, q_) => DX.h[q_] - DX.h[p] || p - q_);
		[...gp.children].forEach((b, j) => b.setAttribute('aria-pressed', j === m));
		after?.();
		go(tw);
	};
	[...gp.children].forEach(
		(b, j) =>
			(b.onclick = async () => {
				if (j === 6) mask = (await outlineOf()) || mask;
				if (dead) return;
				mem_.form = j;
				bySort(true);
			})
	);
	// ---- switching
	const lay = (tw) => {
		if (!W) return;
		mode === 'name' ? byName(tw) : mode === 'draw' ? byDraw(tw) : bySort(tw);
	};
	const set = (m, first) => {
		if (demo && m !== 'draw') {
			own();
		}
		mode = mem_.mode = m;
		sx.dataset.mode = m;
		root.querySelectorAll('.md button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.m === m));
		root.querySelectorAll('[data-p]').forEach((e) => (e.hidden = e.dataset.p !== m));
		if (!first) swapPath(m === 'name' ? '/search' : '/search/' + m);
		hot = -1;
		peek = -1;
		if (m === 'draw') {
			psize();
			bt();
			if (!ST.length) {
				if (!mem_.shown && !demo) show();
				else idle();
			} else {
				say.textContent = '';
				if (!res) ask();
			}
		}
		if (m === 'name' && matchMedia('(hover:hover)').matches) sq.focus({ preventScroll: true });
		lay(true);
	};
	$('.md').onclick = (e) => {
		const b = e.target.closest('button');
		if (b && b.dataset.m !== mode) set(b.dataset.m);
	};
	const size = () => {
		const w = sx.clientWidth,
			h = sx.clientHeight;
		if (!w || (w === W && h === H)) return;
		const first = !W;
		W = w;
		H = h;
		E_ = margin();
		lh = Math.max(20, Math.min(34, H * 0.026));
		k0 = Math.min(devicePixelRatio || 1, Math.sqrt(6e6 / (W * H)), 2);
		q = 1;
		cv.width = Math.round(W * k0);
		cv.height = Math.round(H * k0);
		if (first)
			for (let i = 0; i < n; i++) {
				const a = R(i) * 6.2832,
					r = Math.hypot(W, H) * (0.55 + R(i + 5) * 0.4);
				X[i] = W / 2 + Math.cos(a) * r;
				Y[i] = H / 2 + Math.sin(a) * r;
				Z[i] = 26;
			}
		if (!neon) neon = DEF[0];
		sq.placeholder = W < 1100 ? 'Name, number or type' : 'Name, number, type or color';
		room();
		if (!first) {
			psize();
			const s = still.matches;
			lay(false);
		}
	};
	// ---- the clock. It stops completely when nothing moves
	const dot = TY.map((t, i) => {
			const c = document.createElement('canvas');
			c.width = c.height = 32;
			const g = c.getContext('2d'),
				h = i ? NEO[t][0] : '#ffffff',
				r = g.createRadialGradient(16, 16, 2, 16, 16, 14);
			r.addColorStop(0, h);
			r.addColorStop(0.42, h);
			r.addColorStop(0.5, h + '55');
			r.addColorStop(1, h + '00');
			g.fillStyle = r;
			g.fillRect(0, 0, 32, 32);
			return c;
		}),
		wid = new Map(),
		fitT = (t, f, w) => {
			const k = t + f + '|' + Math.round(w);
			let v = wid.get(k);
			if (!v) {
				x.font = f;
				v = t;
				if (x.measureText(v).width > w) {
					while (v.length > 3 && x.measureText(v + '…').width > w) v = v.slice(0, -1);
					v += '…';
				}
				wid.set(k, v);
			}
			return v;
		};
	let rest = 0;
	const ms_ = [0, 0],
		draw = (now) => {
			raf = 0;
			if (dead) return;
			const m0 = performance.now();
			const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
			last = now;
			need = false;
			let run_ = false;
			if (moving && twe) {
				const el = now - t0;
				run_ = el < fd * 1.62;
				for (let i = 0; i < n; i++) {
					const u = Math.min(1, Math.max(0, (el / fd - D[i]) / 0.95)),
						e = u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2,
						b = Math.sin(e * Math.PI),
						dx = X1[i] - X0[i],
						dy = Y1[i] - Y0[i],
						w = (R(i + 2) - 0.5) * 0.75;
					X[i] = X0[i] + dx * e - dy * w * b;
					Y[i] = Y0[i] + dy * e + dx * w * b;
					Z[i] = (Z0[i] + (Z1[i] - Z0[i]) * e) * (1 + b * 0.3);
					if (A1[i] < 0.05) {
						const v = Math.min(1, Math.max(0, (1 - e) / 0.3));
						A[i] = v * (A0[i] < 0.05 ? Math.min(1, e * 5) * 0.95 : A0[i]);
					} else A[i] = A0[i] + (A1[i] - A0[i]) * Math.min(1, e * 2.5);
				}
			} else if (moving) {
				for (let i = 0; i < n; i++) {
					const o = top_.has(i) ? 13 : 9 + R(i + 4) * 5,
						e = Math.exp(-o * dt),
						s = (P, P1, V) => {
							const d = P[i] - P1[i],
								v = (V[i] + o * d) * dt;
							P[i] = P1[i] + (d + v) * e;
							V[i] = (V[i] - o * v) * e;
							if (Math.abs(d) > 0.25 || Math.abs(V[i]) > 4) run_ = true;
						};
					s(X, X1, VX);
					s(Y, Y1, VY);
					s(Z, Z1, VZ);
					{
						const d = A1[i] - A[i];
						A[i] = Math.abs(d) < 0.02 ? A1[i] : A[i] + d * (1 - e);
					}
				}
				if (!run_) {
					X.set(X1);
					Y.set(Y1);
					Z.set(Z1);
					A.set(A1);
				}
			}
			if (moving && !run_) rest = now;
			moving = run_;
			for (let i = 0; i < n; i++) YS[i] = Y[i] - SY;
			const Y_ = YS;
			// if this computer cannot keep up in flight, flight gets fewer pixels; rest is always full
			if (moving) {
				slowf = dt > (nat ? 0.034 : 0.024) ? slowf + 1 : Math.max(0, slowf - 0.25);
				if (slowf > 4 && el_() > 200) {
					slowf = 0;
					if (!nat && !ask_ && FD.done()) {
						ask_ = true;
						FD.native().then((b) => {
							if (b && !dead) {
								nat = b;
								q = 1;
								kick();
							}
						});
					} else if (q > (nat ? 0.7 : 0.5)) q = Math.max(nat ? 0.7 : 0.5, q * 0.85);
				}
			}
			const kk = moving ? k0 * q : k0,
				cw = Math.round(W * kk),
				ch = Math.round(H * kk);
			if (cv.width !== cw || cv.height !== ch) {
				cv.width = cw;
				cv.height = ch;
			}
			let h = -1,
				bst = 1e9;
			const calm = !moving || (!twe && mode !== 'sort');
			if (mx >= 0 && calm && !walled)
				for (let i = 0; i < n; i++) {
					const d = Math.hypot(X[i] - mx, Y_[i] - my) / Math.max(14, Z[i] * 0.52);
					if (d < bst) {
						bst = d;
						h = i;
					}
				}
			if (bst > (Z[h] > 90 ? 1.05 : 2)) h = -1;
			if (h !== hot) {
				hot = h;
				const p = mode === 'draw' && h >= 0 && top_.has(h) ? h : -1;
				if (p !== peek) {
					peek = p;
					pd();
				}
			}
			let more = moving;
			const f = bg0 ? Math.min(1, (now - bgt) / motion.search.ground) : 1;
			x.setTransform(1, 0, 0, 1, 0, 0);
			x.globalAlpha = 1;
			const B = nat?.ready && nat.size(cw, ch) ? nat : null,
				late = [];
			let put = false;
			if (B) {
				const c = mix3(now);
				if (now - bgt < motion.search.ground && old) more = true;
				B.begin(c);
			} else {
				if (bg.width !== Math.round(W * k0)) ((nat = null), room());
				x.imageSmoothingEnabled = cw !== bg.width;
				if (bg0 && f < 1) {
					x.drawImage(bg0, 0, 0, cw, ch);
					x.globalAlpha = f;
					more = true;
				} else bg0 = null;
				x.drawImage(bg, 0, 0, cw, ch);
			}
			x.setTransform(kk, 0, 0, kk, 0, 0);
			const lens = h >= 0 && Z[h] < 84,
				rad = Math.max(90, H * 0.13),
				big = [];
			const big_ = (i, z) =>
				z * kk > 118 && (top_.has(i) ? !moving || top_.size < 17 : !moving && Z1[i] > H * 0.2);
			const one = (i, X_, V_, z) => {
					if (B && !put) {
						if (have[i] && !big_(i, z) && now - born[i] > motion.search.appear)
							B.add(i, X_ * kk, V_ * kk, z * kk, A[i], FL[i]);
						else late.push([i, X_, V_, z, A[i]]);
						return;
					}
					const a = A[i],
						s = z * kk;
					if (big_(i, z)) {
						const m = FD.art(i, VW[i], s);
						if (!m || now - m.t < 260) {
							more = true;
							more = more || !!m;
							if (have[i]) {
								x.globalAlpha = a;
								blit(i, X_, V_, z, s);
							}
						}
						if (m) {
							x.globalAlpha = a * Math.min(1, (now - m.t) / 260);
							x.imageSmoothingEnabled = true;
							x.imageSmoothingQuality = moving ? 'low' : 'high';
							if (FL[i] < 0) {
								x.save();
								x.translate(X_, V_);
								x.scale(-1, 1);
								x.drawImage(m.c, -z / 2, -z / 2, z, z);
								x.restore();
							} else x.drawImage(m.c, X_ - z / 2, V_ - z / 2, z, z);
							x.imageSmoothingQuality = 'low';
						}
						return;
					}
					if (have[i]) {
						const g = now - born[i];
						if (g < motion.search.appear) {
							more = true;
							x.globalAlpha = (a * g) / motion.search.appear;
						} else x.globalAlpha = a;
						blit(i, X_, V_, z, s);
					} else {
						x.globalAlpha = a;
						x.drawImage(dot[DX.t[i]], X_ - z * 0.3, V_ - z * 0.3, z * 0.6, z * 0.6);
					}
				},
				blit = (i, X_, V_, z, s) => {
					const m = at[s <= 26 ? 2 : s <= 54 ? 1 : 0],
						c = m.c;
					x.imageSmoothingEnabled = s <= 125;
					const u = (i % AC) * c,
						v = Math.floor(i / AC) * c;
					if (FL[i] < 0) {
						x.save();
						x.translate(X_, V_);
						x.scale(-1, 1);
						x.drawImage(m.a, u, v, c, c, -z / 2, -z / 2, z, z);
						x.restore();
					} else x.drawImage(m.a, u, v, c, c, X_ - z / 2, V_ - z / 2, z, z);
				};
			for (let j = 0; j < n; j++) {
				const i = OR[j];
				if (Y_[i] + Z[i] < -20 || Y_[i] - Z[i] > H + 20 || A[i] < 0.02) continue;
				let a = 0;
				if (h >= 0) {
					if (lens) {
						if (Z[i] < 84) {
							const d = Math.hypot(X[i] - X[h], Y_[i] - Y_[h]);
							a = Math.max(0, 1 - d / rad);
							a *= a;
						}
					} else if (i === h) a = 1;
				}
				const d = a - lit[i];
				if (d) {
					if (Math.abs(d) < 0.01) lit[i] = a;
					else {
						lit[i] += d * Math.min(1, dt * 15);
						more = true;
					}
				}
				if (lit[i] > 0.01) {
					big.push(i);
					continue;
				}
				one(i, X[i], Y_[i], Z[i]);
			}
			big.sort((p, r) => lit[p] - lit[r]);
			for (const i of big) {
				const a = lit[i];
				if (Z1[i] >= 84) {
					one(i, X[i], Y_[i], Z[i] * (1 + a * 0.07));
					continue;
				}
				const z = Z[i] * (1 + a * Math.max(0.5, (H * 0.15) / Z[i] - 1) * (i === h ? 1 : 0.35)),
					g = A[i];
				A[i] = g + (1 - g) * a;
				one(
					i,
					h >= 0 && i !== h ? X[i] + (X[i] - X[h]) * a * 0.9 : X[i],
					Math.min(H - z / 2, h >= 0 && i !== h ? Y_[i] + (Y_[i] - Y_[h]) * a * 0.9 : Y_[i]),
					z
				);
				A[i] = g;
			}
			if (B) {
				B.end(x, moving ? 1 : 0);
				put = true;
				for (const [i, a, b, c, d] of late) {
					const g = A[i];
					A[i] = d;
					one(i, a, b, c);
					A[i] = g;
				}
			}
			// names under the results, group names under the columns
			if (named && names) {
				x.textAlign = 'center';
				x.textBaseline = 'middle';
				for (const i of top_) {
					if (A[i] < 0.5 || Y_[i] < -90 || Y_[i] > H + 90) continue;
					const b = mode === 'draw' && i === best && !small(),
						fs = b ? Math.min(lh * 2, Z1[i] * 0.13) : lh * 0.68;
					x.globalAlpha = Math.min(1, (A[i] - 0.5) * 2) * Math.min(1, Z[i] / Z1[i]);
					x.fillStyle = i === best || i === h ? rgbs : '#fff';
					const ft = `${b ? 300 : 400} ${fs}px Sora`;
					x.font = ft;
					const tt = fitT(names[i], ft, Math.max(Z1[i] * 1.06, 60));
					x.font = ft;
					x.fillText(tt, X[i], Y_[i] + Z[i] / 2 + (b ? lh * 1.1 : lh * 0.5));
				}
			}
			if (labs.length) {
				const g = still.matches
					? 1
					: Math.min(1, Math.max(0, (now - lab0 - motion.search.labelWait) / motion.search.labelFade));
				if (g < 1) more = true;
				x.globalAlpha = g;
				x.textAlign = 'center';
				x.textBaseline = 'alphabetic';
				for (const l of labs) {
					if (l.left) {
						const y = l.y - SY;
						if (y < -40 || y > H + 40) continue;
						x.textAlign = 'left';
						let u = l.x;
						x.fillStyle = l.c || rgbs;
						if (l.s) {
							x.save();
							x.translate(u, y - 19);
							x.fill(new Path2D(GL[l.s]), 'evenodd');
							x.restore();
							u += 34;
						}
						x.font = '300 25px Sora';
						x.fillStyle = '#fff';
						x.fillText(l.t, u, y);
						continue;
					}
					const fs = Math.max(11, Math.min(22, H * 0.018, l.w ? l.w * 0.24 : 99));
					if (l.s && l.w < 56) {
						x.save();
						x.translate(l.x - 9, l.y - 16);
						x.scale(0.75, 0.75);
						x.fillStyle = l.c;
						x.fill(new Path2D(GL[l.s]), 'evenodd');
						x.restore();
					} else {
						x.font = `400 ${fs}px Sora`;
						x.fillStyle = l.c || '#fff';
						x.fillText(l.t, l.x, l.y);
					}
				}
			}
			x.globalAlpha = 1;
			if (lens && names?.[h]) {
				tip.textContent = names[h];
				tip.style.opacity = 1;
				const z = H * 0.15;
				tip.style.transform = `translate(${Math.min(W - tip.offsetWidth - 10, Math.max(10, X[h] - tip.offsetWidth / 2))}px,${Math.max(76, Math.min(H - z / 2, Y_[h]) - z / 2 - 54)}px)`;
			} else tip.style.opacity = 0;
			cv.style.cursor = h >= 0 ? 'pointer' : '';
			if (moving) {
				ms_[0] += (performance.now() - m0 - ms_[0]) * 0.05;
				ms_[1] = Math.max(ms_[1] * 0.97, performance.now() - m0);
			}
			if ((more || need) && !raf) raf = requestAnimationFrame(draw);
			else if (!raf) last = 0;
		};

	// ---- input shared by all three
	sx.onpointermove = (e) => {
		if (e.pointerType === 'touch' && !e.isPrimary) return;
		const r = cv.getBoundingClientRect(),
			on = e.target === cv || e.target === ws || e.target === wsi || e.target.closest('.lk');
		mx = on ? e.clientX - r.left : -1;
		my = on ? e.clientY - r.top : -1;
		if (on || hot >= 0) kick();
	};
	sx.onpointerleave = (e) => {
		if (e.pointerType === 'touch') return;
		mx = -1;
		kick();
	};
	sx.onpointerdown = (e) => {
		if (e.pointerType === 'touch' && !walled) {
			pre_ = hot;
			sx.onpointermove(e);
		}
	};
	const hit = (e) => {
		const r = cv.getBoundingClientRect(),
			u = e.clientX - r.left,
			v = e.clientY - r.top + SY;
		let b = 1e9,
			h = -1;
		for (let i = 0; i < n; i++) {
			if (A1[i] < 0.3) continue;
			const d = Math.hypot(X[i] - u, Y[i] - v) / Math.max(14, Z[i] * 0.52);
			if (d < b) {
				b = d;
				h = i;
			}
		}
		return b < (walled ? 1.45 : 2) ? h : -1;
	};
	// a scrolling wall opens on the first tap. where Pokémon are packed too tightly to aim, the first tap enlarges and the second opens
	cv.onclick = ws.onclick = (e) => {
		if (e.target.closest('a,button')) return;
		const h = hit(e);
		if (h < 0) return;
		if (e.pointerType === 'touch' && !walled && h !== pre_ && Z[h] < 60) return;
		mem_.sy = SY;
		visit(h + 1);
	};
	lk.onfocusin = (e) => {
		const i = +e.target.dataset.i;
		mx = X1[i];
		my = Y1[i];
		kick();
	};
	const key = (e) => {
		if (e.key === '/' && !e.target.closest?.('input') && !e.ctrlKey && !e.metaKey) {
			e.preventDefault();
			if (mode !== 'name') set('name');
			sq.focus();
		} else if (
			(e.ctrlKey || e.metaKey) &&
			e.key.toLowerCase() === 'z' &&
			mode === 'draw' &&
			ST.length &&
			!demo
		) {
			e.preventDefault();
			act.undo();
		} else if (e.key === 'Escape') {
			if (mode === 'name' && sq.value) {
				sq.value = '';
				byName();
			} else if (mode === 'draw' && ST.length && !demo) act.clear();
		}
	};
	addEventListener('keydown', key);
	const ro = new ResizeObserver(size);
	ro.observe(sx);
	size();
	sq.value = mem_.q;
	FD.pump();
	const got = () => {
		if (dead) return;
		slugs = names.map((s) =>
			s
				.toLowerCase()
				.normalize('NFD')
				.replace(/[\u0300-\u036f’'.:]/g, '')
				.replace(/♀/, '-f')
				.replace(/♂/, '-m')
				.replace(/ /g, '-')
		);
		[...lk.children].forEach((a) => a.setAttribute('aria-label', names[a.dataset.i]));
		if (mode === 'name' && sq.value) byName();
		kick();
	};
	get('pokemon-species?limit=1025')
		.then((d) => {
			names = d.results.map((r) => ODD[r.name] || nice(r.name).replace(/(^| )\w/g, (c) => c.toUpperCase()));
			got();
			Object.keys(NEO).forEach((t) =>
				get('type/' + t)
					.then((d) => {
						const v = TY.indexOf(t);
						d.pokemon.forEach((p) => {
							const i = idOf(p.pokemon.url);
							if (i < 1026 && p.slot === 2) two[i - 1] = v;
						});
					})
					.catch(() => {})
			);
		})
		.catch(() => failed?.());
	// colours are only known once every sprite is in, so that order settles at the end
	const iv = setInterval(() => {
		HD.forEach(paintH);
		if (FD.done()) {
			clearInterval(iv);
			if (mode === 'sort' && mem_.form === 0) bySort(true);
		}
	}, 300);
	const sy0 = mem_.sy;
	set(mode, true);
	if (SH && sy0) {
		ws.scrollTop = sy0;
		SY = Math.min(SH - H, ws.scrollTop);
		thumb();
	}
	mem_.sy = SY;
	document.fonts?.load('400 20px Sora').then(() => {
		wid.clear();
		kick();
	});
	hooks.__srch = {
		sh: () => [SH, SY],
		X,
		Y,
		Z,
		X1,
		Y1,
		top: () => [...top_],
		moving: () => moving,
		ready: () => have.reduce((a, b) => a + b, 0),
		q: () => q,
		native: () => !!nat?.ready,
		ms: () => ms_.map((v) => +v.toFixed(1)),
		force: async () => {
			const b = await FD.native();
			if (b) {
				nat = b;
				ask_ = true;
				q = 1;
			}
		},
		set,
		find,
		names: () => names,
		res: () => res
	};
	return {
		destroy: () => {
			dead = true;
			cancelAnimationFrame(raf);
			clearInterval(iv);
			clearInterval(ptm);
			ro.disconnect();
			FD.fresh = () => {};
			removeEventListener('keydown', key);
			if (demo) own();
			theme();
		}
	};
}
