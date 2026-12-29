import type { Pokemon, Species } from '#lib/api/types.ts';
import { dlg } from '#lib/components/pad/dialog.ts';
import { padCol } from '#lib/components/pad/forms.ts';
import { padArt, padFit, padHolo } from '#lib/components/pad/gif.ts';
import { padHas } from '#lib/components/pad/store.ts';
import { moved } from '#lib/nav.ts';
import { still } from '#lib/util/dom.ts';
import { motion } from '#lib/motion.ts';

export const padMini = (el: HTMLElement, P: Pokemon, sp: Species) => {
	const c = padCol({ id: P.id, t: P.types.map((z: any) => z.type.name) });
	el.classList.toggle('got', !!padHas(sp.id));
	el.dataset.sid = String(sp.id);
	el.innerHTML = `<i class="p9md"><u></u></i><span aria-hidden="true">Catch<br>Versus<br>Team</span><b></b><s></s>`;
	padArt(P.id)
		.then((a: any) => {
			const W = el.clientWidth || 172,
				z = padFit(a, W * 0.56, W * 0.52),
				h = { b: padHolo(a, c, z) };
			h.b.classList.add('p9mh');
			h.b.style.width = (z * a.width) / a.height + 'px';
			h.b.style.height = z + 'px';
			el.querySelector('.p9md')!.after(h.b);
		})
		.catch(() => {});
};

export let padSeen = false;

moved.add((to) => {
	if (!to.startsWith('/pokemon/')) padSeen = false;
});

export const padDock = (el: HTMLElement, calm: () => unknown, ok: () => boolean, open: () => void) => {
	const q = matchMedia('(max-width:940px),(max-aspect-ratio:21/20)'),
		far = () => `calc(100% + ${getComputedStyle(el).right}) 0`;
	let tm: any = 0;
	const say = () =>
			el.setAttribute(
				'aria-label',
				q.matches && el.classList.contains('tuck') ? 'Show data pad' : 'Open data pad'
			),
		later = (ms: any) => {
			clearTimeout(tm);
			tm = setTimeout(() => {
				if (!ok()) return;
				if (q.matches && !dlg.open) tuck();
			}, ms);
		},
		tuck = () => {
			if (el.classList.contains('tuck')) return;
			if (!still.matches)
				el.animate(
					[
						{ translate: '0 0', scale: 1 },
						{ translate: '14% 0', scale: 0.74, offset: 0.42, easing: motion.ease.tuckIn },
						{ translate: far(), scale: 0.6 }
					],
					{ duration: motion.dock.tuck, easing: motion.ease.tuck }
				);
			el.classList.add('tuck');
			say();
		},
		out = () => {
			clearTimeout(tm);
			if (!still.matches)
				el.animate(
					[
						{ translate: far(), scale: 0.6 },
						{ translate: '-5% 0', scale: 1.04, offset: 0.7 },
						{ translate: '0 0', scale: 1 }
					],
					{ duration: motion.dock.out, easing: motion.ease.out }
				);
			el.classList.remove('tuck');
			say();
			later(6000);
		};
	el.style.transformOrigin = '100% 50%';
	el.onclick = () => {
		if (q.matches && el.classList.contains('tuck')) return out();
		clearTimeout(tm);
		dlg.addEventListener('close', () => later(2500), { once: true });
		open();
	};
	if (padSeen) {
		el.classList.add('tuck');
		return say();
	}
	const id = setInterval(() => {
		if (!ok()) return clearInterval(id);
		if (!calm() || document.hidden) return;
		clearInterval(id);
		padSeen = true;
		if (!q.matches) return;
		if (!still.matches)
			(el.animate([{ scale: 1 }, { scale: 1.13, offset: 0.36 }, { scale: 0.97, offset: 0.7 }, { scale: 1 }], {
				duration: motion.dock.drop,
				easing: 'ease-out'
			}),
				el.querySelector('s')!.animate(
					[
						{ opacity: 1, inset: '0', boxShadow: '0 0 0 0 var(--neon-soft)' },
						{ opacity: 0, inset: '0', boxShadow: '0 0 0 16px var(--neon)' }
					],
					{ duration: motion.dock.ring, easing: 'ease-out' }
				));
		later(still.matches ? 2500 : 1150);
	}, 120);
};
