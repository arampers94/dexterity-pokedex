<script lang="ts">
	import { SITE, type Meta } from '#lib/seo.ts';
	let { meta }: { meta: Meta } = $props();
</script>

<svelte:head>
	<title>{meta.title}</title>
	<meta name="description" content={meta.description} />
	<link rel="canonical" href={SITE + meta.path} />
	<meta property="og:type" content="website" />
	<meta property="og:site_name" content="Dexterity" />
	<meta property="og:title" content={meta.title} />
	<meta property="og:description" content={meta.description} />
	<meta property="og:url" content={SITE + meta.path} />
	<meta property="og:image" content={SITE + meta.share} />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta name="twitter:card" content="summary_large_image" />
</svelte:head>
