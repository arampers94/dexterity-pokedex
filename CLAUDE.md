# Dexterity

A cinematic Pokédex. It is Amar's portfolio centrepiece, meant to win high-ticket website clients, so finish and smoothness come first. "Dexterity" is the name of the Pokédex only, not of a studio.

Read `HANDOFF.md` before any work. `reference/mockup.html` is the approved design. When this file, the handoff and the mockup disagree about how something looks or moves, the mockup wins.

## Rules

- **Match the mockup.** Do not redesign, restyle, reword or add features. Version 1 is the mockup and nothing more.
- **Port the engines as they are, then clean up.** Move the code, get it matching, commit, and only then refactor. Never do both in one commit.
- **Never edit `reference/`.** It is what you compare against.
- **Leave `../react-pokedex` alone.** It is the old site.
- **SvelteKit 3 is new (October 2026).** Your training data may describe version 2. Check the Svelte MCP or svelte.dev before writing framework code. See "SvelteKit 3" in the handoff.
- **Smooth without a graphics card.** The site must hold 60 fps on a 3440 × 1440 screen with hardware acceleration off. Effects that need a graphics card are extras on top.
- **One source for motion.** Timing and easing values live in `src/lib/motion.ts`.
- **Keep Pokémon art out of the repo.** It loads at runtime from the PokeAPI sprites repository.

## How Amar likes to work

- Pick a sensible default and keep going. List the defaults you chose at the end, one line each.
- Stop and ask only before publishing, paying, deleting, or anything that cannot be undone.
- He reviews in the browser, on a wide desktop and a phone. Say what to open and what to look for.
- He is a visual learner: show a screenshot rather than describing one.
- Reports: open issues and decisions only, 1 paragraph and 3 bullets at most per section.
- In anything you write, including site copy: no em dashes, and no "it's not X, it's Y".

## Done means

`npm run check`, `npm run lint`, `npm test` and `npm run build` pass, there are no console errors, and the page has been compared with the mockup side by side at desktop and phone size.
