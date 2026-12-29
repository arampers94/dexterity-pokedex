export function evo9Esc(t: string) {
	return String(t ?? '')
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;');
}

export function evo9Slug(t: any) {
	return (t && t.name) || '';
}

export function evo9Words(t: string) {
	var i: any = {
		'kings-rock': 'King’s Rock',
		'up-grade': 'Up-Grade',
		'leaders-crest': 'Leader’s Crest',
		'scroll-of-darkness': 'Scroll of Darkness',
		'scroll-of-waters': 'Scroll of Waters',
		'linking-cord': 'Linking Cord',
		'mime-jr': 'Mime Jr.',
		'mr-mime': 'Mr. Mime',
		'type-null': 'Type: Null',
		farfetchd: 'Farfetch’d'
	};
	return (
		i[t] ||
		t
			.split('-')
			.map(function (e: string) {
				return e.charAt(0).toUpperCase() + e.slice(1);
			})
			.join(' ')
	);
}

export function evo9An(t: string) {
	return (/^[AEIOU]/.test(t) ? 'an ' : 'a ') + t;
}

export function evo9Game(t: any) {
	return (
		(
			{
				'legends-arceus': 'Legends: Arceus',
				'legends-za': 'Legends: Z-A',
				'scarlet-violet': 'Scarlet and Violet',
				'sword-shield': 'Sword and Shield',
				'the-isle-of-armor': 'The Isle of Armor',
				'x-y': 'X and Y',
				'sun-moon': 'Sun and Moon',
				'ultra-sun-ultra-moon': 'Ultra Sun and Moon',
				'black-white': 'Black and White',
				'diamond-pearl': 'Diamond and Pearl',
				'brilliant-diamond-shining-pearl': 'Diamond and Pearl remakes',
				'omega-ruby-alpha-sapphire': 'Ruby and Sapphire remakes',
				'ruby-sapphire': 'Ruby and Sapphire',
				'gold-silver': 'Gold and Silver',
				'red-blue': 'Red and Blue',
				'lets-go-pikachu-lets-go-eevee': 'Let’s Go'
			} as any
		)[t] || evo9Words(t || '')
	);
}

export function evo9Region(t: any) {
	var i = /alola|galar|hisui|paldea/.exec(t || '');
	return i ? i[0] : '';
}

export function evo9Adj(t: string) {
	return { alola: 'Alolan', galar: 'Galarian', hisui: 'Hisuian', paldea: 'Paldean' }[t] || '';
}

export function evo9MoveType(t: any) {
	return (
		(
			{
				'twin-beam': 'psychic',
				'hyper-drill': 'normal',
				'barb-barrage': 'poison',
				'ancient-power': 'rock',
				stomp: 'normal',
				'dragon-pulse': 'dragon',
				'dragon-cheer': 'dragon',
				taunt: 'dark',
				rollout: 'rock',
				mimic: 'normal',
				'double-hit': 'normal',
				'psyshield-bash': 'psychic',
				'rage-fist': 'ghost'
			} as any
		)[t] || 'normal'
	);
}

export function evo9Place(t: string) {
	return /coronet|chargestone|kalos-route-13|blush|poni|mauville/.test(t)
		? 'magnet'
		: /eterna|pinwheel|kalos-route-20|petalburg|lush/.test(t)
			? 'moss'
			: /217|twist|frost|shoal/.test(t)
				? 'ice'
				: /lanakila/.test(t)
					? 'peak'
					: t
						? 'place'
						: '';
}

export function evo9Read(t: any) {
	var i = evo9Place(evo9Slug(t.location)),
		e = evo9Slug(t.required_pokemon_form),
		r = evo9Slug(t.evolved_pokemon_form),
		c = t.condition_expression;
	(t.near_special_rock && i === 'peak' && (i = 'ice'),
		t.near_special_rock && i !== 'moss' && i !== 'ice' && (i = 'moss'));
	var a: any = {
		t: evo9Slug(t.trigger),
		def: t.is_default !== !1,
		vg: evo9Slug(t.version_group),
		lv: t.min_level || 0,
		item: evo9Slug(t.item),
		held: evo9Slug(t.held_item),
		happy: t.min_happiness || 0,
		love: t.min_affection || 0,
		beauty: t.min_beauty || 0,
		time: t.time_of_day || '',
		move: evo9Slug(t.known_move),
		mtype: evo9Slug(t.known_move_type),
		used: evo9Slug(t.used_move),
		times: t.min_move_count || 0,
		steps: t.min_steps || 0,
		dmg: t.min_damage_taken || 0,
		sex: t.gender || 0,
		rain: !!t.needs_overworld_rain,
		flip: !!t.turn_upside_down,
		multi: !!t.needs_multiplayer,
		mate: evo9Slug(t.party_species),
		ptype: evo9Slug(t.party_type),
		swap: evo9Slug(t.trade_species),
		stats: t.relative_physical_stats == null ? null : t.relative_physical_stats,
		place: i,
		loc: evo9Slug(t.location),
		nat: t.allowed_natures ? t.allowed_natures.map(evo9Slug) : null,
		pct: c && c.percentage_chance ? c.percentage_chance : 0,
		reg: evo9Slug(t.region),
		req: e,
		out: r
	};
	return (
		(a.form = evo9Region(a.out) || evo9Region(a.reg) || evo9Region(a.req)),
		(a.key = [
			a.t,
			a.lv,
			a.item,
			a.held,
			a.happy,
			a.love,
			a.beauty,
			a.time,
			a.move,
			a.mtype,
			a.used,
			a.times,
			a.steps,
			a.dmg,
			a.rain,
			a.flip,
			a.multi,
			a.mate,
			a.ptype,
			a.swap,
			a.stats,
			a.place === 'place' ? a.loc : a.place
		].join()),
		(a.plain =
			a.key ===
				[
					'level-up',
					a.lv,
					'',
					'',
					0,
					0,
					0,
					'',
					'',
					'',
					'',
					0,
					0,
					0,
					!1,
					!1,
					!1,
					'',
					'',
					'',
					null,
					''
				].join() &&
			a.lv > 0 &&
			!a.sex &&
			!a.nat &&
			!a.pct),
		a
	);
}

export function evo9Fits(t: any, i: any) {
	var e = ((i && i.name) || '').toLowerCase(),
		r = ((i && i.from) || '').toLowerCase(),
		c = evo9Region(e);
	if (c) return t.form === c ? 2 : 0;
	if (evo9Region(r) && evo9Region(t.req) === evo9Region(r)) return 2;
	if (t.out && !t.form) {
		var a = t.out.split('-'),
			f = a.slice(1).filter(function (o: string) {
				return !/^(strike|form|of|family|cream|sweet)$/.test(o);
			});
		if (
			f.length &&
			f.every(function (o: string) {
				return new RegExp('(^|[^a-z])' + o + '([^a-z]|$)').test(e);
			})
		)
			return 2;
	}
	return t.form ? 0 : 1;
}

export function evo9Pick(t: any, i: any) {
	var e = (t || []).map(evo9Read).filter(function (s: any) {
		return s.t && s.held !== 'meteorite';
	});
	if (!e.length) return null;
	var r = 0;
	e.forEach(function (s: any) {
		((s.fit = evo9Fits(s, i)), (r = Math.max(r, s.fit)));
	});
	var c = e.filter(function (s: any) {
			return s.fit === r;
		}),
		a = c.filter(function (s: any) {
			return s.def;
		}),
		f = a.length ? a : c,
		o = f[0],
		d = f.filter(function (s: any) {
			return s.form === o.form;
		}),
		p = (r === 2 ? c : e).filter(function (s: any) {
			return s !== o;
		}),
		h: any = {};
	(d.forEach(function (s: any) {
		h[s.sex] = 1;
	}),
		(o.both = !!(h[1] && h[2])),
		(o.forms = d.length));
	var g: any = {};
	(d.forEach(function (s: any) {
		g[s.item || s.time || (s.nat && s.nat[0]) || s.pct || ''] = s;
	}),
		(o.kinds = Object.keys(g).map(function (s) {
			return g[s];
		})));
	var L: any[] = [],
		l: any = {};
	return (
		p.forEach(function (s: any) {
			var y = s.form && s.form !== o.form,
				w = s.key + (y ? s.form : '');
			if (
				!(s.key === o.key && !(y && s.reg && s.out)) &&
				(/^tower/.test(s.t) && (w = 'tower'),
				!(s.t === 'spin' || (o.kinds.length > 1 && o.kinds.indexOf(s) >= 0)) &&
					!(!y && s.plain && o.plain) &&
					!(y && s.plain && o.plain && !(s.reg && s.out)))
			) {
				if (l[w]) {
					l[w].games.indexOf(s.vg) < 0 && l[w].games.push(s.vg);
					return;
				}
				((s.local = !!y), (s.games = [s.vg]), (l[w] = s), L.push(s));
			}
		}),
		{ m: o, alts: L.slice(0, 2) }
	);
}

export function evo9When(t: any) {
	return ({ day: 'by day', night: 'at night', dusk: 'at dusk', 'full-moon': 'at full moon' } as any)[t] || '';
}

export function evo9Label(t: any[], i: any) {
	var e = evo9Pick(t, i);
	return e ? evo9Name(e.m, !0) : i && /^manaphy$/i.test(i.name || '') ? 'Related by breeding' : '';
}

