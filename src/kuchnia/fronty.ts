import type { Punkt3 } from "../bryla";
import type { ElementDomu, Parametry, PunktRzutuParteru, StronaSwiata } from "../parametry";
import type { CzescWnetrza } from "../parter";
import type { StylFrontow } from "./styl";

export const zaokraglij = (x: number) => Math.round(x * 1e4) / 1e4;

/**
 * Układ Ciągu kuchennego albo słupka w stylu `styl`: `a` biegnie wzdłuż ciągu od mniejszej współrzędnej, `d` w głąb
 * od przedniej krawędzi prostokąta, y w górę od podłogi.
 */
export interface Uklad {
  styl: StylFrontow;
  /** Prostopadłościan w układzie ciągu jako część wnętrza bryły. */
  pudlo(a0: number, a1: number, d0: number, d1: number, y0: number, y1: number, element: ElementDomu, zaokraglenie?: number): CzescWnetrza;
  punkt(a: number, d: number, y: number): Punkt3;
  /** Zakres ciągu wzdłuż `a` i głębokość prostokąta. */
  a0: number;
  a1: number;
  glebokosc: number;
  /** Współrzędna `a` punktu Rzutu (u albo v) w układzie ciągu. */
  naA(rzut: number): number;
}

export function uklad(p: Parametry, od: PunktRzutuParteru, d: PunktRzutuParteru, przod: StronaSwiata, styl: StylFrontow): Uklad {
  const [X, Z] = [p.obrys.dlugosc / 2, p.obrys.szerokosc / 2];
  const [x0, z0, x1, z1] = [od[0] - X, od[1] - Z, d[0] - X, d[1] - Z];
  const wzdluzX = przod === "polnoc" || przod === "poludnie";
  /** Punkt (a, d) w rzucie bryły: [x, z]. */
  const naRzut = (a: number, g: number): [number, number] => {
    switch (przod) {
      case "poludnie":
        return [a, z1 - g];
      case "polnoc":
        return [a, z0 + g];
      case "wschod":
        return [x1 - g, a];
      case "zachod":
        return [x0 + g, a];
    }
  };
  return {
    styl,
    a0: wzdluzX ? x0 : z0,
    a1: wzdluzX ? x1 : z1,
    glebokosc: wzdluzX ? z1 - z0 : x1 - x0,
    naA: (rzut) => rzut - (wzdluzX ? X : Z),
    punkt(a, g, y) {
      const [x, z] = naRzut(a, g);
      return [zaokraglij(x), zaokraglij(y), zaokraglij(z)];
    },
    pudlo(a0, a1, g0, g1, y0, y1, element, zaokraglenie = 0) {
      const [[xa, za], [xb, zb]] = [naRzut(a0, g0), naRzut(a1, g1)];
      return {
        od: [zaokraglij(Math.min(xa, xb)), zaokraglij(y0), zaokraglij(Math.min(za, zb))],
        do: [zaokraglij(Math.max(xa, xb)), zaokraglij(y1), zaokraglij(Math.max(za, zb))],
        element,
        ...(zaokraglenie > 0 ? { zaokraglenie } : {}),
      };
    },
  };
}

/** Uchwyt frontu: gałka, poziomy albo pionowy pręt na dwóch wspornikach. */
export type Uchwyt = { rodzaj: "galka" | "poziomy" | "pionowy"; a: number; y: number; dlugosc?: number } | null;

/**
 * Front z frezowaną ramką: płycina cofnięta o `front.plycina` stylu od lica i ramka z drobnym profilem od środka.
 * Lico leży na głębokości `lico`, a front biegnie od niego w stronę `wglab` (1 to w głąb ciągu, −1 do przodu).
 * Uchwyt wystaje przed lico.
 */
export function front(u: Uklad, a0: number, a1: number, y0: number, y1: number, lico: number, wglab: 1 | -1, uchwyt: Uchwyt): CzescWnetrza[] {
  const F = u.styl.front;
  const g = (od: number, d: number): [number, number] => {
    const [p, q] = [lico + wglab * od, lico + wglab * d];
    return [Math.min(p, q), Math.max(p, q)];
  };
  const r = Math.min(F.ramka, (a1 - a0) / 4, (y1 - y0) / 4);
  const pr = F.profil;
  const ramka = (b0: number, b1: number, c0: number, c1: number, szer: number, glebokosc: [number, number], zaokr: number) => [
    u.pudlo(b0, b0 + szer, ...glebokosc, c0, c1, "frontyKuchni", zaokr),
    u.pudlo(b1 - szer, b1, ...glebokosc, c0, c1, "frontyKuchni", zaokr),
    u.pudlo(b0 + szer, b1 - szer, ...glebokosc, c0, c0 + szer, "frontyKuchni", zaokr),
    u.pudlo(b0 + szer, b1 - szer, ...glebokosc, c1 - szer, c1, "frontyKuchni", zaokr),
  ];
  const czesci = [
    u.pudlo(a0, a1, ...g(F.plycina, F.grubosc), y0, y1, "frontyKuchni"),
    ...ramka(a0, a1, y0, y1, r, g(0, F.grubosc), 0.002),
    // Profil frezowania: wąski stopień między ramką a płyciną.
    ...ramka(a0 + r, a1 - r, y0 + r, y1 - r, pr, g(F.plycina / 2, F.grubosc), 0.001),
  ];
  if (uchwyt) czesci.push(...uchwytFrontu(u, uchwyt, lico, wglab));
  return czesci;
}

