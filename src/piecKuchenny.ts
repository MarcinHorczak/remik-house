import type { Prostopadloscian, Punkt3 } from "./bryla";
import type { ElementDomu, StronaSwiata } from "./parametry";
import type { CzescWnetrza } from "./parter";

/**
 * Piec kuchenny w stylu kuchni na drewno MAJA 7,1 kW: czarna stal na wygiętych nogach, płyta z dwiema fajerkami
 * i chromowanym relingiem, po lewej (patrząc na front) drzwiczki paleniska z szybką nad szufladą popielnika,
 * po prawej drzwi piekarnika z szybą i termometrem, a wylot spalin na płycie z prawej z tyłu.
 */
export interface PiecKuchenny {
  czesci: CzescWnetrza[];
  /** Środek wylotu spalin na płycie, nad podłogą kondygnacji. */
  wylot: Punkt3;
  /** Kierunek w rzucie od frontu do tyłu pieca, [x, z]. */
  doTylu: [number, number];
}

const zaokraglij = (x: number) => Math.round(x * 1e4) / 1e4;
/** Reling i uchwyty wystają przed front korpusu, ale mieszczą się w prostokącie pieca. */
const WYSTEP = 0.05;
const KIERUNEK: Record<StronaSwiata, [number, number]> = { polnoc: [0, -1], poludnie: [0, 1], wschod: [1, 0], zachod: [-1, 0] };

/** Piec w prostokącie rzutu (x0, z0)–(x1, z1), tyłem do strony `tyl`, wysoki na `h` (z płytą). */
export function piecKuchenny(x0: number, z0: number, x1: number, z1: number, tyl: StronaSwiata, h: number): PiecKuchenny {
  const doTylu = KIERUNEK[tyl];
  // Patrząc na front (w stronę tyłu), w prawo jest kierunek obrócony zgodnie z ruchem wskazówek zegara.
  const wPrawo: [number, number] = [-doTylu[1], doTylu[0]];
  const [cx, cz] = [(x0 + x1) / 2, (z0 + z1) / 2];
  const wzdluzX = doTylu[1] !== 0;
  const [W, D] = wzdluzX ? [x1 - x0, z1 - z0] : [z1 - z0, x1 - x0];
  /** Punkt rzutu: `s` w prawo od środka frontu, `d` w głąb od frontu. */
  const punkt = (s: number, d: number): [number, number] => [
    cx + wPrawo[0] * s + doTylu[0] * (d - D / 2),
    cz + wPrawo[1] * s + doTylu[1] * (d - D / 2),
  ];
  const pudlo = (s0: number, s1: number, d0: number, d1: number, y0: number, y1: number, element: ElementDomu, zaokraglenie = 0): CzescWnetrza => {
    const [[xa, za], [xb, zb]] = [punkt(s0, WYSTEP + d0), punkt(s1, WYSTEP + d1)];
    const b: Prostopadloscian = {
      od: [zaokraglij(Math.min(xa, xb)), zaokraglij(y0), zaokraglij(Math.min(za, zb))],
      do: [zaokraglij(Math.max(xa, xb)), zaokraglij(y1), zaokraglij(Math.max(za, zb))],
    };
    return { ...b, element, ...(zaokraglenie > 0 ? { zaokraglenie } : {}) };
  };

  const [L, P] = [-W / 2, W / 2];
  /** Głębokość korpusu od frontu (bez relingu i uchwytów). */
  const G = D - WYSTEP;
  const nogi = 0.16;
  const plyta = h - 0.03;
  const lico = 0.02;
  const czesci: CzescWnetrza[] = [];

  // Wygięte nogi: słupek z rozszerzoną stopką.
  for (const s of [L + 0.03, P - 0.075]) {
    for (const d of [lico + 0.02, G - 0.065]) {
      czesci.push(pudlo(s, s + 0.045, d, d + 0.045, 0.03, nogi, "akcenty"), pudlo(s - 0.01, s + 0.055, d - 0.01, d + 0.055, 0, 0.03, "akcenty", 0.008));
    }
  }
  // Korpus, płyta z fajerkami i wylot spalin.
  czesci.push(pudlo(L + 0.01, P - 0.01, lico, G, nogi, plyta, "akcenty", 0.004));
  czesci.push(pudlo(L, P, 0, G, plyta, h, "zeliwo", 0.004));
  for (const s of [L + 0.2, L + 0.47]) {
    czesci.push(pudlo(s - 0.11, s + 0.11, 0.12, 0.34, h, h + 0.004, "akcenty", 0.002), pudlo(s - 0.06, s + 0.06, 0.17, 0.29, h + 0.004, h + 0.008, "zeliwo", 0.002));
  }
  const wylot = { s: P - 0.15, d: G - 0.15 };
  czesci.push(pudlo(wylot.s - 0.085, wylot.s + 0.085, wylot.d - 0.085, wylot.d + 0.085, h, h + 0.04, "akcenty", 0.006));
  // Chromowany reling przed płytą na dwóch wspornikach.
  const yr = h - 0.08;
  czesci.push(pudlo(L + 0.02, P - 0.02, -0.035, -0.017, yr - 0.009, yr + 0.009, "stal", 0.008));
  for (const s of [L + 0.03, P - 0.05]) czesci.push(pudlo(s, s + 0.02, -0.03, lico, yr - 0.008, yr + 0.008, "stal"));

  // Lewa część: drzwiczki paleniska z szybką i szuflada popielnika.
  const [p0, p1] = [L + 0.06, L + 0.34];
  czesci.push(
    pudlo(p0, p1, -0.012, lico, 0.46, 0.79, "zeliwo", 0.006),
    pudlo(p0 + 0.06, p1 - 0.06, -0.015, -0.011, 0.53, 0.72, "plyta"),
    pudlo(p1 - 0.06, p1 - 0.035, -0.04, -0.012, 0.7, 0.72, "stal", 0.006),
    pudlo(p0, p1, -0.012, lico, 0.24, 0.39, "zeliwo", 0.006),
    pudlo((p0 + p1) / 2 - 0.02, (p0 + p1) / 2 + 0.02, -0.03, -0.012, 0.305, 0.325, "stal", 0.008),
  );
  // Prawa część: drzwi piekarnika z szybą, termometrem i pionowym uchwytem.
  const [o0, o1] = [L + 0.4, P - 0.05];
  czesci.push(
    pudlo(o0, o1, -0.012, lico, 0.3, 0.79, "zeliwo", 0.006),
    pudlo(o0 + 0.05, o1 - 0.05, -0.015, -0.011, 0.44, 0.68, "plyta"),
    pudlo((o0 + o1) / 2 - 0.025, (o0 + o1) / 2 + 0.025, -0.018, -0.012, 0.71, 0.76, "stal", 0.02),
    pudlo(o0 + 0.02, o0 + 0.04, -0.05, -0.012, 0.45, 0.65, "akcenty", 0.008),
  );

  const [wx, wz] = punkt(wylot.s, WYSTEP + wylot.d);
  return { czesci, wylot: [zaokraglij(wx), zaokraglij(h + 0.04), zaokraglij(wz)], doTylu };
}
