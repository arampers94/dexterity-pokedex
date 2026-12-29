type Words = Record<string, (index: number) => boolean>;

const bare = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f’'.]/g, '');

/** A name the way people type it: "Mr. Mime" is mr-mime, "Nidoran♀" is nidoran-f. */
export const slugify = (name: string) =>
	bare(name.toLowerCase()).replace(/:/g, '').replace(/♀/, '-f').replace(/♂/, '-m').replace(/ /g, '-');

/** How many slips apart two spellings are. Swapped letters count once, and `b` may go on after `a` ends. */
export function near(a: string, b: string): number {
	let last = Array.from({ length: b.length + 1 }, (_, i) => i);
	let before: number[] = [];
	for (let i = 1; i <= a.length; i++) {
		const row = [i];
		for (let j = 1; j <= b.length; j++) {
			row[j] = Math.min(last[j] + 1, row[j - 1] + 1, last[j - 1] + (a[i - 1] !== b[j - 1] ? 1 : 0));
			if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
				row[j] = Math.min(row[j], before[j - 2] + 1);
		}
		before = last;
		last = row;
	}
	let best = 9;
	for (let j = Math.max(1, a.length - 1); j <= Math.min(b.length, a.length + 1); j++)
		best = Math.min(best, last[j] + (j < b.length && j < a.length ? 0.2 : 0));
	return Math.min(best, last[b.length]);
}

/**
 * Finds species by number, name, type, region or color, best first. Returns null for an empty question.
 * Until the names are known (`slugs` is null) only numbers are answered.
 */
export function matcher(slugs: string[] | null, words: Words) {
	const all = Array.from({ length: slugs?.length ?? 1025 }, (_, i) => i);
	return (question: string): number[] | null => {
		const v = bare(question.toLowerCase().trim());
		if (!v) return null;
		if (/^#?\d+$/.test(v)) {
			const digits = String(+v.replace('#', ''));
			return all.filter((i) => String(i + 1).startsWith(digits));
		}
		if (!slugs) return [];
		const slug = v.replace(/[ :]+/g, '-');
		const parts = v.split(/\s+/);
		const hits: [rank: number, index: number][] = [];
		slugs.forEach((m, i) => {
			const rank =
				m === slug ? 0 : m.startsWith(slug) ? 1 : m.includes('-' + slug) ? 2 : m.includes(slug) ? 3 : 9;
			if (rank < 9) hits.push([rank, i]);
		});
		const ranked = (list: typeof hits) => list.sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((h) => h[1]);
		if (hits.length && !words[v]) return ranked(hits);
		if (parts.every((t) => words[t] || slugs.some((m) => m.includes(t))) && parts.some((t) => words[t]))
			return all.filter((i) => parts.every((t) => (words[t] ? words[t](i) : slugs[i].includes(t))));
		const started = Object.keys(words).filter((w) => v.length > 2 && w.startsWith(v));
		if (started.length) return all.filter((i) => started.some((w) => words[w](i)));
		const limit = slug.length < 4 ? 0 : slug.length < 7 ? 1.3 : 2.3;
		return ranked(
			all.map((i): [number, number] => [near(slug, slugs[i]), i]).filter((a) => a[0] <= limit)
		).slice(0, 8);
	};
}
