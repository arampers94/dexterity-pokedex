import js from '@eslint/js';
import svelte from 'eslint-plugin-svelte';
import globals from 'globals';
import ts from 'typescript-eslint';

export default ts.config(
	{
		ignores: [
			'reference/',
			'docs/',
			'_to_delete/',
			'.svelte-kit/',
			'.cloudflare/',
			'.compare/',
			'.art-cache/',
			'static/',
			'test-results/',
			'playwright-report/'
		]
	},
	js.configs.recommended,
	ts.configs.recommended,
	svelte.configs.recommended,
	{ languageOptions: { globals: { ...globals.browser, ...globals.node } } },
	{ files: ['**/*.svelte'], languageOptions: { parserOptions: { parser: ts.parser } } },
	{
		rules: {
			// TypeScript already reports unknown names
			'no-undef': 'off',
			'@typescript-eslint/no-explicit-any': 'off',
			'svelte/no-navigation-without-resolve': 'off'
		}
	},
	{
		// ported engines keep the mockup's dense style until phase 6
		files: [
			'src/lib/engine/**',
			'src/lib/components/**/*.ts',
			'src/lib/data/**',
			'src/lib/util/**',
			'src/lib/api/art.ts',
			'src/lib/api/fallback.ts',
			'scripts/**'
		],
		rules: {
			'@typescript-eslint/ban-ts-comment': 'off',
			'@typescript-eslint/no-unused-expressions': 'off',
			'@typescript-eslint/no-unused-vars': 'off',
			'no-empty': 'off',
			'no-cond-assign': 'off',
			'no-misleading-character-class': 'off',
			'no-sparse-arrays': 'off',
			'no-useless-assignment': 'off',
			'prefer-const': 'off',
			'no-var': 'off'
		}
	}
);
