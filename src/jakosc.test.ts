import { describe, expect, it } from "vitest";
import { jakoscPoczatkowa, regulatorJakosci } from "./jakosc";

describe("jakość na starcie", () => {
  it("na komputerze ma wygładzanie, ostre tekstury, miękkie cienie i do 2 pikseli na punkt", () => {
    expect(jakoscPoczatkowa({ dotyk: false, pikseleNaPunkt: 3 })).toEqual({
      pikseleNaPunkt: 2,
      wygladzanie: true,
      anizotropia: 8,
      cienie: { mapa: 4096, miekkie: true },
    });
  });

  it("na telefonie jest niższa: bez wygładzania, z mniejszą rozdzielczością i prostszym filtrowaniem tekstur", () => {
    const telefon = jakoscPoczatkowa({ dotyk: true, pikseleNaPunkt: 3 });

    expect(telefon.wygladzanie).toBe(false);
    expect(telefon.pikseleNaPunkt).toBeLessThanOrEqual(1.5);
    expect(telefon.anizotropia).toBeLessThanOrEqual(2);
  });

  it("na telefonie cienie są uproszczone, ale widoczne: mniejsza mapa cieni i ostre krawędzie", () => {
    const { cienie } = jakoscPoczatkowa({ dotyk: true, pikseleNaPunkt: 3 });

    expect(cienie.mapa).toBeGreaterThanOrEqual(1024);
    expect(cienie.mapa).toBeLessThan(4096);
    expect(cienie.miekkie).toBe(false);
  });

  it("nie przekracza gęstości pikseli ekranu", () => {
    expect(jakoscPoczatkowa({ dotyk: false, pikseleNaPunkt: 1 }).pikseleNaPunkt).toBe(1);
    expect(jakoscPoczatkowa({ dotyk: true, pikseleNaPunkt: 1 }).pikseleNaPunkt).toBe(1);
  });
});

describe("regulator jakości", () => {
  const klatki = (r: ReturnType<typeof regulatorJakosci>, ms: number, ile: number) => {
    let wynik: number | null = null;
    for (let i = 0; i < ile; i++) wynik = r.klatka(ms) ?? wynik;
    return wynik;
  };

  it("przy płynnym obrazie nie zmienia rozdzielczości", () => {
    expect(klatki(regulatorJakosci(2), 16, 600)).toBeNull();
  });

  it("gdy obraz się tnie, obniża rozdzielczość krok po kroku aż do dolnej granicy", () => {
    const r = regulatorJakosci(1.5);
    const kolejne: number[] = [];
    for (let i = 0; i < 2000; i++) {
      const nowa = r.klatka(50);
      if (nowa !== null) kolejne.push(nowa);
    }

    expect(kolejne.length).toBeGreaterThan(1);
    for (let i = 1; i < kolejne.length; i++) expect(kolejne[i]).toBeLessThan(kolejne[i - 1]!);
    expect(kolejne.at(-1)).toBe(0.75);
  });

  it("pomija pierwsze, wolne klatki po wczytaniu, gdy przeglądarka przygotowuje tekstury", () => {
    const r = regulatorJakosci(2);
    klatki(r, 200, 5);

    expect(klatki(r, 16, 600)).toBeNull();
  });

  it("pomija przerwy, gdy karta przeglądarki była w tle", () => {
    expect(klatki(regulatorJakosci(2), 5000, 600)).toBeNull();
  });
});
