import { flameGrid } from './shape.ts';

const FRAMES = 36;
const SIZE = 140;
/** Works out the 36 looping flame sheets for one outline. `pace` leaves room for the page to breathe. */
onmessage = (e: MessageEvent<[Float32Array, number]>) => {
	const [distance, pace] = e.data;
	let n = 0;
	const next = () => {
		postMessage(flameGrid(distance, n / FRAMES, SIZE));
		if (++n >= FRAMES) return;
		if (pace) setTimeout(next, pace);
		else next();
	};
	next();
};
