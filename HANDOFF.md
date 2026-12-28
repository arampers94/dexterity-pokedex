# Dexterity: build handoff

Written December 28, 2026. The design is approved. The job is to turn one 2.5 MB HTML mockup into a production SvelteKit site that looks and moves the same.

## Start here

1. Open `reference/mockup.html` in a browser and use it for ten minutes, once at desktop width and once at phone width.
2. Read this file, then `reference/MAP.md`.
3. Build phase 0 and phase 1, then stop and show Amar.

| Path | What it is |
|---|---|
| `CLAUDE.md` | Rules for every session |
| `HANDOFF.md` | This file |
| `reference/mockup.html` | The approved design, fully working |
| `reference/src/` | The same code cut into 13 parts, with styles and the page shell |
| `reference/assets/` | Landscapes, WebAssembly, sketch data, logo and favicon, already decoded |
| `reference/screens/` | Every page at desktop (1440 × 810) and phone (390 × 844) |
| `reference/MAP.md` | What each part does, needs, and must not lose |

## Decisions already made

| Topic | Decision |
|---|---|
| Framework | SvelteKit 3 with Svelte 5, in this new repo |
| Hosting | Cloudflare Workers static assets |
| Animation engines | Move over as they are, then clean up |
| Pokémon data | Live from PokeAPI in the visitor's browser |
| Version 1 scope | The pages in the mockup, nothing extra |
| Later, not now | Case study page, booking link, "Meet your match" quiz |

## Pages

| Route | Mockup address | What it is |
|---|---|---|
| `/` | `#/` | Landing: six silhouettes take turns behind the wordmark, with a "Who's that Pokémon?" box. Hero only, nothing below it. |
| `/browse` | `#/browse/all` | Roster of 1,025 with type, region and form filters |
| `/browse/[type]` | `#/browse/fire` | The same page, filtered |
| `/search` | `#/search/name` | One living field of every Pokémon, searched by name |
| `/search/draw` | `#/search/draw` | Draw a shape, get the closest Pokémon |
| `/search/sort` | `#/search/sort` | Rearrange by color, type, region, height, speed and power, number, or one shape |
| `/pokemon/[slug]` | `#/pokemon/6` | Stage, then Stats, Abilities, Matchups, Moves, Evolution, Through the games, In the wild |

- The slug is the species name, such as `/pokemon/charizard`. A number (`/pokemon/6`) must also work and end at the name.
- Mega, Dynamax, Gigantamax and shiny change in place and keep the same address, as in the mockup.
- The data pad (Catch, Versus, Team) is a dialog opened from any Pokémon page.
- Back must return to the same scroll position, filters, search mode and open groups, as the mockup does.

## Technical requirements

### Stack

Versions are what npm listed as latest on December 28, 2026. Use these or newer within the same major version.

| Package | Version | Note |
|---|---|---|
| Node | 22.19 or newer | SvelteKit needs 22.17, wrangler needs 22.19 |
| `@sveltejs/kit` | 3.7 | |
| `svelte` | 5.63 | Runes only |
| `vite` | 8.4 | |
| `@sveltejs/vite-plugin-svelte` | 7.4 | |
| `typescript` | 6.0, as `sv create` installs | Strict mode |
| `@sveltejs/adapter-cloudflare` | 10.1 | |
| `wrangler` | 4.177 | |
| `@fontsource-variable/sora` | 6.0 | Self-hosted. Remove the Google Fonts link. |
| `vitest` | 5.1 | |
| `@playwright/test`, `@axe-core/playwright` | 1.66, 4.14 | |

Set up with `npx sv create . --template minimal --types ts --no-add-ons --install npm`, then swap `adapter-auto` for `adapter-cloudflare`. If the tool objects to a folder that already has files, create it elsewhere and move the result in. Add the Svelte docs server with `claude mcp add -t stdio -s project svelte -- npx -y @sveltejs/mcp`.

No UI kit, CSS framework, animation library, state library or 3D library. The mockup needs none of them. Styles are plain CSS: shared tokens in `src/lib/styles/tokens.css`, the rest beside its component.

### SvelteKit 3

These changed from version 2 and are easy to get wrong:

