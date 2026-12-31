import type { Prostopadloscian, Punkt3 } from "../bryla";
import type { ElementDomu, PunktRzutuParteru } from "../parametry";
import type { Czytnik } from "../parametry/czytnik";
import type { CzescWnetrza } from "../parter";
import type { Przeszkoda } from "../spacer";
import type { PunktRzutu } from "../tarasy";

/** Książka w regale: prostopadłościan z kolorem grzbietu (#rrggbb). */
export interface Ksiazka extends Prostopadloscian {
  kolor: string;
}

/**
 * Gotowy model CC0 w Modelu: środek podstawy w `polozenie`, skalowany proporcjonalnie o `skala`
 * i obrócony o `obrot` radianów wokół osi pionowej (jak `rotation.y` w three.js).
 */
export interface ModelWystroju {
  nazwa: string;
  polozenie: Punkt3;
  skala: number;
  obrot: number;
}

/** Element Wystroju w układzie domu (x na wschód, z na południe, y w górę od ±0,00). */
export interface ElementWystroju {
  nazwa: string;
  /** Bryły powstające w kodzie (regał, dywan, lampa, lustro…). */
  czesci: CzescWnetrza[];
  /** Książki w regale; puste poza regałami. */
  ksiazki: Ksiazka[];
  model?: ModelWystroju;
  /** Obrys, w który nie wchodzi się w Spacerze; tylko dla elementów stojących na podłodze (bez dywanów). */
  przeszkoda?: Przeszkoda;
  /** Gdzie świeci żarówka lampy po zmroku. */
  swiatlo?: Punkt3;
}

/** Rozmiar gotowego modelu po wczytaniu (szerokość wzdłuż x, wysokość, głębokość wzdłuż z), w metrach. */
export type RozmiaryModeli = Record<string, [szerokosc: number, wysokosc: number, glebokosc: number]>;

/**
 * Kondygnacja i dom, w których staje element Wystroju: przeliczenie z Rzutu na rzut domu, sprawdzenie, że bryły mieszczą
 * się w domu i pod sufitem, i przeniesienie ich na wysokość podłogi kondygnacji.
 */
export interface KontekstWystroju {
  /** Wysokość podłogi kondygnacji nad ±0,00. */
  poziom: number;
  naRzut(punkt: PunktRzutuParteru): PunktRzutu;
  /** Rzuca błąd z nazwą elementu, gdy obrys z bryłą do wysokości `gora` nad podłogą wychodzi z domu albo spod sufitu. */
  sprawdz(obrys: PunktRzutu[], gora: number): void;
  /** Części z wysokościami nad podłogą przeniesione na kondygnację, po sprawdzeniu. */
  naKondygnacje(czesci: CzescWnetrza[]): CzescWnetrza[];
  /** Przeszkoda w Spacerze od podłogi do wysokości `gora`. */
  naPodlodze(obrys: PunktRzutu[], gora: number): Przeszkoda;
  /** Element bez brył, książek i modelu. */
  pusty: ElementWystroju;
  rozmiary: RozmiaryModeli;
  grzbietyKsiazek: string[];
}

/**
 * Wpis rejestru Wystroju: jak wczytać element danego rodzaju z parametrów (po wspólnych `nazwa` i `rodzaj`) i jak go
 * zbudować w domu. Materiały są wspólne (`wyglad.elementy`); wpis tylko wskazuje elementy swoich części.
 */
export interface WpisWystroju<E> {
  wczytaj(c: Czytnik, s: string, opis: string, nazwa: string): E;
  zbuduj(e: E, k: KontekstWystroju): ElementWystroju;
}

/** Wpis rejestru Wystroju z typem elementu wyprowadzonym z jego funkcji `wczytaj` (ADR 0003). */
export const wpisWystroju = <E>(wpis: WpisWystroju<E>): WpisWystroju<E> => wpis;

export const EPS = 1e-6;
export const zaokraglij = (x: number) => Math.round(x * 1e4) / 1e4;
export const bryla3 = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Prostopadloscian => ({
  od: [zaokraglij(x0), zaokraglij(y0), zaokraglij(z0)],
  do: [zaokraglij(x1), zaokraglij(y1), zaokraglij(z1)],
});
export const czesc = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, element: ElementDomu, zaokraglenie = 0): CzescWnetrza => ({
  ...bryla3(x0, y0, z0, x1, y1, z1),
  element,
  ...(zaokraglenie > 0 ? { zaokraglenie } : {}),
});
export const prostokat = (x0: number, z0: number, x1: number, z1: number): PunktRzutu[] => [
  [zaokraglij(x0), zaokraglij(z0)],
  [zaokraglij(x1), zaokraglij(z0)],
  [zaokraglij(x1), zaokraglij(z1)],
  [zaokraglij(x0), zaokraglij(z1)],
];
export const przesun = ([x, y, z]: Punkt3, dy: number): Punkt3 => [x, zaokraglij(y + dy), z];

/** Prostokąt elementu z Rzutu w rzucie domu: [x0, z0, x1, z1]. */
export function wRzucie(k: KontekstWystroju, e: { od: PunktRzutuParteru; do: PunktRzutuParteru }): [number, number, number, number] {
  const [x0, z0] = k.naRzut(e.od);
  const [x1, z1] = k.naRzut(e.do);
  return [x0, z0, x1, z1];
}

/** Prostopadłościany w prostokącie rzutu w układzie (a wzdłuż dłuższego boku, w w poprzek od jego początku). */
export function wzdluzDluzszego(x0: number, z0: number, x1: number, z1: number) {
  const wzdluzX = x1 - x0 >= z1 - z0;
  const [a0, a1, glebokosc] = wzdluzX ? [x0, x1, z1 - z0] : [z0, z1, x1 - x0];
  const pudlo = (a: number, b: number, w0: number, w1: number, y0: number, y1: number, element: ElementDomu, zaokraglenie = 0) =>
    wzdluzX ? czesc(a, y0, z0 + w0, b, y1, z0 + w1, element, zaokraglenie) : czesc(x0 + w0, y0, a, x0 + w1, y1, b, element, zaokraglenie);
  return { a0, a1, glebokosc, pudlo };
}

/** Powtarzalny generator liczb z [0, 1) z ziarnem z nazwy (mulberry32), żeby element wyglądał tak samo przy każdym wczytaniu. */
export function generator(ziarno: string): () => number {
  let a = [...ziarno].reduce((h, znak) => Math.imul(h ^ znak.charCodeAt(0), 2654435761) >>> 0, 1779033703);
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
