import { error, redirect } from '@sveltejs/kit';
import { browser } from '$app/env';
import { get, warm } from '#lib/api/poke.ts';
import index from '#lib/data/index.json';
import { arriving, awake } from '#lib/nav.ts';
import type { EntryGenerator, PageLoad } from './$types';

export const entries: EntryGenerator = () => index.map(({ slug }) => ({ slug }));

export const load: PageLoad = async ({ params }) => {
	const entry = index.find((p) => p.slug === params.slug);
	if (entry) {
		// moving inside the site, the old page stays until the new one can be drawn, as in the mockup
		if (browser && awake.yet) await warm(entry.id);
		return { entry };
	}
	if (/^\d+$/.test(params.slug)) {
		const n = Number(params.slug);
		const named = index[n - 1]?.slug;
		if (named) redirect(307, '/pokemon/' + named);
		// ids above 10,000 are forms: they end at their species
		const form = browser && n > 10_000 ? await get(`pokemon/${n}`).catch(() => null) : null;
		if (form) {
			Object.assign(arriving, { slug: form.species.name, form: n });
			redirect(307, '/pokemon/' + form.species.name);
		}
	}
	error(404, params.slug);
};
