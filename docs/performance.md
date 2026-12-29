# Performance

Measured 28 December 2026 on one Windows desktop. Run it again with `npm run build:test`, then `node scripts/perf.mjs` (the options are at the top of the file). Close other programs first: one busy program is enough to spoil a run.

## Wide desktop, 3440 × 1440, hardware acceleration off

Frames per second while the page is changing. At rest, every page holds 60 except the landing page, whose scene never rests.

| Action | Site | Mockup | Layout shift, site | Layout shift, mockup |
|---|---|---|---|---|
| Landing, next Pokémon | 56 | 57 | 0 | 0.237 |
| Pokémon page, next | 52 | 35 | 0 | 0.437 |
| Pokémon page, form change | 43 | 33 | 0.028 | 0.297 |
| Pokémon page, scroll | 60 | 59 | 0.028 | 0.269 |
| Search, typing a name | 57 | 60 | 0 | 0.001 |
| Search, sort | 58 | 27 | 0 | 0 |
| Browse, scroll | 59 | 57 | 0.015 | 0.127 |

The target is 60 everywhere. Form changes and Next on the Pokémon page miss it on this setup. Next has one frame of about 180 ms at the cut, while the new scene is painted.

## Phone, 390 × 844 at 3x, processor slowed 4 times, graphics card on

| Action | Site | Mockup |
|---|---|---|
| Landing, first seconds | 28 | 26 |
| Landing, after 8 to 12 s | 52 to 56 | 30 |
| Pokémon page, next | 44 | 44 |
| Pokémon page, form change | 49 | 52 |
| Scroll, Search, sort, Browse | 57 to 60 | 57 to 60 |

The landing page steps its picture size down until it runs smoothly, and remembers that for the visit.

## First load, phone on 4G (9 Mbit/s, 170 ms, processor slowed 4 times)

| Page | Largest Contentful Paint | What it is |
|---|---|---|
| Pokémon | 1.1 s | The name |
| Browse | 2.6 s | The first pictures. Names and tiles show at 1.6 s |
| Search | 1.7 s | |
| Landing | 4.1 s | The credit line, which the opening sequence fades in late. The landscape shows at about 2 s |

The target is 2.5 s. JavaScript named in the landing page's HTML is 47 KB gzipped. The scene's own code follows, for about 71 KB in total against a limit of 90 KB.

## Other browsers

Playwright's builds at 1920 × 1080. Frames per second at rest and during a change.

| Page | Firefox | WebKit, no graphics card |
|---|---|---|
| Landing | 50 / 57 | 40 |
| Pokémon | 59 / 42 | 13 for about 6 s, then 30 |
| Search, sort | 61 / 48 | 62 / 36 |

WebKit on Windows draws WebGL on the processor. A Mac or an iPhone has a graphics chip, so these figures say little about Safari there. That needs a real device.

## Choices that keep it fast

- **No graphics card** (`src/lib/util/soft.ts`): the page sweep and the slow color fade are skipped, breathing pauses while a form changes, and Search draws with WebAssembly.
- **Browse** ships its list of names and types. PokeAPI is asked only which Pokémon have a Mega or Gigantamax form.
- **Landing** asks for its two data files along with the page. The thumbnail row is never shown, so its pictures are not fetched.
- **Data pad** code loads when the pad is touched or pointed at.
- **Leaving a page** frees it. A test counts what is still listening after each visit.
- **Off screen**, a scene asks for no frames.
