<script lang="ts">
	import { createDialKit, DialRoot } from 'dialkit/svelte';
	import { glowVars, motion } from '#lib/motion.ts';

	// development only: move a dial and the next motion uses it
	const groups = [
		'glow',
		'press',
		'landing',
		'stage',
		'types',
		'stats',
		'arena',
		'search',
		'dock',
		'pad'
	] as const;
	const curves = Object.keys(motion.css).filter((k) => k.startsWith('--ease')) as (keyof typeof motion.css)[];
	const slider = (v: number): [number, number, number] => [v, 0, Math.max(1, v * 3)];
	const dials: any = createDialKit('Motion', {
		...Object.fromEntries(
			groups.map((g) => [
				g,
				Object.fromEntries(Object.entries(motion[g]).map(([k, v]) => [k, slider(v as number)]))
			])
		),
		curves: Object.fromEntries(curves.map((k) => [k.slice(2), motion.css[k]]))
	});
	$effect(() => {
		for (const g of groups) Object.assign(motion[g], dials[g]);
		for (const k of curves) motion.css[k] = dials.curves[k.slice(2)];
		for (const [k, v] of Object.entries({ ...motion.css, ...glowVars() }))
			document.documentElement.style.setProperty(k, v);
	});
</script>

<DialRoot />
