# Dexterity Site Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the approved single-file mockup into a prerendered SvelteKit 3 site that looks and moves the same, on every current browser and on machines without a graphics card.

**Architecture:** A script (`scripts/port.mjs`) cuts `reference/src` into ES modules and generates their imports, so the approved code arrives unchanged apart from a listed, counted set of edits. SvelteKit owns routes, head tags, prerendered HTML and navigation. Each engine is plain TypeScript, created in `onMount` through a dynamic import, and returns `destroy`. Everything is static files on Cloudflare; the browser reads PokeAPI live through one cached client.

**Tech Stack:** Node 24, SvelteKit 3.7, Svelte 5 (runes), Vite 8.4, TypeScript 6 strict, `@sveltejs/adapter-cloudflare` 10.1, Vitest 5, Playwright 1.66, axe 4.14, plain CSS.

**Rules that bind every task** (from `CLAUDE.md` and `HANDOFF.md`): the mockup wins on look and motion. Never edit `reference/`. Leave `../react-pokedex` alone. Port first, match, commit, and only then refactor, never both in one commit. No Pokémon art in the repo outside `reference/`. No em dashes and no "it's not X, it's Y" in anything written. Never deploy, publish or push without Amar's yes. End commit messages with the `Co-Authored-By` line the session gives.

---

## What was proven before this plan was written

A throwaway build in a temp folder ran the landing page from this plan in Chromium, Firefox and WebKit, at 1440 × 810 and 390 × 844, under the strict security policy. It matched the mockup side by side.

| Fact | Evidence |
|---|---|
| The port script runs with every edit matching its expected count | `node scripts/port.mjs` exits 0, 32 modules |
| Only `stop` and `run` were written across parts | Scope analysis of all 13 parts |
| 1,025 Pokémon pages prerender in about 7 seconds | `vite build` |
| `adapter({ worker: false })` writes `404.html` itself, into `.cloudflare/output/v1/workers/default/assets` | Build output |
| `_headers` belongs in the project root. The adapter throws if it is in `static/` | Adapter source |
| `cloudflare.config.ts` with `defineConfig` from `cf/config` sets the Worker name | `worker.config.json` |
| `handle` runs while prerendering, so each page can carry its own colors in `<html style>` | Built HTML |
| `/pokemon/6` returns the 404 page, whose client router then runs `load` | `vite preview` |
| The `Handle` type is in `@sveltejs/kit/hooks`, not `@sveltejs/kit` | `svelte-check` |
| A header link to a route that does not exist fails the build | Prerender error |
| Request counts of the mockup: landing 1, Pokémon 30, Search 19, Browse 20 | Playwright |

## Decisions taken here

1. **`/browse/[[type]]` and `/search/[[mode]]` are single routes with an optional part.** Both addresses in the handoff exist, and changing a filter or a mode does not rebuild the page.
2. **Mega, Dynamax and shiny never change the address.** The form id is kept in the history entry (`page.state.form`), so Back returns to the same form, as the mockup's address did.
3. **Three `@font-face` blocks point at one Sora file, at weights 300, 400 and 600.** Those are the weights the mockup loads. With a plain variable face, the mockup's 500 and 700 rules would render heavier than approved.
4. **Links are preloaded as code, never as data.** Preloading data on hover would call PokeAPI for every tile the pointer crosses.
5. **Page sections stay plain TypeScript modules** in `src/lib/components/`, not Svelte rewrites of approved markup. Header, footer, page shells and the error page are Svelte.
6. **Landscapes, WebAssembly and sketch data live in `static/v1/`** with a one year cache. A changed file goes in `static/v2/`.
7. **Recorded API answers are committed for tests; recorded art is not.** Tests draw plain stand-in pictures, and local comparisons use a git-ignored art cache.

## File map

```
_headers                               security and cache headers
cloudflare.config.ts                   Worker name and date
vite.config.ts                         Kit options, adapter, CSP, test config
scripts/port.mjs, port.config.mjs      the port (deleted in phase 6)
scripts/make-index.mjs                 writes src/lib/data/index.json and slugs.ts
scripts/make-share.mjs                 sharing images
scripts/compare.mjs                    mockup against site, side by side
scripts/perf.mjs                       frame rates, weights, leaks
src/app.html, src/app.d.ts, src/hooks.server.ts
src/lib/nav.ts theme.ts hooks.ts files.ts motion.ts seo.ts
src/lib/api/art.ts poke.ts fallback.ts
src/lib/data/index.json slugs.ts dx.ts look.ts names.ts pokemon.ts draw-demo.json
src/lib/util/dom.ts text.ts
src/lib/engine/shared/                 bake, job, flames, half, shape, color, workers
src/lib/engine/landing/                cast, scene, guess
src/lib/engine/stage/                  air, figure, stage
src/lib/engine/field/                  atlas, search, match-name, sketcher, eye, eye.worker
src/lib/components/                    Header, Footer, Failed, Tuner (Svelte)
                                       plate, type-row, pulse, browse, detail, evolution, pad/ (TypeScript)
src/lib/styles/                        tokens, fonts, site (split per page in phase 6)
src/routes/+layout.svelte, +layout.ts, +error.svelte, +page.svelte
src/routes/browse/[[type]]/            +page.ts, +page.svelte
src/routes/search/[[mode]]/            +page.ts, +page.svelte
src/routes/pokemon/[slug]/             +page.ts, +page.svelte
src/routes/sitemap.xml/+server.ts
tests/unit/                            Vitest
tests/e2e/                             Playwright, replay.ts, recordings/
```

---

# Phase 0: Setup

### Task 1: Repository and toolchain

**Files:** Create everything listed in the steps, in the project root.

- [ ] **Step 1: Start the repository and commit the brief untouched**

```bash
git init -b main
cat > .gitignore <<'EOF'
node_modules
.cloudflare
.wrangler
.svelte-kit
.compare
.art-cache
_to_delete
static/share
docs/shots
test-results
playwright-report
.env
.env.*
vite.config.ts.timestamp-*
.DS_Store
Thumbs.db
EOF
cat > .gitattributes <<'EOF'
* text=auto eol=lf
reference/** -text
*.wasm binary
*.webp binary
*.woff2 binary
*.gz binary
EOF
git add .gitignore .gitattributes CLAUDE.md HANDOFF.md reference docs
git commit -m "chore: design handoff, reference and implementation plan"
```

Expected: one commit. `git status --short` prints nothing (`_to_delete` is ignored, and stays on disk).

- [ ] **Step 2: Scaffold next door and move it in**

```bash
T=$(mktemp -d) && (cd "$T" && npx --yes sv create app --template minimal --types ts --no-add-ons --no-install)
cp -r "$T"/app/src "$T"/app/static "$T"/app/tsconfig.json "$T"/app/package.json "$T"/app/.npmrc .
rm -r src/lib/assets static/robots.txt
```

- [ ] **Step 3: Write `package.json`**

```json
{
	"name": "dexterity",
	"version": "0.1.0",
	"private": true,
	"type": "module",
	"engines": { "node": ">=22.19" },
	"imports": { "#lib": "./src/lib/index.ts", "#lib/*": "./src/lib/*" },
	"scripts": {
		"dev": "vite dev",
		"build": "vite build",
		"build:test": "vite build --mode test",
		"preview": "vite preview",
		"prepare": "svelte-kit sync || echo ''",
		"check": "svelte-kit sync && svelte-check --tsconfig ./tsconfig.json --fail-on-warnings",
		"lint": "prettier --check . && eslint .",
		"format": "prettier --write .",
		"test": "vitest run && playwright test",
		"test:unit": "vitest run",
		"test:e2e": "playwright test",
		"compare": "node scripts/compare.mjs",
		"perf": "node scripts/perf.mjs"
	}
}
```

- [ ] **Step 4: Install**

```bash
npm i -D @sveltejs/kit@^3.7 svelte@^5.63 vite@^8.4 @sveltejs/vite-plugin-svelte@^7.4 typescript@~6.0 svelte-check@^4.7 \
  @sveltejs/adapter-cloudflare@^10.1 wrangler@^4.177 cf@^1.4 @fontsource-variable/sora@^6.0 \
  vitest@^5.1 @playwright/test@^1.66 @axe-core/playwright@^4.14 pixelmatch pngjs @types/node@^24 \
  prettier@^3.10 prettier-plugin-svelte@^4.2 eslint@^10 @eslint/js@^10 eslint-plugin-svelte@^3.24 typescript-eslint@^8.78 globals \
  acorn eslint-scope dialkit@^3
npx playwright install chromium firefox webkit
```

Expected: `found 0 vulnerabilities`.

- [ ] **Step 5: Write `vite.config.ts`**

```ts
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
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			adapter: adapter({ worker: false }),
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
```

- [ ] **Step 6: Write `cloudflare.config.ts`, `_headers`, `tsconfig.json`**

```ts
// cloudflare.config.ts
import { defineConfig } from 'cf/config';

export default defineConfig({
	worker: { name: 'dexterity', compatibilityDate: '2026-12-01' }
});
```

```
/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  Cross-Origin-Opener-Policy: same-origin

/v1/*
  Cache-Control: public, max-age=31536000, immutable
```

```json
{
	"extends": "$app/tsconfig",
	"compilerOptions": { "strict": true, "allowImportingTsExtensions": true, "noEmit": true },
	"include": ["src", "tests", "vite.config.ts", "cloudflare.config.ts", "playwright.config.ts"]
}
```

- [ ] **Step 7: Write the lint and format config**

```js
// eslint.config.js
import js from '@eslint/js';
import svelte from 'eslint-plugin-svelte';
import globals from 'globals';
import ts from 'typescript-eslint';

export default ts.config(
	{
		ignores: ['reference/', 'docs/', '_to_delete/', '.svelte-kit/', '.cloudflare/', '.compare/', '.art-cache/', 'static/', 'test-results/', 'playwright-report/']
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
		files: ['src/lib/engine/**', 'src/lib/components/**/*.ts', 'src/lib/data/**', 'src/lib/util/**', 'src/lib/api/art.ts', 'src/lib/api/fallback.ts', 'scripts/**'],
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
```

```json
// .prettierrc (without this line)
{
	"useTabs": true,
	"singleQuote": true,
	"trailingComma": "none",
	"printWidth": 110,
	"plugins": ["prettier-plugin-svelte"],
	"overrides": [{ "files": "*.svelte", "options": { "parser": "svelte" } }]
}
```

`.prettierignore` holds: `reference`, `docs`, `_to_delete`, `.svelte-kit`, `.cloudflare`, `.compare`, `.art-cache`, `static`, `package-lock.json`, `tests/e2e/recordings`, `src/lib/styles/site.css`, `CLAUDE.md`, `HANDOFF.md`, one per line.

- [ ] **Step 8: Add the Svelte docs server for later sessions**

Create `.mcp.json`:

```json
{ "mcpServers": { "svelte": { "type": "stdio", "command": "npx", "args": ["-y", "@sveltejs/mcp"] } } }
```

- [ ] **Step 9: Commit**

```bash
npx prettier --write . && git add -A && git commit -m "chore: SvelteKit 3, Cloudflare static output, lint and format"
```

### Task 2: Tokens, fonts, shell and empty routes

**Files:** Create `src/app.html`, `src/app.d.ts`, `src/lib/index.ts`, `src/lib/styles/{tokens,fonts,site}.css`, `src/lib/{nav,theme,hooks,files}.ts`, `src/lib/data/slugs.ts`, `src/lib/components/{Header,Footer}.svelte`, `src/lib/components/pad/dialog.ts`, `src/routes/**`.

- [ ] **Step 1: `src/app.html`** (`%theme%` is filled by `handle` in Task 11)

```html
<!doctype html>
<html lang="en" style="background:#03060f%theme%">
	<head>
		<meta charset="utf-8" />
		<meta name="viewport" content="width=device-width, initial-scale=1" />
		<meta name="theme-color" content="#03060f" />
		<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
		<link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin="anonymous" />
		%sveltekit.head%
	</head>
	<body data-sveltekit-preload-code="hover" data-sveltekit-preload-data="false">
		<div style="display: contents">%sveltekit.body%</div>
	</body>
</html>
```

```ts
// src/app.d.ts
declare global {
	const __HOOKS__: boolean;
	namespace App {
		interface PageState {
			/** Which form of the Pokémon is on stage: an id from PokeAPI. */
			form?: number;
		}
	}
}
export {};
```

- [ ] **Step 2: Styles.** Copy `reference/src/styles.css` to `src/lib/styles/site.css`. Move its first 11 lines (from `/* ---------- design tokens` through the `:root{…}` block that ends with `transition:--neon…`) into `src/lib/styles/tokens.css`. Then make these edits in `site.css`, which retire the leftovers named in MAP.md:

```bash
node -e '
const fs=require("fs"),p="src/lib/styles/site.css";let s=fs.readFileSync(p,"utf8");
const r=(a,b)=>{if(s.split(a).length!==2)throw Error("expected once: "+a);s=s.replace(a,()=>b)};
r(":root{--bg:#1450d2;--deep:#0a2a7c;--sun:#8be6ff;--ink:#fff;--d:\u0027Sora\u0027,system-ui,sans-serif}\n","");
r("color:var(--ink);background:var(--bg);overflow-x:clip","color:var(--text);background:var(--void);overflow-x:clip");
r("h1,h2,h3{font-family:var(--d)","h1,h2,h3{font-family:var(--font)");
r("font:400 var(--t-body)/1 var(--font);color:var(--ink)}","font:400 var(--t-body)/1 var(--font);color:var(--text)}");
r("background:var(--deep);color:var(--ink)}","background:var(--void);color:var(--text)}");
fs.writeFileSync(p,s)'
grep -c "var(--ink)\|var(--deep)\|var(--bg)\|var(--sun)" src/lib/styles/site.css
```

Expected: `0`. The `--d` used by `.ti` is a per-tile color and stays.

```css
/* src/lib/styles/fonts.css: the three weights the design was approved with, cut from one variable file */
@font-face {
	font-family: Sora;
	font-weight: 300;
	font-display: swap;
	src: url('@fontsource-variable/sora/files/sora-latin-wght-normal.woff2') format('woff2');
}
@font-face {
	font-family: Sora;
	font-weight: 400;
	font-display: swap;
	src: url('@fontsource-variable/sora/files/sora-latin-wght-normal.woff2') format('woff2');
}
@font-face {
	font-family: Sora;
	font-weight: 600;
	font-display: swap;
	src: url('@fontsource-variable/sora/files/sora-latin-wght-normal.woff2') format('woff2');
}
```

- [ ] **Step 3: `src/lib/data/slugs.ts`** (Task 9 regenerates it from the same source)

```bash
mkdir -p src/lib/data && curl -s "https://pokeapi.co/api/v2/pokemon-species?limit=1025" | node -e '
let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const n=JSON.parse(s).results.map(r=>r.name);
if(n.length!==1025||n[5]!=="charizard")throw Error("unexpected list");
require("fs").writeFileSync("src/lib/data/slugs.ts","/** Species names in number order. Written by scripts/make-index.mjs. */\nexport const SLUGS: string[] =\n\t\u0027"+n.join(" ")+"\u0027.split(\n\t\t\u0027 \u0027\n\t);\n")})'
```

- [ ] **Step 4: The four small shared modules**

```ts
// src/lib/nav.ts
import { SLUGS } from '#lib/data/slugs.ts';

type Go = (
	path: string,
	options?: { state?: { form?: number }; replace?: boolean; shallow?: boolean; reset?: boolean; persistState?: boolean }
) => void;

let go: Go = () => {};
/** The layout hands over SvelteKit's `goto`, so the engines never import the framework. */
export const setNavigator = (f: Go) => void (go = f);
/** Called with the new path each time the address is about to change. */
export const moved = new Set<(to: string) => void>();

/** Forms that are linked directly, and the species they belong to. */
const FORMS: Record<number, number> = { 10059: 448 };
export const hrefOf = (id: number) => '/pokemon/' + (SLUGS[(FORMS[id] ?? id) - 1] ?? id);
export const hrefType = (type: string) => '/browse/' + type;
export const visit = (id: number) =>
	go(hrefOf(id), FORMS[id] ? { state: { form: id }, persistState: true } : {});
export const visitPath = (path: string) => go(path);
/** A filter or a mode changed: a new address for the same page, with no jump to the top. */
export const swapPath = (path: string) => go(path, { replace: true, reset: false });
/** A form changed: same address, remembered by this entry in the history. */
export const swapForm = (form: number) =>
	go(location.pathname, { replace: true, shallow: true, reset: false, persistState: true, state: form ? { form } : {} });
```

```ts
// src/lib/theme.ts
/** The one owner of the page colors on :root. Called with nothing, it returns to the defaults. */
export function theme(neon = '', soft = '', ground?: string, mid?: string) {
	const s = document.documentElement.style;
	const put = (k: string, v: string) => (v ? s.setProperty(k, v) : s.removeProperty(k));
	put('--neon', neon);
	put('--neon-soft', soft);
	if (ground !== undefined) put('--ground', ground);
	if (mid !== undefined) put('--mid', mid);
}
/** Leaving a Pokémon keeps its neon and drops its ground, as in the mockup. */
export const resetGround = () => document.documentElement.style.setProperty('--ground', '#002268');
```

```ts
// src/lib/hooks.ts
/** Test hooks sit on `window` in development and test builds, and go nowhere in production. */
export const hooks: Record<string, any> = __HOOKS__ ? (window as any) : {};
```

```ts
// src/lib/files.ts
/** Files in static/v1 are cached for a year. A changed file goes in static/v2 instead. */
export const file = (name: string) => '/v1/' + name;
```

```ts
// src/lib/components/pad/dialog.ts
/** The one dialog element. The layout owns it, the data pad fills it. */
export let dlg: HTMLDialogElement;
export const bindDialog = (el: HTMLDialogElement) => void (dlg = el);
```

