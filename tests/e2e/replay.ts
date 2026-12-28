import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { deflateSync, gunzipSync, gzipSync, crc32 } from 'node:zlib';
import { test as base, expect, type BrowserContext } from '@playwright/test';

const DIR = path.resolve('tests/e2e/recordings');
const ART = path.resolve('.art-cache');
const RECORD = process.env.RECORD === '1';
const REAL_ART = process.env.ART === 'real';
const name = (url: string) => createHash('sha1').update(url.replace(/\/$/, '')).digest('hex').slice(0, 20);

/** A plain egg shape: enough for outlines, atlases and sizes, and nobody's artwork. */
const egg = (() => {
	const made = new Map<string, Buffer>();
	const chunk = (type: string, data: Buffer) => {
		const body = Buffer.concat([Buffer.from(type), data]);
		const out = Buffer.alloc(body.length + 8);
		out.writeUInt32BE(data.length, 0);
		body.copy(out, 4);
		out.writeUInt32BE(crc32(body), body.length + 4);
		return out;
	};
	return (size: number, hue: number) => {
		const key = size + ':' + hue;
		if (made.has(key)) return made.get(key)!;
		const raw = Buffer.alloc((size * 4 + 1) * size);
		const rgb = [0, 2, 4].map((k) => Math.round(150 + 90 * Math.cos(((hue + k * 2) * Math.PI) / 6)));
		for (let y = 0; y < size; y++)
			for (let x = 0; x < size; x++) {
				const u = (x / size - 0.5) / 0.34;
				const v = (y / size - 0.52) / 0.42;
				if (u * u + v * v < 1) raw.set([...rgb, 255], y * (size * 4 + 1) + 1 + x * 4);
			}
		const head = Buffer.alloc(13);
		head.writeUInt32BE(size, 0);
		head.writeUInt32BE(size, 4);
		head.set([8, 6, 0, 0, 0], 8);
		const png = Buffer.concat([
			Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
			chunk('IHDR', head),
			chunk('IDAT', deflateSync(raw)),
			chunk('IEND', Buffer.alloc(0))
		]);
		made.set(key, png);
		return png;
	};
})();
/** One still 8 by 8 frame, all one color. */
const GIF = Buffer.from('R0lGODlhCAAIAIAAAP+AAAAAACwAAAAACAAIAAACB4SPqcvtXQA7', 'base64');
const CORS = { 'access-control-allow-origin': '*' };

/**
 * The page and the pad fight random opponents. Any Pokémon a test is not about is answered as Snorlax,
 * so a run never asks for something that was not recorded.
 */
const SUBJECTS = new Set([3, 4, 5, 6, 7, 8, 9, 10, 25, 26, 143, 172, 447, 448, 449]);
const cast = (url: string) =>
	url.replace(/(\/api\/v2\/pokemon(?:-species)?\/)(\d+)(?=\/?$)/, (all, path, id) =>
		+id > 10_000 || SUBJECTS.has(+id) ? all : path + 143
	);
const save = (file: string, body: Buffer) => {
	fs.mkdirSync(path.dirname(file), { recursive: true });
	const part = `${file}.${process.pid}.${Math.random().toString(36).slice(2)}`;
	fs.writeFileSync(part, body);
	fs.renameSync(part, file);
};

export async function replay(context: BrowserContext, api: string[] = []) {
	await context.route('https://pokeapi.co/**', async (route) => {
		const asked = route.request().url();
		api.push(asked);
		const url = cast(asked);
		const file = path.join(DIR, name(url) + '.json.gz');
		if (!fs.existsSync(file)) {
			if (!RECORD) throw Error('No recording for ' + url + '. Run: RECORD=1 npx playwright test --workers=1');
			const r = await fetch(url);
			save(file, gzipSync(JSON.stringify({ status: r.status, body: await r.text() }), { level: 9 }));
		}
		const { status, body } = JSON.parse(gunzipSync(fs.readFileSync(file)).toString());
		await route.fulfill({ status, body, contentType: 'application/json', headers: CORS });
	});
	await context.route(/https:\/\/(cdn\.jsdelivr\.net|raw\.githubusercontent\.com)\//, async (route) => {
		const url = route.request().url();
		if (REAL_ART) {
			const file = path.join(ART, name(url));
			if (!fs.existsSync(file)) {
				const r = await fetch(url);
				if (!r.ok) return route.fulfill({ status: r.status, headers: CORS });
				save(file, Buffer.from(await r.arrayBuffer()));
			}
			const type = /\.gif$/.test(url) ? 'image/gif' : /\.ogg$/.test(url) ? 'audio/ogg' : 'image/png';
			return route.fulfill({ body: fs.readFileSync(file), contentType: type, headers: CORS });
		}
		if (/\.ogg$/.test(url)) return route.fulfill({ status: 404, headers: CORS });
		if (/\.gif$/.test(url)) return route.fulfill({ body: GIF, contentType: 'image/gif', headers: CORS });
		const id = +(url.match(/(\d+)\.png$/)?.[1] ?? 0);
		const size = /\/other\//.test(url) ? 512 : 96;
		await route.fulfill({ body: egg(size, id % 12), contentType: 'image/png', headers: CORS });
	});
}

type Fixtures = { api: string[]; problems: string[] };
export type Options = { gl: boolean };
export const test = base.extend<Fixtures & Options>({
	/** Turns the graphics card tier on over software WebGL. */
	gl: [false, { option: true }],
	context: async ({ context, gl }, use) => {
		if (gl) await context.addInitScript(() => void ((window as any).__forceGL = 1));
		await use(context);
	},
	/** Addresses PokeAPI was asked for. */
	api: async ({ context }, use) => {
		const api: string[] = [];
		await replay(context, api);
		await use(api);
	},
	/** Console errors fail the test on their own. */
	problems: [
		async ({ page }, use) => {
			const list: string[] = [];
			page.on('pageerror', (e) => list.push(e.message));
			page.on('console', (m) => {
				if (m.type() === 'error' && !/status of 404/.test(m.text())) list.push(m.text());
			});
			await use(list);
			expect(list, 'console errors').toEqual([]);
		},
		{ auto: true }
	]
});
export { expect };
