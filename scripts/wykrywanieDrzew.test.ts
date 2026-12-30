import { describe, expect, it } from "vitest";
import { wykryjDrzewa, type Nmpt } from "./wykrywanieDrzew";

/** Siatka NMPT 40 × 40 m po 0,5 m na płaskim terenie 200 m n.p.m., z przedmiotami nad terenem z `nad(e, n)`. */
function nmpt(nad: (e: number, n: number) => number): Nmpt {
  const [kolumny, wiersze, krok] = [80, 80, 0.5];
  const zasieg = { zachod: 1000, polnoc: 2040 };
  const wysokosci = new Float32Array(kolumny * wiersze);
  for (let w = 0; w < wiersze; w++) {
    for (let k = 0; k < kolumny; k++) {
      wysokosci[w * kolumny + k] = 200 + nad(zasieg.zachod + (k + 0.5) * krok, zasieg.polnoc - (w + 0.5) * krok);
    }
  }
  return { zachod: zasieg.zachod, polnoc: zasieg.polnoc, kolumny, wiersze, krok, wysokosci };
}
const plaskiTeren = () => 200;

/** Korona drzewa: stożek o szczycie `h` m w (e0, n0) i promieniu `r`, z nierównościami listowia. */
const drzewo = (e0: number, n0: number, h: number, r: number) => (e: number, n: number) => {
  const d = Math.hypot(e - e0, n - n0);
  if (d > r) return 0;
  return h * (1 - 0.5 * (d / r)) - (d > 0.3 ? 0.6 * Math.abs(Math.sin(e * 7.3) * Math.cos(n * 5.1)) : 0);
};

/** Budynek o płaskim dachu 7 m nad terenem. */
const budynek = (e0: number, n0: number, e1: number, n1: number) => (e: number, n: number) =>
  e >= e0 && e <= e1 && n >= n0 && n <= n1 ? 7 : 0;

describe("wykrywanie drzew z NMPT", () => {
  it("znajduje drzewo w miejscu szczytu korony, z wysokością nad terenem", () => {
    const drzewa = wykryjDrzewa(nmpt(drzewo(1015.25, 2020.25, 12, 3)), plaskiTeren);

    expect(drzewa).toHaveLength(1);
    const [[e, n, wysokosc, promien]] = drzewa as [[number, number, number, number]];
    expect(e).toBeCloseTo(1015, 0);
    expect(n).toBeCloseTo(2020, 0);
    expect(wysokosc).toBeCloseTo(12, 0);
    expect(promien).toBeGreaterThan(1.5);
    expect(promien).toBeLessThan(4);
  });

  it("nie bierze dachu budynku ani jego krawędzi za drzewa", () => {
    const drzewa = wykryjDrzewa(
      nmpt((e, n) => Math.max(budynek(1005, 2005, 1017, 2015)(e, n), drzewo(1030, 2030, 9, 2.5)(e, n))),
      plaskiTeren,
    );

    expect(drzewa).toHaveLength(1);
    expect(drzewa[0]![0]).toBeCloseTo(1030, 0);
  });

  it("pomija krzewy niższe niż 3 m", () => {
    expect(wykryjDrzewa(nmpt(drzewo(1015, 2020, 2.5, 1.5)), plaskiTeren)).toHaveLength(0);
  });
});
