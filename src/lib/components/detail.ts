import { CDN, PIN, S, art, fast, slow } from '#lib/api/art.ts';
import { get } from '#lib/api/poke.ts';
import { evo9Label, evo9Tip } from '#lib/components/evolution.ts';
import { dlg } from '#lib/components/pad/dialog.ts';
import { padDock, padMini } from '#lib/components/pad/mini.ts';
import { ico, plate, sym } from '#lib/components/plate.ts';
import { typeRow } from '#lib/components/type-row.ts';
import { GL, NEO, OWN } from '#lib/data/look.ts';
import {
	BALL,
	ERA,
	EXP,
	HOW_,
	HX,
	PCT,
	PLACE,
	SN,
	SR,
	VGN,
	VNAME,
	above,
	aboveT,
	pow
} from '#lib/data/pokemon.ts';
import { hsl } from '#lib/engine/shared/color.ts';
import { trimArt } from '#lib/engine/stage/figure.ts';
import { stage } from '#lib/engine/stage/stage.ts';
import { hooks } from '#lib/hooks.ts';
import { hrefOf } from '#lib/nav.ts';
import { theme } from '#lib/theme.ts';
import { still } from '#lib/util/dom.ts';
import { soft } from '#lib/util/soft.ts';
import { cap, en, esc, idOf, nice } from '#lib/util/text.ts';
import { wildOdds } from '#lib/data/odds.ts';
import { motion } from '#lib/motion.ts';
const live_: any = { was: 0, st: null };

/** The pad's three apps load when someone reaches for the corner button. */
const pad = () => import('#lib/components/pad/device.ts');

