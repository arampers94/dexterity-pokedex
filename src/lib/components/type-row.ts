import { plate } from '#lib/components/plate.ts';
import { NEO } from '#lib/data/look.ts';
import { rgb } from '#lib/engine/shared/color.ts';
import { still } from '#lib/util/dom.ts';
import { motion } from '#lib/motion.ts';

export const typeRow = (box: any, list: any[], first: any) => {
	const now = box._t || [],
		html = (t: string, i: number) =>
			`<span class="ts">${plate(t).replace('style="', `style="--i:${i};`)}</span>`;
	box._stop?.();
	if (first || !now.length || still.matches) {
		box.innerHTML = list.map(html).join('');
		box._t = list;
		return;
	}
	const n = Math.max(now.length, list.length),
		ch = [...Array(n).keys()].filter((i) => now[i] !== list[i]);
	box._t = list;
	if (!ch.length) return;
	const J: any = [];
	let raf = 0;
	box._stop = () => {
		cancelAnimationFrame(raf);
		box._stop = null;
		box.innerHTML = list.map(html).join('');
		box.classList.add('set');
	};
	box.classList.add('set');
	ch.forEach((i, k) => {
		let s = box.children[i];
		const a = now[i],
			b = list[i],
			w0 = s ? s.offsetWidth : 0;
		if (!s) {
			s = document.createElement('span');
			s.className = 'ts';
			box.append(s);
		}
		// measure the plate that is coming
		const m = document.createElement('span');
		m.className = 'ts';
		m.style.cssText = 'position:absolute;visibility:hidden';
		if (b) m.innerHTML = html(b, i).replace(/^<span class="ts">|<\/span>$/g, '');
		box.append(m);
		const w1 = b ? m.offsetWidth : 0,
			h = (b ? m : s).offsetHeight;
		m.remove();
		const w = Math.max(w0, w1),
			wp = w1 || w0,
			pd = 64,
			z = Math.min(devicePixelRatio || 1, 2),
			cv = document.createElement('canvas');
		cv.width = (w + pd * 2) * z;
		cv.height = (h + pd * 2) * z;
		cv.className = 'tsx';
		cv.setAttribute('aria-hidden', 'true');
		cv.style.cssText = `left:${-pd}px;top:${-pd}px;width:${w + pd * 2}px;height:${h + pd * 2}px`;
		const A = NEO[a || b],
			B = NEO[b || a],
			q = h * 0.19,
			R = Math.random,
			P = Array.from({ length: Math.round((wp * h) / 20) }, () => {
				const v = R(),
					y = v * h,
					x = q * (1 - v) + R() * (wp - q),
					dx = (x - wp / 2) / wp,
					dy = (y - h / 2) / h,
					an = Math.atan2(dy * h + (R() - 0.5) * h, dx * wp + (R() - 0.5) * wp * 0.5),
					d = 14 + R() * R() * 62;
				return {
					x,
					y,
					X: Math.cos(an) * d,
					Y: Math.sin(an) * d * 0.75 - 8 - R() * 26,
					r: 1.6 + R() * R() * 4.6,
					l: 0.45 + R() * 0.55,
					o: R() * 0.14,
					k: R() * 6.283,
					c: Math.floor(R() * 3)
				};
			});
		J.push({
			s,
			a,
			b,
			w0,
			w1,
			w,
			h,
			pd,
			z,
			cv,
			g: cv.getContext('2d'),
			P,
			q,
			A,
			B,
			S: ['#ffffff', B[1], B[0]].map(glow),
			at: k * motion.types.apart,
			i,
			st: 0
		});
	});
	const t0 = performance.now(),
		F = motion.types.fill,
		HO = motion.types.hold,
		K = motion.types.scatter,
		tick = (n: number) => {
			let live = false;
			for (const j of J) {
				const t = n - t0 - j.at;
				if (j.st === 3) continue;
				live = true;
				if (t < 0) continue;
				const { g, h, pd, z, q, s } = j,
					W0 = j.a ? j.w0 : j.w1,
					W1 = j.b ? j.w1 : j.w0,
					wk = Math.min(1, Math.max(0, (t - F) / HO)),
					w = W0 + (W1 - W0) * wk * wk * (3 - 2 * wk),
					shape = () => {
						g.beginPath();
						g.moveTo(q, 0);
						g.lineTo(w, 0);
						g.lineTo(w - q, h);
						g.lineTo(0, h);
						g.closePath();
					};
				if (!j.st) {
					j.st = 1;
					s.append(j.cv);
					if (!j.a)
						s.animate([{ width: '0px' }, { width: j.w1 + 'px' }], {
							duration: F * 0.6,
							easing: 'ease-out',
							fill: 'forwards'
						});
				}
				g.setTransform(z, 0, 0, z, pd * z, pd * z);
				g.globalCompositeOperation = 'source-over';
				g.clearRect(-pd, -pd, j.w + pd * 2, h + pd * 2);
				if (t >= F && j.st === 1 && j.a) {
					const o = s.querySelector('.plate');
					if (o) o.style.visibility = 'hidden';
					if (j.b) {
						s.style.width = w + 'px';
					}
				}
				if (t < F + HO) {
					const u = Math.min(1, t / F),
						e = u * u * (3 - 2 * u);
					// the halo grows with the light inside
					g.save();
					g.globalAlpha = e;
					g.shadowColor = j.B[0];
					g.shadowBlur = (8 + 20 * e) * z;
					g.fillStyle = j.B[1];
					shape();
					g.fill();
					g.restore();
					g.save();
					shape();
					g.clip();
					g.globalAlpha = 1;
					if (e < 1 && j.a) {
						g.globalCompositeOperation = 'destination-out';
						g.globalAlpha = 1 - e;
						g.fillRect(-2, -2, w + 4, h + 4);
						g.globalCompositeOperation = 'source-over';
						g.globalAlpha = 1;
					}
					const r = w * (0.06 + 0.95 * e),
						m = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, r);
					m.addColorStop(0, `rgba(255,255,255,${Math.min(1, u * 2.4)})`);
					m.addColorStop(0.55, `rgba(255,255,255,${Math.min(1, u * 1.7)})`);
					m.addColorStop(1, 'rgba(255,255,255,0)');
					g.fillStyle = m;
					g.fillRect(0, 0, w, h);
					g.globalAlpha = Math.max(0, (u - 0.55) / 0.45) ** 1.4;
					g.fillStyle = '#fff';
					g.fillRect(0, 0, w, h);
					g.restore();
					continue;
				}
				if (j.st === 1) {
					j.st = 2;
					s.getAnimations().forEach((x: any) => x.cancel());
					s.querySelector('.plate')?.remove();
					if (j.b)
						s.insertAdjacentHTML('afterbegin', html(j.b, j.i).replace(/^<span class="ts">|<\/span>$/g, ''));
					s.style.width = '';
					if (!j.b)
						s.animate([{ width: j.w0 + 'px' }, { width: '0px' }], {
							duration: motion.types.narrow,
							easing: motion.ease.narrow,
							fill: 'forwards'
						});
				}
				const u = (t - F - HO) / K;
				if (u >= 1) {
					j.st = 3;
					j.cv.remove();
					if (!j.b) s.remove();
					continue;
				}
				const f = Math.max(0, 1 - u / 0.26);
				if (f) {
					g.save();
					g.globalAlpha = f * f;
					g.shadowColor = j.B[0];
					g.shadowBlur = 28 * z * f;
					g.fillStyle = '#fff';
					shape();
					g.fill();
					g.restore();
				}
				g.globalCompositeOperation = 'lighter';
				for (const p of j.P) {
					const v = (u - p.o) / p.l;
					if (v >= 1) continue;
					const y = Math.max(0, v),
						e = 1 - (1 - y) ** 3,
						r = p.r * (1.25 - 0.75 * y) * 2.6,
						x = p.x + p.X * e + Math.sin(p.k + y * 4) * 5 * y;
					g.globalAlpha = (1 - y) ** 1.3 * (0.72 + 0.28 * Math.sin(p.k + u * 26)) * Math.min(1, 0.35 + u * 7);
					g.drawImage(j.S[p.c], x - r, p.y + p.Y * e - r, r * 2, r * 2);
				}
			}
			if (live && box.isConnected) raf = requestAnimationFrame(tick);
			else box._stop && (box._stop = null);
		};
	raf = requestAnimationFrame(tick);
};

const glows: Record<string, HTMLCanvasElement> = {};
export const glow = (c: string) =>
	(glows[c] ??= (() => {
		const q = document.createElement('canvas');
		q.width = q.height = 32;
		const g = q.getContext('2d'),
			[a, b, d] = rgb(c),
			m = g!.createRadialGradient(16, 16, 0, 16, 16, 16);
		m.addColorStop(0, '#fff');
		m.addColorStop(0.22, `rgb(${a},${b},${d})`);
		m.addColorStop(0.5, `rgba(${a},${b},${d},.34)`);
		m.addColorStop(1, `rgba(${a},${b},${d},0)`);
		g!.fillStyle = m;
		g!.fillRect(0, 0, 32, 32);
		return q;
	})());
