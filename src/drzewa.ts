import { osDojazdu } from "./dojazd";
import { odlegloscOdLamanej, odlegloscOdWielokata, type Punkt2180 } from "./okolica";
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

/** Pas przy krawędzi Dojazdu, w którym też nie ma drzew, w metrach: pień nie stoi tuż przy nawierzchni. */
const POBOCZE = 1;

/** Drzewa, których pień nie stoi na Dojeździe (także na łukach) ani na poboczu szerokości `POBOCZE` m przy nim. */
export function drzewaPozaDojazdem(drzewa: Drzewo[], dojazd: Parametry["dojazd"]): Drzewo[] {
  const os = osDojazdu(dojazd);
  return drzewa.filter(([e, n]) => odlegloscOdLamanej([e, n], os) >= dojazd.szerokosc / 2 + POBOCZE);
}