- There is no `svelte.config.js`. Options, including the adapter, go in `sveltekit({ ... })` inside `vite.config`.
- `$lib` is gone. Declare `#lib` and `#lib/*` under `imports` in `package.json`. Imports need their file extension.
- `$app/stores` is gone. Use `$app/state`, so `page` rather than `$page`. `$app/environment` is now `$app/env`.
- `page.url` is read only.
- `base`, `assets` and `resolveRoute` are gone from `$app/paths`. Use `resolve` and `asset`.
- Reading `url.searchParams` while prerendering is an error.

Full list: https://svelte.dev/docs/kit/migrating-to-sveltekit-3

### Rendering and hosting

- Prerender every page. `/pokemon/[slug]` exports `entries()` for all 1,025 species, and `/browse/[type]` for all 18 types.
- The site needs no server code, so deploy static assets only: `adapter({ worker: false })`. This setup was test built on December 28, 2026 with 1,025 prerendered pages. It took about 4 seconds, and the result lands in `.cloudflare/output`. Cloudflare charges nothing for static asset requests and allows 20,000 files on the free plan.
- Prerendered Pokémon HTML holds what can be known without PokeAPI: name, number, types, height, title, description and canonical address. This comes from a small committed file, `src/lib/data/index.json`, made by a script in `scripts/`. The browser then fills in the rest live.
- Handle numeric addresses and unknown names in the 404 fallback page: send a valid number to its name, and show a designed "not found" state otherwise.
- The adapter docs now describe `cloudflare.config.ts` in place of `wrangler.jsonc`, while Cloudflare's own pages still show Wrangler files. Follow the adapter docs for the version you install.
- Set long cache headers on hashed files and a strict Content Security Policy. It must allow `wasm-unsafe-eval`, `blob:` workers, `pokeapi.co`, `cdn.jsdelivr.net` and `raw.githubusercontent.com`. It must not allow `unsafe-eval`.

### Data

- All PokeAPI calls go through one typed module, `src/lib/api/poke.ts`. It removes duplicate requests in flight and retries once.
- PokeAPI's fair use rules ask you to cache what you request. Keep responses in the browser's Cache Storage: serve the stored copy at once, and refresh it in the background when it is older than 7 days.
- Request counts measured in the mockup are the ceiling: landing 1, Browse 20, Search 19, a Pokémon page about 30 before scrolling and 50 to 62 after. A repeat visit within 7 days makes none.
- 18 of those are the type lists, repeated on Browse, Search and every Pokémon page. With the cache they are fetched once.
- Art, sprites and cries load from jsDelivr first and GitHub second, as in the mockup. Pin the sprites address to a commit instead of `@master`, so new art cannot break the silhouettes or sketch matching.
- If PokeAPI is down, the page still shows its prerendered content, plus one line saying what failed and a retry button.
- Data pad saves stay in `localStorage` under `dexterity.pad`. Keep the shape and add a version number.

### Structure

```
src/lib/api/            PokeAPI client, cache, types
src/lib/data/           index.json, names, regions, games, type chart
src/lib/engine/landing/ landing scene and its workers
src/lib/engine/stage/   air (WebGL2), figure, ring, morph, outlines
src/lib/engine/field/   search atlas, crowd, layouts, sketch matcher
src/lib/components/     type plates, pad, evolution, moves, header
src/lib/motion.ts       every duration and easing
src/routes/
static/                 landscapes, wasm, icons
```

Each engine is plain TypeScript with no Svelte inside. It exposes one function, `create(root, options)`, that returns `{ destroy, ... }`. A component creates it in `onMount` and destroys it on the way out. Engines never look outside `root`, and never run during prerendering. While porting, `// @ts-nocheck` is fine. It must be gone by the end of phase 6.

### Performance

| Measure | Target |
|---|---|
| Landing, 3440 × 1440, hardware acceleration off | 60 fps or more, no frame over 50 ms after start |
| Pokémon page and Search on the same machine | 60 fps, including during changes |
| Landing on a mid-range phone | 60 fps |
| "Next" on the landing page | Starts within 100 ms |
| Largest Contentful Paint, 4G phone | Under 2.5 s |
| Layout shift | Under 0.05 |
| JavaScript before the landing page can be used | Under 90 KB gzipped (the framework is about 36 KB and the landing engine 27 KB) |