type Options = {
	/** Arrived close to the stage, so the figure steps on instead of rising. */
	near?: boolean;
	/** The first page of the visit. */
	entering?: boolean;
	taken?: () => void;
	form?: (id: number) => void;
	go?: (id: number) => void;
};
/** Draws one Pokémon's whole page into `app`. `k` is its number or its name in PokeAPI. */
export function detail(app: HTMLElement, k: string | number, opts: Options = {}) {
	const $ = (q: string, r: any = app): any => r.querySelector(q);
	let dead = false,
		unmenu = () => {},
		stop = () => {};
	const ok = () => !dead;
	const ready = (async () => {
		const P0 = await get('pokemon/' + encodeURIComponent(k)),
			sp = await get(P0.species.url),
			isM = (n: string) => /-(mega|primal)(-[xyz])?$|-(gmax|eternamax)$/.test(n),
			home = isM(P0.name) ? await get(sp.varieties.find((v: any) => v.is_default).pokemon.url) : P0;
		const megas = (
			await Promise.all(
				(home.is_default ? sp.varieties : [])
					.filter((v: any) => isM(v.pokemon.name))
					.map((v: any) => get(v.pokemon.url).catch(() => null))
			)
		).filter(Boolean);
		let chain = null;
		try {
			chain = (await get(sp.evolution_chain.url)).chain;
		} catch {}
		if (!ok()) return;
		// aura level: how far this Pokémon has evolved; legendaries, mythicals, Mega, Primal and Gigantamax sit above that
		const lvl = (c: any, d: number) => (!d ? 0 : d > 1 || !c.evolves_to.length ? 2 : 1),
			deep = (c: any, d: number) =>
				c.species.name === sp.name
					? lvl(c, d)
					: c.evolves_to.reduce((m: number, z: any) => Math.max(m, deep(z, d + 1)), 0),
			step = chain ? deep(chain, 0) : 0,
			rare = sp.is_legendary || sp.is_mythical,
			tierOf = (q: any) => (q.dyn || isM(q.name) || rare ? 3 : step);
		const dyna =
			home.is_default &&
			![888, 889, 890].includes(sp.id) &&
			!megas.some((q) => q.name.endsWith('gmax')) &&
			home.moves.some((v: any) =>
				v.version_group_details.some((d: any) => d.version_group.name === 'sword-shield')
			)
				? { ...home, dyn: true }
				: null;
		let P = P0,
			shiny = false,
			hue0: any = null;
		const base = en(sp),
			nameOf = (q: any) => {
				if (q.dyn) return 'Dynamax ' + base;
				if (q.name.endsWith('gmax')) return 'Gigantamax ' + base;
				if (q.name.endsWith('eternamax')) return 'Eternamax ' + base;
				const m = q.name.match(/-(mega|primal)(?:-([xyz]))?$/);
				if (m) return cap(m[1]) + ' ' + base + (m[2] ? '\u00a0' + m[2].toUpperCase() : '');
				const x = q.is_default ? '' : q.name.slice(sp.name.length + 1);
				const rg = x.match(/^(alola|galar|hisui|paldea)(-.+)?$/);
				if (rg)
					return (
						({ alola: 'Alolan', galar: 'Galarian', hisui: 'Hisuian', paldea: 'Paldean' } as any)[rg[1]] +
						' ' +
						base +
						(rg[2] ? ' ' + cap(nice(rg[2].slice(1).replace(/-breed$/, ''))) : '')
					);
				return x === 'gmax' ? 'Gigantamax ' + base : base + (x ? ' ' + cap(nice(x)) : '');
			};
		const types = (q: any) => q.types.map((t: any) => t.type.name),
			pal = (q: any) =>
				q.dyn
					? ['#ff3f74', '#ffd3de', '#36061a', (OWN[sp.id] || NEO[types(q)[0]])[3], '#86173a']
					: q.is_default !== false || (isM(q.name) && sp.id === 448)
						? OWN[sp.id] || NEO[types(q)[0]]
						: NEO[types(q)[0]] || NEO.normal,
			css = (c: string[]) => {
				theme(c[0], c[1], c[2], c[4] || 'color-mix(in srgb,' + c[2] + ' 58%,' + c[0] + ')');
			};
		const fl = (sp.flavor_text_entries.filter((f: any) => f.language.name === 'en').pop()?.flavor_text || '')
				.replace(/\u00ad\s*/g, '')
				.replace(/[\f\n\s]+/g, ' '),
			genus = sp.genera?.find((g: any) => g.language.name === 'en')?.genus || '',
			nb = [((sp.id + 1023) % 1025) + 1, (sp.id % 1025) + 1],
			spx = (q: any) =>
				fast(
					q.sprites.versions?.['generation-v']?.['black-white']?.animated?.front_default ||
						q.sprites.front_default
				) || art(q.id);
		const fem = sp.gender_rate,
			icon = `<img src="${S + sp.id}.png" alt="">`;
		const was = live_.was,
			back = was && (was - sp.id + 1025) % 1025 === 1,
			near_ = opts.near ?? scrollY < innerHeight * 0.5,
			from = live_.st?.give?.(near_, back ? -1 : 1) || null;
		opts.taken?.();
		document.documentElement.dataset.way = back ? 'back' : 'on';
		live_.was = sp.id;
		const put = () => {
			css(pal(P) as string[]);
			app.innerHTML = `<section class="stage${from?.wipe ? ' pre' : ''}"><canvas class="bgc" aria-hidden="true"></canvas><div class="storm" aria-hidden="true"></div><canvas class="rfc" width="0" height="0" aria-hidden="true"></canvas><canvas class="flc" width="0" height="0" aria-hidden="true"></canvas><canvas class="flm" width="0" height="0" aria-hidden="true"></canvas><canvas class="figc" width="0" height="0" role="img"></canvas><canvas class="mfc" aria-hidden="true"></canvas><div class="spk" aria-hidden="true"></div>
 <div class="who"><h1></h1><div class="tyrow"><div class="types"></div><button class="fmb" aria-label="Forms and cry" aria-expanded="false" aria-controls="fm9"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M20.500 9A9 9 0 0 0 5.600 5.600M3.500 15a9 9 0 0 0 14.900 3.400"/><path fill="currentColor" d="M12 6l1.700 4.300L18 12l-4.300 1.700L12 18l-1.700-4.300L6 12l4.300-1.700z"/></svg></button></div><div class="meta"></div><p>${esc(fl)}</p><div class="forms" id="fm9"><button class="tog cry" data-cry>${ico('cry')}Cry</button><button class="tog" data-s aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M9 3l1.600 6.400L17 11l-6.400 1.600L9 19l-1.600-6.400L1 11l6.400-1.600zM18.500 13l.9 3.600 3.600.9-3.600.9-.9 3.600-.9-3.600-3.600-.9 3.600-.9z"/></svg>Shiny</button>${megas.map((q) => `<button class="tog" data-m="${q.id}" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 1l9 9h-5l-4-4-4 4H3zM12 9l9 9h-5l-4-4-4 4H3zM12 17l6 6H6z"/></svg>${q.name.endsWith('gmax') ? 'Gigantamax' : cap(q.name.slice(q.name.search(/(mega|primal|eternamax)/)).replace(/-(\w)$/, (_: any, c: string) => ' ' + c.toUpperCase()))}</button>`).join('')}${dyna ? `<button class="tog" data-d aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M2 10V2h8L7.200 4.800l3.500 3.500-2.400 2.400-3.500-3.500zM22 10V2h-8l2.800 2.800-3.500 3.500 2.400 2.400 3.500-3.500zM2 14v8h8l-2.800-2.800 3.500-3.500-2.400-2.400-3.500 3.500zM22 14v8h-8l2.800-2.800-3.500-3.500 2.400-2.400 3.500 3.500z"/></svg>Dynamax</button>` : ''}</div>
 <nav class="near" aria-label="Nearby Pokémon">${nb.map((i, j) => `<a href="${hrefOf(i)}" rel="${j ? 'next' : 'prev'}"><img src="${S + i}.png" alt=""><span></span><i></i></a>`).join('')}</nav></div>
 <button class="mini shell" aria-label="Open data pad"></button></section>
 <nav class="jump" aria-label="On this page"><div><img src="${S + sp.id}.png" alt=""><b></b>${[
		['.power7', 'Stats'],
		['.match7', 'Matchups'],
		['.battle7', 'Moves'],
		['.evo7', 'Evolution'],
		['.games7', 'Games'],
		['.wild7', 'In the wild']
 ]
		.map(([q, t]) => `<button data-j="${q}">${t}</button>`)
		.join('')}</div></nav>
 <section class="sec7 power7"><div class="mark" aria-hidden="true"></div><div class="hexw"><h2>Stats</h2><svg class="hex" viewBox="-250 -205 500 410" role="img" aria-label="Stats"></svg></div>
 <div class="tab7"><div class="seg" role="group" aria-label="Show stats at">${['Base', 'Level 50', 'Level 100'].map((t, i) => `<button data-l="${[0, 50, 100][i]}" aria-pressed="${!i}">${t}</button>`).join('')}</div><div class="rows7">${SR.map((t, i) => `<div style="--i:${i}"><span>${t}</span><b></b><i><u></u><s style="--a:${(PCT.a[i] / 200).toFixed(3)}" title="Average Pokémon"></s></i><em></em></div>`).join('')}<div class="tot"><span>Total</span><b></b><i></i><em></em></div></div></div>
 <div class="abil"><h2>Abilities</h2><div></div></div></section>
 <section class="sec7 match7"><div><h2>Weaknesses</h2><div class="plates" data-w></div></div><div><h2>Resistances</h2><div class="plates" data-r></div></div><div><h2>Immunities</h2><div class="plates" data-i></div></div></section>
 <section class="sec7 battle7"><div class="arena"><div class="pf foe"></div><div class="pf mine"></div><img class="foe" alt=""><img class="mine" alt=""><div class="hpb foe"><b></b><i><u></u></i><div class="ft"></div></div><div class="hpb mine"><b></b><i><u></u></i></div><canvas aria-hidden="true"></canvas><p aria-live="polite"></p><button class="swap">New opponent</button></div><div class="dojo"><h2>Moves</h2><div class="dj"><div class="tabs" role="tablist"></div><label class="vs"><span class="sr">Game</span><select></select></label></div><div class="moves7"></div></div></section>
 <section class="sec7 evo7"><h2>Evolution</h2><div class="line7"></div><div class="et9" role="tooltip" id="et9"></div></section>
 <section class="sec7 games7"><h2>Through the games</h2><div class="g7"><div class="scr7"><img alt=""><canvas aria-hidden="true"></canvas><button class="cry7" aria-label="Play the cry from this game">${ico('cry')}</button></div><div class="ent7"><h3></h3><div class="txt7"></div><div class="loc7"></div></div></div><div class="eras" role="group" aria-label="Game"></div></section>
 <section class="sec7 wild7"><h2>In the wild</h2><div class="wgrid"><div class="size7"><h3>Size</h3><div class="ruler"></div></div>
 <div class="catch7"><h3>Catching</h3><p><b></b><span></span></p><div class="turf" aria-hidden="true"></div><div class="balls" role="group" aria-label="Ball">${BALL.map(([f, t], i) => `<button data-b="${i}" aria-pressed="${!i}" aria-label="${t}" title="${t}"><img src="${CDN}${PIN}/sprites/items/${f}.png" alt=""></button>`).join('')}</div><div class="seg" role="group" aria-label="Conditions"><button data-h aria-pressed="false">Low health</button><button data-z aria-pressed="false">Asleep</button></div></div>
 <div class="fact7"><h3>Breeding</h3><div class="herd" aria-hidden="true">${Array.from({ length: 8 }, (_, i) => `<i class="${fem < 0 ? 'n' : i < fem ? 'f' : 'm'}" style="--u:url('${S + sp.id}.png')"></i>`).join('')}</div><dl><div><dt>Gender</dt><dd>${fem < 0 ? 'None' : fem === 0 ? 'Always male' : fem === 8 ? 'Always female' : `${fem * 12.5}% female, ${100 - fem * 12.5}% male`}</dd></div><div><dt>Egg groups</dt><dd>${sp.egg_groups.map((g: any) => (({ 'no-eggs': 'Cannot breed', ground: 'Field', plant: 'Grass', humanshape: 'Human-Like', indeterminate: 'Amorphous' }) as any)[g.name] || cap(nice(g.name)).replace(/(\d)/, ' $1')).join(', ')}</dd></div><div><dt>Hatches after</dt><dd>${sp.egg_groups[0]?.name === 'no-eggs' && !sp.is_baby ? 'No egg' : 'About ' + (sp.hatch_counter * 128).toLocaleString('en-US') + ' steps'}</dd></div></dl></div>
 <div class="fact7"><h3>Training</h3><dl><div><dt>Effort points when beaten</dt><dd>${
		home.stats
			.map((z: any, i: any) => (z.effort ? '+' + z.effort + ' ' + SR[i] : ''))
			.filter(Boolean)
			.join(', ') || 'None'
 }</dd></div><div><dt>Experience when beaten</dt><dd>${home.base_experience ?? 'Unknown'}</dd></div><div><dt>Growth</dt><dd>${(EXP[sp.growth_rate?.name] || ['Unknown'])[0]}</dd></div><div><dt>Experience to level 100</dt><dd>${(EXP[sp.growth_rate?.name] || [, 'Unknown'])[1]}</dd></div><div><dt>Starting friendship</dt><dd>${sp.base_happiness ?? 0} of 255</dd></div>${
		home.held_items.length
			? `<div><dt>May be holding</dt><dd>${home.held_items
					.slice(0, 3)
					.map(
						(h: any) =>
							`<img src="${CDN}${PIN}/sprites/items/${h.item.name}.png" alt="">` + cap(nice(h.item.name))
					)
					.join(' ')}</dd></div>`
			: ''
 }</dl></div>
 <div class="fact7"><h3>Profile</h3><dl><div><dt>First seen in</dt><dd>${({ i: 'Kanto', ii: 'Johto', iii: 'Hoenn', iv: 'Sinnoh', v: 'Unova', vi: 'Kalos', vii: 'Alola', viii: 'Galar', ix: 'Paldea' } as any)[sp.generation.name.split('-')[1]] || ''}</dd></div>${sp.habitat && sp.habitat.name !== 'rare' ? `<div><dt>Lives in</dt><dd>${cap(nice(sp.habitat.name))}</dd></div>` : ''}${sp.is_legendary || sp.is_mythical || sp.is_baby ? `<div><dt>Status</dt><dd>${sp.is_mythical ? 'Mythical' : sp.is_legendary ? 'Legendary' : 'Baby'}</dd></div>` : ''}${((
		L
 ) =>
		[
			['ja', 'Japanese'],
			['fr', 'French'],
			['de', 'German'],
			['ko', 'Korean'],
			['zh-hans', 'Chinese']
		]
			.map(([l, t]) => {
				const z =
					L.find((q: any) => q.language.name === l) || L.find((q: any) => q.language.name === l + '-hrkt');
				return z && z.name !== base
					? `<div><dt>${t} name</dt><dd lang="${l}">${esc(z.name)}${l === 'ja' ? ` <small>${esc(L.find((q: any) => q.language.name === 'ja-roma')?.name || '')}</small>` : ''}</dd></div>`
					: '';
			})
			.join(''))(sp.names || [])}</dl></div></div></section>
 <nav class="next7" aria-label="Next and previous Pokémon">${nb.map((i, j) => `<a href="${hrefOf(i)}" rel="${j ? 'next' : 'prev'}"><img loading="lazy" src="${S}other/home/${i}.png" alt=""><span><small>${j ? 'Next' : 'Previous'}</small><b></b></span></a>`).join('')}</nav>`;
			scrollTo(0, 0);
		};
		if (document.startViewTransition && !soft() && !still.matches && !from?.wipe && !opts.entering)
			await document.startViewTransition(put).updateCallbackDone;
		else put();
		if (!ok()) return;
		// ---- everything that depends on the current form
		let vals = [0, 0, 0, 0, 0, 0],
			tw = 0,
			seen = false;
		const hex = $('.hex'),
			pt = (i: number, r: number) => {
				const a = (i * Math.PI) / 3;
				return [Math.sin(a) * r, -Math.cos(a) * r];
			},
			poly = (v: number[]) =>
				HX.map((q, i) =>
					pt(i, 14 + Math.min(1, v[q] / 200) * 136)
						.map((n) => n.toFixed(1))
						.join()
				).join(' '),
			bs = home.stats.map((s: any) => s.base_stat);
		let lv = 0;
		const at = (b: number, i: number, hi: number) => {
				const n = hi ? 31 + 63 : 0;
				return i
					? Math.floor((Math.floor(((2 * b + n) * lv) / 100) + 5) * (hi ? 1.1 : 0.9))
					: sp.id === 292
						? 1
						: Math.floor(((2 * b + n) * lv) / 100) + lv + 10;
			},
			rows = [...app.querySelectorAll('.rows7>div')];
		hex.innerHTML =
			[1, 0.75, 0.5, 0.25]
				.map(
					(f) => `<polygon class="web" points="${HX.map((_, i) => pt(i, 14 + 136 * f).join()).join(' ')}"/>`
				)
				.join('') +
			HX.map((_, i) => {
				const [x, y] = pt(i, 150);
				return `<line class="web" x2="${x}" y2="${y}"/>`;
			}).join('') +
			'<polygon class="was"/><polygon class="now"/>' +
			HX.map(() => '<circle class="nd" r="4.500"/>').join('') +
			HX.map((q, i) => {
				const [x, y] = pt(i, i % 3 ? 168 : 166),
					an = i % 3 === 0 ? 'middle' : i < 3 ? 'start' : 'end';
				return `<text x="${x}" y="${y + (i === 0 ? -4 : i === 3 ? 16 : 5)}" text-anchor="${an}" class="l">${SN[q]}</text>`;
			}).join('');
		const stats = () => {
			const to = P.stats.map((s: any) => s.base_stat),
				from = vals.slice(),
				t0 = performance.now(),
				T = to.reduce((a: any, b: any) => a + b);
			cancelAnimationFrame(tw);
			$('.was', hex).setAttribute('points', P === home ? '' : poly(bs));
			hex.setAttribute('aria-label', to.map((v: string, i: any) => SR[i] + ' ' + v).join(', '));
			$('.rows7').classList.add('in');
			rows.forEach((w, i) => {
				if (i < 6) {
					const v = to[i],
						d = v - bs[i],
						a = above(i, v);
					$('u', w).style.transform = `scaleX(${Math.min(1, v / 200)})`;
					$('em', w).textContent = lv
						? ''
						: d && P !== home
							? `${d > 0 ? '+' : ''}${d} from base`
							: a >= 99
								? 'Among the highest'
								: a <= 1
									? 'Among the lowest'
									: `Higher than ${a}%`;
				} else {
					$('b', w).textContent = lv ? '' : T;
					$('em', w).textContent = lv ? '' : `Higher than ${aboveT(T)}% of Pokémon`;
				}
			});
			const f = (n: number) => {
				const t = still.matches ? 1 : Math.min(1, Math.max(0, (n - t0) / motion.stats.count)),
					e = 1 - (1 - t) ** 4;
				vals = from.map((v, i) => v + (to[i] - v) * e);
				$('.now', hex).setAttribute('points', poly(vals));
				hex.querySelectorAll('.nd').forEach((c: any, i: any) => {
					const [x, y] = pt(i, 14 + Math.min(1, vals[HX[i]] / 200) * 136);
					c.setAttribute('cx', x);
					c.setAttribute('cy', y);
				});
				rows
					.slice(0, 6)
					.forEach(
						(w, i) =>
							($('b', w).textContent = lv ? `${at(to[i], i, 0)} to ${at(to[i], i, 1)}` : Math.round(vals[i]))
					);
				if (t < 1 && ok()) tw = requestAnimationFrame(f);
			};
			tw = requestAnimationFrame(f);
		};
		$('.tab7 .seg').onclick = (e: any) => {
			const b = e.target.closest('button');
			if (!b) return;
			lv = +b.dataset.l;
			[...b.parentNode.children].forEach((c) => c.setAttribute('aria-pressed', c === b));
			$('.rows7').classList.toggle('lv', !!lv);
			stats();
		};
		const rel: any = {},
			relate = (t: string) => (rel[t] ??= get('type/' + t).then((d) => d.damage_relations)),
			eff = async (t: string, L: any[]) => {
				const r = await relate(t);
				return L.reduce(
					(m: number, d: any) =>
						m *
						(r.double_damage_to.some((x: any) => x.name === d)
							? 2
							: r.half_damage_to.some((x: any) => x.name === d)
								? 0.5
								: r.no_damage_to.some((x: any) => x.name === d)
									? 0
									: 1),
					1
				);
			};
		const fill = async (first?: any) => {
			const ts = types(P),
				n = nameOf(P);
			{
				const h = $('.who h1');
				{
					const m = n.match(/^(Mega|Primal|Gigantamax|Dynamax|Eternamax) (.+)$/),
						L = (q: string) => Math.max(...q.split(' ').map((w: any) => w.length)),
						b = m ? m[2] : n;
					h.replaceChildren(
						...(m ? [Object.assign(document.createElement('small'), { textContent: m[1] + ' ' }), b] : [b])
					);
					h.style.setProperty('--lenb', L(b));
					h.style.setProperty('--len0', L(P === home ? n : nameOf(home)));
				}
				h.classList.remove('ig');
				void h.offsetWidth;
				h.classList.add('ig');
				$('.jump b').textContent = n;
			}
			$('.who h1').style.setProperty('--len', Math.max(...n.split(' ').map((w) => w.length)));
			$('.figc').setAttribute('aria-label', n);
			typeRow($('.types'), ts, first);
			$('.meta').innerHTML =
				`<span>No. ${sp.id}</span><span>${esc(genus)}</span><span>${(P.height / 10).toFixed(1)} m</span><span>${(P.weight / 10).toFixed(1)} kg</span>`;
			$('.mark').innerHTML = sym(ts[0]);
			document
				.querySelectorAll('.tog:not(.cry)')
				.forEach((b: any) =>
					b.setAttribute(
						'aria-pressed',
						'd' in b.dataset ? !!P.dyn : b.dataset.m ? +b.dataset.m === P.id : shiny
					)
				);
			$('.fmb').classList.toggle('act', P !== home || shiny);
			if (seen) stats();
			Promise.all(P.abilities.map((a: any) => get(a.ability.url).catch(() => null))).then((A) => {
				if (ok())
					$('.abil div').innerHTML = A.map(
						(a, i) =>
							`<div class="ab"><b>${esc(a ? en(a) : cap(nice(P.abilities[i].ability.name)))}</b>${P.abilities[i].is_hidden ? '<em>Hidden</em>' : ''}<p>${esc((a?.flavor_text_entries.filter((f: any) => f.language.name === 'en').pop()?.flavor_text || a?.effect_entries.find((f: any) => f.language.name === 'en')?.short_effect || '').replace(/[\f\n\s]+/g, ' '))}</p></div>`
					).join('');
			});
			const all = await Promise.all(Object.keys(NEO).map(async (t) => [t, await eff(t, ts)]));
			if (!ok()) return;
			const srt = all.sort((a: any, b: any) => b[1] - a[1]);
			$('[data-w]').innerHTML = srt
				.filter((e: any) => e[1] > 1)
				.map(([t, v]: any) => plate(t, pow(v), v > 2 ? 'xl' : 'lg'))
				.join('');
			$('[data-r]').innerHTML = srt
				.filter((e: any) => e[1] < 1 && e[1])
				.map(([t, v]: any) => plate(t, pow(v), 'sm'))
				.join('');
			$('[data-i]').innerHTML = srt
				.filter((e) => !e[1])
				.map(([t]: any) => plate(t, '', 'sm'))
				.join('');
			for (const q of ['w', 'r', 'i']) {
				const z = $(`[data-${q}]`);
				z.parentNode.hidden = !z.children.length;
				[...z.children].forEach((b, i) => b.style.setProperty('--i', i));
			}
		};
		fill(true);
		const st = stage($('.stage'), {
			P,
			C: pal(P),
			flip: P.id === 10059 || P.id === 197,
			type: types(P)[0],
			shiny: false,
			tier: tierOf(P),
			from
		});
		live_.st = st;
		const mark = (q: any, sh: any) =>
				document
					.querySelectorAll('.tog:not(.cry)')
					.forEach((b: any) =>
						b.setAttribute(
							'aria-pressed',
							'd' in b.dataset ? !!q.dyn : b.dataset.m ? +b.dataset.m === q.id : sh
						)
					),
			args = (nx: any, sh: any) => {
				const c0 = pal(nx);
				return [
					nx.id,
					(h: number) => {
						if (nx.dyn) return c0;
						if (!sh && nx === home) hue0 = h;
						else if (hue0 !== null && Math.min(Math.abs(h - hue0), 360 - Math.abs(h - hue0)) >= 25)
							return [
								hsl(h, 0.95, 0.62),
								hsl(h, 1, 0.89),
								hsl((h + 12) % 360, 0.62, 0.13),
								c0[3],
								hsl((h + 8) % 360, 0.42, 0.36)
							];
						return c0;
					},
					nx.id === 10059 || nx.id === 197,
					sh,
					types(nx)[0],
					nx !== P,
					tierOf(nx),
					nx.dyn ? 1 : /(gmax|eternamax)$/.test(nx.name) ? 2 : 0
				];
			},
			go = async (nx: any, sh: boolean) => {
				mark(nx, sh);
				const done = await (st.change as any)(...args(nx, sh), (cl: any) => {
					if (!ok()) return;
					css(cl);
					P = nx;
					shiny = sh;
					fill();
					battle?.me();
					if (home.is_default) opts.form?.(P === home ? 0 : P.id);
				});
				if (!done && ok()) mark(P, shiny);
				ahead();
			};
		// what a button would lead to, and making it ready before it is pressed
		const next = (b: any) =>
				's' in b.dataset
					? [P, !shiny]
					: 'd' in b.dataset
						? [P === dyna ? home : dyna, shiny]
						: ((q) => [P === q ? home : q, shiny])(megas.find((m) => m.id === +b.dataset.m)),
			pre = async (e: any) => {
				const b = e.target.closest?.('.tog:not(.cry)');
				if (!b || st.busy()) return;
				if (hue0 === null && P === home && !shiny) hue0 = await st.hue();
				const n = ok() && next(b);
				if (n && n[0]) (st.prep as any)(...(args as any)(...n));
			},
			ahead = () => {
				const id = setInterval(() => {
					if (!ok()) return clearInterval(id);
					if (!st.calm() || scrollY > innerHeight * 0.5) return;
					clearInterval(id);
					if (st.live())
						setTimeout(() => {
							const b = $('.tog[data-s]');
							if (ok() && b && !st.prepared()) pre({ target: b });
						}, 900);
				}, 500);
			};
		$('.forms').addEventListener('pointerover', pre);
		$('.forms').addEventListener('focusin', pre);
		ahead();
		// the menu opens downward, over the text, so the Pokémon stays in view. it stays open until something else is touched
		{
			const fm = $('.forms'),
				mb = $('.fmb'),
				row = $('.tyrow'),
				set = (o: boolean) => {
					fm.style.setProperty('--ft', row.offsetTop + row.offsetHeight + 10 + 'px');
					fm.classList.toggle('open', o);
					mb.setAttribute('aria-expanded', o);
				};
			[...fm.children].forEach((b, i) => b.style.setProperty('--n', i));
			mb.onclick = () => set(!fm.classList.contains('open'));
			const off = (e: any) => {
					if (fm.classList.contains('open') && !fm.contains(e.target) && !mb.contains(e.target)) set(false);
				},
				esc_ = (e: any) => {
					if (e.key === 'Escape' && fm.classList.contains('open')) {
						set(false);
						mb.focus();
					}
				};
			addEventListener('pointerdown', off);
			addEventListener('keydown', esc_);
			unmenu = () => {
				removeEventListener('pointerdown', off);
				removeEventListener('keydown', esc_);
			};
			mb.addEventListener('pointerdown', () => pre({ target: $('.tog[data-s]') }));
		}
		let au: HTMLAudioElement;
		const cry = (old: boolean, b: any) => {
			const u = (old && P.cries?.legacy) || P.cries?.latest || home.cries?.latest;
			if (!u) return;
			au?.pause();
			const m = (au = new Audio(fast(u)));
			m.volume = 0.35;
			const end = () => b.classList.remove('on');
			b.classList.add('on');
			m.onended = end;
			m.onerror = () => {
				if (m.src.startsWith(CDN)) {
					m.src = slow(m.src);
					m.play().catch(end);
				} else end();
			};
			m.play().catch(() => {});
			if (!old) {
				st.pulse();
				const c = $('.stage');
				c.classList.remove('roar');
				void c.offsetWidth;
				c.classList.add('roar');
			}
		};
		$('.forms').onclick = async (e: any) => {
			const b = e.target.closest('.tog');
			if (!b) return;
			if ('cry' in b.dataset) return cry(false, b);
			if (st.busy()) return;
			if (hue0 === null && P === home && !shiny) hue0 = await st.hue();
			if ('s' in b.dataset) go(P, !shiny);
			else if ('d' in b.dataset) go(P === dyna ? home : dyna, shiny);
			else {
				const q = megas.find((m) => m.id === +b.dataset.m);
				go(P === q ? home : q, shiny);
			}
		};
		padMini($('.mini'), home, sp);
		padDock(
			$('.mini'),
			() => st.calm(),
			ok,
			() =>
				void pad().then(
					(m) => (ok() ? m.device(home, sp) : undefined),
					() => {}
				)
		);
		for (const e of ['pointerenter', 'pointerdown', 'focus'])
			$('.mini').addEventListener(e, () => void pad().catch(() => {}), { once: true });
		const io: IntersectionObserver[] = [];
		const when = (q: string, f: any, m = '0px') => {
			const o = new IntersectionObserver(
				(e) => {
					if (e[0].isIntersecting) {
						o.disconnect();
						if (ok()) f();
					}
				},
				{ rootMargin: m, threshold: 0.01 }
			);
			if ($(q)) {
				o.observe($(q));
				io.push(o);
			}
		};
		when(
			'.hex',
			() => {
				seen = true;
				stats();
			},
			'-18% 0px'
		);
		['.match7', '.evo7', '.games7', '.wild7', '.next7', '.abil'].forEach((q) =>
			when(q, () => $(q)?.classList.add('in'), '-16% 0px')
		);
		const jb = [...app.querySelectorAll<HTMLElement>('[data-j]')],
			spy = () => {
				const y = innerHeight * 0.42;
				let c: any = null;
				jb.forEach((b) => {
					const e = $(b.dataset.j!);
					b.hidden = !e;
					if (e && e.getBoundingClientRect().top < y) c = b;
				});
				if (c && !c.hasAttribute('aria-current')) {
					const w = c.parentNode;
					if (w.scrollWidth > w.clientWidth)
						w.scrollTo({ left: c.offsetLeft - w.clientWidth * 0.4, behavior: 'smooth' });
				}
				jb.forEach((b) => b.toggleAttribute('aria-current', b === c));
				$('.jump').classList.toggle('on', scrollY > $('.stage').offsetHeight * 0.72);
			};
		let sf = 0;
		const onS = () => {
			if (!sf)
				sf = requestAnimationFrame(() => {
					sf = 0;
					if (ok()) spy();
				});
		};
		addEventListener('scroll', onS, { passive: true });
		$('.jump').onclick = (e: any) => {
			const b = e.target.closest('[data-j]');
			if (b) $(b.dataset.j).scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth' });
		};
		// ---- battle
		let battle: any = null;
		when(
			'.battle7',
			async () => {
				const A = $('.arena'),
					cv = $('canvas', A),
					c = cv.getContext('2d'),
					say = (t: string) => ($('p', A).textContent = t),
					mi = $('img.mine', A),
					fo = $('img.foe', A);
				let foe: any,
					fhp = 1,
					fmax = 1,
					lock = false;
				const L50 = (b: number) => Math.floor((2 * b + 31) / 2) + 5,
					hpOf = (q: any) => Math.floor((2 * q.stats[0].base_stat + 31) / 2) + 60,
					bar = (s: string, v: number) => {
						const u = $('.hpb.' + s + ' u', A);
						u.style.transform = `scaleX(${v})`;
						u.dataset.l = v > 0.5 ? '' : v > 0.2 ? 'mid' : 'low';
					};
				const back = (q: any) =>
					fast(
						shiny
							? q.sprites.versions?.['generation-v']?.['black-white']?.animated?.back_shiny ||
									q.sprites.back_shiny
							: q.sprites.versions?.['generation-v']?.['black-white']?.animated?.back_default ||
									q.sprites.back_default
					);
				const mine = () => {
					const b = back(P);
					mi.src = b || fast((shiny && P.sprites.front_shiny) || P.sprites.front_default) || art(P.id);
					mi.classList.toggle('turn', !b);
					mi.classList.toggle('giant', !!P.dyn || /gmax$/.test(P.name));
					$('.hpb.mine b', A).textContent = nameOf(P);
					bar('mine', 1);
				};
				const rival = async () => {
					lock = true;
					const id = 1 + Math.floor(Math.random() * 649);
					try {
						foe = await get('pokemon/' + id);
					} catch {
						lock = false;
						return;
					}
					if (!ok()) return;
					fo.className = 'foe';
					fo.src = spx(foe);
					$('.hpb.foe b', A).textContent = cap(nice(foe.species.name));
					$('.ft', A).innerHTML = types(foe)
						.map((t: any) => `<span style="--c:${NEO[t][0]}">${sym(t)}${cap(t)}</span>`)
						.join('');
					fmax = fhp = hpOf(foe);
					bar('foe', 1);
					say(cap(nice(foe.species.name)) + ' appeared.');
					lock = false;
				};
				const fx = (m: any, hit: boolean) =>
					new Promise<void>((done) => {
						if (still.matches) return done();
						const w = A.clientWidth,
							h = A.clientHeight,
							z = Math.min(devicePixelRatio || 1, 2);
						cv.width = w * z;
						cv.height = h * z;
						const col = NEO[m.type.name] || NEO.normal,
							g = new Path2D(GL[m.type.name] || GL.normal),
							a = [w * 0.27, h * 0.62],
							b = [w * 0.74, h * 0.34],
							kind = m.damage_class?.name,
							t0 = performance.now(),
							draw = (x: number, y: number, s: number, r: number, al: number, cl: string) => {
								c.save();
								c.globalAlpha = Math.max(0, al);
								c.translate(x, y);
								c.rotate(r);
								c.scale(s / 24, s / 24);
								c.translate(-12, -12);
								c.fillStyle = cl;
								c.fill(g, 'evenodd');
								c.restore();
							};
						if (kind === 'physical') mi.classList.add('lunge');
						const f = (n: number) => {
							const t = Math.max(0, (n - t0) / 1000);
							c.setTransform(z, 0, 0, z, 0, 0);
							c.clearRect(0, 0, w, h);
							if (kind === 'status')
								for (let i = 0; i < 9; i++) {
									const u = t * 1.1 - i * 0.07;
									if (u > 0 && u < 1)
										draw(
											a[0] + Math.sin(i * 2.4) * w * 0.11,
											a[1] + h * 0.1 - u * h * 0.34,
											h * 0.09,
											Math.sin(i + t * 3) * 0.3,
											Math.sin(u * Math.PI),
											i % 2 ? col[1] : col[0]
										);
								}
							else {
								const at = kind === 'physical' ? 0.25 : 0.62;
								if (kind !== 'physical')
									for (let i = 0; i < 13; i++) {
										const u = (t - i * 0.022) / 0.6;
										if (u > 0 && u < 1) {
											const e = u * u * (3 - 2 * u),
												x = a[0] + (b[0] - a[0]) * e,
												y =
													a[1] +
													(b[1] - a[1]) * e -
													Math.sin(u * Math.PI) * h * (0.1 + 0.05 * Math.sin(i * 2));
											draw(
												x + Math.sin(i * 5 + t * 9) * 9,
												y + Math.cos(i * 3 + t * 9) * 9,
												h * (0.17 - i * 0.008),
												t * 5 + i,
												1 - i * 0.06,
												i ? (i % 2 ? col[0] : col[1]) : '#fff'
											);
										}
									}
								const u = (t - at) / 0.55;
								if (u > 0 && u < 1 && hit) {
									const e = 1 - (1 - u) ** 3;
									c.save();
									c.translate(...b);
									for (let i = 0; i < 12; i++) {
										c.save();
										c.rotate((i * Math.PI) / 6 + 0.2);
										c.globalAlpha = 1 - u;
										c.fillStyle = i % 2 ? col[0] : col[1];
										c.beginPath();
										const r0 = h * (0.05 + 0.17 * e),
											r1 = h * (0.1 + 0.32 * e);
										c.moveTo(r0, 0);
										c.lineTo((r0 + r1) / 2, -h * 0.018 * (1 - u * 0.6));
										c.lineTo(r1, 0);
										c.lineTo((r0 + r1) / 2, h * 0.018 * (1 - u * 0.6));
										c.fill();
										c.restore();
									}
									c.restore();
									draw(b[0], b[1], h * (0.2 + 0.28 * e), 0, (1 - u) * 0.95, '#fff');
									fo.classList.add('hurt');
								}
							}
							if (t < 1.25 && ok()) requestAnimationFrame(f);
							else {
								c.clearRect(0, 0, w, h);
								mi.classList.remove('lunge');
								fo.classList.remove('hurt');
								done();
							}
						};
						requestAnimationFrame(f);
					});
				const use = async (m: any) => {
					if (lock || !foe) return;
					lock = true;
					const n = nameOf(P);
					say(`${n} used ${en(m)}.`);
					const e = await eff(m.type.name, types(foe));
					if (m.damage_class?.name === 'status' || !m.power) {
						await fx(m, false);
						lock = false;
						return;
					}
					await fx(m, e > 0);
					if (!ok()) return;
					const ph = m.damage_class.name === 'physical',
						a = L50(P.stats[ph ? 1 : 3].base_stat),
						d = L50(foe.stats[ph ? 2 : 4].base_stat),
						dmg = e
							? Math.max(
									1,
									Math.floor(
										((22 * m.power * a) / d / 50 + 2) *
											(types(P).includes(m.type.name) ? 1.5 : 1) *
											e *
											(0.85 + Math.random() * 0.15)
									)
								)
							: 0;
					fhp = Math.max(0, fhp - dmg);
					bar('foe', fhp / fmax);
					const pc = Math.round(Math.min(1, dmg / fmax) * 100);
					say(
						e === 0
							? 'It had no effect.'
							: `${e > 1 ? 'It’s super effective. ' : e < 1 ? 'It’s not very effective. ' : ''}${pc}% damage.`
					);
					await new Promise((r) => setTimeout(r, motion.arena.hit));
					if (!fhp) {
						fo.classList.add('faint');
						say(cap(nice(foe.species.name)) + ' fainted.');
						await new Promise((r) => setTimeout(r, motion.arena.faint));
						if (ok()) await rival();
					}
					lock = false;
				};
				battle = { me: mine, use };
				mine();
				rival();
				$('.swap', A).onclick = () => lock || rival();
				hooks.__battle = { use: (i: any) => app.querySelectorAll<HTMLElement>('.mv7')[i].click() };
				// moves, by game and by how they are learned
				const G: any = { 'level-up': 'Level up', machine: 'Machine', egg: 'Egg', tutor: 'Tutor' },
					ver: any = {},
					vn: any = {};
				home.moves.forEach((v: any) =>
					v.version_group_details.forEach((d: any) => {
						const w = d.move_learn_method.name,
							g = idOf(d.version_group.url);
						if (!G[w] || !VGN[d.version_group.name]) return;
						vn[g] = d.version_group.name;
						((ver[g] ??= {})[w] ??= new Map()).set(v.move.name, [d.level_learned_at, v.move]);
					})
				);
				const gs = Object.keys(ver)
					.map(Number)
					.sort((a, b) => b - a);
				if (!gs.length) return $('.dojo').remove();
				const main = (g: any) => !/legends/.test(vn[g]) && ver[g]['level-up']?.size > 5;
				let vg = gs.find(main) || gs[0],
					way = 'level-up';
				const sel = $('.vs select');
				sel.innerHTML = gs
					.map((g) => `<option value="${g}" ${g === vg ? 'selected' : ''}>${VGN[vn[g]]}</option>`)
					.join('');
				sel.onchange = () => {
					vg = +sel.value;
					show();
				};
				const tell = (m: any) =>
					(
						m.flavor_text_entries?.filter((f: any) => f.language.name === 'en').pop()?.flavor_text ||
						m.effect_entries?.find((f: any) => f.language.name === 'en')?.short_effect ||
						''
					)
						.replace(/[\f\n\s]+/g, ' ')
						.replace(/\$effect_chance/g, m.effect_chance);
				const show = async () => {
					const V = ver[vg],
						W = Object.keys(G).filter((w) => V[w]);
					if (!V[way]) way = W[0];
					const w = way,
						g0 = vg,
						L = [...V[w].values()].sort((a, b) => a[0] - b[0] || (a[1].name < b[1].name ? -1 : 1));
					$('.tabs').innerHTML = W.map(
						(q) => `<button role="tab" aria-selected="${q === w}">${G[q]}<small>${V[q].size}</small></button>`
					).join('');
					[...$('.tabs').children].forEach(
						(b, j) =>
							(b.onclick = () => {
								way = W[j];
								show();
							})
					);
					const M = await Promise.all(L.map(([, q]) => get(q.url).catch(() => null)));
					if (!ok() || way !== w || vg !== g0) return;
					const mv = $('.moves7');
					mv.scrollTop = 0;
					mv.innerHTML = M.map((m, j) =>
						m
							? `<button class="mv7" style="--c:${(NEO[m.type.name] || NEO.normal)[0]};--i:${Math.min(j, 14)}">${sym(m.type.name)}<b>${esc(en(m))}</b><span>${w === 'level-up' ? (L[j][0] > 1 ? 'Level ' + L[j][0] : L[j][0] ? 'From the start' : 'On evolving') : cap(m.damage_class?.name || '')}</span><span class="pw">${m.power ? `Power ${m.power}` : 'Status'}</span><span class="ac">${m.accuracy ? m.accuracy + '% hit' : 'Always hits'}</span></button>`
							: ''
					).join('');
					const ms = M.filter(Boolean);
					mv.querySelectorAll('.mv7').forEach((b: any, j: any) => {
						b.onclick = () => use(ms[j]);
						b.onpointerenter = b.onfocus = () => {
							if (!lock) say(tell(ms[j]) + (ms[j].pp ? ` ${ms[j].pp} PP.` : ''));
						};
					});
				};
				show();
			},
			'40% 0px'
		);
		// ---- evolution: the family stands together, lit one stage after another. Special conditions explain themselves
		const tip = $('#et9');
		let tipOn: any = null;
		const hideTip = () => {
				if (!tipOn) return;
				tipOn.querySelector('.how')?.setAttribute('aria-expanded', 'false');
				tipOn = null;
				tip.classList.remove('on');
			},
			showTip = (w: any, h: string) => {
				if (tipOn === w) return;
				hideTip();
				tipOn = w;
				tip.innerHTML = h + '<i class="tail"></i>';
				w.querySelector('.how')?.setAttribute('aria-expanded', 'true');
				const s = $('.evo7').getBoundingClientRect(),
					a = (w.querySelector('.ph img') || w).getBoundingClientRect(),
					tw_ = tip.offsetWidth,
					th = tip.offsetHeight,
					cx = a.left + a.width / 2,
					x = Math.min(innerWidth - tw_ - 14, Math.max(14, cx - tw_ / 2)),
					up = a.top - th - 18 > 70,
					y = up ? a.top - th - 18 : w.getBoundingClientRect().bottom + 12;
				tip.style.left = x - s.left + 'px';
				tip.style.top = y - s.top + 'px';
				tip.style.setProperty('--tx', cx - x + 'px');
				tip.classList.toggle('low', !up);
				tip.classList.add('on');
			};
		when(
			'.evo7',
			async () => {
				const R: any[] = [],
					walk = (c: any, d: number, from?: any) => {
						(R[d] ??= []).push({
							d: lvl(c, d),
							id: idOf(c.species.url),
							n: c.species.name,
							ev: c.evolution_details || [],
							from
						});
						c.evolves_to.forEach((z: any) => walk(z, d + 1, c.species.name));
					};
				if (chain) walk(chain, 0);
				const oth = sp.varieties
					.filter(
						(v: any) =>
							!v.is_default &&
							!isM(v.pokemon.name) &&
							/-(alola|galar|hisui|paldea)/.test(v.pokemon.name) &&
							!/-(cap|totem|totem-alola)$/.test(v.pokemon.name)
					)
					.slice(0, 6);
				if (R.flat().length < 2 && !oth.length) {
					$('.evo7').remove();
					spy();
					return;
				}
				const fam = await Promise.all(
						R.flat().map(async (z) => {
							z.h = (await get('pokemon/' + z.id).catch(() => ({ height: 10 }))).height;
							z.nm = en(await get('pokemon-species/' + z.id).catch(() => ({ name: z.n })));
							return z;
						})
					),
					O = (await Promise.all(oth.map((v: any) => get(v.pokemon.url).catch(() => null)))).filter(Boolean);
				if (!ok()) return;
				if (fam.length < 2) $('.evo7 h2').textContent = 'Other forms';
				const mx = Math.max(...fam.map((z) => z.h)),
					most = Math.max(...R.map((g) => g.length)),
					big = most > 4,
					nmOf = (n: any) => fam.find((z) => z.n === n)?.nm || cap(nice(n));
				const f = (
					id: number,
					nm: string,
					t: string,
					h: number,
					cur: boolean,
					d: number,
					g: number,
					tp?: any,
					it?: any
				) =>
					`<div class="st" data-t="${rare ? 2 : Math.min(2, d)}" style="--g:${g}" ${tp ? `data-tip="${tp}"` : ''}><a href="${hrefOf(id)}" class="${cur ? 'cur' : ''}" ${cur ? 'aria-current="page"' : ''}><span class="ph" style="--h:${(big ? 0.56 : most > 2 ? 0.78 : 1) * (0.46 + 0.54 * Math.sqrt(h))}"><img loading="lazy" src="${S}other/home/${id}.png" alt=""></span><b>${esc(nm)}</b></a>${t ? (tp ? `<button class="how" aria-describedby="et9" aria-expanded="false">${it ? `<img src="${CDN}${PIN}/sprites/items/${it}.png" alt="">` : ''}${esc(t)}${ico('how')}</button>` : `<em>${esc(t)}</em>`) : '<em></em>'}</div>`;
				const tips: any[] = [],
					pl = (t: string) => t.toLowerCase().replace(/[^a-z]/g, ''),
					itOf = (z: any) => {
						const l = pl(evo9Label(z.ev, ctx(z)));
						return z.ev
							.flatMap((e: any) => [e.item?.name, e.held_item?.name])
							.find((q: any) => q && l.includes(pl(q)));
					};
				const ctx = (z: any) => ({
					name: z.nm,
					from: nmOf(z.from),
					itemUrl: (q: any) => `${CDN}${PIN}/sprites/items/${q}.png`,
					sym: (t: any) => sym(t),
					color: (t: any) => (NEO[t] || NEO.normal)[0]
				});
				$('.line7').innerHTML =
					(fam.length > 1
						? R.map(
								(g, d) =>
									`${d ? `<svg class="chev" viewBox="0 0 24 48" aria-hidden="true" style="--g:${d}"><path d="M4 4l16 20L4 44" fill="none" stroke="currentColor" stroke-width="2.500" stroke-linecap="round" stroke-linejoin="round"/></svg>` : ''}<div class="gen" style="--n:${big && g.length > 4 ? Math.ceil(g.length / 2) : g.length};flex:${big ? (g.length > 4 ? 5 : 1) : g.length}">${g
										.map((z: any) => {
											const h = d ? evo9Tip(z.ev, ctx(z)) : '';
											if (h) tips.push(h);
											return f(
												z.id,
												z.nm,
												d ? evo9Label(z.ev, ctx(z)) : '',
												z.h / mx,
												z.id === sp.id,
												z.d,
												d,
												h ? tips.length : 0,
												itOf(z)
											);
										})
										.join('')}</div>`
							).join('')
						: '') +
					(O.length
						? `<div class="gen oth" style="--n:${Math.min(3, O.length)};flex:${Math.min(3, O.length)}">${O.map((q) => f(q.id, ((x) => (x ? ({ alola: 'Alolan', galar: 'Galarian', hisui: 'Hisuian', paldea: 'Paldean' } as any)[x[1]] + ' ' + base + (x[2] ? ' ' + cap(nice(x[2].slice(1).replace(/-breed$/, ''))) : '') : nameOf(q)))(q.name.match(/-(alola|galar|hisui|paldea)(-.+)?$/)), types(q).map(cap).join(' and '), 0.8, q.id === P.id, step, R.length)).join('')}</div>`
						: '');
				app.querySelectorAll('.st[data-tip]').forEach((w: any) => {
					const h = tips[w.dataset.tip - 1],
						b = w.querySelector('.how');
					w.onpointerenter = (e: any) => e.pointerType !== 'touch' && showTip(w, h);
					w.onpointerleave = (e: any) => e.pointerType !== 'touch' && hideTip();
					b.onfocus = () => b.matches(':focus-visible') && showTip(w, h);
					b.onblur = hideTip;
					b.onclick = () => (tipOn === w && matchMedia('(hover:none)').matches ? hideTip() : showTip(w, h));
				});
			},
			'60% 0px'
		);
		addEventListener('scroll', hideTip, { passive: true });
		// ---- through the games: one choice drives the picture, the entry, the cry and where to find it
		let scrT: any = 0;
		when(
			'.games7',
			async () => {
				const X = sp.flavor_text_entries.filter((f: any) => f.language.name === 'en'),
					txt = (v: string) =>
						X.find((f: any) => f.version.name === v)
							?.flavor_text.replace(/\u00ad\s*/g, '')
							.replace(/[\f\n\s]+/g, ' ') || '',
					pic = (e: any) => {
						const [g, f] = e.p,
							V = home.sprites.versions?.['generation-' + g]?.[f];
						if (f === 'black-white' && V?.animated?.front_default) return V.animated.front_default;
						return V?.front_transparent || V?.front_default || '';
					};
				const L = ERA.map((e) => ({
					...e,
					u: fast(pic(e)),
					t: e.v.map((v) => [v, txt(v)]).filter((q) => q[1])
				})).filter((e) => e.u || e.t.length);
				if (!L.length) {
					$('.games7').remove();
					spy();
					return;
				}
				const big = S + 'other/home/' + sp.id + '.png';
				let cur = -1,
					enc: any = null;
				const cv = $('.scr7 canvas'),
					im = $('.scr7 img');
				$('.eras').innerHTML = L.map(
					(e, i) =>
						`<button data-i="${i}" aria-pressed="false" style="--i:${i}"><img loading="lazy" class="${e.u ? '' : 'hd'}" src="${e.u || big}" alt=""><span>${e.n}</span></button>`
				).join('');
				const where = () => {
					const e = L[cur],
						box = $('.loc7');
					if (!e) return;
					const A = new Map();
					(enc || []).forEach((a: any) =>
						a.version_details.forEach((d: any) => {
							if (!e.v.includes(d.version.name)) return;
							d.encounter_details.forEach((z: any) => {
								const k = PLACE(a.location_area.name),
									q = A.get(k) || { k, a: 99, b: 0, c: 0, m: new Set() };
								q.a = Math.min(q.a, z.min_level);
								q.b = Math.max(q.b, z.max_level);
								q.c = Math.max(q.c, d.max_chance);
								q.m.add(HOW_(z.method.name));
								A.set(k, q);
							});
						})
					);
					const Z = [...A.values()].sort((a, b) => b.c - a.c),
						pre = sp.evolves_from_species;
					box.innerHTML =
						`<h4>Where to find it</h4>` +
						(enc === null
							? '<p>Looking it up.</p>'
							: Z.length
								? `<ul>${Z.map((z, i) => `<li ${i > 5 ? 'class="xt"' : ''}><b>${esc(z.k)}</b><span>${[...z.m].slice(0, 2).join(', ')}</span><span>Level ${z.a === z.b ? z.a : z.a + ' to ' + z.b}</span><span>${Math.min(100, z.c)}%</span></li>`).join('')}</ul>${Z.length > 6 ? `<button class="mr7">Show all ${Z.length} places</button>` : ''}`
								: `<p>No wild location on record for ${esc(e.n)}.${pre ? ` Evolve <a href="${hrefOf(idOf(pre.url))}">${esc(cap(nice(pre.name)))}</a> to get one.` : ''}</p>`);
					const m = $('.mr7', box);
					if (m)
						m.onclick = () => {
							box.classList.add('all');
							m.remove();
						};
					box.classList.remove('all');
				};
				// the picture is rebuilt in blocks, the way an old screen would
				const dis = () => {
					clearInterval(scrT);
					if (still.matches) {
						cv.width = 0;
						return;
					}
					const n = 24,
						h = 18,
						g = cv.getContext('2d');
					cv.width = n;
					cv.height = h;
					g.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--neon-soft');
					const q = [...Array(n * h).keys()].sort(
						(a, b) =>
							(a % n) +
							((a / n) | 0) * 0.6 +
							Math.sin(a * 91.7) * 5 -
							((b % n) + ((b / n) | 0) * 0.6 + Math.sin(b * 91.7) * 5)
					);
					g.fillRect(0, 0, n, h);
					let i = 0;
					scrT = setInterval(() => {
						for (let j = 0; j < 27 && i < q.length; j++, i++) g.clearRect(q[i] % n, (q[i] / n) | 0, 1, 1);
						if (i >= q.length) clearInterval(scrT);
					}, 24);
				};
				const cr: any = {},
					crop = (u: any) =>
						(cr[u] ??= new Promise((ok_) => {
							const m = new Image();
							m.crossOrigin = 'anonymous';
							let n = 0;
							m.onload = () => {
								const c = document.createElement('canvas'),
									w = (c.width = m.naturalWidth),
									h = (c.height = m.naturalHeight),
									g = c.getContext('2d', { willReadFrequently: true });
								g!.drawImage(m, 0, 0);
								const d = g!.getImageData(0, 0, w, h).data;
								let x0 = w,
									y0 = h,
									x1 = 0,
									y1 = 0;
								for (let i = 0; i < w * h; i++)
									if (d[i * 4 + 3] > 9) {
										const x = i % w,
											y = (i / w) | 0;
										x0 = Math.min(x0, x);
										x1 = Math.max(x1, x);
										y0 = Math.min(y0, y);
										y1 = Math.max(y1, y);
									}
								if (x1 < x0) return ok_(u);
								const o = document.createElement('canvas');
								o.width = x1 - x0 + 1;
								o.height = y1 - y0 + 1;
								o.getContext('2d')!.drawImage(m, -x0, -y0);
								ok_(o.toDataURL());
							};
							m.onerror = () => (n++ ? ok_(u) : (m.src = slow(u)));
							m.src = u;
						}));
				const pickE = (i: number) => {
					if (i === cur) return;
					const first = cur < 0;
					cur = i;
					const e = L[i];
					[...$('.eras').children].forEach((b, j) => b.setAttribute('aria-pressed', j === i));
					im.className = e.u ? 'px' : 'hd';
					if (!first) dis();
					if (e.u && !/\.gif/.test(e.u))
						crop(e.u).then((u: any) => {
							if (cur === i) im.src = u;
						});
					else im.src = e.u || big;
					$('.ent7 h3').textContent = e.n;
					const D: any[] = [];
					e.t.forEach(([v, t]) => {
						const o = D.find((q) => q.t === t);
						o ? o.v.push(v) : D.push({ t, v: [v] });
					});
					$('.txt7').innerHTML = D.length
						? D.slice(0, 2)
								.map(
									(q) => `<p>${D.length > 1 ? `<b>${esc(q.v.map(VNAME).join(', '))}</b>` : ''}${esc(q.t)}</p>`
								)
								.join('')
						: '<p>This game has no Pokédex entry for it.</p>';
					where();
				};
				$('.eras').onclick = (e: any) => {
					const b = e.target.closest('button');
					if (b) pickE(+b.dataset.i);
				};
				$('.eras').onkeydown = (e: any) => {
					const d = ({ ArrowRight: 1, ArrowLeft: -1 } as any)[e.key];
					if (d) {
						e.preventDefault();
						e.stopPropagation();
						const n = (cur + d + L.length) % L.length;
						pickE(n);
						$('.eras').children[n].focus();
					}
				};
				const old = () => /^(i|ii|iii|iv|v)$/.test(L[cur]?.p[0]);
				$('.cry7').onclick = (e: any) => cry(old(), e.currentTarget);
				pickE(0);
				enc = await get(home.location_area_encounters).catch(() => []);
				if (ok()) where();
			},
			'50% 0px'
		);
		// ---- in the wild
		when(
			'.wild7',
			async () => {
				const rl = $('.ruler'),
					MAN = 1.7;
				const me_ = async () => {
					const h = home.height / 10,
						c: any = await trimArt(home.id).catch(() => null);
					if (!ok() || !c) return;
					const mx = Math.max(h, MAN),
						st = mx > 12 ? 5 : mx > 5 ? 2 : mx > 2.4 ? 1 : 0.5,
						wd = (c.width / c.height) * h,
						manw = 0.42 * MAN,
						tot = wd + manw + mx * 0.12;
					rl.style.setProperty('--mx', mx * 1.06);
					rl.style.setProperty('--ar', (tot / (mx * 1.06)).toFixed(3));
					rl.innerHTML =
						Array.from(
							{ length: Math.floor(mx / st) + 1 },
							(_, i) =>
								`<i style="bottom:calc(${(((i * st) / (mx * 1.06)) * 100).toFixed(2)}%)"><span>${+(i * st).toFixed(1)} m</span></i>`
						).join('') +
						`<div class="cmp"><figure style="height:${(MAN / (mx * 1.06)) * 100}%"><svg viewBox="0 0 46 100" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><path fill="currentColor" d="M22 .8c5.200 0 8.300 2.700 8.900 6.700l5.200 1.100c.9.200.8 1.300-.1 1.400l-5.200.4c-.3 3.600-2 6.300-4.500 7.400l.2 2.100c4.300.7 7.200 2.500 8.200 6.700l3.600 14.300c.3 1.300.1 2.300-.6 3.300l-3.900 5.600c.3 1.400-.3 2.900-1.600 3.400-1.500.6-3-.6-2.700-2.200.1-1.200.6-2.300 1.300-3.200l2.500-5.300-3.200-9.200-.6 9.700 1.400 8.600c.6 5.300.7 10.200.2 15.500l-1.300 13.500c-.1 2 .3 3.700.7 5.200l4.200 2.900c1.500 1 1.100 2.900-.8 2.900h-8.600c-1 0-1.600-.7-1.600-1.700l.3-8.300-1.700-14.300c-.4-3.600-.8-7.200-1.500-10.800-1 3.900-1.600 7.700-1.900 11.500l-1.300 13.300c-.1 2.200.1 4.100.4 5.900l.1 2.700c.1 1.100-.6 1.800-1.700 1.800H8.300c-1.900 0-2.300-1.800-.9-2.800l3.300-2.500c.5-2 .7-3.900.6-6l-.6-13.800c-.2-5.500.1-10.600 1-16l1.300-7.600-.2-3.600c-2 .7-4.300.6-5.800-.7-1.900-1.600-2.300-4.400-2.200-8.400.1-4.700.6-9.200 3.200-11.500 1.400-1.200 3.200-1.500 5-1.100 1.100-.5 2.400-.8 3.800-1l.3-2.500c-2.400-1.500-3.900-4.300-4-8C12.900 4.200 16.400.8 22 .8z"/></svg><figcaption>Trainer, 1.7 m</figcaption></figure><figure class="pk" style="height:${(h / (mx * 1.06)) * 100}%"><figcaption>${esc(base)}, ${h.toFixed(1)} m</figcaption></figure></div>`;
					$('.pk', rl).prepend(c);
				};
				me_();
				let bi = 0,
					lo = false,
					sl = false;
				const turf = $('.turf'),
					TF =
						'<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 24C11 14 11 7 12 1c2 6 2.500 14 2 23zM7.500 24C6 17 4 12 1 8c5 2 8.500 8 9.500 16zM16 24c.5-8 3-13 7-16-2 5-3 10-3.500 16z"/></svg>',
					odds = () => {
						const B: any = BALL[bi],
							p = wildOdds(sp.capture_rate, B[2], lo, sl),
							one = Math.max(1, Math.round(1 / p));
						$('.catch7 p b').textContent =
							p > 0.985 ? 'Every throw' : one < 2 ? Math.round(p * 100) + '%' : `1 in ${one}`;
						$('.catch7 p span').textContent =
							p > 0.985
								? 'catches it'
								: one < 2
									? 'chance with each throw'
									: `throws, or ${p < 0.1 ? (p * 100).toFixed(1) : Math.round(p * 100)}% each time`;
						const n = Math.min(60, one);
						if (turf.children.length !== n) turf.innerHTML = TF.repeat(n);
						turf.style.setProperty('--n', n);
						[...turf.children].forEach((c, i) => {
							c.style.setProperty('--i', i);
							c.classList.toggle('hit', i === Math.floor(n * 0.62));
						});
					};
				$('.balls').onclick = (e: any) => {
					const b = e.target.closest('button');
					if (!b) return;
					bi = +b.dataset.b;
					[...b.parentNode.children].forEach((c) => c.setAttribute('aria-pressed', c === b));
					b.classList.remove('wob');
					void b.offsetWidth;
					b.classList.add('wob');
					odds();
				};
				$('.catch7 .seg').onclick = (e: any) => {
					const b = e.target.closest('button');
					if (!b) return;
					const on = b.getAttribute('aria-pressed') !== 'true';
					b.setAttribute('aria-pressed', on);
					'h' in b.dataset ? (lo = on) : (sl = on);
					odds();
				};
				odds();
			},
			'40% 0px'
		);
		const key = (e: any) => {
			if (dlg.open || e.target.closest?.('input,[role=tab]') || e.altKey || e.metaKey || e.ctrlKey) return;
			const j = ({ ArrowLeft: 0, ArrowRight: 1 } as any)[e.key];
			if (j !== undefined) opts.go?.(nb[j]);
		};
		addEventListener('keydown', key);
		stop = () => {
			st.destroy();
			io.forEach((o) => o.disconnect());
			cancelAnimationFrame(tw);
			removeEventListener('keydown', key);
			unmenu();
			removeEventListener('scroll', onS);
			removeEventListener('scroll', hideTip);
			clearInterval(scrT);
			au?.pause();
		};
		setTimeout(
			() =>
				ok() &&
				nb.forEach((i) => {
					const m = new Image();
					m.crossOrigin = 'anonymous';
					m.src = S + 'other/home/' + i + '.png';
				}),
			2500
		);
		nb.forEach((i, j) =>
			Promise.all([get('pokemon-species/' + i), get('pokemon/' + i)])
				.then(([q, z]) => {
					if (ok()) {
						app.querySelectorAll<HTMLElement>('.near span')[j].textContent = app.querySelectorAll('.next7 b')[
							j
						].textContent = en(q);
						app.querySelectorAll<HTMLElement>('.next7 b')[j].style.setProperty('--len', en(q).length);
						const c = NEO[types(z)[0]] || NEO.normal,
							a = app.querySelectorAll<HTMLElement>('.next7 a')[j].style;
						a.setProperty('--n1', c[0]);
						a.setProperty('--n2', c[1]);
						a.setProperty('--n3', c[2]);
					}
				})
				.catch(() => {})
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
