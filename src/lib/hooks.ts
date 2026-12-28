/** Test hooks sit on `window` in development and test builds, and go nowhere in production. */
export const hooks: Record<string, any> = __HOOKS__ ? (window as any) : {};