export function evo9Name(t: any, i?: any) {
	var e = t.lv ? 'Level ' + t.lv : '',
		r = evo9When(t.time),
		c = i && t.kinds && t.kinds.length > 1;
	return t.t === 'use-item'
		? c && /^scroll/.test(t.item)
			? 'Scroll of Darkness or Waters'
			: c && /-pot$/.test(t.item)
				? 'Cracked or Chipped Pot'
				: c && /teacup$/.test(t.item)
					? 'Matching teacup'
					: evo9Words(t.item) + (r ? ', ' + r : t.sex ? (t.sex === 1 ? ', female' : ', male') : '')
		: t.t === 'trade'
			? t.held
				? 'Trade holding ' + evo9Words(t.held)
				: t.swap
					? 'Trade for ' + evo9Words(t.swap)
					: 'Trade'
			: t.t === 'spin'
				? 'Spin holding a Sweet'
				: t.t === 'shed'
					? 'Level 20, spare party slot'
					: t.t === 'three-critical-hits'
						? 'Three critical hits'
						: t.t === 'three-defeated-bisharp'
							? 'Defeat three Bisharp'
							: t.t === 'meltan-candies'
								? '400 Meltan Candy'
								: t.t === 'gimmighoul-coins'
									? '999 Gimmighoul Coins'
									: t.t === 'recoil-damage'
										? 'Take ' + t.dmg + ' recoil damage'
										: t.t === 'take-damage'
											? 'Lose ' + t.dmg + ' HP, find arch'
											: t.t === 'tower-of-darkness'
												? 'Tower of Darkness'
												: t.t === 'tower-of-waters'
													? 'Tower of Waters'
													: t.used
														? evo9Words(t.used) + ', ' + t.times + ' times'
														: t.t === 'in-battle-level-up'
															? e + ', in battle'
															: t.steps
																? 'Walk 1,000 steps together'
																: t.mtype
																	? 'Friendship, ' + evo9Words(t.mtype) + ' move'
																	: t.happy || t.love
																		? r
																			? 'Friendship, ' + r
																			: 'High friendship'
																		: t.beauty
																			? 'High beauty'
																			: t.held
																				? evo9Words(t.held) + (r ? ', ' + r : '')
																				: t.move
																					? 'Knows ' + evo9Words(t.move)
																					: t.mate
																						? 'With ' + evo9Words(t.mate) + ' in party'
																						: t.place === 'moss'
																							? 'Near a mossy rock'
																							: t.place === 'ice'
																								? 'Near an icy rock'
																								: t.place === 'magnet'
																									? 'In a magnetic field'
																									: t.place === 'peak'
																										? 'On Mount Lanakila'
																										: t.place
																											? 'At ' + evo9Words(t.loc)
																											: t.stats !== null
																												? e +
																													(t.stats > 0
																														? ', higher Attack'
																														: t.stats < 0
																															? ', higher Defense'
																															: ', equal stats')
																												: t.ptype
																													? e + ', ' + evo9Words(t.ptype) + ' ally'
																													: t.rain
																														? e + ' in rain'
																														: t.flip
																															? e + ', upside down'
																															: t.multi
																																? e + ', with a friend'
																																: t.nat
																																	? e + (c ? ', by nature' : ', right nature')
																																	: t.pct
																																		? e + ', by chance'
																																		: c && t.time
																																			? e + ', by time of day'
																																			: r
																																				? e + (e ? ' ' : 'Level up ') + r
																																				: t.sex && !t.both
																																					? e +
																																						(t.sex === 1
																																							? ', female'
																																							: ', male')
																																					: e || 'Level up';
}

export function evo9Short(t: any, i: any) {
	var e = evo9When(t.time),
		r = t.item && evo9Words(t.item);
	return t.local && t.key === i.key
		? t.t === 'use-item'
			? 'Use the same item in ' + evo9Words(t.form) + '.'
			: t.move
				? 'Same method in ' + evo9Words(t.form) + '.'
				: 'Same level in ' + evo9Words(t.form) + '.'
		: t.t === 'use-item'
			? 'Use the ' + r + (e ? ' ' + e : '') + (i.t === 'trade' && !t.local ? '. No trade needed.' : '.')
			: t.t === 'trade'
				? t.held
					? 'Trade it while it holds ' + evo9An(evo9Words(t.held)) + '.'
					: 'Trade it.'
				: t.place === 'moss'
					? 'Level up near a mossy rock.'
					: t.place === 'ice'
						? 'Level up near an icy rock.'
						: t.place === 'magnet'
							? 'Level up in a magnetic field, such as ' +
								(t.vg === 'sun-moon' ? 'Vast Poni Canyon' : 'Mount Coronet') +
								'.'
							: t.place === 'peak'
								? 'Level up on snowy Mount Lanakila.'
								: t.t === 'take-damage'
									? 'Same damage, in ' + evo9Words(t.loc) + '.'
									: t.beauty
										? 'Level up with beauty at ' + t.beauty + ' or more.'
										: t.used
											? 'Use ' +
												evo9Words(t.used) +
												' ' +
												t.times +
												' times' +
												(t.t === 'strong-style-move' ? ' in strong style.' : '.')
											: t.love
												? 'Level up knowing a ' +
													evo9Words(t.mtype) +
													' move, with ' +
													t.love +
													' hearts of affection.'
												: /^tower/.test(t.t)
													? i.kinds.length > 1
														? 'Finish the Tower of Darkness or the Tower of Waters.'
														: 'Finish the ' + evo9Name(t) + '.'
													: t.happy
														? 'Level up with high friendship (' +
															t.happy +
															' or more)' +
															(e ? ' ' + e : '') +
															'.'
														: t.held
															? 'Level up holding ' + evo9An(evo9Words(t.held)) + (e ? ' ' + e : '') + '.'
															: (t.lv ? 'Reach level ' + t.lv : 'Level up') +
																(e ? ' ' + e : '') +
																(t.reg ? ' in ' + evo9Words(t.reg) : '') +
																'.';
}

