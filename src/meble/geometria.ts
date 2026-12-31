import type { Prostopadloscian } from "../bryla";
import type { ElementDomu, Mebel, StronaSwiata } from "../parametry";
import type { CzescWnetrza } from "../parter";

export type Prostokat = [x0: number, z0: number, x1: number, z1: number];

const zaokraglij = (x: number) => Math.round(x * 1e4) / 1e4;

/** Prostopadłościan z narożnikami zaokrąglonymi do 0,1 mm. */
export const bryla3 = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Prostopadloscian => ({
  od: [zaokraglij(x0), zaokraglij(y0), zaokraglij(z0)],
  do: [zaokraglij(x1), zaokraglij(y1), zaokraglij(z1)],
});

/** Pas przy stronie `strona` prostokąta, głęboki na `glebokosc`. */
export function pasPrzy(strona: StronaSwiata, x0: number, z0: number, x1: number, z1: number, glebokosc: number): Prostokat {
  switch (strona) {
    case "polnoc":
      return [x0, z0, x1, z0 + glebokosc];
    case "poludnie":
      return [x0, z1 - glebokosc, x1, z1];
    case "zachod":
      return [x0, z0, x0 + glebokosc, z1];
    case "wschod":
      return [x1 - glebokosc, z0, x1, z1];
  }
}

export const BOKI: Record<StronaSwiata, [StronaSwiata, StronaSwiata]> = {
  polnoc: ["zachod", "wschod"],
  poludnie: ["zachod", "wschod"],
  wschod: ["polnoc", "poludnie"],
  zachod: ["polnoc", "poludnie"],
};
export const PRZECIWNA: Record<StronaSwiata, StronaSwiata> = { polnoc: "poludnie", poludnie: "polnoc", wschod: "zachod", zachod: "wschod" };

/** Prostokąt z bokiem `strona` cofniętym o `d` do środka. */
export function bezPasa([x0, z0, x1, z1]: Prostokat, strona: StronaSwiata, d: number): Prostokat {
  switch (strona) {
    case "polnoc":
      return [x0, z0 + d, x1, z1];
    case "poludnie":
      return [x0, z0, x1, z1 - d];
    case "zachod":
      return [x0 + d, z0, x1, z1];
    case "wschod":
      return [x0, z0, x1 - d, z1];
  }
}

/** Prostokąt podzielony na `n` równych części wzdłuż x albo z, z odstępem `szczelina` między nimi. */
export function podzial([x0, z0, x1, z1]: Prostokat, os: "x" | "z", n: number, szczelina: number): Prostokat[] {
  return Array.from({ length: n }, (_, i): Prostokat => {
    const [a, b] = os === "x" ? [x0, x1] : [z0, z1];
    const krok = (b - a + szczelina) / n;
    const [p, q] = [a + i * krok, a + (i + 1) * krok - szczelina];
    return os === "x" ? [p, z0, q, z1] : [x0, p, x1, q];
  });
}

/**
 * Mebel `m` w prostokącie (x0, z0)–(x1, z1) rzutu z pomocnikami do składania jego bryły z prostopadłościanów:
 * części z zaokrągleniem, nogi, tył (strona oparcia, wezgłowia albo zbiornika) i wysokość z parametrów.
 */
export function geometriaMebla(m: Mebel, x0: number, z0: number, x1: number, z1: number) {
  const czesc = (r: Prostokat, y0: number, y1: number, element: ElementDomu, zaokraglenie = 0): CzescWnetrza => ({
    ...bryla3(r[0], y0, r[1], r[2], y1, r[3]),
    element,
    ...(zaokraglenie > 0 ? { zaokraglenie } : {}),
  });
  const tyl = m.tyl ?? "polnoc";
  /** Oś, wzdłuż której biegną boki mebla z oparciem (np. długość sofy). */
  const wzdluz: "x" | "z" = tyl === "polnoc" || tyl === "poludnie" ? "x" : "z";
  return {
    m,
    x0,
    z0,
    x1,
    z1,
    czesc,
    caly: [x0, z0, x1, z1] as Prostokat,
    wglab: (d: number): Prostokat => [x0 + d, z0 + d, x1 - d, z1 - d],
    /** Cztery nogi o przekroju `przekroj`, cofnięte o `wciecie` od narożników. */
    nogi: (y1: number, przekroj: number, element: ElementDomu, wciecie = 0) =>
      [
        [x0 + wciecie, z0 + wciecie],
        [x1 - wciecie - przekroj, z0 + wciecie],
        [x0 + wciecie, z1 - wciecie - przekroj],
        [x1 - wciecie - przekroj, z1 - wciecie - przekroj],
      ].map(([x, z]) => czesc([x!, z!, x! + przekroj, z! + przekroj], 0, y1, element)),
    tyl,
    /** Wysokość z parametru `wysokosc` mebla albo domyślna dla rodzaju. */
    h: (domyslna: number) => m.wysokosc ?? domyslna,
    wzdluz,
    dlugosc: wzdluz === "x" ? x1 - x0 : z1 - z0,
  };
}
export type GeometriaMebla = ReturnType<typeof geometriaMebla>;
