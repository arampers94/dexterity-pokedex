<script lang="ts">
	import '#lib/components/pokemon.css';
	import '#lib/components/pad/pad.css';
	import { onMount, untrack } from 'svelte';
	import { afterNavigate, beforeNavigate } from '$app/navigation';
	import { navigating, page } from '$app/state';
	import { basics } from '#lib/components/basics.ts';
	import Failed from '#lib/components/Failed.svelte';
	import Head from '#lib/components/Head.svelte';
	import { NEO, OWN } from '#lib/data/look.ts';
	import { arrival, arriving, awake, swapForm, visit } from '#lib/nav.ts';
	import { pokemonMeta } from '#lib/seo.ts';
	import { theme } from '#lib/theme.ts';

	type Running = { ready: Promise<void>; destroy: () => void };

	let { data } = $props();
	let root: HTMLElement;
	// drawn once: after this the engine owns everything inside `root`
	const first = untrack(() => basics(data.entry));
	// on a direct visit the name is already on screen, so it does not arrive a second time
	const calm = !awake.yet;

	let failed = $state(false);
	let make: ((...a: any[]) => Running) | undefined;
	/** On stage now, and on its way in. The old scene keeps living until the new one takes over. */
	let living: Running | null = null;
	let coming: Running | null = null;
	let shown = { id: 0, form: 0 };
	let near = true;

	function show(id: number, form: number) {
		if (coming !== living) coming?.destroy();
		failed = false;
		shown = { id, form };
		const entering = !living;
		// a scene that is being left keeps drawing, but no longer writes addresses or answers keys
		const mine = () => coming === next && living === next && !navigating.to;
		const next: Running = make!(root, form || id, {
			near,
			entering,
			taken: () => {
				living?.destroy();
				living = next;
				if (!entering) root.classList.remove('calm');
				queueMicrotask(arrival.done);
			},
			form: (f: number) => {
				if (!mine()) return;
				shown.form = f;
				swapForm(f);
			},
			go: (to: number) => mine() && visit(to)
		});
		coming = next;
		next.ready.catch((e: unknown) => {
			console.warn(e);
			if (coming !== next) return;
			next.destroy();
			// after leaving another Pokémon it is still on stage: put the right one there
			living?.destroy();
			coming = living = null;
			// eslint-disable-next-line svelte/no-dom-manipulating -- everything inside `root` is the engine's
			root.innerHTML = basics(data.entry);
			const [neon, soft, ground, , mid] = (OWN as any)[id] ?? (NEO as any)[data.entry.types[0]];
			theme(neon, soft, ground, mid ?? `color-mix(in srgb,${ground} 58%,${neon})`);
			scrollTo(0, 0);
			failed = true;
			arrival.done();
		});
	}
	/** Puts on stage what the address and its history entry say, unless it is there already. */
	function sync() {
		if (!make) return;
		const { id, slug } = data.entry;
		const named = arriving.slug === slug ? arriving.form : 0;
		arriving.form = 0;
		const form = named || page.state.form || 0;
		if (id !== shown.id || form !== shown.form) show(id, form);
		if (named) swapForm(named);
	}

	beforeNavigate(() => void (near = scrollY < innerHeight * 0.5));
	afterNavigate(sync);
	onMount(() => {
		let gone = false;
		void Promise.all([
			import('#lib/components/detail.ts'),
			import('#lib/components/pulse.ts'),
			import('#lib/api/fallback.ts')
		]).then(([m]) => {
			if (gone) return;
			make = m.detail as any;
			sync();
		});
		return () => {
			gone = true;
			coming?.destroy();
			living?.destroy();
		};
	});
</script>

<Head meta={pokemonMeta(data.entry)} />

<div class={{ calm }} bind:this={root}>
	<!-- eslint-disable-next-line svelte/no-at-html-tags -- our own names and markup -->
	{@html first}
</div>

{#if failed}<Failed name={data.entry.name} retry={() => show(shown.id, shown.form)} />{/if}