export function evo9Say(t: any, i: any) {
	var e = t.m,
		r = e.lv,
		c = evo9Region(e.req),
		a = i.from || 'it',
		f = i.name || 'its next form',
		o = e.kinds.length > 1;
	(c &&
		a.toLowerCase().indexOf(evo9Adj(c).toLowerCase()) < 0 &&
		!evo9Region(a.toLowerCase()) &&
		(a = evo9Adj(c) + ' ' + a),
		/white-striped/.test(e.req) && !/white/i.test(a) && (a = 'White-Striped ' + a));
	var d =
			(
				{
					day: ' during the day',
					night: ' at night',
					dusk: ' at dusk',
					'full-moon': ' under a full moon'
				} as any
			)[e.time] || '',
		p = e.time === 'full-moon' ? 'full' : e.time,
		h = 'Raise ' + a + ' to level ' + r + ' or higher',
		g = evo9Words(e.item || e.held),
		L = 'Friendship grows as you travel and battle together.';
	function l(v: string, x: string, H: string, Z: any[]) {
		return { h: v, a: x, b: H || '', s: Z };
	}
	if (e.t === 'use-item') {
		var s = o
				? e.kinds.map(function (v: any) {
						return evo9Words(v.item);
					})
				: null,
			y = e.sex === 1 ? 'a female ' : e.sex === 2 ? 'a male ' : '',
			w = y + a,
			b = 'It works at any level and the item is used up.';
		if (o && /^scroll/.test(e.item))
			return l(
				'One of two scrolls',
				'Show ' +
					a +
					' the Scroll of Darkness for Single Strike Style, or the Scroll of Waters for Rapid Strike Style.',
				'The choice is permanent.',
				[
					'items',
					e.kinds.map(function (v: any) {
						return v.item;
					})
				]
			);
		if (/-pot$/.test(e.item))
			return l(
				o ? 'The matching pot' : g,
				o
					? 'Use a Cracked Pot on Phony Form ' + a + ', or a Chipped Pot on the rare Antique Form.'
					: 'Use the ' +
							g +
							' on ' +
							a +
							'. It works only on the ' +
							(e.item === 'cracked-pot' ? 'common Phony Form.' : 'rare Antique Form.'),
				o ? 'The mark under its cup tells you which form you have.' : '',
				o
					? [
							'items',
							e.kinds.map(function (v: any) {
								return v.item;
							})
						]
					: ['item', e.item]
			);
		if (/teacup$/.test(e.item))
			return l(
				o ? 'The matching teacup' : g,
				o
					? 'Use an Unremarkable Teacup on Counterfeit Form ' +
							a +
							', or a Masterpiece Teacup on the rare Artisan Form.'
					: 'Use the ' +
							g +
							' on ' +
							a +
							'. It works only on the ' +
							(e.item[0] === 'u' ? 'common Counterfeit Form.' : 'rare Artisan Form.'),
				'',
				o
					? [
							'items',
							e.kinds.map(function (v: any) {
								return v.item;
							})
						]
					: ['item', e.item]
			);
		(e.sex
			? (b = (e.sex === 1 ? 'Males' : 'Females') + ' cannot take this path.')
			: e.vg === 'legends-arceus' && (b = 'You can do this in Legends: Arceus.'),
			e.reg && (b = 'You need to be in the ' + evo9Words(e.reg) + ' region, or it takes its usual form.'),
			e.time &&
				(b =
					e.time === 'full-moon'
						? 'Any other phase of the moon will not work.'
						: 'The item does nothing at any other time of day.'));
		var n = t.alts.filter(function (v: any) {
			return /moss|ice|magnet|peak/.test(v.place);
		})[0];
		return l(
			g + (e.sex ? (e.sex === 1 ? ' for a female' : ' for a male') : e.time ? ' ' + evo9When(e.time) : ''),
			'Open your bag and use the ' + g + ' on ' + w + d + '.',
			b,
			n ? [n.place, e.item] : ['item', e.item, p, 0, e.sex]
		);
	}
	if (e.t === 'trade')
		return e.held
			? l(
					'Trade with ' + g,
					'Give ' + a + ' ' + evo9An(g) + ' to hold, then trade it to another player.',
					'It evolves as it arrives, and the item is used up.',
					['trade', e.held]
				)
			: e.swap
				? l(
						'Trade for ' + evo9Words(e.swap),
						'Trade ' + a + ' directly for ' + evo9An(evo9Words(e.swap)) + '.',
						'Both of them evolve when the trade ends.',
						['trade']
					)
				: l(
						'Trade it',
						'Trade ' + a + ' to another player.',
						'It evolves as it arrives, so ask a friend to trade it back.',
						['trade']
					);
	if (e.t === 'spin')
		return l(
			'Spin with a Sweet',
			'Give ' + a + ' a Sweet to hold, then spin your character on the spot until they strike a pose.',
			'The Sweet, the time of day and the way you spin decide its look.',
			['spin', e.held]
		);
	if (e.t === 'shed')
		return l(
			'A spare party slot',
			'Evolve ' + a + ' at level 20 with an empty slot in your party and a spare Poké Ball in your bag.',
			f + ' then appears beside Ninjask.',
			['party', '', 1]
		);
	if (e.t === 'three-critical-hits')
		return l(
			'Three critical hits',
			'Land three critical hits with ' + a + ' in a single battle.',
			'Moves that crit often, or a held Leek, make this much easier.',
			['crit']
		);
	if (e.t === 'three-defeated-bisharp')
		return l(
			'Defeat three rivals',
			'Have ' + a + ' defeat three Bisharp that each hold a Leader’s Crest, then level it up.',
			'',
			['items', ['leaders-crest', 'leaders-crest', 'leaders-crest']]
		);
	if (e.t === 'meltan-candies')
		return l(
			'400 Meltan Candy',
			'Collect 400 Meltan Candy in Pokémon GO, then evolve ' + a + ' there.',
			'You can then send ' + f + ' to other games.',
			['count', 'meltan-candy', 400]
		);
	if (e.t === 'gimmighoul-coins')
		return l(
			'999 coins',
			'Collect 999 Gimmighoul Coins, then level up ' + a + '.',
			'Coins come from every Gimmighoul you meet in Paldea.',
			['coins']
		);
	if (e.t === 'recoil-damage')
		return l(
			'294 recoil damage',
			a + ' must lose ' + e.dmg + ' HP in total to recoil from its own moves, without fainting.',
			'Moves like Wave Crash hurt the user, and that damage adds up.',
			['hurt']
		);
	if (e.t === 'take-damage')
		return l(
			'Hurt, then the arch',
			'Let ' +
				a +
				' lose at least ' +
				e.dmg +
				' HP without fainting, then walk under the great stone arch in the Dusty Bowl.',
			'',
			['arch']
		);
	if (/^tower/.test(e.t)) {
		var u = evo9Name(e);
		return l(
			u,
			'Train ' + a + ' and finish the ' + u + ' on the Isle of Armor.',
			'The other tower leads to a different style.',
			['item', /dark/.test(e.t) ? 'scroll-of-darkness' : 'scroll-of-waters']
		);
	}
	if (e.used) {
		var m = evo9Words(e.used),
			k =
				e.t === 'agile-style-move'
					? ' in agile style'
					: e.t === 'strong-style-move'
						? ' in strong style'
						: '';
		return l(
			m + ' ' + e.times + ' times',
			'Use the move ' + m + k + ' ' + e.times + ' times with ' + a + (k ? '.' : ', then level it up.'),
			k
				? 'This is done in Legends: Arceus, where moves have styles.'
				: 'The count carries over between battles.',
			['uses', evo9MoveType(e.used), e.times]
		);
	}
	if (e.t === 'in-battle-level-up')
		return l(
			'Level ' + r + ' in battle',
			'Have ' + a + ' gain a level in battle at level ' + r + ' or higher.',
			o
				? 'Most become a family of four, and about 1 in 100 a family of three.'
				: e.pct === 1
					? 'Only about 1 in 100 becomes this family of three.'
					: 'About 99 in 100 become this family of four.',
			['dots']
		);
	if (e.steps)
		return l(
			'1,000 steps together',
			'Send ' + a + ' out to walk beside you for 1,000 steps, then level it up.',
			'Stay on foot and keep it out of its ball while you walk.',
			['steps']
		);
	if (e.mtype)
		return l(
			'A ' + evo9Words(e.mtype) + ' move and friendship',
			'Level up ' +
				a +
				' while it knows a ' +
				evo9Words(e.mtype) +
				' move and its friendship is high (' +
				(e.happy || 160) +
				' or more).',
			L,
			['love', '', e.mtype]
		);
	if (e.happy || e.love)
		return l(
			'High friendship' + (e.time ? ' ' + evo9When(e.time) : ''),
			'Level up ' + a + d + ' once its friendship is high (' + e.happy + ' or more).',
			L,
			['love', p]
		);
	if (e.beauty)
		return l(
			'High beauty',
			'Raise the beauty of ' + a + ' to ' + e.beauty + ' or more, then level it up.',
			'Feed it blue, dry treats to raise beauty.',
			['beauty']
		);
	if (e.held)
		return l(
			g + (e.time ? ' ' + evo9When(e.time) : ''),
			'Give ' + a + ' ' + evo9An(g) + ' to hold, then level it up' + d + '.',
			'The item is used up when it evolves.',
			['item', e.held, p, 1]
		);
	if (e.move)
		return l(
			'Know ' + evo9Words(e.move),
			'Level up ' + a + ' while it knows the move ' + evo9Words(e.move) + '.',
			e.reg
				? 'You need to be in the ' + evo9Words(e.reg) + ' region, or it takes its usual form.'
				: o && e.pct
					? 'About 1 in 100 grows a rare third body segment.'
					: 'If it forgot the move, you can have it remembered.',
			['move', evo9MoveType(e.move)]
		);
	if (e.mate)
		return l(
			evo9Words(e.mate) + ' in your party',
			'Level up ' + a + ' while ' + evo9An(evo9Words(e.mate)) + ' travels in your party.',
			evo9Words(e.mate) + ' is not used up and stays with you.',
			['party', e.mate === 'remoraid' ? 'water' : 'normal']
		);
	if (e.place === 'moss' || e.place === 'ice')
		return l(
			e.place === 'moss' ? 'Near a mossy rock' : 'Near an icy rock',
			'Level up ' +
				a +
				' close to the special ' +
				(e.place === 'moss' ? 'moss-covered' : 'ice-covered') +
				' rock.',
			'',
			[e.place]
		);
	if (e.place === 'magnet')
		return l(
			'A magnetic field',
			'Level up ' + a + ' in a place with a strong magnetic field, such as Mount Coronet.',
			'',
			['magnet']
		);
	if (e.place)
		return l('At ' + evo9Words(e.loc), 'Level up ' + a + ' at ' + evo9Words(e.loc) + '.', '', [
			e.place === 'peak' ? 'peak' : 'region'
		]);
	if (e.stats !== null)
		return l(
			e.stats > 0 ? 'Attack above Defense' : e.stats < 0 ? 'Defense above Attack' : 'Attack equals Defense',
			h +
				' with its Attack ' +
				(e.stats > 0 ? 'higher than' : e.stats < 0 ? 'lower than' : 'exactly equal to') +
				' its Defense.',
			'Vitamins and training shift the balance.',
			['scales', e.stats]
		);
	if (e.ptype)
		return l(
			'A ' + evo9Words(e.ptype) + ' type ally',
			h + ' with a ' + evo9Words(e.ptype) + ' type Pokémon in your party.',
			'Any ' + evo9Words(e.ptype) + ' type will do.',
			['party', e.ptype]
		);
	if (e.rain)
		return l(
			'Level ' + r + ' in rain',
			h + ' while it is raining where you stand.',
			'Rain made by a move in battle does not count.',
			['sky', 'rain']
		);
	if (e.flip)
		return l(
			'Turn it upside down',
			h + ', and hold your console upside down as it levels up.',
			'Keep it flipped until the evolution starts.',
			['flip']
		);
	if (e.multi)
		return l(
			'Play with a friend',
			h + ' while you are connected with another player in the Union Circle.',
			'It has to gain a level while you are playing together.',
			['multi']
		);
	if (e.nat) {
		var M = e.nat.indexOf('hardy') >= 0;
		return l(
			'Level ' + r + ', by nature',
			h + '.',
			o
				? 'Bold natures bring out the Amped Form, calmer ones the Low Key Form.'
				: 'Natures such as ' +
						(M
							? 'Adamant, Jolly or Brave lead to this Amped Form.'
							: 'Modest, Timid or Calm lead to this Low Key Form.'),
			['fork']
		);
	}
	if (e.pct)
		return l(
			'Level ' + r + ', by chance',
			h + '.',
			'A hidden value, fixed when you meet it, picks Silcoon or Cascoon with even odds.',
			['fork']
		);
	if (e.time) {
		var C = /own-tempo/.test(e.req);
		return o && /lycanroc/.test(e.out)
			? l(
					'Level ' + r + ', by time of day',
					h + ', by day for the Midday Form or at night for the Midnight Form.',
					'One with the Own Tempo Ability takes the Dusk Form at dusk.',
					['sky', 'dusk']
				)
			: l(
					'Level ' + r + ' ' + evo9When(e.time),
					h + d + (e.reg ? ' in ' + evo9Words(e.reg) : '') + '.',
					C
						? 'It also needs the Own Tempo Ability.'
						: 'If it levels up at another time, it can still evolve at its next level.',
					['sky', p]
				);
	}
	return e.sex
		? e.both
			? l('Level ' + r, h + '.', 'Males and females grow into different looks.', ['sex', 3])
			: l(
					'Level ' + r + ', ' + (e.sex === 1 ? 'female' : 'male') + ' only',
					'Raise a ' + (e.sex === 1 ? 'female ' : 'male ') + a + ' to level ' + r + ' or higher.',
					'Only ' + (e.sex === 1 ? 'females' : 'males') + ' can become ' + f + '.',
					['sex', e.sex]
				)
		: e.reg && e.out
			? l(
					'Level ' + r + ' in ' + evo9Words(e.reg),
					h + ' in the ' + evo9Words(e.reg) + ' region.',
					'In other regions it takes its usual form.',
					['region']
				)
			: c
				? l('Level ' + r, h + '.', 'Only the ' + evo9Adj(c) + ' form can become ' + f + '.', ['region'])
				: l('Level ' + r, h + '.', '', [
						t.alts.some(function (v: any) {
							return v.reg && v.out;
						})
							? 'region'
							: 'level',
						r
					]);
}

export function evo9Tip(t: any[], i: any) {
	i = i || {};
	var e: any = evo9Pick(t, i),
		r;
	if (e) {
		var c =
			evo9Region(e.m.req) &&
			!e.m.kinds.some(function (f: any) {
				return f.form !== e!.m.form;
			}) &&
			!t.some(function (f: any) {
				return !evo9Read(f).form;
			});
		if (e.m.plain && !e.alts.length && !(e.m.reg && e.m.out) && !c) return '';
		r = evo9Say(e, i);
	} else {
		if (!/^manaphy$/i.test(i.name || '')) return '';
		((r = {
			h: 'Family by breeding',
			a: 'Phione never evolves into Manaphy.',
			b: 'Breed Manaphy with Ditto and the egg hatches into Phione.',
			s: ['love', '']
		}),
			(e = { alts: [] }));
	}
	var a = e!.alts
		.map(function (f: any) {
			var o = f.local
				? evo9Adj(f.form) + ' form'
				: f.games.length > 2
					? 'Older games'
					: f.games.map(evo9Game).join(', ');
			return (
				'<div class="et-alt"><dt>' + evo9Esc(o) + '</dt><dd>' + evo9Esc(evo9Short(f, e!.m)) + '</dd></div>'
			);
		})
		.join('');
	return (
		'<div class="et"><div class="et-v" aria-hidden="true">' +
		evo9Scene(r.s, i) +
		'</div><div class="et-b"><p class="et-h">' +
		evo9Esc(r.h) +
		'</p><p class="et-p">' +
		evo9Esc(r.a) +
		(r.b ? ' <span>' + evo9Esc(r.b) + '</span>' : '') +
		'</p>' +
		(a ? '<dl class="et-alts">' + a + '</dl>' : '') +
		'</div></div>'
	);
}

let ids = 0;
export const evo9Id = () => 'et' + ++ids + 'x';

export function evo9Rnd(t: number) {
	var i = Math.sin(t * 12.9898 + 4.1) * 43758.5453;
	return i - Math.floor(i);
}

export function evo9At(t: any, i: any, e: string, r?: any, c?: any) {
	return (
		'<g~otranslate(' +
		t +
		' ' +
		i +
		')' +
		(c ? ' rotate(' + c + ')' : '') +
		(r && r !== 1 ? ' scale(' + r + ')' : '') +
		'">' +
		e +
		'~p'
	);
}

