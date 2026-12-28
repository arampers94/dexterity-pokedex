<script lang="ts">
	import '#lib/styles/fonts.css';
	import '#lib/styles/tokens.css';
	import '#lib/styles/site.css';
	import sora from '@fontsource-variable/sora/files/sora-latin-wght-normal.woff2?url';
	import { afterNavigate, beforeNavigate, goto } from '$app/navigation';
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import Footer from '#lib/components/Footer.svelte';
	import Header from '#lib/components/Header.svelte';
	import { bindDialog } from '#lib/components/pad/dialog.ts';
	import { moved, setNavigator } from '#lib/nav.ts';
	import { resetGround } from '#lib/theme.ts';

	let { children } = $props();
	let dialog: HTMLDialogElement;

	// the class names the mockup put on <body>
	const KIND: Record<string, string> = { browse: 'home dex', search: 'home srch', pokemon: 'home deep' };
	const kind = $derived(KIND[page.route.id?.split('/')[1] ?? ''] ?? 'home');

	setNavigator((path, options) => void goto(path, options));
	beforeNavigate(({ to, shallow }) => {
		if (to && !shallow) moved.forEach((f) => f(to.url.pathname));
	});
	afterNavigate(({ from, to, shallow }) => {
		if (!shallow && from?.route.id?.startsWith('/pokemon') && !to?.route.id?.startsWith('/pokemon'))
			resetGround();
	});
	onMount(() => bindDialog(dialog));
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
