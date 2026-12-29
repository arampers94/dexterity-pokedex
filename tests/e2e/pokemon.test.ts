import { expect, test } from './replay.ts';

// a form change on software WebGL can take this long
const SLOW = 40_000;

const ready = (page: any) =>
	page.waitForFunction(() => (window as any).__stage?.ready(), null, { timeout: 40_000 });
const calm = (page: any) =>
	page.waitForFunction(() => !(window as any).__stage.busy(), null, { timeout: SLOW });

test('draws the live page inside its request budget @every', async ({ page, api }) => {
	await page.goto('/pokemon/charizard');
	await ready(page);
	await expect(page.locator('.meta')).toContainText('Flame Pokémon');
	await expect(page.locator('.next7 b').last()).toHaveText('Squirtle');
	expect(api.length).toBeLessThanOrEqual(31);
	for (const q of ['.match7', '.battle7', '.evo7', '.games7', '.wild7', '.next7']) {
		await page.locator(q).scrollIntoViewIfNeeded();
		await page.waitForTimeout(500);
	}
	await expect(page.locator('.moves7 .mv7').first()).toBeVisible();
	await expect(page.locator('.line7 .st')).toHaveCount(3);
	await expect(page.locator('.eras button').first()).toBeAttached();
	expect(api.length).toBeLessThanOrEqual(62);
	expect(new Set(api).size).toBe(api.length);
});

test('a second visit makes no requests', async ({ page, api }) => {
	await page.goto('/pokemon/charizard');
	await ready(page);
	await page.waitForLoadState('networkidle');
	api.length = 0;
	await page.reload();
	await ready(page);
	await page.waitForTimeout(1_500);
	expect(api).toEqual([]);
});

test('leaves nothing behind when it is left', async ({ page, api }) => {
	void api;
	await page.addInitScript(() => {
		const w = window as any,
			live = (w.__held = new Set<unknown>());
		for (const [name, act] of [
			['addEventListener', 'add'],
			['removeEventListener', 'delete']
		] as const) {
			const real = w[name];
			w[name] = function (type: string, f: unknown, o: unknown) {
				if (this === undefined || this === w) (live as any)[act](f);
				return real.call(w, type, f, o);
			};
		}
	});
	const held = () => page.evaluate(() => (window as any).__held.size as number);
	const visit = async () => {
		await page.locator('.ti').nth(5).click();
		// the last scene's hook still answers until the address changes
		await page.waitForURL('**/pokemon/*');
		await expect(page.locator('.meta')).toContainText('No.');
		await ready(page);
		await page.goBack();
		await expect(page.locator('.ti')).not.toHaveCount(0);
	};
	await page.goto('/browse');
	await expect(page.locator('.ti')).not.toHaveCount(0);
	await visit();
	const once = await held();
	await visit();
	expect(await held()).toBe(once);
});

test('Mega, Gigantamax and shiny change in place @webgl', async ({ page, api, isMobile }) => {
	void api;
	await page.goto('/pokemon/charizard');
	await ready(page);
	await calm(page);
	const press = async (name: string) => {
		if (isMobile && !(await page.locator('.forms.open').count())) await page.click('.fmb');
		await page.getByRole('button', { name, exact: true }).click();
	};
	await press('Mega X');
	await expect(page.locator('.who h1')).toContainText('Mega Charizard', { timeout: SLOW });
	await expect(page.locator('.types')).toContainText('Dragon');
	await expect(page).toHaveURL(/\/pokemon\/charizard$/);
	await calm(page);
	await press('Gigantamax');
	await expect(page.locator('.who h1')).toContainText('Gigantamax', { timeout: SLOW });
	await expect(page.locator('.meta')).toContainText('28.0 m');
	await calm(page);
	await press('Shiny');
	await expect(page.locator('.tog[data-s]')).toHaveAttribute('aria-pressed', 'true');
});

test('a regional form opens at its species, by link and by number', async ({ page, api }) => {
	void api;
	await page.goto('/pokemon/raichu');
	await ready(page);
	await page.locator('.evo7').scrollIntoViewIfNeeded();
	await page.locator('.gen.oth a').first().click();
	await expect(page.locator('.who h1').last()).toContainText('Alolan Raichu', { timeout: SLOW });
	await expect(page).toHaveURL(/\/pokemon\/raichu$/);
	await page.goto('/pokemon/10100');
	await expect(page.locator('.who h1').last()).toContainText('Alolan Raichu', { timeout: SLOW });
	await expect(page).toHaveURL(/\/pokemon\/raichu$/);
	await page.reload();
	await expect(page.locator('.who h1').last()).toContainText('Alolan Raichu', { timeout: SLOW });
});

test('the evolution line leads from a Mega back to the base form', async ({ page, api, isMobile }) => {
	void api;
	await page.goto('/pokemon/charizard');
	await ready(page);
	await calm(page);
	if (isMobile) await page.click('.fmb');
	await page.getByRole('button', { name: 'Mega X', exact: true }).click();
	await expect(page.locator('.who h1')).toContainText('Mega Charizard', { timeout: SLOW });
	await calm(page);
	await page.locator('.evo7').scrollIntoViewIfNeeded();
	await page.locator('.line7 a.cur').click();
	await expect(page.locator('.who h1').last()).not.toContainText('Mega', { timeout: SLOW });
});

