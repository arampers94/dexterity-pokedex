declare global {
	const __HOOKS__: boolean;
	namespace App {
		interface PageState {
			/** Which form of the Pokémon is on stage: an id from PokeAPI. */
			form?: number;
		}
	}
}
export {};
