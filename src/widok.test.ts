import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import opis from "../model/okolica/okolica.json";
import plik from "../model/parametry.json";
import { bryla } from "./bryla";
import { okolica, wysokoscTerenu } from "./okolica";
import { wczytajParametry } from "./parametry";
import { posadowienie } from "./posadowienie";
import { widokStartowy } from "./widok";

const bajty = readFileSync(new URL("../model/okolica/teren.bin", import.meta.url));
const o = okolica(opis, new Float32Array(bajty.buffer.slice(bajty.byteOffset, bajty.byteOffset + bajty.byteLength)));
const parametry = wczytajParametry(plik);
const d = posadowienie(parametry, bryla(parametry), o);

/** Narożnik południowy Działki z ULDK (PL-1992): miejsce, z którego zrobiono zdjęcie Działki. */
const NAROZNIK_POLUDNIOWY = [516135.395, 256089.486] as const;

describe("widok startowy", () => {
  const { miejsce, cel } = widokStartowy(o, d);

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
