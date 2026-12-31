import type { Punkt3, Rura } from "../bryla";
import type { Mebel } from "../parametry";
import type { Czytnik } from "../parametry/czytnik";
import type { CzescWnetrza } from "../parter";
import { geometriaMebla } from "./geometria";
import { wanna, wc } from "./lazienka";
import { piec, type DodatkiMebla } from "./piec";
import { kociol, pralka, prysznic, stol, stolik, szafa, szafka, umywalka } from "./proste";
import { fotel, hoker, krzeslo, lozko, sofa } from "./siedziska";
import type { WpisMebla } from "./wpis";

export type { DodatkiMebla } from "./piec";

/**
 * Rejestr mebli z Rzutu: każdy rodzaj to jeden wpis z wczytaniem i bryłą (zobacz `WpisMebla`). Nowy rodzaj mebla
 * to nowy wpis tutaj, test w meble.test.ts i opis w README; lista dozwolonych rodzajów wynika z rejestru.
 * Kolejność wpisów to kolejność w komunikacie o nieznanym rodzaju.
 */
const MEBLE = {
  szafa,
  szafka,
  stolik,
  lozko,
  sofa,
  fotel,
  stol,
  krzeslo,
  hoker,
  piec,
  prysznic,
  wanna,
  wc,
  umywalka,
  pralka,
  kociol,
} satisfies Record<string, WpisMebla<DodatkiMebla>>;

export type RodzajMebla = keyof typeof MEBLE;
export const RODZAJE_MEBLI = Object.keys(MEBLE) as RodzajMebla[];
const wpis = (rodzaj: RodzajMebla): WpisMebla<DodatkiMebla> => MEBLE[rodzaj];

/** Czy mebel rodzaju `rodzaj` wymaga strony `tyl`. */
export const zTylem = (rodzaj: RodzajMebla): boolean => wpis(rodzaj).zTylem ?? false;

/** Nazwa rodzaju, gdy może on stać tylko na parterze; `undefined` dla mebli, które mogą stać wszędzie. */
export const tylkoNaParterze = (rodzaj: RodzajMebla): string | undefined => wpis(rodzaj).tylkoParter;

/** Parametry tylko rodzaju `rodzaj` z pliku parametrów (np. rura pieca). */
export const wczytajDodatki = (rodzaj: RodzajMebla, c: Czytnik, s: string, opis: string): DodatkiMebla => wpis(rodzaj).wczytaj?.(c, s, opis) ?? {};

/** Bryła mebla w prostokącie (x0, z0)–(x1, z1) rzutu, od podłogi kondygnacji. */
export const czesciMebla = (m: Mebel, x0: number, z0: number, x1: number, z1: number): CzescWnetrza[] =>
  wpis(m.rodzaj).czesci(geometriaMebla(m, x0, z0, x1, z1));

/** Rury z mebli do komina (np. rura dymowa Pieca kuchennego); pusta lista dla mebli bez rury. */
export function ruryMebla(m: Mebel, x0: number, z0: number, x1: number, z1: number, komin: { od: Punkt3; do: Punkt3 }): Rura[] {
  const { rura } = wpis(m.rodzaj);
  return rura ? [rura(geometriaMebla(m, x0, z0, x1, z1), komin)] : [];
}
