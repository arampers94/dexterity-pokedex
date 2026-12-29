// Usage: npm run build:test, then node scripts/perf.mjs [page name ...]
// SIZE=wide|phone picks one size, MOCK=1 measures the mockup, GPU=1 leaves hardware acceleration on, RATE=6 slows the phone more.
// One page at a time on a quiet computer: two at once would measure each other.
import fs from 'node:fs';
import http from 'node:http';
import { chromium } from '@playwright/test';
import { preview } from 'vite';

const only = process.argv.slice(2);
const { MOCK, GPU, SIZE, RATE = 4 } = process.env;
const server = MOCK
	? http
			.createServer((q, r) => {
				r.setHeader('content-type', 'text/html; charset=utf-8');
				fs.createReadStream('reference/mockup.html').pipe(r);
			})
			.listen(4398)
	: await preview({ mode: 'test', logLevel: 'error', preview: { port: 4182, strictPort: true } });
const base = MOCK ? 'http://localhost:4398/' : 'http://localhost:4182';
const at = (mock, site) => (MOCK ? mock : site);
const stage = () => window.__stage?.ready();
const field = () => window.__srch?.ready() >= 1000;
const PAGES = [
	{
		name: 'landing',
		path: at('#/', '/'),
		up: () => document.querySelector('#top')?.className.includes('up'),
		act: (p) => p.click('#skip')
	},
	{
		name: 'next',
		path: at('#/pokemon/6', '/pokemon/charizard'),
		up: stage,
		act: (p) => p.keyboard.press('ArrowRight')
	},
	{
		name: 'form',
		path: at('#/pokemon/6', '/pokemon/charizard'),
		up: stage,
		act: (p) => p.locator('.tog[data-m]').first().dispatchEvent('click')
	},
	{ name: 'scroll', path: at('#/pokemon/6', '/pokemon/charizard'), up: stage, act: (p) => wheel(p, 500) },
	{ name: 'search', path: at('#/search/name', '/search'), up: field, act: (p) => p.fill('#sq', 'char') },
	{
		name: 'sort',
		path: at('#/search/sort', '/search/sort'),
		up: field,
		act: (p) => p.getByRole('button', { name: 'Height', exact: true }).click()
	},
	{
		name: 'browse',
		path: at('#/browse/all', '/browse'),
		up: () => document.querySelectorAll('.ti').length > 0,
		act: (p) => wheel(p, 500)
	}
];
const wheel = async (p, by) => {
	for (let i = 0; i < 12; i++) {
		await p.evaluate((by) => scrollBy({ top: by, behavior: 'smooth' }), by);
		await p.waitForTimeout(180);
	}
};
const frames = (page, ms) =>
	page.evaluate(
		(ms) =>
			new Promise((done) => {
				const gaps = [];
				let last = 0,
					start = 0;
				requestAnimationFrame(function tick(now) {
					if (last) gaps.push(now - last);
					else start = now;
					last = now;
					if (now - start < ms) return requestAnimationFrame(tick);
					gaps.sort((a, b) => a - b);
					done({
						fps: Math.round((gaps.length * 1000) / (now - start)),
						p95: Math.round(gaps[Math.floor(gaps.length * 0.95)]),
						worst: Math.round(gaps.at(-1))
					});
				});
			}),
		ms
	);
const show = ({ fps, p95, worst }) => `${fps} fps, 95% under ${p95} ms, worst ${worst} ms`;

const browser = await chromium.launch({
	channel: 'chromium',
	args: GPU ? [] : ['--disable-gpu', '--disable-gpu-compositing', '--disable-accelerated-2d-canvas']
});
for (const [size, viewport, slow] of [
	['wide', { width: 3440, height: 1440 }, 1],
	['phone', { width: 390, height: 844 }, +RATE]
]) {
	if (SIZE && SIZE !== size) continue;
	for (const run of PAGES) {
		if (only.length && !only.includes(run.name)) continue;
		const touch = size === 'phone';
		const context = await browser.newContext({
			viewport,
			deviceScaleFactor: touch ? 3 : 1,
			isMobile: touch,
			hasTouch: touch
		});
		const page = await context.newPage();
		await page.addInitScript(() => {
			window.__cls = 0;
			new PerformanceObserver((l) =>
				l.getEntries().forEach((e) => e.hadRecentInput || (window.__cls += e.value))
			).observe({ type: 'layout-shift', buffered: true });
		});
		await page.goto(base + run.path);
		// a page that never started must not pass for a smooth one
		await page.waitForFunction(run.up, null, { timeout: 60_000 });
		if (slow > 1)
			await (await context.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: slow });
		await page.waitForTimeout(3500);
		const rest = await frames(page, 2000);
		const during = frames(page, 2500);
		await run.act(page);
		const change = await during;
		const cls = await page.evaluate(() => window.__cls.toFixed(3));
		console.log(
			`${size.padEnd(6)}${run.name.padEnd(8)}rest ${show(rest)} | change ${show(change)} | shift ${cls}`
		);
		await context.close();
	}
}
await browser.close();
server.close();
process.exit(0);
