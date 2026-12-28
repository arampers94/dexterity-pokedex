import { beforeEach, expect, test, vi } from 'vitest';

const DAY = 864e5;
class FakeCache {
	held = new Map<string, Response>();
	match = async (u: string) => this.held.get(u)?.clone();
	put = async (u: string, r: Response) => void this.held.set(u, r);
}
let cache: FakeCache;
let calls: string[];
let answer: (u: string) => Response | Promise<Response>;
const fresh = async () => {
	vi.resetModules();
	return import('../../src/lib/api/poke.ts');
};
beforeEach(() => {
	vi.useRealTimers();
	cache = new FakeCache();
	calls = [];
	answer = (u) => Response.json({ u });
	vi.stubGlobal('caches', { open: async () => cache });
	vi.stubGlobal('fetch', async (u: string) => {
		calls.push(u);
		return answer(u);
	});
});

test('asks once for the same thing, however it is spelled', async () => {
	const { get } = await fresh();
	await Promise.all([get('pokemon/6'), get('https://pokeapi.co/api/v2/pokemon/6/'), get('pokemon/6')]);
	expect(calls).toEqual(['https://pokeapi.co/api/v2/pokemon/6']);
});
test('a second visit within 7 days makes no requests', async () => {
	await (await fresh()).get('pokemon/6');
	const again = await fresh();
	expect(await again.get('pokemon/6')).toEqual({ u: 'https://pokeapi.co/api/v2/pokemon/6' });
	expect(calls).toHaveLength(1);
});
test('after 7 days the stored copy is served at once and refreshed behind it', async () => {
	await (await fresh()).get('pokemon/6');
	vi.useFakeTimers({ now: Date.now() + 8 * DAY, toFake: ['Date'] });
	answer = () => Response.json({ newer: true });
	expect(await (await fresh()).get('pokemon/6')).toEqual({ u: 'https://pokeapi.co/api/v2/pokemon/6' });
	await vi.waitFor(() => expect(calls).toHaveLength(2));
	await vi.waitFor(async () => expect(await (await fresh()).get('pokemon/6')).toEqual({ newer: true }));
});
test('retries once when the server stumbles', async () => {
	let n = 0;
	answer = () => (n++ ? Response.json({ ok: 1 }) : new Response('', { status: 503 }));
	expect(await (await fresh()).get('pokemon/6')).toEqual({ ok: 1 });
	expect(calls).toHaveLength(2);
});
test('does not retry something that does not exist, and can ask again later', async () => {
	const { get } = await fresh();
	answer = () => new Response('', { status: 404 });
	await expect(get('pokemon/nope')).rejects.toThrow('404');
	expect(calls).toHaveLength(1);
	answer = () => Response.json({ ok: 1 });
	expect(await get('pokemon/nope')).toEqual({ ok: 1 });
});
test('works where Cache Storage does not', async () => {
	vi.stubGlobal('caches', undefined);
	expect(await (await fresh()).get('pokemon/6')).toEqual({ u: 'https://pokeapi.co/api/v2/pokemon/6' });
});
