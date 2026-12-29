export function sketcher(buf: ArrayBuffer) {
	'use strict';
	var u8 = new Uint8Array(buf),
		i,
		j;
	var dv = new DataView(buf),
		N = u8[4],
		ch = [2, u8[5], u8[6], u8[7], u8[8], u8[9]],
		D = u8[10],
		S = dv.getUint16(12, true),
		V = dv.getUint16(14, true);
	var K = new Float32Array(buf, 16, 8),
		W = K[0],
		GA = K[1],
		CE = K[2],
		BS = K[3],
		o = 48,
		NN = N * N;
	function pad() {
		o = (o + 3) & ~3;
	}
	function layer(inn: number, out: any) {
		var s = new Float32Array(buf, o, out);
		o += 4 * out;
		var b = new Float32Array(buf, o, out);
		o += 4 * out;
		var q = new Int8Array(buf, o, inn * out);
		o += inn * out;
		pad();
		var w = new Float32Array(inn * out);
		for (var a = 0, p = 0; a < inn; a++) for (var c = 0; c < out; c++, p++) w[p] = q[p] * s[c];
		return { w: w, b: b, n: out };
	}
	var side = [N, N / 2, N / 4, N / 8, N / 8, N / 8],
		lay = [
			layer(18, ch[1]),
			layer(9 * ch[1], ch[2]),
			layer(9 * ch[2], ch[3]),
			layer(9 * ch[3], ch[4]),
			layer(ch[4], ch[5]),
			layer(side[5] * side[5] * ch[5], D)
		];
	var eq = new Int8Array(buf, o, S * V * D);
	o += S * V * D;
	pad();
	var E = new Float32Array(S * V * D);
	for (i = 0; i < S * V; i++) {
		var q = 0;
		for (j = 0; j < D; j++) q += eq[i * D + j] * eq[i * D + j];
		q = q > 0 ? 1 / Math.sqrt(q) : 0;
		for (j = 0; j < D; j++) E[i * D + j] = eq[i * D + j] * q;
	}
	var pop = new Int8Array(buf, o, S);
	o += S;
	pad();
	var CT = new Float32Array(S * 10);
	for (i = 0; i < S * 10; i++) CT[i] = Math.pow(Math.min(1, u8[o + i] / 255 / 0.35), 0.7);
	// work memory, reused by every call
	var act: any[] = [];
	for (i = 0; i < 6; i++) act.push(new Float32Array(side[i] * side[i] * ch[i]));
	var d2 = new Float32Array(NN),
		f2 = new Float32Array(NN),
		wall = new Uint8Array(NN),
		out = new Uint8Array(NN),
		best = new Uint8Array(NN),
		Q = new Int32Array(NN);
	var cap = 4096,
		X = new Float32Array(cap),
		Y = new Float32Array(cap),
		A = new Float32Array(cap),
		emb = [new Float32Array(D), new Float32Array(D)],
		acc = new Float32Array(Math.max(ch[1], ch[2], ch[3], ch[4], ch[5], D));

	function seg(d: any, ax: number, ay: number, bx: number, by: number, r: number) {
		var x0 = Math.max(0, Math.floor(Math.min(ax, bx) - r)),
			x1 = Math.min(N - 1, Math.ceil(Math.max(ax, bx) + r)),
			y0 = Math.max(0, Math.floor(Math.min(ay, by) - r)),
			y1 = Math.min(N - 1, Math.ceil(Math.max(ay, by) + r));
		var dx = bx - ax,
			dy = by - ay,
			l = dx * dx + dy * dy;
		for (var y = y0; y <= y1; y++)
			for (var x = x0; x <= x1; x++) {
				var t = l > 0 ? ((x - ax) * dx + (y - ay) * dy) / l : 0;
				t = t < 0 ? 0 : t > 1 ? 1 : t;
				var ex = ax + t * dx - x,
					ey = ay + t * dy - y,
					e = ex * ex + ey * ey,
					p = y * N + x;
				if (e < d[p]) d[p] = e;
			}
	}
	// marks the outside region reachable from the border, returns the number of pixels not reached
	function flood() {
		var h = 0,
			t = 0,
			p,
			x;
		out.fill(0);
		for (var i = 0; i < N; i++)
			for (var k = 0; k < 4; k++) {
				p = k === 0 ? i : k === 1 ? (N - 1) * N + i : k === 2 ? i * N : i * N + N - 1;
				if (!out[p] && !wall[p]) {
					out[p] = 1;
					Q[t++] = p;
				}
			}
		while (h < t) {
			p = Q[h++];
			x = p % N;
			if (x > 0 && !out[p - 1] && !wall[p - 1]) {
				out[p - 1] = 1;
				Q[t++] = p - 1;
			}
			if (x < N - 1 && !out[p + 1] && !wall[p + 1]) {
				out[p + 1] = 1;
				Q[t++] = p + 1;
			}
			if (p >= N && !out[p - N] && !wall[p - N]) {
				out[p - N] = 1;
				Q[t++] = p - N;
			}
			if (p < NN - N && !out[p + N] && !wall[p + N]) {
				out[p + N] = 1;
				Q[t++] = p + N;
			}
		}
		return NN - t;
	}
	// strokes -> act[0]: channel 0 soft ink, channel 1 filled silhouette. false when there is too little ink
	function raster(ss: any) {
		var x0 = 1e9,
			y0 = 1e9,
			x1 = -1e9,
			y1 = -1e9,
			T = 0,
			i,
			j,
			a,
			x,
			y,
			len = 0;
		for (j = 0; j < ss.length; j++) {
			a = ss[j].p;
			for (i = 0; i + 1 < a.length; i += 2) {
				x = a[i];
				y = a[i + 1];
				T++;
				if (x < x0) x0 = x;
				if (x > x1) x1 = x;
				if (y < y0) y0 = y;
				if (y > y1) y1 = y;
				if (i) len += Math.hypot(x - a[i - 2], y - a[i - 1]);
			}
		}
		var m = Math.max(x1 - x0, y1 - y0);
		if (!(T > 1) || !(m >= 5) || len < 8) return false;
		if (T > cap) {
			cap = T * 2;
			X = new Float32Array(cap);
			Y = new Float32Array(cap);
			A = new Float32Array(cap);
		}
		var s = 40 / m,
			ox = 23.5 - ((x0 + x1) / 2) * s,
			oy = 23.5 - ((y0 + y1) / 2) * s,
			c = 0,
			st = [],
			dx,
			dy,
			d;
		for (j = 0; j < ss.length; j++) {
			a = ss[j].p;
			var n = a.length >> 1;
			if (!n) continue;
			var b0 = c;
			st.push(c);
			for (i = 0; i < n; i++) {
				x = a[2 * i] * s + ox;
				y = a[2 * i + 1] * s + oy;
				if (c > b0) {
					dx = x - X[c - 1];
					dy = y - Y[c - 1];
					d = dx * dx + dy * dy;
					if (d < 0.36 && i < n - 1) continue;
					A[c] = A[c - 1] + Math.sqrt(d);
				} else A[c] = 0;
				X[c] = x;
				Y[c] = y;
				c++;
			}
		}
		var ns = st.length;
		st.push(c);
		d2.fill(1e6);
		for (j = 0; j < ns; j++) {
			if (st[j + 1] - st[j] === 1) seg(d2, X[st[j]], Y[st[j]], X[st[j]], Y[st[j]], 2);
			for (i = st[j] + 1; i < st[j + 1]; i++) seg(d2, X[i - 1], Y[i - 1], X[i], Y[i], 2);
		}
		var w = 0;
		for (i = 0; i < NN; i++) w += wall[i] = d2[i] < 0.5 ? 1 : 0;
		var need = 0.3 * (x1 - x0) * s * (y1 - y0) * s,
			be = flood() - w;
		best.set(out);
		if (be < need) {
			f2.set(d2);
			for (var t = 0; t < 3; t++) {
				var R = t === 0 ? 5 : t === 1 ? 10 : 16;
				for (j = 0; j < ns; j++)
					for (var z = 0; z < 2; z++) {
						var p = z ? st[j + 1] - 1 : st[j],
							bd = R * R,
							bi = -1;
						for (i = 0; i < c; i++) {
							dx = X[i] - X[p];
							dy = Y[i] - Y[p];
							d = dx * dx + dy * dy;
							if (d < bd) {
								if (i >= st[j] && i < st[j + 1]) {
									var al = Math.abs(A[i] - A[p]);
									if (al <= 6 || al * al <= 6.25 * d) continue;
								}
								bd = d;
								bi = i;
							}
						}
						if (bi >= 0) seg(f2, X[p], Y[p], X[bi], Y[bi], 1);
					}
				w = 0;
				for (i = 0; i < NN; i++) w += wall[i] = f2[i] < 0.5 ? 1 : 0;
				var e = flood() - w;
				if (e > be * 1.3 + 8) {
					be = e;
					best.set(out);
				}
				if (e >= need) break;
			}
		}
		var I = act[0];
		for (i = 0; i < NN; i++) {
			var v = 1.6 - Math.sqrt(d2[i]);
			v = v < 0 ? 0 : v > 1 ? 1 : v;
			v = ((v * 255 + 0.5) | 0) / 255;
			I[2 * i] = v;
			I[2 * i + 1] = best[i] ? v : 1;
		}
		return true;
	}
	// sparse friendly convolution: skips zero inputs, accumulates over output channels
	function conv(l: any, a: any[], b: number[], sa: number, sb: number, ci: number, k: number) {
		var w = l.w,
			bi = l.b,
			co = l.n,
			st = sa / sb,
			r = k >> 1,
			c;
		for (var y = 0, q = 0; y < sb; y++)
			for (var x = 0; x < sb; x++) {
				for (c = 0; c < co; c++) acc[c] = bi[c];
				for (var ky = 0; ky < k; ky++) {
					var yy = y * st + ky - r;
					if (yy < 0 || yy >= sa) continue;
					for (var kx = 0; kx < k; kx++) {
						var xx = x * st + kx - r;
						if (xx < 0 || xx >= sa) continue;
						var ip = (yy * sa + xx) * ci,
							wp = (ky * k + kx) * ci * co;
						for (var i = 0; i < ci; i++, wp += co) {
							var v = a[ip + i];
							if (v !== 0)
								for (c = 0; c < co; c += 4) {
									acc[c] += v * w[wp + c];
									acc[c + 1] += v * w[wp + c + 1];
									acc[c + 2] += v * w[wp + c + 2];
									acc[c + 3] += v * w[wp + c + 3];
								}
						}
					}
				}
				for (c = 0; c < co; c++, q++) {
					var u = acc[c];
					b[q] = u > 0 ? u : 0;
				}
			}
	}
	function embed(e: any) {
		for (var n = 0; n < 5; n++) conv(lay[n], act[n], act[n + 1], side[n], side[n + 1], ch[n], n < 4 ? 3 : 1);
		var l = lay[5],
			w = l.w,
			a = act[5],
			c,
			i,
			p = 0,
			s = 0;
		for (c = 0; c < D; c++) e[c] = l.b[c];
		for (i = 0; i < a.length; i++, p += D) {
			var v = a[i];
			if (v !== 0) for (c = 0; c < D; c++) e[c] += v * w[p + c];
		}
		for (c = 0; c < D; c++) s += e[c] * e[c];
		s = 1 / Math.sqrt(s + 1e-12);
		for (c = 0; c < D; c++) e[c] *= s;
	}
	function mirror() {
		var I = act[0];
		for (var y = 0; y < N; y++)
			for (var x = 0; x < N / 2; x++) {
				var p = (y * N + x) * 2,
					q = (y * N + N - 1 - x) * 2,
					t = I[p];
				I[p] = I[q];
				I[q] = t;
				t = I[p + 1];
				I[p + 1] = I[q + 1];
				I[q + 1] = t;
			}
	}
	var ink = new Float32Array(10);
	function match(ss: any) {
		if (!ss || !ss.length || !raster(ss)) return null;
		embed(emb[0]);
		mirror();
		embed(emb[1]);
		var i,
			j,
			k,
			v,
			tot = 0,
			a;
		ink.fill(0);
		for (j = 0; j < ss.length; j++) {
			a = ss[j].p;
			k = ss[j].c;
			var l = 1e-6;
			for (i = 2; i + 1 < a.length; i += 2) l += Math.hypot(a[i] - a[i - 2], a[i + 1] - a[i - 1]);
			if (k >= 0 && k < 10) ink[k] += l;
			tot += l;
		}
		for (k = 0; k < 10; k++) ink[k] *= W / tot;
		var e0 = emb[0],
			e1 = emb[1],
			res = new Array(S),
			p = 0;
		for (i = 0; i < S; i++) {
			var bs = -9,
				bv = 0,
				bf = false;
			for (v = 0; v < V; v++, p += D) {
				var s0 = 0,
					s1 = 0;
				for (k = 0; k < D; k++) {
					var w = E[p + k];
					s0 += w * e0[k];
					s1 += w * e1[k];
				}
				if (s0 > bs) {
					bs = s0;
					bv = v;
					bf = false;
				}
				if (s1 > bs) {
					bs = s1;
					bv = v;
					bf = true;
				}
			}
			bs -= pop[i] * BS;
			for (k = 0; k < 10; k++) if (ink[k] > 0) bs += ink[k] * CT[i * 10 + k];
			res[i] = { id: i + 1, s: 1 / (1 + Math.exp(-GA * (bs - CE))), flip: bf, view: bv };
		}
		return res.sort(function (a, b) {
			return b.s - a.s;
		});
	}
	return { match: match, _raster: raster, _act: act };
}
