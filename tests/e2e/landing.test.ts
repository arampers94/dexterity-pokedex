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

// on a scaled screen the canvas has more pixels than the page, so it has to be told how large to be
test.describe(() => {
	test.use({ deviceScaleFactor: 1.5 });
	test('the graphics card version fills the page exactly @webgl', async ({ page, api, gl }) => {
		void api;
		test.skip(!gl, 'needs the graphics card version');
		await page.goto('/');
		await lit(page);
		await page.waitForFunction(() => (window as any).__hero.hw(), null, { timeout: 60_000 });
		const box = (q: string) =>
			page.evaluate((q) => {
				const { x, y, width, height } = document.querySelector(q)!.getBoundingClientRect();
				return { x, y, width, height };
			}, q);
		expect(await box('#fig canvas.full')).toEqual(await box('#fig'));
	});
});

test('the graphics card version arrives already drawn @webgl', async ({ page, api, gl }) => {
	void api;
	test.skip(!gl, 'needs the graphics card version');
	await page.goto('/');
	await lit(page);
	// an observer runs before the browser paints, so this is what the first frame shows
	const brightest = await page.evaluate(
		() =>
			new Promise<number>((done) => {
				const fig = document.querySelector('#fig')!;
				new MutationObserver(() => {
					const scene = fig.querySelector<HTMLCanvasElement>(':scope > canvas.full');
					if (!scene) return;
					const g = new OffscreenCanvas(16, 9).getContext('2d')!;
					g.drawImage(scene, 0, 0, 16, 9);
					const { data } = g.getImageData(0, 0, 16, 9);
					done(Math.max(...data.filter((_, i) => i % 4 < 3)));
				}).observe(fig, { childList: true });
				(window as any).__hero.lift();
			})
	);
	expect(brightest).toBeGreaterThan(20);
});

test('Next pressed while the picture changes size never mixes two sizes', async ({ page, api }) => {
	void api;
	await page.goto('/');
	await lit(page);
	await page.waitForFunction(() => (window as any).__hero.ready(1), null, { timeout: 30_000 });
	await page.evaluate(() => {
		const w = window as any;
		w.__bad = [];
		const look = () => {
			requestAnimationFrame(look);
			if (!w.__hero.fits()) w.__bad.push('size');
			if (!w.__hero.named()) w.__bad.push('name');
		};
		look();
	});
	const start = page.viewportSize()!;
	for (const [i, gap] of [60, 170, 230, 300].entries()) {
		const was = await cur(page);
		await page.setViewportSize({ width: start.width, height: start.height - (i % 2 ? 0 : 60) });
		await page.waitForTimeout(gap);
		await page.evaluate(() => (document.querySelector('#skip') as HTMLElement).click());
		// the press is kept, so the next Pokémon does arrive
		await expect.poll(() => cur(page), { timeout: 6_000 }).not.toBe(was);
	}
	expect(await page.evaluate(() => [...new Set((window as any).__bad)])).toEqual([]);
});

test('the landscape keeps turning by itself after a new size', async ({ page, api }) => {
	void api;
	await page.goto('/');
	await lit(page);
	await page.waitForFunction(() => (window as any).__hero.ready(1), null, { timeout: 30_000 });
	await page.waitForTimeout(2_000);
	const { width, height } = page.viewportSize()!;
	await page.setViewportSize({ width, height: height - 60 });
	await expect.poll(() => cur(page), { timeout: 15_000 }).toBe(1);
});

test('a page that changes size and back keeps a picture that fits', async ({ page, api }) => {
	void api;
	await page.goto('/');
	await lit(page);
	await page.evaluate(() => {
		const e = document.querySelector('#fig') as HTMLElement;
		e.style.bottom = '100px';
		setTimeout(() => (e.style.bottom = ''), 70);
	});
	await page.waitForTimeout(1_500);
	const [fig, picture] = await page.evaluate(() => [
		document.querySelector('#fig')!.getBoundingClientRect().bottom,
		Math.max(
			...[...document.querySelectorAll('#fig canvas:not([hidden])')].map(
				(c) => c.getBoundingClientRect().bottom
			)
		)
	]);
	expect(Math.abs(fig - picture)).toBeLessThan(2);
});

test('a tap anywhere along the search row starts typing @every', async ({ page, api }) => {
	void api;
	await page.goto('/');
	await lit(page);
	await page.waitForTimeout(600);
	const field = (await page.locator('#q').boundingBox())!;
	const row = (await page.locator('#find button').boundingBox())!;
	for (const y of [row.y + 4, row.y + row.height / 2, row.y + row.height - 4]) {
		await page.evaluate(() => (document.activeElement as HTMLElement).blur());
		await page.mouse.click(field.x + field.width / 2, y);
		await expect(page.locator('#q')).toBeFocused();
	}
});

test('the search field stays when a phone slides the page up for its keyboard @every', async ({
	page,
	api
}) => {
	void api;
	await page.goto('/');
	await lit(page);
	await page.locator('#q').click();
	// what Safari reports with the keyboard up: a shorter window that has moved down the page
	const report = (y: number, less: number) =>
		page.evaluate(
			([y, less]) => {
				const w = window as any;
				w.__full ??= innerHeight;
				Object.defineProperty(w, 'innerHeight', { get: () => w.__full - less, configurable: true });
				Object.defineProperty(w, 'scrollY', { get: () => y, configurable: true });
				dispatchEvent(new Event('scroll'));
			},
			[y, less]
		);
	await report(220, 300);
	await expect(page.locator('#q')).toBeFocused();
	await expect(page.locator('#ui')).toHaveCSS('opacity', '1');
	await page.keyboard.type('pika');
	await expect(page.locator('#q')).toHaveValue('pika');
	// away from the field, scrolling still puts it out of reach
	await page.evaluate(() => (document.activeElement as HTMLElement).blur());
	await report(700, 0);
	await expect(page.locator('#ui')).toHaveJSProperty('inert', true);
});
