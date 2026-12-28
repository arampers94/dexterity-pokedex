<script lang="ts">
	import { page } from '$app/state';
	const here = $derived(page.route.id?.split('/')[1]);
</script>

<header>
	<a href="/" aria-label="Dexterity home">
		<svg class="lg" aria-hidden="true" viewBox="0 0 80.67 76.0">
			<circle cx="44" cy="38" r="38" /><path
				fill="currentColor"
				fill-rule="evenodd"
				d="M7.67 76Q3.17 76 1.31 73.78Q-0.55 71.57 0.23 67.14L10.51 8.86Q12.07 0 21.07 0H42.67C63.66 0 80.67 17.01 80.67 38C80.67 58.99 63.66 76 42.67 76ZM66.67 38C66.67 24.75 55.92 14 42.67 14C29.41 14 18.67 24.75 18.67 38C18.67 51.25 29.41 62 42.67 62C55.92 62 66.67 51.25 66.67 38Z"
			/><path
				class="lb"
				d="M61.17 32C61.17 38.08 56.24 43 50.17 43C44.09 43 39.17 38.08 39.17 32C39.17 25.92 44.09 21 50.17 21C56.24 21 61.17 25.92 61.17 32Z"
			/>
		</svg>
	</a>
	<a href="/browse" aria-current={here === 'browse' ? 'page' : undefined}>Browse</a>
	<a href="/search" aria-current={here === 'search' ? 'page' : undefined}>Search</a>
</header>