`src/lib/index.ts` holds one line: `export {};`

- [ ] **Step 5: Header, footer, layout.** `Header.svelte` is the `<header>` from `reference/src/body.html`, logo paths copied exactly, with `href="/"`, `href="/browse"` and `href="/search"`, and `aria-current` from the route:

```svelte
<script lang="ts">
	import { page } from '$app/state';
	const here = $derived(page.route.id?.split('/')[1]);
</script>

<header>
	<a href="/" aria-label="Dexterity home"><!-- the svg.lg element from reference/src/body.html, unchanged --></a>
	<a href="/browse" aria-current={here === 'browse' ? 'page' : undefined}>Browse</a>
	<a href="/search" aria-current={here === 'search' ? 'page' : undefined}>Search</a>
</header>
```

Extract the logo with `grep -o '<svg class="lg".*</svg>' reference/src/body.html` and paste its output over the comment. `Footer.svelte` is the `<footer>` element from the same file, unchanged.

```svelte
<!-- src/routes/+layout.svelte -->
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
		if (!shallow && from?.route.id?.startsWith('/pokemon') && !to?.route.id?.startsWith('/pokemon')) resetGround();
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
```

`src/routes/+layout.ts` holds: `export const prerender = true;`

Add to the end of `site.css`, so the footer never starts at the top and then moves down:

```css
main{min-height:100vh}
```

- [ ] **Step 6: Empty routes.** Each page starts with `<svelte:head><title>Dexterity</title></svelte:head>`, which Task 11 replaces. `src/routes/+page.svelte` holds `<h1 class="sr">Dexterity</h1>`, Browse `<h1 class="sr">Browse Pokémon</h1>`, Search `<h1 class="sr">Search all 1,025 Pokémon</h1>`, Pokémon `<h1>{data.slug}</h1>`. Their `+page.ts` files:

```ts
// src/routes/browse/[[type]]/+page.ts
import { error } from '@sveltejs/kit';
import type { EntryGenerator, PageLoad } from './$types';

export const _TYPES =
	'normal fire water grass electric ice fighting poison ground flying psychic bug rock ghost dragon dark steel fairy'.split(' ');
export const entries: EntryGenerator = () => [{}, ..._TYPES.map((type) => ({ type }))];
export const load: PageLoad = ({ params }) => {
	if (params.type && !_TYPES.includes(params.type)) error(404, 'No type goes by that name');
	return { type: params.type ?? 'all' };
};
```

```ts
// src/routes/search/[[mode]]/+page.ts
import { error } from '@sveltejs/kit';
import type { EntryGenerator, PageLoad } from './$types';

export const entries: EntryGenerator = () => [{}, { mode: 'draw' }, { mode: 'sort' }];
export const load: PageLoad = ({ params }) => {
	if (params.mode && !['draw', 'sort'].includes(params.mode)) error(404, 'No page at this address');
	return { mode: params.mode ?? 'name' };
};
```

```ts
// src/routes/pokemon/[slug]/+page.ts (replaced in Task 11)
import { SLUGS } from '#lib/data/slugs.ts';
import type { EntryGenerator, PageLoad } from './$types';

export const entries: EntryGenerator = () => SLUGS.map((slug) => ({ slug }));
export const load: PageLoad = ({ params }) => ({ slug: params.slug });
```

- [ ] **Step 7: Static files.** `mkdir -p static/v1`, copy `reference/assets/landscape-*.webp`, `*.wasm`, `sky.json`, `match.bin` to `static/v1/`, `favicon.svg` to `static/`, and `draw-demo.json` to `src/lib/data/`.

- [ ] **Step 8: Build and look**

Run: `npm run format && npm run check && npm run lint && npm run build`
Expected: 0 errors, `✔ done`, and `find .cloudflare/output -name '*.html' | wc -l` prints `1049` (1 landing, 19 browse, 3 search, 1,025 Pokémon, 1 `404.html`).

- [ ] **Step 9: Commit** with `feat: tokens, Sora, header, footer and empty routes`.

### Task 3: Tests without a network

**Files:** Create `playwright.config.ts`, `tests/e2e/replay.ts`, `tests/e2e/routes.test.ts`, `tests/unit/nav.test.ts`.

- [ ] **Step 1: `playwright.config.ts`.** The flags that draw WebGL in software belong to the `webgl` project alone. With them on, Chrome also moves 2D canvases to that renderer, one `getImageData` takes about a second, and Search stands still for 40 seconds (the mockup too).

```ts
import { defineConfig, devices } from '@playwright/test';
import type { Options } from './tests/e2e/replay.ts';

// only for the WebGL project: with these, Chrome also reads 2D canvases back at a second per call
const gl = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
const desktop = { viewport: { width: 1440, height: 810 } };

export default defineConfig<Options>({
	testDir: 'tests/e2e',
	testMatch: '**/*.test.ts',
	timeout: 60_000,
	workers: 3,
	fullyParallel: true,
	retries: process.env.CI ? 1 : 0,
	reporter: process.env.CI ? 'github' : 'list',
	use: { baseURL: 'http://localhost:4173', trace: 'retain-on-failure', serviceWorkers: 'block' },
	webServer: {
		command: 'npm run build:test && npx vite preview --mode test --port 4173 --strictPort',
		url: 'http://localhost:4173',
		timeout: 180_000,
		reuseExistingServer: false
	},
	projects: [
		{ name: 'desktop', use: { ...devices['Desktop Chrome'], ...desktop } },
		{ name: 'phone', use: { ...devices['Desktop Chrome'], ...phone } },
		{
			name: 'webgl',
			grep: /@webgl/,
			timeout: 180_000,
			expect: { timeout: 40_000 },
			use: { ...devices['Desktop Chrome'], ...desktop, gl: true, launchOptions: { args: gl } }
		},
		{ name: 'firefox', grep: /@every/, use: { ...devices['Desktop Firefox'], ...desktop } },
		{ name: 'safari', grep: /@every/, use: { ...devices['Desktop Safari'], ...desktop } },
		{ name: 'iphone', grep: /@every/, use: { ...devices['iPhone 15'] } }
	]
});
```

- [ ] **Step 2: `tests/e2e/replay.ts`.** Every test imports `test` and `expect` from here.

```ts
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { deflateSync, gunzipSync, gzipSync, crc32 } from 'node:zlib';
import { test as base, expect, type BrowserContext } from '@playwright/test';

const DIR = path.resolve('tests/e2e/recordings');
const ART = path.resolve('.art-cache');
const RECORD = process.env.RECORD === '1';
const REAL_ART = process.env.ART === 'real';
const name = (url: string) => createHash('sha1').update(url.replace(/\/$/, '')).digest('hex').slice(0, 20);

/** A plain egg shape: enough for outlines, atlases and sizes, and nobody's artwork. */
const egg = (() => {
	const made = new Map<string, Buffer>();
	const chunk = (type: string, data: Buffer) => {
		const body = Buffer.concat([Buffer.from(type), data]);
		const out = Buffer.alloc(body.length + 8);
		out.writeUInt32BE(data.length, 0);
		body.copy(out, 4);
		out.writeUInt32BE(crc32(body), body.length + 4);
		return out;
	};
	return (size: number, hue: number) => {
		const key = size + ':' + hue;
		if (made.has(key)) return made.get(key)!;
		const raw = Buffer.alloc((size * 4 + 1) * size);
		const rgb = [0, 2, 4].map((k) => Math.round(150 + 90 * Math.cos(((hue + k * 2) * Math.PI) / 6)));
		for (let y = 0; y < size; y++)
			for (let x = 0; x < size; x++) {
				const u = (x / size - 0.5) / 0.34;
				const v = (y / size - 0.52) / 0.42;
				if (u * u + v * v < 1) raw.set([...rgb, 255], y * (size * 4 + 1) + 1 + x * 4);
			}
		const head = Buffer.alloc(13);
		head.writeUInt32BE(size, 0);
		head.writeUInt32BE(size, 4);
		head.set([8, 6, 0, 0, 0], 8);
		const png = Buffer.concat([
			Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
			chunk('IHDR', head),
			chunk('IDAT', deflateSync(raw)),
			chunk('IEND', Buffer.alloc(0))
		]);
		made.set(key, png);
		return png;
	};
})();
/** One still 8 by 8 frame, all one color. */
const GIF = Buffer.from('R0lGODlhCAAIAIAAAP+AAAAAACwAAAAACAAIAAACB4SPqcvtXQA7', 'base64');
const CORS = { 'access-control-allow-origin': '*' };

/**
 * The page and the pad fight random opponents. Any Pokémon a test is not about is answered as Snorlax,
 * so a run never asks for something that was not recorded.
 */
const SUBJECTS = new Set([3, 4, 5, 6, 7, 8, 9, 10, 25, 26, 143, 172, 447, 448, 449]);
const cast = (url: string) =>
	url.replace(/(\/api\/v2\/pokemon(?:-species)?\/)(\d+)(?=\/?$)/, (all, path, id) =>
		+id > 10_000 || SUBJECTS.has(+id) ? all : path + 143
	);
const save = (file: string, body: Buffer) => {
	fs.mkdirSync(path.dirname(file), { recursive: true });
	const part = `${file}.${process.pid}.${Math.random().toString(36).slice(2)}`;
	fs.writeFileSync(part, body);
	fs.renameSync(part, file);
};

export async function replay(context: BrowserContext, api: string[] = []) {
	await context.route('https://pokeapi.co/**', async (route) => {
		const asked = route.request().url();
		api.push(asked);
		const url = cast(asked);
		const file = path.join(DIR, name(url) + '.json.gz');
		if (!fs.existsSync(file)) {
			if (!RECORD) throw Error('No recording for ' + url + '. Run: RECORD=1 npx playwright test --workers=1');
			const r = await fetch(url);
			save(file, gzipSync(JSON.stringify({ status: r.status, body: await r.text() }), { level: 9 }));
		}
		const { status, body } = JSON.parse(gunzipSync(fs.readFileSync(file)).toString());
		await route.fulfill({ status, body, contentType: 'application/json', headers: CORS });
	});
	await context.route(/https:\/\/(cdn\.jsdelivr\.net|raw\.githubusercontent\.com)\//, async (route) => {
		const url = route.request().url();
		if (REAL_ART) {
			const file = path.join(ART, name(url));
			if (!fs.existsSync(file)) {
				const r = await fetch(url);
				if (!r.ok) return route.fulfill({ status: r.status, headers: CORS });
				save(file, Buffer.from(await r.arrayBuffer()));
			}
			const type = /\.gif$/.test(url) ? 'image/gif' : /\.ogg$/.test(url) ? 'audio/ogg' : 'image/png';
			return route.fulfill({ body: fs.readFileSync(file), contentType: type, headers: CORS });
		}
		if (/\.ogg$/.test(url)) return route.fulfill({ status: 404, headers: CORS });
		if (/\.gif$/.test(url)) return route.fulfill({ body: GIF, contentType: 'image/gif', headers: CORS });
		const id = +(url.match(/(\d+)\.png$/)?.[1] ?? 0);
		const size = /\/other\//.test(url) ? 512 : 96;
		await route.fulfill({ body: egg(size, id % 12), contentType: 'image/png', headers: CORS });
	});
}

type Fixtures = { api: string[]; problems: string[] };
export type Options = { gl: boolean };
export const test = base.extend<Fixtures & Options>({
	/** Turns the graphics card tier on over software WebGL. */
	gl: [false, { option: true }],
	context: async ({ context, gl }, use) => {
		if (gl) await context.addInitScript(() => void ((window as any).__forceGL = 1));
		await use(context);
	},
	/** Addresses PokeAPI was asked for. */
	api: async ({ context }, use) => {
		const api: string[] = [];
		await replay(context, api);
		await use(api);
	},
	/** Console errors fail the test on their own. */
	problems: [
		async ({ page }, use) => {
			const list: string[] = [];
			page.on('pageerror', (e) => list.push(e.message));
			page.on('console', (m) => {
				if (m.type() === 'error' && !/status of 404/.test(m.text())) list.push(m.text());
			});
			await use(list);
			expect(list, 'console errors').toEqual([]);
		},
		{ auto: true }
	]
});
export { expect };
```

- [ ] **Step 3: `tests/e2e/routes.test.ts`**

```ts
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './replay.ts';

const ROUTES = ['/', '/browse', '/browse/fire', '/search', '/search/draw', '/search/sort', '/pokemon/charizard'];

for (const route of ROUTES)
	test(`${route} loads clean @every`, async ({ page, api }) => {
		void api;
		const response = await page.goto(route);
		expect(response?.status()).toBe(200);
		await expect(page.locator('h1').first()).toBeAttached();
		await expect(page.getByRole('link', { name: 'Browse', exact: true })).toBeVisible();
	});

for (const route of ROUTES)
	test(`${route} has no accessibility violations`, async ({ page, api }) => {
		void api;
		await page.emulateMedia({ reducedMotion: 'reduce' });
		await page.goto(route);
		await page.waitForLoadState('networkidle');
		const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
		expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`)).toEqual([]);
	});
```

- [ ] **Step 4: `tests/unit/nav.test.ts`**

```ts
import { expect, test, vi } from 'vitest';
import { hrefOf, setNavigator, swapPath, visit } from '../../src/lib/nav.ts';

test('a number leads to its name', () => {
	expect(hrefOf(6)).toBe('/pokemon/charizard');
	expect(hrefOf(1025)).toBe('/pokemon/pecharunt');
});
test('Mega Lucario opens the Lucario page with the form remembered', () => {
	const go = vi.fn();
	setNavigator(go);
	visit(10059);
	expect(go).toHaveBeenCalledWith('/pokemon/lucario', { state: { form: 10059 }, persistState: true });
});
test('changing a filter replaces the address and stays put', () => {
	const go = vi.fn();
	setNavigator(go);
	swapPath('/browse/fire');
	expect(go).toHaveBeenCalledWith('/browse/fire', { replace: true, reset: false });
});
```

- [ ] **Step 5: Run and commit**

Run: `npm run format && npm test`. No page asks PokeAPI for anything yet, so there is nothing to record.
Expected: all pass. Commit with `test: replayed network, route and accessibility checks`.

### Task 4: CI

**Files:** Create `.github/workflows/ci.yml`. It only runs once Amar pushes the repo.

- [ ] **Step 1**

```yaml
name: ci
on: [push, pull_request]
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v6
      - uses: actions/setup-node@v6
        with: { node-version: 24, cache: npm }
      - run: npm ci
      - run: npx playwright install --with-deps chromium firefox webkit
      - run: npm run lint
      - run: npm run check
      - run: npm test
      - run: npm run build
```

- [ ] **Step 2:** Run `npm run format && npm run lint && npm run check && npm test && npm run build`. Expected: all pass. From here on, run `npm run format` before every commit. Commit with `ci: run every check on push`.

---

# Phase 1: Landing

### Task 5: Port the landing engine

**Files:**
- Create: `scripts/port.mjs`, `scripts/port.config.mjs` (copy from `docs/superpowers/plans/2026-12-28-dexterity-site/`)
- Generated: `src/lib/{api,util,data,engine/shared,engine/landing}/**`
- Create: `src/lib/engine/shared/{half,flames,job}.ts`, `flame.worker.ts`, `bake.worker.ts`, `src/lib/api/poke.ts`
- Replace: `src/routes/+page.svelte`

- [ ] **Step 1: Run the port for this phase only**

```bash
cp docs/superpowers/plans/2026-12-28-dexterity-site/port*.mjs scripts/
node scripts/port.mjs reference src/lib api/ util/ data/dx data/names data/look engine/shared engine/landing components/pulse components/plate
npm run format
```

Expected: exit 0 and 15 files. A failed count prints the exact edit that did not match.

- [ ] **Step 2: Write the modules that replace code built from text.** The mockup built its workers with `toString()` and `eval`, which the security policy forbids.

```ts
// src/lib/engine/shared/half.ts
const f32 = new Float32Array(1);
const u32 = new Uint32Array(f32.buffer);
/** A number as the 16 bits of a half float. */
export const half = (v: number) => {
	f32[0] = v;
	const x = u32[0];
	const s = (x >>> 16) & 0x8000;
	const e = ((x >>> 23) & 255) - 112;
	if (e <= 0) return s;
	if (e > 30) return s | 0x7bff;
	return s | (e << 10) | ((x >>> 13) & 1023);
};
```

```ts
// src/lib/engine/shared/flame.worker.ts
import { flameGrid } from './shape.ts';

const FRAMES = 36;
const SIZE = 140;
/** Works out the 36 looping flame sheets for one outline. `pace` leaves room for the page to breathe. */
onmessage = (e: MessageEvent<[Float32Array, number]>) => {
	const [distance, pace] = e.data;
	let n = 0;
	const next = () => {
		postMessage(flameGrid(distance, n / FRAMES, SIZE));
		if (++n >= FRAMES) return;
		if (pace) setTimeout(next, pace);
		else next();
	};
	next();
};
```

```ts
// src/lib/engine/shared/flames.ts
export const flameWorker = () => new Worker(new URL('./flame.worker.ts', import.meta.url), { type: 'module' });
```

```ts
// src/lib/engine/shared/bake.worker.ts
// @ts-nocheck
import { CAST } from '#lib/engine/landing/cast.ts';
import { bakeArt } from './bake.ts';
import { half } from './half.ts';

onmessage = (e) => {
	const { im, flip, glow = -1, i } = e.data;
	try {
		const r = bakeArt(im, flip, CAST[glow]?.glow, half);
		postMessage({ i, r }, [r.F.buffer, r.A.buffer, r.M.buffer]);
	} catch (x) {
		postMessage({ i, x: String(x) });
	}
};
```

```ts
// src/lib/engine/shared/job.ts
// @ts-nocheck
import { bakeArt, bakeLand } from './bake.ts';
import { half } from './half.ts';

