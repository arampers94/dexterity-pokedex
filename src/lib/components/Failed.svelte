<script lang="ts">
	let { name, retry }: { name: string; retry: () => void } = $props();
</script>

<p role="status">The live data for {name} did not load. <button onclick={retry}>Try again</button></p>

<style>
	p {
		position: fixed;
		z-index: 18;
		left: 50%;
		bottom: var(--s3);
		translate: -50% 0;
		display: flex;
		align-items: center;
		gap: var(--s2);
		width: max-content;
		max-width: calc(100vw - 32px);
		margin: 0;
		padding: 8px 8px 8px 24px;
		border-radius: 99px;
		background: var(--glass);
		color: var(--text);
		font: 400 var(--t-body) / 1.3 var(--font);
	}
	button {
		min-height: 44px;
		padding: 0 22px;
		border-radius: 99px;
		background: var(--neon-soft);
		color: var(--void);
		white-space: nowrap;
	}
</style>
