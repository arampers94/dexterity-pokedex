// tests/unit/seo.test.ts
import { expect, test } from 'vitest';
import index from '../../src/lib/data/index.json';
import { pokemonMeta } from '../../src/lib/seo.ts';

test('says what the page is, from facts we hold', () => {
	const m = pokemonMeta(index[5]);
	expect(m.title).toBe('Charizard, No. 6 | Dexterity');
	expect(m.description).toBe(
		'Charizard is a Fire and Flying type Pokémon, 1.7 m tall. See its stats, matchups, moves, evolution and where to find it.'
	);
	expect(m.path).toBe('/pokemon/charizard');
});
test('every page has its own title and description', () => {
	expect(new Set(index.map((p) => pokemonMeta(p).title)).size).toBe(1025);
	expect(new Set(index.map((p) => pokemonMeta(p).description)).size).toBe(1025);
});