let w;
let n = 0;
const wait = new Map();
const worker = () => {
	if (w !== undefined) return w;
	try {
		w = new Worker(new URL('./bake.worker.ts', import.meta.url), { type: 'module' });
		w.onmessage = (e) => {
			const [ok, no] = wait.get(e.data.i);
			wait.delete(e.data.i);
			if (e.data.x) no(e.data.x);
			else ok(e.data.r);
		};
		w.onerror = () => {
			w = null;
			for (const [, no] of wait.values()) no('worker');
			wait.clear();
		};
	} catch {
		w = null;
	}
	return w;
};
/** Runs in the shared worker, or `here` on this thread when there is none. */
export const job = async (d, here) => {
	if (worker())
		try {
			return await new Promise((ok, no) => {
				wait.set(++n, [ok, no]);
				w.postMessage({ ...d, i: n });
			});
		} catch {}
	return here();
};
/** Used by both the landing scene and the Pokémon stage. */
export const dex = {
	land: (w) => bakeLand(2048, (x) => x, w),
	bake: (im, flip) => job({ im, flip }, () => bakeArt(im, flip, null, half))
};
```

- [ ] **Step 3: A first `src/lib/api/poke.ts`,** the mockup's helper with types. Task 10 gives it the lasting cache.

```ts
const mem = new Map<string, Promise<any>>();
export const get = <T = any>(u: string): Promise<T> => {
	const url = (u.startsWith('http') ? u : 'https://pokeapi.co/api/v2/' + u).replace(/\/$/, '');
	const had = mem.get(url);
	if (had) return had;
	const p = fetch(url).then((r) => {
		if (!r.ok) throw Error(String(r.status));
		return r.json();
	});
	mem.set(url, p);
	p.catch(() => mem.delete(url));
	return p;
};
```

- [ ] **Step 4: `src/routes/+page.svelte`.** The markup is the template inside `home()` in `reference/src/01-core.js`, from `<section id="top">` to its closing tag, with three changes: `<div id="fig">` gets `bind:this={fig}`, `#/pokemon/10059` becomes `/pokemon/lucario`, and nothing else. The script:

```svelte
<script lang="ts">
	import { onMount } from 'svelte';
	import { visit } from '#lib/nav.ts';

	let top: HTMLElement;
	let fig: HTMLElement;

	onMount(() => {
		let gone = false;
		let end = () => {};
		void (async () => {
			const [{ landing }, { heroSearch }] = await Promise.all([
				import('#lib/engine/landing/scene.ts'),
				import('#lib/engine/landing/guess.ts'),
				import('#lib/components/pulse.ts'),
				import('#lib/api/fallback.ts')
			]);
			if (gone) return;
			const at = <T extends HTMLElement>(q: string) => top.querySelector<T>(q)!;
			const hero: any = landing(fig);
			(heroSearch as (hero: unknown) => void)(hero);
			const pin = at('#pin');
			const onScroll = () => {
				const v = Math.min(1, scrollY / (innerHeight * 0.85));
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

<svelte:head>
	<title>Dexterity, the living Pokédex</title>
	<link rel="preload" as="image" type="image/webp" href="/v1/landscape-tall-0.webp" media="(max-aspect-ratio: 105/100)" />
	<link rel="preload" as="image" type="image/webp" href="/v1/landscape-wide-0.webp" media="(min-aspect-ratio: 105/100)" />
</svelte:head>
```

`<section id="top">` gets `bind:this={top}`. `pulse.ts` and `fallback.ts` add one page-wide listener each when first imported, and stay for the visit.

The landscape is read with `fetch`, so the preload must match it: check the browser prints no "preloaded but not used" warning. If it does, replace `as="image"` with `as="fetch" crossorigin="anonymous"`.

- [ ] **Step 5: See it run.** `npm run dev`, open `/` at 1440 × 810 and 390 × 844. Next to `reference/mockup.html`: six Pokémon in order, pause, next, arrow keys, `/`, `f`, `g`, a right guess, a wrong guess, a click on the silhouette. No console errors.

- [ ] **Step 6: Check production has no hooks**

```bash
npm run build && node -e '
const fs=require("fs"),path=require("path");const d=".cloudflare/output/v1/workers/default/assets";
const js=fs.readdirSync(d+"/_app",{recursive:true}).filter(f=>f.endsWith(".js")).map(f=>fs.readFileSync(path.join(d,"_app",f),"utf8")).join("\n");
for(const bad of ["(0,eval)","new Function(","createObjectURL(new Blob([`","%theme%"])if(js.includes(bad))throw Error("found "+bad);
if(/window\.__(hero|forceGL|stage)/.test(js))throw Error("a test hook reaches window");console.log("clean")'
```

Expected: `clean`.

- [ ] **Step 7: Commit** with `feat: landing page, ported from the mockup`.

### Task 6: Landing tests and the comparison tool

**Files:** Create `tests/e2e/landing.test.ts`, `scripts/compare.mjs`.

- [ ] **Step 1: `tests/e2e/landing.test.ts`**

```ts
import { expect, test } from './replay.ts';

const lit = (page: any) =>
	page.waitForFunction(() => document.querySelector('#top')?.className.includes('up'), null, {
		timeout: 30_000
	});
const cur = (page: any) => page.evaluate(() => (window as any).__hero.state().cur);

test('draws, turns by itself and answers Next @every @webgl', async ({ page, api }) => {
	await page.goto('/');
	await lit(page);
	expect(await cur(page)).toBe(0);
	await page.waitForFunction(() => (window as any).__hero.ready(1), null, { timeout: 30_000 });
	await page.click('#skip');
	await page.waitForFunction(
		() => (window as any).__act() >= 0 || (window as any).__hero.state().cur === 1,
		null,
		{ timeout: 2_000 }
	);
	await expect.poll(() => cur(page), { timeout: 10_000 }).toBe(1);
	expect(api.length).toBeLessThanOrEqual(1);
});

test('pause holds the Pokémon on screen', async ({ page, api }) => {
	void api;
	await page.goto('/');
	await lit(page);
	await page.click('#hold');
	await expect(page.locator('#hold')).toHaveAttribute('aria-pressed', 'true');
	const at = await cur(page);
	await page.waitForTimeout(9_000);
	expect(await cur(page)).toBe(at);
});

test('a right guess is celebrated and opens the page in its form', async ({ page, api }) => {
	void api;
	await page.goto('/');
	await lit(page);
	await page.click('#hold');
	await page.fill('#q', 'mega lucario');
	await expect(page.locator('#hits a')).toHaveCount(1);
	await page.press('#q', 'Enter');
	await expect(page.locator('#say')).toHaveText('It’s Lucario!');
	await page.waitForURL('**/pokemon/lucario');
	expect(await page.evaluate(() => JSON.stringify(history.state))).toContain('10059');
});

test('another name opens that Pokémon, and nonsense shakes the box', async ({ page, api }) => {
	void api;
	await page.goto('/');
	await lit(page);
	await page.fill('#q', 'zzzz');
	await page.press('#q', 'Enter');
	await expect(page.locator('#find')).toHaveClass(/no/);
	await page.fill('#q', 'snorl');
	await page.press('#q', 'Enter');
	await page.waitForURL('**/pokemon/snorlax');
});

test('reduced motion gives a still picture', async ({ page, api }) => {
	void api;
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/');
	await lit(page);
	const shot = () => page.locator('#fig').screenshot();
	const a = await shot();
	await page.waitForTimeout(1_000);
	expect((await shot()).equals(a)).toBe(true);
});
```

- [ ] **Step 2: `scripts/compare.mjs`,** used at the end of every page phase. It opens the mockup and the site in the same state, with the same recorded data, reduced motion on, and writes a side-by-side sheet and a difference figure for each.

```js
// Usage: node scripts/compare.mjs [state name ...]   (needs a test build on :4173)
import fs from 'node:fs';
import http from 'node:http';
import { chromium } from '@playwright/test';
import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';
import { STATES } from './compare.states.mjs';

const only = process.argv.slice(2);
const OUT = '.compare';
const ART = '.art-cache';
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(ART, { recursive: true });

const mock = http
	.createServer((q, r) => {
		r.setHeader('content-type', 'text/html; charset=utf-8');
		fs.createReadStream('reference/mockup.html').pipe(r);
	})
	.listen(4399);
const args = process.env.GL ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : [];
const browser = await chromium.launch({ args });
const held = new Map();
/** One copy of every outside file, shared by both pages, so only the site itself can differ. */
const share = (context) =>
	context.route(/pokeapi\.co|jsdelivr|raw\.githubusercontent|fonts\.g/, async (route) => {
		const url = route.request().url().replace(/@(master|main|[0-9a-f]{40})\//, '/').replace(/\/$/, '');
		const file = `${ART}/${Buffer.from(url).toString('base64url').slice(-180)}`;
		if (!held.has(url)) {
			held.set(url, (async () => {
				if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file + '.json', 'utf8'));
				const r = await fetch(route.request().url(), { headers: { 'user-agent': 'Mozilla/5.0 Chrome/140' } });
				fs.writeFileSync(file, Buffer.from(await r.arrayBuffer()));
				const meta = { status: r.status, type: r.headers.get('content-type') ?? '' };
				fs.writeFileSync(file + '.json', JSON.stringify(meta));
				return meta;
			})());
		}
		const meta = await held.get(url);
		await route.fulfill({ status: meta.status, body: fs.readFileSync(file), contentType: meta.type, headers: { 'access-control-allow-origin': '*' } });
	});

const rows = [];
for (const [size, viewport, touch] of [['desktop', { width: 1440, height: 810 }, false], ['phone', { width: 390, height: 844 }, true]])
	for (const s of STATES) {
		if (only.length && !only.includes(s.name)) continue;
		if (s.size && s.size !== size) continue;
		const shots = [];
		for (const url of ['http://localhost:4399/mockup.html' + s.mock, 'http://localhost:4173' + s.site]) {
			const context = await browser.newContext({ viewport, hasTouch: touch, isMobile: touch, reducedMotion: s.moving ? 'no-preference' : 'reduce' });
			await share(context);
			if (process.env.GL) await context.addInitScript(() => (window.__forceGL = 1));
			const page = await context.newPage();
			const errors = [];
			page.on('pageerror', (e) => errors.push(e.message));
			await page.goto(url);
			await page.evaluate(() => document.fonts.ready);
			await page.waitForTimeout(s.wait ?? 3500);
			await s.act?.(page, size);
			await page.waitForTimeout(600);
			shots.push(PNG.sync.read(await page.screenshot()));
			if (errors.length) console.log('  ', s.name, url, errors);
			await context.close();
		}
		const [a, b] = shots;
		const { width, height } = a;
		const sheet = new PNG({ width: width * 3, height });
		const diff = new PNG({ width, height });
		const off = pixelmatch(a.data, b.data, diff.data, width, height, { threshold: 0.12 }) / (width * height);
		[a, b, diff].forEach((p, i) => PNG.bitblt(p, sheet, 0, 0, width, height, i * width, 0));
		fs.writeFileSync(`${OUT}/${size}-${s.name}${process.env.GL ? '-gl' : ''}.png`, PNG.sync.write(sheet));
		rows.push([size, s.name, (off * 100).toFixed(2) + '%', off > (s.allow ?? 0.01) ? 'LOOK' : 'ok']);
		console.log(rows.at(-1).join('  '));
	}
await browser.close();
mock.close();
process.exitCode = rows.some((r) => r[3] === 'LOOK') ? 1 : 0;
```

```js
// scripts/compare.states.mjs: every state to compare. `mock` is the mockup's address, `site` the new one.
const pause = (page, ms) => page.waitForTimeout(ms);
const scrollTo = (q) => async (page) => {
	await page.evaluate((q) => document.querySelector(q).scrollIntoView(), q);
	await pause(page, 2500);
};
export const STATES = [
	{ name: 'landing', mock: '#/', site: '/', wait: 7000 }
];
```

- [ ] **Step 3: Compare**

```bash
npm run build:test
npx vite preview --mode test --port 4173 --strictPort > /dev/null 2>&1 &
sleep 6
npm run compare && GL=1 npm run compare
taskkill //PID $(netstat -ano | grep LISTENING | grep ':4173 ' | awk '{print $5}' | head -1) //T //F
```

The last line stops the server by the id that holds the port. Start it fresh after every build: a server left running serves the old one, and `npm test` refuses to start while the port is taken.

The second run compares the graphics card tier, drawn by software WebGL. Expected: `ok` for both sizes, twice. Open `.compare/desktop-landing.png` and `.compare/phone-landing.png` and look at them: mockup, site, difference. Any `LOOK` is studied and fixed, or explained in the commit message.

- [ ] **Step 4:** Record what the new tests ask PokeAPI for: `RECORD=1 npx playwright test --workers=1` (Git Bash). It only fetches what is missing. Then run `npm test`, and commit with `test: landing behavior and side by side comparison`.

### Task 7: Refactor the landing: motion values, tuner, root scoping

Only after Task 6 is green. One commit per step.

**Files:** Create `src/lib/motion.ts`, `src/lib/components/Tuner.svelte`. Modify `src/lib/engine/landing/scene.ts`, `guess.ts`, `src/routes/+layout.svelte`.

- [ ] **Step 1: `src/lib/motion.ts`**

```ts
/**
 * Every duration (ms) and easing on the site. Engines read these when a motion starts, so the tuner can
 * change them live. Two things keep their own clocks, because they are part of a drawing: the evolution
 * scenes, and the lengths of one-off CSS keyframes.
 */
export const motion = {
	ease: {
		out: 'cubic-bezier(.2,.8,.2,1)',
		in: 'cubic-bezier(.6,0,.9,.4)',
		/** Shared by the ring on the stage and the logo. */
		snap: 'cubic-bezier(.09,.48,1,.27)',
		tuck: 'cubic-bezier(.3,0,.3,1)',
		tuckIn: 'cubic-bezier(.5,0,.9,.6)',
		narrow: 'cubic-bezier(.3,0,.2,1)',
		padOpen: 'cubic-bezier(.2,.75,.2,1)',
		padShut: 'cubic-bezier(.5,0,.8,.4)',
		caught: 'cubic-bezier(.2,.8,.3,1)'
	},
	/** The curves and lengths the stylesheets share. tokens.css repeats them, and a test keeps the two equal. */
	css: {
		'--fast': '.2s',
		'--slow': '.9s',
		'--ease': 'cubic-bezier(.2,.8,.2,1)',
		'--ease-leave': 'cubic-bezier(.5,0,.7,.4)',
		'--ease-sweep': 'cubic-bezier(.7,0,.2,1)',
		'--ease-snap': 'cubic-bezier(.09,.48,1,.27)',
		'--ease-even': 'cubic-bezier(.5,0,.5,1)',
		'--ease-settle': 'cubic-bezier(.5,0,.3,1)',
		'--ease-land': 'cubic-bezier(.5,0,.2,1)',
		'--ease-stop': 'cubic-bezier(.5,0,.1,1)',
		'--ease-spring': 'cubic-bezier(.2,1.4,.4,1)',
		'--ease-give': 'cubic-bezier(.2,1.1,.3,1)'
	},
	/** Blur of the neon, in px: near, middle, far. */
	glow: { near: 5, middle: 16, far: 44, bigNear: 10, bigMiddle: 36, bigFar: 90 },
	press: { squash: 320, ring: 460 },
	landing: { hold: 7000, change: 900, guess: 2200, open: 800 },
	stage: { morph: 800, ring: 400, pull: 1300, wipe: 760, gather: 760, zoom: 0.55 },
	types: { fill: 520, hold: 140, scatter: 760, apart: 400, narrow: 260 },
	search: { fly: 1400, gather: 820, part: 1050, ground: 600, groupIn: 340, groupGlow: 640, groupOut: 300, groupMove: 380, appear: 320, labelWait: 800, labelFade: 600 },
	stats: { count: 950 },
	arena: { enter: 700, turn: 1300 },
	dock: { tuck: 460, out: 380, drop: 520, ring: 620 },
	pad: { open: 400, shut: 230, app: 320, ring: 1650, rise: 520, riseFirst: 700, leave: 260, word: 1150, intoBall: 330, shake: 460, appear: 420, caught: 520, ballFade: 260, count: 500, swap: 200, foe: 480, hit: 180, team: 480 }
};
export type Motion = typeof motion;
```

- [ ] **Step 2:** In `scene.ts` replace the literals: `HOLD = 7000` with reads of `motion.landing.hold`, `DUR` (900) with `motion.landing.change`, the `2200` in `guess` with `motion.landing.guess`, the `800` in `root.onclick` with `motion.landing.open`. Delete each local constant and read `motion.landing.*` at the place of use. In `pulse.ts` read `motion.press.*` for 320 and 460. Verify with `grep -nE "\b(7000|HOLD|DUR|2200)\b" src/lib/engine/landing/scene.ts`: exactly one line is left, `am = Math.min(1, am + d / 2200)`, which is the speed of a glow and stays. Run the landing tests. Commit with `refactor: landing timing comes from motion.ts`.

- [ ] **Step 3: The stylesheets read the same values.** Add the nine new `--ease-*` properties of `motion.css` to `:root` in `tokens.css`, and the six blurs as `--glow-near:5px`, `--glow-middle:16px`, `--glow-far:44px`, `--glow-big-near:10px`, `--glow-big-middle:36px`, `--glow-big-far:90px`, with `--glow` and `--glow-lg` written in terms of them. In `site.css` replace every `cubic-bezier(...)` with the property that has the same value. Then this test holds the two files together:

```ts
// tests/unit/motion.test.ts
import fs from 'node:fs';
import { expect, test } from 'vitest';
import { glowVars, motion } from '../../src/lib/motion.ts';

