import { describe, expect, it } from "vitest";
import type { ObrazRgb } from "./png";
import { rozpoznajRodzaje } from "./rodzajDrzew";
import type { Drzewo } from "./wykrywanieDrzew";

/** Obraz 20 × 20 m po 0,5 m/px z zachodnio-północnym narożnikiem w (1000, 2020), w jednym kolorze. */
const obraz = (rgb: [number, number, number]): ObrazRgb => {
  const piksele = new Uint8Array(40 * 40 * 3);
  for (let i = 0; i < 40 * 40; i++) piksele.set(rgb, i * 3);
  return { szerokosc: 40, wysokosc: 40, piksele };
};
const zasieg = { zachod: 1000, polnoc: 2020, wschod: 1020, poludnie: 2000 };

const ZIELONY: [number, number, number] = [70, 95, 55];
const ZOLTY: [number, number, number] = [170, 140, 60];
const BRAZOWY: [number, number, number] = [125, 110, 95];

/** Smukłe (korona 2 m przy 18 m wysokości) i szerokie (4 m przy 12 m) drzewo w środku obrazu. */
const SMUKLE: Drzewo = [1010, 2010, 18, 2];
const SZEROKIE: Drzewo = [1010, 2010, 12, 4];

describe("rodzaj drzewa z ortofotomap jesiennej i bezlistnej", () => {
  it("zielona korona bez liści dookoła to iglaste zimozielone (sosna, świerk, tuja)", () => {
    const zdjecia = { jesien: obraz(ZIELONY), bezLisci: obraz(ZIELONY) };

    expect(rozpoznajRodzaje([SZEROKIE], zdjecia, zasieg)).toEqual(["iglaste"]);
  });

  it("smukła korona zielona jesienią, a bez igieł zimą, to modrzew, czyli iglaste", () => {
    const zdjecia = { jesien: obraz(ZIELONY), bezLisci: obraz(BRAZOWY) };

    expect(rozpoznajRodzaje([SMUKLE], zdjecia, zasieg)).toEqual(["iglaste"]);
  });

  it("korona żółta jesienią i bez liści zimą to liściaste", () => {
    const zdjecia = { jesien: obraz(ZOLTY), bezLisci: obraz(BRAZOWY) };

    expect(rozpoznajRodzaje([SMUKLE, SZEROKIE], zdjecia, zasieg)).toEqual(["lisciaste", "lisciaste"]);
  });

  it("szeroka korona, jesienią jeszcze zielona, to liściaste", () => {
    const zdjecia = { jesien: obraz(ZIELONY), bezLisci: obraz(BRAZOWY) };

    expect(rozpoznajRodzaje([SZEROKIE], zdjecia, zasieg)).toEqual(["lisciaste"]);
  });
});
