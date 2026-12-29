import { CDN, slow } from '#lib/api/art.ts';

addEventListener(
	'error',
	(e) => {
		const i = e.target as HTMLImageElement;
		if (i.tagName === 'IMG' && i.src.startsWith(CDN)) i.src = slow(i.src);
	},
	true
);
