import { expect, test } from './replay.ts';

const open = async (page: any, isMobile: boolean) => {
	await page.goto('/pokemon/charizard');
	await page.waitForFunction(() => (window as any).__stage?.ready(), null, { timeout: 40_000 });
	const mini = page.locator('.mini');
	if (isMobile) {
		await expect(mini).toHaveClass(/tuck/, { timeout: 15_000 });
		// it slides behind the edge first, and a press on its way there would miss it
		await mini.evaluate((el: Element) =>
			Promise.all(
				el
					.getAnimations()
					.filter((a) => a.effect?.getTiming().iterations !== Infinity)
					.map((a) => a.finished)
			)
		);
		await mini.locator('s').click({ force: true });
		await expect(mini).not.toHaveClass(/tuck/);
	}
	await mini.click();
	await expect(page.locator('#dlg')).toBeVisible();
};

test('opens, throws and saves @every', async ({ page, api, isMobile }) => {
	void api;
	await page.addInitScript(() => (Math.random = () => 0.01));
	await open(page, isMobile);
	await expect(page.locator('.p9ttl h2')).toHaveText('Charizard');
	await page.getByRole('button', { name: /Throw/ }).click();
	await expect(page.locator('.p9num b')).toHaveText('1', { timeout: 20_000 });
	expect(await page.evaluate(() => JSON.parse(localStorage.getItem('dexterity.pad')!).got[0][0])).toBe(6);
	await page.locator('.p9x').click();
	await expect(page.locator('#dlg')).toBeHidden();
	await expect(page.locator('.mini')).toHaveClass(/got/);
	await expect(page.locator('.mini')).toBeFocused();
});
test('Versus finds an opponent and names a winner', async ({ page, api, isMobile }) => {
	void api;
	await open(page, isMobile);
	await page.getByRole('button', { name: 'Versus' }).click();
	// the pad picks a first opponent by itself, and closes the list when it arrives
	const foe = page.locator('.p9pick input');
	await expect(foe).not.toHaveValue('', { timeout: 20_000 });
	await foe.fill('blast');
	await page.locator('.p9pick li').first().click();
	await expect(foe).toHaveValue('Blastoise', { timeout: 15_000 });
	await expect(page.locator('.p9say')).toHaveClass(/on/, { timeout: 30_000 });
	await expect(page.locator('.p9say')).toContainText(/Charizard|Blastoise/);
	await page.locator('.p9go').click();
	await expect(foe).not.toHaveValue('Blastoise', { timeout: 20_000 });
});
test('Team keeps six and shows gaps', async ({ page, api, isMobile }) => {
	void api;
	await page.addInitScript(() =>
		localStorage.setItem('dexterity.pad', JSON.stringify({ app: 'team', got: [], team: [25, 9] }))
	);
	await open(page, isMobile);
	await expect(page.locator('.p9bays .on')).toHaveCount(2);
	await page.locator('.p9go').click();
	await expect(page.locator('.p9bays .on')).toHaveCount(3);
	await page.getByRole('button', { name: 'Remove Pikachu' }).click({ force: true });
	await expect(page.locator('.p9bays .on')).toHaveCount(2);
});
test('Escape closes, and leaving through the pad moves on', async ({ page, api, isMobile }) => {
	void api;
	await page.addInitScript(() =>
		localStorage.setItem('dexterity.pad', JSON.stringify({ app: 'team', got: [], team: [25] }))
	);
	await open(page, isMobile);
	await page.keyboard.press('Escape');
	await expect(page.locator('#dlg')).toBeHidden();
	if (isMobile) return;
	// at once, so the last closing must not take the new pad with it
	await page.locator('.mini').click();
	await page.waitForTimeout(600);
	await expect(page.locator('#dlg')).toBeVisible();
	await page.locator('.p9bays a', { hasText: 'Pikachu' }).click();
	await page.waitForURL('**/pokemon/pikachu');
	await expect(page.locator('#dlg')).toBeHidden();
	await expect(page.locator('.who h1').last()).toContainText('Pikachu', { timeout: 20_000 });
});
