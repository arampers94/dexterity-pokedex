import fs from 'node:fs';

const { url } = JSON.parse(fs.readFileSync('site.json', 'utf8'));
if (!/^https:\/\/[^/]+$/.test(url)) {
	console.error(
		'Set "url" in site.json to the public address first, for example https://dexterity.<account>.workers.dev'
	);
	process.exit(1);
}
