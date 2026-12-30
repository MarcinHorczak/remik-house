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
