import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import opis from "../model/okolica/okolica.json";
import plik from "../model/parametry.json";
import { bryla } from "./bryla";
import { okolica, wysokoscTerenu } from "./okolica";
import { wczytajParametry } from "./parametry";
import { posadowienie } from "./posadowienie";
import { punktyWidokowe } from "./widok";

const bajty = readFileSync(new URL("../model/okolica/teren.bin", import.meta.url));
const o = okolica(opis, new Float32Array(bajty.buffer.slice(bajty.byteOffset, bajty.byteOffset + bajty.byteLength)));
const parametry = wczytajParametry(plik);
const d = posadowienie(parametry, bryla(parametry), o);

/** Narożnik południowy Działki z ULDK (PL-1992): miejsce, z którego zrobiono zdjęcie Działki. */
const NAROZNIK_POLUDNIOWY = [516135.395, 256089.486] as const;

describe("widok startowy, czyli pierwszy Punkt widokowy", () => {
  const { miejsce, cel } = punktyWidokowe(parametry.punktyWidokowe, o, d)[0]!;

  it("stoi w miejscu zdjęcia Działki, w najbardziej wysuniętym na południe punkcie", () => {
    const [e, n] = d.doSwiata([miejsce[0], miejsce[2]]);

    expect(Math.hypot(e - NAROZNIK_POLUDNIOWY[0], n - NAROZNIK_POLUDNIOWY[1])).toBeLessThan(3);
  });

  it("jest na wysokości oczu 1,65 m nad terenem", () => {
    const swiat = d.doSwiata([miejsce[0], miejsce[2]]);
    const teren = wysokoscTerenu(o, swiat, d.teren) - d.poziomZero;

    expect(miejsce[1] - teren).toBeCloseTo(1.65, 2);
  });

  it("patrzy na dom, na północ ze stoku w dół", () => {
    // Środek obrysu domu jest w 0 układu lokalnego; cel leży nad nim, w bryle domu.
    expect(Math.hypot(cel[0], cel[2])).toBeLessThan(0.01);
    expect(cel[1]).toBeGreaterThan(0);
    expect(cel[1]).toBeLessThan(8);

    const [e0, n0] = d.doSwiata([miejsce[0], miejsce[2]]);
    const [e1, n1] = d.doSwiata([cel[0], cel[2]]);
    const azymut = ((Math.atan2(e1 - e0, n1 - n0) * 180) / Math.PI + 360) % 360;
    expect(azymut).toBeGreaterThan(0);
    expect(azymut).toBeLessThan(45);
    expect(miejsce[1]).toBeGreaterThan(cel[1]);
  });
});

describe("Punkty widokowe", () => {
  const punkt = (zmiany: object) => ({ nazwa: "Próbny", miejsce: [516106.274, 256109.674] as [number, number], nadTerenem: 2, celNadZerem: 3, ...zmiany });

  it("są w kolejności i z nazwami z parametrów", () => {
    const punkty = punktyWidokowe(parametry.punktyWidokowe, o, d);

    expect(punkty.map((p) => p.nazwa)).toEqual(parametry.punktyWidokowe.map((p) => p.nazwa));
  });

  it("stoi w miejscu z parametrów, nadTerenem m nad terenem", () => {
    const { miejsce } = punktyWidokowe([punkt({})], o, d)[0]!;

    const [e, n] = d.doSwiata([miejsce[0], miejsce[2]]);
    expect(e).toBeCloseTo(516106.274, 3);
    expect(n).toBeCloseTo(256109.674, 3);
    expect(miejsce[1] - (wysokoscTerenu(o, [e, n], d.teren) - d.poziomZero)).toBeCloseTo(2, 3);
  });

  it("na tarasie liczy wysokość od terenu wyrównanego pod domem i tarasami", () => {
    const naTarasie = d.doSwiata([0, 5.3]);
    const { miejsce } = punktyWidokowe([punkt({ miejsce: naTarasie, nadTerenem: 1.95 })], o, d)[0]!;

    // Podest tarasu jest na ±0,00, a wyrównany teren 0,30 m niżej.
    expect(miejsce[1]).toBeCloseTo(1.65, 2);
  });

  it("bez celu patrzy na środek domu, a z celem na ten cel, celNadZerem m nad ±0,00", () => {
    const [naDom, naCel] = punktyWidokowe([punkt({ celNadZerem: 2 }), punkt({ cel: [516129.3, 256110.7], celNadZerem: 4 })], o, d);

    expect(naDom!.cel).toEqual([0, 2, 0]);
    const [e, n] = d.doSwiata([naCel!.cel[0], naCel!.cel[2]]);
    expect(e).toBeCloseTo(516129.3, 3);
    expect(n).toBeCloseTo(256110.7, 3);
    expect(naCel!.cel[1]).toBe(4);
  });

  it("odrzuca Punkt widokowy poza Okolicą i podaje jego nazwę", () => {
    expect(() => punktyWidokowe([punkt({ nazwa: "Z Katowic", miejsce: [500000, 260000] })], o, d)).toThrow("Z Katowic");
  });
});