export function evo9G(t: string, i: string, e?: any, r?: any) {
	return (
		'<g class="' +
		t +
		'"' +
		(e != null || r
			? ' style="' +
				(e != null ? 'animation-delay:' + e.toFixed(2) + 's;' : '') +
				(r ? 'animation-duration:' + r.toFixed(2) + 's' : '') +
				'"'
			: '') +
		'>' +
		i +
		'~p'
	);
}

export function evo9Rep(t: number, i: any) {
	for (var e = '', r = 0; r < t; r++) e += i(r);
	return e;
}

export function evo9Lin(t: string, i: any, e?: any) {
	return (
		'<linearGradient id="' +
		t +
		'" x2="' +
		(e ? 1 : 0) +
		'" y2="' +
		(e ? 0 : 1) +
		'">' +
		evo9Stops(i) +
		'</linearGradient>'
	);
}

export function evo9Rad(t: string, i: any[], e?: any) {
	return (
		'<radialGradient id="' +
		t +
		'"' +
		(e ? ' gradientUnits="userSpaceOnUse" cx="0" cy="0" r="' + e + '"' : '') +
		'>' +
		evo9Stops(i) +
		'</radialGradient>'
	);
}

export function evo9Stops(t: any[]) {
	return t
		.map(function (i: string[]) {
			return (
				'<stop offset="' +
				i[0] +
				'" style="stop-color:' +
				i[1] +
				(i[2] != null ? ';stop-opacity:' + i[2] : '') +
				'"/>'
			);
		})
		.join('');
}

export function evo9Spark(t: number, i: number, e: number, r: number) {
	return evo9At(t, i, evo9G('et-spark', '<path~g d="M0-6Q.7-.7 6 0Q.7.7 0 6Q-.7.7-6 0Q-.7-.7 0-6Z"/>', r), e);
}

export function evo9Heart() {
	return 'M0 11C-15 1-13-10-6-10C-2.6-10 0-7.8 0-5.4C0-7.8 2.6-10 6-10C13-10 15 1 0 11Z';
}

export function evo9Pad(t: string, i?: any) {
	return (
		'~n-31" y="-19" width="62" height="38" rx="10" fill="#0c1430" stroke="rgba(255,255,255,.55)"~c1.2"/>~n-16" y="-13.5" width="32" height="27" rx="3"~h' +
		t +
		's)"/>' +
		(i || '') +
		'~k-23.5-5.5v7M-27-2h7"~f~c2.2"~a~m.8"/><circle cx="23.5" cy="-4.5" r="2"~g~m.85"/><circle cx="23.5" cy="3" r="2"~g~m.5"/>'
	);
}

export function evo9Sym(t: any, i: any, e: any, r: any, c: any, a?: any) {
	var f = (t.sym && t.sym(i)) || '';
	return (
		f && f.indexOf('<svg') < 0 && (f = '<svg viewBox="0 0 24 24" fill="currentColor">' + f + '</svg>'),
		'<span class="et-sym ' +
			(a || '') +
			'" style="left:' +
			e +
			'px;top:' +
			r +
			'px;width:' +
			c +
			'px;height:' +
			c +
			'px">' +
			f +
			'</span>'
	);
}

export function evo9Img(t: any, i: string, e: any, r: any, c: number, a: string, f?: any) {
	var o = /armor$|augurite|coin$|crest|alloy|teacup|scroll|syrupy/.test(i),
		d = /-pot$|-sweet$|galarica|tart-|^sweet-/.test(i),
		p = o ? 80 : /cord|peat/.test(i) || d || i === 'meltan-candy' ? 128 : 120;
	return (
		(p = Math.round(p * (c || 1))),
		'<span class="et-it ' +
			(a || '') +
			'" style="left:' +
			e +
			'px;top:' +
			r +
			'px;width:' +
			p +
			'px;height:' +
			p +
			'px' +
			(f != null ? ';animation-delay:' + f + 's' : '') +
			'"><img src="' +
			evo9Esc(t.itemUrl ? t.itemUrl(i) : '') +
			'" alt="" width="' +
			p +
			'" height="' +
			p +
			'" decoding="async"></span>'
	);
}

export function evo9Hills(t: string, i: string, e: string) {
	return (
		'~l' +
		t +
		'" d="M0 96C40 78 74 84 112 92C160 102 196 74 246 78C280 80 300 90 320 86V132H0Z"/>~l' +
		i +
		'" d="M0 110C52 92 96 104 142 108C196 112 232 92 320 106V132H0Z"/>~l' +
		e +
		'" d="M0 122C70 108 128 122 186 119C240 116 280 116 320 121V132H0Z"/>'
	);
}

export function evo9Sky(t: string, i: string, e?: any) {
	var r = '',
		c = '',
		a = e ? 254 : 160,
		f;
	if (t === 'day')
		((r =
			evo9Lin(i + 'k', [
				[0, '#0c2a56'],
				[0.5, '#2f79ab'],
				[0.82, '#f3c493'],
				[1, '#ffe0ae']
			]) +
			evo9Rad(
				i + 'g',
				[
					[0, '#fff4cf', 0.95],
					[0.25, '#ffd88a', 0.5],
					[1, '#ffb45e', 0]
				],
				92
			) +
			evo9Rad(
				i + 'w',
				[
					[0, '#fff3cf', 0.5],
					[1, '#fff3cf', 0]
				],
				130
			)),
			(c =
				evo9At(
					a,
					e ? 46 : 58,
					evo9G(
						'et-rise',
						'~i92"~h' +
							i +
							'g)"/>' +
							evo9G(
								'et-rot',
								evo9Rep(12, function (d: number) {
									return '~k0 0L-7-130L7-130Z"~h' + i + 'w)"~orotate(' + d * 30 + ')"/>';
								})
							) +
							'~i' +
							(e ? 15 : 20) +
							'" fill="#fffaf0"/>'
					)
				) +
				evo9At(
					e ? 52 : 66,
					34,
					evo9G(
						'et-drift',
						'<path~g~m.5" d="M-26 6a7 7 0 0 1 4-13a11 11 0 0 1 20-4a9 9 0 0 1 15 5a6.5 6.5 0 0 1 9 12Z"/>'
					)
				) +
				evo9At(
					e ? 118 : 262,
					e ? 20 : 26,
					evo9G(
						'et-drift',
						'<path~g~m.32" d="M-26 6a7 7 0 0 1 4-13a11 11 0 0 1 20-4a9 9 0 0 1 15 5a6.5 6.5 0 0 1 9 12Z"/>',
						-5
					),
					0.7
				) +
				evo9Hills('#2c6a78', '#163f55', '#081a2a')));
	else if (t === 'night' || t === 'full')
		((r =
			evo9Lin(i + 'k', [
				[0, '#050a26'],
				[0.6, '#1a2262'],
				[1, '#4a4496']
			]) +
			evo9Rad(
				i + 'g',
				[
					[0, '#dfe6ff', 0.6],
					[0.35, '#9fb0ff', 0.22],
					[1, '#8b9dff', 0]
				],
				84
			)),
			(c =
				evo9Rep(34, function (d: number) {
					var p = '~i' + (0.5 + evo9Rnd(d + 9) * 0.9).toFixed(2) + '"~g/>';
					return evo9At(
						(evo9Rnd(d) * 320).toFixed(1),
						(evo9Rnd(d + 50) * 84).toFixed(1),
						d % 2 ? evo9G('et-tw', p, -evo9Rnd(d + 3) * 4) : '<g~m.6">' + p + '~p'
					);
				}) + evo9At(70, 18, evo9G('et-shoot', '~k0 0L-44-15" stroke="url(#' + i + 'm)"~c1.6"~a/>'))),
			(r +=
				'<linearGradient id="' +
				i +
				'm" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="-44" y2="-15">' +
				evo9Stops([
					[0, '#fff'],
					[1, '#fff', 0]
				]) +
				'</linearGradient>'),
			(c +=
				evo9At(
					a,
					e ? 40 : 50,
					evo9G(
						'et-rise',
						'~i84"~h' +
							i +
							'g)"/>' +
							(t === 'full'
								? '~i' +
									(e ? 22 : 28) +
									'" fill="#f4f3ff"/><g fill="#cfd2f2"~m.8"><circle cx="-8" cy="-6" r="5"/><circle cx="7" cy="5" r="6.5"/><circle cx="-6" cy="10" r="3"/><circle cx="9" cy="-10" r="2.6"/>~p'
								: '<path~orotate(-24)' +
									(e ? ' scale(.74)' : '') +
									'" fill="#f6f4ff" d="M9-25A26.5 26.5 0 1 0 9 25A28 28 0 0 1 9-25Z"/>')
					)
				) + evo9Hills('#232b6b', '#121a49', '#070c26')));
	else if (t === 'dusk')
		((r =
			evo9Lin(i + 'k', [
				[0, '#1a1248'],
				[0.45, '#7c3576'],
				[0.75, '#f0745c'],
				[1, '#ffc07a']
			]) +
			evo9Rad(
				i + 'g',
				[
					[0, '#fff0c4', 0.9],
					[0.3, '#ffae66', 0.5],
					[1, '#ff7a5c', 0]
				],
				96
			)),
			(c =
				evo9Rep(12, function (d: number) {
					return evo9At(
						(evo9Rnd(d + 20) * 320).toFixed(1),
						(evo9Rnd(d + 70) * 38).toFixed(1),
						evo9G('et-tw', '~i.9"~g/>', -evo9Rnd(d) * 4)
					);
				}) +
				evo9At(a, 82, evo9G('et-set', '~i96"~h' + i + 'g)"/>~i' + (e ? 18 : 24) + '" fill="#fff1cf"/>')) +
				'<g fill="#ffd9b0">' +
				evo9At(
					70,
					52,
					evo9G(
						'et-drift',
						'~n-46" width="92" height="3" rx="1.5"~m.5"/>~n-20" y="7" width="70" height="2.4" rx="1.2"~m.35"/>'
					)
				) +
				evo9At(258, 42, evo9G('et-drift', '~n-40" width="80" height="2.6" rx="1.3"~m.45"/>', -6)) +
				'~p' +
				evo9Hills('#6b2c63', '#3a1a4c', '#120a26')));
	else {
		var o = function (d: number, p: number, h: any, g?: any) {
			return evo9Rep(p * 2, function (L: number) {
				var l = L % p,
					s = evo9Rnd(l + d) * 350,
					y = evo9Rnd(l + d + 31) * 132 + (L >= p ? 132 : 0);
				return '~k' + s.toFixed(1) + ' ' + y.toFixed(1) + 'l-' + (h * 0.16).toFixed(1) + ' ' + h + '"/>';
			});
		};
		((r =
			evo9Lin(i + 'k', [
				[0, '#0b1730'],
				[0.6, '#2b4a68'],
				[1, '#5b86a0']
			]) +
			evo9Lin(i + 'c', [
				[0, '#5a7693'],
				[1, '#22384f']
			])),
			(c =
				evo9Hills('#24445a', '#14293c', '#0a1724') +
				'<g stroke="#bfe3ff"~c1"~a~m.45">' +
				evo9G('et-rain', o(3, 26, 11), 0, 1.1) +
				'~p<g stroke="#e6f5ff"~c1.5"~a~m.8">' +
				evo9G('et-rain', o(90, 16, 17), 0, 0.72) +
				'~p' +
				evo9Rep(6, function (d: number) {
					return evo9At(
						34 + d * 51,
						112 + evo9Rnd(d) * 9,
						evo9G('et-ripple', '~j15" ry="3.6"~e stroke="#d5efff"~c1"/>', -evo9Rnd(d + 5) * 1.6)
					);
				}) +
				'<g~h' +
				i +
				'c)">' +
				evo9G(
					'et-drift',
					'~k-20-6H190C196 14 176 24 160 18C150 34 124 34 114 22C98 34 74 32 66 18C46 28 20 24 18 10C0 14-18 8-20-6Z"/>',
					-4
				) +
				evo9G(
					'et-drift',
					'<path~m.9" d="M150-6H345C340 16 318 22 304 14C292 30 262 30 252 17C236 28 212 26 204 13C186 20 156 14 150-6Z"/>',
					-9
				) +
				'~p'));
	}
	return ['<defs>' + r + '</defs><rect width="320" height="132"~h' + i + 'k)"/>', c];
}

