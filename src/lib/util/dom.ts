// @ts-nocheck

export const $ = (q, r = document) => r.querySelector(q);

export const still = matchMedia('(prefers-reduced-motion: reduce)');
