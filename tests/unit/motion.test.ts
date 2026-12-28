import fs from 'node:fs';
import { expect, test } from 'vitest';
import { glowVars, motion } from '../../src/lib/motion.ts';

const plain = (s: string) => s.replace(/\s+/g, '').replace(/\b0\./g, '.');
const tokens = plain(fs.readFileSync('src/lib/styles/tokens.css', 'utf8'));

test.each([...Object.entries(motion.css), ...Object.entries(glowVars())])(
	'%s is %s in tokens.css',
	(name, value) => expect(tokens).toContain(`${name}:${value};`)
);
test('curves are written in motion.ts and nowhere else', () => {
	const files = fs
		.readdirSync('src', { recursive: true, encoding: 'utf8' })
		.filter((f) => /\.(css|ts|svelte)$/.test(f));
	const own = files.filter(
		(f) =>
			!/(tokens\.css|motion\.ts)$/.test(f) && fs.readFileSync('src/' + f, 'utf8').includes('cubic-bezier(')
	);
	expect(own).toEqual([]);
});
