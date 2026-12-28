/** Chance that a throw in the pad catches. `rate` is the species' catch rate, `ring` runs from 0 (wide) to 1 (small). */
export const throwOdds = (rate: number, ring: number) => (((rate / 3) * (1 + 2.5 * ring)) / 255) ** 0.75;
/** Chance per throw in the games. `ball` is its multiplier, and 0 means it never fails. */
export const wildOdds = (rate: number, ball: number, low: boolean, asleep: boolean) =>
	ball ? Math.pow(Math.min(255, rate * ball * (low ? 0.95 : 1 / 3) * (asleep ? 2.5 : 1)) / 255, 0.75) : 1;
