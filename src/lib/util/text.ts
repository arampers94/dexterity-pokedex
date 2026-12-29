export const esc = (s: string) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');

export const nice = (s: string) => esc(s).replace(/-/g, ' ');

export const idOf = (u: string) => +u.match(/\/(\d+)\/$/)![1];

export const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : '');

export const en = (q: any) =>
	q?.names?.find((z: any) => z.language.name === 'en')?.name || cap(nice(q?.name || ''));
