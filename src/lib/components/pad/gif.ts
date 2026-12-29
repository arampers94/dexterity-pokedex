import { S, slow } from '#lib/api/art.ts';
import { dlg } from '#lib/components/pad/dialog.ts';
import { padPx } from '#lib/components/pad/forms.ts';
import { still } from '#lib/util/dom.ts';

export const padGif = async (u: string) => {
	const B = new Uint8Array(
			await (await fetch(u).then((r) => (r.ok ? r : Promise.reject(Error('gif'))))).arrayBuffer()
		),
		W = B[6] | (B[7] << 8),
		H = B[8] | (B[9] << 8),
		fr = [],
		dl = [];
	let p = 13,
		tb = null,
		tr = -1,
		ds = 0,
		d = 100;
	const tab = (n: number) => {
			const t = B.subarray(p, p + n * 3);
			p += n * 3;
			return t;
		},
		skip = () => {
			while (B[p]) p += B[p] + 1;
			p++;
		};
	if (B[10] & 128) tb = tab(2 << (B[10] & 7));
	let px = new Uint8ClampedArray(W * H * 4);
	while (p < B.length && B[p] !== 59) {
		if (B[p] === 33) {
			if (B[p + 1] === 249) {
				const f = B[p + 3];
				ds = (f >> 2) & 7;
				d = (B[p + 4] | (B[p + 5] << 8)) * 10 || 100;
				tr = f & 1 ? B[p + 6] : -1;
			}
			p += 2;
			skip();
			continue;
		}
		if (B[p] !== 44) break;
		const X = B[p + 1] | (B[p + 2] << 8),
			Y = B[p + 3] | (B[p + 4] << 8),
			w = B[p + 5] | (B[p + 6] << 8),
			h = B[p + 7] | (B[p + 8] << 8),
			f = B[p + 9];
		p += 10;
		const C = f & 128 ? tab(2 << (f & 7)) : tb,
			mn = B[p++],
			out = new Uint8Array(w * h),
			pre = new Int16Array(4097),
			suf = new Uint8Array(4097),
			st = new Uint8Array(4097),
			cl = 1 << mn;
		let n = B[p++],
			sz = mn + 1,
			nx = cl + 2,
			ol = -1,
			fi = 0,
			bt = 0,
			bi = 0,
			o = 0;
		for (let q = 0; q < cl; q++) suf[q] = q;
		for (let end = false; !end && o < out.length;) {
			while (bi < sz) {
				if (!n) {
					n = B[p++];
					if (!n) {
						end = true;
						p--;
						break;
					}
				}
				bt |= B[p++] << bi;
				bi += 8;
				n--;
			}
			if (end) break;
			let c = bt & ((1 << sz) - 1);
			bt >>>= sz;
			bi -= sz;
			if (c === cl) {
				sz = mn + 1;
				nx = cl + 2;
				ol = -1;
				continue;
			}
			if (c === cl + 1) break;
			const c0 = c;
			let k = 0;
			if (ol >= 0 && c >= nx) {
				st[k++] = fi;
				c = ol;
			}
			while (c >= cl) {
				st[k++] = suf[c];
				c = pre[c];
			}
			fi = suf[c];
			st[k++] = fi;
			while (k && o < out.length) out[o++] = st[--k];
			if (ol >= 0 && nx < 4096) {
				pre[nx] = ol;
				suf[nx++] = fi;
				if (nx === 1 << sz && sz < 12) sz++;
			}
			ol = c0;
		}
		p += n;
		skip();
		const old = ds === 3 ? px.slice() : null,
			row = [];
		if (f & 64)
			for (const [a, b] of [
				[0, 8],
				[4, 8],
				[2, 4],
				[1, 2]
			])
				for (let y = a; y < h; y += b) row.push(y);
		for (let y = 0, q = 0; y < h; y++) {
			let z = ((Y + (row[y] ?? y)) * W + X) * 4;
			for (let x = 0; x < w; x++, z += 4) {
				const c = out[q++];
				if (c !== tr) {
					px[z] = C![c * 3];
					px[z + 1] = C![c * 3 + 1];
					px[z + 2] = C![c * 3 + 2];
					px[z + 3] = 255;
				}
			}
		}
		fr.push(new ImageData(px.slice(), W, H));
		dl.push(Math.max(20, d));
		if (old) px = old;
		else if (ds === 2) for (let y = Y; y < Y + h; y++) px.fill(0, (y * W + X) * 4, (y * W + X + w) * 4);
		tr = -1;
		ds = 0;
		if (fr.length % 8 === 0) await new Promise((r) => setTimeout(r));
	}
	if (!fr.length) throw Error('gif');
	return { width: W, height: H, fr, dl };
};

export const padArts = new Map();

