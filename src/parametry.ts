/** Parametry Modelu, wczytywane z model/parametry.json (ADR 0001). Wymiary w metrach, kąty w stopniach. */
export interface Parametry {
  obrys: { dlugosc: number; szerokosc: number };
  parter: { wysokoscWSwietle: number };
  strop: { grubosc: number };
  scianaKolankowa: { wysokosc: number };
  dach: { kat: number; grubosc: number };
}

/**
 * Sprawdza dane z pliku parametrów i zwraca je jako Parametry.
 * Rzuca błąd z nazwą parametru, gdy wartości brakuje albo jest nieprawidłowa.
 */
export function wczytajParametry(dane: unknown): Parametry {
  const dodatnia = (sciezka: string): number => {
    const wartosc = sciezka.split(".").reduce<unknown>(
      (obiekt, klucz) => (obiekt as Record<string, unknown> | undefined)?.[klucz],
      dane,
    );
    if (typeof wartosc !== "number" || !Number.isFinite(wartosc) || wartosc <= 0) {
      throw new Error(`Parametr ${sciezka} musi być dodatnią liczbą, a jest: ${JSON.stringify(wartosc)}`);
    }
    return wartosc;
  };

  const kat = dodatnia("dach.kat");
  if (kat >= 90) {
    throw new Error(`Parametr dach.kat musi być mniejszy niż 90°, a jest: ${kat}`);
  }

  return {
    obrys: { dlugosc: dodatnia("obrys.dlugosc"), szerokosc: dodatnia("obrys.szerokosc") },
    parter: { wysokoscWSwietle: dodatnia("parter.wysokoscWSwietle") },
    strop: { grubosc: dodatnia("strop.grubosc") },
    scianaKolankowa: { wysokosc: dodatnia("scianaKolankowa.wysokosc") },
    dach: { kat, grubosc: dodatnia("dach.grubosc") },
  };
}
