/** What the pad remembers: the open app, caught Pokémon as [number, ball, shiny], and a team of six. */
export type PadStore = { v: 1; app: string; got: number[][]; team: number[] };
export let padDB: PadStore;

export const padStore = (): PadStore => {
	if (!padDB) {
		try {
			padDB = JSON.parse(localStorage.getItem('dexterity.pad')!);
		} catch {}
		const d: any = padDB && typeof padDB === 'object' ? padDB : {};
		padDB = {
			v: 1,
			app: ['catch', 'versus', 'team'].includes(d.app) ? d.app : 'catch',
			got: Array.isArray(d.got) ? d.got.filter((q: number[]) => q && q[0] > 0 && q[0] < 1026) : [],
			team: Array.isArray(d.team) ? d.team.filter((q: number) => q > 0).slice(0, 6) : []
		};
	}
	return padDB;
};

export const padSave = () => {
	try {
		localStorage.setItem('dexterity.pad', JSON.stringify(padDB));
	} catch {}
};

export const padHas = (i: number) => padStore().got.find((q: any[]) => q[0] === i);
