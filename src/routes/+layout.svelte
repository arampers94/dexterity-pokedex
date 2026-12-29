<!-- src/routes/+layout.svelte -->
<script lang="ts">
	import '#lib/styles/fonts.css';
	import '#lib/styles/tokens.css';
	import '#lib/styles/base.css';
	import sora from '@fontsource-variable/sora/files/sora-latin-wght-normal.woff2?url';
	import { afterNavigate, beforeNavigate, disableScrollHandling, goto, onNavigate } from '$app/navigation';
	import { navigating, page } from '$app/state';
	import type { Navigation, NavigationTarget } from '$app/navigation';
	import { onMount } from 'svelte';
	import Footer from '#lib/components/Footer.svelte';
	import Header from '#lib/components/Header.svelte';
	import { bindDialog } from '#lib/components/pad/dialog.ts';
	import { arrival, awake, moved, setNavigator } from '#lib/nav.ts';
	import { resetGround } from '#lib/theme.ts';
	import { soft } from '#lib/util/soft.ts';

	let { children } = $props();
	let dialog: HTMLDialogElement;

	// the class names the mockup put on <body>
	const KIND: Record<string, string> = { browse: 'home dex', search: 'home srch', pokemon: 'home deep' };
	const kind = $derived(KIND[page.route.id?.split('/')[1] ?? ''] ?? 'home');

	setNavigator((path, options) => void goto(path, options));
	// compared by path: going back to a page whose form changed also counts as shallow
	const leaves = (n: Navigation) => !!n.to && n.from?.url.pathname !== n.to.url.pathname;
	const onPokemon = (t: NavigationTarget | null) => !!t?.route.id?.startsWith('/pokemon');
	beforeNavigate((n) => {
		if (leaves(n)) moved.forEach((f) => f(n.to!.url.pathname));
	});
	afterNavigate(({ from, to }) => {
		if (onPokemon(from) && !onPokemon(to)) resetGround();
	});
	// Back pressed while a page was on its way in: SvelteKit 3.7 still draws the overtaken page, over the
	// one the address names. It says so afterwards, and then the right page goes back up.
	const overtaken = () => {
		if (!navigating.to && page.url.pathname !== location.pathname)
			void goto(location.pathname, { replace: true, reset: false });
	};
	onNavigate((n) => {
		n.complete.catch(overtaken);
		if (!leaves(n) || !onPokemon(n.to)) return;
		// the engine moves to the top itself, in the same frame as it draws the next Pokémon
		if (onPokemon(n.from)) return disableScrollHandling();
		if (!document.startViewTransition || soft() || matchMedia('(prefers-reduced-motion: reduce)').matches)
			return;
		const drawn = arrival.wait();
		return new Promise<void>((go) => {
			document.startViewTransition(async () => {
				go();
				await n.complete.then(
					() => drawn,
					() => {}
				);
			});
		});
	});
	onMount(() => {
		bindDialog(dialog);
		awake.yet = true;
	});
</script>

<svelte:head>
	<link rel="preload" href={sora} as="font" type="font/woff2" crossorigin="anonymous" />
</svelte:head>

<div class={kind}>
	<Header />
	<main>{@render children()}</main>
	<Footer />
	<dialog id="dlg" bind:this={dialog} aria-label="Pocket Pokédex"></dialog>
</div>
{#if import.meta.env.DEV}
	{#await import('#lib/components/Tuner.svelte') then { default: Tuner }}<Tuner />{/await}
{/if}
