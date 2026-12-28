const f32 = new Float32Array(1);
const u32 = new Uint32Array(f32.buffer);
/** A number as the 16 bits of a half float. */
export const half = (v: number) => {
	f32[0] = v;
	const x = u32[0];
	const s = (x >>> 16) & 0x8000;
	const e = ((x >>> 23) & 255) - 112;
	if (e <= 0) return s;
	if (e > 30) return s | 0x7bff;
	return s | (e << 10) | ((x >>> 13) & 1023);
};
