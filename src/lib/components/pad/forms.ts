import type { Pokemon, Species } from '#lib/api/types.ts';
import { S } from '#lib/api/art.ts';
import { get } from '#lib/api/poke.ts';
import { PADX } from '#lib/components/pad/data.ts';
import { TY } from '#lib/data/dx.ts';
import { NEO, OWN } from '#lib/data/look.ts';
import { en } from '#lib/util/text.ts';

export const spr = (i: number, sh?: unknown) =>
	i < 650
		? S + 'versions/generation-v/black-white/animated/' + (sh ? 'shiny/' : '') + i + '.gif'
		: S + (sh ? 'shiny/' : '') + i + '.png';

export const padForm = (n: string) => n.match(/-(alola|galar|hisui|paldea)\b/)?.[1];

export const padMake = (q: Pokemon, sp: Species) => {
	const f = padForm(q.name);
	return {
		id: q.id,
		sid: sp.id,
		n:
			(f ? ({ alola: 'Alolan ', galar: 'Galarian ', hisui: 'Hisuian ', paldea: 'Paldean ' } as any)[f] : '') +
			en(sp),
		t: q.types.map((z: any) => z.type.name),
		s: q.stats.map((z: any) => z.base_stat),
		h: q.height,
		r: sp.capture_rate,
		c: q.cries?.latest,
		rare: sp.is_legendary || sp.is_mythical
	};
};

export const padInfo = async (i: number | string) => {
	const q = await get('pokemon/' + i);
	return padMake(q, await get(q.species.url));
};

export const padCol = (o: any) => OWN[o.id] || NEO[o.t[0]] || NEO.normal;

export const padEff = (a: string, ts: string[]) =>
	ts.reduce((m: number, t: string) => (m * +PADX[TY.indexOf(a) - 1][TY.indexOf(t) - 1]) / 2, 1);

export const padPx = (i: number, sh?: unknown) =>
	i < 650
		? S + 'versions/generation-v/black-white/' + (sh ? 'shiny/' : '') + i + '.png'
		: S + (sh ? 'shiny/' : '') + i + '.png';
