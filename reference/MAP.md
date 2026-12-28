# Map of the mockup

`src/01` to `src/11` are one script cut at its natural seams. Joined in order they are identical to `mockup.html` lines 508 to 1273, which the page wraps in a single pair of braces. `12-landing.js` is a separate module script. `13-sketch-matcher.js` runs in a worker. The code is dense because it came from a single file. Format each part with Prettier before you read it.

## Parts

| File | Does | Needs from other parts |
|---|---|---|
| `01-core.js` | Image and data addresses, fetch helper, landing markup (`home`), `DX`, the built-in index of heights, types, speed and power | `heroSearch` from 03 |
| `02-search.js` | Search page. `FLD` packs sprites into atlases, `EYE` runs the sketch matcher, `search()` is everything else | 01, `GEN` and `ODD` from 03, colors and symbols from 04 |
| `03-browse.js` | Landing search box, regions (`GEN`), special names (`ODD`), Browse page | 01, 04, `plate` from 09 |
| `04-look.js` | Neon colors per type (`NEO`) and per Pokémon (`OWN`), outline tracing, flame shapes, type symbols (`GL`) | Nothing |
| `05-air.js` | WebGL2 world behind a Pokémon: water, clouds, weather, shock fronts, camera zoom | 01 |
| `06-stage.js` | Figure, scenery, ring, morph, aura tiers, form changes, still version | 01, 04, 05, **`window.dex` from 12** |
| `07-evolution.js` | Evolution tree and its illustrated tooltips | 01, 04 |
| `08-types.js` | Type plates that fill with light and scatter, press pulse on every button | 01, 04, `plate` from 09 |
| `09-detail.js` | Pokémon page and all its sections | 01, 03, 04, 06, 07, 08, 10 |
| `10-pad.js` | Data pad, GIF decoder for the animated sprites, phone tab | 01, 02 (`TY`), 03 (`ODD`), 04 |
| `11-router.js` | Hash router. Replaced by SvelteKit routes | All pages |
| `12-landing.js` | Landing scene, artwork baking in workers, both rendering tiers. Creates `window.dex`, `heroStart`, `heroStop`, `heroReady`, `__hero` | Page markup from 01, data tags below |
| `13-sketch-matcher.js` | Turns strokes into ranked species | `match.bin` |

`src/wasm/` holds the C source. `crowd.c` builds `crowd.wasm`, and `flame.c` builds both landing files.

## Move these first

1. `window.dex` (`bake` and `land`, in part 12): make it a shared module used by both the landing scene and the stage.
2. `plate` (part 09) and `GEN`, `ODD` (part 03): shared component and data files.
3. `NEO`, `OWN`, `GL`: data files.
4. `--neon` and its companions on `:root`: they drive the color of the whole page, so give them one owner.

## Data inside the mockup

The mockup stores these as base64 text in script tags. They are decoded in `assets/`, so load them as normal files.

| Script tag | File |
|---|---|
| `match-data` | `match.bin` |
| `match-demo` | `draw-demo.json` |
| `land-w0` to `land-w5` | `landscape-wide-0.webp` to `-5`, for wide screens |
| `land-t0` to `land-t5` | `landscape-tall-0.webp` to `-5`, for tall screens |
| `sky` | `sky.json` |
| `wasm-s`, `wasm-p` | `landing-simd.wasm`, `landing-plain.wasm` for browsers without SIMD |
| `wasm-c` | `crowd.wasm` |

Landscapes follow the order of `CAST` in part 12: Mega Lucario, Charizard, Gengar, Rayquaza, Mewtwo, Umbreon.

## Behavior to keep

**Everywhere**
- The neon color follows the Pokémon, including the logo's ball.
- The ring uses `cubic-bezier(.09,.48,1,.27)` over 0.4 s.
- Plates are slanted. Never use dots or timelines as navigation.
- Every button answers a press with a small pulse.

**Landing**
- Pokémon change on a timer (7 s), with pause and next. The next two are always prepared, so Next answers at once.
- A click on the silhouette opens its page. No name or stats are shown.
- Artwork never touches the edge of the screen, on any size.

**Pokémon page**
- Coming from another Pokémon, the new world wipes across the old one on a slant.
- The aura has three tiers. An evolution line steps up from tier 1. Legendary, mythical, Mega, Primal, Dynamax and Gigantamax are always tier 3, which moves like flame.
- Cry, shiny, Mega and Dynamax all send a shock through water, trees and clouds.
- A form change morphs for 0.8 s, then the ring carries the new world outward with no reset.
- For Dynamax and Gigantamax the camera pulls back from the first moment of the morph to the end of the ring (1.3 s), and undoing it zooms back in. Dynamax adds storm clouds.
- Types fill with light until they cannot be read, then scatter into particles to show the new type. This runs only for types that change, 0.4 s apart when both do.
- On phones the form buttons sit in a menu beside the types, and names stay on one line.

**Data pad**
- Black and White animated sprites up to number 649, still sprites after that.
- On phones it pulses once, then tucks behind the right edge with a tab showing.
- It drops its 3D tilt by itself when the machine is slow.

**Search**
- Desktop: the field fits the screen, and pointing at it enlarges what is under the cursor.
- Phones and touch tablets: the field scrolls, one tap opens a Pokémon, and a handle on the right edge jumps through the list.
- Type, Region and Height collapse into groups on touch screens. Headers stay pinned while their group is on screen. They wait for the Pokémon to fly in before they appear, and the Pokémon burst out when they leave.
- Speed and power and All as one stay on one screen. There the first tap enlarges and the second opens.
- The first visit to Draw it shows an example drawing itself.

## Drop these

- `W`, `T`, `paint` and the size line-up at the top of `home()` in part 01, left over from an earlier design. Their style variables are `--bg`, `--deep`, `--sun`, `--ink` and `--d`. The header still reads `--ink`, so replace that with `--text` first.
- The `(0,eval)` fallback in `EYE` (part 02). Use a real module worker.
- `window.__*` test hooks, except the few that Playwright needs in development builds.
- Styles nothing uses. Several earlier designs are still in `styles.css`, so check coverage after every page matches, not before.
