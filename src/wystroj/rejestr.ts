import type { Czytnik } from "../parametry/czytnik";
import { lampaStojaca, lampkaNocna } from "./lampy";
import { model } from "./model";
import { lustro, obraz, recznik } from "./naScianie";
import { regal } from "./regal";
import { dywan, koc, polana, pufa, wieszak } from "./stojace";
import type { ElementWystroju, KontekstWystroju, WpisWystroju } from "./wspolne";

/**
 * Rejestr Wystroju: każdy rodzaj to jeden wpis z wczytaniem i budową (zobacz `WpisWystroju`). Nowy rodzaj to nowy wpis
 * tutaj, test w rejestr.test.ts i opis w README; lista dozwolonych rodzajów wynika z rejestru. Kolejność wpisów to
 * kolejność w komunikacie o nieznanym rodzaju.
 */
const WYSTROJ = { regal, dywan, wieszak, polana, koc, pufa, obraz, lustro, recznik, lampaStojaca, lampkaNocna, model };

type Rejestr = typeof WYSTROJ;
export type RodzajWystroju = keyof Rejestr;
export const RODZAJE_WYSTROJU = Object.keys(WYSTROJ) as RodzajWystroju[];

/** Element Wystroju z pliku parametrów: wynik `wczytaj` swojego wpisu. */
export type ElementWystrojuParametrow = { [R in RodzajWystroju]: Rejestr[R] extends WpisWystroju<infer E> ? E : never }[RodzajWystroju];

/** Wczytuje element rodzaju `rodzaj` (po wspólnych `nazwa` i `rodzaj`). */
export const wczytajElement = (rodzaj: RodzajWystroju, c: Czytnik, s: string, opis: string, nazwa: string): ElementWystrojuParametrow =>
  WYSTROJ[rodzaj].wczytaj(c, s, opis, nazwa);

/** Buduje element Wystroju w domu wpisem jego rodzaju. */
export const zbudujElement = (e: ElementWystrojuParametrow, k: KontekstWystroju): ElementWystroju =>
  (WYSTROJ[e.rodzaj] as WpisWystroju<ElementWystrojuParametrow>).zbuduj(e, k);
