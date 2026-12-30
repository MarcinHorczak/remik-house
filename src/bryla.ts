import type { Parametry } from "./parametry";

/** Punkt przekroju poprzecznego: [z, y] w metrach; y = 0 to ±0,00 parteru. */
export type Punkt = [z: number, y: number];

/** Wielokąt przekroju poprzecznego wyciągnięty wzdłuż osi x na długość `dlugosc`, wyśrodkowany w x = 0. */
export interface Pryzma {
  przekroj: Punkt[];
  dlugosc: number;
}

/** Połać dachu: płyta o grubości `grubosc` leżąca na linii od wierzchu ściany do osi kalenicy. */
export interface Polac extends Pryzma {
  /** Kąt nachylenia połaci w stopniach. */
  nachylenie: number;
}

export interface Bryla {
  /** Ściany z trójkątami szczytów, bez dachu. */
  korpus: Pryzma;
  polacie: [Polac, Polac];
  kalenica: { os: "x"; /** Wierzch kalenicy nad ±0,00. */ wysokosc: number };
}

/**
 * Bryła domu w układzie lokalnym: x wzdłuż dłuższej osi (kalenicy),
 * z w poprzek, y w górę, środek obrysu w (0, 0, 0).
 */
export function bryla(p: Parametry): Bryla {
  const pol = p.obrys.szerokosc / 2;
  const dlugosc = p.obrys.dlugosc;
  const katRad = (p.dach.kat * Math.PI) / 180;

  // Ścianka kolankowa liczona od wierzchu stropu do wierzchu ściany na zewnętrznym licu.
  const wierzchSciany = p.parter.wysokoscWSwietle + p.strop.grubosc + p.scianaKolankowa.wysokosc;
  // Spód połaci przechodzi przez zewnętrzną krawędź wierzchu ściany.
  const szczyt = wierzchSciany + pol * Math.tan(katRad);
  // Grubość połaci mierzona prostopadle do niej, przeliczona na pion.
  const gruboscWPionie = p.dach.grubosc / Math.cos(katRad);

  const polac = (strona: 1 | -1): Polac => ({
    dlugosc,
    nachylenie: p.dach.kat,
    przekroj: [
      [strona * pol, wierzchSciany],
      [0, szczyt],
      [0, szczyt + gruboscWPionie],
      [strona * pol, wierzchSciany + gruboscWPionie],
    ],
  });

  return {
    korpus: {
      dlugosc,
      przekroj: [
        [-pol, 0],
        [pol, 0],
        [pol, wierzchSciany],
        [0, szczyt],
        [-pol, wierzchSciany],
      ],
    },
    polacie: [polac(-1), polac(1)],
    kalenica: { os: "x", wysokosc: szczyt + gruboscWPionie },
  };
}
