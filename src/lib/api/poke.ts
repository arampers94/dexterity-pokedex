const mem = new Map<string, Promise<any>>();
export const get = <T = any>(u: string): Promise<T> => {
	const url = (u.startsWith('http') ? u : 'https://pokeapi.co/api/v2/' + u).replace(/\/$/, '');
	const had = mem.get(url);
	if (had) return had;
	const p = fetch(url).then((r) => {
		if (!r.ok) throw Error(String(r.status));
		return r.json();
	});
	mem.set(url, p);
	p.catch(() => mem.delete(url));
	return p;
};
