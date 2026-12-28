import { expect, test, vi } from 'vitest';
import { hrefOf, setNavigator, swapPath, visit } from '../../src/lib/nav.ts';

test('a number leads to its name', () => {
	expect(hrefOf(6)).toBe('/pokemon/charizard');
	expect(hrefOf(1025)).toBe('/pokemon/pecharunt');
});
test('Mega Lucario opens the Lucario page with the form remembered', () => {
	const go = vi.fn();
	setNavigator(go);
	visit(10059);
	expect(go).toHaveBeenCalledWith('/pokemon/lucario', { state: { form: 10059 }, persistState: true });
});
test('changing a filter replaces the address and stays put', () => {
	const go = vi.fn();
	setNavigator(go);
	swapPath('/browse/fire');
	expect(go).toHaveBeenCalledWith('/browse/fire', { replace: true, reset: false });
});
