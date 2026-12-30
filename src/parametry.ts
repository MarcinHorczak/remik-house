/** Ściana domu według stron świata z Rzutu (północ u góry Rzutu). */
export type Sciana = "polnocna" | "poludniowa" | "wschodnia" | "zachodnia";
export const SCIANY: readonly Sciana[] = ["polnocna", "poludniowa", "wschodnia", "zachodnia"];

/** Okno ma parapet i szybę, drzwi mają pełne skrzydło, przeszklenie to drzwi albo okno do podłogi ze szkła. */
export type RodzajOtworu = "okno" | "drzwi" | "przeszklenie";
const RODZAJE: readonly RodzajOtworu[] = ["okno", "drzwi", "przeszklenie"];

/**
 * Otwór w ścianie. `srodek` to odległość środka otworu od narożnika na licu zewnętrznym:
 * w ścianach północnej i południowej od narożnika zachodniego, w szczytach od narożnika północnego.
 * `parapet` to spód otworu nad ±0,00.
 */
export interface Otwor {
  nazwa: string;
  rodzaj: RodzajOtworu;
  sciana: Sciana;
  srodek: number;
  szerokosc: number;
  parapet: number;
  wysokosc: number;
}

/** Połać dachu według strony świata, w którą jest zwrócona. */
export type StronaDachu = "polnocna" | "poludniowa";
const STRONY_DACHU: readonly StronaDachu[] = ["polnocna", "poludniowa"];

/**
 * Okno dachowe. `srodek` to odległość środka okna od narożnika zachodniego,
 * `odSciany` to odległość środka okna w poziomie od lica ściany pod okapem.
 * `dlugosc` mierzy się wzdłuż spadku połaci.
 */
export interface OknoDachowe {
  nazwa: string;
  polac: StronaDachu;
  srodek: number;
  odSciany: number;
  szerokosc: number;
  dlugosc: number;
}

/** Parametry Modelu, wczytywane z model/parametry.json (ADR 0001). Wymiary w metrach, kąty w stopniach. */
export interface Parametry {
  obrys: { dlugosc: number; szerokosc: number };
  sciany: { grubosc: number };
  parter: { wysokoscWSwietle: number };
  strop: { grubosc: number };
  scianaKolankowa: { wysokosc: number };
  dach: { kat: number; grubosc: number };
  /** Wysięg okapu w poziomie, mierzony od lica ściany. */
  okap: { wzdluzScian: number; przySzczytach: number; gruboscPodbitki: number };
  otwory: Otwor[];
  oknaDachowe: OknoDachowe[];
  /** Komin nad kominkiem: środek `srodek` m od narożnika zachodniego i `odScianyPolnocnej` m od lica ściany północnej. */
  komin: { srodek: number; odScianyPolnocnej: number; szerokosc: number; glebokosc: number; nadKalenice: number };
  /** Ozdobny wiązar w szczytach: przekrój kwadratowej belki i odległość jętki pod spodem kalenicy. */
  wiazar: { belka: number; jetkaPodKalenica: number };
}

type Sprawdzenie = "dodatnia" | "nieujemna";

/** Odczytuje wartości po ścieżce i rzuca błąd z nazwą parametru, gdy są nieprawidłowe. */
class Czytnik {
  constructor(private readonly dane: unknown) {}

  wartosc(sciezka: string): unknown {
    return sciezka
      .split(/\.|\[(\d+)\]/)
      .filter((klucz) => klucz)
      .reduce<unknown>((obiekt, klucz) => (obiekt as Record<string, unknown> | undefined)?.[klucz], this.dane);
  }

  liczba(sciezka: string, sprawdzenie: Sprawdzenie = "dodatnia", opis = ""): number {
    const wartosc = this.wartosc(sciezka);
    const ok =
      typeof wartosc === "number" &&
      Number.isFinite(wartosc) &&
      (sprawdzenie === "dodatnia" ? wartosc > 0 : wartosc >= 0);
    if (!ok) {
      const jaka = sprawdzenie === "dodatnia" ? "dodatnią liczbą" : "liczbą nie mniejszą niż 0";
      throw new Error(`Parametr ${sciezka}${opis} musi być ${jaka}, a jest: ${JSON.stringify(wartosc)}`);
    }
    return wartosc;
  }

