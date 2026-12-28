// tests/unit/pad-store.test.ts
import { beforeEach, expect, test, vi } from 'vitest';

let kept: Record<string, string>;
beforeEach(() => {
	kept = {};
	vi.stubGlobal('localStorage', {
		getItem: (k: string) => kept[k] ?? null,
		setItem: (k: string, v: string) => void (kept[k] = v)
	});
	vi.resetModules();
});
const open = () => import('../../src/lib/components/pad/store.ts');

test('starts empty, with a version', async () => {
	const { padStore, padSave } = await open();
	expect(padStore()).toEqual({ v: 1, app: 'catch', got: [], team: [] });
	padSave();
	expect(JSON.parse(kept['dexterity.pad']).v).toBe(1);
});
test('keeps saves made by the mockup, which had no version', async () => {
	kept['dexterity.pad'] = JSON.stringify({ app: 'team', got: [[6, 3, 0]], team: [6, 25] });
	const { padStore, padHas } = await open();
	expect(padStore()).toEqual({ v: 1, app: 'team', got: [[6, 3, 0]], team: [6, 25] });
	expect(padHas(6)).toEqual([6, 3, 0]);
});
test('survives damaged saves', async () => {
	kept['dexterity.pad'] = '{"got":[null,[9999,1,0],[1,1,0]],"team":"x"}';
	expect((await open()).padStore()).toEqual({ v: 1, app: 'catch', got: [[1, 1, 0]], team: [] });
	kept['dexterity.pad'] = 'not json';
	vi.resetModules();
	expect((await open()).padStore().got).toEqual([]);
});
