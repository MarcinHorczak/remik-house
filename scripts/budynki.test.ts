import { describe, expect, it } from "vitest";
import type { Budynek } from "../src/budynki";
import type { ObrazRgb } from "./png";
import { budynkiLod2, budynkiZObrysow, kolorDachu, obrysyBdot } from "./budynki";
import type { Nmpt } from "./wykrywanieDrzew";

const pierscien = (punkty: number[][]) =>
  `<gml:Polygon><gml:exterior><gml:LinearRing>${[...punkty, punkty[0]!]
    .map((p) => `<gml:pos srsDimension="3">${p.join(" ")}</gml:pos>`)
    .join("")}</gml:LinearRing></gml:exterior></gml:Polygon>`;
const powierzchnia = (rodzaj: string, punkty: number[][]) =>
  `<bldg:boundedBy><bldg:${rodzaj}><bldg:lod2MultiSurface><gml:MultiSurface>${pierscien(punkty)}</gml:MultiSurface></bldg:lod2MultiSurface></bldg:${rodzaj}></bldg:boundedBy>`;

/** Budynek LOD2 10 × 6 m z dachem dwuspadowym: grunt 200 m, okap 203 m, kalenica 206 m. */
function budynekGml(id: string, e: number, n: number): string {
  const grunt = [
    [e, n, 200],
    [e + 10, n, 200],
    [e + 10, n + 6, 200],
    [e, n + 6, 200],
  ];
  return `<core:cityObjectMember><bldg:Building gml:id="${id}">
    ${powierzchnia("GroundSurface", grunt)}
    ${powierzchnia("WallSurface", [[e, n, 200], [e + 10, n, 200], [e + 10, n, 203], [e, n, 203]])}
    ${powierzchnia("WallSurface", [[e + 10, n, 200], [e + 10, n + 6, 200], [e + 10, n + 6, 203], [e + 10, n + 3, 206], [e + 10, n, 203]])}
    ${powierzchnia("RoofSurface", [[e, n, 203], [e + 10, n, 203], [e + 10, n + 3, 206], [e, n + 3, 206]])}
  </bldg:Building></core:cityObjectMember>`;
}

describe("budynki LOD2 z CityGML", () => {
  it("odczytuje obrys, grunt oraz ściany i dachy każdego budynku, bez powtórzonego punktu zamykającego", () => {
    const gml = `<core:CityModel>${budynekGml("A", 1000, 2000)}${budynekGml("B", 1050, 2000)}</core:CityModel>`;

    const budynki = budynkiLod2(gml);

    expect(budynki).toHaveLength(2);
    const [a] = budynki;
    expect(a!.zrodlo).toBe("lod2");
    expect(a!.grunt).toBe(200);
    expect(a!.obrys).toEqual([
      [1000, 2000],
      [1010, 2000],
      [1010, 2006],
      [1000, 2006],
    ]);
    expect(a!.sciany).toHaveLength(2);
    expect(a!.dachy).toHaveLength(1);
    expect(a!.sciany[1]).toEqual([
      [1010, 2000, 200],
      [1010, 2006, 200],
      [1010, 2006, 203],
      [1010, 2003, 206],
      [1010, 2000, 203],
    ]);
    expect(budynki[1]!.obrys[0]).toEqual([1050, 2000]);
  });
});

const bubd = (kategoria: string, punkty: number[][], kondygnacje?: number) =>
  `<gml:featureMember><ot:OT_BUBD_A gml:id="x"><ot:kategoriaIstnienia>${kategoria}</ot:kategoriaIstnienia>${
    kondygnacje === undefined ? "" : `<ot:liczbaKondygnacji>${kondygnacje}</ot:liczbaKondygnacji>`
  }<ot:geometria>
  <gml:Polygon srsName="EPSG:2180"><gml:exterior><gml:LinearRing><gml:posList>${[...punkty, punkty[0]!].flat().join(" ")}</gml:posList>
  </gml:LinearRing></gml:exterior></gml:Polygon></ot:geometria></ot:OT_BUBD_A></gml:featureMember>`;

describe("obrysy budynków z BDOT10k", () => {
  const kwadrat = (e: number) => [
    [e, 2000],
    [e + 8, 2000],
    [e + 8, 2008],
    [e, 2008],
  ];

  it("odczytuje obrysy i liczbę kondygnacji istniejących budynków, także w budowie, a pomija zniszczone", () => {
    const xml = `<gml:FeatureCollection>${bubd("eksploatowany", kwadrat(1000), 2)}${bubd("w budowie", kwadrat(1020))}${bubd("zniszczony", kwadrat(1040), 1)}</gml:FeatureCollection>`;

    expect(obrysyBdot(xml)).toEqual([
      { obrys: kwadrat(1000), kondygnacje: 2 },
      { obrys: kwadrat(1020), kondygnacje: undefined },
    ]);
  });
});

/** NMPT 60 × 40 m po 0,5 m nad płaskim terenem 200 m n.p.m., z przedmiotami nad terenem z `nad(e, n)`. */
function nmpt(nad: (e: number, n: number) => number): Nmpt {
  const [kolumny, wiersze, krok, zachod, polnoc] = [120, 80, 0.5, 1000, 2040];
  const wysokosci = new Float32Array(kolumny * wiersze);
  for (let w = 0; w < wiersze; w++) {
    for (let k = 0; k < kolumny; k++) wysokosci[w * kolumny + k] = 200 + nad(zachod + (k + 0.5) * krok, polnoc - (w + 0.5) * krok);
  }
  return { zachod, polnoc, kolumny, wiersze, krok, wysokosci };
}
const plaskiTeren = () => 200;
const prostokat = (e0: number, n0: number, e1: number, n1: number) => [
  [e0, n0],
  [e1, n0],
  [e1, n1],
  [e0, n1],
] as [number, number][];

