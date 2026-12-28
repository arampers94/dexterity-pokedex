import site from '../../site.json';

/** The public address, for canonical links, sharing and the sitemap. Set in site.json before the first release. */
export const SITE = site.url || 'http://localhost:4173';

export type Entry = { id: number; slug: string; name: string; types: string[]; height: number };
export type Meta = { title: string; description: string; path: string; share: string };

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

export const HOME: Meta = {
	title: 'Dexterity, the living Pokédex',
	description:
		'Guess the silhouette, then explore all 1,025 Pokémon: stats, matchups, moves, evolution and where to find them.',
	path: '/',
	share: '/share/home.jpg'
};
export const pokemonMeta = (p: Entry): Meta => ({
	title: `${p.name}, No. ${p.id} | Dexterity`,
	description: `${p.name} is ${/^[aeiou]/.test(p.types[0]) ? 'an' : 'a'} ${p.types.map(cap).join(' and ')} type Pokémon, ${p.height.toFixed(1)} m tall. See its stats, matchups, moves, evolution and where to find it.`,
	path: '/pokemon/' + p.slug,
	share: `/share/${p.slug}.jpg`
});
export const browseMeta = (type: string): Meta =>
	type === 'all'
		? {
				title: 'Browse all 1,025 Pokémon | Dexterity',
				description: 'Every Pokémon in one roster. Filter by type, region, Mega and Gigantamax.',
				path: '/browse',
				share: '/share/browse.jpg'
			}
		: {
				title: `${cap(type)} type Pokémon | Dexterity`,
				description: `Every ${cap(type)} type Pokémon in one roster. Filter by region, Mega and Gigantamax.`,
				path: '/browse/' + type,
				share: `/share/browse-${type}.jpg`
			};
export const SEARCH: Record<string, Meta> = {
	name: {
		title: 'Search Pokémon by name | Dexterity',
		description: 'All 1,025 Pokémon on one screen. Type a name, number, type or color and watch them gather.',
		path: '/search',
		share: '/share/search.jpg'
	},
	draw: {
		title: 'Search Pokémon by drawing | Dexterity',
		description: 'Draw a rough shape and see the Pokémon that look most like it.',
		path: '/search/draw',
		share: '/share/search-draw.jpg'
	},
	sort: {
		title: 'Rearrange every Pokémon | Dexterity',
		description: 'Sort all 1,025 Pokémon by color, type, region, height, speed and power.',
		path: '/search/sort',
		share: '/share/search-sort.jpg'
	}
};
