/** The parts of PokeAPI's answers this site reads. */
export type Ref = { name: string; url: string };
export type Page = { count: number; results: Ref[] };
type Text = { language: Ref };

export type Pokemon = {
	id: number;
	name: string;
	height: number;
	weight: number;
	base_experience: number | null;
	species: Ref;
	types: { slot: number; type: Ref }[];
	stats: { base_stat: number; effort: number; stat: Ref }[];
	abilities: { ability: Ref; is_hidden: boolean; slot: number }[];
	moves: {
		move: Ref;
		version_group_details: { level_learned_at: number; move_learn_method: Ref; version_group: Ref }[];
	}[];
	cries: { latest: string | null; legacy: string | null };
	location_area_encounters: string;
	/** Added by the page: this entry is a Gigantamax form. */
	dyn?: boolean;
};
export type Species = {
	id: number;
	name: string;
	names: (Text & { name: string })[];
	genera: (Text & { genus: string })[];
	flavor_text_entries: (Text & { flavor_text: string; version: Ref })[];
	capture_rate: number;
	base_happiness: number | null;
	gender_rate: number;
	hatch_counter: number | null;
	growth_rate: Ref | null;
	egg_groups: Ref[];
	generation: Ref;
	is_legendary: boolean;
	is_mythical: boolean;
	evolution_chain: { url: string } | null;
	varieties: { is_default: boolean; pokemon: Ref }[];
};
export type TypeInfo = {
	damage_relations: Record<
		| 'double_damage_from'
		| 'half_damage_from'
		| 'no_damage_from'
		| 'double_damage_to'
		| 'half_damage_to'
		| 'no_damage_to',
		Ref[]
	>;
	pokemon: { slot: number; pokemon: Ref }[];
};
