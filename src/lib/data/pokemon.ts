import { cap, nice } from '#lib/util/text.ts';

export const SN = ['HP', 'Attack', 'Defense', 'Sp. Atk', 'Sp. Def', 'Speed'];

export const HX = [0, 1, 2, 5, 4, 3];

export const pow = (v: number) => ((({ 0.5: '½', 0.25: '¼' }) as any)[v] ?? v) + '×';

export const PCT = {
	s: [
		'#####$$&)/5;AJQZafjnquwyyz{{{||||||}}}}}}}}}}}}}}}}}',
		'####$%&(*-28=CINSY^bfknprvxz{||}}}}}}}}}}}}}}}}}}}}}',
		"####$$%'*06=BIPV\\aeimqstwxyz{{|||||||}}}}}}}}}}}}}}}",
		'####$%&*.5:AGNTY\\aehlprtuwyz|||}}}}}}}}}}}}}}}}}}}}}',
		'#####$%(+16=DKQW]chlpsvwxzz{|||}}}}}}}}}}}}}}}}}}}}}',
		"###$%').28=CHNTZ^bgkosvxyz{|||}}}}}}}}}}}}}}}}}}}}}}"
	],
	t: "#########$$$%%%&&&&''))**+,-./035789;<=>?@AABBCCDDEFHJJLMMNOOQRTUVXZ]`beghjkmopqqrrrruuwwxx{{{{{{{{{{{{{{||}}}}}}}}",
	a: [70, 78, 73, 70, 70, 67]
};

export const above = (i: number, v: number) =>
	Math.round((PCT.s[i].charCodeAt(Math.min(51, Math.round(v / 5))) - 35) / 0.9);

export const aboveT = (v: number) =>
	Math.round(
		(PCT.t.charCodeAt(Math.max(0, Math.min(PCT.t.length - 1, Math.round((v - 150) / 5)))) - 35) / 0.9
	);

export const SR = ['HP', 'Attack', 'Defense', 'Special Attack', 'Special Defense', 'Speed'];

export const EXP: Record<string, string[]> = {
	slow: ['Slow', '1,250,000'],
	medium: ['Medium fast', '1,000,000'],
	fast: ['Fast', '800,000'],
	'medium-slow': ['Medium slow', '1,059,860'],
	'slow-then-very-fast': ['Erratic', '600,000'],
	'fast-then-very-slow': ['Fluctuating', '1,640,000']
};

export const ERA = [
	['Red and Blue', 'red blue', 'i/red-blue'],
	['Yellow', 'yellow', 'i/yellow'],
	['Gold and Silver', 'gold silver', 'ii/gold'],
	['Crystal', 'crystal', 'ii/crystal'],
	['Ruby and Sapphire', 'ruby sapphire', 'iii/ruby-sapphire'],
	['Emerald', 'emerald', 'iii/emerald'],
	['FireRed and LeafGreen', 'firered leafgreen', 'iii/firered-leafgreen'],
	['Diamond and Pearl', 'diamond pearl', 'iv/diamond-pearl'],
	['Platinum', 'platinum', 'iv/platinum'],
	['HeartGold and SoulSilver', 'heartgold soulsilver', 'iv/heartgold-soulsilver'],
	['Black and White', 'black white', 'v/black-white'],
	['Black 2 and White 2', 'black-2 white-2', 'v/black-white'],
	['X and Y', 'x y', 'vi/x-y'],
	['Omega Ruby and Alpha Sapphire', 'omega-ruby alpha-sapphire', 'vi/omegaruby-alphasapphire'],
	['Sun and Moon', 'sun moon', 'vii/ultra-sun-ultra-moon'],
	['Ultra Sun and Ultra Moon', 'ultra-sun ultra-moon', 'vii/ultra-sun-ultra-moon'],
	['Let’s Go', 'lets-go-pikachu lets-go-eevee', ''],
	[
		'Sword and Shield',
		'sword shield the-isle-of-armor-sword the-isle-of-armor-shield the-crown-tundra-sword the-crown-tundra-shield',
		''
	],
	[
		'Brilliant Diamond and Shining Pearl',
		'brilliant-diamond shining-pearl',
		'viii/brilliant-diamond-shining-pearl'
	],
	['Legends: Arceus', 'legends-arceus', ''],
	['Scarlet and Violet', 'scarlet violet', 'ix/scarlet-violet'],
	['Legends: Z-A', 'legends-za', '']
].map(([n, v, p]) => ({ n, v: v.split(' '), p: p.split('/') }));