  napis(sciezka: string): string {
    const wartosc = this.wartosc(sciezka);
    if (typeof wartosc !== "string" || wartosc.trim() === "") {
      throw new Error(`Parametr ${sciezka} musi być niepustym tekstem, a jest: ${JSON.stringify(wartosc)}`);
    }
    return wartosc;
  }

  jeden<T extends string>(sciezka: string, dozwolone: readonly T[], opis = ""): T {
    const wartosc = this.wartosc(sciezka);
    if (!dozwolone.includes(wartosc as T)) {
      throw new Error(
        `Parametr ${sciezka}${opis} musi być jednym z: ${dozwolone.join(", ")}, a jest: ${JSON.stringify(wartosc)}`,
      );
    }
    return wartosc as T;
  }

  lista<T>(sciezka: string, element: (sciezkaElementu: string) => T): T[] {
    const wartosc = this.wartosc(sciezka);
    if (!Array.isArray(wartosc)) {
      throw new Error(`Parametr ${sciezka} musi być listą, a jest: ${JSON.stringify(wartosc)}`);
    }
    return wartosc.map((_, i) => element(`${sciezka}[${i}]`));
  }
}

/**
 * Sprawdza dane z pliku parametrów i zwraca je jako Parametry.
 * Rzuca błąd z nazwą parametru, gdy wartości brakuje albo jest nieprawidłowa.
 */
export function wczytajParametry(dane: unknown): Parametry {
  const c = new Czytnik(dane);

  const kat = c.liczba("dach.kat");
  if (kat >= 90) {
    throw new Error(`Parametr dach.kat musi być mniejszy niż 90°, a jest: ${kat}`);
  }

  return {
    obrys: { dlugosc: c.liczba("obrys.dlugosc"), szerokosc: c.liczba("obrys.szerokosc") },
    sciany: { grubosc: c.liczba("sciany.grubosc") },
    parter: { wysokoscWSwietle: c.liczba("parter.wysokoscWSwietle") },
    strop: { grubosc: c.liczba("strop.grubosc") },
    scianaKolankowa: { wysokosc: c.liczba("scianaKolankowa.wysokosc") },
    dach: { kat, grubosc: c.liczba("dach.grubosc") },
    okap: {
      wzdluzScian: c.liczba("okap.wzdluzScian", "nieujemna"),
      przySzczytach: c.liczba("okap.przySzczytach", "nieujemna"),
      gruboscPodbitki: c.liczba("okap.gruboscPodbitki"),
    },
    otwory: c.lista("otwory", (s) => {
      const nazwa = c.napis(`${s}.nazwa`);
      const opis = ` (${nazwa})`;
      return {
        nazwa,
        rodzaj: c.jeden(`${s}.rodzaj`, RODZAJE, opis),
        sciana: c.jeden(`${s}.sciana`, SCIANY, opis),
        srodek: c.liczba(`${s}.srodek`, "dodatnia", opis),
        szerokosc: c.liczba(`${s}.szerokosc`, "dodatnia", opis),
        parapet: c.liczba(`${s}.parapet`, "nieujemna", opis),
        wysokosc: c.liczba(`${s}.wysokosc`, "dodatnia", opis),
      };
    }),
    oknaDachowe: c.lista("oknaDachowe", (s) => {
      const nazwa = c.napis(`${s}.nazwa`);
      const opis = ` (${nazwa})`;
      return {
        nazwa,
        polac: c.jeden(`${s}.polac`, STRONY_DACHU, opis),
        srodek: c.liczba(`${s}.srodek`, "dodatnia", opis),
        odSciany: c.liczba(`${s}.odSciany`, "dodatnia", opis),
        szerokosc: c.liczba(`${s}.szerokosc`, "dodatnia", opis),
        dlugosc: c.liczba(`${s}.dlugosc`, "dodatnia", opis),
      };
    }),
    komin: {
      srodek: c.liczba("komin.srodek"),
      odScianyPolnocnej: c.liczba("komin.odScianyPolnocnej"),
      szerokosc: c.liczba("komin.szerokosc"),
      glebokosc: c.liczba("komin.glebokosc"),
      nadKalenice: c.liczba("komin.nadKalenice", "nieujemna"),
    },
    wiazar: { belka: c.liczba("wiazar.belka"), jetkaPodKalenica: c.liczba("wiazar.jetkaPodKalenica") },
  };
}
