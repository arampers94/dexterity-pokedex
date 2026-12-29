# Dexterity

A cinematic Pokédex, built with SvelteKit 3 and prerendered for Cloudflare. Data comes from [PokeAPI](https://pokeapi.co) and pictures from its sprites repository, both at runtime.

## Run it

```
npm install
npm run dev
```

| Command                                               | What it does                                                              |
| ----------------------------------------------------- | ------------------------------------------------------------------------- |
| `npm run check`, `npm run lint`                       | Types, formatting and lint                                                |
| `npm test`                                            | Unit tests, then Playwright on desktop, phone, Firefox and WebKit         |
| `npm run build`                                       | The finished site                                                         |
| `npm run build:test`, then `node scripts/compare.mjs` | Compares every state with the mockup, side by side in `.compare/`         |
| `npm run build:test`, then `node scripts/perf.mjs`    | Frames per second and layout shift                                        |
| `RECORD=1 npx playwright test --workers=1`            | Records PokeAPI answers a new test needs                                  |
| `npm run release`                                     | Builds for publishing. Refuses until `site.json` holds the public address |

## Where things are

- `reference/mockup.html` is the approved design. It wins every argument about look or motion, and nothing in `reference/` is edited.
- `src/lib/engine/` holds the scenes (landing, Pokémon stage, search field), in plain TypeScript.
- `src/lib/components/` holds the page builders and the data pad.
- `src/lib/motion.ts` holds every duration and easing. The dev server shows a panel for tuning them.
- `src/lib/data/` holds what ships with the site. `scripts/make-index.mjs` writes the Pokémon lists.
- `docs/performance.md` has the measurements. `HANDOFF.md` has the full brief.

An unofficial fan project. Pokémon and Pokémon character names are trademarks of their owners.