describe("bryły budynków z obrysów BDOT10k", () => {
  const lod2: Budynek[] = budynkiLod2(budynekGml("A", 1005, 2005));

  it("buduje bryłę z płaskim dachem na wysokości z NMPT dla budynku, którego nie ma w LOD2", () => {
    const dach = (e: number, n: number) => (e > 1030 && e < 1042 && n > 2010 && n < 2018 ? 6.5 : 0);

    const [bryla, ...reszta] = budynkiZObrysow([{ obrys: prostokat(1030, 2010, 1042, 2018), kondygnacje: 2 }], lod2, nmpt(dach), plaskiTeren);

    expect(reszta).toEqual([]);
    expect(bryla!.zrodlo).toBe("bdot");
    expect(bryla!.grunt).toBe(200);
    expect(bryla!.obrys).toEqual(prostokat(1030, 2010, 1042, 2018));
    expect(bryla!.sciany).toHaveLength(4);
    expect(bryla!.dachy).toHaveLength(1);
    const wysokosci = [...bryla!.sciany, ...bryla!.dachy].flat().map(([, , h]) => h);
    expect(Math.min(...wysokosci)).toBe(200);
    expect(Math.max(...wysokosci)).toBeCloseTo(206.5, 1);
  });

  it("pomija obrysy, które pokrywa budynek z LOD2", () => {
    // Obrys z BDOT10k trochę przesunięty względem budynku A z LOD2.
    expect(budynkiZObrysow([{ obrys: prostokat(1005.4, 2004.8, 1015.3, 2011.1), kondygnacje: 1 }], lod2, nmpt(() => 0), plaskiTeren)).toEqual([]);
  });

  it("budynek niewidoczny w NMPT (np. nowszy niż nalot) ma najmniejszą wysokość parterowego budynku", () => {
    const [bryla] = budynkiZObrysow([{ obrys: prostokat(1030, 2010, 1042, 2018), kondygnacje: 1 }], lod2, nmpt(() => 0), plaskiTeren);

    expect(Math.max(...bryla!.dachy.flat().map(([, , h]) => h))).toBeCloseTo(203, 1);
  });

  it("drzewa nad budynkiem nie zawyżają bryły ponad to, co wynika z liczby kondygnacji", () => {
    const korona = (e: number, n: number) => (e > 1028 && e < 1044 && n > 2008 && n < 2020 ? 14 : 0);
    const wysokosc = (kondygnacje: number | undefined) => {
      const [bryla] = budynkiZObrysow([{ obrys: prostokat(1030, 2010, 1042, 2018), kondygnacje }], lod2, nmpt(korona), plaskiTeren);
      return Math.max(...bryla!.dachy.flat().map(([, , h]) => h)) - 200;
    };

    expect(wysokosc(1)).toBeCloseTo(7, 1);
    expect(wysokosc(2)).toBeCloseTo(10, 1);
    // Bez liczby kondygnacji jak budynek piętrowy.
    expect(wysokosc(undefined)).toBeCloseTo(10, 1);
  });
});

describe("kolor dachu z ortofotomapy", () => {
  /** Ortofotomapa 40 × 40 m po 0,25 m/px (zasięg od 1000, 2000), z kolorem piksela z `kolor(e, n)`. */
  function orto(kolor: (e: number, n: number) => [number, number, number]): ObrazRgb {
    const [szerokosc, wysokosc] = [160, 160];
    const piksele = new Uint8Array(szerokosc * wysokosc * 3);
    for (let w = 0; w < wysokosc; w++) {
      for (let k = 0; k < szerokosc; k++) piksele.set(kolor(1000 + (k + 0.5) / 4, 2040 - (w + 0.5) / 4), (w * szerokosc + k) * 3);
    }
    return { szerokosc, wysokosc, piksele };
  }
  const zasieg = { zachod: 1000, poludnie: 2000, wschod: 1040, polnoc: 2040 };
  const trawa: [number, number, number] = [110, 140, 70];

  it("bierze kolor oświetlonej połaci, a pomija połać w cieniu, korony drzew nad dachem i teren wokół", () => {
    const obraz = orto((e, n) => {
      if (e < 1010 || e > 1022 || n < 2010 || n > 2018) return trawa;
      if (e > 1018 && n > 2015) return [60, 110, 40]; // korona drzewa nad narożnikiem dachu
      return n > 2014 ? [190, 80, 60] : [80, 34, 26]; // czerwona dachówka: połać w słońcu i w cieniu
    });

    expect(kolorDachu(prostokat(1010, 2010, 1022, 2018), obraz, zasieg)).toBe("#be503c");
  });

  it("zielony dach zostaje zielony: zieleń pomija się tylko wtedy, gdy obok niej widać dach", () => {
    const zielonyDach = orto((e, n) => (e < 1010 || e > 1022 || n < 2010 || n > 2018 ? trawa : [70, 120, 90]));

    expect(kolorDachu(prostokat(1010, 2010, 1022, 2018), zielonyDach, zasieg)).toBe("#46785a");
  });
});
