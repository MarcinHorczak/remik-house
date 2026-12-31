import { CZAS_PRZELOTU, przelot } from "./przelot";
import { poleWidzenia, type Przekroj, type Tryb } from "./tryby";
import type { Ujecie } from "./widok";

/** Trwający przelot kamery z ujęcia `z` do `na`: zaczął się w chwili `start` (ms) przy polu widzenia `pole`. */
export interface Lot {
  z: Ujecie;
  na: Ujecie;
  tryb: Tryb;
  start: number;
  pole: number;
}

/** Jak ogląda się Model: tryb, Przekrój i trwający przelot (w jego trakcie sterowanie jest wyłączone). */
export interface StanWidoku {
  readonly tryb: Tryb;
  readonly przekroj: Przekroj;
  readonly lot: Lot | null;
}

/** Strona otwiera się w Orbicie, z całym domem. */
export const POCZATEK: StanWidoku = { tryb: "orbita", przekroj: "calosc", lot: null };

export const zmienPrzekroj = (s: StanWidoku, przekroj: Przekroj): StanWidoku => ({ ...s, przekroj });

/** Zaczyna przelot; tryb zmienia się od razu, a Spacer pokazuje cały dom, bo Przekrój jest tylko w Orbicie. */
export function lec(s: StanWidoku, lot: Lot): StanWidoku {
  return { tryb: lot.tryb, przekroj: lot.tryb === "spacer" ? "calosc" : s.przekroj, lot };
}

/**
 * Ujęcie i pole widzenia w chwili `teraz` przelotu przy ekranie o proporcji `proporcja`; `koniec`, gdy minął czas
 * przelotu. Pole widzenia zmienia się płynnie razem z przelotem, np. z wąskiej Orbity na szerszy Spacer.
 */
export function klatkaLotu(lot: Lot, teraz: number, proporcja: number): { ujecie: Ujecie; pole: number; koniec: boolean } {
  const postep = (teraz - lot.start) / CZAS_PRZELOTU;
  return {
    ujecie: przelot(lot.z, lot.na, postep),
    pole: lot.pole + (poleWidzenia(lot.tryb, proporcja) - lot.pole) * Math.min(1, postep),
    koniec: postep >= 1,
  };
}

/** Przelot się skończył: dalej steruje się w jego trybie. */
export const wyladuj = (s: StanWidoku): StanWidoku => ({ ...s, lot: null });

/** Czy oglądający chodzi w Spacerze: dopiero wtedy działa chodzenie, rozglądanie i drzwi. */
export const wSpacerze = (s: StanWidoku): boolean => s.tryb === "spacer" && !s.lot;