- Split code by route. The landing page must not load the Pokémon, Search or pad code.
- Load one landscape at first, wide or tall to suit the screen, and the next ones while idle.
- Keep both landing tiers: WebAssembly for every machine, WebGL2 only when a real graphics card is present.
- Every loop stops when its canvas is off screen or the tab is hidden.

### Accessibility

- WCAG 2.2 AA. No axe violations on any route.
- Everything works by keyboard, with visible focus. The canvas search results keep their real links on top.
- `prefers-reduced-motion` gives still pictures everywhere. The mockup already does this, so keep it.
- Touch targets are at least 44 px.

### Browsers

The latest two versions of Chrome, Edge, Firefox and Safari, plus iOS Safari and Chrome on Android. Where WebGL2 is missing, the still version of each scene shows and nothing else changes.

### Search engines, sharing and legal

- Each page has its own title, description, canonical address and sharing image. Make sharing images from the site's own graphics and type, without Pokémon artwork. Add a sitemap.
- Keep the footer line that says this is an unofficial fan project and names the trademark owners. Keep the "Pokédex powered by PokeAPI" link.
- No ads, payments or sales on the site.

### Tests

- **Unit:** name search and typo matching, type matchups, catch odds, evolution text, the API cache.
- **Playwright, desktop and phone:** each route loads, all three search modes, the phone wall and its groups, form changes, next and previous, pad open and close, back restores state.
- **Pictures:** compare each route with `reference/screens/`. Turn on reduced motion for stable pictures, and take a fresh reference from the mockup in the same mode.
- **No network in tests.** Record PokeAPI and art responses once, then replay them.
- **WebGL without a graphics card:** start Chrome with `--use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist` and set `window.__forceGL = 1` before load. Keep that switch in development builds only.

## Phases

Finish each phase, run the checks, commit, then go on. Stop and show Amar where marked.

| Phase | Build | Finished when |
|---|---|---|
| 0. Setup | Git repo, SvelteKit, lint, tests, tokens, Sora, header with logo, footer, empty routes, CI | All checks pass on empty pages |
| 1. Landing | Both tiers, six Pokémon, guess box, controls | Matches the mockup and meets the frame rate target. **Show Amar.** |
| 2. Data | API module, cache, `index.json`, prerendered Pokémon pages | Real pages with real text, and a second visit makes no requests |
| 3. Pokémon page | Stage, forms, shiny, cry, then every section | Matches the mockup in every state in MAP.md. **Show Amar.** |
| 4. Search and Browse | Browse, then the three search modes, then phone wall and groups | Matches on desktop, tablet and phone |
| 5. Data pad | Catch, Versus, Team, saves, phone tab | Matches the mockup. **Show Amar.** |
| 6. Cleanup and launch | Remove dead code, finish types, sharing images, headers, audits | Every target above is met. **Ask before the first public deploy.** |

## Known risks

- **Not tested on real phones.** Phone and tablet work was checked in emulation only. Test early on a real iPhone, above all the search wall: the browser scrolls it while a canvas follows, so fast flicks may show a small lag between headers and sprites.
- **Frame rate.** Amar measured about 72 fps on his ultrawide, never under 60, for the landing page. Nobody has measured the Pokémon page or Search there.
- **Hidden dependencies.** The parts share globals. The Pokémon stage uses `window.dex`, which the landing engine creates. MAP.md lists these.
- **A page change that keeps the stage.** Moving from one Pokémon to the next hands the running scene over so the new world can wipe across it. SvelteKit reuses the component when only the slug changes, so handle that change on purpose and do not remount.

## Open questions

Use the default unless Amar says otherwise.

| Question | Default |
|---|---|
| Web address | Free `workers.dev` address until he picks a domain |
| Live tuning panel for motion and glow (DialKit), development only | Yes, in phase 1, reading from `motion.ts`. Small tweaks were the slowest part of the design work. |
| Analytics | None |
| Form action menu on tablets and desktop | Phones only, as in the mockup |
| Name search for "Dexterity" as a trademark | Amar's call, before a public launch |