export function evo9Dark(t: string, i?: any) {
	var e = i || 'var(--neon,#6fb8ff)';
	return [
		'<defs>' +
			evo9Rad(t + 'a', [
				[0, e, 0.5],
				[0.5, e, 0.15],
				[1, e, 0]
			]) +
			'</defs><rect width="320" height="132" fill="#060a1a"/><ellipse cx="160" cy="66" rx="190" ry="96"~h' +
			t +
			'a)"/>',
		evo9Rep(14, function (r: number) {
			return evo9At(
				(evo9Rnd(r + 7) * 320).toFixed(1),
				(30 + evo9Rnd(r + 40) * 90).toFixed(1),
				evo9G('et-dust', '~i' + (0.7 + evo9Rnd(r) * 0.8).toFixed(2) + '"~g/>', -evo9Rnd(r + 13) * 7)
			);
		})
	];
}

export function evo9Rays(t: string, i: number, e: number) {
	return (
		'<defs>' +
		evo9Rad(
			t + 'r',
			[
				[0, 'var(--neon-soft,#cfe6ff)', 0.55],
				[1, 'var(--neon,#6fb8ff)', 0]
			],
			118
		) +
		evo9Rad(
			t + 'h',
			[
				[0, '#fff', 0.55],
				[0.4, 'var(--neon,#6fb8ff)', 0.4],
				[1, 'var(--neon,#6fb8ff)', 0]
			],
			62
		) +
		'</defs>' +
		evo9At(
			i,
			e,
			evo9G(
				'et-rot',
				evo9Rep(9, function (r: number) {
					return (
						'~k0 0L-' +
						(8 + (r % 3) * 4) +
						'-124H' +
						(8 + (r % 3) * 4) +
						'Z"~h' +
						t +
						'r)"~orotate(' +
						r * 40 +
						')"/>'
					);
				})
			) + evo9G('et-pulse', '~i62"~h' + t + 'h)"/>')
		)
	);
}

export function evo9Num(t: any, i: any, e: string, r: any) {
	return (
		'<text class="et-num" x="' +
		t +
		'" y="' +
		i +
		'" font-size="' +
		r +
		'" text-anchor="middle">' +
		e +
		'</text>'
	);
}

