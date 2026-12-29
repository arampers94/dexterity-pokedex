import { S } from '#lib/api/art.ts';
import { get } from '#lib/api/poke.ts';
import { sym } from '#lib/components/plate.ts';
import { NEO, OWN } from '#lib/data/look.ts';
import { GEN, ODD } from '#lib/data/names.ts';
import { SLUGS } from '#lib/data/slugs.ts';
import { TYPES } from '#lib/data/types.ts';
import { hrefOf, swapPath, visit } from '#lib/nav.ts';
import { cap, esc, nice } from '#lib/util/text.ts';
let kept: any = null;

/** The roster with its filters. `k` is a type, or anything else for all of them. */
export function browse(app: HTMLElement, k: string) {
	const $ = (q: string, r: any = app): any => r.querySelector(q);
	let dead = false,
		io: IntersectionObserver,
		stop = () => io?.disconnect();
	const ok = () => !dead,
		types = Object.keys(NEO);
	const ready = (async () => {
		let on = NEO[k] ? [k] : [],
			reg = -1,
			form = '',
			sort = 0,
			q = '',
			n = 0,
			list: any[] = [],
			cur = 0;
		const STEP = 96;
		app.innerHTML = `<h1 class="sr">Browse Pokémon</h1><form class="bs" role="search"><input id="bq" type="search" autocomplete="off" aria-label="Search by name, number or type" placeholder="Search 1,025 Pokémon"><output aria-live="polite"></output></form>
 <div class="filt"><div class="ft7" role="group" aria-label="Type">${types.map((t) => `<button data-t="${t}" aria-pressed="false" style="--c:${NEO[t][0]}">${sym(t)}<b>${cap(t)}</b></button>`).join('')}</div>
 <div class="fr7"><div role="group" aria-label="Region"><button data-g="-1">All regions</button>${GEN.map((g, i) => `<button data-g="${i}">${g[0]}</button>`).join('')}</div><div role="group" aria-label="Forms"><button data-f="mega">Mega</button><button data-f="gmax">Gigantamax</button></div><button class="srt">By number</button></div></div>
 <div class="pickr"><a class="pick" href="#"><svg class="moon" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="50"/></svg><span class="em"></span><img alt=""><strong></strong><span class="pn"></span><span class="pt"></span></a><div class="roster"></div></div>`;
		const bq = $('#bq'),
			ros = $('.roster'),
			pk = $('.pick'),
			out = $('.bs output');
		// the roster itself ships with the site, so it draws at once. only who has a Mega or Gigantamax form is asked for
		const all: any[] = SLUGS.map((s, i) => ({
			id: i + 1,
			s,
			n: ODD[s] || nice(s).replace(/(^| )\w/g, (c) => c.toUpperCase()),
			t: TYPES[i]
		}));
		let formed = false;
		const forms = async () => {
			const names = (await get('pokemon?limit=2000')).results.map((r: any) => r.name),
				mega = new Set(
					names
						.filter((x: string) => /-(mega|primal)(-[xyz])?$/.test(x))
						.map((x: string) => x.replace(/-(mega|primal)(-[xyz])?$/, ''))
				),
				gmax = new Set(names.filter((x: string) => x.endsWith('-gmax')).map((x: any) => x.slice(0, -5))),
				starts = (set: any, x: string) => set.has(x) || [...set].some((y) => y.startsWith(x + '-'));
			all.forEach((p) => {
				p.m = starts(mega, p.s);
				p.g = starts(gmax, p.s);
			});
			formed = true;
		};
		void forms().catch(() => {});
		const show = (p: any) => {
			if (!p || cur === p.id) return;
			cur = p.id;
			const c = OWN[p.id] || NEO[p.t[0]],
				s = pk.style;
			s.setProperty('--neon', c[0]);
			s.setProperty('--neon-soft', c[1]);
			s.setProperty('--ground', c[2]);
			s.setProperty('--mid', c[4] || `color-mix(in srgb,${c[2]} 58%,${c[0]})`);
			pk.href = hrefOf(p.id);
			pk.dataset.i = p.id;
			$('.em', pk).innerHTML = sym(p.t[0]);
			const im = $('img', pk);
			im.src = S + 'other/home/' + p.id + '.png';
			im.style.animation = 'none';
			im.offsetWidth;
			im.style.animation = '';
			$('strong', pk).textContent = p.n;
			$('strong', pk).style.setProperty('--len', Math.max(...p.n.split(' ').map((w: any) => w.length)));
			$('.pn', pk).textContent = 'No. ' + p.id;
			$('.pt', pk).innerHTML = p.t
				.map((t: any) => `<span class="plate" style="--c:${NEO[t][0]}">${sym(t)}<b>${cap(t)}</b></span>`)
				.join('');
			ros.querySelector('.is')?.classList.remove('is');
			ros.querySelector(`[data-i="${p.id}"]`)?.classList.add('is');
		};
		// on a phone the first screen's pictures go ahead: the picture server sends everything asked for side by side
		const FIRST = 9;
		let ahead = innerWidth <= 940 && !kept ? FIRST : 0;
		const rest = () => {
			ahead = 0;
			ros.querySelectorAll('[data-src]').forEach((im: any) => {
				im.src = im.dataset.src;
				im.removeAttribute('data-src');
			});
		};
		const tile = (p: any, i: number) =>
			`<a class="ti" data-i="${p.id}" href="${hrefOf(p.id)}" style="--c:${NEO[p.t[0]][0]};--d:${NEO[p.t[1] || p.t[0]][0]}"><img loading="lazy" decoding="async" ${ahead && n + i >= ahead ? 'data-src' : 'src'}="${S}other/home/${p.id}.png" alt=""><b>${esc(p.n)}</b></a>`;
		const more = () => {
			if (n >= list.length) return;
			ros.insertAdjacentHTML(
				'beforeend',
				list
					.slice(n, n + STEP)
					.map(tile)
					.join('')
			);
			n += STEP;
			io.disconnect();
			const z = ros.lastElementChild;
			if (z && n < list.length) io.observe(z);
		};
		io = new IntersectionObserver((e) => e.some((x) => x.isIntersecting) && more(), { rootMargin: '900px' });
		const draw = () => {
			const w = q.toLowerCase().trim(),
				slug = w.replace(/[ .']+/g, '-');
			list = all.filter(
				(p: any) =>
					on.every((t) => p.t.includes(t)) &&
					(reg < 0 || (p.id >= GEN[reg][1] && p.id <= GEN[reg][2])) &&
					(form !== 'mega' || p.m) &&
					(form !== 'gmax' || p.g) &&
					(!w ||
						p.s.includes(slug) ||
						p.n.toLowerCase().includes(w) ||
						String(p.id) === w.replace(/^#?0*/, '') ||
						p.t.includes(w))
			);
			if (sort) list.sort((a: any, b: any) => (a.n < b.n ? -1 : 1));
			if (w) list.sort((a: any, b: any) => b.s.startsWith(slug) - a.s.startsWith(slug));
			n = 0;
			ros.innerHTML = '';
			out.textContent = list.length.toLocaleString('en-US');
			out.setAttribute('aria-label', list.length + ' Pokémon found');
			pk.hidden = !list.length;
			app
				.querySelectorAll('[data-t]')
				.forEach((b: any) => b.setAttribute('aria-pressed', on.includes(b.dataset.t)));
			app
				.querySelectorAll('[data-g]')
				.forEach((b: any) => b.setAttribute('aria-pressed', +b.dataset.g === reg));
			app
				.querySelectorAll('[data-f]')
				.forEach((b: any) => b.setAttribute('aria-pressed', b.dataset.f === form));
			if (!list.length) {
				ros.innerHTML =
					'<div class="none"><p>No Pokémon match these filters.</p><button class="tog">Clear filters</button></div>';
				$('.none button').onclick = () => {
					on = [];
					reg = -1;
					form = '';
					q = bq.value = '';
					draw();
				};
				return;
			}
			more();
			cur = 0;
			show(list[0]);
		};
		$('.filt').onclick = (e: any) => {
			const b = e.target.closest('button');
			if (!b) return;
			const d = b.dataset;
			if (d.t) {
				on = on.includes(d.t) ? on.filter((t) => t !== d.t) : [...on, d.t].slice(-2);
				((app.dataset.type = on[0] || 'all'), swapPath(on[0] ? '/browse/' + on[0] : '/browse'));
			} else if (d.g) reg = +d.g;
			else if (d.f) form = form === d.f ? '' : d.f;
			else {
				sort ^= 1;
				b.textContent = sort ? 'By name' : 'By number';
			}
			const go = () => {
				if (!ok()) return;
				draw();
				if (scrollY > $('.filt').offsetTop) scrollTo(0, 0);
			};
			if (!form || formed) return go();
			// pressed before the answer came
			forms()
				.catch(() => (form = ''))
				.then(go);
		};
		let tm: any;
		bq.oninput = () => {
			clearTimeout(tm);
			tm = setTimeout(() => {
				q = bq.value;
				draw();
				scrollTo(0, 0);
			}, 90);
		};
		$('.bs').onsubmit = (e: any) => {
			e.preventDefault();
			if (list[0]) visit(list[0].id);
		};
		const at = (e: any) => {
			const a = e.target.closest('.ti');
			if (a) show(all[a.dataset.i - 1]);
		};
		ros.onpointerover = (e: any) => e.pointerType !== 'touch' && at(e);
		ros.onfocusin = at;
		const fit = () => {
			const r = pk.parentNode.getBoundingClientRect().top,
				t = $('.bs').offsetHeight;
			pk.style.setProperty('--ph', innerHeight - Math.max(t, r) + 'px');
		};
		addEventListener('scroll', fit, { passive: true });
		addEventListener('resize', fit);
		{
			const s0 = stop;
			stop = () => {
				s0();
				removeEventListener('scroll', fit);
				removeEventListener('resize', fit);
			};
		}
		fit();
		// coming back lands on the same spot
		const keep = kept;
		draw();
		if (ahead) {
			let left = FIRST;
			const one = () => --left || rest();
			[...ros.querySelectorAll('img')].slice(0, FIRST).forEach((im: any) => {
				im.addEventListener('load', one, { once: true });
				im.addEventListener('error', one, { once: true });
			});
			// filtered before they came, or a slow line
			setTimeout(rest, 4000);
		}
		if (keep && keep.k === k) {
			({ on, reg, form, sort, q } = keep);
			bq.value = q;
			$('.srt').textContent = sort ? 'By name' : 'By number';
			draw();
			while (n < keep.n && n < list.length) more();
			scrollTo(0, keep.y);
			cur = 0;
			show(all[keep.id - 1]);
		}
		kept = null;
		$('.pickr').addEventListener(
			'click',
			(e: any) => {
				const a = e.target.closest('a');
				if (a)
					kept = {
						k: on[0] || 'all',
						on,
						reg,
						form,
						sort,
						q,
						n,
						y: scrollY,
						id: +a.dataset.i
					};
			},
			true
		);
	})();
	return {
		ready,
		destroy: () => {
			dead = true;
			stop();
		}
	};
}
