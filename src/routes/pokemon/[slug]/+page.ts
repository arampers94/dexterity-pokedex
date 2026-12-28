import { SLUGS } from '#lib/data/slugs.ts';
import type { EntryGenerator, PageLoad } from './$types';

export const entries: EntryGenerator = () => SLUGS.map((slug) => ({ slug }));
export const load: PageLoad = ({ params }) => ({ slug: params.slug });
