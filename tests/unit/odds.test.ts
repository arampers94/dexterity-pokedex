// tests/unit/odds.test.ts
import { expect, test } from 'vitest';
import { throwOdds, wildOdds } from '../../src/lib/data/odds.ts';

test('the pad: a small ring helps, and a rare Pokémon is harder', () => {
	expect(throwOdds(45, 0)).toBeCloseTo(0.119, 3);
	expect(throwOdds(45, 1)).toBeCloseTo(0.306, 3);
	expect(throwOdds(3, 0)).toBeLessThan(throwOdds(45, 0));
});
test('in the wild: ball, health and sleep', () => {
	expect(wildOdds(45, 1, false, false)).toBeCloseTo(0.119, 3);
	expect(wildOdds(45, 2, true, true)).toBeCloseTo(0.876, 3);
	expect(wildOdds(3, 0, false, false)).toBe(1);
	expect(wildOdds(255, 2, true, true)).toBe(1);
});
