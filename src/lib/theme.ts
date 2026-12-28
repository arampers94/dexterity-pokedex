/** The one owner of the page colors on :root. Called with nothing, it returns to the defaults. */
export function theme(neon = '', soft = '', ground?: string, mid?: string) {
	const s = document.documentElement.style;
	const put = (k: string, v: string) => (v ? s.setProperty(k, v) : s.removeProperty(k));
	put('--neon', neon);
	put('--neon-soft', soft);
	if (ground !== undefined) put('--ground', ground);
	if (mid !== undefined) put('--mid', mid);
}
/** Leaving a Pokémon keeps its neon and drops its ground, as in the mockup. */
export const resetGround = () => document.documentElement.style.setProperty('--ground', '#002268');
