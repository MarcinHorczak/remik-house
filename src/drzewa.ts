import type { Budynek } from "./budynki";
import { osDojazdu } from "./dojazd";
import { odlegloscOdLamanej, odlegloscOdWielokata, wWielokacie, type Punkt2180 } from "./okolica";
import type { Parametry } from "./parametry";
import type { ObrysNaDzialce } from "./posadowienie";

/**
 * Drzewo z model/okolica/drzewa.json: [wschód, północ] w PL-1992, wysokość nad terenem i promień korony, w metrach,
 * oraz rodzaj rozpoznany z archiwalnych ortofotomap.
 */
export type Drzewo = [wschod: number, polnoc: number, wysokosc: number, promienKorony: number, rodzaj: "iglaste" | "lisciaste"];

/** Drzewa, które stoją poza obrysami domu i tarasów, nie bliżej niż `bufor` m od nich. */
export function drzewaPozaDomem(drzewa: Drzewo[], obrysy: ObrysNaDzialce[], bufor: number): Drzewo[] {
  return drzewa.filter(([e, n]) => {
    const punkt: Punkt2180 = [e, n];
    return obrysy.every((o) => odlegloscOdWielokata(punkt, o.punkty) >= bufor);
  });
}

/**
 * Drzewa spoza pasu przy lesie: na Działce nie ma drzew bliżej niż `pas.szerokosc` m od jej granicy z lasem
 * (`pas.granica`). Drzewa poza Działką, czyli sam las, zostają.
 */
export function drzewaPozaPasemPrzyLesie(
  drzewa: Drzewo[],
  granicaDzialki: Punkt2180[],
  pas: Parametry["drzewaPrzyLesie"],
): Drzewo[] {
  return drzewa.filter(
    ([e, n]) => !(wWielokacie([e, n], granicaDzialki) && odlegloscOdLamanej([e, n], pas.granica) < pas.szerokosc),
  );
}

/** Pas przy krawędzi Dojazdu, w którym też nie ma drzew, w metrach: pień nie stoi tuż przy nawierzchni. */
const POBOCZE = 1;

/** Drzewa, których pień nie stoi na Dojeździe (także na łukach) ani na poboczu szerokości `POBOCZE` m przy nim. */
export function drzewaPozaDojazdem(drzewa: Drzewo[], dojazd: Parametry["dojazd"]): Drzewo[] {
  const os = osDojazdu(dojazd);
  return drzewa.filter(([e, n]) => odlegloscOdLamanej([e, n], os) >= dojazd.szerokosc / 2 + POBOCZE);
}

/** Drzewa, których pień nie stoi w obrysie sąsiedniego budynku: korona nad dachem w NMPT nie przebija bryły. */
export function drzewaPozaBudynkami(drzewa: Drzewo[], budynki: Budynek[]): Drzewo[] {
  return drzewa.filter(([e, n]) => !budynki.some((b) => wWielokacie([e, n], b.obrys)));
}
