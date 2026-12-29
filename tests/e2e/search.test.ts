import { expect, replay, test } from './replay.ts';

const loaded = (page: any) =>
	page.waitForFunction(() => (window as any).__srch?.ready() >= 1000, null, { timeout: 60_000 });
const still = (page: any) =>
	page.waitForFunction(() => !(window as any).__srch.moving(), null, { timeout: 15_000 });

test('finds by name, number, type and color, and forgives a typo @every', async ({ page, api }) => {
	await page.goto('/search');
	await loaded(page);
	expect(api.length).toBeLessThanOrEqual(19);
	const out = page.locator('.sf output');
	await page.fill('#sq', 'char');
	await expect(out).toHaveText('7');
	await expect(page.locator('.lk a').first()).toHaveAttribute('aria-label', 'Charmander');
	await page.fill('#sq', 'pikachoo');
	await expect(page.locator('.lk a').first()).toHaveAttribute('aria-label', 'Pikachu');
	await page.fill('#sq', 'fire flying');
	await expect(out).not.toHaveText('');
	await page.fill('#sq', 'qqqqqq');
	await expect(page.locator('#sx .no')).toBeVisible();
	await page.fill('#sq', '25');
	await page.press('#sq', 'Enter');
	await page.waitForURL('**/pokemon/pikachu');
});
test('draws its own example first, then answers a drawing', async ({ page, api }) => {
	void api;
	await page.goto('/search/draw');
	await expect(page.locator('.pd p')).toHaveText('Your turn, draw here', { timeout: 40_000 });
	const b = (await page.locator('.pd canvas').boundingBox())!;
	await page.mouse.move(b.x + b.width * 0.3, b.y + b.height * 0.5);
	await page.mouse.down();
	for (let i = 0; i <= 24; i++)
		await page.mouse.move(
			b.x + b.width * (0.5 - 0.2 * Math.cos(i / 3.8)),
			b.y + b.height * (0.5 - 0.25 * Math.sin(i / 3.8))
		);
	await page.mouse.up();
	await expect(page.locator('.lk a')).not.toHaveCount(0, { timeout: 15_000 });
	await page.getByRole('button', { name: 'Undo' }).click();
	await expect(page.getByRole('button', { name: 'Undo' })).toBeDisabled();
});
test('rearranges seven ways and keeps its address', async ({ page, api }) => {
	void api;
	await page.goto('/search');
	await loaded(page);
	await page.getByRole('button', { name: 'Rearrange' }).click();
	await expect(page).toHaveURL(/\/search\/sort$/);
	for (const how of ['Color', 'Type', 'Region', 'Height', 'Speed and power', 'Number', 'All as one']) {
		const button = page.getByRole('button', { name: how, exact: true });
		await button.click();
		// the last one reads every picture first
		await expect(button).toHaveAttribute('aria-pressed', 'true', { timeout: 30_000 });
		// Height keeps gently moving on a wide screen
		if (how !== 'Height') await still(page);
	}
});
test('when PokeAPI is down it says so and can try again', async ({ page, context, api, problems }) => {
	void api;
	await context.route('https://pokeapi.co/**', (r) => r.abort());
	await page.goto('/search');
	await expect(page.getByText('The live data for Search did not load.')).toBeVisible();
	await context.unroute('https://pokeapi.co/**');
	await replay(context);
	await page.getByRole('button', { name: 'Try again' }).click();
	await page.fill('#sq', 'char');
	await expect(page.locator('.sf output')).toHaveText('7', { timeout: 20_000 });
	problems.length = 0;
});
test('Back returns to the same mode and arrangement', async ({ page, api }) => {
	void api;
	await page.goto('/search');
	await loaded(page);
	await page.fill('#sq', 'char');
	await still(page);
	await page.locator('.lk a').nth(2).click();
	await page.waitForURL('**/pokemon/charizard');
	await expect(page.locator('.meta')).toContainText('No. 6');
	await page.goBack();
	await expect(page.locator('#sq')).toHaveValue('char');
	await expect(page.locator('.sf output')).toHaveText('7');
});
test('on a phone the wall scrolls and types fold into groups', async ({ page, api, isMobile }) => {
	test.skip(!isMobile, 'touch layout');
	void api;
	await page.goto('/search/sort');
	await loaded(page);
	await page.getByRole('button', { name: 'Type', exact: true }).click();
	await still(page);
	const water = page.locator('.gh button', { hasText: 'Water' });
	await expect(water).toHaveAttribute('aria-expanded', /false|/);
	await water.click();
	await expect(water).toHaveAttribute('aria-expanded', 'true');
	await still(page);
	const [height] = await page.evaluate(() => (window as any).__srch.sh());
	expect(height).toBeGreaterThan(844);
	await page.locator('.ws').evaluate((e) => (e.scrollTop = 400));
	await water.click();
	await expect(water).not.toHaveAttribute('aria-expanded', 'true');
});
test('new results keep the keyboard where it was', async ({ page, api, isMobile }) => {
	test.skip(isMobile, 'keyboards belong to the desktop');
	void api;
	await page.goto('/search');
	await page.waitForFunction(() => (window as any).__srch?.ready() >= 1000, null, { timeout: 40_000 });
	await page.fill('#sq', 'char');
	await page.locator('.lk a').nth(2).focus();
	await page.evaluate(() => {
		const q = document.querySelector<HTMLInputElement>('#sq')!;
		q.value = 'saur';
		q.dispatchEvent(new Event('input', { bubbles: true }));
	});
	await expect(page.locator('.lk a[aria-label=Bulbasaur]')).toBeAttached();
	expect(await page.evaluate(() => !!document.activeElement?.closest('.lk'))).toBe(true);
});
