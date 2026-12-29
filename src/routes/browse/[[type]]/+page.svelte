<script lang="ts">
	import '#lib/components/browse.css';
	import { onMount, untrack } from 'svelte';
	import Failed from '#lib/components/Failed.svelte';
	import Head from '#lib/components/Head.svelte';
	import { browseMeta } from '#lib/seo.ts';

	let { data } = $props();
	let root: HTMLElement;
	let make = $state.raw<any>(null);
	let failed = $state(false);
	let now: { ready: Promise<void>; destroy: () => void } | null = null;

	function show(type: string) {
		now?.destroy();
		failed = false;
		root.dataset.type = type;
		const next = (now = make(root, type));
		next!.ready.catch((e: unknown) => {
			console.warn(e);
			if (now === next) failed = true;
		});
	}
	onMount(() => {
		let gone = false;
		void Promise.all([
			import('#lib/components/browse.ts'),
			import('#lib/components/pulse.ts'),
			import('#lib/api/fallback.ts')
		]).then(([m]) => {
			if (!gone) make = m.browse;
		});
		return () => {
			gone = true;
			now?.destroy();
		};
	});
	// a filter pressed on the page has already set data-type, so only outside changes rebuild it
	$effect(() => {
		const { type } = data;
		if (make && (!now || root.dataset.type !== type)) untrack(() => show(type));
	});
</script>

<Head meta={browseMeta(data.type)} />
<div bind:this={root}><h1 class="sr">Browse Pokémon</h1></div>
{#if failed}<Failed name="the roster" retry={() => show(data.type)} />{/if}
