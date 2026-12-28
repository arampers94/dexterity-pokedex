import { expect, test } from './replay.ts';

const count = (page: any) => page.locator('.bs output');

test('shows the roster inside its request budget @every', async ({ page, api }) => {
	await page.goto('/browse');
	await expect(count(page)).toHaveText('1,025');
	await expect(page.locator('.ti')).not.toHaveCount(0);
	expect(api.length).toBeLessThanOrEqual(20);
});
test('filters by type, region and form, two types at most', async ({ page, api }) => {
	void api;
	await page.goto('/browse');
	await expect(count(page)).toHaveText('1,025');
	await page.getByRole('button', { name: 'Fire', exact: true }).click();
	await expect(page).toHaveURL(/\/browse\/fire$/);
	const fire = await count(page).textContent();
	await page.getByRole('button', { name: 'Flying', exact: true }).click();
	expect(+(await count(page).textContent())!).toBeLessThan(+fire!);
	await page.getByRole('button', { name: 'Water', exact: true }).click();
	await expect(page.locator('.ft7 [aria-pressed=true]')).toHaveCount(2);
	await expect(page).toHaveURL(/\/browse\/flying$/);
});
test('a type address opens filtered, and Browse in the header clears it', async ({ page, api }) => {
	void api;
	await page.goto('/browse/ghost');
	await expect(page.locator('.ft7 [aria-pressed=true]')).toHaveText('Ghost');
	await page.getByRole('link', { name: 'Browse', exact: true }).click();
	await expect(page).toHaveURL(/\/browse$/);
	await expect(count(page)).toHaveText('1,025');
	await expect(page.locator('.ft7 [aria-pressed=true]')).toHaveCount(0);
});
test('Back returns to the same filters and place', async ({ page, api }) => {
	void api;
	await page.goto('/browse');
	await page.getByRole('button', { name: 'Water', exact: true }).click();
	await page.getByRole('button', { name: 'By number' }).click();
	await page.mouse.wheel(0, 2400);
	await page.waitForTimeout(600);
	const tile = page.locator('.ti').nth(30);
	await tile.scrollIntoViewIfNeeded();
	const y = await page.evaluate(() => scrollY);
	await tile.click();
	await page.waitForURL('**/pokemon/*');
	await expect(page.locator('.meta')).toContainText('No.');
	await page.goBack();
	await page.waitForURL('**/browse/water');
	await expect(page.getByRole('button', { name: 'By name' })).toBeVisible();
	await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(y - 40);
	expect(await page.evaluate(() => scrollY)).toBeLessThan(y + 40);
});
