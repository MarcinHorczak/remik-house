/**
 * Rodzaj drzewa (iglaste albo liściaste) z koloru korony na dwóch archiwalnych ortofotomapach i z kształtu korony.
 *
 * - Na zdjęciu bez liści (wczesna wiosna) zielone są tylko drzewa zimozielone: sosny, świerki, tuje.
 * - Na zdjęciu jesiennym liściaste są żółte, pomarańczowe albo brązowe, a iglaste, łącznie z modrzewiem,
 *   jeszcze zielone. Część liściastych też bywa jesienią zielona, ale mają szerokie korony,
 *   a modrzewie i świerki rosną smukło.
 */
import type { ObrazRgb } from "./png";
import type { Drzewo } from "./wykrywanieDrzew";

export type RodzajDrzewa = "iglaste" | "lisciaste";

export interface ZdjeciaArchiwalne {
  /** Ortofotomapa jesienna: liście przebarwione, igły zielone. */
  jesien: ObrazRgb;
  /** Ortofotomapa bez liści: zielone tylko drzewa zimozielone. */
  bezLisci: ObrazRgb;
}

interface Zasieg {
  zachod: number;
  poludnie: number;
  wschod: number;
  polnoc: number;
}

/** Zieloność korony bez liści (2G − R − B) / (R + G + B), powyżej której drzewo jest zimozielone. */
const ZIMOZIELONE = 0.05;
/** Stosunek R/G korony jesienią, poniżej którego korona jest jeszcze zielona. */
const ZIELONE_JESIENIA = 0.97;
/** Stosunek promienia korony do wysokości, poniżej którego korona jest smukła. */
const SMUKLA_KORONA = 0.22;
/** Część promienia korony, z której uśrednia się kolor, żeby nie łapać terenu i sąsiadów. */
const PROBKA_KORONY = 0.6;

export function rozpoznajRodzaje(drzewa: Drzewo[], zdjecia: ZdjeciaArchiwalne, zasieg: Zasieg): RodzajDrzewa[] {
  return drzewa.map((drzewo) => {
    const [, , wysokosc, promien] = drzewo;
    const [r, g, b] = kolorKorony(zdjecia.bezLisci, drzewo, zasieg);
    if ((2 * g - r - b) / (r + g + b) > ZIMOZIELONE) return "iglaste";
    const [rj, gj] = kolorKorony(zdjecia.jesien, drzewo, zasieg);
    return rj / gj < ZIELONE_JESIENIA && promien / wysokosc < SMUKLA_KORONA ? "iglaste" : "lisciaste";
  });
}

/** Średni kolor obrazu w kole o promieniu `PROBKA_KORONY` promienia korony (co najmniej 0,5 m) wokół szczytu. */
function kolorKorony(obraz: ObrazRgb, [e, n, , promien]: Drzewo, z: Zasieg): [number, number, number] {
  const [skalaX, skalaY] = [obraz.szerokosc / (z.wschod - z.zachod), obraz.wysokosc / (z.polnoc - z.poludnie)];
  const [k0, w0] = [(e - z.zachod) * skalaX - 0.5, (z.polnoc - n) * skalaY - 0.5];
  const r = Math.max(0.5, promien * PROBKA_KORONY) * skalaX;
  const suma = [0, 0, 0];
  let liczba = 0;
  for (let w = Math.ceil(w0 - r); w <= w0 + r; w++) {
    for (let k = Math.ceil(k0 - r); k <= k0 + r; k++) {
      if ((w - w0) ** 2 + (k - k0) ** 2 > r * r || w < 0 || k < 0 || w >= obraz.wysokosc || k >= obraz.szerokosc) continue;
      const i = (w * obraz.szerokosc + k) * 3;
      for (let c = 0; c < 3; c++) suma[c]! += obraz.piksele[i + c]!;
      liczba++;
    }
  }
  if (!liczba) throw new Error(`Drzewo w (${e}, ${n}) leży poza ortofotomapą`);
  return [suma[0]! / liczba, suma[1]! / liczba, suma[2]! / liczba];
}
