import type { Page as List, Pokemon, Species, TypeInfo } from './types.ts';
// src/lib/api/poke.ts
const API = 'https://pokeapi.co/api/v2/';
const STORE = 'dexterity-poke-1';
const STAMP = 'x-dexterity-at';
const WEEK = 7 * 864e5;

const asked = new Map<string, Promise<unknown>>();
let store: Promise<Cache | null> | undefined;
const open = () =>
	(store ??= Promise.resolve()
		.then(() => caches.open(STORE))
		.catch(() => null));

async function network(url: string): Promise<string> {
	for (let attempt = 0; ; attempt++) {
		const r = await fetch(url).catch((e: unknown) => (attempt ? Promise.reject(e) : null));
		if (r?.ok) {
			const body = await r.text();
			const kept = new Response(body, {
				headers: { 'content-type': 'application/json', [STAMP]: String(Date.now()) }
			});
			// a full disk or a private window must not cost the visitor the answer
			void open()
				.then((c) => c?.put(url, kept))
				.catch(() => {});
			return body;
		}
		if (attempt || (r && r.status < 500 && r.status !== 429)) throw Error(String(r?.status ?? 'offline'));
		await new Promise((f) => setTimeout(f, 400));
	}
}
async function load(url: string): Promise<unknown> {
	const hit = await (await open())?.match(url).catch(() => undefined);
	if (!hit) return JSON.parse(await network(url));
	if (Date.now() - Number(hit.headers.get(STAMP)) > WEEK) void network(url).catch(() => {});
	return hit.json();
}
/** One answer per address and visit. Stored for the next visit, and refreshed in the background after 7 days. */
export function get<T = any>(what: `http${string}`): Promise<T>;
export function get(what: `pokemon-species?${string}` | `pokemon?${string}`): Promise<List>;
export function get(what: `pokemon-species/${string}`): Promise<Species>;
export function get(what: `pokemon/${string}` | `pokemon/${number}`): Promise<Pokemon>;
export function get(what: `type/${string}`): Promise<TypeInfo>;
export function get<T = any>(what: string): Promise<T>;
export function get(what: string): Promise<unknown> {
	const url = (what.startsWith('http') ? what : API + what).replace(/\/$/, '');
	let p = asked.get(url);
	if (!p) {
		p = load(url);
		asked.set(url, p);
		p.catch(() => asked.delete(url));
	}
	return p;
}
/** Both answers a Pokémon page needs before it can draw. Never rejects: the page reports its own trouble. */
export const warm = (id: number) =>
	get(`pokemon/${id}`)
		.then((p) => get(p.species.url))
		.then(
			() => {},
			() => {}
		);
