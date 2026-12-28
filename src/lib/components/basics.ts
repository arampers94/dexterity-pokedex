// src/lib/components/basics.ts
import { plate } from '#lib/components/plate.ts';
import index from '#lib/data/index.json';
import type { Entry } from '#lib/seo.ts';

/** What the page says about a Pokémon before PokeAPI answers, in the markup the live page uses. */
export const basics = (p: Entry) => {
	const long = Math.max(...p.name.split(' ').map((w) => w.length));
	const near = [index[(p.id + 1023) % 1025], index[p.id % 1025]];
	return `<section class="stage"><div class="who"><h1 style="--len:${long};--len0:${long};--lenb:${long}">${p.name}</h1><div class="tyrow"><div class="types">${p.types.map((t) => (plate as (t: string) => string)(t)).join('')}</div></div><div class="meta"><span>No. ${p.id}</span><span>${p.height.toFixed(1)} m</span></div><nav class="near" aria-label="Nearby Pokémon">${near.map((q, j) => `<a href="/pokemon/${q.slug}" rel="${j ? 'next' : 'prev'}"><span>${q.name}</span><i></i></a>`).join('')}</nav></div></section>`;
};
