import { describe, expect, it } from "vitest";
import plik from "../model/parametry.json";
import { wczytajParametry } from "./parametry";

describe("plik parametrów", () => {
  it("zawiera wartości ze specyfikacji", () => {
    const p = wczytajParametry(plik);

    expect(p.obrys).toEqual({ dlugosc: 12.0, szerokosc: 7.4 });
    expect(p.parter.wysokoscWSwietle).toBe(2.7);
    expect(p.strop.grubosc).toBe(0.3);
    expect(p.scianaKolankowa.wysokosc).toBe(0.5);
    expect(p.dach.kat).toBe(45);
  });

  it("odrzuca brakującą wartość i podaje jej nazwę", () => {
    const bezKata = structuredClone(plik) as Record<string, any>;
    delete bezKata.dach.kat;

    expect(() => wczytajParametry(bezKata)).toThrow("dach.kat");
  });

  it("odrzuca wartość, która nie jest dodatnią liczbą", () => {
    const zlaSzerokosc = structuredClone(plik) as Record<string, any>;
    zlaSzerokosc.obrys.szerokosc = "7,40";

    expect(() => wczytajParametry(zlaSzerokosc)).toThrow("obrys.szerokosc");
  });

  it("odrzuca kąt dachu spoza zakresu 0–90°", () => {
    const plaski = structuredClone(plik) as Record<string, any>;
    plaski.dach.kat = 90;

    expect(() => wczytajParametry(plaski)).toThrow("dach.kat");
  });
});

describe("otwory w pliku parametrów", () => {
  it("parter ma otwory z Rzutu: wejście i dwa inne od północy, przeszklenia na oba tarasy", () => {
    const p = wczytajParametry(plik);
    const parter = p.otwory.filter((o) => o.parapet < p.parter.wysokoscWSwietle);
    const na = (sciana: string) => parter.filter((o) => o.sciana === sciana);

    expect(na("polnocna").map((o) => o.nazwa)).toEqual([
      "drzwi kotłowni",
      "okno łazienki",
      "wejście",
      "okno kuchni",
    ]);
    expect(na("polnocna").find((o) => o.nazwa === "wejście")).toMatchObject({ rodzaj: "drzwi", parapet: 0 });
    expect(na("zachodnia")).toEqual([]);
    expect(na("wschodnia")).toEqual([expect.objectContaining({ rodzaj: "przeszklenie", szerokosc: 2.6 })]);
    expect(na("poludniowa").filter((o) => o.rodzaj === "przeszklenie" && o.parapet === 0)).toHaveLength(3);
  });

  it("szczyt wschodni ma dwa wysokie okna, a zachodni jedno", () => {
    const p = wczytajParametry(plik);
    const wSzczycie = (sciana: string) =>
      p.otwory.filter((o) => o.sciana === sciana && o.parapet > p.parter.wysokoscWSwietle);

    expect(wSzczycie("wschodnia")).toHaveLength(2);
    for (const okno of wSzczycie("wschodnia")) expect(okno.wysokosc).toBeGreaterThanOrEqual(2);
    expect(wSzczycie("zachodnia")).toHaveLength(1);
  });

  it("odrzuca otwór w nieistniejącej ścianie i podaje jego nazwę", () => {
    const zly = structuredClone(plik) as Record<string, any>;
    zly.otwory[0].sciana = "północno-zachodnia";

    expect(() => wczytajParametry(zly)).toThrow(/otwory\[0\]\.sciana.*drzwi kotłowni/);
  });

  it("odrzuca otwór bez szerokości", () => {
    const zly = structuredClone(plik) as Record<string, any>;
    delete zly.otwory[1].szerokosc;

    expect(() => wczytajParametry(zly)).toThrow("otwory[1].szerokosc");
  });
});

describe("okna dachowe w pliku parametrów", () => {
  it("są trzy w połaci północnej i dwa w południowej, jak na Rzucie poddasza", () => {
    const p = wczytajParametry(plik);

    expect(p.oknaDachowe.filter((o) => o.polac === "polnocna")).toHaveLength(3);
    expect(p.oknaDachowe.filter((o) => o.polac === "poludniowa")).toHaveLength(2);
  });

  it("odrzuca okno dachowe w nieistniejącej połaci", () => {
    const zly = structuredClone(plik) as Record<string, any>;
    zly.oknaDachowe[0].polac = "wschodnia";

    expect(() => wczytajParametry(zly)).toThrow("oknaDachowe[0].polac");
  });
});

describe("tarasy w pliku parametrów", () => {
  it("mają wartości ze specyfikacji: podesty 0,30 m nad terenem, taras wschodni 2,05 × 6,80 m na 4 słupach", () => {
    const p = wczytajParametry(plik);

    expect(p.parter.nadTerenem).toBe(0.3);
    expect(p.tarasy.wysokoscPodestu).toBe(0.3);
    expect(p.tarasy.wschodni).toMatchObject({ szerokosc: 2.05, dlugosc: 6.8 });
    expect(p.tarasy.wschodni.slupy.liczba).toBe(4);
  });

  it("odrzuca taras wschodni bez szerokości i podaje nazwę parametru", () => {
    const zly = structuredClone(plik) as Record<string, any>;
    delete zly.tarasy.wschodni.szerokosc;

    expect(() => wczytajParametry(zly)).toThrow("tarasy.wschodni.szerokosc");
  });

  it("odrzuca mniej niż 2 słupy pod dachem tarasu", () => {
    const zly = structuredClone(plik) as Record<string, any>;
    zly.tarasy.wschodni.slupy.liczba = 1;

    expect(() => wczytajParametry(zly)).toThrow("tarasy.wschodni.slupy.liczba");
  });
});
