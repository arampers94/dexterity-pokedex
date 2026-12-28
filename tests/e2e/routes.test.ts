import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './replay.ts';

const ROUTES = [
	'/',
	'/browse',
	'/browse/fire',
	'/search',
	'/search/draw',
	'/search/sort',
	'/pokemon/charizard'
];

for (const route of ROUTES)
	test(`${route} loads clean @every`, async ({ page, api }) => {
		void api;
		const response = await page.goto(route);
		expect(response?.status()).toBe(200);
		await expect(page.locator('h1').first()).toBeAttached();
		await expect(page.getByRole('link', { name: 'Browse', exact: true })).toBeVisible();
	});

for (const route of ROUTES)
	test(`${route} has no accessibility violations`, async ({ page, api }) => {
		void api;
		await page.emulateMedia({ reducedMotion: 'reduce' });
		await page.goto(route);
		await page.waitForLoadState('networkidle');
		const { violations } = await new AxeBuilder({ page })
			.withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
			.analyze();
		expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`)).toEqual([]);
	});
