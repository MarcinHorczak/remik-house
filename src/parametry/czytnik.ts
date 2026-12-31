/**
 * Czytnik pliku parametrów (ADR 0003): odczytuje wartości po ścieżce i rzuca błąd z nazwą parametru, gdy są
 * nieprawidłowe. Typy Parametrów wynikają z funkcji, które je czytają, a nie z osobno pisanych interfejsów.
 */
export type Sprawdzenie = "dodatnia" | "nieujemna";

export class Czytnik {
  constructor(private readonly dane: unknown) {}

  wartosc(sciezka: string): unknown {
    return sciezka
      .split(/\.|\[(\d+)\]/)
      .filter((klucz) => klucz)
      .reduce<unknown>((obiekt, klucz) => (obiekt as Record<string, unknown> | undefined)?.[klucz], this.dane);
  }

  /** Czy parametr jest podany: opcjonalne parametry czyta się tylko wtedy. */
  jest(sciezka: string): boolean {
    return this.wartosc(sciezka) !== undefined;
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

/** Strona świata jak na Rzucie (północ u góry). */
export const STRONY_SWIATA = ["polnoc", "poludnie", "wschod", "zachod"] as const;
export type StronaSwiata = (typeof STRONY_SWIATA)[number];

/** Punkt na Rzucie: [u, v] w metrach, u od lica zewnętrznego ściany zachodniej na wschód, v od lica ściany północnej na południe. */
export type PunktRzutuParteru = [u: number, v: number];

/** Para współrzędnych [wschód, północ]. */
export function wczytajPunkt(c: Czytnik, sciezka: string): [number, number] {
  const punkt = c.wartosc(sciezka);
  if (!Array.isArray(punkt) || punkt.length !== 2) {
    throw new Error(`Parametr ${sciezka} musi być parą współrzędnych [wschód, północ], a jest: ${JSON.stringify(punkt)}`);
  }
  return [c.liczba(`${sciezka}[0]`), c.liczba(`${sciezka}[1]`)];
}

/** Prostokąt na Rzucie od `od` (narożnik północno-zachodni) do `do`. */
export function wczytajProstokat(c: Czytnik, s: string, opis = ""): { od: PunktRzutuParteru; do: PunktRzutuParteru } {
  const r = { od: wczytajPunkt(c, `${s}.od`), do: wczytajPunkt(c, `${s}.do`) };
  if (r.od[0] >= r.do[0] || r.od[1] >= r.do[1]) throw new Error(`Parametr ${s}${opis} musi mieć \`od\` na północny zachód od \`do\`.`);
  return r;
}

/** Łamana z par współrzędnych [wschód, północ], z co najmniej dwoma punktami. */
export function wczytajLamana(c: Czytnik, sciezka: string): [number, number][] {
  const lamana = c.lista(sciezka, (s) => wczytajPunkt(c, s));
  if (lamana.length < 2) {
    throw new Error(`Parametr ${sciezka} musi mieć co najmniej 2 punkty, a ma: ${lamana.length}`);
  }
  return lamana;
}

/** Skrzydło drzwi w ścianie biegnącej wzdłuż `wzdluz`: `zawias` to koniec otworu przy zawiasach, `otwieraDo` strona ściany, w którą się otwiera. */
export function wczytajSkrzydlo(c: Czytnik, sciezka: string, wzdluz: "x" | "z", opis = "") {
  const [wzdluzSciany, wPoprzek]: StronaSwiata[][] =
    wzdluz === "x" ? [["zachod", "wschod"], ["polnoc", "poludnie"]] : [["polnoc", "poludnie"], ["zachod", "wschod"]];
  return {
    zawias: c.jeden(`${sciezka}.zawias`, wzdluzSciany!, opis),
    otwieraDo: c.jeden(`${sciezka}.otwieraDo`, wPoprzek!, opis),
  };
}
export type Skrzydlo = ReturnType<typeof wczytajSkrzydlo>;

/** Opcjonalna wartość true/false; bez niej false. */
export function wczytajPrzelacznik(c: Czytnik, sciezka: string, opis: string): boolean {
  const wartosc = c.wartosc(sciezka);
  if (wartosc === undefined) return false;
  if (typeof wartosc !== "boolean") throw new Error(`Parametr ${sciezka}${opis} musi być true albo false, a jest: ${JSON.stringify(wartosc)}`);
  return wartosc;
}

export function wczytajKolor(c: Czytnik, sciezka: string): string {
  const kolor = c.napis(sciezka);
  if (!/^#[0-9a-f]{6}$/i.test(kolor)) {
    throw new Error(`Parametr ${sciezka} musi być kolorem w zapisie #rrggbb, a jest: ${JSON.stringify(kolor)}`);
  }
  return kolor;
}

/** Liczba całkowita z parametru, o ile jest już odczytana; rzuca błąd z nazwą parametru, gdy nie jest całkowita. */
export function calkowita(sciezka: string, wartosc: number, opis = ""): number {
  if (!Number.isInteger(wartosc)) throw new Error(`Parametr ${sciezka}${opis} musi być liczbą całkowitą, a jest: ${wartosc}`);
  return wartosc;
}
