// Cuts reference/src into ES modules. Usage: node scripts/port.mjs <reference dir> <out dir> [module prefix ...]
// Logic is copied, never rewritten: the only changes are the edits listed in port.config.mjs, and each must match exactly.
import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'acorn';
import { analyze } from 'eslint-scope';
import { format } from 'prettier';
import { OWNER, STATEMENTS, EDITS, HEAD, SKIP, PROVIDED } from './port.config.mjs';

const [ref, out, ...only] = process.argv.slice(2);
const PRETTY = { parser: 'babel', printWidth: 110, singleQuote: true };
const modules = new Map(); // file -> [{ code, names }]
const push = (file, item) => (modules.get(file) ?? modules.set(file, []).get(file)).push(item);
const problems = [];

for (const part of fs
	.readdirSync(path.join(ref, 'src'))
	.filter((f) => /^\d\d-.*\.js$/.test(f))
	.sort()) {
	const id = part.slice(0, 2);
	let src = await format(fs.readFileSync(path.join(ref, 'src', part), 'utf8'), PRETTY);
	for (const [from, to, times = 1] of EDITS[id] ?? []) {
		const hits = src.split(from).length - 1;
		if (hits !== times)
			problems.push(`${part}: expected ${times} of ${JSON.stringify(from.slice(0, 90))}, found ${hits}`);
		src = src.split(from).join(to);
	}
	const ast = parse(src, { ecmaVersion: 2025, sourceType: 'module', ranges: true });
	let loose = 0;
	for (const node of ast.body) {
		if (node.type === 'VariableDeclaration') {
			for (const d of node.declarations) {
				if (d.id.type !== 'Identifier') throw Error(`${part}: destructured top level declaration`);
				if (SKIP.has(d.id.name)) continue;
				const file = OWNER[d.id.name];
				if (!file) {
					problems.push(`${part}: no owner for ${d.id.name}`);
					continue;
				}
				push(file, { names: [d.id.name], code: `export ${node.kind} ${src.slice(...d.range)};` });
			}
		} else if (node.type === 'FunctionDeclaration') {
			if (SKIP.has(node.id.name)) continue;
			const file = OWNER[node.id.name];
			if (!file) {
				problems.push(`${part}: no owner for ${node.id.name}`);
				continue;
			}
			push(file, { names: [node.id.name], code: `export ${src.slice(...node.range)}` });
		} else {
			const key = `${id}#${loose++}`;
			const file = STATEMENTS[key];
			if (file === undefined)
				problems.push(`${part}: unassigned statement ${key}: ${src.slice(...node.range).slice(0, 90)}`);
			else if (file) push(file, { names: [], code: src.slice(...node.range) });
		}
	}
}

for (const [file, items] of modules) {
	if (only.length && !only.some((p) => file.startsWith(p))) continue;
	const body = items.map((i) => i.code).join('\n\n');
	const head = HEAD[file] ?? '';
	const scope = analyze(
		parse(head + '\n' + body, { ecmaVersion: 2025, sourceType: 'module', ranges: true }),
		{ ecmaVersion: 2025, sourceType: 'module' }
	);
	const free = new Map();
	for (const r of scope.globalScope.through)
		free.set(r.identifier.name, (free.get(r.identifier.name) ?? false) || r.isWrite());
	const wanted = new Map();
	for (const [name, written] of free) {
		const from = OWNER[name] ?? PROVIDED[name];
		if (!from || from === file) {
			if (SKIP.has(name)) problems.push(`${file}: still uses dropped name ${name}`);
			continue;
		}
		if (written) problems.push(`${file}: writes to ${name} from ${from}`);
		(wanted.get(from) ?? wanted.set(from, []).get(from)).push(name);
	}
	const imports = [...wanted]
		.sort()
		.map(([from, names]) => `import { ${names.sort().join(', ')} } from '#lib/${from}';`)
		.join('\n');
	const code = await format(`// @ts-nocheck\n${imports}\n${head}\n\n${body}\n`, {
		...PRETTY,
		parser: 'typescript'
	});
	const dest = path.join(out, file);
	fs.mkdirSync(path.dirname(dest), { recursive: true });
	fs.writeFileSync(dest, code);
	console.log(file.padEnd(38), String(code.split('\n').length).padStart(5), 'lines');
}
if (problems.length) {
	console.error('\n' + problems.join('\n'));
	process.exit(1);
}
