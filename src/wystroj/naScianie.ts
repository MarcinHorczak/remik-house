import type { ElementDomu } from "../parametry";
import { wczytajZNad } from "./stojace";
import { czesc, wpisWystroju, wRzucie } from "./wspolne";

/**
 * Obraz na ścianie: rama, passe-partout i grafika jedna przed drugą, w płaszczyźnie ściany (cienka oś prostokąta
 * to grubość), od `nad` do `nad + wysokosc`.
 */
export const obraz = wpisWystroju({
  wczytaj: (c, s, opis, nazwa) => wczytajZNad(c, s, opis, nazwa, "obraz" as const),
  zbuduj: (e, k) => {
    const [x0, z0, x1, z1] = wRzucie(k, e);
    const wzdluzX = x1 - x0 >= z1 - z0;
    const warstwa = (wciecie: number, dalej: number, y0: number, y1: number, element: ElementDomu) =>
      wzdluzX
        ? czesc(x0 + wciecie, y0, z0 - dalej, x1 - wciecie, y1, z1 + dalej, element)
        : czesc(x0 - dalej, y0, z0 + wciecie, x1 + dalej, y1, z1 - wciecie, element);
    const [y0, y1] = [e.nad, e.nad + e.wysokosc];
    return {
      ...k.pusty,
      czesci: k.naKondygnacje([
        warstwa(0, 0, y0, y1, "akcenty"),
        warstwa(0.025, 0.002, y0 + 0.025, y1 - 0.025, "ceramika"),
        warstwa(0.09, 0.004, y0 + 0.09, y1 - 0.09, "recznik"),
      ]),
    };
  },
});

/** Płaska bryła na ścianie z materiałem swojego rodzaju (lustro albo ręcznik), od `nad` do `nad + wysokosc`. */
const plaska = <R extends "lustro" | "recznik">(rodzaj: R, zaokraglenie: number) =>
  wpisWystroju({
    wczytaj: (c, s, opis, nazwa) => wczytajZNad(c, s, opis, nazwa, rodzaj),
    zbuduj: (e, k) => {
      const [x0, z0, x1, z1] = wRzucie(k, e);
      return { ...k.pusty, czesci: k.naKondygnacje([czesc(x0, e.nad, z0, x1, e.nad + e.wysokosc, z1, rodzaj, zaokraglenie)]) };
    },
  });

export const lustro = plaska("lustro", 0);
/** Ręcznik na wieszaku: miękka, lekko zaokrąglona bryła. */
export const recznik = plaska("recznik", 0.01);
