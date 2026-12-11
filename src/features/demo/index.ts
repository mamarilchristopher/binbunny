import type { Demo } from './types';

/**
 * The iPhone and Android builds have no demo. The web build uses index.web.ts instead, so the
 * sample photos and the stand-in engine never ship in the app.
 */
export const demo: Demo | null = null;