export const VX: Record<string, string> = {
	x: 'X',
	y: 'Y',
	firered: 'FireRed',
	leafgreen: 'LeafGreen',
	heartgold: 'HeartGold',
	soulsilver: 'SoulSilver',
	'lets-go-pikachu': 'Let’s Go, Pikachu!',
	'lets-go-eevee': 'Let’s Go, Eevee!',
	'legends-arceus': 'Legends: Arceus',
	'legends-za': 'Legends: Z-A',
	'the-isle-of-armor-sword': 'Isle of Armor',
	'the-isle-of-armor-shield': 'Isle of Armor',
	'the-crown-tundra-sword': 'Crown Tundra',
	'the-crown-tundra-shield': 'Crown Tundra'
};

export const VNAME = (v: string) => VX[v] || v.split('-').map(cap).join(' ');

export const VGN: Record<string, string> = {
	'red-blue': 'Red and Blue',
	yellow: 'Yellow',
	'gold-silver': 'Gold and Silver',
	crystal: 'Crystal',
	'ruby-sapphire': 'Ruby and Sapphire',
	emerald: 'Emerald',
	'firered-leafgreen': 'FireRed and LeafGreen',
	'diamond-pearl': 'Diamond and Pearl',
	platinum: 'Platinum',
	'heartgold-soulsilver': 'HeartGold and SoulSilver',
	'black-white': 'Black and White',
	'black-2-white-2': 'Black 2 and White 2',
	'x-y': 'X and Y',
	'omega-ruby-alpha-sapphire': 'Omega Ruby and Alpha Sapphire',
	'sun-moon': 'Sun and Moon',
	'ultra-sun-ultra-moon': 'Ultra Sun and Ultra Moon',
	'lets-go-pikachu-lets-go-eevee': 'Let’s Go',
	'sword-shield': 'Sword and Shield',
	'brilliant-diamond-shining-pearl': 'Brilliant Diamond and Shining Pearl',
	'legends-arceus': 'Legends: Arceus',
	'scarlet-violet': 'Scarlet and Violet',
	'legends-za': 'Legends: Z-A'
};

export const PLACE = (t: string) =>
	t
		.replace(/-area$/, '')
		.replace(
			/^(kanto|johto|hoenn|sinnoh|unova|kalos|alola|galar|paldea|hisui)-(?=(sea-)?route|victory|safari)/,
			''
		)
		.replace(/-(\d+f|b\d+f)$/, (_: any, f: string) => ', ' + f.toUpperCase())
		.split('-')
		.map((w: string, i: any) => (i && /^(of|the|towards|and|to|in|on)$/.test(w) ? w : cap(w)))
		.join(' ')
		.replace(/^(\w+) (City|Town) (?=\1 )/, '');

export const HOW: Record<string, string> = {
	walk: 'Walking',
	'old-rod': 'Old Rod',
	'good-rod': 'Good Rod',
	'super-rod': 'Super Rod',
	surf: 'Surfing',
	gift: 'Gift',
	'gift-egg': 'Gift egg',
	'only-one': 'One only',
	'rock-smash': 'Rock Smash',
	headbutt: 'Headbutt',
	'headbutt-low': 'Headbutt',
	'headbutt-normal': 'Headbutt',
	'headbutt-high': 'Headbutt',
	'dark-grass': 'Dark grass',
	'grass-spots': 'Rustling grass',
	overworld: 'Seen roaming',
	'npc-trade': 'Trade with a character'
};

export const HOW_ = (m: string) => HOW[m] || cap(nice(m));

export const BALL = [
	['poke-ball', 'Poké Ball', 1],
	['great-ball', 'Great Ball', 1.5],
	['ultra-ball', 'Ultra Ball', 2],
	['quick-ball', 'Quick Ball, first turn', 5],
	['dusk-ball', 'Dusk Ball, at night', 3],
	['master-ball', 'Master Ball', 0]
];