test('Next wins over a form that is still changing', async ({ page, context, api, isMobile }) => {
	test.skip(isMobile, 'keyboard');
	void api;
	await page.goto('/pokemon/charizard');
	await ready(page);
	await calm(page);
	await page.waitForLoadState('networkidle');
	await context.route(/\/pokemon(-species)?\/7\/?$/, async (r) => {
		await new Promise((f) => setTimeout(f, 4_000));
		await r.fallback();
	});
	await page.evaluate(() => caches.delete('dexterity-poke-1'));
	await page.reload();
	await ready(page);
	await calm(page);
	await page.getByRole('button', { name: 'Mega X', exact: true }).click();
	await page.waitForTimeout(250);
	await page.keyboard.press('ArrowRight');
	await page.waitForURL('**/pokemon/squirtle', { timeout: SLOW });
	await expect(page.locator('.who h1').last()).toContainText('Squirtle', { timeout: SLOW });
	expect(await page.evaluate(() => JSON.stringify(history.state))).not.toContain('10034');
});

test('changing form keeps the place on the page', async ({ page, api, isMobile }) => {
	test.skip(isMobile, 'the forms sit under one button there');
	void api;
	await page.goto('/pokemon/charizard');
	await ready(page);
	await calm(page);
	await page.evaluate(() => scrollTo(0, 200));
	await page.getByRole('button', { name: 'Mega X', exact: true }).evaluate((b: HTMLElement) => b.click());
	await expect(page.locator('.who h1')).toContainText('Mega Charizard', { timeout: SLOW });
	expect(await page.evaluate(() => scrollY)).toBe(200);
});

test('Back returns to the same form', async ({ page, api, isMobile }) => {
	void api;
	await page.goto('/pokemon/charizard');
	await ready(page);
	await calm(page);
	if (isMobile) await page.click('.fmb');
	await page.getByRole('button', { name: 'Mega Y', exact: true }).click();
	await expect(page.locator('.who h1')).toContainText('Mega Charizard', { timeout: SLOW });
	await calm(page);
	await page.locator('.near a[rel=next]').click();
	await page.waitForURL('**/pokemon/squirtle');
	await expect(page.locator('.who h1').last()).toContainText('Squirtle');
	await page.goBack();
	await page.waitForURL('**/pokemon/charizard');
	await expect(page.locator('.who h1').last()).toContainText('Mega Charizard', { timeout: SLOW });
});

test('arrow keys move on, and quick presses settle on the last @webgl', async ({ page, api, isMobile }) => {
	test.skip(isMobile, 'keyboard');
	void api;
	await page.goto('/pokemon/charizard');
	await ready(page);
	await page.keyboard.press('ArrowRight');
	await page.waitForURL('**/pokemon/squirtle');
	await expect(page.locator('.who h1').last()).toContainText('Squirtle');
	await page.keyboard.press('ArrowRight');
	await page.waitForTimeout(80);
	await page.keyboard.press('ArrowRight');
	// during the wipe both names are on screen
	await expect(page.locator('.who h1').last()).toContainText(/Wartortle|Blastoise/, { timeout: SLOW });
	await expect(page.locator('.who h1')).toHaveCount(1, { timeout: SLOW });
	await expect(page.locator('.who h1')).toContainText(/Wartortle|Blastoise/, {
		timeout: 20_000
	});
	await ready(page);
	expect(await page.locator('.stage').count()).toBe(1);
});

for (const [size, viewport] of [
	['desktop', { width: 1440, height: 810 }],
	['phone', { width: 390, height: 844 }]
] as const)
	test(`the outgoing page keeps its look while the next one arrives, ${size} @webgl`, async ({
		page,
		api,
		gl
	}) => {
		test.skip(!gl, 'the wipe needs WebGL');
		void api;
		await page.setViewportSize(viewport);
		await page.goto('/pokemon/charizard');
		await ready(page);
		await calm(page);
		const moved = await page.evaluate(async () => {
			const outgoing = [...document.querySelectorAll('.stage > :is(.who, .mini), .stage > .who *')];
			const boxes = () =>
				outgoing.map((e) => {
					const { x, y, width, height } = e.getBoundingClientRect();
					return [e.tagName, e.className, ...[x, y, width, height].map(Math.round)].join(' ');
				});
			await Promise.all(
				document.getAnimations().map((a) => a.effect?.getTiming().iterations === 1 && a.finished)
			);
			const before = boxes();
			document.querySelector<HTMLElement>('.near a[rel=next]')!.click();
			while (!document.querySelector('.ghost')) await new Promise(requestAnimationFrame);
			return boxes().filter((box, i) => box !== before[i]);
		});
		expect(moved).toEqual([]);
	});

test('when PokeAPI is down the basics stay, with a way to try again', async ({
	page,
	context,
	api,
	problems
}) => {
	void api;
	await context.route('https://pokeapi.co/**', (r) => r.abort());
	await page.goto('/pokemon/charizard');
	await expect(page.getByText('The live data for Charizard did not load.')).toBeVisible();
	await expect(page.locator('h1')).toContainText('Charizard');
	await context.unroute('https://pokeapi.co/**');
	const { replay } = await import('./replay.ts');
	await replay(context);
	await page.getByRole('button', { name: 'Try again' }).click();
	await expect(page.locator('.meta')).toContainText('Flame Pokémon', { timeout: SLOW });
	problems.length = 0;
});
