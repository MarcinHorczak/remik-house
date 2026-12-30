/** Punkt w układzie PL-1992 (EPSG:2180): [wschód, północ] w metrach. */
export type Punkt2180 = [wschod: number, polnoc: number];

/**
 * Okolica z plików skryptu danych (model/okolica/): zasięg, granica Działki i teren z NMT.
 * Teren to siatka `kolumny` × `wiersze` komórek po `krok` m; `wysokosci[w * kolumny + k]` to wysokość
 * środka komórki w wierszu w (od północy) i kolumnie k (od zachodu), w m n.p.m.
 */
export interface Okolica {
  zasieg: { zachod: number; poludnie: number; wschod: number; polnoc: number };
  /** Granica Działki jako zamknięty pierścień, bez powtórzonego ostatniego punktu. */
  granica: Punkt2180[];
  kolumny: number;
  wiersze: number;
  krok: number;
  wysokosci: Float32Array;
}

interface OpisOkolicy {
  zasieg: Okolica["zasieg"];
  granica: number[][];
  teren: { kolumny: number; wiersze: number; krok: number };
}

/** Łączy opis z okolica.json z wysokościami z teren.bin i sprawdza, że do siebie pasują. */
export function okolica(opis: OpisOkolicy, wysokosci: Float32Array): Okolica {
  const { kolumny, wiersze, krok } = opis.teren;
  if (wysokosci.length !== kolumny * wiersze) {
    throw new Error(`teren.bin ma ${wysokosci.length} wysokości, a okolica.json opisuje siatkę ${kolumny} × ${wiersze}`);
  }
  return {
    zasieg: opis.zasieg,
    granica: opis.granica.map(([e, n]) => [e!, n!]),
    kolumny,
    wiersze,
    krok,
    wysokosci,
  };
}

/** Wysokość terenu w punkcie, interpolowana dwuliniowo między środkami komórek; poza siatką bierze najbliższą krawędź. */
export function wysokoscTerenu(o: Okolica, [e, n]: Punkt2180, wysokosci = o.wysokosci): number {
  const kolumna = Math.min(Math.max((e - o.zasieg.zachod) / o.krok - 0.5, 0), o.kolumny - 1);
  const wiersz = Math.min(Math.max((o.zasieg.polnoc - n) / o.krok - 0.5, 0), o.wiersze - 1);
  const [k0, w0] = [Math.min(Math.floor(kolumna), o.kolumny - 2), Math.min(Math.floor(wiersz), o.wiersze - 2)];
  const [tk, tw] = [kolumna - k0, wiersz - w0];
  const h = (w: number, k: number) => wysokosci[w * o.kolumny + k]!;
  const gora = h(w0, k0) * (1 - tk) + h(w0, k0 + 1) * tk;
  const dol = h(w0 + 1, k0) * (1 - tk) + h(w0 + 1, k0 + 1) * tk;
  return gora * (1 - tw) + dol * tw;
}

/** Środek komórki terenu w wierszu `w` i kolumnie `k`. */
export function srodekKomorki(o: Okolica, w: number, k: number): Punkt2180 {
  return [o.zasieg.zachod + (k + 0.5) * o.krok, o.zasieg.polnoc - (w + 0.5) * o.krok];
}

/** Czy punkt leży wewnątrz wielokąta (reguła parzystości przecięć). */
export function wWielokacie([x, y]: Punkt2180, wielokat: Punkt2180[]): boolean {
  let wewnatrz = false;
  for (let i = 0, j = wielokat.length - 1; i < wielokat.length; j = i++) {
    const [xi, yi] = wielokat[i]!;
    const [xj, yj] = wielokat[j]!;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) wewnatrz = !wewnatrz;
  }
  return wewnatrz;
}

/** Odległość punktu od wielokąta: 0 wewnątrz, poza nim odległość od najbliższej krawędzi. */
export function odlegloscOdWielokata(punkt: Punkt2180, wielokat: Punkt2180[]): number {
  if (wWielokacie(punkt, wielokat)) return 0;
  return odlegloscOdLamanej(punkt, [...wielokat, wielokat[0]!]);
}

/** Odległość punktu od najbliższego odcinka łamanej. */
export function odlegloscOdLamanej([px, py]: Punkt2180, lamana: Punkt2180[]): number {
  let min = Infinity;
  for (let i = 1; i < lamana.length; i++) {
    const [ax, ay] = lamana[i - 1]!;
    const [bx, by] = lamana[i]!;
    const [vx, vy] = [bx - ax, by - ay];
    const dlugosc2 = vx * vx + vy * vy;
    const t = dlugosc2 === 0 ? 0 : Math.min(1, Math.max(0, ((px - ax) * vx + (py - ay) * vy) / dlugosc2));
    min = Math.min(min, Math.hypot(px - ax - t * vx, py - ay - t * vy));
  }
  return min;
}