export function evo9Scene(t: any[], i: any) {
	var e = evo9Id(),
		r = t[0],
		c = 'var(--neon,#6fb8ff)',
		a = 'var(--neon-soft,#cfe6ff)',
		f,
		o = '',
		d = '',
		p = function (n: any) {
			return (i.color && i.color(n)) || '#8fb7ff';
		},
		h: any,
		g = evo9Heart(),
		L = function (n: string, u: string, m: any, k: any) {
			return (
				'<g~e stroke="' +
				n +
				'"~c7"~a~b>~i21" cx="' +
				m +
				'" cy="' +
				k +
				'" fill="' +
				n +
				'" fill-opacity=".14"/><path d="' +
				u +
				'"/>~p'
			);
		},
		l = L('#ff9cc3', 'M0 10V40M-13 26H13', 0, -12),
		s = L('#86bbff', 'M9-1L29-21M12-22H30V-4', -7, 15),
		y = /moss|ice|peak|magnet/.test(r) && t[1] ? 56 : 0,
		w =
			'<defs>' +
			evo9Lin(e + 's', [
				[0, a],
				[1, c]
			]) +
			'</defs>';
	if (r === 'sky') f = evo9Sky(t[1], e);
	else if (r === 'item')
		((h = t[4] ? 124 : 160),
			(f = t[2] ? evo9Sky(t[2], e, !0) : evo9Dark(e)),
			(o = t[2]
				? '<defs>' +
					evo9Rad(
						e + 'h',
						[
							[0, '#fff', 0.6],
							[0.45, '#fff', 0.2],
							[1, '#fff', 0]
						],
						60
					) +
					'</defs>' +
					evo9At(160, 60, evo9G('et-pulse', '~i60"~h' + e + 'h)"/>'))
				: evo9Rays(e, h, 64)),
			t[4] && (o += evo9At(226, 64, evo9G('et-floaty', t[4] === 1 ? l : s), 0.8)),
			t[3] &&
				(o += evo9At(
					160,
					60,
					'~i46" fill="rgba(5,10,28,.34)"~f~d.7"~c1.2"/>' +
						evo9G('et-rot', '~i52"~e~f~d.6"~c1.4" stroke-dasharray="2 9.66"~a/>')
				)),
			(o += evo9Spark(106, 34, 1, 0) + evo9Spark(212, 84, 0.8, -1.1) + evo9Spark(204, 26, 0.7, -2)),
			(d = evo9Img(i, t[1], h, t[2] || t[3] ? 60 : 64, t[3] ? 0.75 : 1, 'et-float')));
	else if (r === 'items')
		((f = evo9Dark(e)),
			(o =
				'<defs>' +
				evo9Rad(
					e + 'h',
					[
						[0, a, 0.5],
						[1, c, 0]
					],
					56
				) +
				'</defs>'),
			t[1].forEach(function (n: string, u: number) {
				var m = t[1].length,
					k = 160 + (u - (m - 1) / 2) * (m > 2 ? 86 : 124);
				((o += evo9At(
					k,
					64,
					evo9G('et-pulse', '~i56"~h' + e + 'h)"/>', -u) +
						'~i38" fill="rgba(5,10,28,.45)"~f~d.28"/>' +
						evo9G('et-wave', '~i38"~e style="stroke:' + a + '"~c1.2"/>', u * 0.6 - 3)
				)),
					(d += evo9Img(i, n, k, 64, /-pot$/.test(n) ? 0.5 : 0.75, 'et-float', -u * 0.8)));
			}));
	else if (r === 'count')
		((f = evo9Dark(e)),
			(o = evo9Rays(e, 116, 64) + evo9Num(214, 80, t[2], 46)),
			(d = evo9Img(i, t[1], 116, 58, 1, 'et-float')));
	else if (r === 'trade')
		((f = evo9Dark(e)),
			(o =
				w +
				'~k52 88C52 128 268 128 268 88"~e~f~d.32"~c2"/>~k52 44C70 4 250 4 268 44"~e~f~d.22"~c1.2" stroke-dasharray="1 6"~a/>' +
				evo9At(
					52,
					66,
					evo9Pad(e, evo9G('et-blink', '~n-16" y="-13.5" width="32" height="27" rx="3"~g/>', 0)),
					1.12
				) +
				evo9At(
					268,
					66,
					evo9Pad(e, evo9G('et-blink', '~n-16" y="-13.5" width="32" height="27" rx="3"~g/>', 0)),
					1.12
				) +
				'<defs>' +
				evo9Rad(
					e + 'o',
					[
						[0, '#fff'],
						[0.3, a, 0.9],
						[1, c, 0]
					],
					15
				) +
				'</defs>' +
				evo9At(
					160,
					66,
					'<g class="et-tx"><g class="et-ty">~i15"~h' +
						e +
						'o)"/>~i4.5"~g/>~p~p<g class="et-tx et-back"><g class="et-ty et-low">~i15"~h' +
						e +
						'o)"/>~i4.5"~g/>~p~p'
				)),
			t[1]
				? ((o +=
						'<defs>' +
						evo9Rad(
							e + 'h',
							[
								[0, a, 0.6],
								[1, c, 0]
							],
							46
						) +
						'</defs>' +
						evo9At(160, 66, evo9G('et-pulse', '~i46"~h' + e + 'h)"/>'))),
					(d = evo9Img(i, t[1], 160, 66, 0.75, 'et-float')))
				: (o += evo9At(
						160,
						66,
						'<g~e~f~c2.2"~a~b~m.92">~k-15-6H14M8-12L14-6L8 0"/>~k15 7H-14M-8 1L-14 7L-8 13"/>~p'
					)));
	else if (r === 'love')
		((f = t[1] ? evo9Sky(t[1], e, !0) : evo9Dark(e, '#ff6f9f')),
			(h = t[2] ? 120 : 160),
			(o =
				'<defs>' +
				evo9Rad(
					e + 'h',
					[
						[0, '#ff8fb4', 0.7],
						[1, '#ff5f92', 0]
					],
					62
				) +
				evo9Lin(e + 'l', [
					[0, '#ffb3cb'],
					[1, '#ff4f86']
				]) +
				'<clipPath id="' +
				e +
				'c"><path d="' +
				g +
				'"/></clipPath></defs>' +
				evo9Rep(9, function (n: number) {
					return evo9At(
						h - 70 + n * 17.5,
						104,
						evo9G(
							'et-up',
							'<path~oscale(' +
								(0.32 + evo9Rnd(n + 2) * 0.3).toFixed(2) +
								')" fill="#ffc2d6" d="' +
								g +
								'"/>',
							-evo9Rnd(n + 30) * 4.5
						)
					);
				}) +
				evo9At(
					h,
					60,
					evo9G('et-pulse', '~i62"~h' + e + 'h)"/>') +
						evo9G(
							'et-beat',
							'<g~oscale(3)"><path d="' +
								g +
								'" fill="rgba(20,6,28,.6)"/><g clip-path="url(#' +
								e +
								'c)"><g class="et-fill"><path~h' +
								e +
								'l)" d="M-34-9Q-29.5-12-25-9T-16-9T-7-9T2-9T11-9T20-9T29-9V16H-34Z"/>~p~p<path d="' +
								g +
								'"~e~f~c.55"/>~k-8.6-3.5C-8.6-5.8-7.3-7-5.6-7"~e~f~c1.2"~a~m.85"/>~p'
						)
				)),
			t[2] && ((o += evo9At(214, 60, evo9Disc(p(t[2]), e, 30))), (d = evo9Sym(i, t[2], 214, 60, 32))));
	else if (r === 'move')
		((h = p(t[1])),
			(f = evo9Dark(e, h)),
			(o =
				evo9At(96, 64, evo9Disc(h, e, 34)) +
				evo9Rep(4, function (n: number) {
					var u = n === 1,
						m = 22 + n * 22;
					return (
						'~n172" y="' +
						m +
						'" width="106" height="16" rx="8" fill="' +
						(u ? h : '#fff') +
						'" fill-opacity="' +
						(u ? 0.95 : 0.07) +
						'"~f~d' +
						(u ? 0.85 : 0.22) +
						'"/>' +
						(u
							? evo9At(
									225,
									m + 8,
									evo9G(
										'et-wave et-wide',
										'~n-53" y="-8" width="106" height="16" rx="8"~e stroke="' + h + '"~c1.5"/>'
									)
								)
							: '') +
						'<circle cx="182" cy="' +
						(m + 8) +
						'" r="3"~g~m' +
						(u ? 1 : 0.3) +
						'"/>~n191" y="' +
						(m + 6.5) +
						'" width="' +
						[44, 62, 36, 52][n] +
						'" height="3" rx="1.5"~g~m' +
						(u ? 0.95 : 0.24) +
						'"/>'
					);
				}) +
				'~k133 64C150 64 152 52 168 52"~e~f~d.5"~c1.2" stroke-dasharray="1 5"~a/>'),
			(d = evo9Sym(i, t[1], 96, 64, 38)));
	else if (r === 'uses')
		((h = p(t[1])),
			(f = evo9Dark(e, h)),
			(o =
				evo9At(
					104,
					64,
					evo9Disc(h, e, 30) +
						evo9Rep(t[2], function (n: number) {
							return (
								'<g~orotate(' +
								(n * 360) / t[2] +
								')">~n-1.5" y="-53" width="3" height="10" rx="1.5"~g~m.18"/>' +
								evo9G('et-tick', '~n-1.5" y="-53" width="3" height="10" rx="1.5"~g/>', n * 0.14) +
								'~p'
							);
						})
				) + evo9Num(218, 82, t[2] + '×', 50)),
			(d = evo9Sym(i, t[1], 104, 64, 34)));
	else if (r === 'moss')
		((f = [
			'<defs>' +
				evo9Lin(e + 'k', [
					[0, '#0a2a26'],
					[0.6, '#2a6a4c'],
					[1, '#79b56a']
				]) +
				evo9Lin(e + 'b', [
					[0, '#69787c'],
					[1, '#232f3a']
				]) +
				evo9Lin(e + 'm', [
					[0, '#c9f27d'],
					[1, '#4b9b46']
				]) +
				evo9Lin(e + 'w', [
					[0, '#f4ffd0', 0.55],
					[1, '#f4ffd0', 0]
				]) +
				'</defs><rect width="320" height="132"~h' +
				e +
				'k)"/>',
			''
		]),
			(o =
				'<g fill="#1a4a3c">' +
				[18, 62, 104, 226, 262, 300]
					.map(function (n, u) {
						var m = 5 + (u % 3) * 3;
						return (
							'~k' +
							(n - m) +
							' 132L' +
							(n - m * 0.7) +
							'-4H' +
							(n + m * 0.7) +
							'L' +
							(n + m) +
							' 132Z"~m' +
							(0.5 + (u % 2) * 0.4) +
							'"/>'
						);
					})
					.join('') +
				'~p' +
				evo9G(
					'et-sway',
					'<path~h' + e + 'w)" d="M120-6H146L96 126H40ZM176-6H214L196 126H128ZM240-6H256L276 126H232Z"/>'
				) +
				'~l#123a2f" d="M0 114C60 102 110 110 160 108C220 106 270 104 320 114V132H0Z"/><g~otranslate(' +
				y +
				')"><path~h' +
				e +
				'b)" d="M100 118L106 84L124 58L156 44L190 52L212 78L222 118Z"/>~l#1c2836"~m.55" d="M212 78L222 118H172L178 86L190 52Z"/><path~g~m.12" d="M106 84L124 58L140 76L130 118H100Z"/>~k140 76L178 86M140 76L130 118M178 86L172 118" stroke="#0f1a24"~d.5"/><g~h' +
				e +
				'm)">~k104 88L109 80L121 58Q138 46 157 42Q178 44 192 51L208 70Q213 80 205 79Q198 72 192 78Q186 85 180 76Q172 66 164 74Q156 86 148 78Q140 68 134 80Q128 94 121 88Q113 82 104 88Z"/>~k98 119Q100 106 110 109Q117 101 124 111Q133 108 136 119ZM186 119Q190 107 199 111Q208 103 214 111Q224 110 226 119Z"/>~p<g~c2.2"~a~e>~k127 60Q142 50 158 48M168 48Q180 50 187 55" stroke="#f0ffc8"~m.7"/>~k236 119Q236 104 228 98M238 119Q240 102 250 97M92 119Q92 108 84 102M94 119Q96 106 102 101" stroke="#8fd06a"/>~p~p' +
				evo9Rep(14, function (n: number) {
					return evo9At(
						(50 + evo9Rnd(n) * 220).toFixed(1),
						(40 + evo9Rnd(n + 60) * 70).toFixed(1),
						evo9G(
							'et-dust',
							'~i' + (1 + evo9Rnd(n + 4)).toFixed(1) + '" fill="#f1ffb8"/>',
							-evo9Rnd(n + 13) * 7
						)
					);
				})));
	else if (r === 'ice' || r === 'peak')
		((f = [
			'<defs>' +
				evo9Lin(e + 'k', [
					[0, '#081a3e'],
					[0.6, '#2c6795'],
					[1, '#a5dcee']
				]) +
				evo9Lin(e + 'b', [
					[0, '#fff'],
					[1, '#7cc4ea']
				]) +
				evo9Lin(e + 'm', [
					[0, '#7fc8f0'],
					[1, '#24598f']
				]) +
				'</defs><rect width="320" height="132"~h' +
				e +
				'k)"/>',
			''
		]),
			(o =
				r === 'ice'
					? '~l#3d7fae"~m.55" d="M0 100L44 62L78 90L112 54L150 96L206 58L246 92L286 60L320 92V132H0Z"/>~l#b4d9ee" d="M0 116C80 102 120 112 170 110C230 108 280 106 320 116V132H0Z"/><g~otranslate(' +
						y +
						')"><path~h' +
						e +
						'm)" d="M100 116L112 74L130 82L146 34L168 20L186 48L196 70L212 62L224 116Z"/><path~h' +
						e +
						'b)" d="M146 34L168 20L164 116H138Z"/>~l#d6f1ff"~m.85" d="M112 74L130 82L126 116H100Z"/>~l#cfeeff"~m.7" d="M212 62L224 116H202Z"/>~k168 20L164 116M186 48L190 116M146 34L138 116"~f~d.6"~e/>' +
						evo9Spark(150, 40, 1.2, 0) +
						evo9Spark(208, 68, 0.9, -1.3) +
						evo9Spark(118, 82, 0.8, -2.2) +
						'~p'
					: '~l#3d7fae"~m.6" d="M0 104L60 66L104 100L240 104L276 70L320 98V132H0Z"/><g~otranslate(' +
						y +
						')"><path~h' +
						e +
						'm)" d="M50 122L138 32L160 16L184 36L276 122Z"/>~l#17406f"~m.5" d="M160 16L184 36L276 122H176L190 84L170 62Z"/><path~g d="M160 16L184 36L212 62L194 58L184 70L172 54L160 68L148 54L134 66L128 56L112 58L138 32Z"/>~p~l#b4d9ee" d="M0 118C80 106 230 106 320 118V132H0Z"/>'),
			(o += evo9Rep(22, function (n: number) {
				return evo9At(
					(evo9Rnd(n + 1) * 320).toFixed(1),
					0,
					evo9G(
						'et-snow',
						'~i' + (1 + evo9Rnd(n + 8) * 1.4).toFixed(1) + '"~g/>',
						-evo9Rnd(n + 21) * 7,
						5 + evo9Rnd(n + 3) * 4
					).replace('style="', 'style="transform:translateY(' + ((evo9Rnd(n + 77) * 100) | 0) + 'px);')
				);
			})));
	else if (r === 'magnet')
		((f = evo9Dark(e, '#7f8cff')),
			(o =
				'<defs>' +
				evo9Lin(e + 'n', [
					[0, '#ff8f8f'],
					[1, '#e2455f']
				]) +
				evo9Lin(e + 'p', [
					[0, '#9cc4ff'],
					[1, '#3d6df0']
				]) +
				'</defs>' +
				evo9At(
					160 + y,
					62,
					evo9Rep(4, function (n: number) {
						var u = 26 + n * 22,
							m = 58 + n * 34;
						return evo9G(
							'et-field',
							'~k-34 0C-' +
								m +
								'-' +
								u +
								' ' +
								m +
								'-' +
								u +
								' 34 0M-34 0C-' +
								m +
								' ' +
								u +
								' ' +
								m +
								' ' +
								u +
								' 34 0"~e stroke="#c6d0ff"~c1.3"/>',
							n * 0.5 - 3
						);
					}) +
						'~k-38 0H-150M38 0H150" stroke="#c6d0ff"~d.3" stroke-dasharray="1 6"~a/>' +
						evo9G(
							'et-floaty',
							'<path~h' +
								e +
								'n)" d="M-38-12H0V12H-38A6 6 0 0 1-44 6V-6A6 6 0 0 1-38-12Z"/><path~h' +
								e +
								'p)" d="M38-12H0V12H38A6 6 0 0 0 44 6V-6A6 6 0 0 0 38-12Z"/>~n-42" y="-10" width="84" height="5" rx="2.5"~g~m.35"/>'
						)
				)));
	else if (r === 'party')
		((h = t[1] ? p(t[1]) : '#fff'),
			(f = evo9Dark(e, t[1] ? h : null)),
			(o =
				evo9Rep(6, function (n: number) {
					var u = 92 + (n % 3) * 68,
						m = n < 3 ? 36 : 90,
						k = n === 0,
						M = n === 4;
					return evo9At(
						u,
						m,
						'~n-29" y="-22" width="58" height="44" rx="13"~g fill-opacity="' +
							(k || M ? 0.13 : 0.05) +
							'" ' +
							(M ? 'stroke="' + h + '"~c1.8"' : 'stroke="#fff"~d' + (k ? 0.8 : 0.2) + '"') +
							(M && t[2] ? ' stroke-dasharray="4 5"' : '') +
							'/>' +
							(M
								? evo9G(
										'et-wave et-wide',
										'~n-29" y="-22" width="58" height="44" rx="13"~e stroke="' + h + '"~c1.5"/>'
									)
								: '') +
							(k
								? '~i9" style="fill:' + c + '"/>~i9"~e~f~c1.2"/>'
								: M
									? t[2]
										? evo9G('et-pop', '~i12" style="fill:' + c + '"~m.35"/>~k-7 0H7M0-7V7"~f~c2.2"~a/>')
										: ''
									: t[2] || n % 2
										? '~i' + (t[2] ? 9 : 7) + '"~g~m' + (t[2] ? 0.35 : 0.14) + '"/>'
										: '~i7"~g~m.14"/>')
					);
				}) + '~k103 47C120 58 128 62 142 68"~e~f~d.6"~c1.3" stroke-dasharray="1 5"~a/>'),
			t[1] && (d = evo9Sym(i, t[1], 160, 90, 26, 'et-pulse')));
	else if (r === 'scales') {
		((f = evo9Dark(e)), (h = t[1] > 0 ? 'et-tl' : t[1] < 0 ? 'et-tr' : 'et-te'));
		var b = function (n: number, u: string) {
			return evo9At(
				n,
				0,
				'<g class="' +
					h +
					' et-un">~k0 0L-24 40M0 0L24 40"~f~d.6"/>~k-29 40H29C27 53 13 57 0 57S-27 53-29 40Z" fill="#101a3a"~f~d.75"/>' +
					u +
					'~p'
			);
		};
		o =
			'~k160 26V112M136 114H184"~f~c3"~a/>' +
			evo9At(
				160,
				28,
				'<g class="' +
					h +
					'">~k-74 0H74"~f~c3"~a/>' +
					b(
						-74,
						'<g~otranslate(-2 20) rotate(45) scale(1.25)">~l#ff9a7a"~f~c.8" d="M-3-24L0-29L3-24V6H-3Z"/>~k-8 7H8M0 8V15"~f~c2.6"~a/>~p'
					) +
					b(
						74,
						'<path~otranslate(0 20)" fill="#7db4ff"~f~c1" d="M0-17L15-12V0C15 10 8 16 0 19C-8 16-15 10-15 0V-12Z"/><path~otranslate(0 20)"~g~m.3" d="M0-17L15-12V0C15 10 8 16 0 19Z"/>'
					) +
					'~p~i6" style="fill:' +
					a +
					'"/>'
			);
	} else
		r === 'flip'
			? ((f = evo9Dark(e)),
				(o =
					w +
					evo9At(
						160,
						62,
						'<g~e~f~d.6"~c1.8"~a~b>~k-74-24A78 78 0 0 0-74 24M-81 17L-74 25L-66 18"/>~k74 24A78 78 0 0 0 74-24M81-17L74-25L66-18"/>~p' +
							evo9G(
								'et-flip',
								'<g~oscale(1.75)">' + evo9Pad(e, '~k0-8L8 1H3.5V8H-3.5V1H-8Z" fill="#071028"/>') + '~p'
							)
					)))
			: r === 'spin'
				? ((f = evo9Dark(e, '#ff9ecb')),
					(o = evo9At(
						160,
						64,
						evo9G('et-pulse', '~i44" fill="rgba(255,190,220,.16)"/>') +
							evo9Rep(3, function (n: number) {
								var u = 42 + n * 15;
								return evo9G(
									'et-rot et-fast' + (n % 2 ? ' et-lag' : ''),
									evo9Rep(3, function (m: number) {
										return (
											'<path~orotate(' +
											(m * 120 + n * 34) +
											')" d="M0-' +
											u +
											'A' +
											u +
											' ' +
											u +
											' 0 0 1 ' +
											(u * 0.966).toFixed(1) +
											'-' +
											(u * 0.259).toFixed(1) +
											'"~e stroke="' +
											['#fff', '#ffc4de', '#ff9ecb'][n] +
											'"~c' +
											(3.4 - n * 0.8) +
											'"~a~m' +
											(0.95 - n * 0.22) +
											'"/>'
										);
									})
								);
							})
					)),
					(d = evo9Img(i, t[1] || 'strawberry-sweet', 160, 64, 1, 'et-float')))
				: r === 'sex'
					? ((f = evo9Dark(e, t[1] === 1 ? '#ff7fb0' : t[1] === 2 ? '#64a8ff' : null)),
						(o =
							evo9At(
								160,
								60,
								[0, 1, 2]
									.map(function (n) {
										return evo9G('et-wave et-far', '~i42"~e~f~d.5"/>', -n * 1.1);
									})
									.join('')
							) +
							(t[1] === 3
								? evo9At(112, 60, evo9G('et-floaty', l)) + evo9At(208, 60, evo9G('et-floaty', s, -2))
								: evo9At(160, 60, evo9G('et-floaty', t[1] === 1 ? l : s)))))
					: r === 'crit'
						? ((f = evo9Dark(e, '#ff8b5a')),
							(o =
								evo9At(
									160,
									60,
									evo9G(
										'et-rot',
										'<g~e~f~d.55">~i50" stroke-dasharray="3 7"/>~k0-58V-42M0 58V42M-58 0H-42M58 0H42"~c2.2"~a/>~p'
									) + '~i28"~e~f~d.22"/>'
								) +
								[
									[134, 44, 0],
									[190, 58, 0.5],
									[150, 82, 1]
								]
									.map(function (n) {
										return evo9At(
											n[0],
											n[1],
											evo9G(
												'et-hit',
												'~l#ffd36e"~f~c1.2"~b d="M0-22L5-8L18-13L10-1L23 5L9 7L11 21L0 11L-11 21L-9 7L-23 5L-10-1L-18-13L-5-8Z"/>~i5"~g/>',
												n[2]
											)
										);
									})
									.join('')))
						: r === 'hurt'
							? ((f = evo9Dark(e, '#3f9dff')),
								(o =
									evo9G(
										'et-drift',
										'~l#2d79d4"~m.45" d="M-30 88Q-10 74 10 88T50 88T90 88T130 88T170 88T210 88T250 88T290 88T330 88T370 88V132H-30Z"/>'
									) +
									evo9G(
										'et-drift',
										'~l#174a94"~m.8" d="M-40 104Q-15 90 10 104T60 104T110 104T160 104T210 104T260 104T310 104T360 104V132H-40Z"/>',
										-7
									) +
									evo9At(
										160,
										46,
										[0, 1]
											.map(function (n) {
												return evo9G('et-wave et-far', '~i22"~e~f~c1.5"/>', -n * 1.6);
											})
											.join('') +
											evo9G(
												'et-hit2',
												'~l#ffd9a0"~f~c1.2"~b d="M0-30L7-11L24-19L14-2L31 6L13 9L16 28L0 15L-16 28L-13 9L-31 6L-14-2L-24-19L-7-11Z"/>'
											)
									) +
									evo9Hp(100, e)))
							: r === 'arch'
								? ((f = [
										'<defs>' +
											evo9Lin(e + 'k', [
												[0, '#2a1c3f'],
												[0.55, '#a3624a'],
												[1, '#f2bd7d']
											]) +
											evo9Lin(e + 'b', [
												[0, '#8d6656'],
												[1, '#33222e']
											]) +
											evo9Rad(
												e + 'g',
												[
													[0, '#fff1c9', 0.9],
													[1, '#ffcf86', 0]
												],
												50
											) +
											'</defs><rect width="320" height="132"~h' +
											e +
											'k)"/>',
										''
									]),
									(o =
										'~l#5d3a48"~m.6" d="M0 92L36 66H64L82 92L214 98L246 62H290L320 84V132H0Z"/>' +
										evo9At(160, 78, evo9G('et-pulse', '~i50"~h' + e + 'g)"/>')) +
										'<path~h' +
										e +
										'b)" d="M92 120L98 60C102 28 130 14 162 16C196 18 220 34 222 64L230 120H190L188 78C186 60 176 52 160 52C144 52 134 60 132 78L130 120Z"/>~k106 60C112 36 136 25 162 26" stroke="#ffd9a8"~c2.4"~a~e~m.6"/>~k116 84L104 88M204 60L214 72M150 36L156 48" stroke="#2b1b26"~c1.6"~a~m.7"/>~l#2a1a26" d="M0 118C80 108 240 108 320 118V132H0Z"/>' +
										evo9Rep(10, function (n: number) {
											return evo9At(
												(evo9Rnd(n) * 320).toFixed(1),
												(70 + evo9Rnd(n + 60) * 46).toFixed(1),
												evo9G('et-dust', '~i1.3" fill="#ffe4b8"/>', -evo9Rnd(n + 13) * 7)
											);
										}) +
										evo9Hp(8, e)))
								: r === 'steps'
									? ((f = evo9Sky('day', e, !0)),
										(o =
											'~l#f0d6a4"~m.95" d="M44 132C70 112 150 116 168 104C184 94 140 90 158 80C166 75 180 76 192 74L198 77C186 80 176 82 178 87C184 95 220 98 200 112C190 120 160 124 150 132Z"/>' +
											[
												[74, 126, 62, 1.1],
												[92, 116, 70, 1.05],
												[114, 121, 74, 1],
												[130, 111, 72, 0.92],
												[150, 114, 64, 0.84],
												[162, 104, 52, 0.74],
												[178, 104, 20, 0.64],
												[174, 94, -20, 0.54],
												[164, 89, 10, 0.44],
												[172, 83, 60, 0.36]
											]
												.map(function (n, u) {
													return evo9At(
														n[0],
														n[1],
														evo9G(
															'et-step',
															'~j3.8" ry="5.6" cy="-3" fill="#4a2f1c"/>~j2.8" ry="2.8" cy="6" fill="#4a2f1c"/>',
															u * 0.3
														),
														n[3],
														n[2]
													);
												})
												.join('') +
											evo9Num(112, 72, '1,000', 40)))
									: r === 'coins'
										? ((f = evo9Dark(e, '#ffc84a')),
											(h =
												'~j22" ry="7.5" cy="5" fill="#a8701a"/>~n-22" width="44" height="5" fill="#a8701a"/>~j22" ry="7.5" fill="#ffd766" stroke="#fff0b8"~c.8"/>~j14" ry="4.2"~e stroke="#c98f2a"~c1.2"/>'),
											(o =
												[
													[74, 3],
													[120, 7],
													[166, 5]
												]
													.map(function (n) {
														return evo9Rep(n[1], function (u: number) {
															return evo9At(n[0] + (evo9Rnd(u + n[0]) - 0.5) * 4, 112 - u * 9, h);
														});
													})
													.join('') +
												[74, 120, 166, 120]
													.map(function (n, u) {
														return evo9At(n, [76, 40, 58, 40][u], evo9G('et-drop', h, u * 0.7 - 2));
													})
													.join('') +
												evo9Num(246, 84, '999', 46) +
												evo9Spark(140, 38, 1, 0) +
												evo9Spark(62, 74, 0.8, -1.4) +
												evo9Spark(186, 60, 0.8, -2.1)))
										: r === 'multi'
											? ((f = evo9Dark(e)),
												(o =
													w +
													evo9At(
														160,
														66,
														[0, 1, 2]
															.map(function (n) {
																return evo9G(
																	'et-wave et-far',
																	'~i30"~e style="stroke:' + a + '"~c1.4"/>',
																	-n * 1.1
																);
															})
															.join('') +
															'~j122" ry="50"~e~f~d.3" stroke-dasharray="1 7"~a~c1.6"/>' +
															evo9G('et-pulse', '~i15" style="fill:' + c + '"~m.5"/>~i8"~g/>')
													) +
													[
														[56, 48, -8],
														[264, 48, 8],
														[100, 100, 5],
														[220, 100, -5]
													]
														.map(function (n, u) {
															return evo9At(
																n[0],
																n[1],
																evo9G('et-floaty', evo9Pad(e), -u * 1.1),
																u < 2 ? 1.05 : 0.82,
																n[2]
															);
														})
														.join('')))
											: r === 'region'
												? ((f = [
														'<defs>' +
															evo9Rad(e + 'k', [
																[0, '#1c5c86'],
																[1, '#071634']
															]) +
															evo9Lin(e + 'b', [
																[0, '#a5e2a0'],
																[1, '#2f8a78']
															]) +
															'</defs><rect width="320" height="132"~h' +
															e +
															'k)"/>~k0 33H320M0 66H320M0 99H320M53 0V132M107 0V132M160 0V132M213 0V132M267 0V132"~f~d.08"/>',
														''
													]),
													(h =
														'~k96 74C88 54 112 40 134 44C150 28 186 30 198 44C224 42 236 62 224 78C230 94 204 106 186 98C168 112 138 108 130 96C112 100 98 90 96 74Z"/>~k42 54C40 42 56 36 66 42C78 44 78 58 68 62C58 68 44 66 42 54Z"/>~k252 92C254 80 270 78 280 84C290 90 286 102 274 104C262 106 250 102 252 92Z"/>~k258 34C262 28 274 28 276 36C276 44 262 44 258 34Z"/>'),
													(o =
														'<g~e stroke="#9fe0ff"~b>' +
														evo9G('et-tw', '<g~c16"~d.13">' + h + '~p') +
														'<g~c7"~d.25">' +
														h +
														'~p~p<g~h' +
														e +
														'b)">' +
														h +
														'~p<path~g~m.2" d="M124 76C118 62 136 54 152 58C166 46 190 50 196 62C210 66 206 82 192 84C176 92 132 92 124 76Z"/><path~g~m.25" d="M146 74C146 66 160 64 170 66C184 66 184 78 172 78C162 82 148 80 146 74Z"/>' +
														evo9At(
															164,
															72,
															evo9G('et-ripple', '~j22" ry="8"~e~f~c1.5"/>') +
																evo9G(
																	'et-pin',
																	'~k0 0C-5-9-14-16-14-27A14 14 0 0 1 14-27C14-16 5-9 0 0Z" style="fill:' +
																		c +
																		'"~f~c1.8"/><circle cy="-27" r="5"~g/>'
																)
														)))
												: r === 'fork'
													? ((f = evo9Dark(e)),
														(o =
															'<defs>' +
															evo9Rad(
																e + 'o',
																[
																	[0, '#fff'],
																	[0.3, a, 0.9],
																	[1, c, 0]
																],
																15
															) +
															'</defs><g~e~f~c1.8"~d.45"~a>~k48 64H122C158 64 158 32 196 32H232M122 64C158 64 158 98 196 98H232"/>~p' +
															[
																[32, 0, '#ffb35c'],
																[98, 1, '#7fa8ff']
															]
																.map(function (n) {
																	return evo9At(
																		254,
																		n[0],
																		'~i21" fill="' +
																			n[2] +
																			'" fill-opacity=".2" stroke="' +
																			n[2] +
																			'"~c2"/>' +
																			evo9G(
																				'et-lit' + (n[1] ? ' et-half' : ''),
																				'~i21" fill="' + n[2] + '"/>'
																			) +
																			'~i7"~g/>'
																	);
																})
																.join('') +
															'<circle cx="48" cy="64" r="13" fill="#0a1230"~f~c1.8"/><circle cx="48" cy="64" r="5" style="fill:' +
															c +
															'"/>' +
															evo9At(
																48,
																64,
																'<g class="et-fx"><g class="et-fu">~i15"~h' +
																	e +
																	'o)"/>~i4"~g/>~p~p<g class="et-fx et-half"><g class="et-fd">~i15"~h' +
																	e +
																	'o)"/>~i4"~g/>~p~p'
															)))
													: r === 'dots'
														? ((f = evo9Dark(e)),
															(o = evo9Rep(100, function (n: number) {
																var u = 46 + (n % 20) * 12,
																	m = 40 + Math.floor(n / 20) * 13;
																return n === 53
																	? evo9At(
																			u,
																			m,
																			evo9G('et-wave et-far', '~i6"~e stroke="#ffe08a"~c1.4"/>') +
																				'~i5" fill="#ffe08a"/>'
																		)
																	: '<circle cx="' +
																			u +
																			'" cy="' +
																			m +
																			'" r="3"~g~m' +
																			(0.24 + evo9Rnd(n) * 0.3).toFixed(2) +
																			'"/>';
															})))
														: r === 'beauty'
															? ((f = evo9Dark(e, '#ff8fd0')),
																(o =
																	'<defs>' +
																	evo9Lin(e + 'l', [
																		[0, '#ffd3ec'],
																		[1, '#ff6fb8']
																	]) +
																	'</defs>' +
																	evo9At(
																		160,
																		54,
																		'<g fill="#d64a94">~k-6 16L-22 66L-10 60L-2 70L8 20Z"/>~k6 16L22 66L10 60L2 70L-8 20Z" fill="#ff86c4"/>~p' +
																			evo9G(
																				'et-rot',
																				evo9Rep(12, function (n: number) {
																					return (
																						'<ellipse~orotate(' +
																						n * 30 +
																						')" cy="-27" rx="9.5" ry="12"~h' +
																						e +
																						'l)"~f~d.55"~c.8"/>'
																					);
																				})
																			) +
																			'~i22"~g/>~i17.5"~e stroke="#ff8fc8"~c1.4"/><path~oscale(1.9)" fill="#ff6fb8" d="M0-6Q.7-.7 6 0Q.7.7 0 6Q-.7.7-6 0Q-.7-.7 0-6Z"/>'
																	) +
																	evo9Spark(90, 38, 1.3, 0) +
																	evo9Spark(234, 48, 1.5, -1.2) +
																	evo9Spark(222, 96, 0.9, -2) +
																	evo9Spark(104, 92, 1, -2.6)))
															: ((f = evo9Dark(e)),
																(o =
																	evo9Rep(9, function (n: number) {
																		var u = 12 + n * 8.5;
																		return evo9At(
																			60 + n * 25,
																			114,
																			'~n-8" y="-' +
																				u +
																				'" width="16" height="' +
																				u +
																				'" rx="4"~g~m.08"/>' +
																				evo9G(
																					'et-bar',
																					'~n-8" y="-' +
																						u +
																						'" width="16" height="' +
																						u +
																						'" rx="4" style="fill:' +
																						(n > 6 ? a : c) +
																						'"~m' +
																						(0.35 + n * 0.08).toFixed(2) +
																						'"/>',
																					n * 0.12
																				)
																		);
																	}) +
																	evo9Spark(260, 24, 1.4, 0) +
																	(t[1] ? evo9Num(112, 62, t[1], 50) : '')));
	return (
		y &&
			((o +=
				'<defs>' +
				evo9Rad(
					e + 'h',
					[
						[0, '#fff', 0.75],
						[0.4, a, 0.35],
						[1, a, 0]
					],
					58
				) +
				'</defs>' +
				evo9At(80, 62, evo9G('et-pulse', '~i58"~h' + e + 'h)"/>')) +
				evo9Spark(40, 34, 1, 0) +
				evo9Spark(118, 92, 0.8, -1.3)),
			(d = evo9Img(i, t[1], 80, 60, 1, 'et-float'))),
		evo9Svg(
			'<svg viewBox="0 0 320 132" preserveAspectRatio="xMidYMid slice" focusable="false">' +
				f[0] +
				f[1] +
				o +
				'</svg>'
		) + d
	);
}

