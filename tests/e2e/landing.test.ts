import { expect, test } from './replay.ts';

const lit = (page: any) =>
	page.waitForFunction(() => document.querySelector('#top')?.className.includes('up'), null, {
		timeout: 30_000
	});
const cur = (page: any) => page.evaluate(() => (window as any).__hero.state().cur);

test('draws, turns by itself and answers Next @every @webgl', async ({ page, api }) => {
	await page.goto('/');
	await lit(page);
	expect(await cur(page)).toBe(0);
	await page.waitForFunction(() => (window as any).__hero.ready(1), null, { timeout: 30_000 });
	await page.click('#skip');
	await page.waitForFunction(
		() => (window as any).__act() >= 0 || (window as any).__hero.state().cur === 1,
		null,
		{ timeout: 2_000 }
	);
	await expect.poll(() => cur(page), { timeout: 10_000 }).toBe(1);
	expect(api.length).toBeLessThanOrEqual(1);
});

test('pause holds the Pokémon on screen', async ({ page, api }) => {
	void api;
	await page.goto('/');
	await lit(page);
	await page.click('#hold');
	await expect(page.locator('#hold')).toHaveAttribute('aria-pressed', 'true');
	const at = await cur(page);
	await page.waitForTimeout(9_000);
	expect(await cur(page)).toBe(at);
});

test('a right guess is celebrated and opens the page in its form', async ({ page, api }) => {
	void api;
	await page.goto('/');
	await lit(page);
	await page.click('#hold');
	await page.fill('#q', 'mega lucario');
	await expect(page.locator('#hits a')).toHaveCount(1);
	await page.press('#q', 'Enter');
	await expect(page.locator('#say')).toHaveText('It’s Lucario!');
	await page.waitForURL('**/pokemon/lucario');
	expect(await page.evaluate(() => JSON.stringify(history.state))).toContain('10059');
});

test('another name opens that Pokémon, and nonsense shakes the box', async ({ page, api }) => {
	void api;
	await page.goto('/');
	await lit(page);
	await page.fill('#q', 'zzzz');
	await page.press('#q', 'Enter');
	await expect(page.locator('#find')).toHaveClass(/no/);
	await page.fill('#q', 'snorl');
	await page.press('#q', 'Enter');
	await page.waitForURL('**/pokemon/snorlax');
});

test('reduced motion gives a still picture', async ({ page, api }) => {
	void api;
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/');
	await lit(page);
	const shot = () => page.locator('#fig').screenshot();
	const a = await shot();
	await page.waitForTimeout(1_000);
	expect((await shot()).equals(a)).toBe(true);
});
