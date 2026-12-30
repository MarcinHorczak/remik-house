import { describe, expect, it } from "vitest";
import { jakoscPoczatkowa, regulatorJakosci, type UstawieniaObrazu } from "./jakosc";

describe("jakość na starcie", () => {
  it("na komputerze ma wygładzanie, ostre tekstury, miękkie cienie i do 2 pikseli na punkt", () => {
    expect(jakoscPoczatkowa({ dotyk: false, pikseleNaPunkt: 3 })).toEqual({
      pikseleNaPunkt: 2,
      wygladzanie: true,
      anizotropia: 8,
      cienie: { mapa: 4096, miekkie: true },
      przyciemnienie: "pelne",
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

  it("na telefonie przyciemnienie narożników jest od startu liczone taniej", () => {
    expect(jakoscPoczatkowa({ dotyk: true, pikseleNaPunkt: 3 }).przyciemnienie).toBe("tanie");
  });

  it("nie przekracza gęstości pikseli ekranu", () => {
    expect(jakoscPoczatkowa({ dotyk: false, pikseleNaPunkt: 1 }).pikseleNaPunkt).toBe(1);
    expect(jakoscPoczatkowa({ dotyk: true, pikseleNaPunkt: 1 }).pikseleNaPunkt).toBe(1);
  });
});

describe("regulator jakości", () => {
  const komputer = { pikseleNaPunkt: 2, przyciemnienie: "pelne" } as const;
  const klatki = (r: ReturnType<typeof regulatorJakosci>, ms: number, ile: number) => {
    let wynik: UstawieniaObrazu | null = null;
    for (let i = 0; i < ile; i++) wynik = r.klatka(ms) ?? wynik;
    return wynik;
  };
  const zmiany = (r: ReturnType<typeof regulatorJakosci>, ms: number, ile: number) => {
    const wynik: UstawieniaObrazu[] = [];
    for (let i = 0; i < ile; i++) {
      const nowe = r.klatka(ms);
      if (nowe !== null) wynik.push(nowe);
    }
    return wynik;
  };

  it("przy płynnym obrazie nic nie zmienia", () => {
    expect(klatki(regulatorJakosci(komputer), 16, 600)).toBeNull();
  });

  it("gdy obraz się tnie, najpierw liczy przyciemnienie narożników taniej, potem je wyłącza, a dopiero potem obniża rozdzielczość", () => {
    const kolejne = zmiany(regulatorJakosci({ pikseleNaPunkt: 1.5, przyciemnienie: "pelne" }), 50, 3000);

    expect(kolejne.slice(0, 2)).toEqual([
      { pikseleNaPunkt: 1.5, przyciemnienie: "tanie" },
      { pikseleNaPunkt: 1.5, przyciemnienie: "brak" },
    ]);
    const piksele = kolejne.slice(2).map((u) => u.pikseleNaPunkt);
    expect(piksele.length).toBeGreaterThan(1);
    for (let i = 1; i < piksele.length; i++) expect(piksele[i]).toBeLessThan(piksele[i - 1]!);
    expect(piksele.at(-1)).toBe(0.75);
    expect(kolejne.every((u, i) => i < 1 || u.przyciemnienie === "brak")).toBe(true);
  });

  it("na telefonie, który zaczyna od taniego przyciemnienia, najpierw je wyłącza", () => {
    const [pierwsza] = zmiany(regulatorJakosci({ pikseleNaPunkt: 1.5, przyciemnienie: "tanie" }), 50, 200);

    expect(pierwsza).toEqual({ pikseleNaPunkt: 1.5, przyciemnienie: "brak" });
  });

  it("pomija pierwsze, wolne klatki po wczytaniu, gdy przeglądarka przygotowuje tekstury", () => {
    const r = regulatorJakosci(komputer);
    klatki(r, 200, 5);

    expect(klatki(r, 16, 600)).toBeNull();
  });

  it("pomija przerwy, gdy karta przeglądarki była w tle", () => {
    expect(klatki(regulatorJakosci(komputer), 5000, 600)).toBeNull();
  });
});