export const padArt = (id: number, sh?: unknown) => {
	const k = id + (sh ? 's' : '');
	if (padArts.has(k)) {
		const p = padArts.get(k);
		padArts.delete(k);
		padArts.set(k, p);
		return p;
	}
	const f = (sh ? 'shiny/' : '') + id,
		g = S + 'versions/generation-v/black-white/animated/' + f + '.gif',
		U = [padPx(id, sh), S + f + '.png', S + 'other/home/' + f + '.png'].flatMap((u) => [u, slow(u)]),
		flat = () =>
			new Promise((ok, no) => {
				const m: any = new Image();
				m.crossOrigin = 'anonymous';
				m.onload = () => {
					const w = m.naturalWidth,
						h = m.naturalHeight,
						c = document.createElement('canvas');
					c.width = w;
					c.height = h;
					const g = c.getContext('2d', { willReadFrequently: true });
					g!.drawImage(m, 0, 0);
					const d = g!.getImageData(0, 0, w, h).data;
					let x0 = w,
						y0 = h,
						x1 = 0,
						y1 = 0;
					for (let y = 0; y < h; y++)
						for (let x = 0; x < w; x++)
							if (d[(y * w + x) * 4 + 3] > 60) {
								x0 = Math.min(x0, x);
								x1 = Math.max(x1, x);
								y0 = Math.min(y0, y);
								y1 = Math.max(y1, y);
							}
					if (x1 <= x0) return next();
					const a = x1 - x0 + 1,
						b = y1 - y0 + 1;
					ok({ width: a, height: b, fr: [g!.getImageData(x0, y0, a, b)], dl: [0] });
				};
				const next = () => (U.length ? (m.src = U.shift()) : no(Error('art')));
				m.onerror = next;
				next();
			});
	const p =
		id < 650
			? padGif(g)
					.catch(() => padGif(slow(g)))
					.catch(flat)
			: flat();
	p.catch(() => padArts.delete(k));
	padArts.set(k, p);
	if (padArts.size > 14) padArts.delete(padArts.keys().next().value);
	return p;
};

export const padFit = (a: { width: number; height: number }, w: number, h: number) => {
	const r = devicePixelRatio || 1,
		k = Math.min(h / a.height, w / a.width, h / 58) * r;
	return (a.height * (k < 1 ? k : Math.floor(k + 0.12))) / r;
};

export const padHolo = (a: any, col: any[], z: number) => {
	const w = a.width,
		h = a.height,
		P = 14,
		k = Math.max(1, Math.round((z * (devicePixelRatio || 1)) / h)),
		mk = (c: string, t = 'div') => {
			const e = document.createElement(t);
			e.className = c;
			return e;
		},
		cv = (c: string, x: number, y: number) => {
			const e: any = mk(c, 'canvas');
			e.width = x;
			e.height = y;
			return [e, e.getContext('2d')];
		},
		b = mk('p9i'),
		[T, t] = cv('', w, h),
		[G, g] = cv('p9gw', w + P * 2, h + P * 2),
		[M, m] = cv('p9px', w * k, h * k),
		[F, f] = cv('p9px p9l', w, h),
		[E, e] = cv('p9px', w, h),
		sw = mk('p9s'),
		s2 = mk('');
	G.style.cssText = `left:${(-P / w) * 100}%;top:${(-P / h) * 100}%;width:${100 + (P * 200) / w}%;height:${100 + (P * 200) / h}%`;
	s2.append(E);
	sw.append(s2);
	b.append(G, M, sw, F);
	const q = Math.max(3, Math.round(k * 1.5)),
		lg = m.createLinearGradient(0, 0, 0, h * k);
	lg.addColorStop(0, col[0] + '0a');
	lg.addColorStop(1, col[0] + '48');
	const L = cv('', 1, q);
	L[1].fillStyle = 'rgba(0,0,0,.2)';
	L[1].fillRect(0, 0, 1, Math.max(1, Math.round(q * 0.3)));
	const lines = m.createPattern(L[0], 'repeat');
	const draw = (i: number) => {
		t.putImageData(a.fr[i], 0, 0);
		const X = w + P * 2;
		g.clearRect(0, 0, X, h + P * 2);
		g.shadowOffsetX = X;
		g.shadowColor = col[0];
		g.shadowBlur = 11;
		g.drawImage(T, P - X, P);
		g.shadowColor = col[1];
		g.shadowBlur = 2.5;
		g.drawImage(T, P - X, P);
		m.globalCompositeOperation = 'source-over';
		m.imageSmoothingEnabled = false;
		m.clearRect(0, 0, w * k, h * k);
		m.drawImage(T, 0, 0, w * k, h * k);
		m.globalCompositeOperation = 'source-atop';
		m.fillStyle = lg;
		m.fillRect(0, 0, w * k, h * k);
		m.fillStyle = lines;
		m.fillRect(0, 0, w * k, h * k);
		for (const c of [f, e]) {
			c.globalCompositeOperation = 'copy';
			c.drawImage(T, 0, 0);
			c.globalCompositeOperation = 'source-in';
			c.fillStyle = col[1];
			c.fillRect(0, 0, w, h);
		}
	};
	draw(0);
	if (a.fr.length > 1 && !still.matches) {
		let i = 0,
			at = performance.now() + a.dl[0],
			seen = false,
			n = 0;
		const go = () => {
			if (b.isConnected) seen = true;
			else if (seen || ++n > 200) return;
			const now = performance.now(),
				idle = document.hidden || (b.classList.contains('p9mh') && (dlg.open || scrollY > innerHeight));
			if (idle || now - at > 1e3) at = now;
			else if (now >= at) {
				do {
					i = (i + 1) % a.fr.length;
					at += a.dl[i];
				} while (at < now);
				draw(i);
			}
			setTimeout(go, idle ? 250 : Math.max(8, at - performance.now()));
		};
		go();
	}
	return b;
};
