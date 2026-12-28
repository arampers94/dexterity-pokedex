// src/routes/search/[[mode]]/+page.ts
import { error } from '@sveltejs/kit';
import type { EntryGenerator, PageLoad } from './$types';

export const entries: EntryGenerator = () => [{}, { mode: 'draw' }, { mode: 'sort' }];
export const load: PageLoad = ({ params }) => {
	if (params.mode && !['draw', 'sort'].includes(params.mode)) error(404, 'No page at this address');
	return { mode: params.mode ?? 'name' };
};
