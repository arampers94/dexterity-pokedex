import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from './replay.ts';

const scan = async (page: any) => {
	const { violations } = await new AxeBuilder({ page })
		.withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
		.analyze();
	return violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`);
};
const live = async (page: any, path = '/pokemon/charizard') => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto(path);
	await page.waitForFunction(() => (window as any).__stage?.ready(), null, { timeout: 40_000 });
};
const pad = async (page: any, isMobile: boolean) => {
	const mini = page.locator('.mini');
	if (isMobile) {
		await expect(mini).toHaveClass(/tuck/, { timeout: 15_000 });
		await mini.locator('s').click({ force: true });
	}
	await mini.click();
	await expect(page.locator('#dlg')).toBeVisible();
};

test('a whole Pokémon page passes', async ({ page, api }) => {
	void api;
	await live(page);
	for (const s of ['.power7', '.match7', '.battle7', '.evo7', '.games7', '.wild7', '.next7']) {
		await page.evaluate((q: string) => document.querySelector(q)?.scrollIntoView(), s);
		await page.waitForTimeout(500);
	}
	expect(await scan(page)).toEqual([]);
});
test('the forms menu passes', async ({ page, api, isMobile }) => {
	void api;
	await live(page);
	if (isMobile) await page.click('.fmb');
	await page.waitForTimeout(400);
	expect(await scan(page)).toEqual([]);
});
for (const app of ['Catch', 'Versus', 'Team'])
	test(`the pad passes: ${app}`, async ({ page, api, isMobile }) => {
		void api;
		await live(page);
		await pad(page, isMobile);
		await page.getByRole('button', { name: app, exact: true }).click();
		await page.waitForTimeout(2_000);
		expect(await scan(page)).toEqual([]);
	});
test('search results and an open group pass', async ({ page, api, isMobile }) => {
	void api;
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/search');
	await page.waitForFunction(() => (window as any).__srch?.ready() >= 1000, null, { timeout: 40_000 });
	await page.fill('#sq', 'char');
	await page.waitForTimeout(800);
	expect(await scan(page)).toEqual([]);
	await page.goto('/search/sort');
	await page.waitForFunction(() => (window as any).__srch?.ready() >= 1000, null, { timeout: 40_000 });
	await page.getByRole('button', { name: 'Type', exact: true }).click();
	if (isMobile) await page.locator('.gh button', { hasText: 'Water' }).click();
	await page.waitForTimeout(800);
	expect(await scan(page)).toEqual([]);
});
test('the not found page passes', async ({ page, api }) => {
	void api;
	await page.goto('/pokemon/nobody');
	await expect(page.locator('.no')).toBeVisible();
	expect(await scan(page)).toEqual([]);
});
test('the keyboard reaches every control and shows where it is', async ({ page, api, isMobile }) => {
	test.skip(isMobile, 'keyboards belong to the desktop');
	void api;
	for (const route of ['/', '/browse', '/search/draw', '/pokemon/charizard']) {
		if (route.startsWith('/pokemon')) await live(page);
		else {
			await page.goto(route);
			await page.waitForTimeout(2_500);
		}
		await page.evaluate(() => scrollTo(0, 0));
		const seen = await page.evaluate(() => {
			const own = (e: Element) => (e.checkVisibility({ visibilityProperty: true }) ? e : null);
			return [...document.querySelectorAll('header a, main a[href], main button, main input')].filter(own)
				.length;
		});
		const reached = new Set<string>();
		for (let i = 0; i < Math.min(seen, 40); i++) {
			await page.keyboard.press('Tab');
			await page.waitForTimeout(60);
			const at = await page.evaluate(() => {
				const e = document.activeElement as HTMLElement;
				if (!e || e === document.body) return null;
				const c = getComputedStyle(e);
				const box = e.closest('form');
				const lit =
					c.outlineStyle !== 'none' ||
					c.boxShadow !== 'none' ||
					// a tile in Browse fills with its color
					(e.matches('.ti') && +getComputedStyle(e, '::before').opacity > 0) ||
					(!!box && (e.tagName === 'INPUT' || getComputedStyle(box).boxShadow !== 'none'));
				(e as any).__n ??= Math.random();
				return {
					key: String((e as any).__n),
					lit,
					what: e.outerHTML.slice(0, 90)
				};
			});
			if (!at) break;
			expect(at.lit, `${route} ${at.what}`).toBe(true);
			reached.add(at.key);
		}
		expect(reached.size, route).toBeGreaterThan(Math.min(seen, 40) * 0.6);
	}
});
test('fingers get 44 px', async ({ page, api, isMobile }) => {
	test.skip(!isMobile, 'touch only');
	void api;
	const small: string[] = [];
	for (const route of ['/', '/browse', '/search', '/search/draw', '/search/sort', '/pokemon/charizard']) {
		if (route.startsWith('/pokemon')) await live(page);
		else {
			await page.goto(route);
			await page.waitForTimeout(2_500);
		}
		small.push(
			...(await page.evaluate((route: string) => {
				const out: string[] = [];
				for (const e of document.querySelectorAll('a[href], button')) {
					if (!e.checkVisibility({ visibilityProperty: true })) continue;
					const r = e.getBoundingClientRect();
					if (!r.width) continue;
					let [w, h] = [r.width, r.height];
					for (const q of ['::before', '::after']) {
						const c = getComputedStyle(e, q);
						if (c.content === 'none' || c.position !== 'absolute' || c.pointerEvents === 'none') continue;
						w = Math.max(w, parseFloat(c.width) || 0);
						h = Math.max(h, parseFloat(c.height) || 0);
					}
					if (w < 43.5 || h < 43.5)
						out.push(
							`${route} ${e.tagName.toLowerCase()}.${e.className || e.id} ${Math.round(w)}x${Math.round(h)} ${(e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 20)}`
						);
				}
				return out;
			}, route))
		);
	}
	// links inside a sentence, the hidden link for screen readers, and the eleven colors that share one row
	const allowed = / a\. \d+x\d+ PokeAPI$| a\.sr | button\.(any)? 3\dx44 /;
	expect([...new Set(small)].filter((s) => !(allowed.test(s) && !/browse button/.test(s)))).toEqual([]);
});
test('the build keeps its security and cache headers', () => {
	const out = path.resolve('.cloudflare/output/v1/workers/default/assets');
	const headers = fs.readFileSync(out + '/_headers', 'utf8');
	for (const line of [
		'X-Content-Type-Options: nosniff',
		'X-Frame-Options: DENY',
		'Referrer-Policy: strict-origin-when-cross-origin',
		'Cache-Control: public, immutable, max-age=31536000'
	])
		expect(headers).toContain(line);
	for (const page of ['index.html', 'browse.html', 'pokemon/charizard.html']) {
		const html = fs.readFileSync(path.join(out, page), 'utf8');
		expect(html).toContain('http-equiv="content-security-policy"');
		expect(html).not.toMatch(/'unsafe-eval'|script-src[^;"]*'unsafe-inline'/);
	}
});