export function evo9Disc(t: string, i: string, e: any) {
	return (
		'<defs>' +
		evo9Rad(
			i + 'd',
			[
				[0, t, 0.75],
				[0.5, t, 0.3],
				[1, t, 0]
			],
			e * 1.9
		) +
		'</defs>' +
		evo9G('et-pulse', '~i' + e * 1.9 + '"~h' + i + 'd)"/>') +
		evo9G('et-wave', '~i' + e + '"~e stroke="' + t + '"~c1.5"/>') +
		evo9G('et-wave', '~i' + e + '"~e stroke="' + t + '"~c1.5"/>', -1.7) +
		'~i' +
		e +
		'" fill="' +
		t +
		'"/>~i' +
		(e - 0.7) +
		'"~e~f~d.55"~c1.4"/>'
	);
}

export function evo9Hp(t: any, i: string) {
	return (
		'~n98" y="' +
		t +
		'" width="124" height="12" rx="6" fill="#071028"~f~d.7"/><clipPath id="' +
		i +
		'q">~n101" y="' +
		(t + 3) +
		'" width="118" height="6" rx="3"/></clipPath><g clip-path="url(#' +
		i +
		'q)">' +
		evo9At(101, t + 3, evo9G('et-hp', '<rect width="118" height="6" fill="#ff7a6b"/>')) +
		'~p'
	);
}

export function evo9Svg(t: string) {
	var i = [
		' stroke-linecap="round"',
		' stroke-linejoin="round"',
		' stroke-width="',
		' stroke-opacity="',
		' fill="none"',
		' stroke="#fff"',
		' fill="#fff"',
		' fill="url(#',
		'<circle r="',
		'<ellipse rx="',
		'<path d="M',
		'<path fill="',
		' opacity="',
		'<rect x="',
		' transform="',
		'</g>'
	];
	return t.replace(/~[a-z]/g, function (e: string) {
		return i[e.charCodeAt(1) - 97];
	});
}
