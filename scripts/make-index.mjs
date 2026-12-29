import fs from 'node:fs';

const CSV = 'https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/';
const table = async (name) => {
	const r = await fetch(CSV + name + '.csv');
	if (!r.ok) throw Error(`${name}: ${r.status}`);
	const [head, ...rows] = (await r.text()).trim().split(/\r?\n/);
	const keys = head.split(',');
	return rows.map((row) => {
		// only the last columns can hold quoted commas, and none of the ones used here do
		const cells = row
			.match(/("([^"]|"")*"|[^,]*)(,|$)/g)
			.map((c) => c.replace(/,$/, '').replace(/^"|"$/g, ''));
		return Object.fromEntries(keys.map((k, i) => [k, cells[i]]));
	});
};
const [pokemon, species, names, types, typeNames] = await Promise.all(
	['pokemon', 'pokemon_species', 'pokemon_species_names', 'pokemon_types', 'types'].map(table)
);
const english = new Map(
	names.filter((n) => n.local_language_id === '9').map((n) => [+n.pokemon_species_id, n.name])
);
const typeName = new Map(typeNames.map((t) => [t.id, t.identifier]));
const index = species
	.filter((s) => +s.id <= 1025)
	.sort((a, b) => a.id - b.id)
	.map((s) => {
		const p = pokemon.find((q) => q.species_id === s.id && q.is_default === '1');
		return {
			id: +s.id,
			slug: s.identifier,
			name: english.get(+s.id),
			types: types
				.filter((t) => t.pokemon_id === p.id)
				.sort((a, b) => a.slot - b.slot)
				.map((t) => typeName.get(t.type_id)),
			height: +p.height / 10
		};
	});
fs.writeFileSync(
	'src/lib/data/index.json',
	'[\n' + index.map((p) => '\t' + JSON.stringify(p)).join(',\n') + '\n]\n'
);
fs.writeFileSync(
	'src/lib/data/slugs.ts',
	`/** Species names in number order. Written by scripts/make-index.mjs. */\nexport const SLUGS: string[] =\n\t'${index.map((p) => p.slug).join(' ')}'.split(\n\t\t' '\n\t);\n`
);
const order = [...new Set(index.flatMap((p) => p.types))].sort();
const code = (t) => (t ? order.indexOf(t).toString(36) : '-');
fs.writeFileSync(
	'src/lib/data/types.ts',
	`const ORDER = '${order.join(' ')}'.split(' ');
const CODES =
	'${index.map((p) => code(p.types[0]) + code(p.types[1])).join('')}';
/** Both types of every species, in number order. Written by scripts/make-index.mjs. */
export const TYPES: string[][] = CODES.match(/../g)!.map((pair) =>
	[...pair].filter((c) => c !== '-').map((c) => ORDER[parseInt(c, 36)])
);
`
);
console.log(index.length, 'species');
