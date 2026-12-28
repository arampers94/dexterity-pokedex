<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import Failed from '#lib/components/Failed.svelte';
	import Head from '#lib/components/Head.svelte';
	import { SEARCH } from '#lib/seo.ts';

	let { data } = $props();
	let root: HTMLElement;
	let make = $state.raw<any>(null);
	let end: (() => void) | null = null;
	let failed = $state(false);

	function start(mode: string) {
		end?.();
		failed = false;
		const stop: () => void = (end = make(root, mode, () => {
			if (end === stop) failed = true;
		}));
	}

	onMount(() => {
		let gone = false;
		void Promise.all([
			import('#lib/engine/field/search.ts'),
			import('#lib/components/pulse.ts'),
			import('#lib/api/fallback.ts')
		]).then(([m]) => {
			if (!gone) make = m.search;
		});
		return () => {
			gone = true;
			end?.();
		};
	});
	// the engine writes its own mode on #sx before it changes the address
	$effect(() => {
		const { mode } = data;
		if (!make || (end && root.querySelector<HTMLElement>('#sx')?.dataset.mode === mode)) return;
		untrack(() => start(mode));
	});
</script>

<Head meta={SEARCH[data.mode]} />
<div bind:this={root}><h1 class="sr">Search all 1,025 Pokémon</h1></div>
{#if failed}<Failed name="Search" retry={() => start(data.mode)} />{/if}
