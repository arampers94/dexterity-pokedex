// @ts-nocheck

export const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));

export const mixc = (a, b, t) => 'rgb(' + rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * t)) + ')';

export const alp = (c, a) => `rgba(${rgb(c)},${a})`;

export const VOID = '#03060f';

export const hsl = (h, s, l) => {
	const a = s * Math.min(l, 1 - l),
		f = (n) => {
			const k = (n + h / 30) % 12;
			return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))))
				.toString(16)
				.padStart(2, '0');
		};
	return '#' + f(0) + f(8) + f(4);
};
