// Every state to compare. `mock` is the mockup's address, `site` the new one.
const pause = (page, ms) => page.waitForTimeout(ms);
const scrollTo = (q) => async (page) => {
	await page.evaluate((q) => document.querySelector(q).scrollIntoView(), q);
	await pause(page, 2500);
};
const sort = (name) => async (page) => {
	await page.getByRole('button', { name, exact: true }).click();
	await pause(page, 2500);
};
const pad = (app) => async (page, size) => {
	await page.evaluate(
		(app) =>
			localStorage.setItem(
				'dexterity.pad',
				JSON.stringify({
					app,
					got: [
						[6, 3, 0],
						[25, 1, 1]
					],
					team: [6, 25, 9]
				})
			),
		app
	);
	await page.reload();
	await pause(page, 5000);
	if (size === 'phone') await page.locator('.mini').click({ force: true });
	if (!(await page.locator('#dlg[open]').count())) await page.locator('.mini').click({ force: true });
	await pause(page, 5000);
};
const zard = { mock: '#/pokemon/6', site: '/pokemon/charizard' };
export const STATES = [
	{ name: 'landing', mock: '#/', site: '/', wait: 7000 },
	{ name: 'pokemon', ...zard, wait: 6000 },
	{ name: 'stats', ...zard, wait: 4000, act: scrollTo('.power7') },
	{ name: 'matchups', ...zard, wait: 4000, act: scrollTo('.match7'), allow: 0.05 },
	// a random opponent
	{ name: 'moves', ...zard, wait: 4000, act: scrollTo('.battle7'), allow: 0.1 },
	{ name: 'evolution', mock: '#/pokemon/133', site: '/pokemon/eevee', wait: 4000, act: scrollTo('.evo7') },
	{ name: 'games', ...zard, wait: 4000, act: scrollTo('.games7') },
	{ name: 'wild', ...zard, wait: 4000, act: scrollTo('.wild7') },
	{ name: 'onward', ...zard, wait: 4000, act: scrollTo('.next7') },
	{
		name: 'gigantamax',
		...zard,
		wait: 5000,
		act: async (page, size) => {
			if (size === 'phone') await page.click('.fmb');
			await page.locator('.tog', { hasText: 'Gigantamax' }).click();
			await pause(page, 5000);
		}
	},
	{ name: 'browse', mock: '#/browse/all', site: '/browse' },
	{ name: 'browse-fire', mock: '#/browse/fire', site: '/browse/fire' },
	{ name: 'search-name', mock: '#/search/name', site: '/search', wait: 5000 },
	{
		name: 'search-results',
		mock: '#/search/name',
		site: '/search',
		wait: 5000,
		act: async (page) => {
			await page.fill('#sq', 'char');
			await pause(page, 2500);
		}
	},
	// on phones the picked color is narrower than in the mockup, so the others are wide enough to tap
	{ name: 'search-draw', mock: '#/search/draw', site: '/search/draw', wait: 12000, allow: 0.02 },
	{ name: 'search-type', mock: '#/search/sort', site: '/search/sort', wait: 5000, act: sort('Type') },
	{ name: 'search-height', mock: '#/search/sort', site: '/search/sort', wait: 5000, act: sort('Height') },
	{
		name: 'search-type-open',
		size: 'phone',
		mock: '#/search/sort',
		site: '/search/sort',
		wait: 5000,
		act: async (page) => {
			await sort('Type')(page);
			await page.locator('.gh button', { hasText: 'Water' }).click();
			await pause(page, 2000);
		}
	},
	// random parts: the wild Pokémon's opponent and the gaps the team suggests
	{ name: 'pad-catch', ...zard, wait: 1000, act: pad('catch') },
	{ name: 'pad-versus', ...zard, wait: 1000, act: pad('versus'), allow: 0.2 },
	{ name: 'pad-team', ...zard, wait: 1000, act: pad('team'), allow: 0.05 }
];
