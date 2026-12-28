// src/routes/sitemap.xml/+server.ts
import index from '#lib/data/index.json';
import { SITE } from '#lib/seo.ts';
import { _TYPES } from '../browse/[[type]]/+page.ts';

export const prerender = true;
export const GET = () => {
	const paths = [
		'/',
		'/browse',
		..._TYPES.map((t) => '/browse/' + t),
		'/search',
		'/search/draw',
		'/search/sort',
		...index.map((p) => '/pokemon/' + p.slug)
	];
	const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map((p) => `<url><loc>${SITE}${p}</loc></url>`).join('\n')}\n</urlset>\n`;
	return new Response(body, { headers: { 'content-type': 'application/xml' } });
};
