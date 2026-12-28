// @ts-nocheck

export let padDB;

export const padStore = () => {
	if (!padDB) {
		try {
			padDB = JSON.parse(localStorage.getItem('dexterity.pad'));
		} catch {}
		const d = padDB && typeof padDB === 'object' ? padDB : {};
		padDB = {
			v: 1,
			app: ['catch', 'versus', 'team'].includes(d.app) ? d.app : 'catch',
			got: Array.isArray(d.got) ? d.got.filter((q) => q && q[0] > 0 && q[0] < 1026) : [],
			team: Array.isArray(d.team) ? d.team.filter((q) => q > 0).slice(0, 6) : []
		};
	}
	return padDB;
};

export const padSave = () => {
	try {
		localStorage.setItem('dexterity.pad', JSON.stringify(padDB));
	} catch {}
};

export const padHas = (i) => padStore().got.find((q) => q[0] === i);
