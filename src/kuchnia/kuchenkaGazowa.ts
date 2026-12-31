import type { CzescWnetrza } from "../parter";
import type { Uklad } from "./fronty";

/**
 * Wolnostojąca kuchenka gazowa szerokości Modułu, równo z blatem: stalowa obudowa, cztery palniki pod żeliwnymi
 * rusztami, pokrętła nad drzwiami piekarnika z szybą i szuflada na dole. Stoi na podłodze, przed cokołem ciągu.
 */
export function kuchenkaGazowa(u: Uklad, m0: number, m1: number, wierzch: number, G: number): CzescWnetrza[] {
  const [a0, a1] = [m0 + 0.002, m1 - 0.002];
  const srodek = (a0 + a1) / 2;
  const [przod, tyl] = [0.005, G];
  const blat = wierzch - 0.012;
  const czesci: CzescWnetrza[] = [
    u.pudlo(a0, a1, przod + 0.02, tyl, 0, blat, "stal", 0.004),
    u.pudlo(a0, a1, przod, tyl, blat, wierzch - 0.004, "stal", 0.003),
    // Panel z pokrętłami, drzwi piekarnika z szybą i uchwytem, szuflada.
    u.pudlo(a0 + 0.005, a1 - 0.005, przod, przod + 0.02, blat - 0.1, blat - 0.005, "stal", 0.003),
    u.pudlo(a0 + 0.005, a1 - 0.005, przod, przod + 0.02, 0.17, blat - 0.105, "stal", 0.004),
    u.pudlo(a0 + 0.06, a1 - 0.06, przod - 0.003, przod + 0.001, 0.3, blat - 0.2, "plyta"),
    u.pudlo(a0 + 0.05, a1 - 0.05, przod - 0.035, przod - 0.02, blat - 0.15, blat - 0.135, "stal", 0.006),
    u.pudlo(a0 + 0.04, a1 - 0.04, przod - 0.02, przod, blat - 0.15, blat - 0.135, "akcenty"),
    u.pudlo(a0 + 0.005, a1 - 0.005, przod, przod + 0.02, 0.02, 0.165, "stal", 0.004),
    u.pudlo(srodek - 0.06, srodek + 0.06, przod - 0.015, przod, 0.12, 0.135, "akcenty", 0.004),
  ];
  for (const i of [0, 1, 2, 3, 4]) {
    const a = a0 + 0.07 + (i * (a1 - a0 - 0.14)) / 4;
    czesci.push(u.pudlo(a - 0.016, a + 0.016, przod - 0.022, przod, blat - 0.068, blat - 0.036, "akcenty", 0.01));
  }
  // Cztery palniki i dwa żeliwne ruszty, każdy nad parą palników.
  const [g0, g1] = [przod + 0.07, tyl - 0.05];
  for (const [a, g, r] of [
    [a0 + 0.15, g0 + 0.13, 0.05],
    [a1 - 0.15, g0 + 0.11, 0.04],
    [a0 + 0.15, g1 - 0.12, 0.04],
    [a1 - 0.15, g1 - 0.13, 0.055],
  ] as const) {
    czesci.push(u.pudlo(a - r, a + r, g - r, g + r, wierzch - 0.004, wierzch + 0.012, "akcenty", 0.01), u.pudlo(a - r * 0.6, a + r * 0.6, g - r * 0.6, g + r * 0.6, wierzch + 0.012, wierzch + 0.02, "zeliwo", 0.008));
  }
  const ruszt = 0.012;
  for (const [b0, b1] of [
    [a0 + 0.02, srodek - 0.005],
    [srodek + 0.005, a1 - 0.02],
  ] as const) {
    const y = [wierzch + 0.02, wierzch + 0.035] as const;
    czesci.push(
      u.pudlo(b0, b0 + ruszt, g0 - 0.03, g1, ...y, "akcenty"),
      u.pudlo(b1 - ruszt, b1, g0 - 0.03, g1, ...y, "akcenty"),
      u.pudlo(b0, b1, g0 - 0.03, g0 - 0.03 + ruszt, ...y, "akcenty"),
      u.pudlo(b0, b1, g1 - ruszt, g1, ...y, "akcenty"),
      u.pudlo(b0, b1, (g0 + g1) / 2 - ruszt / 2, (g0 + g1) / 2 + ruszt / 2, ...y, "akcenty"),
      u.pudlo((b0 + b1) / 2 - ruszt / 2, (b0 + b1) / 2 + ruszt / 2, g0 - 0.03, g1, ...y, "akcenty"),
    );
  }
  return czesci;
}
