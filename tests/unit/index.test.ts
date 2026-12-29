import { expect, test } from 'vitest';
import index from '../../src/lib/data/index.json';
import { SLUGS } from '../../src/lib/data/slugs.ts';
import { TYPES } from '../../src/lib/data/types.ts';

test('covers every species in number order', () => {
	expect(index).toHaveLength(1025);
	expect(index.map((p) => p.slug)).toEqual(SLUGS);
	expect(index.map((p) => p.types)).toEqual(TYPES);
	expect(index.every((p, i) => p.id === i + 1 && p.types.length > 0 && p.height > 0)).toBe(true);
});
test('has the facts the page prints before PokeAPI answers', () => {
	expect(index[5]).toEqual({
		id: 6,
		slug: 'charizard',
		name: 'Charizard',
		types: ['fire', 'flying'],
		height: 1.7
	});
	expect(index[121].name).toBe('Mr. Mime');
	expect(index[668].name).toBe('Flabébé');
	expect(index[28].name).toBe('Nidoran♀');
});
