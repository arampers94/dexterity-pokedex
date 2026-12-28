import fs from 'node:fs';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
const { NEO, OWN, GL } = await vite.ssrLoadModule('/src/lib/data/look.ts');
const index = JSON.parse(fs.readFileSync('src/lib/data/index.json', 'utf8'));
await vite.close();

const font = fs
	.readFileSync('node_modules/@fontsource-variable/sora/files/sora-latin-wght-normal.woff2')
	.toString('base64');
const logo = fs.readFileSync('reference/assets/logo.svg', 'utf8');
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const sym = (t, extra = '') =>
	`<svg viewBox="0 0 24 24" ${extra}><path fill="currentColor" fill-rule="evenodd" d="${GL[t]}"/></svg>`;
const card = ({ title, small, types = [], colors }) => {
	const [neon, soft, ground, , mid] = colors;
	const size = Math.min(
		150,
		1040 / (Math.max(...title.split(' ').map((w) => w.length), title.length / 2) * 0.56)
	);
	return `<style>@font-face{font-family:Sora;src:url(data:font/woff2;base64,${font})}
*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;overflow:hidden;position:relative;color:#fff;font:400 30px/1.3 Sora;--mid:${mid ?? `color-mix(in srgb,${ground} 58%,${neon})`};background:linear-gradient(#03060f,color-mix(in srgb,var(--mid) 60%,${ground}) 84%,#03060f 85%)}
.moon{position:absolute;right:-40px;top:-60px;width:620px;height:620px;border-radius:50%;background:color-mix(in srgb,var(--mid) 80%,${neon});opacity:.75}
.mark{position:absolute;right:70px;top:50px;width:400px;color:${neon};opacity:.5}.logo{position:absolute;left:72px;top:60px}.logo svg{height:64px;width:auto}
.t{position:absolute;left:72px;right:72px;bottom:72px}h1{font-weight:300;font-size:${size}px;line-height:1.02;letter-spacing:-.055em;margin-bottom:26px;text-shadow:0 0 5px ${soft},0 0 20px ${neon},0 0 64px ${neon}}
.r{display:flex;gap:12px;align-items:center}.p{display:flex;align-items:center;gap:12px;padding:10px 30px 10px 26px;color:#03060f;clip-path:polygon(16px 0,100% 0,calc(100% - 16px) 100%,0 100%)}.p svg{width:32px;height:32px}</style>
<div class="moon"></div>${types[0] ? sym(types[0], 'class="mark"') : ''}<div class="logo">${logo}</div><div class="t"><h1>${title}</h1><div class="r">${types.map((t) => `<span class="p" style="background:${NEO[t][0]}">${sym(t)}${cap(t)}</span>`).join('')}<span>${small}</span></div></div>`;
};
const blue = ['#39adff', '#b8f8ff', '#002268', '', '#1a4fa0'];
const cards = [
	['home', { title: 'Dexterity', small: 'The living Pokédex', colors: blue }],
	['browse', { title: 'Browse all 1,025', small: 'Dexterity, the living Pokédex', colors: blue }],
	['search', { title: 'Search by name', small: 'Dexterity, the living Pokédex', colors: blue }],
	['search-draw', { title: 'Search by drawing', small: 'Dexterity, the living Pokédex', colors: blue }],
	['search-sort', { title: 'Rearrange them all', small: 'Dexterity, the living Pokédex', colors: blue }],
	...Object.keys(NEO).map((t) => [
		'browse-' + t,
		{ title: cap(t) + ' type', small: 'Dexterity, the living Pokédex', types: [t], colors: NEO[t] }
	]),
	...index.map((p) => [
		p.slug,
		{ title: p.name, small: 'No. ' + p.id, types: p.types, colors: OWN[p.id] ?? NEO[p.types[0]] }
	])
];
fs.mkdirSync('static/share', { recursive: true });
const browser = await chromium.launch();
const pages = await Promise.all(
	Array.from({ length: 6 }, () => browser.newPage({ viewport: { width: 1200, height: 630 } }))
);
let next = 0;
await Promise.all(
	pages.map(async (page) => {
		while (next < cards.length) {
			const [name, c] = cards[next++];
			await page.setContent(card(c));
			await page.evaluate(() => document.fonts.ready);
			await page.screenshot({ path: `static/share/${name}.jpg`, type: 'jpeg', quality: 78 });
		}
	})
);
await browser.close();
console.log(cards.length, 'cards');
