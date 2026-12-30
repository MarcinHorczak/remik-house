/** Ustawienia jakości obrazu, które wybiera się przy tworzeniu renderera. */
export interface Jakosc {
  /** Pikseli obrazu na punkt CSS ekranu. */
  pikseleNaPunkt: number;
  /** Wygładzanie krawędzi (MSAA); da się je wybrać tylko przy tworzeniu renderera. */
  wygladzanie: boolean;
  /** Najwyższe filtrowanie anizotropowe tekstur; przycina się je jeszcze do możliwości karty graficznej. */
  anizotropia: number;
  /** Cienie od słońca: bok mapy cieni w pikselach i czy krawędzie cieni są rozmyte (droższe). */
  cienie: { mapa: number; miekkie: boolean };
  /** Przyciemnienie narożników, styków ze stropem i miejsc pod meblami (ambient occlusion w przestrzeni ekranu). */
  przyciemnienie: Przyciemnienie;
}

/** Jak liczy się przyciemnienie narożników: pełne, tańsze (mniej próbek, połowa rozdzielczości) albo wcale. */
export type Przyciemnienie = "pelne" | "tanie" | "brak";

/** Ustawienia obrazu, które regulator zmienia w trakcie oglądania. */
export type UstawieniaObrazu = Pick<Jakosc, "pikseleNaPunkt" | "przyciemnienie">;

/** Urządzenie: czy steruje się nim dotykiem (telefon, tablet) i gęstość pikseli ekranu. */
export interface Urzadzenie {
  dotyk: boolean;
  pikseleNaPunkt: number;
}

/** Jakość na starcie: na urządzeniach dotykowych niższa, żeby obraz od początku był płynny. */
export function jakoscPoczatkowa({ dotyk, pikseleNaPunkt }: Urzadzenie): Jakosc {
  return {
    pikseleNaPunkt: Math.min(pikseleNaPunkt, dotyk ? 1.5 : 2),
    wygladzanie: !dotyk,
    anizotropia: dotyk ? 2 : 8,
    cienie: dotyk ? { mapa: 2048, miekkie: false } : { mapa: 4096, miekkie: true },
    przyciemnienie: dotyk ? "tanie" : "pelne",
  };
}

/** Liczba klatek, z których liczy się średni czas klatki. */
const OKNO = 60;
/** Średni czas klatki w ms, powyżej którego obraz uznaje się za niepłynny (ok. 40 klatek na sekundę). */
const ZA_WOLNO = 25;
/** Czas klatki w ms, powyżej którego to przerwa (karta w tle, wczytywanie), a nie wolne rysowanie. */
const PRZERWA = 250;
/** Liczba pierwszych klatek, których się nie liczy: przeglądarka kompiluje wtedy shadery i wysyła tekstury. */
const ROZGRZEWKA = 30;
const KROK = 0.25;
const MINIMUM = 0.75;

/** Przyciemnienie o stopień tańsze. */
const TANSZE: Record<Przyciemnienie, Przyciemnienie> = { pelne: "tanie", tanie: "brak", brak: "brak" };

/**
 * Obniża jakość, gdy obraz przestaje być płynny: najpierw przyciemnienie narożników, potem rozdzielczość.
 * `klatka` dostaje czas ostatniej klatki w ms i zwraca nowe ustawienia, gdy trzeba je zmienić, a w pozostałych
 * przypadkach `null`.
 */
export function regulatorJakosci(start: UstawieniaObrazu): { klatka(ms: number): UstawieniaObrazu | null } {
  let obecne = { ...start };
  let suma = 0;
  let liczba = 0;
  let pominiete = 0;
  return {
    klatka(ms) {
      if (pominiete < ROZGRZEWKA) {
        pominiete++;
        return null;
      }
      if (ms > PRZERWA) return null;
      suma += ms;
      if (++liczba < OKNO) return null;
      const srednia = suma / liczba;
      suma = liczba = 0;
      if (srednia <= ZA_WOLNO) return null;
      if (obecne.przyciemnienie !== "brak") obecne = { ...obecne, przyciemnienie: TANSZE[obecne.przyciemnienie] };
      else if (obecne.pikseleNaPunkt > MINIMUM) obecne = { ...obecne, pikseleNaPunkt: Math.max(MINIMUM, obecne.pikseleNaPunkt - KROK) };
      else return null;
      return { ...obecne };
    },
  };
}
