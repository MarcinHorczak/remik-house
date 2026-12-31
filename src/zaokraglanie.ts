import type { Prostopadloscian } from "./bryla";

/**
 * Wspólne zaokrąglanie geometrii Modelu: współrzędne zaokrągla się do 0,1 mm, żeby styczne powierzchnie z różnych
 * modułów (ściany, meble, kuchnia, Wystrój) leżały dokładnie na sobie, bez migotania ani szczelin.
 */
export const zaokraglij = (x: number) => Math.round(x * 1e4) / 1e4;

/** Tolerancja porównań długości w metrach. */
export const EPS = 1e-6;

/** Prostopadłościan z narożnikami zaokrąglonymi do 0,1 mm. */
export const bryla3 = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Prostopadloscian => ({
  od: [zaokraglij(x0), zaokraglij(y0), zaokraglij(z0)],
  do: [zaokraglij(x1), zaokraglij(y1), zaokraglij(z1)],
});
