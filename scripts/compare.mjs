// Usage: npm run build:test, then node scripts/compare.mjs [state name ...]. GL=1 compares the graphics card tier, SCALE=1.5 a scaled screen.
import fs from 'node:fs';
import http from 'node:http';
import { chromium } from '@playwright/test';
import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';
import { preview } from 'vite';
import { STATES } from './compare.states.mjs';

const only = process.argv.slice(2);
const OUT = '.compare';
const ART = '.art-cache';
const SCALE = +(process.env.SCALE || 1);
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(ART, { recursive: true });

const mock = http
	.createServer((q, r) => {
		r.setHeader('content-type', 'text/html; charset=utf-8');
		fs.createReadStream('reference/mockup.html').pipe(r);
	})
	.listen(4399);
const args = process.env.GL
	? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
	: [];
const browser = await chromium.launch({ args });
const held = new Map();
/** One copy of every outside file, shared by both pages, so only the site itself can differ. */
const share = (context) =>
	context.route(/pokeapi\.co|jsdelivr|raw\.githubusercontent|fonts\.g/, async (route) => {
		const url = route
			.request()
			.url()
			.replace(/@(master|main|[0-9a-f]{40})\//, '/')
			.replace(/\/$/, '');
		const file = `${ART}/${Buffer.from(url).toString('base64url').slice(-180)}`;
		if (!held.has(url)) {
			held.set(
				url,
				(async () => {
					if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file + '.json', 'utf8'));
					const r = await fetch(route.request().url(), {
						headers: { 'user-agent': 'Mozilla/5.0 Chrome/140' }
					});
					fs.writeFileSync(file, Buffer.from(await r.arrayBuffer()));
					const meta = { status: r.status, type: r.headers.get('content-type') ?? '' };
					fs.writeFileSync(file + '.json', JSON.stringify(meta));
					return meta;
				})()
			);
		}
		const meta = await held.get(url);
		await route.fulfill({
			status: meta.status,
			body: fs.readFileSync(file),
			contentType: meta.type,
			headers: { 'access-control-allow-origin': '*' }
		});
	});

const site = await preview({ mode: 'test', logLevel: 'error', preview: { port: 4180, strictPort: true } });
const rows = [];
const SIZES = [
	['desktop', { width: 1440, height: 810 }, false],
	['phone', { width: 390, height: 844 }, true]
];
const shoot = async (url, s, size, viewport, touch) => {
	const context = await browser.newContext({
		viewport,
		deviceScaleFactor: SCALE,
		hasTouch: touch,
		isMobile: touch,
		reducedMotion: s.moving ? 'no-preference' : 'reduce'
	});
	await share(context);
	await context.addInitScript((gl) => {
		if (gl) window.__forceGL = 1;
	}, !!process.env.GL);
	const page = await context.newPage();
	page.on('pageerror', (e) => console.log('  ', s.name, url, e.message));
	await page.goto(url);
	await page.evaluate(() => document.fonts.ready);
	if (/search/.test(url))
		await page.waitForFunction(() => window.__srch?.ready() >= 1000, null, { timeout: 60_000 });
	await page.waitForTimeout(s.wait ?? 3500);
	await s.act?.(page, size);
	await page.waitForTimeout(600);
	const shot = PNG.sync.read(await page.screenshot());
	await context.close();
	return shot;
};
const jobs = SIZES.flatMap((size) =>
	STATES.filter((s) => (!only.length || only.includes(s.name)) && (!s.size || s.size === size[0])).map(
		(s) => [size, s]
	)
);
const work = async () => {
	for (let job; (job = jobs.shift());) {
		const [[size, viewport, touch], s] = job;
		const [a, b] = await Promise.all(
			['http://localhost:4399/mockup.html' + s.mock, 'http://localhost:4180' + s.site].map((url) =>
				shoot(url, s, size, viewport, touch).catch((e) => {
					console.log('  ', size, s.name, url, e.message.split('\n')[0]);
					return new PNG(viewport);
				})
			)
		);
		const { width, height } = a;
		const sheet = new PNG({ width: width * 3, height });
		const diff = new PNG({ width, height });
		const off = pixelmatch(a.data, b.data, diff.data, width, height, { threshold: 0.12 }) / (width * height);
		[a, b, diff].forEach((p, i) => PNG.bitblt(p, sheet, 0, 0, width, height, i * width, 0));
		fs.writeFileSync(`${OUT}/${size}-${s.name}${process.env.GL ? '-gl' : ''}.png`, PNG.sync.write(sheet));
		rows.push([size, s.name, (off * 100).toFixed(2) + '%', off > (s.allow ?? 0.01) ? 'LOOK' : 'ok']);
		console.log(rows.at(-1).join('  '));
	}
};
// software WebGL uses every core by itself
await Promise.all(Array.from({ length: process.env.GL ? 1 : 6 }, work));
await browser.close();
mock.close();
await site.close();
process.exit(rows.some((r) => r[3] === 'LOOK') ? 1 : 0);
