import type { Punkt3 } from "./bryla";
import type { Ujecie } from "./widok";

/** Czas płynnego przelotu kamery do nowego ujęcia, w ms. */
export const CZAS_PRZELOTU = 1200;

/**
 * Ujęcie w trakcie przelotu z `z` do `na` po upływie części `postep` czasu przelotu (0–1).
 * Kamera rusza i hamuje łagodnie, a miejsce i cel przesuwają się razem.
 */
export function przelot(z: Ujecie, na: Ujecie, postep: number): Ujecie {
  const t = Math.min(Math.max(postep, 0), 1);
  const s = t * t * (3 - 2 * t);
  const posrodku = (a: Punkt3, b: Punkt3): Punkt3 => [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s, a[2] + (b[2] - a[2]) * s];
  return { miejsce: posrodku(z.miejsce, na.miejsce), cel: posrodku(z.cel, na.cel) };
}
