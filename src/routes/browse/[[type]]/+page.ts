// src/routes/browse/[[type]]/+page.ts
import { error } from '@sveltejs/kit';
import type { EntryGenerator, PageLoad } from './$types';

export const _TYPES =
	'normal fire water grass electric ice fighting poison ground flying psychic bug rock ghost dragon dark steel fairy'.split(
		' '
	);
export const entries: EntryGenerator = () => [{}, ..._TYPES.map((type) => ({ type }))];
export const load: PageLoad = ({ params }) => {
	if (params.type && !_TYPES.includes(params.type)) error(404, 'No type goes by that name');
	return { type: params.type ?? 'all' };
};
