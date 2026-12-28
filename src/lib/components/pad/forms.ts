// @ts-nocheck
import { S } from '#lib/api/art.ts';
import { get } from '#lib/api/poke.ts';
import { PADX } from '#lib/components/pad/data.ts';
import { TY } from '#lib/data/dx.ts';
import { NEO, OWN } from '#lib/data/look.ts';
import { en } from '#lib/util/text.ts';

export const spr = (i, sh) =>
	i < 650
		? S + 'versions/generation-v/black-white/animated/' + (sh ? 'shiny/' : '') + i + '.gif'
		: S + (sh ? 'shiny/' : '') + i + '.png';

export const padForm = (n) => n.match(/-(alola|galar|hisui|paldea)\b/)?.[1];

export const padMake = (q, sp) => {
	const f = padForm(q.name);
	return {
		id: q.id,
		sid: sp.id,
		n: (f ? { alola: 'Alolan ', galar: 'Galarian ', hisui: 'Hisuian ', paldea: 'Paldean ' }[f] : '') + en(sp),
		t: q.types.map((z) => z.type.name),
		s: q.stats.map((z) => z.base_stat),
		h: q.height,
		r: sp.capture_rate,
		c: q.cries?.latest,
		rare: sp.is_legendary || sp.is_mythical
	};
};

export const padInfo = async (i) => {
	const q = await get('pokemon/' + i);
	return padMake(q, await get(q.species.url));
};

export const padCol = (o) => OWN[o.id] || NEO[o.t[0]] || NEO.normal;

export const padEff = (a, ts) => ts.reduce((m, t) => (m * PADX[TY.indexOf(a) - 1][TY.indexOf(t) - 1]) / 2, 1);

export const padPx = (i, sh) =>
	i < 650
		? S + 'versions/generation-v/black-white/' + (sh ? 'shiny/' : '') + i + '.png'
		: S + (sh ? 'shiny/' : '') + i + '.png';
