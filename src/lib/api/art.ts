// pinned, so that new art cannot break the silhouettes or the sketch matching
export const PIN = 'sprites@d7b009d97244ac1454f6ef44ed808ad5b9f8edab';
export const CRIES = 'cries@b3a9044bb839b5e3152aaa536c7b463a0fcf0140';

export const CDN = 'https://cdn.jsdelivr.net/gh/PokeAPI/';

export const GH = 'https://raw.githubusercontent.com/PokeAPI/';

export const fast = (u: string) =>
	u && u.replace(GH + 'sprites/master/', CDN + PIN + '/').replace(GH + 'cries/main/', CDN + CRIES + '/');

export const slow = (u: string) =>
	u.replace(CDN + PIN, GH + PIN.replace('@', '/')).replace(CDN + CRIES, GH + CRIES.replace('@', '/'));

export const S = CDN + PIN + '/sprites/pokemon/';

export const art = (i: number | string) => S + 'other/official-artwork/' + i + '.png';
