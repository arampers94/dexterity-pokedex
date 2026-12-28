// src/lib/nav.ts
import { SLUGS } from '#lib/data/slugs.ts';

type Go = (
	path: string,
	options?: {
		state?: { form?: number };
		replace?: boolean;
		shallow?: boolean;
		reset?: boolean;
		persistState?: boolean;
	}
) => void;

let go: Go = () => {};
/** The layout hands over SvelteKit's `goto`, so the engines never import the framework. */
export const setNavigator = (f: Go) => void (go = f);
/** Called with the new path each time the address is about to change. */
export const moved = new Set<(to: string) => void>();

/** Forms that are linked directly, and the species they belong to. */
const FORMS: Record<number, number> = { 10059: 448 };
export const hrefOf = (id: number) => '/pokemon/' + (SLUGS[(FORMS[id] ?? id) - 1] ?? id);
export const hrefType = (type: string) => '/browse/' + type;
export const visit = (id: number) =>
	go(hrefOf(id), FORMS[id] ? { state: { form: id }, persistState: true } : {});
/** A numbered address can name a form. `load` notes it here, because a redirect cannot carry history state. */
export const arriving = { slug: '', form: 0 };
/** False until the first page has started. */
export const awake = { yet: false };
export const visitPath = (path: string) => go(path);
/** A filter or a mode changed: a new address for the same page, with no jump to the top. */
export const swapPath = (path: string) => go(path, { replace: true, reset: false });
/** A form changed: same address, remembered by this entry in the history. */
export const swapForm = (form: number) =>
	go(location.pathname, {
		replace: true,
		shallow: true,
		reset: false,
		persistState: true,
		state: form ? { form } : {}
	});
/** Resolves when the Pokémon page has drawn itself, so the sweep reveals the finished page. */
export const arrival = {
	done: () => {},
	wait: () =>
		new Promise<void>((ok) => {
			const t = setTimeout(ok, 1500);
			arrival.done = () => {
				clearTimeout(t);
				ok();
			};
		})
};
