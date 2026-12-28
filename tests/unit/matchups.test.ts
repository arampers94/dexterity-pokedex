// tests/unit/matchups.test.ts
import { expect, test, vi } from 'vitest';
vi.stubGlobal('matchMedia', () => ({ matches: false }));
const { padEff } = (await import('../../src/lib/components/pad/forms.ts')) as any;

test.each([
	['rock', ['fire', 'flying'], 4],
	['ground', ['fire', 'flying'], 0],
	['water', ['fire', 'flying'], 2],
	['grass', ['fire', 'flying'], 0.25],
	['ghost', ['normal'], 0],
	['fairy', ['dragon', 'dark'], 4],
	['dragon', ['fairy'], 0],
	['steel', ['steel', 'fairy'], 1],
	['electric', ['water', 'ground'], 0]
])('%s against %j is %d', (attack, defense, times) => {
	expect(padEff(attack, defense)).toBe(times);
});
