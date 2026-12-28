// @ts-nocheck

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt() + ';');

export const nice = (s) => esc(s).replace(/-/g, ' ');

export const idOf = (u) => +u.match(/\/(\d+)\/$/)[1];

export const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : '');

export const en = (q) => q?.names?.find((z) => z.language.name === 'en')?.name || cap(nice(q?.name || ''));
