/** Files in static/v1 are cached for a year. A changed file goes in static/v2 instead. */
export const file = (name: string) => '/v1/' + name;
