import { expect, test } from 'vitest';
import index from '../../src/lib/data/index.json';
import { matcher, near, slugify } from '../../src/lib/engine/field/match-name.ts';

const names = index.map((p) => p.name);
const type = (t: string) => (i: number) => index[i].types.includes(t);
const words = { fire: type('fire'), flying: type('flying') };
const find = matcher(names.map(slugify), words);
const named = (q: string) => find(q)!.map((i) => names[i]);

test('spells names the way people type them', () => {
	expect(slugify('Farfetch’d')).toBe('farfetchd');
	expect(slugify('Mr. Mime')).toBe('mr-mime');
	expect(slugify('Flabébé')).toBe('flabebe');
	expect(slugify('Nidoran♀')).toBe('nidoran-f');
	expect(slugify('Type: Null')).toBe('type-null');
});
test('an exact name comes first, then names that start with it', () => {
	expect(named('mew')[0]).toBe('Mew');
	expect(named('char').slice(0, 3)).toEqual(['Charmander', 'Charmeleon', 'Charizard']);
	expect(named('Farfetch’d')[0]).toBe('Farfetch’d');
});
test('forgives typos and swapped letters', () => {
	expect(named('pikachoo')[0]).toBe('Pikachu');
	expect(named('bulbasuar')[0]).toBe('Bulbasaur');
	expect(near('ab', 'ba')).toBe(1);
});
test('numbers and words', () => {
	expect(named('#25')[0]).toBe('Pikachu');
	expect(named('fire flying')).toContain('Charizard');
	expect(find('')).toBeNull();
	expect(find('qqqqqq')).toEqual([]);
});
test('numbers work before the names are known', () => {
	const early = matcher(null, words);
	expect(early('25')!.map((i) => i + 1)).toContain(25);
	expect(early('pika')).toEqual([]);
});
