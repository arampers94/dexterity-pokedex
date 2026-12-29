import { GL, NEO } from '#lib/data/look.ts';
import { hrefType } from '#lib/nav.ts';
import { cap } from '#lib/util/text.ts';

export const sym = (t: string, c = '') =>
	`<svg class="sym ${c}" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${GL[t] || GL.normal}"/></svg>`;

export const plate = (t: string, x?: string, c = '') =>
	`<a class="plate ${c}" href="${hrefType(t)}" style="--c:${NEO[t][0]}">${sym(t)}<b>${cap(t)}</b>${x ? `<span>${x}</span>` : ''}</a>`;

export const ICO: Record<string, string> = {
	cry: '<path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM15.500 8.500a5 5 0 0 1 0 7M18.300 5.700a9 9 0 0 1 0 12.600"/>',
	how: '<circle cx="12" cy="12" r="9.500"/><path d="M12 11v5.500M12 7.300v.2"/>'
};

export const ico = (k: string) =>
	`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICO[k]}</svg>`;
