declare global {
	/** Chrome only: how much memory the device has, and whether Data Saver is on. */
	interface Navigator {
		deviceMemory?: number;
		connection?: { saveData?: boolean };
	}
	const __HOOKS__: boolean;
	namespace App {
		interface PageState {
			/** Which form of the Pokémon is on stage: an id from PokeAPI. */
			form?: number;
		}
	}
}
export {};
