import adapter from '@sveltejs/adapter-cloudflare';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';

const ART = ['https://cdn.jsdelivr.net', 'https://raw.githubusercontent.com'] as const;

export default defineConfig(({ mode }) => ({
	// test hooks and the software WebGL switch exist in development and test builds only
	define: { __HOOKS__: JSON.stringify(mode !== 'production') },
	worker: { format: 'es' },
	plugins: [
		sveltekit({
			compilerOptions: {
				runes: ({ filename }) => (filename.split(/[/\\]/).includes('node_modules') ? undefined : true)
			},
			adapter: adapter({ worker: false }),
			prerender: { entries: ['*', '/sitemap.xml', '/robots.txt'] },
			csp: {
				mode: 'hash',
				directives: {
					'default-src': ['self'],
					'script-src': ['self', 'wasm-unsafe-eval'],
					'worker-src': ['self', 'blob:'],
					'style-src-elem': ['self'],
					'style-src-attr': ['unsafe-inline'],
					'img-src': ['self', 'data:', 'blob:', ...ART],
					'media-src': ['self', ...ART],
					'connect-src': ['self', 'https://pokeapi.co', ...ART],
					'font-src': ['self'],
					'object-src': ['none'],
					'base-uri': ['self'],
					'form-action': ['self']
				}
			}
		})
	],
	test: { include: ['tests/unit/**/*.test.ts'], environment: 'node' }
}));
