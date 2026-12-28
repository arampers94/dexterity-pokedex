// @ts-nocheck
import { S } from '#lib/api/art.ts';
import { get } from '#lib/api/poke.ts';
import { hrefOf, visit } from '#lib/nav.ts';
import { idOf, nice } from '#lib/util/text.ts';

/** The guess box: suggestions, a right guess, a wrong one. */
export function guess(root, { hero }) {
	const $ = (q, r = root) => r.querySelector(q);
	const q = $('#q'),
		h = $('#hits');
	let L = [];
	get('pokemon-species?limit=1025')
		.then((d) => (L = d.results.map((r) => ({ n: r.name, id: idOf(r.url) }))))
		.catch(() => {});
	const show = () => {
		const v = q.value
			.toLowerCase()
			.trim()
			.replace(/^mega +/, '')
			.replace(/[ .]+/g, '-');
		h.innerHTML = !v
			? ''
			: L.filter((p) => p.n.includes(v) || String(p.id) === v)
					.sort((a, b) => b.n.startsWith(v) - a.n.startsWith(v) || a.id - b.id)
					.slice(0, 4)
					.map(
						(p) =>
							`<a data-i="${p.id}" href="${hrefOf(p.id)}"><img src="${S + p.id}.png" alt="">${nice(p.n)}</a>`
					)
					.join('');
	};
	q.oninput = show;
	$('#find').onsubmit = (e) => {
		e.preventDefault();
		const a = $('a', h);
		if (a) {
			if (hero.guess(+a.dataset.i)) h.innerHTML = '';
			else visit(+a.dataset.i);
		} else if (q.value.trim()) {
			const f = $('#find');
			f.classList.remove('no');
			void f.offsetWidth;
			f.classList.add('no');
		} else q.focus();
	};
	h.onclick = (e) => {
		const a = e.target.closest('a');
		if (a && !e.ctrlKey && !e.metaKey && !e.shiftKey && hero.guess(+a.dataset.i)) {
			e.preventDefault();
			h.innerHTML = '';
		}
	};
}