/** Czarny uchwyt przed licem frontu. */
export function uchwytFrontu(u: Uklad, { rodzaj, a, y, dlugosc = 0.128 }: NonNullable<Uchwyt>, lico: number, wglab: 1 | -1): CzescWnetrza[] {
  const g = (od: number, d: number): [number, number] => {
    const [p, q] = [lico - wglab * od, lico - wglab * d];
    return [Math.min(p, q), Math.max(p, q)];
  };
  if (rodzaj === "galka") {
    return [u.pudlo(a - 0.006, a + 0.006, ...g(0, 0.012), y - 0.006, y + 0.006, "akcenty"), u.pudlo(a - 0.015, a + 0.015, ...g(0.01, 0.03), y - 0.015, y + 0.015, "akcenty", 0.0125)];
  }
  const h = dlugosc / 2;
  const [pret, wspornik] = [0.011, 0.009];
  if (rodzaj === "poziomy") {
    return [
      u.pudlo(a - h - 0.01, a + h + 0.01, ...g(0.024, 0.024 + pret), y - pret / 2, y + pret / 2, "akcenty", 0.005),
      ...[a - h, a + h].map((s) => u.pudlo(s - wspornik / 2, s + wspornik / 2, ...g(0, 0.025), y - wspornik / 2, y + wspornik / 2, "akcenty")),
    ];
  }
  return [
    u.pudlo(a - pret / 2, a + pret / 2, ...g(0.024, 0.024 + pret), y - h - 0.01, y + h + 0.01, "akcenty", 0.005),
    ...[y - h, y + h].map((s) => u.pudlo(a - wspornik / 2, a + wspornik / 2, ...g(0, 0.025), s - wspornik / 2, s + wspornik / 2, "akcenty")),
  ];
}

/** Drzwi szafki w zakresie [a0, a1]: jedno skrzydło albo dwa przy szerokości ponad 60 cm, z gałkami przy krawędziach otwierania. */
export function drzwi(u: Uklad, a0: number, a1: number, y0: number, y1: number, lico: number, galkaY: number): CzescWnetrza[] {
  const s = u.styl.szczelina / 2;
  if (a1 - a0 <= 0.6 + 1e-6) return front(u, a0 + s, a1 - s, y0, y1, lico, 1, { rodzaj: "galka", a: a1 - 0.045, y: galkaY });
  const srodek = (a0 + a1) / 2;
  return [
    ...front(u, a0 + s, srodek - s, y0, y1, lico, 1, { rodzaj: "galka", a: srodek - 0.045, y: galkaY }),
    ...front(u, srodek + s, a1 - s, y0, y1, lico, 1, { rodzaj: "galka", a: srodek + 0.045, y: galkaY }),
  ];
}

/** Fronty szuflad od góry: górna niższa, dwie dolne głębokie, z poziomymi uchwytami pośrodku. */
export function szuflady(u: Uklad, a0: number, a1: number, y0: number, y1: number, lico: number, udzialy = [0.38, 0.38, 0.24]): CzescWnetrza[] {
  const s = u.styl.szczelina / 2;
  const czesci: CzescWnetrza[] = [];
  let dol = y0;
  for (const udzial of udzialy) {
    const gora = dol + (y1 - y0) * udzial;
    czesci.push(...front(u, a0 + s, a1 - s, dol + s, gora - s, lico, 1, { rodzaj: "poziomy", a: (a0 + a1) / 2, y: gora - Math.min(0.06, (gora - dol) / 2) }));
    dol = gora;
  }
  return czesci;
}

/** Drzwi przeszklone: ramka frontu, szyba i szprosy dzielące ją na sześć pól. */
export function szklo(u: Uklad, a0: number, a1: number, y0: number, y1: number, lico: number, galkaY: number): CzescWnetrza[] {
  const F = u.styl.front;
  const r = Math.min(F.ramka, (a1 - a0) / 4);
  const g = (od: number, d: number): [number, number] => [lico + od, lico + d];
  const szpros = 0.018;
  const [srodekA, y13, y23] = [(a0 + a1) / 2, y0 + (y1 - y0) / 3, y0 + (2 * (y1 - y0)) / 3];
  return [
    u.pudlo(a0, a0 + r, ...g(0, F.grubosc), y0, y1, "frontyKuchni", 0.002),
    u.pudlo(a1 - r, a1, ...g(0, F.grubosc), y0, y1, "frontyKuchni", 0.002),
    u.pudlo(a0 + r, a1 - r, ...g(0, F.grubosc), y0, y0 + r, "frontyKuchni", 0.002),
    u.pudlo(a0 + r, a1 - r, ...g(0, F.grubosc), y1 - r, y1, "frontyKuchni", 0.002),
    u.pudlo(a0 + r - 0.006, a1 - r + 0.006, ...g(0.01, 0.014), y0 + r - 0.006, y1 - r + 0.006, "szyby"),
    u.pudlo(srodekA - szpros / 2, srodekA + szpros / 2, ...g(0.003, 0.01), y0 + r, y1 - r, "frontyKuchni", 0.001),
    ...[y13, y23].map((y) => u.pudlo(a0 + r, a1 - r, ...g(0.003, 0.01), y - szpros / 2, y + szpros / 2, "frontyKuchni", 0.001)),
    ...uchwytFrontu(u, { rodzaj: "galka", a: a1 - 0.035, y: galkaY }, lico, 1),
  ];
}

/** Obrys ciągu w rzucie bryły. */
export function obrys(u: Uklad, a0: number, a1: number, D: number) {
  const c = u.pudlo(a0, a1, 0, D, 0, 0, "blat");
  return [
    [c.od[0], c.od[2]],
    [c.do[0], c.od[2]],
    [c.do[0], c.do[2]],
    [c.od[0], c.do[2]],
  ] as [number, number][];
}
