export const $ = (q: string, r: any = document): any => r.querySelector(q);

export const still = matchMedia('(prefers-reduced-motion: reduce)');
