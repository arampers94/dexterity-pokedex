export const flameWorker = () =>
	new Worker(new URL('./flame.worker.ts', import.meta.url), { type: 'module' });
