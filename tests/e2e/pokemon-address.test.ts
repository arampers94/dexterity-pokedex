// tests/e2e/pokemon-address.test.ts
import { expect, test } from './replay.ts';

test('the page reads well before any script runs', async ({ browser }) => {
	const context = await browser.newContext({ javaScriptEnabled: false });
	const page = await context.newPage();
	await page.goto('http://localhost:4173/pokemon/charizard');
	await expect(page.locator('h1')).toHaveText('Charizard');
	await expect(page.locator('.types')).toContainText('Fire');
	await expect(page.locator('.meta')).toContainText('No. 6');
	await expect(page).toHaveTitle('Charizard, No. 6 | Dexterity');
	expect(await page.locator('link[rel=canonical]').getAttribute('href')).toMatch(/\/pokemon\/charizard$/);
	expect(await page.locator('html').getAttribute('style')).toContain('--neon:');
	await context.close();
});
test('a number ends at the name @every', async ({ page, api }) => {
	void api;
	await page.goto('/pokemon/6');
	await page.waitForURL('**/pokemon/charizard');
	await expect(page.locator('h1').first()).toContainText('Charizard');
});
test('an unknown name gets a designed page with a way on', async ({ page, api }) => {
	void api;
	await page.goto('/pokemon/missingno');
	await expect(page.getByText('No Pokémon matches “missingno”.')).toBeVisible();
	await page.getByRole('link', { name: 'Browse all 1,025' }).click();
	await page.waitForURL('**/browse');
});
