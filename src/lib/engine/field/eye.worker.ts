// src/lib/engine/field/eye.worker.ts
import { file } from '#lib/files.ts';
import { sketcher } from './sketcher.ts';

const ready = fetch(file('match.bin')).then(async (r) => (sketcher as any)(await r.arrayBuffer()));
onmessage = async (e: MessageEvent<{ s: unknown; id: number }>) =>
	postMessage({ id: e.data.id, r: (await ready).match(e.data.s) });
