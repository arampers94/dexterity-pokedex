<script lang="ts">
	import { page } from '$app/state';
	const name = $derived(page.route.id?.startsWith('/pokemon') ? page.params.slug : '');
</script>

<svelte:head><title>Not found | Dexterity</title><meta name="robots" content="noindex" /></svelte:head>

<div class="no lost">
	<h1>
		{page.status !== 404
			? 'This page did not load.'
			: name
				? `No Pokémon matches “${name}”.`
				: 'There is no page at this address.'}
	</h1>
	<a href="/browse">Browse all 1,025</a>
</div>

<style>
	.lost {
		position: fixed;
	}
	h1 {
		margin: 0 0 var(--s3);
		font: inherit;
	}
	a {
		display: inline-grid;
		place-items: center;
		min-height: 54px;
		padding: 0 30px;
		border-radius: 99px;
		background: var(--neon-soft);
		color: var(--void);
		font: 400 var(--t-body) / 1 var(--font);
		text-decoration: none;
	}
</style>
