// @ts-nocheck
import { still } from '#lib/util/dom.ts';
import { motion } from '#lib/motion.ts';

addEventListener(
	'click',
	(e) => {
		const b = e.target.closest?.('button,.plate');
		if (!b || b.classList.contains('mini') || still.matches) return;
		b.animate([{ scale: 1 }, { scale: 0.94, offset: 0.22 }, { scale: 1.05, offset: 0.6 }, { scale: 1 }], {
			duration: motion.press.squash,
			easing: 'ease-out'
		});
		b.animate(
			[
				{ boxShadow: '0 0 0 0 color-mix(in srgb,var(--neon-soft) 80%,transparent)' },
				{ boxShadow: '0 0 0 12px transparent' }
			],
			{ duration: motion.press.ring, easing: 'ease-out', composite: 'add' }
		);
	},
	true
);
