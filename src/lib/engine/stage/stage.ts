import { GL } from '#lib/data/look.ts';
import { VOID, alp, mixc, rgb } from '#lib/engine/shared/color.ts';
import { flameWorker } from '#lib/engine/shared/flames.ts';
import { dex } from '#lib/engine/shared/job.ts';
import { flameGrid, outline } from '#lib/engine/shared/shape.ts';
import { FOG, air, airOK } from '#lib/engine/stage/air.ts';
import { make } from '#lib/engine/stage/figure.ts';
import { hooks } from '#lib/hooks.ts';
import { still } from '#lib/util/dom.ts';
import { motion } from '#lib/motion.ts';

export const SNAP = (x: number) => {
	if (x <= 0) return 0;
	if (x >= 1) return 1;
	let a = 0,
		b = 1;
	for (let i = 0; i < 22; i++) {
		const t = (a + b) / 2,
			u = 1 - t;
		3 * u * u * t * 0.09 + 3 * u * t * t + t * t * t < x ? (a = t) : (b = t);
	}
	const t = (a + b) / 2,
		u = 1 - t;
	return 3 * u * u * t * 0.48 + 3 * u * t * t * 0.27 + t * t * t;
};

export const frame_ = () => new Promise(requestAnimationFrame);

/** One Pokémon on its stage. `root` is the `.stage` element; `from` is what the last one handed over. */
type Options = {
	P: any;
	/** This Pokémon's colors: neon, soft neon, ground, the way its air moves, middle. */
	C: any[];
	flip: any;
	type: string;
	shiny: any;
	tier: any;
	/** The figure the last page left behind, for the hand-over. */
	from: any;
};
export function stage(root: HTMLElement, { P, C, flip, type, shiny, tier, from }: Options) {
	const box: any = root,
		$ = (q: string, r: any = root): any => r.querySelector(q);
	let bg = $('.bgc', box);
	const cv = $('.figc', box),
		c = cv.getContext('2d'),
		fv = $('.flc', box),
		fc = fv.getContext('2d'),
		wv = $('.rfc', box);
	const mix2 = (a: string, b: string, t: number) =>
		'#' +
		rgb(a)
			.map((v, i) =>
				Math.round(v + (rgb(b)[i] - v) * t)
					.toString(16)
					.padStart(2, '0')
			)
			.join('');
	let neon: string, soft: any, ground: string, world: any, mid: string, FC: any[];
	const pal = (c: any) => {
			[neon, soft, ground, world] = c;
			mid = c[4] || mix2(ground, neon, 0.42);
		},
		flamec = () => {
			FC = [mix2(mid, neon, 0.5), neon, soft];
		};
	pal(C);
	flamec();
	const mv = $('.mfc', box),
		mc = mv.getContext('2d');
	let dead = false,
		raf = 0,
		fig: any = null,
		busy = false,
		old: any = null,
		W = 0,
		H = 0,
		k = 1,
		L: any = {},
		giant = /(gmax|eternamax)$/.test(P.name || ''),
		land: any = null,
		sil: CanvasImageSource,
		col: CanvasImageSource,
		halo: CanvasImageSource,
		t0 = 0,
		last = '',
		on = true,
		AR: any = null,
		tryAir = airOK(),
		ltk = 0,
		now_: any = null,
		rev: any = null,
		trans: any = null,
		leaving = false,
		prep = !!from?.wipe,
		oldH: any = null,
		gat: any = null,
		preA: any = null,
		ready_: any = null,
		IH = 0,
		zz = 1,
		zt = 0;
	if (!from && tryAir) {
		try {
			preA = air(box);
		} catch (e) {
			console.warn(e);
		}
		if (!preA) tryAir = false;
	}
	if (from) {
		AR = from.AR;
		AR.attach(box);
		box.style.setProperty('--lx', from.lx);
		box.style.setProperty('--ly', from.ly);
		if (from.wipe) {
			box.classList.add('alive');
			bg.after(AR.cb);
			$('.figc', box).after(AR.cf);
			box.append(from.ghost);
			from.wake();
		}
	}
	const hold = (on: boolean) => {
		busy = on;
		box.classList.toggle('busy', on);
	};
	const lay = () => {
		const r = box.getBoundingClientRect(),
			tall = matchMedia('(max-width:940px),(max-aspect-ratio:21/20)').matches,
			w = r.width,
			h = tall ? innerHeight : Math.max(620, innerHeight),
			band = Math.min(w, h * 1.9);
		W = w;
		IH = innerHeight;
		H = tall ? r.height : Math.round(Math.max(r.height, h) + h * 0.1);
		k = Math.min(devicePixelRatio || 1, Math.sqrt(8.3e6 / (W * H)), 2);
		L = {
			tall,
			x: tall ? w / 2 : (w - band) / 2 + band * 0.66,
			sh: tall ? h * 0.5 : h * 0.845,
			mh: tall ? h * (giant ? 0.425 : 0.36) : h * (giant ? 0.79 : 0.7),
			mw: tall ? w * (giant ? 0.86 : 0.78) : band * 0.44 * (giant ? 1.3 : 1),
			h
		};
	};
	// ---- still scenery, painted once
	const paintS = function* (wide?: any) {
		const tg = document.createElement('canvas');
		tg.className = 'bgc';
		tg.setAttribute('aria-hidden', 'true');
		tg.width = Math.round(W * k);
		tg.height = Math.round(H * k);
		tg.style.height = H + 'px';
		const g = tg.getContext('2d');
		let stars = [],
			rim,
			moon;
		g!.scale(k, k);
		const u = L.h * 0.841,
			sy = L.sh,
			ws = wide ? motion.stage.zoom : 1,
			gr = g!.createLinearGradient(0, sy * (1 - ws), 0, sy);
		gr.addColorStop(0, mixc(VOID, ground, 0.22));
		gr.addColorStop(0.55, mixc(VOID, mix2(ground, mid, 0.35), 0.86));
		gr.addColorStop(1, mixc(mid, neon, 0.1));
		g!.fillStyle = gr;
		g!.fillRect(0, 0, W, sy + 2);
		let sd = P.id * 7 + 3;
		const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
		stars = [];
		for (let i = 0; i < (W * sy) / 7000; i++) {
			const y = R() * sy * 0.72,
				x = R() * W,
				b = (0.25 + 0.75 * R()) * (1 - y / sy),
				big = R() < 0.09;
			g!.globalAlpha = b;
			g!.fillStyle = i % 3 ? '#fff' : soft;
			const z = big ? 1.5 : 0.8;
			g!.beginPath();
			g!.arc(x, y, z, 0, 7);
			g!.fill();
			if (big || b > 0.45) stars.push(x * k, y * k, big ? 1 : b * 0.7);
		}
		g!.globalAlpha = 1;
		yield;
		const gz = wide || giant ? motion.stage.zoom : 1,
			mr = (L.tall ? Math.min(W * 0.46, L.h * 0.24) : u * 0.5) * gz,
			my = sy - u * (L.tall ? 0.24 : 0.53) * gz;
		moon = [L.x * k, my * k, mr * k];
		const hl = g!.createRadialGradient(L.x, my, mr * 0.9, L.x, my, mr * 2.6);
		hl.addColorStop(0, alp(neon, 0.42));
		hl.addColorStop(0.35, alp(neon, 0.15));
		hl.addColorStop(1, alp(neon, 0));
		g!.fillStyle = hl;
		g!.fillRect(0, 0, W, sy);
		const mg = g!.createLinearGradient(L.x - mr * 0.6, my - mr, L.x + mr * 0.4, my + mr);
		mg.addColorStop(0, mixc(mid, neon, 0.44));
		mg.addColorStop(0.55, mixc(mid, neon, 0.16));
		mg.addColorStop(1, mixc(mid, ground, 0.25));
		g!.fillStyle = mg;
		g!.beginPath();
		g!.arc(L.x, my, mr, 0, 7);
		g!.fill();
		g!.save();
		g!.clip();
		g!.translate(L.x - mr * 0.92, my - mr * 0.92);
		g!.scale((mr * 1.84) / 24, (mr * 1.84) / 24);
		g!.fillStyle = alp(mix2(neon, soft, 0.42), 0.3);
		g!.fill(new Path2D(GL[type] || GL.normal), 'evenodd');
		g!.restore();
		{
			const e = g!.createLinearGradient(L.x - mr * 0.7, my - mr * 0.7, L.x + mr * 0.3, my + mr * 0.5);
			e.addColorStop(0, alp(soft, 0.85));
			e.addColorStop(0.6, alp(neon, 0.1));
			e.addColorStop(1, alp(neon, 0));
			g!.strokeStyle = e;
			g!.lineWidth = 1.6;
			g!.beginPath();
			g!.arc(L.x, my, mr - 0.8, 0, 7);
			g!.stroke();
		}
		if (!tryAir) haze(g, sy, u * gz);
		yield;
		rim = new Float32Array(Math.min(4096, Math.ceil(W * k))).fill(sy * k);
		const ru = u * gz;
		if (land)
			for (let l = 0; l < 5; l++) {
				const z = l / 4,
					base = sy - ru * (0.157 - l * 0.036),
					pts = [];
				for (let x = 0; x <= W; x += 1.5) {
					const q = ((x - L.x) / ru / 4 + 0.5) * 2048,
						i = ((Math.floor(q) % 2048) + 2048) % 2048,
						f = q - Math.floor(q),
						a = land[(l * 2048 + i) * 2],
						b = land[(l * 2048 + ((i + 1) % 2048)) * 2];
					const Y = base - (a + (b - a) * f) * ru;
					pts.push([x, Y]);
					const ri = Math.floor((x / W) * rim.length),
						rn = Math.ceil(((x + 1.5) / W) * rim.length);
					for (let q = ri; q < rn && q < rim.length; q++) rim[q] = Math.min(rim[q], Y * k);
				}
				g!.beginPath();
				g!.moveTo(0, sy + 2);
				pts.forEach((p) => (g!.lineTo as any)(...p));
				g!.lineTo(W, sy + 2);
				g!.closePath();
				const f = g!.createLinearGradient(0, base - u * 0.3 * ws, 0, sy);
				f.addColorStop(0, mixc(mix2(ground, mid, 0.75 - 0.7 * z), VOID, z * 0.72));
				f.addColorStop(1, mixc(mix2(ground, mid, 1 - 0.9 * z), VOID, z * 0.66));
				g!.fillStyle = f;
				g!.fill();
				const rl = g!.createRadialGradient(L.x, sy, 0, L.x, sy, u * 0.95 * ws);
				rl.addColorStop(0, alp(neon, 0.28 + 0.5 * z));
				rl.addColorStop(1, alp(neon, 0));
				g!.strokeStyle = rl;
				g!.lineWidth = 1.2;
				g!.beginPath();
				pts.forEach((p, i) => (i ? (g!.lineTo as any)(...p) : (g!.moveTo as any)(...p)));
				g!.stroke();
				yield;
			}
		for (const [a, b] of [[0.0, 0.42]]) {
			const h = g!.createLinearGradient(0, sy - u * 0.2 * ws, 0, sy);
			h.addColorStop(0, alp(neon, 0));
			h.addColorStop(1, alp(neon, 0.16));
			g!.fillStyle = h;
			g!.fillRect(0, sy - u * 0.2, W, u * 0.2);
		}
		// water: the same picture folded over, cut in thin strips
		const wy = sy + u * 0.018,
			dp = H - wy,
			sy0 = Math.max(0, Math.floor((sy - dp * 1.05 - 6) * k)),
			sn = document.createElement('canvas');
		sn.width = tg.width;
		sn.height = Math.max(1, Math.ceil(sy * k) - sy0 + 2);
		sn.getContext('2d')!.drawImage(tg, 0, -sy0);
		yield;
		for (let y = 0; y < dp; y += 2) {
			const s = y * 1.05,
				o = Math.sin(y * 0.21 + Math.sin(y * 0.05) * 3) * (1 + y * 0.035);
			g!.drawImage(sn, 0, Math.max(0, (sy - s - 2) * k - sy0), sn.width, 2 * k, o - 14, wy + y, W + 28, 2.5);
		}
		yield;
		const wt = g!.createLinearGradient(0, wy, 0, wy + dp * ws);
		wt.addColorStop(0, alp(VOID, 0.28));
		wt.addColorStop(L.tall ? 0.35 : 1, alp(VOID, 0.9));
		wt.addColorStop(1, VOID);
		g!.fillStyle = wt;
		g!.fillRect(0, wy, W, dp);
		const lit = g!.createRadialGradient(L.x, sy, 0, L.x, sy, u * 0.8 * ws);
		lit.addColorStop(0, neon);
		lit.addColorStop(1, alp(neon, 0));
		g!.fillStyle = mixc(VOID, ground, 0.25);
		g!.fillRect(0, sy, W, wy - sy);
		g!.fillStyle = lit;
		g!.globalAlpha = 0.55;
		g!.fillRect(0, wy - 1.5, W, 1.5);
		g!.globalAlpha = 0.5;
		for (let i = 0; i < 26; i++) {
			const y = wy + 8 + R() * R() * dp * 0.9,
				w = (14 + R() * 80) * (1 + y / H);
			g!.fillRect(L.x + (R() - 0.5) * u * 1.2 - w / 2, y, w, 1.4);
		}
		g!.globalAlpha = 1;
		for (let i = 0; i < W / 2.6; i++) {
			const x = R() * W,
				hh = ru * (0.006 + 0.026 * R() * R()),
				b = (R() - 0.5) * hh;
			g!.strokeStyle = Math.abs(x - L.x) < u * 0.5 && R() > 0.6 ? alp(neon, 0.5) : mixc(VOID, ground, 0.3);
			g!.lineWidth = 1.3;
			g!.beginPath();
			g!.moveTo(x, sy + u * 0.01);
			g!.quadraticCurveTo(x, sy - hh * 0.5, x + b, sy - hh);
			g!.stroke();
		}
		if (!L.tall) {
			const e = g!.createLinearGradient(L.x * (1 - ws), 0, L.x + (W * 0.52 - L.x) * ws, 0);
			e.addColorStop(0, alp(VOID, 0.62));
			e.addColorStop(0.6, alp(VOID, 0.34));
			e.addColorStop(1, alp(VOID, 0));
			g!.fillStyle = e;
			g!.fillRect(0, 0, W * 0.52 + L.x * (1 - ws), H);
		}
		const v3 = (c: string) => rgb(c).map((v) => v / 255);
		return {
			plate: tg,
			rim,
			stars: Float32Array.from(stars),
			k,
			x: L.x * k,
			sy: sy * k,
			wy: (sy + u * 0.018) * k,
			u: u * k,
			moon,
			c: [v3(neon), v3(soft), v3(mid)],
			type,
			gz
		};
	};
	const seat = (q: any) => {
			now_ = q;
			bg.replaceWith(q.plate);
			bg = q.plate;
		},
		scene = () => {
			const z = paintS();
			let r;
			while (!(r = z.next()).done);
			seat(r.value);
			if (AR) {
				AR.load(now_);
				AR.flip(false);
			}
		},
		sceneSlow = async () => {
			const z = paintS();
			let r;
			while (!(r = z.next()).done) await frame_();
			return r.value;
		};
	// clouds for the still picture
	const haze = (g: any, sy: number, u: number) => {
		const F = FOG(),
			z = 6,
			w = Math.ceil(W / z),
			h = Math.ceil(sy / z),
			q = document.createElement('canvas');
		q.width = w;
		q.height = h;
		const x = q.getContext('2d'),
			m = x!.createImageData(w, h),
			c1 = rgb(mix2(mid, neon, 0.3)),
			c2 = rgb(mix2(neon, soft, 0.45)),
			S = (a: number, b: number, v: number) => {
				v = Math.min(1, Math.max(0, (v - a) / (b - a)));
				return v * v * (3 - 2 * v);
			},
			at = (u: number, v: number, o: number) => {
				u = (((u % 1) + 1) % 1) * 256;
				v = (((v % 1) + 1) % 1) * 256;
				const i = u | 0,
					j = v | 0,
					a = u - i,
					b = v - j,
					p = (q: number, r: number) => F[((r & 255) * 256 + (q & 255)) * 2 + o] / 255;
				return (
					(p(i, j) * (1 - a) + p(i + 1, j) * a) * (1 - b) + (p(i, j + 1) * (1 - a) + p(i + 1, j + 1) * a) * b
				);
			};
		for (let y = 0; y < h; y++)
			for (let X = 0; X < w; X++) {
				const e = (X * z - L.x) / u,
					Y = (y * z - sy) / u + 0.478,
					U = (e * 1.25) / 8 + P.id * 0.07,
					V = (Y * 7.5 + 3) / 8,
					v = at(U, V, 0) * 0.6 + at(U, V, 1) * 0.4,
					a = S(0.42, 0.64, v) * S(-0.52, -0.14, Y) * (1 - S(0.2, 0.42, Y)) * 0.62,
					b = S(0.43, 0.52, v) * (1 - S(0.52, 0.64, v)) * S(-0.47, -0.1, Y) * (1 - S(0.2, 0.4, Y)) * 0.3,
					o = a + b - a * b,
					p = (y * w + X) * 4;
				if (o <= 0) continue;
				for (let j = 0; j < 3; j++) m.data[p + j] = (c1[j] * a * (1 - b) + c2[j] * b) / o;
				m.data[p + 3] = o * 255;
			}
		x!.putImageData(m, 0, 0);
		g.imageSmoothingQuality = 'high';
		g.drawImage(q, 0, 0, w * z, h * z);
	};
	const rest = () => {
			if (!AR) return;
			AR.end();
			AR = null;
			tryAir = false;
			box.classList.remove('alive');
			['--lx', '--ly'].forEach((p) => box.style.removeProperty(p));
			if (!dead) {
				scene();
				mirror();
			}
		},
		settle_ = () => {
			$('.bgc', box).after(AR.cb);
			$('.figc', box).after(AR.cf);
			box.classList.add('alive');
		},
		wake = () => {
			if (dead || leaving || AR || !tryAir || busy || rev)
				return dead || leaving || AR || !tryAir ? 0 : setTimeout(wake, 400);
			try {
				AR = preA || air(box);
				preA = null;
				AR?.boot();
			} catch (e) {
				console.warn(e);
				AR?.end();
				AR = null;
			}
			if (!AR) {
				tryAir = false;
				scene();
				return;
			}
			settle_();
			AR.load(now_);
			AR.flip(false);
			if (fig) mirror();
		};
	// ---- the figure: outline, colour art, and one flame drawing per animation frame
	const dress = (f: any, tr: any) => {
		const { x0, y0, x1, y1 } = f,
			s = Math.min(L.mh / (y1 - y0), L.mw / (x1 - x0)),
			pw = (x1 - x0) * s + L.h * 0.34,
			ph = (y1 - y0) * s + L.h * 0.22,
			K: any = {
				s,
				pw,
				ph,
				fx: L.x - pw / 2,
				fy: L.sh - (y1 - y0) * s - L.h * 0.22,
				full: ph + Math.min(H - L.sh, L.h * 0.22),
				ox: pw / 2 - ((x0 + x1) / 2) * s,
				oy: ph - y1 * s
			},
			cw = Math.round(pw * k),
			ch = Math.round(ph * k),
			mk = () => {
				const q = document.createElement('canvas');
				q.width = cw;
				q.height = ch;
				const g = q.getContext('2d');
				g!.setTransform(s * k, 0, 0, s * k, K.ox * k, K.oy * k);
				g!.imageSmoothingQuality = 'high';
				return [q, g];
			};
		let g: any;
		[K.sil, g] = mk();
		g!.fillStyle = mixc(VOID, ground, 0.12);
		g!.fill(f.path);
		g!.save();
		g!.clip(f.path);
		g!.globalAlpha = 0.55;
		g!.strokeStyle = soft;
		g!.lineWidth = 2.6;
		g!.stroke(f.path);
		g!.restore();
		{
			const hx = (x0 + x1) / 2,
				hy = y1 - (L.h * 0.841 * 0.34) / s,
				hr = Math.max(x1 - x0, y1 - y0) * 0.8;
			[K.hot, g] = mk();
			g!.fillStyle = mixc(VOID, ground, 0.4);
			g!.fill(f.path);
			g!.save();
			g!.clip(f.path);
			const e = g!.createRadialGradient(hx, hy, 0, hx, hy, hr);
			e.addColorStop(0, '#fff');
			e.addColorStop(0.16, soft);
			e.addColorStop(0.5, alp(neon, 0.85));
			e.addColorStop(1, alp(neon, 0.22));
			g!.fillStyle = e;
			g!.fillRect(x0 - 9, y0 - 9, x1 - x0 + 18, y1 - y0 + 18);
			g!.strokeStyle = alp(soft, 0.35);
			g!.lineWidth = (L.h * 0.022) / s;
			g!.stroke(f.path);
			g!.strokeStyle = '#fff';
			g!.lineWidth = (L.h * 0.0065) / s;
			g!.stroke(f.path);
			g!.restore();
		}
		[K.white, g] = mk();
		g!.fillStyle = '#fff';
		g!.fill(f.path);
		[K.halo, g] = mk();
		const G_ = [
			[],
			[
				[0.018, 0.75, soft],
				[0.055, 1, neon]
			],
			[
				[0.02, 1, soft],
				[0.05, 1, neon],
				[0.1, 1, neon]
			],
			[
				[0.022, 1, soft],
				[0.055, 1, neon],
				[0.12, 1, neon],
				[0.12, 0.8, neon]
			]
		][tr];
		g!.setTransform(1, 0, 0, 1, 0, 0);
		for (const [bl, al, cl] of G_) {
			g!.save();
			g!.globalAlpha = al;
			g!.shadowColor = cl;
			g!.shadowBlur = bl * L.h * k;
			g!.shadowOffsetX = cw * 2;
			g!.setTransform(s * k, 0, 0, s * k, K.ox * k - cw * 2, K.oy * k);
			g!.fill(f.path);
			g!.restore();
		}
		[K.col, g] = mk();
		g!.save();
		g!.clip(f.path);
		for (const [a, b] of [
			[-2, 0],
			[2, 0],
			[0, -2],
			[0, 2],
			[0, 0]
		])
			g!.drawImage(f.art, a, b, 512, 512);
		g!.restore();
		return K;
	};
	const wear = (f: any, K: any) => {
		const { x0, y0, x1, y1 } = f,
			{ s, pw, ph, fx, fy, full } = K,
			pos = (q: any, y: string, h: any, z = 1) => {
				Object.assign(q.style, { left: fx + 'px', top: y + 'px', width: pw + 'px', height: h + 'px' });
				const a = Math.round(pw * k * z),
					b = Math.round(h * k * z);
				if (q.width !== a) q.width = a;
				if (q.height !== b) q.height = b;
			};
		fig = Object.assign(f, K);
		({ sil, halo, col } = K);
		pos(cv, fy, ph);
		pos(fv, fy, ph);
		pos($('.flm', box), fy, ph, 0.6);
		{
			const q = $('.spk', box);
			Object.assign(q.style, {
				left: L.x - (x1 - x0) * s * 0.56 + 'px',
				top: L.sh - (y1 - y0) * s * 1.04 + 'px',
				width: (x1 - x0) * s * 1.12 + 'px',
				height: (y1 - y0) * s + 'px'
			});
		}
		pos(wv, L.sh + L.h * 0.013, full - ph);
		last = '';
	};
	const build = () => {
		if (fig) wear(fig, dress(fig, tier));
	};
	// one ring for everything: the figure and the world behind it share its centre, size and clock
	const heart = () => [L.x, L.sh - L.h * 0.841 * 0.34],
		breath = () => {
			const t = getComputedStyle(cv).transform;
			return t && t !== 'none' ? new DOMMatrixReadOnly(t).d : 1;
		},
		ALL = 1e6;
	const show = (R: number, e: any) => {
		const key = (R >= ALL ? ALL : R.toFixed(1)) + '|' + e;
		if (key === last) return;
		last = key;
		const { pw, ph, fy } = fig,
			sb = R > 0 && R < ALL ? breath() : 1,
			yc = ph - (ph - (heart()[1] - fy)) / sb,
			arc = (g: any) => {
				g.setTransform(k, 0, 0, k, 0, 0);
				g.beginPath();
				g.ellipse(pw / 2, yc, R, R / sb, 0, 0, 7);
			};
		c.setTransform(1, 0, 0, 1, 0, 0);
		c.clearRect(0, 0, cv.width, cv.height);
		if (R < ALL) c.drawImage(old || sil, 0, 0);
		if (R > 0) {
			c.save();
			if (R < ALL) {
				arc(c);
				c.clip();
				c.setTransform(1, 0, 0, 1, 0, 0);
				c.clearRect(0, 0, cv.width, cv.height);
			}
			c.drawImage(col, 0, 0);
			c.restore();
			if (R < ALL) {
				c.save();
				arc(c);
				c.globalCompositeOperation = 'source-atop';
				c.strokeStyle = soft;
				c.lineWidth = 5;
				c.shadowColor = neon;
				c.shadowBlur = 22 * k;
				c.stroke();
				c.restore();
			}
		}
		fc.setTransform(1, 0, 0, 1, 0, 0);
		fc.clearRect(0, 0, fv.width, fv.height);
		fc.globalAlpha = e;
		const part = rev?.part && R < ALL;
		if (part) {
			if (oldH) fc.drawImage(oldH, 0, 0);
			if (R > 0) {
				fc.save();
				arc(fc);
				fc.clip();
				fc.setTransform(1, 0, 0, 1, 0, 0);
				fc.clearRect(0, 0, fv.width, fv.height);
				if (tier) fc.drawImage(halo, 0, 0);
				fc.restore();
			}
		} else if (tier) fc.drawImage(halo, 0, 0);
		fc.globalAlpha = 1;
	};
	// light climbs the outline from the ground up while the weather streams in
	const kindle = (t: number) => {
		const u = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2,
			w = cv.width,
			h = cv.height,
			y = h - (h - L.h * 0.1 * k) * u * 1.02;
		c.setTransform(1, 0, 0, 1, 0, 0);
		c.clearRect(0, 0, w, h);
		c.drawImage(sil, 0, 0);
		c.save();
		c.beginPath();
		c.rect(0, y, w, h - y);
		c.clip();
		c.drawImage(fig.hot, 0, 0);
		c.restore();
		if (t < 1) {
			const b = L.h * 0.07 * k,
				g = c.createLinearGradient(0, y - b * 0.15, 0, y + b);
			g.addColorStop(0, 'rgba(255,255,255,0)');
			g.addColorStop(0.15, '#fff');
			g.addColorStop(0.4, alp(soft, 0.6));
			g.addColorStop(1, alp(neon, 0));
			c.globalCompositeOperation = 'source-atop';
			c.fillStyle = g;
			c.fillRect(0, y - b * 0.15, w, b * 1.15);
			c.globalCompositeOperation = 'source-over';
		}
		fc.setTransform(1, 0, 0, 1, 0, 0);
		fc.clearRect(0, 0, fv.width, fv.height);
		if (tier) {
			fc.globalAlpha = 0.3 + 0.7 * u;
			fc.drawImage(halo, 0, 0);
			fc.globalAlpha = 1;
		}
	};
	// the reflection is painted once and swayed by the browser
	const mirror = () => {
		if (!fig || !sil) return;
		const g = wv.getContext('2d'),
			t = document.createElement('canvas');
		t.width = cv.width;
		t.height = cv.height;
		const q = t.getContext('2d');
		if (tier) q!.drawImage(halo, 0, 0);
		q!.drawImage(rev && !rev.part ? sil : col, 0, 0);
		g.clearRect(0, 0, wv.width, wv.height);
		const st = Math.max(2, Math.round(2 * k));
		for (let y = 0; y < wv.height; y += st) {
			g.globalAlpha = 0.55 * (1 - y / wv.height);
			g.drawImage(
				t,
				0,
				Math.max(0, t.height - y * 1.05 - st),
				t.width,
				st,
				AR ? 0 : Math.sin((y / k) * 0.16 + Math.sin((y / k) * 0.05) * 2) * (1.5 + (y / k) * 0.05) * k,
				y,
				t.width,
				st
			);
		}
		if (AR) AR.mirror(wv, parseFloat(wv.style.left) * k, parseFloat(wv.style.top) * k);
	};
	const far = () => {
		const [x, y] = heart();
		return Math.hypot(Math.max(x, W - x), Math.max(y, H - y)) + 20;
	};
	const draw = (now: number) => {
		if (!fig || !sil) return;
		const T = still.matches ? 9 : (now - t0) / 1000,
			g = Math.min(1, T / 0.7),
			e = +(g * g * (3 - 2 * g)).toFixed(3);
		if (gat) {
			const t = Math.min(1, Math.max(0, (now - gat.t) / gat.ms));
			kindle(t);
			AR?.gather(t * t * (3 - 2 * t));
			if (t < 1) return;
			gat = null;
			old = fig.hot;
			last = '';
			rev = burst(now);
		}
		if (!rev) return show(ALL, e);
		const v = rev,
			t = still.matches ? 1 : Math.min(1, Math.max(0, (now - v.t) / v.ms)),
			R = t >= 1 ? ALL : t <= 0 ? 0 : SNAP(t) * v.max;
		show(R, v.part ? 1 : e);
		if (v.spread) v.spread(R, t);
		if (v.turn && SNAP(t) >= 0.55) {
			const f = v.turn;
			v.turn = null;
			f();
		}
		if (t >= 1) {
			rev = null;
			old = oldH = null;
			last = '';
			show(ALL, 1);
			if (!v.part) mirror();
			v.done?.();
		}
	};
	// the same ring carried on through the world behind
	const spreadTo = (q: any, lone?: any) => {
			const prev = bg;
			if (!lone) seat0(q, prev);
			const [x, y] = heart();
			if (lone && !AR) return null;
			if (AR) {
				if (!lone) AR.flip(true);
				const mx = far() / (L.h * 0.841),
					when_ = (v: number) => {
						let a = 0,
							b = 1;
						for (let i = 0; i < 20; i++) {
							const m = (a + b) / 2;
							SNAP(m) < v ? (a = m) : (b = m);
						}
						return a * 0.4;
					};
				AR.wave(
					Array.from({ length: 24 }, (_, i) => when_(Math.min(1, ((i / 23) * 3.5) / mx))),
					lone
				);
				if (lone)
					return (R: number, t: number) => {
						if (R < ALL) {
							const [a, b] = AR.lean();
							AR.ring((x + a * 16) * k, (y + b * 8) * k, R * k, t * 0.4);
						}
					};
				return (R: number, t: number) => {
					if (R >= ALL) {
						AR.done();
						prev.remove();
						unwide();
					} else {
						const [a, b] = AR.lean();
						AR.ring((x + a * 16) * k, (y + b * 8) * k, R * k, t * 0.4, true);
					}
				};
			}
			q.plate.style.clipPath = 'circle(0px at 0 0)';
			return (R: number) => {
				if (R >= ALL) {
					q.plate.style.clipPath = '';
					prev.remove();
					unwide();
				} else
					q.plate.style.clipPath = `circle(${R / zz}px at ${L.x + (x - L.x) / zz}px ${L.sh + (y - L.sh) / zz}px)`;
			};
		},
		seat0 = (q: any, prev: any) => {
			now_ = q;
			prev.after(q.plate);
			bg = q.plate;
		};
	// the camera: 1 is the world as painted, more is closer. everything grows and shrinks about the figure's feet
	let wd: any = null,
		flipped = false;
	const zoom = (v: number) => {
			zz = v;
			if (AR) AR.zoom(v);
			else {
				bg.style.transformOrigin = `${L.x}px ${L.sh}px`;
				bg.style.transform = v === 1 ? '' : `scale(${v})`;
			}
		},
		// a Pokémon outgrowing its world: the camera draws back from the first moment of the change to the end of the ring, and the old world has scenery beyond its edges to show
		cam = (c: number) => {
			const n = c / motion.stage.zoom,
				to = (e: any, v: number) => {
					e.style.transformOrigin = `${L.x}px ${L.sh}px`;
					e.style.transform = v === 1 ? '' : `scale(${v})`;
				};
			if (AR) {
				flipped ? AR.zoom(n, c) : AR.zoom(c, 1);
				if (flipped) zz = n;
				return;
			}
			if (wd) to(wd.el, n);
			if (flipped) {
				zz = n;
				to(bg, n);
				if (wd?.old.isConnected) to(wd.old, c);
			} else to(bg, c);
		},
		unwide = () => {
			if (wd) {
				wd.el.remove();
				wd = null;
			}
		},
		pull = (w: any) => {
			const me = ++zt;
			flipped = false;
			unwide();
			if (AR) AR.wide(w);
			else {
				const g = bg.getContext('2d'),
					f = Math.min(W, H) * 0.06;
				g.save();
				g.setTransform(k, 0, 0, k, 0, 0);
				g.globalAlpha = 1;
				g.globalCompositeOperation = 'destination-out';
				for (const [x0, y0, x1, y1] of [
					[0, 0, f, 0],
					[W, 0, W - f, 0],
					[0, 0, 0, f],
					[0, H, 0, H - f]
				]) {
					const e = g.createLinearGradient(x0, y0, x1, y1);
					e.addColorStop(0, '#000');
					e.addColorStop(1, 'transparent');
					g.fillStyle = e;
					g.fillRect(0, 0, W, H);
				}
				g.restore();
				wd = { el: w.plate, old: bg };
				bg.before(w.plate);
			}
			cam(1);
			run_(motion.stage.pull, (t: number) => {
				if (me !== zt || leaving) return;
				cam(motion.stage.zoom ** (t * t * (3 - 2 * t)));
			}).then(() => {
				if (me === zt && !dead && !leaving) cam(motion.stage.zoom);
			});
		};
	const burst = (n: any) => ({ t: n, ms: motion.stage.ring, max: far(), spread: spreadTo(null, true) });
	// tier 3 flame: shapes are worked out in the background, then blended on every screen refresh
	const FN = 36,
		GW = 140,
		mw = $('.flm', box),
		mx = mw.getContext('2d');
	let job_: any = null,
		mix_ = null,
		skip = 0,
		cost = 0;
	const flames = (f: any) =>
		(f.fl ??= new Promise<void>((ok) => {
			const out: any = [],
				end = () => ok(out);
			const slow_ = () => {
				const n = out.length;
				if (dead || n >= FN) return end();
				out.push(flameGrid(f.D, n / FN, GW));
				setTimeout(slow_, 30);
			};
			try {
				const w = flameWorker();
				w.onmessage = (e) => {
					out.push(e.data);
					if (out.length === FN) {
						w.terminate();
						end();
					}
				};
				w.onerror = () => {
					w.terminate();
					out.length = 0;
					slow_();
				};
				w.postMessage([f.D, 0]);
			} catch {
				slow_();
			}
		}));
	const flick = (now: number) => {
		if (!mx) return;
		if (tier !== 3 || still.matches || !fig || !sil) {
			if (job_) {
				job_ = null;
				mx.setTransform(1, 0, 0, 1, 0, 0);
				mx.clearRect(0, 0, mw.width, mw.height);
			}
			return;
		}
		if (job_?.f !== fig) {
			const me = { f: fig, g: null, t: 0 };
			job_ = me;
			flames(fig).then((g: any) => {
				if (job_ === me) {
					me.g = g;
					me.t = performance.now();
				}
			});
		}
		if (!job_.g) return;
		if (cost > 12 && (skip ^= 1)) return;
		const q0 = performance.now(),
			{ ox, oy, s } = fig,
			z = k * 0.6,
			u = ((((now / 5400) % 1) + 1) % 1) * FN,
			i = Math.floor(u),
			f = u - i,
			w = [
				(1 - f) ** 3 / 6,
				(3 * f ** 3 - 6 * f * f + 4) / 6,
				(-3 * f ** 3 + 3 * f * f + 3 * f + 1) / 6,
				f ** 3 / 6
			],
			K = w.map((_, d) => job_.g[(i + d + FN - 1) % FN]),
			N = GW * GW;
		mix_ ??= [new Float32Array(N), new Float32Array(N)];
		const al = Math.min(1, Math.max(0, (now - job_.t) / 900));
		mx.setTransform(1, 0, 0, 1, 0, 0);
		mx.clearRect(0, 0, mw.width, mw.height);
		mx.setTransform(s * z, 0, 0, s * z, ox * z, oy * z);
		for (let l = 0; l < 2; l++) {
			const G = mix_[l],
				[a, b, c, d] = K.map((g) => g[l]);
			for (let n = 0; n < N; n++) G[n] = a[n] * w[0] + b[n] * w[1] + c[n] * w[2] + d[n] * w[3];
			mx.globalAlpha = al * [0.24, 0.4][l];
			mx.fillStyle = FC[l];
			mx.fill(outline(G, GW, GW, 0, (x: number, y: number) => [x * 5 - 94, y * 5 - 124]));
		}
		cost += (performance.now() - q0 - cost) * 0.1;
	};
	// Dynamax: storm clouds turn above the figure
	const storm = (on: boolean) => {
		const q = $('.storm', box);
		if (!on) {
			if (q.firstChild) {
				q.classList.add('up');
				setTimeout(() => {
					if (q.classList.contains('up')) {
						q.innerHTML = '';
						q.classList.remove('up');
					}
				}, 1500);
			}
			return;
		}
		q.classList.remove('up');
		q.style.setProperty('--c1', mix2(mid, neon, 0.12));
		q.style.setProperty('--c2', mix2(ground, neon, 0.62));
		const cloud = (s: number, n: number) => {
			let d = '',
				z = s;
			const R = () => (z = (z * 16807) % 2147483647) / 2147483647;
			for (let i = 0; i < n; i++) {
				const r = 5 + R() * 7,
					x = -10 + (i * 120) / n,
					y = 8 + R() * 7;
				d += `M${(x - r).toFixed(1)} ${y.toFixed(1)}a${r.toFixed(1)} ${(r * 0.62).toFixed(1)} 0 1 0 ${(r * 2).toFixed(1)} 0a${r.toFixed(1)} ${(r * 0.62).toFixed(1)} 0 1 0 ${(-r * 2).toFixed(1)} 0`;
			}
			return `<svg viewBox="0 0 100 26" preserveAspectRatio="none"><path fill="currentColor" d="M-20-9h140V8H-20z${d}"/></svg>`;
		};
		q.innerHTML = cloud(77, 16) + cloud(431, 13);
	};
	// a few quiet twinkles around a shiny
	const shine = (on: any) => {
		const q = $('.spk', box);
		q.innerHTML =
			on && fig
				? Array.from(
						{ length: 13 },
						(_, i) =>
							`<svg viewBox="0 0 24 24" style="left:${8 + ((i * 61.8) % 84)}%;top:${4 + ((i * 38.2 + 11) % 80)}%;--z:${(0.55 + ((i * 0.37) % 1) * 0.8).toFixed(2)};animation-delay:${-(i * 1.13).toFixed(2)}s"><path fill="#fff" d="M12 0l1.900 10.100L24 12l-10.100 1.900L12 24l-1.900-10.100L0 12l10.100-1.900z"/></svg>`
					).join('')
				: '';
	};
	const tick = (n: number) => {
		if (dead) return;
		raf = 0;
		if (leaving) {
			flick(n);
			raf = requestAnimationFrame(tick);
			return;
		}
		if (on && trans) trans(n);
		if (on && fig) {
			draw(n);
			flick(n);
		}
		if (on && AR) {
			const d = ltk ? n - ltk : 16;
			if (!AR.frame(d)) {
				if (!busy && !trans && !rev) rest();
			} else {
				const [a, b] = AR.lean(),
					v = (a * 16).toFixed(1) + 'px';
				if (v !== box.__lx) {
					box.__lx = v;
					box.style.setProperty('--lx', v);
					box.style.setProperty('--ly', (b * 8).toFixed(1) + 'px');
				}
			}
		}
		ltk = on ? n : 0;
		if (on && !still.matches) raf = requestAnimationFrame(tick);
	};
	const all = () => {
		lay();
		scene();
		build();
		if (fig) mirror();
		if (still.matches && fig) {
			draw(0);
		}
	};
	const io = new IntersectionObserver((e) => {
		on = e[0].isIntersecting;
		if (on && !raf && !dead) raf = requestAnimationFrame(tick);
	});
	io.observe(box);
	if (from) raf = requestAnimationFrame(tick);
	let rt: any;
	const ro = new ResizeObserver(() => {
		clearTimeout(rt);
		rt = setTimeout(() => {
			if (
				dead ||
				!W ||
				(box.clientWidth === Math.round(W) &&
					(L.tall ? Math.abs(box.clientHeight - H) < 2 : IH === innerHeight && box.clientHeight <= H))
			)
				return;
			ready_ = null;
			if (busy || trans) return setTimeout(() => dead || all(), 1500);
			all();
		}, 120);
	});
	ro.observe(box);
	// four-pointed sparkles, as in the games
	const star = (x: number, y: number, z: number) => {
		mc.beginPath();
		for (let i = 0; i < 8; i++) {
			const a = (i * Math.PI) / 4,
				q = i % 2 ? z * 0.16 : z;
			mc[i ? 'lineTo' : 'moveTo'](x + Math.sin(a) * q, y - Math.cos(a) * q);
		}
		mc.closePath();
		mc.fill();
	};
	const run_ = (ms: number, fn: any) =>
		new Promise<void>((ok) => {
			const a = performance.now();
			const f = (n: number) => {
				if (dead) return ok();
				const t = Math.min(1, Math.max(0, (n - a) / ms));
				fn(t);
				t < 1 ? requestAnimationFrame(f) : ok();
			};
			requestAnimationFrame(f);
		});
	const wipe = () => {
			mc.setTransform(1, 0, 0, 1, 0, 0);
			mc.clearRect(0, 0, mv.width, mv.height);
			mc.setTransform(k, 0, 0, k, 0, 0);
		},
		over = () => {
			mv.width = Math.round(W * k);
			mv.height = Math.round(L.sh * 1.02 * k);
			mv.style.height = L.sh * 1.02 + 'px';
		};
	const morph = (a: any, f: any, K: any, n0: any, s0: any) => {
		f.s = K.s;
		const c = [neon, soft],
			st = Math.max(5, L.h / 170),
			gw = Math.ceil(Math.max((a.x1 - a.x0) * a.s, (f.x1 - f.x0) * f.s) / st + 30),
			gh = Math.ceil(Math.max((a.y1 - a.y0) * a.s, (f.y1 - f.y0) * f.s) / st + 26),
			X0 = L.x - (gw * st) / 2,
			Y0 = L.sh - (gh - 7) * st;
		const grid = (q: any) => {
				const g = new Float32Array(gw * gh).fill(99);
				for (let y = 1; y < gh - 1; y++)
					for (let x = 1; x < gw - 1; x++) {
						const u = ((X0 + x * st - L.x) / q.s + (q.x0 + q.x1) / 2 + 128) / 2,
							v = ((Y0 + y * st - L.sh) / q.s + q.y1 + 128) / 2,
							cu = Math.min(382, Math.max(0, u)),
							cw = Math.min(382, Math.max(0, v)),
							i = cu | 0,
							j = cw | 0,
							p = cu - i,
							z = cw - j,
							o = j * 384 + i;
						g[y * gw + x] =
							((q.D[o] * (1 - p) + q.D[o + 1] * p) * (1 - z) +
								(q.D[o + 384] * (1 - p) + q.D[o + 385] * p) * z +
								Math.hypot(u - cu, v - cw) * 2) *
							q.s;
					}
				return g;
			},
			A = grid(a),
			B = grid(f),
			G = new Float32Array(gw * gh),
			X = (x: number, y: number) => [X0 + x * st, Y0 + y * st],
			cy = L.sh - L.mh * 0.5;
		return (t: number) => {
			const z = Math.min(1, Math.max(0, (t - 0.78) / 0.2)),
				fin = z * z * (3 - 2 * z),
				m = Math.min(1, Math.max(0, (t - 0.16) / 0.66)),
				e = m * m * (3 - 2 * m),
				sw = Math.sin(Math.PI * m);
			for (let i = 0; i < G.length; i++) {
				const y = (i / gw) | 0,
					x = i % gw;
				G[i] =
					A[i] +
					(B[i] - A[i]) * e +
					Math.sin(x * 0.23 + t * 17) * Math.sin(y * 0.19 - t * 13) * st * 2.2 * sw;
			}
			wipe();
			const cl = mix2(n0, c[0], e);
			mc.globalAlpha = 0.7 * Math.min(1, t * 4) * (1 - fin);
			mc.fillStyle = cl;
			for (let i = 0; i < 16; i++) {
				const an = (i * Math.PI) / 8 + t * 1.1,
					l = L.h * (0.35 + 0.5 * t + 0.14 * (i % 3)),
					w = 0.035 + 0.03 * (i % 2);
				mc.beginPath();
				mc.moveTo(L.x, cy);
				mc.lineTo(L.x + Math.cos(an - w) * l, cy + Math.sin(an - w) * l);
				mc.lineTo(L.x + Math.cos(an + w) * l, cy + Math.sin(an + w) * l);
				mc.fill();
			}
			mc.globalAlpha = Math.min(1, t * 8);
			for (const [lv, q] of [
				[st * (3 + 9 * sw), cl],
				[st * (1.4 + 4 * sw), mix2(s0, c[1], e)],
				[0, '#ffffff']
			]) {
				mc.globalAlpha = Math.min(1, t * 8) * (1 - fin);
				mc.fillStyle = q;
				mc.fill(outline(G, gw, gh, lv, X));
			}
			if (fin > 0) {
				mc.save();
				mc.globalAlpha = 1;
				mc.translate(K.fx + K.ox, K.fy + K.oy);
				mc.scale(K.s, K.s);
				mc.globalAlpha = Math.min(1, fin * 1.6);
				mc.fillStyle = '#fff';
				mc.fill(f.path);
				mc.restore();
			}
			mc.globalAlpha = 1;
		};
	};
	const grab = () => [neon, soft, ground, world, mid, type, giant, L],
		lend = (a: any[]) => {
			[neon, soft, ground, world, mid, type, giant, L] = a;
		},
		prepare = (id: string, look: any, flip: number, sh: any, ty: any, tr: any, gi: any) => {
			const key = [id, !!sh, !!gi, W, H, innerHeight].join();
			if (ready_?.key === key) return ready_.p;
			const job: any = (ready_ = { key });
			job.p = (async () => {
				const f0 = await make(id, flip, sh);
				if (!f0 || dead) return null;
				const f = { ...f0 },
					o = grab();
				giant = !!gi;
				lay();
				const pl_ = look(f.hue);
				pal(pl_);
				type = ty;
				const ctx = grab();
				lend(o);
				const under = (fn: any, c_ = ctx) => {
					const o = grab();
					lend(c_);
					try {
						return fn();
					} finally {
						lend(o);
					}
				};
				const z = under(() => paintS());
				let r;
				while (!(r = under(() => z.next())).done) {
					if (!still.matches) await frame_();
					if (dead) return null;
				}
				const K = under(() => dress(f, tr));
				if (!still.matches) await frame_();
				if (!dead && AR && ready_ === job && !rev && !trans && !gat) AR.load(r.value);
				let w = null;
				if (gi && !o[6] && !still.matches) {
					const z = under(() => paintS(true), o);
					let v;
					while (!(v = under(() => z.next(), o)).done) {
						await frame_();
						if (dead) return null;
					}
					w = v.value;
					if (AR && !rev && !trans && !gat) AR.wide(w, true);
				}
				return { f, K, q: r.value, w, ctx, pal: pl_ };
			})();
			return job.p;
		};
	const change = async (
		id: any,
		look: any,
		flip: any,
		sh: any,
		ty: any,
		big: any,
		tr: any,
		gi: number,
		turn: any
	) => {
		if (busy || dead) return false;
		hold(true);
		for (
			const w = performance.now();
			!dead && !leaving && (!fig || rev || trans || gat) && performance.now() - w < 4000;
		)
			await frame_();
		if (!fig || rev || trans || gat || dead || leaving) {
			hold(false);
			return false;
		}
		const Rd = await prepare(id, look, flip, sh, ty, tr, gi);
		ready_ = null;
		if (!Rd || dead) {
			hold(false);
			return false;
		}
		const { f, K, q } = Rd,
			a = fig,
			n0 = neon,
			s0 = soft,
			parts = [cv, fv, wv, $('.flm', box)],
			grow = !!gi && !giant,
			shrink = giant && !gi;
		zt++;
		if (zz !== 1) zoom(1);
		if (giant && gi !== 1) storm(false);
		lend(Rd.ctx);
		if (AR) AR.load(q);
		if (!still.matches) await frame_();
		if (dead) return false;
		if (grow && Rd.w) pull(Rd.w);
		if (still.matches) {
			tier = tr;
			flamec();
			seat(q);
			shine(sh);
			storm(gi === 1);
			wear(f, K);
			turn(Rd.pal);
			draw(0);
			hold(false);
			return true;
		}
		const go = (o: any, h: any) =>
			new Promise<void>((done) => {
				tier = tr;
				flamec();
				shine(sh);
				if (gi === 1) storm(true);
				wear(f, K);
				old = o;
				oldH = h;
				zz = 1;
				flipped = true;
				const spread = spreadTo(q);
				rev = {
					t: performance.now(),
					ms: motion.stage.ring,
					max: far(),
					part: true,
					spread,
					turn: () => {
						turn(Rd.pal);
						if (!AR) mirror();
					},
					done
				};
				if (AR) mirror();
				draw(performance.now());
			});
		over();
		const flm = $('.flm', box);
		if (big) {
			const step = morph(a, f, K, n0, s0),
				b0 = breath();
			mv.style.transformOrigin = `${L.x}px ${L.sh}px`;
			parts.forEach((q) => {
				q.style.transition = 'opacity .16s';
			});
			let hid = false;
			await run_(motion.stage.morph, (t: number) => {
				step(t);
				if (shrink) zoom(motion.stage.zoom ** -(t * t * (3 - 2 * t)));
				mv.style.transform = `scaleY(${1 + (b0 - 1) * (1 - Math.min(1, t * 2.5))})`;
				if (t > 0.1 && !hid) {
					hid = true;
					parts.forEach((q) => (q.style.opacity = 0));
				}
			});
			if (dead) return false;
			parts.forEach((q) => {
				q.style.transition = 'none';
			});
			cv.getAnimations?.().forEach((z: any) => (z.currentTime = 0));
			cv.style.opacity = fv.style.opacity = wv.style.opacity = '';
			const d = go(K.white, null);
			wipe();
			await d;
		} else {
			flm.style.transition = 'opacity .16s';
			flm.style.opacity = 0;
			const R = [...Array(sh ? 12 : 0)].map((_, i) => ({
					a: i * 2.4,
					r: 0.25 + 0.75 * ((i * 0.618) % 1),
					z: 0.5 + ((i * 0.37) % 1),
					d: 0.34 + ((i * 0.29) % 1) * 0.3
				})),
				d = go(a.col.width === K.col.width && a.col.height === K.col.height ? a.col : null, a.halo);
			await Promise.all([
				d,
				run_(sh ? 1000 : 420, (t: number) => {
					wipe();
					for (const q of R) {
						const u = Math.min(1, Math.max(0, (t - q.d) / 0.36)),
							z = Math.sin(Math.PI * u) * L.h * 0.032 * q.z;
						if (z <= 0) continue;
						const d = q.r * (0.75 + 0.35 * u),
							x = L.x + Math.cos(q.a) * L.mw * 0.62 * d,
							y = L.sh - L.mh * 0.52 + Math.sin(q.a) * L.mh * 0.6 * d;
						mc.fillStyle = neon;
						star(x, y, z * 1.35);
						mc.fillStyle = '#fff';
						star(x, y, z);
					}
				})
			]);
			wipe();
		}
		flm.style.transition = 'opacity .5s';
		flm.style.opacity = '';
		mv.width = mv.height = 1;
		mv.style.transform = '';
		hold(false);
		return true;
	};
	const draw0 = () => {
		c.setTransform(1, 0, 0, 1, 0, 0);
		c.clearRect(0, 0, cv.width, cv.height);
		c.drawImage(sil, 0, 0);
		last = '';
	};
	const reveal = (d: number) => {
		t0 = performance.now();
		last = '';
		box.classList.add('lit');
		shine(shiny);
		setTimeout(mirror);
		if (still.matches) {
			draw(t0);
			return;
		}
		gat = { t: t0 + d, ms: motion.stage.gather };
	};
	const diag = (p: number, dir: number) => {
		const sl = H * 0.24,
			x = dir > 0 ? W + sl - p * (W + 2 * sl) : -sl + p * (W + 2 * sl);
		return [x + sl * 0.5 * 1, x - sl * 0.5];
	};
	(async () => {
		if (dead) return;
		land = dex.land(world);
		lay();
		// coming from another Pokémon: its world keeps living while this one is made ready, then this one sweeps across it
		if (from?.wipe) {
			const [q, f] = await Promise.all([sceneSlow(), make(P.id, flip, shiny)]);
			if (dead) return;
			if (f) {
				const g = { ...f },
					K = dress(g, tier);
				await frame_();
				if (dead) return;
				wear(g, K);
			}
			seat(q);
			AR.load(q);
			prep = false;
			const G = from.ghost,
				mine = [cv, fv, $('.flm', box), $('.who', box), $('.mini', box)],
				rc = mine.map((e) => {
					const a = box.getBoundingClientRect(),
						b =
							e === cv || e === fv || e.className === 'flm'
								? { left: a.left + parseFloat(e.style.left || 0), top: a.top + parseFloat(e.style.top || 0) }
								: e.getBoundingClientRect();
					return [b.left - a.left, b.top - a.top];
				});
			if (fig) {
				t0 = performance.now() - 700;
				rev = { t: 1e12, ms: 1, max: 1 };
				last = '';
				draw(performance.now());
				mirror();
			}
			box.classList.remove('pre');
			AR.flip(true);
			const s0 = performance.now(),
				dir = from.dir;
			await new Promise<void>((done) => {
				const poly = (x0: number, x1: number, ox: number, oy: number, neu: boolean) => {
					const e = dir > 0 === neu ? W + 400 : -400;
					return `polygon(${x0 - ox}px ${-oy}px,${e - ox}px ${-oy}px,${e - ox}px ${H - oy}px,${x1 - ox}px ${H - oy}px)`;
				};
				trans = (n: number) => {
					const t = Math.min(1, Math.max(0, (n - s0) / motion.stage.wipe)),
						p = t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2,
						[a, b] = diag(p, dir);
					if (t >= 1 || dead) {
						trans = null;
						AR?.done();
						G.remove();
						mine.forEach((e) => (e.style.clipPath = ''));
						done();
						return;
					}
					AR?.diag(a * k, b * k, dir);
					G.style.clipPath = poly(a, b, 0, 0, false);
					mine.forEach((e, i) => (e.style.clipPath = poly(a, b, rc[i][0], rc[i][1], true)));
				};
				trans(s0);
			});
			from.stop();
			if (dead || leaving) return;
			if (fig) reveal(60);
			return;
		}
		scene();
		if (from) settle_();
		const f = await make(P.id, flip, shiny);
		if (dead || !f) return;
		const g = { ...f };
		wear(g, dress(g, tier));
		if (preA && !still.matches) {
			draw0();
			for (const w = performance.now(); !dead && !preA.warm() && performance.now() - w < 900;) await frame_();
			if (dead) return;
			if (preA.warm())
				try {
					AR = preA;
					preA = null;
					AR.boot();
					settle_();
					AR.load(now_);
					AR.flip(false);
				} catch (e) {
					console.warn(e);
					AR?.end();
					AR = null;
					tryAir = false;
					box.classList.remove('alive');
					scene();
				}
		}
		reveal(360);
		setTimeout(() => (window.requestIdleCallback || setTimeout)(wake), 1400);
		if (still.matches) draw(0);
	})().catch((e) => console.warn(e));
	hooks.__stage = {
		ready: () => !!sil && !trans,
		air: () => AR && AR.nm,
		rest,
		busy: () => busy || !!rev || !!trans || !!gat,
		rev: () => rev
	};
	return {
		pulse: () => AR?.pulse(),
		change,
		prep: (id: any, look: any, flip: any, sh: any, ty: any, big: any, tr: any, gi: any) => {
			if (!busy && !dead && !leaving)
				prepare(id, look, flip, sh, ty, tr, gi).catch((e: any) => console.warn(e));
		},
		prepared: () => !!ready_,
		calm: () => !!fig && !busy && !rev && !trans && !gat,
		live: () => !!AR,
		busy: () => busy,
		hue: async () => {
			while (!fig && !dead) await new Promise((q) => setTimeout(q, 60));
			return fig?.hue;
		},
		destroy: () => {
			if (leaving) return;
			dead = true;
			AR?.end();
			preA?.end();
			cancelAnimationFrame(raf);
			io.disconnect();
			ro.disconnect();
		},
		// hand the living background, and a picture of this Pokémon, to the next page
		give: (wipe: any, dir: any) => {
			if (trans) trans(1e15);
			if (gat) {
				gat = null;
				old = null;
				last = '';
				show(0, 1);
			}
			if (!AR || busy || dead || still.matches) return null;
			leaving = true;
			if (prep) {
				dead = true;
				cancelAnimationFrame(raf);
				io.disconnect();
				ro.disconnect();
				const A = AR;
				AR = null;
				if (!wipe || !from.wipe) {
					from.stop();
					return { ...from, AR: A, wipe: false };
				}
				return { ...from, AR: A, dir };
			}
			io.disconnect();
			ro.disconnect();
			const A = AR,
				o: any = {
					AR: A,
					wipe,
					dir,
					lx: box.style.getPropertyValue('--lx'),
					ly: box.style.getPropertyValue('--ly'),
					stop: () => {
						dead = true;
						cancelAnimationFrame(raf);
					}
				};
			AR = null;
			if (wipe) {
				const g = (o.ghost = document.createElement('div'));
				g.className = 'ghost';
				g.setAttribute('aria-hidden', 'true');
				g.inert = true;
				const D = getComputedStyle(document.documentElement);
				['--neon', '--neon-soft', '--ground', '--mid'].forEach((p) =>
					g.style.setProperty(p, D.getPropertyValue(p))
				);
				const el = [
						fv,
						cv,
						$('.flm', box),
						$('.spk', box),
						$('.storm', box),
						$('.who', box),
						$('.mini', box)
					],
					tm = [cv, fv].map((e) => e.getAnimations?.()[0]?.currentTime),
					z = $('.who', box).getBoundingClientRect(),
					y = box.getBoundingClientRect();
				g.append(...el);
				Object.assign($('.who', g).style, {
					position: 'absolute',
					left: z.left - y.left + 'px',
					top: z.top - y.top + 'px',
					width: z.width + 'px'
				});
				o.wake = () =>
					[cv, fv].forEach((e, i) => {
						const a = e.getAnimations?.()[0];
						if (a && tm[i] != null) a.currentTime = tm[i];
					});
				if (!raf) raf = requestAnimationFrame(tick);
			} else o.stop();
			return o;
		}
	};
}