const tokens = fs.readFileSync('src/lib/styles/tokens.css', 'utf8');
test.each([...Object.entries(motion.css), ...Object.entries(glowVars())])('%s is %s in tokens.css', (name, value) => {
	expect(tokens).toContain(`${name}:${value}`);
});
test('no stylesheet writes a curve of its own', () => {
	const files = fs.readdirSync('src', { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.css'));
	for (const f of files.filter((f) => !f.endsWith('tokens.css')))
		expect(fs.readFileSync('src/' + f, 'utf8'), f).not.toContain('cubic-bezier(');
});
```

with this at the end of `motion.ts`:

```ts
/** The glow as the custom properties tokens.css declares. */
export const glowVars = () =>
	Object.fromEntries(
		Object.entries(motion.glow).map(([k, v]) => ['--glow-' + k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase()), v + 'px'])
	);
```

`tokens.css` stays out of Prettier (add it to `.prettierignore`) so the compact form the test looks for survives. Run the unit tests and `npm run compare`. Commit with `refactor: shared curves and glow come from motion.ts`.

- [ ] **Step 4: `Tuner.svelte`,** development only.

```svelte
<script lang="ts">
	import { createDialKit, DialRoot } from 'dialkit/svelte';
	import { glowVars, motion } from '#lib/motion.ts';

	const slider = (v: number): [number, number, number] => [v, 0, Math.max(1, v * 3)];
	const numbers = (group: Record<string, number>) =>
		Object.fromEntries(Object.entries(group).map(([k, v]) => [k, slider(v)]));
	const groups = ['glow', 'press', 'landing', 'stage', 'types', 'stats', 'arena', 'search', 'dock', 'pad'] as const;
	const curves = Object.keys(motion.css).filter((k) => k.startsWith('--ease')) as (keyof typeof motion.css)[];
	const dials = createDialKit('Motion', {
		...Object.fromEntries(groups.map((g) => [g, numbers(motion[g])])),
		curves: Object.fromEntries(curves.map((k) => [k.slice(2), motion.css[k]]))
	});
	$effect(() => {
		for (const g of groups) Object.assign(motion[g], (dials as any)[g]);
		for (const k of curves) motion.css[k] = (dials as any).curves[k.slice(2)];
		for (const [k, v] of Object.entries({ ...motion.css, ...glowVars() })) document.documentElement.style.setProperty(k, v);
	});
</script>

<DialRoot />
```

(DialKit 3's Svelte build exports both names, brings its own styles, takes `[value, min, max]` for a slider and returns the values under the same nested keys.) In `+layout.svelte`:

```svelte
{#if import.meta.env.DEV}
	{#await import('#lib/components/Tuner.svelte') then { default: Tuner }}<Tuner />{/await}
{/if}
```

Verify: `npm run dev` shows the panel and moving "landing hold" changes the turn time. `npm run build && grep -rl dialkit .cloudflare/output` prints nothing. Commit with `feat: live motion panel in development`.

- [ ] **Step 5: One shape for engines, and nothing outside the root.** The handoff asks for `create(root, options)` returning `{ destroy, … }`. `landing(root)` takes `<section id="top">` as its root and finds `#fig` inside it, where `root` was the figure. In `scene.ts` replace `$ = (q) => document.querySelector(q),\n top = $('#top')` with `$ = (q) => root.querySelector(q)`, use `root` where `top` was, and `$('#fig')` where `root` was. `heroSearch(hero)` becomes `guess(root, { hero })`, defines the same `$` and imports nothing from `util/dom.ts`. `+page.svelte` calls `landing(top)` and `guess(top, { hero })`, and drops `fig`. Verify with `grep -n "document.querySelector\|getElementById" src/lib/engine/landing/*.ts`: no output. Run the landing tests and `npm run compare landing`. Commit with `refactor: landing engine stays inside its root`.

### Task 8: Measure the landing

**Files:** Create `scripts/perf.mjs`.

- [ ] **Step 1**

```js
// Usage: node scripts/perf.mjs [route name ...]   (needs a test build on :4173)
// Real browser windows, so frame pacing is real. Hardware acceleration is off unless GPU=1.
import fs from 'node:fs';
import http from 'node:http';
import { chromium } from '@playwright/test';

const only = process.argv.slice(2);
const MOCK = process.env.MOCK; // MOCK=1 measures the mockup the same way
const mock = MOCK && http.createServer((q, r) => {
	r.setHeader('content-type', 'text/html; charset=utf-8');
	fs.createReadStream('reference/mockup.html').pipe(r);
}).listen(4399);
const base = MOCK ? 'http://localhost:4399/' : 'http://localhost:4173';
const args = process.env.GPU ? [] : ['--disable-gpu', '--disable-gpu-compositing', '--disable-accelerated-2d-canvas'];
const wide = { width: 3440, height: 1440 };
const phone = { width: 390, height: 844 };
const RUNS = [
	{ name: 'landing', path: MOCK ? '#/' : '/', up: () => document.querySelector('#top')?.className.includes('up'), act: (p) => p.click('#skip') },
	{ name: 'pokemon', up: () => window.__stage?.ready(), path: MOCK ? '#/pokemon/6' : '/pokemon/charizard', act: (p) => p.locator('.tog[data-m]').first().click({ force: true }) },
	{ name: 'next', up: () => window.__stage?.ready(), path: MOCK ? '#/pokemon/6' : '/pokemon/charizard', act: (p) => p.keyboard.press('ArrowRight') },
	{ name: 'search', up: () => window.__srch?.ready() >= 1000, path: MOCK ? '#/search/name' : '/search', act: (p) => p.fill('#sq', 'char') },
	{ name: 'sort', up: () => window.__srch?.ready() >= 1000, path: MOCK ? '#/search/sort' : '/search/sort', act: (p) => p.locator('.gp button').nth(2).click() },
	{ name: 'browse', up: () => document.querySelectorAll('.ti').length > 0, path: MOCK ? '#/browse/all' : '/browse', act: (p) => p.mouse.wheel(0, 4000) }
];
const frames = (page, ms) =>
	page.evaluate((ms) => new Promise((done) => {
		const gaps = [];
		let last = performance.now();
		const start = last;
		requestAnimationFrame(function tick(now) {
			gaps.push(now - last);
			last = now;
			if (now - start < ms) return requestAnimationFrame(tick);
			gaps.sort((a, b) => a - b);
			done({ fps: +((gaps.length * 1000) / (now - start)).toFixed(1), p99: +gaps[Math.floor(gaps.length * 0.99)].toFixed(1), worst: +gaps.at(-1).toFixed(1), over50: gaps.filter((g) => g > 50).length });
		});
	}), ms);

const browser = await chromium.launch({ headless: false, args });
for (const [size, viewport, slow] of [['ultrawide', wide, 1], ['phone, 4x slower', phone, 4]])
	for (const run of RUNS) {
		if (only.length && !only.includes(run.name)) continue;
		const context = await browser.newContext({ viewport, deviceScaleFactor: size === 'ultrawide' ? 1 : 2, isMobile: slow > 1, hasTouch: slow > 1 });
		const page = await context.newPage();
		const cdp = await context.newCDPSession(page);
		if (slow > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: slow });
		await page.addInitScript(() => {
			window.__cls = 0;
			window.__lcp = 0;
			new PerformanceObserver((l) => l.getEntries().forEach((e) => e.hadRecentInput || (window.__cls += e.value))).observe({ type: 'layout-shift', buffered: true });
			new PerformanceObserver((l) => (window.__lcp = l.getEntries().at(-1).startTime)).observe({ type: 'largest-contentful-paint', buffered: true });
		});
		await page.goto(base + run.path);
		// a page that never started must not pass for a smooth one
		await page.waitForFunction(run.up, null, { timeout: 60_000 });
		await page.waitForTimeout(slow > 1 ? 9000 : 6000);
		const rest = await frames(page, 4000);
		const during = frames(page, 3000);
		await run.act(page);
		const change = await during;
		const { cls, lcp } = await page.evaluate(() => ({ cls: +window.__cls.toFixed(3), lcp: Math.round(window.__lcp) }));
		console.log(size.padEnd(17), run.name.padEnd(8), 'rest', JSON.stringify(rest), 'change', JSON.stringify(change), 'cls', cls, 'lcp', lcp);
		await context.close();
	}
await browser.close();
mock?.close?.();
```

- [ ] **Step 2:** Run it against the site and, with `MOCK=1`, against the mockup, on a machine doing nothing else. The gate for every page is: **at least 60 fps at rest, no frame over 50 ms after start, layout shift under 0.05, and never slower than the mockup on the same machine.** Write both tables into `docs/performance.md` under a dated heading. Where the port misses a target by as much as the mockup does, write it down as open and carry on: Task 23 closes it.

- [ ] **Step 3: Layout shift.** The mockup and the port both score about 0.11, because two canvases enter the page at the default 300 × 150 and are sized a moment later. In `scene.ts`, directly before `root.replaceChildren(...)`, add:

```ts
// empty until first drawn, so growing to size does not count as the page moving
F0.width = F0.height = FT.width = FT.height = 0;
```

`npm run perf landing` must then report `cls` 0 at both sizes, and `npm run compare landing` stay `ok`. Its own commit: `perf: no layout shift on the landing page`.

- [ ] **Step 4:** Check weight before the landing page can be used:

```bash
node -e '
const {chromium}=require("@playwright/test");(async()=>{const b=await chromium.launch();const p=await b.newPage();let n=0;const zlib=require("zlib");
p.on("response",async r=>{if(/\.js($|\?)/.test(r.url())&&r.url().includes("4173")){const t=await r.body().catch(()=>Buffer.alloc(0));n+=zlib.gzipSync(t).length}});
await p.goto("http://localhost:4173/");await p.waitForTimeout(4000);console.log((n/1024).toFixed(1)+" KB gzipped");await b.close()})()'
```

Expected: under 90 (the prototype was about 68).

- [ ] **Step 5:** Screenshot the landing page at both sizes into `docs/shots/` (git-ignored: the pictures show Pokémon and are only for the report to Amar), commit with `perf: measure the landing page`. This is the first "Show Amar" point: put the pictures and the commands to open it in the phase report, then carry on (he asked for all features in one go).

---

# Phase 2: Data

### Task 9: The committed index

**Files:** Create `scripts/make-index.mjs`, `src/lib/data/index.json`; regenerate `src/lib/data/slugs.ts`; test `tests/unit/index.test.ts`.

- [ ] **Step 1: Failing test**

```ts
import { expect, test } from 'vitest';
import index from '../../src/lib/data/index.json';
import { SLUGS } from '../../src/lib/data/slugs.ts';

test('covers every species in number order', () => {
	expect(index).toHaveLength(1025);
	expect(index.map((p) => p.slug)).toEqual(SLUGS);
	expect(index.every((p, i) => p.id === i + 1 && p.types.length > 0 && p.height > 0)).toBe(true);
});
test('has the facts the page prints before PokeAPI answers', () => {
	expect(index[5]).toEqual({ id: 6, slug: 'charizard', name: 'Charizard', types: ['fire', 'flying'], height: 1.7 });
	expect(index[121].name).toBe('Mr. Mime');
	expect(index[668].name).toBe('Flabébé');
	expect(index[28].name).toBe('Nidoran♀');
});
```

Run: `npm run test:unit`. Expected: FAIL, `index.json` not found.

- [ ] **Step 2: `scripts/make-index.mjs`.** It reads PokeAPI's published tables, four files, so it makes no calls to the API itself.

```js
import fs from 'node:fs';

const CSV = 'https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/';
const table = async (name) => {
	const r = await fetch(CSV + name + '.csv');
	if (!r.ok) throw Error(`${name}: ${r.status}`);
	const [head, ...rows] = (await r.text()).trim().split(/\r?\n/);
	const keys = head.split(',');
	return rows.map((row) => {
		// only the last columns can hold quoted commas, and none of the ones used here do
		const cells = row.match(/("([^"]|"")*"|[^,]*)(,|$)/g).map((c) => c.replace(/,$/, '').replace(/^"|"$/g, ''));
		return Object.fromEntries(keys.map((k, i) => [k, cells[i]]));
	});
};
const [pokemon, species, names, types, typeNames] = await Promise.all(
	['pokemon', 'pokemon_species', 'pokemon_species_names', 'pokemon_types', 'types'].map(table)
);
const english = new Map(names.filter((n) => n.local_language_id === '9').map((n) => [+n.pokemon_species_id, n.name]));
const typeName = new Map(typeNames.map((t) => [t.id, t.identifier]));
const index = species
	.filter((s) => +s.id <= 1025)
	.sort((a, b) => a.id - b.id)
	.map((s) => {
		const p = pokemon.find((q) => q.species_id === s.id && q.is_default === '1');
		return {
			id: +s.id,
			slug: s.identifier,
			name: english.get(+s.id),
			types: types.filter((t) => t.pokemon_id === p.id).sort((a, b) => a.slot - b.slot).map((t) => typeName.get(t.type_id)),
			height: +p.height / 10
		};
	});
fs.writeFileSync('src/lib/data/index.json', '[\n' + index.map((p) => '\t' + JSON.stringify(p)).join(',\n') + '\n]\n');
fs.writeFileSync(
	'src/lib/data/slugs.ts',
	`/** Species names in number order. Written by scripts/make-index.mjs. */\nexport const SLUGS: string[] =\n\t'${index.map((p) => p.slug).join(' ')}'.split(\n\t\t' '\n\t);\n`
);
console.log(index.length, 'species');
```

Add `src/lib/data/index.json` to `.prettierignore` and `"index": "node scripts/make-index.mjs"` to the scripts in `package.json`.

- [ ] **Step 3:** Run `npm run index` (expected `1025 species`), then `npm run test:unit` (expected PASS). Commit with `feat: committed index of names, types and heights`.

### Task 10: The PokeAPI client

**Files:** Replace `src/lib/api/poke.ts`; test `tests/unit/poke.test.ts`.

- [ ] **Step 1: Failing test**

```ts
import { beforeEach, expect, test, vi } from 'vitest';

const DAY = 864e5;
class FakeCache {
	held = new Map<string, Response>();
	match = async (u: string) => this.held.get(u)?.clone();
	put = async (u: string, r: Response) => void this.held.set(u, r);
}
let cache: FakeCache;
let calls: string[];
let answer: (u: string) => Response | Promise<Response>;
const fresh = async () => {
	vi.resetModules();
	return import('../../src/lib/api/poke.ts');
};
beforeEach(() => {
	vi.useRealTimers();
	cache = new FakeCache();
	calls = [];
	answer = (u) => Response.json({ u });
	vi.stubGlobal('caches', { open: async () => cache });
	vi.stubGlobal('fetch', async (u: string) => {
		calls.push(u);
		return answer(u);
	});
});

test('asks once for the same thing, however it is spelled', async () => {
	const { get } = await fresh();
	await Promise.all([get('pokemon/6'), get('https://pokeapi.co/api/v2/pokemon/6/'), get('pokemon/6')]);
	expect(calls).toEqual(['https://pokeapi.co/api/v2/pokemon/6']);
});
test('a second visit within 7 days makes no requests', async () => {
	await (await fresh()).get('pokemon/6');
	const again = await fresh();
	expect(await again.get('pokemon/6')).toEqual({ u: 'https://pokeapi.co/api/v2/pokemon/6' });
	expect(calls).toHaveLength(1);
});
test('after 7 days the stored copy is served at once and refreshed behind it', async () => {
	await (await fresh()).get('pokemon/6');
	vi.useFakeTimers({ now: Date.now() + 8 * DAY, toFake: ['Date'] });
	answer = () => Response.json({ newer: true });
	expect(await (await fresh()).get('pokemon/6')).toEqual({ u: 'https://pokeapi.co/api/v2/pokemon/6' });
	await vi.waitFor(() => expect(calls).toHaveLength(2));
	await vi.waitFor(async () => expect(await (await fresh()).get('pokemon/6')).toEqual({ newer: true }));
});
test('retries once when the server stumbles', async () => {
	let n = 0;
	answer = () => (n++ ? Response.json({ ok: 1 }) : new Response('', { status: 503 }));
	expect(await (await fresh()).get('pokemon/6')).toEqual({ ok: 1 });
	expect(calls).toHaveLength(2);
});
test('does not retry something that does not exist, and can ask again later', async () => {
	const { get } = await fresh();
	answer = () => new Response('', { status: 404 });
	await expect(get('pokemon/nope')).rejects.toThrow('404');
	expect(calls).toHaveLength(1);
	answer = () => Response.json({ ok: 1 });
	expect(await get('pokemon/nope')).toEqual({ ok: 1 });
});
test('works where Cache Storage does not', async () => {
	vi.stubGlobal('caches', undefined);
	expect(await (await fresh()).get('pokemon/6')).toEqual({ u: 'https://pokeapi.co/api/v2/pokemon/6' });
});
```

Run: `npm run test:unit`. Expected: the cache tests FAIL.

- [ ] **Step 2: Implementation**

```ts
// src/lib/api/poke.ts
const API = 'https://pokeapi.co/api/v2/';
const STORE = 'dexterity-poke-1';
const STAMP = 'x-dexterity-at';
const WEEK = 7 * 864e5;

const asked = new Map<string, Promise<unknown>>();
let store: Promise<Cache | null> | undefined;
const open = () =>
	(store ??= Promise.resolve()
		.then(() => caches.open(STORE))
		.catch(() => null));

async function network(url: string): Promise<string> {
	for (let attempt = 0; ; attempt++) {
		const r = await fetch(url).catch((e: unknown) => (attempt ? Promise.reject(e) : null));
		if (r?.ok) {
			const body = await r.text();
			const kept = new Response(body, { headers: { 'content-type': 'application/json', [STAMP]: String(Date.now()) } });
			// a full disk or a private window must not cost the visitor the answer
			void open().then((c) => c?.put(url, kept)).catch(() => {});
			return body;
		}
		if (attempt || (r && r.status < 500 && r.status !== 429)) throw Error(String(r?.status ?? 'offline'));
		await new Promise((f) => setTimeout(f, 400));
	}
}
async function load(url: string): Promise<unknown> {
	const hit = await (await open())?.match(url).catch(() => undefined);
	if (!hit) return JSON.parse(await network(url));
	if (Date.now() - Number(hit.headers.get(STAMP)) > WEEK) void network(url).catch(() => {});
	return hit.json();
}
/** One answer per address and visit. Stored for the next visit, and refreshed in the background after 7 days. */
export function get<T = any>(what: string): Promise<T> {
	const url = (what.startsWith('http') ? what : API + what).replace(/\/$/, '');
	let p = asked.get(url);
	if (!p) {
		p = load(url);
		asked.set(url, p);
		p.catch(() => asked.delete(url));
	}
	return p as Promise<T>;
}
/** Both answers a Pokémon page needs before it can draw. Never rejects: the page reports its own trouble. */
export const warm = (id: number) =>
	get(`pokemon/${id}`)
		.then((p) => get(p.species.url))
		.then(
			() => {},
			() => {}
		);
```

- [ ] **Step 3:** Run the unit and landing tests. Expected: PASS. Commit with `feat: PokeAPI client with a seven day cache`.

### Task 11: Prerendered Pokémon pages, numbers, unknown names

**Files:** Create `src/hooks.server.ts`, `src/lib/seo.ts`, `src/lib/components/{Head.svelte,basics.ts}`, `src/routes/+error.svelte`, `src/routes/sitemap.xml/+server.ts`, `src/routes/robots.txt/+server.ts`, `site.json`; replace `src/routes/pokemon/[slug]/+page.ts`, `+page.svelte`; port `data/pokemon` and `components/plate`; test `tests/unit/seo.test.ts`, `tests/e2e/pokemon-address.test.ts`.

- [ ] **Step 1: Failing tests**

```ts
// tests/unit/seo.test.ts
import { expect, test } from 'vitest';
import index from '../../src/lib/data/index.json';
import { pokemonMeta } from '../../src/lib/seo.ts';

test('says what the page is, from facts we hold', () => {
	const m = pokemonMeta(index[5]);
	expect(m.title).toBe('Charizard, No. 6 | Dexterity');
	expect(m.description).toBe(
		'Charizard is a Fire and Flying type Pokémon, 1.7 m tall. See its stats, matchups, moves, evolution and where to find it.'
	);
	expect(m.path).toBe('/pokemon/charizard');
});
test('every page has its own title and description', () => {
	expect(new Set(index.map((p) => pokemonMeta(p).title)).size).toBe(1025);
	expect(new Set(index.map((p) => pokemonMeta(p).description)).size).toBe(1025);
});
```

```ts
// tests/e2e/pokemon-address.test.ts
import { expect, test } from './replay.ts';

test('the page reads well before any script runs', async ({ browser }) => {
	const context = await browser.newContext({ javaScriptEnabled: false });
	const page = await context.newPage();
	await page.goto('http://localhost:4173/pokemon/charizard');
	await expect(page.locator('h1')).toHaveText('Charizard');
	await expect(page.locator('.types')).toContainText('Fire');
	await expect(page.locator('.meta')).toContainText('No. 6');
	await expect(page).toHaveTitle('Charizard, No. 6 | Dexterity');
	expect(await page.locator('link[rel=canonical]').getAttribute('href')).toMatch(/\/pokemon\/charizard$/);
	expect(await page.locator('html').getAttribute('style')).toContain('--neon:');
	await context.close();
});
test('a number ends at the name @every', async ({ page, api }) => {
	void api;
	await page.goto('/pokemon/6');
	await page.waitForURL('**/pokemon/charizard');
	await expect(page.locator('h1').first()).toContainText('Charizard');
});
test('an unknown name gets a designed page with a way on', async ({ page, api }) => {
	void api;
	await page.goto('/pokemon/missingno');
	const heading = page.getByText('No Pokémon matches “missingno”.');
	await expect(heading).toBeVisible();
	// centered and set large, which it borrows from Search's own empty result
	const { x, width } = (await heading.boundingBox())!;
	expect(Math.abs(x + width / 2 - page.viewportSize()!.width / 2)).toBeLessThan(12);
	expect(await heading.evaluate((e) => getComputedStyle(e).fontWeight)).toBe('300');
	await page.getByRole('link', { name: 'Browse all 1,025' }).click();
	await page.waitForURL('**/browse');
});
```

- [ ] **Step 2: `src/lib/seo.ts`.** The address is not known yet: a free Cloudflare address is `<worker>.<account>.workers.dev`, and only Amar's account knows the middle part. It lives in one file in the project root, `site.json`: `{ "url": "" }`. `npm run release` refuses to build while it is empty (Task 21).

```ts
import site from '../../site.json';

/** The public address, for canonical links, sharing and the sitemap. Set in site.json before the first release. */
export const SITE = site.url || 'http://localhost:4173';

export type Entry = { id: number; slug: string; name: string; types: string[]; height: number };
export type Meta = { title: string; description: string; path: string; share: string };

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

export const HOME: Meta = {
	title: 'Dexterity, the living Pokédex',
	description: 'Guess the silhouette, then explore all 1,025 Pokémon: stats, matchups, moves, evolution and where to find them.',
	path: '/',
	share: '/share/home.jpg'
};
export const pokemonMeta = (p: Entry): Meta => ({
	title: `${p.name}, No. ${p.id} | Dexterity`,
	description: `${p.name} is ${/^[aeiou]/.test(p.types[0]) ? 'an' : 'a'} ${p.types.map(cap).join(' and ')} type Pokémon, ${p.height.toFixed(1)} m tall. See its stats, matchups, moves, evolution and where to find it.`,
	path: '/pokemon/' + p.slug,
	share: `/share/${p.slug}.jpg`
});
export const browseMeta = (type: string): Meta =>
	type === 'all'
		? { title: 'Browse all 1,025 Pokémon | Dexterity', description: 'Every Pokémon in one roster. Filter by type, region, Mega and Gigantamax.', path: '/browse', share: '/share/browse.jpg' }
		: { title: `${cap(type)} type Pokémon | Dexterity`, description: `Every ${cap(type)} type Pokémon in one roster. Filter by region, Mega and Gigantamax.`, path: '/browse/' + type, share: `/share/browse-${type}.jpg` };
export const SEARCH: Record<string, Meta> = {
	name: { title: 'Search Pokémon by name | Dexterity', description: 'All 1,025 Pokémon on one screen. Type a name, number, type or color and watch them gather.', path: '/search', share: '/share/search.jpg' },
	draw: { title: 'Search Pokémon by drawing | Dexterity', description: 'Draw a rough shape and see the Pokémon that look most like it.', path: '/search/draw', share: '/share/search-draw.jpg' },
	sort: { title: 'Rearrange every Pokémon | Dexterity', description: 'Sort all 1,025 Pokémon by color, type, region, height, speed and power.', path: '/search/sort', share: '/share/search-sort.jpg' }
};
```

`src/lib/components/Head.svelte` prints it, and every page uses it in place of a bare `<title>`:

```svelte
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
```

- [ ] **Step 3: Colors in the first paint.** Port the data modules, then write the hook.

```bash
node scripts/port.mjs reference src/lib data/pokemon components/plate engine/shared/color
npm run format
```

```ts
// src/hooks.server.ts (runs only while prerendering)
import type { Handle } from '@sveltejs/kit/hooks';
import index from '#lib/data/index.json' with { type: 'json' };
import { NEO, OWN } from '#lib/data/look.ts';

const colors = (slug?: string) => {
	const p = slug && index.find((q) => q.slug === slug);
	if (!p) return '';
	const [neon, soft, ground, , mid] = (OWN as any)[p.id] ?? (NEO as any)[p.types[0]];
	return `;--neon:${neon};--neon-soft:${soft};--ground:${ground};--mid:${mid ?? `color-mix(in srgb,${ground} 58%,${neon})`}`;
};
export const handle: Handle = ({ event, resolve }) =>
	resolve(event, { transformPageChunk: ({ html }) => html.replace('%theme%', colors(event.params.slug)) });
```

- [ ] **Step 4: `src/routes/pokemon/[slug]/+page.ts`**

```ts
import { error, redirect } from '@sveltejs/kit';
import { browser } from '$app/env';
import { get, warm } from '#lib/api/poke.ts';
import index from '#lib/data/index.json';
import { arriving, awake } from '#lib/nav.ts';
import type { EntryGenerator, PageLoad } from './$types';

export const entries: EntryGenerator = () => index.map(({ slug }) => ({ slug }));

export const load: PageLoad = async ({ params }) => {
	const entry = index.find((p) => p.slug === params.slug);
	if (entry) {
		// moving inside the site, the old page stays until the new one can be drawn, as in the mockup
		if (browser && awake.yet) await warm(entry.id);
		return { entry };
	}
	if (/^\d+$/.test(params.slug)) {
		const n = Number(params.slug);
		const named = index[n - 1]?.slug;
		if (named) redirect(307, '/pokemon/' + named);
		// ids above 10,000 are forms: they end at their species
		const form = browser && n > 10_000 ? await get(`pokemon/${n}`).catch(() => null) : null;
		if (form) {
			Object.assign(arriving, { slug: form.species.name, form: n });
			redirect(307, '/pokemon/' + form.species.name);
		}
	}
	error(404, params.slug);
};
```

Add to `src/lib/nav.ts`:

```ts
/** A numbered address can name a form. `load` notes it here, because a redirect cannot carry history state. */
export const arriving = { slug: '', form: 0 };
/** False until the first page has started, so a direct visit never waits for PokeAPI. */
export const awake = { yet: false };
```

and in `+layout.svelte`'s `onMount`: `awake.yet = true;`.

- [ ] **Step 5: The page before PokeAPI answers.** `+page.svelte` prints the same `.stage` and `.who` markup the engine draws, from the index. Phase 3 replaces the inside of `root`. The markup is a string, because the same block comes back when the live data fails.

```ts
// src/lib/components/basics.ts
import { plate } from '#lib/components/plate.ts';
import index from '#lib/data/index.json';
import type { Entry } from '#lib/seo.ts';

/** What the page says about a Pokémon before PokeAPI answers, in the markup the live page uses. */
export const basics = (p: Entry) => {
	const long = Math.max(...p.name.split(' ').map((w) => w.length));
	const near = [index[(p.id + 1023) % 1025], index[p.id % 1025]];
	return `<section class="stage"><div class="who"><h1 style="--len:${long};--len0:${long};--lenb:${long}">${p.name}</h1><div class="tyrow"><div class="types">${p.types.map((t) => (plate as (t: string) => string)(t)).join('')}</div></div><div class="meta"><span>No. ${p.id}</span><span>${p.height.toFixed(1)} m</span></div><nav class="near" aria-label="Nearby Pokémon">${near.map((q, j) => `<a href="/pokemon/${q.slug}" rel="${j ? 'next' : 'prev'}"><span>${q.name}</span><i></i></a>`).join('')}</nav></div></section>`;
};
```

```svelte
<!-- src/routes/pokemon/[slug]/+page.svelte -->
<script lang="ts">
	import { untrack } from 'svelte';
	import { basics } from '#lib/components/basics.ts';
	import Head from '#lib/components/Head.svelte';
	import { awake } from '#lib/nav.ts';
	import { pokemonMeta } from '#lib/seo.ts';

	let { data } = $props();
	let root: HTMLElement;
	// drawn once: after this the engine owns everything inside `root`
	const first = untrack(() => basics(data.entry));
	// on a direct visit the name is already on screen, so it does not arrive a second time
	const calm = !awake.yet;
</script>

<Head meta={pokemonMeta(data.entry)} />

<div class={{ calm }} bind:this={root}>
	<!-- eslint-disable-next-line svelte/no-at-html-tags -- our own names and markup -->
	{@html first}
</div>
```

Add to `site.css`: `.calm .who,.calm .who *{animation:none}`.

- [ ] **Step 6: `src/routes/+error.svelte`,** using the styles of the mockup's own empty search result (`.no`).

```svelte
<script lang="ts">
	import { page } from '$app/state';
	const name = $derived(page.route.id?.startsWith('/pokemon') ? page.params.slug : '');
</script>

<svelte:head><title>Not found | Dexterity</title><meta name="robots" content="noindex" /></svelte:head>

<div class="no lost">
	<h1>{page.status !== 404 ? 'This page did not load.' : name ? `No Pokémon matches “${name}”.` : 'There is no page at this address.'}</h1>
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
```

- [ ] **Step 7: Sitemap and robots**

```ts
// src/routes/sitemap.xml/+server.ts
import index from '#lib/data/index.json';
import { SITE } from '#lib/seo.ts';
import { _TYPES } from '../browse/[[type]]/+page.ts';

export const prerender = true;
export const GET = () => {
	const paths = ['/', '/browse', ..._TYPES.map((t) => '/browse/' + t), '/search', '/search/draw', '/search/sort', ...index.map((p) => '/pokemon/' + p.slug)];
	const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map((p) => `<url><loc>${SITE}${p}</loc></url>`).join('\n')}\n</urlset>\n`;
	return new Response(body, { headers: { 'content-type': 'application/xml' } });
};
```

```ts
// src/routes/robots.txt/+server.ts
import { SITE } from '#lib/seo.ts';

export const prerender = true;
export const GET = () =>
	new Response(`User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`, { headers: { 'content-type': 'text/plain' } });
```

Nothing links to these two, so add `prerender: { entries: ['*', '/sitemap.xml', '/robots.txt'] }` to the `sveltekit({...})` options.

- [ ] **Step 8:** Use `<Head>` on the landing (`HOME`), Browse (`browseMeta(data.type)`) and Search (`SEARCH[data.mode]`) pages. Record what the new tests ask PokeAPI for: `RECORD=1 npx playwright test --workers=1` (Git Bash). It only fetches what is missing. Run every check. Expected: PASS, and `grep -L 'rel="canonical"' $(find .cloudflare/output -name '*.html')` lists only `404.html`. Commit with `feat: prerendered Pokémon pages, sitemap and not found page`.

---

# Phase 3: Pokémon page

### Task 12: Port the stage and the page

**Files:** Generated `src/lib/engine/stage/**`, `src/lib/components/{detail,evolution,type-row}.ts`, `src/lib/components/pad/**` (the page imports the corner button); create `src/lib/components/Failed.svelte`; modify `+page.svelte`, `+layout.svelte`, `nav.ts`.

- [ ] **Step 1: Run the port**

```bash
node scripts/port.mjs reference src/lib engine/stage components/detail components/evolution components/type-row components/pad/data components/pad/store components/pad/forms components/pad/gif components/pad/mini components/pad/device
npm run format
```

Expected: exit 0, 12 files. The data pad arrives now because the page imports it, and is finished and tested in phase 5.

- [ ] **Step 2: Hand the running scene from one Pokémon to the next.** The page component stays while the address changes, so it decides what belongs on stage after every navigation. A form is part of that decision: links to regional forms, Back, and the evolution line can all change it without changing the species. The engine reports its own form changes through `form` and its arrow keys through `go`, and the page ignores both once a navigation has begun. (A shallow `goto` during a navigation would cancel it.) Replace `src/routes/pokemon/[slug]/+page.svelte` with:

```svelte
<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { afterNavigate, beforeNavigate } from '$app/navigation';
	import { navigating, page } from '$app/state';
	import { basics } from '#lib/components/basics.ts';
	import Failed from '#lib/components/Failed.svelte';
	import Head from '#lib/components/Head.svelte';
	import { NEO, OWN } from '#lib/data/look.ts';
	import { arrival, arriving, awake, swapForm, visit } from '#lib/nav.ts';
	import { pokemonMeta } from '#lib/seo.ts';
	import { theme } from '#lib/theme.ts';

	type Running = { ready: Promise<void>; destroy: () => void };

	let { data } = $props();
	let root: HTMLElement;
	// drawn once: after this the engine owns everything inside `root`
	const first = untrack(() => basics(data.entry));
	// on a direct visit the name is already on screen, so it does not arrive a second time
	const calm = !awake.yet;

	let failed = $state(false);
	let make: ((...a: any[]) => Running) | undefined;
	/** On stage now, and on its way in. The old scene keeps living until the new one takes over. */
	let living: Running | null = null;
	let coming: Running | null = null;
	let shown = { id: 0, form: 0 };
	let near = true;

	function show(id: number, form: number) {
		if (coming !== living) coming?.destroy();
		failed = false;
		shown = { id, form };
		const entering = !living;
		// a scene that is being left keeps drawing, but no longer writes addresses or answers keys
		const mine = () => coming === next && living === next && !navigating.to;
		const next: Running = make!(root, form || id, {
			near,
			entering,
			taken: () => {
				living?.destroy();
				living = next;
				if (!entering) root.classList.remove('calm');
				queueMicrotask(arrival.done);
			},
			form: (f: number) => {
				if (!mine()) return;
				shown.form = f;
				swapForm(f);
			},
			go: (to: number) => mine() && visit(to)
		});
		coming = next;
		next.ready.catch((e: unknown) => {
			console.warn(e);
			if (coming !== next) return;
			next.destroy();
			// after leaving another Pokémon it is still on stage: put the right one there
			living?.destroy();
			coming = living = null;
			// eslint-disable-next-line svelte/no-dom-manipulating -- everything inside `root` is the engine's
			root.innerHTML = basics(data.entry);
			const [neon, soft, ground, , mid] = (OWN as any)[id] ?? (NEO as any)[data.entry.types[0]];
			theme(neon, soft, ground, mid ?? `color-mix(in srgb,${ground} 58%,${neon})`);
			scrollTo(0, 0);
			failed = true;
			arrival.done();
		});
	}
	/** Puts on stage what the address and its history entry say, unless it is there already. */
	function sync() {
		if (!make) return;
		const { id, slug } = data.entry;
		const named = arriving.slug === slug ? arriving.form : 0;
		arriving.form = 0;
		const form = named || page.state.form || 0;
		if (id !== shown.id || form !== shown.form) show(id, form);
		if (named) swapForm(named);
	}

	beforeNavigate(() => void (near = scrollY < innerHeight * 0.5));
	afterNavigate(sync);
	onMount(() => {
		let gone = false;
		void Promise.all([
			import('#lib/components/detail.ts'),
			import('#lib/components/pulse.ts'),
			import('#lib/api/fallback.ts')
		]).then(([m]) => {
			if (gone) return;
			make = m.detail as any;
			sync();
		});
		return () => {
			gone = true;
			coming?.destroy();
			living?.destroy();
		};
	});
</script>

<Head meta={pokemonMeta(data.entry)} />

<div class={{ calm }} bind:this={root}>
	<!-- eslint-disable-next-line svelte/no-at-html-tags -- our own names and markup -->
	{@html first}
</div>

{#if failed}<Failed name={data.entry.name} retry={() => show(shown.id, shown.form)} />{/if}
```

- [ ] **Step 3: `Failed.svelte`**

```svelte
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
```

- [ ] **Step 4: The diagonal sweep from Browse, Search and the landing page.** The mockup starts a view transition when the new page is drawn. SvelteKit swaps the page earlier, so the layout must hold the old picture until the new one is up. Add to `nav.ts`:

```ts
/** Resolves when the Pokémon page has drawn itself, so the sweep reveals the finished page. */
export const arrival = {
	done: () => {},
	wait: () => new Promise<void>((ok) => {
		const t = setTimeout(ok, 1500);
		arrival.done = () => {
			clearTimeout(t);
			ok();
		};
	})
};
```

`src/routes/+layout.svelte` becomes:

```svelte
<script lang="ts">
	import '#lib/styles/fonts.css';
	import '#lib/styles/tokens.css';
	import '#lib/styles/site.css';
	import sora from '@fontsource-variable/sora/files/sora-latin-wght-normal.woff2?url';
	import { afterNavigate, beforeNavigate, disableScrollHandling, goto, onNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import type { Navigation, NavigationTarget } from '$app/navigation';
	import { onMount } from 'svelte';
	import Footer from '#lib/components/Footer.svelte';
	import Header from '#lib/components/Header.svelte';
	import { bindDialog } from '#lib/components/pad/dialog.ts';
	import { arrival, awake, moved, setNavigator } from '#lib/nav.ts';
	import { resetGround } from '#lib/theme.ts';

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
	onNavigate((n) => {
		if (!leaves(n) || !onPokemon(n.to)) return;
		// the engine moves to the top itself, in the same frame as it draws the next Pokémon
		if (onPokemon(n.from)) return disableScrollHandling();
		if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		const drawn = arrival.wait();
		return new Promise<void>((go) => {
			document.startViewTransition(async () => {
				go();
				await n.complete;
				await drawn;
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
```

- [ ] **Step 5: See it run.** Regional forms: from `/pokemon/raichu`, "Other forms" opens Alolan Raichu, and so does typing `/pokemon/10100`. Work through "Pokémon page" under "Behavior to keep" in `MAP.md` next to the mockup, with a graphics card and without (`--disable-gpu`). Check `/pokemon/charizard` (Mega X, Mega Y, Gigantamax), `/pokemon/pikachu`, `/pokemon/eevee` (eight evolutions), `/pokemon/snorlax` (Gigantamax), `/pokemon/garchomp` (Mega), `/pokemon/mewtwo`, `/pokemon/iron-valiant` (no evolution), `/pokemon/shedinja`, `/pokemon/pecharunt` (last), `/pokemon/bulbasaur` (first), and Dynamax on `/pokemon/dragapult`.

- [ ] **Step 6: Commit** with `feat: Pokémon page, ported from the mockup`.

### Task 13: Pokémon page tests

**Files:** Create `tests/e2e/pokemon.test.ts`, `tests/unit/matchups.test.ts`, `tests/unit/evolution.test.ts`; extend `scripts/compare.states.mjs`.

- [ ] **Step 1: `tests/e2e/pokemon.test.ts`**

```ts
import { expect, test } from './replay.ts';

// a form change on software WebGL can take this long
const SLOW = 40_000;

const ready = (page: any) =>
	page.waitForFunction(() => (window as any).__stage?.ready(), null, { timeout: 40_000 });
const calm = (page: any) =>
	page.waitForFunction(() => !(window as any).__stage.busy(), null, { timeout: SLOW });

test('draws the live page inside its request budget @every', async ({ page, api }) => {
	await page.goto('/pokemon/charizard');
	await ready(page);
	await expect(page.locator('.meta')).toContainText('Flame Pokémon');
	await expect(page.locator('.next7 b').last()).toHaveText('Squirtle');
	expect(api.length).toBeLessThanOrEqual(31);
	for (const q of ['.match7', '.battle7', '.evo7', '.games7', '.wild7', '.next7']) {
		await page.locator(q).scrollIntoViewIfNeeded();
		await page.waitForTimeout(500);
	}
	await expect(page.locator('.moves7 .mv7').first()).toBeVisible();
	await expect(page.locator('.line7 .st')).toHaveCount(3);
	await expect(page.locator('.eras button').first()).toBeAttached();
	expect(api.length).toBeLessThanOrEqual(62);
	expect(new Set(api).size).toBe(api.length);
});

test('a second visit makes no requests', async ({ page, api }) => {
	await page.goto('/pokemon/charizard');
	await ready(page);
	await page.waitForLoadState('networkidle');
	api.length = 0;
	await page.reload();
	await ready(page);
	await page.waitForTimeout(1_500);
	expect(api).toEqual([]);
});

test('Mega, Gigantamax and shiny change in place @webgl', async ({ page, api, isMobile }) => {
	void api;
	await page.goto('/pokemon/charizard');
	await ready(page);
	await calm(page);
	const press = async (name: string) => {
		if (isMobile && !(await page.locator('.forms.open').count())) await page.click('.fmb');
		await page.getByRole('button', { name, exact: true }).click();
	};
	await press('Mega X');
	await expect(page.locator('.who h1')).toContainText('Mega Charizard', { timeout: SLOW });
	await expect(page.locator('.types')).toContainText('Dragon');
	await expect(page).toHaveURL(/\/pokemon\/charizard$/);
	await calm(page);
	await press('Gigantamax');
	await expect(page.locator('.who h1')).toContainText('Gigantamax', { timeout: SLOW });
	await expect(page.locator('.meta')).toContainText('28.0 m');
	await calm(page);
	await press('Shiny');
	await expect(page.locator('.tog[data-s]')).toHaveAttribute('aria-pressed', 'true');
});

test('a regional form opens at its species, by link and by number', async ({ page, api }) => {
	void api;
	await page.goto('/pokemon/raichu');
	await ready(page);
	await page.locator('.evo7').scrollIntoViewIfNeeded();
	await page.locator('.gen.oth a').first().click();
	await expect(page.locator('.who h1').last()).toContainText('Alolan Raichu', { timeout: SLOW });
	await expect(page).toHaveURL(/\/pokemon\/raichu$/);
	await page.goto('/pokemon/10100');
	await expect(page.locator('.who h1').last()).toContainText('Alolan Raichu', { timeout: SLOW });
	await expect(page).toHaveURL(/\/pokemon\/raichu$/);
	await page.reload();
	await expect(page.locator('.who h1').last()).toContainText('Alolan Raichu', { timeout: SLOW });
});

test('the evolution line leads from a Mega back to the base form', async ({ page, api, isMobile }) => {
	void api;
	await page.goto('/pokemon/charizard');
	await ready(page);
	await calm(page);
	if (isMobile) await page.click('.fmb');
	await page.getByRole('button', { name: 'Mega X', exact: true }).click();
	await expect(page.locator('.who h1')).toContainText('Mega Charizard', { timeout: SLOW });
	await calm(page);
	await page.locator('.evo7').scrollIntoViewIfNeeded();
	await page.locator('.line7 a.cur').click();
	await expect(page.locator('.who h1').last()).not.toContainText('Mega', { timeout: SLOW });
});

test('Next wins over a form that is still changing', async ({ page, context, api, isMobile }) => {
	test.skip(isMobile, 'keyboard');
	void api;
	await page.goto('/pokemon/charizard');
	await ready(page);
	await calm(page);
	await page.waitForLoadState('networkidle');
	await context.route(/\/pokemon(-species)?\/7\/?$/, async (r) => {
		await new Promise((f) => setTimeout(f, 4_000));
		await r.fallback();
	});
	await page.evaluate(() => caches.delete('dexterity-poke-1'));
	await page.reload();
	await ready(page);
	await calm(page);
	await page.getByRole('button', { name: 'Mega X', exact: true }).click();
	await page.waitForTimeout(250);
	await page.keyboard.press('ArrowRight');
	await page.waitForURL('**/pokemon/squirtle', { timeout: SLOW });
	await expect(page.locator('.who h1').last()).toContainText('Squirtle', { timeout: SLOW });
	expect(await page.evaluate(() => JSON.stringify(history.state))).not.toContain('10034');
});

test('changing form keeps the place on the page', async ({ page, api, isMobile }) => {
	test.skip(isMobile, 'the forms sit under one button there');
	void api;
	await page.goto('/pokemon/charizard');
	await ready(page);
	await calm(page);
	await page.evaluate(() => scrollTo(0, 200));
	await page.getByRole('button', { name: 'Mega X', exact: true }).evaluate((b: HTMLElement) => b.click());
	await expect(page.locator('.who h1')).toContainText('Mega Charizard', { timeout: SLOW });
	expect(await page.evaluate(() => scrollY)).toBe(200);
});

test('Back returns to the same form', async ({ page, api, isMobile }) => {
	void api;
	await page.goto('/pokemon/charizard');
	await ready(page);
	await calm(page);
	if (isMobile) await page.click('.fmb');
	await page.getByRole('button', { name: 'Mega Y', exact: true }).click();
	await expect(page.locator('.who h1')).toContainText('Mega Charizard', { timeout: SLOW });
	await calm(page);
	await page.locator('.near a[rel=next]').click();
	await page.waitForURL('**/pokemon/squirtle');
	await expect(page.locator('.who h1').last()).toContainText('Squirtle');
	await page.goBack();
	await page.waitForURL('**/pokemon/charizard');
	await expect(page.locator('.who h1').last()).toContainText('Mega Charizard', { timeout: SLOW });
});

test('arrow keys move on, and quick presses settle on the last @webgl', async ({ page, api, isMobile }) => {
	test.skip(isMobile, 'keyboard');
	void api;
	await page.goto('/pokemon/charizard');
	await ready(page);
	await page.keyboard.press('ArrowRight');
	await page.waitForURL('**/pokemon/squirtle');
	await expect(page.locator('.who h1').last()).toContainText('Squirtle');
	await page.keyboard.press('ArrowRight');
	await page.waitForTimeout(80);
	await page.keyboard.press('ArrowRight');
	// during the wipe both names are on screen
	await expect(page.locator('.who h1').last()).toContainText(/Wartortle|Blastoise/, { timeout: SLOW });
	await expect(page.locator('.who h1')).toHaveCount(1, { timeout: SLOW });
	await expect(page.locator('.who h1')).toContainText(/Wartortle|Blastoise/, {
		timeout: 20_000
	});
	await ready(page);
	expect(await page.locator('.stage').count()).toBe(1);
});

test('when PokeAPI is down the basics stay, with a way to try again', async ({
	page,
	context,
	api,
	problems
}) => {
	void api;
	await context.route('https://pokeapi.co/**', (r) => r.abort());
	await page.goto('/pokemon/charizard');
	await expect(page.getByText('The live data for Charizard did not load.')).toBeVisible();
	await expect(page.locator('h1')).toContainText('Charizard');
	await context.unroute('https://pokeapi.co/**');
	const { replay } = await import('./replay.ts');
	await replay(context);
	await page.getByRole('button', { name: 'Try again' }).click();
	await expect(page.locator('.meta')).toContainText('Flame Pokémon', { timeout: SLOW });
	problems.length = 0;
});
```

- [ ] **Step 2: Matchups.** The page works them out from the API, the pad from its built-in chart. They must agree, and be right.

```ts
// tests/unit/matchups.test.ts
import { expect, test, vi } from 'vitest';
vi.stubGlobal('matchMedia', () => ({ matches: false }));
const { padEff } = (await import('../../src/lib/components/pad/forms.ts')) as any;

test.each([
	['rock', ['fire', 'flying'], 4],
	['ground', ['fire', 'flying'], 0],
	['water', ['fire', 'flying'], 2],
	['grass', ['fire', 'flying'], 0.25],
	['ghost', ['normal'], 0],
	['fairy', ['dragon', 'dark'], 4],
	['dragon', ['fairy'], 0],
	['steel', ['steel', 'fairy'], 1],
	['electric', ['water', 'ground'], 0]
])('%s against %j is %d', (attack, defense, times) => {
	expect(padEff(attack, defense)).toBe(times);
});
```

- [ ] **Step 3: Evolution text.** Pin the approved wording by recording what the mockup's own code says today.

```ts
// tests/unit/evolution.test.ts
import { expect, test } from 'vitest';
import { evo9Label } from '../../src/lib/components/evolution.ts';

const how = (d: object, name = 'x', from = 'y') =>
	(evo9Label as any)([{ trigger: { name: 'level-up' }, ...d }], { name, from, itemUrl: () => '', sym: () => '', color: () => '' });

test.each([
	['level', { min_level: 36 }],
	['stone', { trigger: { name: 'use-item' }, item: { name: 'water-stone' } }],
	['friendship at night', { min_happiness: 160, time_of_day: 'night' }],
	['trade holding', { trigger: { name: 'trade' }, held_item: { name: 'metal-coat' } }],
	['known move', { known_move: { name: 'rollout' } }],
	['upside down', { min_level: 30, turn_upside_down: true }],
	['stat balance', { min_level: 20, relative_physical_stats: 1 }]
])('%s', (_, d) => expect(how(d)).toMatchSnapshot());
```

Run once, open `tests/unit/__snapshots__/evolution.test.ts.snap`, and check each line against the mockup's Evolution section (Eevee, Charmander, Scyther, Lickitung, Inkay, Tyrogue).

- [ ] **Step 4: Comparison states.** Append to `STATES`:

```js
	{ name: 'pokemon', mock: '#/pokemon/6', site: '/pokemon/charizard', wait: 6000 },
	{ name: 'stats', mock: '#/pokemon/6', site: '/pokemon/charizard', wait: 5000, act: scrollTo('.power7') },
	{ name: 'matchups', mock: '#/pokemon/6', site: '/pokemon/charizard', wait: 5000, act: scrollTo('.match7') },
	{ name: 'moves', mock: '#/pokemon/6', site: '/pokemon/charizard', wait: 5000, act: scrollTo('.battle7'), allow: 0.06 },
	{ name: 'evolution', mock: '#/pokemon/133', site: '/pokemon/eevee', wait: 5000, act: scrollTo('.evo7') },
	{ name: 'games', mock: '#/pokemon/6', site: '/pokemon/charizard', wait: 5000, act: scrollTo('.games7') },
	{ name: 'wild', mock: '#/pokemon/6', site: '/pokemon/charizard', wait: 5000, act: scrollTo('.wild7') },
	{ name: 'onward', mock: '#/pokemon/6', site: '/pokemon/charizard', wait: 5000, act: scrollTo('.next7') },
	{
		name: 'gigantamax', mock: '#/pokemon/6', site: '/pokemon/charizard', wait: 6000,
		act: async (page, size) => {
			if (size === 'phone') await page.click('.fmb');
			await page.locator('.tog', { hasText: 'Gigantamax' }).click();
			await pause(page, 5000);
		}
	},
	{ name: 'living', mock: '#/pokemon/6', site: '/pokemon/charizard', wait: 9000, moving: true, allow: 0.5 }
```

The arena picks a random opponent, so `moves` allows more. `living` is for the eye only.

- [ ] **Step 5:** Record what the new tests ask PokeAPI for: `RECORD=1 npx playwright test --workers=1` (Git Bash). It only fetches what is missing. Then `npm test`, then `npm run compare`, then `GL=1 npm run compare pokemon gigantamax landing`. Look at every sheet. Fix what differs. Commit with `test: Pokémon page behavior, matchups and evolution text`.

### Task 14: Refactor the Pokémon page

One commit per step, tests and `npm run compare` after each.

- [ ] **Step 1: Motion.** In `stage.ts` read `motion.stage.*` for morph 800, ring 400, pull 1300, wipe 760, gather 760 and `GZ`, and in `type-row.ts` `motion.types.*` for 520, 140, 760, 400 and 260. `SNAP` becomes a function built from `motion.ease.snap`. In the page, `motion.stats.count` for 950 and `motion.arena.*` for the pauses of 700 and 1300. Find each with `grep -nE "\b(800|400|1300|760|520|140|260)\b" src/lib/engine/stage/stage.ts src/lib/components/type-row.ts` and change only the ones that are these durations.
- [ ] **Step 2: Split `detail.ts`** (1,300 lines) by section into `src/lib/components/pokemon/`: `page.ts` (creator, forms, cry, keys, hand-over), `markup.ts` (the template), `stats.ts`, `matchups.ts`, `moves.ts`, `evolution-line.ts`, `games.ts`, `wild.ts`, `onward.ts`. Each section exports `mount(ctx)` and returns `{ fill?(), end?() }`. `ctx` is `{ root, $, ok, when, home, species, form(), pal, types }` with `$ = (q, r = root) => r.querySelector(q)`. Bodies move unchanged.
- [ ] **Step 3: The stage gets the shape the handoff asks for.** `stage(P, C, flip, type, shiny, tier, from)` becomes `stage(root, { P, C, flip, type, shiny, tier, from })`, called with `root.querySelector('.stage')`, so its first line is `const box = root;`. Its `end` becomes `destroy`, here and in the page's own `stop`. The rest of what it returns (`change`, `give`, `prep`, `busy`, `calm`, `hue`, `pulse`, `live`, `prepared`) keeps its name. `engine/` and `components/pokemon/` use a local `$ = (q, r = root) => r.querySelector(q)`, so `grep -rnE "document\.(querySelector|getElementById)|import \{ \$" src/lib/components/pokemon src/lib/engine/stage src/lib/engine/landing` prints nothing.
- [ ] **Step 4:** Screenshot the page at both sizes plus a form change into `docs/shots/`, run `npm run perf pokemon next` against site and mockup, add both to `docs/performance.md`. Second "Show Amar" point.

---

# Phase 4: Browse and Search

### Task 15: Browse

**Files:** Generated `src/lib/components/browse.ts`; replace `src/routes/browse/[[type]]/+page.svelte`; test `tests/e2e/browse.test.ts`.

- [ ] **Step 1: Failing tests**

```ts
import { expect, test } from './replay.ts';

const count = (page: any) => page.locator('.bs output');

test('shows the roster inside its request budget @every', async ({ page, api }) => {
	await page.goto('/browse');
	await expect(count(page)).toHaveText('1,025');
	await expect(page.locator('.ti')).not.toHaveCount(0);
	expect(api.length).toBeLessThanOrEqual(20);
});
test('filters by type, region and form, two types at most', async ({ page, api }) => {
	void api;
	await page.goto('/browse');
	await expect(count(page)).toHaveText('1,025');
	await page.getByRole('button', { name: 'Fire', exact: true }).click();
	await expect(page).toHaveURL(/\/browse\/fire$/);
	const fire = await count(page).textContent();
	await page.getByRole('button', { name: 'Flying', exact: true }).click();
	expect(+(await count(page).textContent())!).toBeLessThan(+fire!);
	await page.getByRole('button', { name: 'Water', exact: true }).click();
	await expect(page.locator('.ft7 [aria-pressed=true]')).toHaveCount(2);
	await expect(page).toHaveURL(/\/browse\/flying$/);
});
test('a type address opens filtered, and Browse in the header clears it', async ({ page, api }) => {
	void api;
	await page.goto('/browse/ghost');
	await expect(page.locator('.ft7 [aria-pressed=true]')).toHaveText('Ghost');
	await page.getByRole('link', { name: 'Browse', exact: true }).click();
	await expect(page).toHaveURL(/\/browse$/);
	await expect(count(page)).toHaveText('1,025');
	await expect(page.locator('.ft7 [aria-pressed=true]')).toHaveCount(0);
});
test('Back returns to the same filters and place', async ({ page, api }) => {
	void api;
	await page.goto('/browse');
	await page.getByRole('button', { name: 'Water', exact: true }).click();
	await page.getByRole('button', { name: 'By number' }).click();
	await page.mouse.wheel(0, 2400);
	await page.waitForTimeout(600);
	const tile = page.locator('.ti').nth(30);
	await tile.scrollIntoViewIfNeeded();
	const y = await page.evaluate(() => scrollY);
	await tile.click();
	await page.waitForURL('**/pokemon/*');
	await expect(page.locator('.meta')).toContainText('No.');
	await page.goBack();
	await page.waitForURL('**/browse/water');
	await expect(page.getByRole('button', { name: 'By name' })).toBeVisible();
	await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(y - 40);
	expect(await page.evaluate(() => scrollY)).toBeLessThan(y + 40);
});
```

- [ ] **Step 2: Port and mount**

```bash
node scripts/port.mjs reference src/lib components/browse
npm run format
```

```svelte
<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import Failed from '#lib/components/Failed.svelte';
	import Head from '#lib/components/Head.svelte';
	import { browseMeta } from '#lib/seo.ts';

	let { data } = $props();
	let root: HTMLElement;
	let make = $state.raw<any>(null);
	let failed = $state(false);
	let now: { ready: Promise<void>; destroy: () => void } | null = null;

	function show(type: string) {
		now?.destroy();
		failed = false;
		root.dataset.type = type;
		const next = (now = make(root, type));
		next!.ready.catch((e: unknown) => {
			console.warn(e);
			if (now === next) failed = true;
		});
	}
	onMount(() => {
		let gone = false;
		void Promise.all([
			import('#lib/components/browse.ts'),
			import('#lib/components/pulse.ts'),
			import('#lib/api/fallback.ts')
		]).then(([m]) => {
			if (!gone) make = m.browse;
		});
		return () => {
			gone = true;
			now?.destroy();
		};
	});
	// a filter pressed on the page has already set data-type, so only outside changes rebuild it
	$effect(() => {
		const { type } = data;
		if (make && (!now || root.dataset.type !== type)) untrack(() => show(type));
	});
</script>

<Head meta={browseMeta(data.type)} />
<div bind:this={root}><h1 class="sr">Browse Pokémon</h1></div>
{#if failed}<Failed name="the roster" retry={() => show(data.type)} />{/if}
```

- [ ] **Step 3:** Record what the new tests ask PokeAPI for: `RECORD=1 npx playwright test --workers=1` (Git Bash). It only fetches what is missing. Run the tests, add comparison states `browse` (`#/browse/all`, `/browse`) and `browse-fire` (`#/browse/fire`, `/browse/fire`), compare at both sizes, commit with `feat: Browse, ported from the mockup`.

### Task 16: Search

**Files:** Generated `src/lib/engine/field/{atlas,search,sketcher}.ts`; create `eye.ts`, `eye.worker.ts`; replace `src/routes/search/[[mode]]/+page.svelte`; test `tests/e2e/search.test.ts`.

- [ ] **Step 1: Failing tests**

```ts
import { expect, replay, test } from './replay.ts';

const loaded = (page: any) =>
	page.waitForFunction(() => (window as any).__srch?.ready() >= 1000, null, { timeout: 60_000 });
const still = (page: any) =>
	page.waitForFunction(() => !(window as any).__srch.moving(), null, { timeout: 15_000 });

test('finds by name, number, type and color, and forgives a typo @every', async ({ page, api }) => {
	await page.goto('/search');
	await loaded(page);
	expect(api.length).toBeLessThanOrEqual(19);
	const out = page.locator('.sf output');
	await page.fill('#sq', 'char');
	await expect(out).toHaveText('7');
	await expect(page.locator('.lk a').first()).toHaveAttribute('aria-label', 'Charmander');
	await page.fill('#sq', 'pikachoo');
	await expect(page.locator('.lk a').first()).toHaveAttribute('aria-label', 'Pikachu');
	await page.fill('#sq', 'fire flying');
	await expect(out).not.toHaveText('');
	await page.fill('#sq', 'qqqqqq');
	await expect(page.locator('#sx .no')).toBeVisible();
	await page.fill('#sq', '25');
	await page.press('#sq', 'Enter');
	await page.waitForURL('**/pokemon/pikachu');
});
test('draws its own example first, then answers a drawing', async ({ page, api }) => {
	void api;
	await page.goto('/search/draw');
	await expect(page.locator('.pd p')).toHaveText('Your turn, draw here', { timeout: 40_000 });
	const b = (await page.locator('.pd canvas').boundingBox())!;
	await page.mouse.move(b.x + b.width * 0.3, b.y + b.height * 0.5);
	await page.mouse.down();
	for (let i = 0; i <= 24; i++)
		await page.mouse.move(
			b.x + b.width * (0.5 - 0.2 * Math.cos(i / 3.8)),
			b.y + b.height * (0.5 - 0.25 * Math.sin(i / 3.8))
		);
	await page.mouse.up();
	await expect(page.locator('.lk a')).not.toHaveCount(0, { timeout: 15_000 });
	await page.getByRole('button', { name: 'Undo' }).click();
	await expect(page.getByRole('button', { name: 'Undo' })).toBeDisabled();
});
test('rearranges seven ways and keeps its address', async ({ page, api }) => {
	void api;
	await page.goto('/search');
	await loaded(page);
	await page.getByRole('button', { name: 'Rearrange' }).click();
	await expect(page).toHaveURL(/\/search\/sort$/);
	for (const how of ['Color', 'Type', 'Region', 'Height', 'Speed and power', 'Number', 'All as one']) {
		const button = page.getByRole('button', { name: how, exact: true });
		await button.click();
		// the last one reads every picture first
		await expect(button).toHaveAttribute('aria-pressed', 'true', { timeout: 30_000 });
		// Height keeps gently moving on a wide screen
		if (how !== 'Height') await still(page);
	}
});
test('when PokeAPI is down it says so and can try again', async ({ page, context, api, problems }) => {
	void api;
	await context.route('https://pokeapi.co/**', (r) => r.abort());
	await page.goto('/search');
	await expect(page.getByText('The live data for Search did not load.')).toBeVisible();
	await context.unroute('https://pokeapi.co/**');
	await replay(context);
	await page.getByRole('button', { name: 'Try again' }).click();
	await page.fill('#sq', 'char');
	await expect(page.locator('.sf output')).toHaveText('7', { timeout: 20_000 });
	problems.length = 0;
});
test('Back returns to the same mode and arrangement', async ({ page, api }) => {
	void api;
	await page.goto('/search');
	await loaded(page);
	await page.fill('#sq', 'char');
	await still(page);
	await page.locator('.lk a').nth(2).click();
	await page.waitForURL('**/pokemon/charizard');
	await expect(page.locator('.meta')).toContainText('No. 6');
	await page.goBack();
	await expect(page.locator('#sq')).toHaveValue('char');
	await expect(page.locator('.sf output')).toHaveText('7');
});
test('on a phone the wall scrolls and types fold into groups', async ({ page, api, isMobile }) => {
	test.skip(!isMobile, 'touch layout');
	void api;
	await page.goto('/search/sort');
	await loaded(page);
	await page.getByRole('button', { name: 'Type', exact: true }).click();
	await still(page);
	const water = page.locator('.gh button', { hasText: 'Water' });
	await expect(water).toHaveAttribute('aria-expanded', /false|/);
	await water.click();
	await expect(water).toHaveAttribute('aria-expanded', 'true');
	await still(page);
	const [height] = await page.evaluate(() => (window as any).__srch.sh());
	expect(height).toBeGreaterThan(844);
	await page.locator('.ws').evaluate((e) => (e.scrollTop = 400));
	await water.click();
	await expect(water).not.toHaveAttribute('aria-expanded', 'true');
});
```

- [ ] **Step 2: Port, then the sketch matcher's worker**

```bash
node scripts/port.mjs reference src/lib engine/field
npm run format
```

```ts
// src/lib/engine/field/eye.worker.ts
import { file } from '#lib/files.ts';
import { sketcher } from './sketcher.ts';

const ready = fetch(file('match.bin')).then(async (r) => (sketcher as any)(await r.arrayBuffer()));
onmessage = async (e: MessageEvent<{ s: unknown; id: number }>) =>
	postMessage({ id: e.data.id, r: (await ready).match(e.data.s) });
```

```ts
// src/lib/engine/field/eye.ts
type Match = { id: number; s: number; flip: boolean; view: number };
let worker: Worker | undefined;
let last = 0;
let answer: ((r: Match[] | null) => void) | null = null;
/** Ranks every species against the strokes. Only the newest question is answered. */
export const EYE = (strokes: unknown, f: (r: Match[] | null) => void) => {
	answer = f;
	if (!worker) {
		worker = new Worker(new URL('./eye.worker.ts', import.meta.url), { type: 'module' });
		worker.onmessage = (e) => {
			if (e.data.id === last) answer?.(e.data.r);
		};
	}
	worker.postMessage({ s: strokes, id: ++last });
};
```

- [ ] **Step 3: Mount**

```svelte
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
```

- [ ] **Step 4:** Record what the new tests ask PokeAPI for: `RECORD=1 npx playwright test --workers=1` (Git Bash). It only fetches what is missing. Run the tests. One may fail here: the axe check of `/search/draw` on the phone, which Step 5 settles. Add comparison states: `search-name`, `search-results` (fill `#sq` with `char`), `search-draw` (wait 12000), `search-type` (click Type), `search-height`, `search-one` (All as one), and on the phone `search-type-open` (open Water). Also compare once at 1024 × 1366 with touch, the tablet layout. Commit with `feat: Search, ported from the mockup`.

- [ ] **Step 5: One change for touch, in its own commit** (`fix: color swatches meet the 24 px touch spacing`). On a phone the mockup's color swatches in Search by drawing sit 22 px apart, because the chosen one is twice as wide. WCAG 2.2 AA asks for 24. In the phone block of `site.css`, after `.ik [data-a]{min-width:44px;padding:0}`, add `.ik [data-c][aria-pressed=true]{flex:1.1}`. The chosen color still stands taller than the rest. List this under chosen defaults.

### Task 17: Name matching as its own module

**Files:** Create `src/lib/engine/field/match-name.ts`; test `tests/unit/match-name.test.ts`; modify `search.ts`.

- [ ] **Step 1: Failing test**

```ts
import { expect, test } from 'vitest';
import index from '../../src/lib/data/index.json';
import { near, matcher, slugify } from '../../src/lib/engine/field/match-name.ts';

const names = index.map((p) => p.name);
const words = { fire: (i: number) => index[i].types.includes('fire'), flying: (i: number) => index[i].types.includes('flying') };
const find = matcher(names.map(slugify), words);
const top = (q: string) => find(q)!.slice(0, 1).map((i) => names[i])[0];

test('spells names the way people type them', () => {
	expect(slugify('Farfetch’d')).toBe('farfetchd');
	expect(slugify('Mr. Mime')).toBe('mr-mime');
	expect(slugify('Flabébé')).toBe('flabebe');
	expect(slugify('Nidoran♀')).toBe('nidoran-f');
});
test('an exact name comes first, then names that start with it', () => {
	expect(top('mew')).toBe('Mew');
	expect(find('char')!.slice(0, 3).map((i) => names[i])).toEqual(['Charmander', 'Charmeleon', 'Charizard']);
});
test('forgives typos and swapped letters', () => {
	expect(top('pikachoo')).toBe('Pikachu');
	expect(top('bulbasuar')).toBe('Bulbasaur');
	expect(near('ab', 'ba')).toBe(1);
});
test('numbers work before the names are known', () => {
	const early = matcher(null, words);
	expect(early('25')!.map((i) => i + 1)).toContain(25);
	expect(early('pika')).toEqual([]);
});
test('numbers and words', () => {
	expect(top('#25')).toBe('Pikachu');
	expect(find('fire flying')!.map((i) => names[i])).toContain('Charizard');
	expect(find('')).toBeNull();
	expect(find('qqqqqq')).toEqual([]);
});
```

- [ ] **Step 2:** Move `near` and `find` out of `search()` unchanged. `matcher(slugs, words)` returns `find`; `slugify` is the replace chain inside `got()`. Numbers must keep working before the names load and when PokeAPI is down, so `search.ts` starts with `matcher(null, words)` and replaces it with `matcher(slugs, words)` when the names arrive. In the module, `all` is `Array.from({ length: 1025 }, (_, i) => i)`, and the original `if (!names) return []` becomes `if (!slugs) return []`, after the number check as it is today.

- [ ] **Step 3:** Run unit and search tests, commit with `refactor: name matching is its own tested module`. Then three more refactor commits, checked the same way: `motion.search.*` for 1400, 820, 1050, 600, 340, 640, 300, 380, 320 and the label's 800 and 600 (lines 216, 319, 457 to 526, 1358, 1461, 1489, 1523 and 1620 of the ported file); split `search.ts` (1,843 lines) into `layouts.ts` (grid, rows, cols, wall, many, tallTo), `groups.ts` (headers), `draw-pad.ts`, `sort.ts` and `search.ts`; and scope every query to `root`, with the creator changed to `search(root, { mode, failed })` returning `{ destroy }` like the other engines (update `/search` to match).

- [ ] **Step 4:** `npm run perf search sort browse`, site and mockup, into `docs/performance.md`.

---

# Phase 5: Data pad

### Task 18: Finish and test the pad

**Files:** Modify `src/lib/components/pad/store.ts`; test `tests/unit/pad-store.test.ts`, `tests/unit/odds.test.ts`, `tests/e2e/pad.test.ts`.

- [ ] **Step 1: Failing unit tests**

```ts
// tests/unit/pad-store.test.ts
import { beforeEach, expect, test, vi } from 'vitest';

let kept: Record<string, string>;
beforeEach(() => {
	kept = {};
	vi.stubGlobal('localStorage', { getItem: (k: string) => kept[k] ?? null, setItem: (k: string, v: string) => void (kept[k] = v) });
	vi.resetModules();
});
const open = () => import('../../src/lib/components/pad/store.ts');

test('starts empty, with a version', async () => {
	const { padStore, padSave } = await open();
	expect(padStore()).toEqual({ v: 1, app: 'catch', got: [], team: [] });
	padSave();
	expect(JSON.parse(kept['dexterity.pad']).v).toBe(1);
});
test('keeps saves made by the mockup, which had no version', async () => {
	kept['dexterity.pad'] = JSON.stringify({ app: 'team', got: [[6, 3, 0]], team: [6, 25] });
	const { padStore, padHas } = await open();
	expect(padStore()).toEqual({ v: 1, app: 'team', got: [[6, 3, 0]], team: [6, 25] });
	expect(padHas(6)).toEqual([6, 3, 0]);
});
test('survives damaged saves', async () => {
	kept['dexterity.pad'] = '{"got":[null,[9999,1,0],[1,1,0]],"team":"x"}';
	expect((await open()).padStore()).toEqual({ v: 1, app: 'catch', got: [[1, 1, 0]], team: [] });
	kept['dexterity.pad'] = 'not json';
	vi.resetModules();
	expect((await open()).padStore().got).toEqual([]);
});
```

```ts
// tests/unit/odds.test.ts
import { expect, test } from 'vitest';
import { throwOdds, wildOdds } from '../../src/lib/data/odds.ts';

test('the pad: a small ring helps, and a rare Pokémon is harder', () => {
	expect(throwOdds(45, 0)).toBeCloseTo(0.119, 3);
	expect(throwOdds(45, 1)).toBeCloseTo(0.306, 3);
	expect(throwOdds(3, 0)).toBeLessThan(throwOdds(45, 0));
});
test('in the wild: ball, health and sleep', () => {
	expect(wildOdds(45, 1, false, false)).toBeCloseTo(0.119, 3);
	expect(wildOdds(45, 2, true, true)).toBeCloseTo(0.876, 3);
	expect(wildOdds(3, 0, false, false)).toBe(1);
	expect(wildOdds(255, 2, true, true)).toBe(1);
});
```

- [ ] **Step 2:** `src/lib/data/odds.ts` takes the two formulas out of `device.ts` and the In the wild section, which then call it:

```ts
/** Chance that a throw in the pad catches. `rate` is the species' catch rate, `ring` runs from 0 (wide) to 1 (small). */
export const throwOdds = (rate: number, ring: number) => (((rate / 3) * (1 + 2.5 * ring)) / 255) ** 0.75;
/** Chance per throw in the games. `ball` is its multiplier, and 0 means it never fails. */
export const wildOdds = (rate: number, ball: number, low: boolean, asleep: boolean) =>
	ball ? Math.pow(Math.min(255, rate * ball * (low ? 0.95 : 1 / 3) * (asleep ? 2.5 : 1)) / 255, 0.75) : 1;
```

In `store.ts` add `v: 1,` as the first property of the object `padStore` builds. Run the unit tests. Expected: PASS.

- [ ] **Step 3: `tests/e2e/pad.test.ts`**

```ts
import { expect, test } from './replay.ts';

const open = async (page: any, isMobile: boolean) => {
	await page.goto('/pokemon/charizard');
	await page.waitForFunction(() => (window as any).__stage?.ready(), null, { timeout: 40_000 });
	const mini = page.locator('.mini');
	if (isMobile) {
		await expect(mini).toHaveClass(/tuck/, { timeout: 15_000 });
		await mini.locator('s').click({ force: true });
		await expect(mini).not.toHaveClass(/tuck/);
	}
	await mini.click();
	await expect(page.locator('#dlg')).toBeVisible();
};

test('opens, throws and saves @every', async ({ page, api, isMobile }) => {
	void api;
	await page.addInitScript(() => (Math.random = () => 0.01));
	await open(page, isMobile);
	await expect(page.locator('.p9ttl h2')).toHaveText('Charizard');
	await page.getByRole('button', { name: /Throw/ }).click();
	await expect(page.locator('.p9num b')).toHaveText('1', { timeout: 20_000 });
	expect(await page.evaluate(() => JSON.parse(localStorage.getItem('dexterity.pad')!).got[0][0])).toBe(6);
	await page.locator('.p9x').click();
	await expect(page.locator('#dlg')).toBeHidden();
	await expect(page.locator('.mini')).toHaveClass(/got/);
	await expect(page.locator('.mini')).toBeFocused();
});
test('Versus finds an opponent and names a winner', async ({ page, api, isMobile }) => {
	void api;
	await open(page, isMobile);
	await page.getByRole('button', { name: 'Versus' }).click();
	// the pad picks a first opponent by itself, and closes the list when it arrives
	const foe = page.locator('.p9pick input');
	await expect(foe).not.toHaveValue('', { timeout: 20_000 });
	await foe.fill('blast');
	await page.locator('.p9pick li').first().click();
	await expect(foe).toHaveValue('Blastoise', { timeout: 15_000 });
	await expect(page.locator('.p9say')).toHaveClass(/on/, { timeout: 30_000 });
	await expect(page.locator('.p9say')).toContainText(/Charizard|Blastoise/);
	await page.locator('.p9go').click();
	await expect(foe).not.toHaveValue('Blastoise', { timeout: 20_000 });
});
test('Team keeps six and shows gaps', async ({ page, api, isMobile }) => {
	void api;
	await page.addInitScript(() =>
		localStorage.setItem('dexterity.pad', JSON.stringify({ app: 'team', got: [], team: [25, 9] }))
	);
	await open(page, isMobile);
	await expect(page.locator('.p9bays .on')).toHaveCount(2);
	await page.locator('.p9go').click();
	await expect(page.locator('.p9bays .on')).toHaveCount(3);
	await page.getByRole('button', { name: 'Remove Pikachu' }).click({ force: true });
	await expect(page.locator('.p9bays .on')).toHaveCount(2);
});
test('Escape closes, and leaving through the pad moves on', async ({ page, api, isMobile }) => {
	void api;
	await page.addInitScript(() =>
		localStorage.setItem('dexterity.pad', JSON.stringify({ app: 'team', got: [], team: [25] }))
	);
	await open(page, isMobile);
	await page.keyboard.press('Escape');
	await expect(page.locator('#dlg')).toBeHidden();
	if (isMobile) return;
	await page.locator('.mini').click();
	await page.locator('.p9bays a', { hasText: 'Pikachu' }).click();
	await page.waitForURL('**/pokemon/pikachu');
	await expect(page.locator('#dlg')).toBeHidden();
	await expect(page.locator('.who h1').last()).toContainText('Pikachu', { timeout: 20_000 });
});
```

- [ ] **Step 4:** Record what the new tests ask PokeAPI for: `RECORD=1 npx playwright test --workers=1` (Git Bash). It only fetches what is missing. Run the tests. Add comparison states for the three apps (open the pad with a click on `.mini`, seeded through `localStorage`), compare, fix, commit with `feat: data pad`. Then two refactor commits: `motion.pad.*`, `motion.dock.*` and `motion.ease.*` for every value in `device.ts` and `mini.ts` that `motion.ts` lists, after which `grep -rnE "duration: ?[0-9]|cubic-bezier" src/lib --include=*.ts | grep -v "lib/motion.ts"` prints nothing; and `device.ts` (1,677 lines) split into `device.ts`, `catch.ts`, `versus.ts`, `team.ts`, `sparks.ts` and `figure.ts`. Load `device.ts` with a dynamic import on the first pointer over or focus of the corner button, so the page does not carry it.

- [ ] **Step 5:** Screenshots into `docs/shots/`. Third "Show Amar" point.

---

# Phase 6: Cleanup and launch readiness

### Task 19: Styles beside their pages

- [ ] **Step 1:** Split `site.css` into `styles/base.css` (reset, header, footer, logo, `.sr`, `dialog` backdrop, the press pulse, `.no` which the not found page shares with Search, and `.plate`, `.sym` and `.ts`, which Browse shares with the Pokémon page), `engine/landing/landing.css`, `components/browse.css`, `components/pokemon/pokemon.css` (the page sections and evolution tips `.et*`), `components/pad/pad.css`, `engine/field/search.css`, each imported by its route's `+page.svelte`. Keep rule order inside each file.

Two rules need care. The mockup defines `.gh` twice: once for the ghost of the previous Pokémon and once for Search's group headers, and the second one also reached the ghost (`left:12px;right:22px`). Rename the ghost to `.ghost` and keep the computed result that was approved. The block that starts at `.gh{position:absolute;inset:0;z-index:2` is repeated 11 times: keep one.

- [ ] **Step 2:** Find rules nothing uses. Run every comparison state plus the end-to-end suite with Chromium's CSS coverage (`page.coverage.startCSSCoverage()`), list selectors never matched, and remove those that also have no match in `src/` by text search. Known leftovers: `.pill`, `#wall`, `#wpin`, `#tip`, `#bar`, `.arena img.giant`, `.near img` rules only if unused.

- [ ] **Step 3:** `npm run compare` for every state at both sizes. Expected: all `ok`. Commit with `refactor: styles live beside their pages`.

### Task 20: Types

- [ ] **Step 1:** Write `src/lib/api/types.ts` with the PokeAPI shapes that are read (`Pokemon`, `Species`, `Chain`, `TypeInfo`, `Move`, `Ability`, `Encounter`), and use them in `get<T>()` calls.
- [ ] **Step 2:** Remove `// @ts-nocheck` one module at a time, smallest first, running `npm run check` after each. Engine internals may keep short names and `any` for graphics scratch data. Every exported function gets full types.
- [ ] **Step 3:** `grep -rl "ts-nocheck" src` prints nothing. Delete `scripts/port.mjs` and `scripts/port.config.mjs`, and uninstall `acorn` and `eslint-scope`. Commit with `refactor: every module is typed`.

### Task 21: Sharing images

- [ ] **Step 1: `scripts/make-share.mjs`** opens one page in Chromium, sets the name, number, type symbols and colors, and saves a 1200 × 630 JPEG per page to `static/share/` (git-ignored). The card is the site's own graphics: the ground gradient, the moon circle, the type symbol from `GL`, the name in Sora 300 with the neon glow, the type plates and the logo. No Pokémon artwork.

```js
import fs from 'node:fs';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
const { NEO, OWN, GL } = await vite.ssrLoadModule('/src/lib/data/look.ts');
const index = JSON.parse(fs.readFileSync('src/lib/data/index.json', 'utf8'));
await vite.close();

const font = fs.readFileSync('node_modules/@fontsource-variable/sora/files/sora-latin-wght-normal.woff2').toString('base64');
const logo = fs.readFileSync('reference/assets/logo.svg', 'utf8');
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const sym = (t, extra = '') => `<svg viewBox="0 0 24 24" ${extra}><path fill="currentColor" fill-rule="evenodd" d="${GL[t]}"/></svg>`;
const card = ({ title, small, types = [], colors }) => {
	const [neon, soft, ground, , mid] = colors;
	const size = Math.min(150, 1040 / (Math.max(...title.split(' ').map((w) => w.length), title.length / 2) * 0.56));
	return `<style>@font-face{font-family:Sora;src:url(data:font/woff2;base64,${font})}
*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;overflow:hidden;position:relative;color:#fff;font:400 30px/1.3 Sora;--mid:${mid ?? `color-mix(in srgb,${ground} 58%,${neon})`};background:linear-gradient(#03060f,color-mix(in srgb,var(--mid) 60%,${ground}) 84%,#03060f 85%)}
.moon{position:absolute;right:-40px;top:-60px;width:620px;height:620px;border-radius:50%;background:color-mix(in srgb,var(--mid) 80%,${neon});opacity:.75}
.mark{position:absolute;right:70px;top:50px;width:400px;color:${neon};opacity:.5}.logo{position:absolute;left:72px;top:60px}.logo svg{height:64px;width:auto}
.t{position:absolute;left:72px;right:72px;bottom:72px}h1{font-weight:300;font-size:${size}px;line-height:1.02;letter-spacing:-.055em;margin-bottom:26px;text-shadow:0 0 5px ${soft},0 0 20px ${neon},0 0 64px ${neon}}
.r{display:flex;gap:12px;align-items:center}.p{display:flex;align-items:center;gap:12px;padding:10px 30px 10px 26px;color:#03060f;clip-path:polygon(16px 0,100% 0,calc(100% - 16px) 100%,0 100%)}.p svg{width:32px;height:32px}</style>
<div class="moon"></div>${types[0] ? sym(types[0], 'class="mark"') : ''}<div class="logo">${logo}</div><div class="t"><h1>${title}</h1><div class="r">${types.map((t) => `<span class="p" style="background:${NEO[t][0]}">${sym(t)}${cap(t)}</span>`).join('')}<span>${small}</span></div></div>`;
};
const blue = ['#39adff', '#b8f8ff', '#002268', '', '#1a4fa0'];
const cards = [
	['home', { title: 'Dexterity', small: 'The living Pokédex', colors: blue }],
	['browse', { title: 'Browse all 1,025', small: 'Dexterity, the living Pokédex', colors: blue }],
	['search', { title: 'Search by name', small: 'Dexterity, the living Pokédex', colors: blue }],
	['search-draw', { title: 'Search by drawing', small: 'Dexterity, the living Pokédex', colors: blue }],
	['search-sort', { title: 'Rearrange them all', small: 'Dexterity, the living Pokédex', colors: blue }],
	...Object.keys(NEO).map((t) => ['browse-' + t, { title: cap(t) + ' type', small: 'Dexterity, the living Pokédex', types: [t], colors: NEO[t] }]),
	...index.map((p) => [p.slug, { title: p.name, small: 'No. ' + p.id, types: p.types, colors: OWN[p.id] ?? NEO[p.types[0]] }])
];
fs.mkdirSync('static/share', { recursive: true });
const browser = await chromium.launch();
const pages = await Promise.all(Array.from({ length: 6 }, () => browser.newPage({ viewport: { width: 1200, height: 630 } })));
let next = 0;
await Promise.all(pages.map(async (page) => {
	while (next < cards.length) {
		const [name, c] = cards[next++];
		await page.setContent(card(c));
		await page.evaluate(() => document.fonts.ready);
		await page.screenshot({ path: `static/share/${name}.jpg`, type: 'jpeg', quality: 78 });
	}
}));
await browser.close();
console.log(cards.length, 'cards');
```

Check the shape of `GL` first: if an entry is a full path list and not one `d` string, use the port's own `sym(t)` from `components/plate.ts` instead.

- [ ] **Step 2:** Run it. Look at `home.jpg`, `charizard.jpg`, `fletchinder.jpg`, `mr-mime.jpg` and `browse-ghost.jpg`. Add `"share": "node scripts/make-share.mjs"` and `"release": "node scripts/check-site.mjs && npm run share && npm run build"` to the scripts, with

```js
// scripts/check-site.mjs
import fs from 'node:fs';

const { url } = JSON.parse(fs.readFileSync('site.json', 'utf8'));
if (!/^https:\/\/[^/]+$/.test(url)) {
	console.error('Set "url" in site.json to the public address first, for example https://dexterity.<account>.workers.dev');
	process.exit(1);
}
```

 Total files must stay under 20,000 (about 2,200). Commit with `feat: sharing images from the site's own graphics`.

### Task 22: Accessibility and headers

- [ ] **Step 1:** Extend the axe test with states: a Pokémon page scrolled through all sections, the forms menu open on a phone, the pad open on each app, search results, a type group open, the not found page. Fix every violation without changing the approved look.
- [ ] **Step 2:** Keyboard walk on each route: every control reachable, focus visible, Escape closes, focus returns. Touch targets: list every `a` and `button` on a phone whose box is under 44 px in either direction and enlarge its hit area with a transparent pseudo element.
- [ ] **Step 3:** Security policy: the end-to-end suite already fails on a policy error. Add a test that no built page contains `unsafe-eval` and that `_headers` in the output holds the root rules and the immutable rule.

### Task 23: Optimization scan

The gate from Task 8 applies to every page. Measure first, change only what misses a target, and measure again.

- [ ] **Step 1: Measure the matrix** into `docs/performance.md`:

| Where | How |
|---|---|
| 3440 × 1440, no graphics card, every page at rest and changing | `npm run perf`, site and mockup |
| Phone, 4 times and 6 times slower CPU | `npm run perf`, then with `rate` 6 |
| Firefox and WebKit | A copy of `frames()` in a Playwright script for both engines |
| Layout shift under 0.05, both sizes, every page | `npm run perf` |
| First load on 4G: LCP under 2.5 s | CDP `Network.emulateNetworkConditions` at 9 Mbit/s, 170 ms, CPU 4x |
| JavaScript on the landing page | Under 90 KB gzipped |
| Memory | Heap after 1, 10 and 20 rounds of landing, Browse, Search, three Pokémon. It must level off |
| Idle work | With the tab hidden or the canvas scrolled away, no `requestAnimationFrame` calls in 3 s |
| Low memory and Data Saver | `navigator.deviceMemory` 2 and `saveData` on |

- [ ] **Step 2: Fix what misses, in this order,** each its own commit with before and after numbers:
  1. A loop that keeps running while hidden: stop it on `visibilitychange` and through its `IntersectionObserver`.
  2. Memory that grows: release WebGL contexts with `WEBGL_lose_context` in `destroy`, end workers, empty the figure cache.
  3. Slow frames without a graphics card: lower the drawing scale the way the landing engine already does (`q_`, down to 0.6), never the frame rate. On the landing page itself that rule does not fire at 3440 × 1440: it waits for frames over 19.5 ms **and** more than 9 ms of script, and here the time goes to putting pixels on screen, which script timing cannot see. A review run measured about 51 fps, for the mockup too. Let the rule also fire when frames stay slow while the canvas holds more than 3.5 million pixels, but first measure the screen's own rate for 30 frames before the engine starts, so a 50 Hz screen is not mistaken for a slow one. If a page still misses 60 after this, report the number to Amar as open.
  4. Layout shift over 0.05 at either size: give the element that moves its size before it enters the page.
  5. Slow phones: cap the pixel ratio of the stage and the search field at 2, and at 1.5 when `hardwareConcurrency` is 4 or less.
  6. Data Saver or 2 GB of memory: skip preloading neighbors and the next two landscapes until asked for.
  7. Weight: split code that a first view does not need.
  8. Slow canvas readback on some graphics drivers: give the scratch canvases that are only read (`tc` in `atlas.ts`, the outline canvas in `search.ts`) `getContext('2d', { willReadFrequently: true })`.
- [ ] **Step 3:** Everything a slow machine gets must look like the approved still or a slightly softer version of it. Run every test and comparison again.

### Task 24: Finish

- [ ] **Step 1:** Run `npm run lint`, `npm run check`, `npm test`, `npm run share`, `npm run build`. All pass with no console errors. `npm run release` stops and asks for the address, as it should.
- [ ] **Step 2:** Go through "Behavior to keep" in `MAP.md` line by line against the site, and tick each in `docs/checklist.md` with how it was checked.
- [ ] **Step 3:** Write `README.md`: what it is, how to run, test, compare and measure, how to change motion values, how to deploy (`npm run release && npx cf deploy`), what to change when a domain is chosen (`site.json`).
- [ ] **Step 4:** Commit. **Do not deploy and do not push.** Report to Amar: what to open, what to look for, screenshots, defaults chosen, the account's workers.dev address to put in `site.json`, and what still needs a real phone.
