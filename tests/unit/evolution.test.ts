// tests/unit/evolution.test.ts
import { expect, test } from 'vitest';
import { evo9Label } from '../../src/lib/components/evolution.ts';

const how = (d: object, name = 'x', from = 'y') =>
	(evo9Label as any)([{ trigger: { name: 'level-up' }, ...d }], {
		name,
		from,
		itemUrl: () => '',
		sym: () => '',
		color: () => ''
	});

test.each([
	['level', { min_level: 36 }],
	['stone', { trigger: { name: 'use-item' }, item: { name: 'water-stone' } }],
	['friendship at night', { min_happiness: 160, time_of_day: 'night' }],
	['trade holding', { trigger: { name: 'trade' }, held_item: { name: 'metal-coat' } }],
	['known move', { known_move: { name: 'rollout' } }],
	['upside down', { min_level: 30, turn_upside_down: true }],
	['stat balance', { min_level: 20, relative_physical_stats: 1 }]
])('%s', (_, d) => expect(how(d)).toMatchSnapshot());
