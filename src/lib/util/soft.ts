let known: boolean | undefined;
/**
 * True when the browser draws without a graphics card. Every full-screen effect then costs whole frames,
 * so the sweep between pages, the slow change of the page colors and the figure's breathing during a
 * change stay off. Asked once, the first time it matters.
 */
export const soft = () => {
	if (known !== undefined) return known;
	if (__HOOKS__ && (window as any).__forceGL) return (known = false);
	try {
		const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true });
		gl?.getExtension('WEBGL_lose_context')?.loseContext();
		known = !gl;
	} catch {
		known = true;
	}
	document.documentElement.classList.toggle('soft', known);
	return known;
};
