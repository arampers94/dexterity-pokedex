<script lang="ts">
	import '#lib/engine/landing/landing.css';
	import { onMount } from 'svelte';
	import { visit } from '#lib/nav.ts';
	import Head from '#lib/components/Head.svelte';
	import { HOME } from '#lib/seo.ts';

	let top: HTMLElement;

	onMount(() => {
		let gone = false;
		let end = () => {};
		void (async () => {
			const [{ landing }, { guess }] = await Promise.all([
				import('#lib/engine/landing/scene.ts'),
				import('#lib/engine/landing/guess.ts'),
				import('#lib/components/pulse.ts'),
				import('#lib/api/fallback.ts')
			]);
			if (gone) return;
			const at = <T extends HTMLElement>(q: string) => top.querySelector<T>(q)!;
			const hero: any = landing(top);
			(guess as (root: HTMLElement, options: object) => void)(top, { hero });
			const pin = at('#pin');
			const onScroll = () => {
				// a phone slides the page up for its keyboard, and the field being typed in has to stay
				const typing = document.activeElement === at('#q');
				const v = typing ? 0 : Math.min(1, scrollY / (innerHeight * 0.85));
				pin.style.setProperty('--sc', v.toFixed(3));
				at('#ui').inert = at('#rail').inert = v > 0.33;
			};
			addEventListener('scroll', onScroll, { passive: true });
			onScroll();
			at('#q').addEventListener('focus', () => {
				at('#find').classList.remove('ask');
				hero.ready();
			});
			// the hidden link opens the form on screen, which its address alone cannot say
			at('#who').addEventListener('click', (e) => {
				const id = +(at('#who').dataset.i ?? 0);
				if (!id || e.ctrlKey || e.metaKey || e.shiftKey) return;
				e.preventDefault();
				visit(id);
			});
			end = () => {
				removeEventListener('scroll', onScroll);
				hero.destroy();
			};
		})();
		return () => {
			gone = true;
			end();
		};
	});
</script>

<Head meta={HOME} />
<svelte:head>
	<!-- the scene cannot draw without these two, and would only ask for them after its own code has arrived -->
	<link rel="preload" as="fetch" href="/v1/landing-simd.wasm" crossorigin="anonymous" />
	<link rel="preload" as="fetch" href="/v1/sky.json" crossorigin="anonymous" />
	<link
		rel="preload"
		as="image"
		type="image/webp"
		href="/v1/landscape-tall-0.webp"
		media="(max-aspect-ratio: 105/100)"
	/>
	<link
		rel="preload"
		as="image"
		type="image/webp"
		href="/v1/landscape-wide-0.webp"
		media="(min-aspect-ratio: 105/100)"
	/>
</svelte:head>

<section id="top" bind:this={top}>
	<div id="pin">
		<div id="fig"></div>
		<p id="hud" hidden></p>
		<h1 class="wm"><span>Dexterity</span></h1>
		<a class="by" href="https://pokeapi.co" target="_blank" rel="noopener">Pokédex powered by PokeAPI</a>
		<p id="say" class="sr" aria-live="polite"></p>
		<div id="ui">
			<form id="find" role="search">
				<input
					id="q"
					type="search"
					autocomplete="off"
					spellcheck="false"
					aria-label="Who’s that Pokémon? Guess, or search any name"
					placeholder="Who’s that Pokémon?"
				/><button aria-label="Go">
					<svg
						aria-hidden="true"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2.4"
						stroke-linecap="round"
					>
						<circle cx="10" cy="10" r="7"></circle><path d="M15.2 15.2l6 6"></path>
					</svg>
				</button>
				<div id="hits"></div>
			</form>
		</div>
		<a id="who" class="sr" href="/pokemon/lucario">Open this Pokémon</a>
		<div id="rail">
			<div id="cast" role="radiogroup" aria-label="Featured Pokémon"></div>
			<button id="hold" aria-label="Pause rotation" aria-pressed="false"></button><button
				id="skip"
				aria-label="Next Pokémon"
			>
				<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
					<path d="M5 5l9 7-9 7zM16 5h3v14h-3z" />
				</svg>
			</button>
		</div>
	</div>
</section>
