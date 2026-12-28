// src/hooks.server.ts (runs only while prerendering)
import type { Handle } from '@sveltejs/kit/hooks';
import index from '#lib/data/index.json' with { type: 'json' };
import { NEO, OWN } from '#lib/data/look.ts';

const colors = (slug?: string) => {
	const p = slug && index.find((q) => q.slug === slug);
	if (!p) return '';
	const [neon, soft, ground, , mid] = (OWN as any)[p.id] ?? (NEO as any)[p.types[0]];
	return `;--neon:${neon};--neon-soft:${soft};--ground:${ground};--mid:${mid ?? `color-mix(in srgb,${ground} 58%,${neon})`}`;
};
export const handle: Handle = ({ event, resolve }) =>
	resolve(event, { transformPageChunk: ({ html }) => html.replace('%theme%', colors(event.params.slug)) });
