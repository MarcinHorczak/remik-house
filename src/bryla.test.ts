import { describe, expect, it } from "vitest";
import plik from "../model/parametry.json";
import { bryla, type Bryla } from "./bryla";
import { wczytajParametry, type Parametry } from "./parametry";

const zPliku: Parametry = wczytajParametry(plik);

const zmienOtwor = (p: Parametry, nazwa: string, zmiana: Partial<Parametry["otwory"][number]>): Parametry => ({
  ...p,
  otwory: p.otwory.map((o) => (o.nazwa === nazwa ? { ...o, ...zmiana } : o)),
});

const otwor = (b: Bryla, nazwa: string) => {
  const znaleziony = b.otwory.find((o) => o.nazwa === nazwa);
  if (!znaleziony) throw new Error(`Brak otworu ${nazwa}`);
  return znaleziony;
};

describe("bryła domu", () => {
  it("ma obrys 12,00 × 7,40 m, a kalenica biegnie wzdłuż dłuższej osi", () => {
    const b = bryla(zPliku);

    const u = b.sciany.polnocna.obrys.map(([u]) => u);
    expect(Math.min(...u)).toBeCloseTo(0.35);
    expect(Math.max(...u)).toBeCloseTo(12 - 0.35);
    const szczyt = b.sciany.wschodnia.obrys.map(([u]) => u);
    expect(Math.max(...szczyt) - Math.min(...szczyt)).toBeCloseTo(7.4);
    expect(b.kalenica.os).toBe("x");
  });

  it("ma ściany do 3,50 m (parter 2,70 + strop 0,30 + ścianka kolankowa 0,50)", () => {
    const b = bryla(zPliku);

    for (const sciana of [b.sciany.polnocna, b.sciany.poludniowa]) {
      expect(Math.max(...sciana.obrys.map(([, v]) => v))).toBeCloseTo(3.5);
    }
    const naLicuSzczytu = b.sciany.zachodnia.obrys.filter(([u]) => u === 0 || u === 7.4);
    expect(Math.max(...naLicuSzczytu.map(([, v]) => v))).toBeCloseTo(3.5);
  });

  it("ma dach 45° z kalenicą ok. 7,70 m nad ±0,00, czyli ok. 8 m nad terenem", () => {
    // 3,50 (wierzch ściany) + 3,70 · tg 45° (do osi) + 0,35 / cos 45° (grubość połaci w pionie)
    const b = bryla(zPliku);

    expect(b.kalenica.wysokosc).toBeCloseTo(7.695, 3);
    expect(b.polacie).toHaveLength(2);
    for (const polac of b.polacie) expect(polac.nachylenie).toBeCloseTo(45);
  });

  it("po zmianie kąta dachu na 40° obniża kalenicę do ok. 7,06 m", () => {
    const b = bryla({ ...zPliku, dach: { kat: 40, grubosc: 0.35 } });

    expect(b.kalenica.wysokosc).toBeCloseTo(7.062, 3);
    for (const polac of b.polacie) expect(polac.nachylenie).toBe(40);
  });
});

describe("otwory w bryle", () => {
  it("wycina okno kuchni w ścianie północnej, 9,20–10,60 m od narożnika zachodniego", () => {
    const b = bryla(zPliku);

    expect(b.sciany.polnocna.otwory).toContainEqual({ od: [9.2, 1.05], do: [10.6, 2.3] });
    // Środek obrysu domu to (0, 0, 0), x rośnie na wschód, z na południe.
    const okno = otwor(b, "okno kuchni");
    expect(okno.srodek[0]).toBeCloseTo(3.9);
    expect(okno.srodek[1]).toBeCloseTo(1.675);
    expect(okno.srodek[2]).toBeCloseTo(-3.7);
  });

  it("wycina przeszklenie na taras zadaszony w ścianie wschodniej", () => {
    const okno = otwor(bryla(zPliku), "przeszklenie na taras zadaszony");

    expect(okno.srodek[0]).toBeCloseTo(6);
    expect(okno.srodek[2]).toBeCloseTo(5.35 - 3.7);
  });

  it("po przesunięciu okna o 0,50 m w parametrach przesuwa otwór w Modelu", () => {
    const b = bryla(zmienOtwor(zPliku, "okno kuchni", { srodek: 9.4 }));

    expect(b.sciany.polnocna.otwory).toContainEqual({ od: [8.7, 1.05], do: [10.1, 2.3] });
    expect(otwor(b, "okno kuchni").srodek[0]).toBeCloseTo(3.4);
  });

  it("w szczycie wschodnim wycina dwa wysokie okna, a w zachodnim jedno", () => {
    const b = bryla(zPliku);
    const wSzczycie = (sciana: "wschodnia" | "zachodnia") =>
      b.sciany[sciana].otwory.filter(({ od: [, v] }) => v > 3);

    expect(wSzczycie("wschodnia")).toHaveLength(2);
    expect(wSzczycie("zachodnia")).toHaveLength(1);
  });

  it("odrzuca okno wystające poza ścianę i podaje jego nazwę", () => {
    expect(() => bryla(zmienOtwor(zPliku, "okno kuchni", { srodek: 11.5 }))).toThrow("okno kuchni");
  });

  it("odrzuca okno w szczycie, które wchodzi w dach", () => {
    expect(() => bryla(zmienOtwor(zPliku, "okno sypialni", { wysokosc: 3.5 }))).toThrow("okno sypialni");
  });

  it("odrzuca otwory, które na siebie zachodzą", () => {
    expect(() => bryla(zmienOtwor(zPliku, "wejście", { srodek: 3.9 }))).toThrow(/wejście.*okno łazienki|okno łazienki.*wejście/);
  });
});

describe("okapy", () => {
  it("połacie wysuwają się 0,50 m poza ściany podłużne i 0,40 m poza szczyty", () => {
    const b = bryla(zPliku);

    for (const polac of b.polacie) {
      expect(Math.max(...polac.przekroj.map(([z]) => Math.abs(z)))).toBeCloseTo(3.7 + 0.5);
      expect(polac.dlugosc).toBeCloseTo(12 + 2 * 0.4);
    }
  });

  it("mają podbitkę od lica ściany do krawędzi okapu po obu stronach i przy obu szczytach", () => {
    const b = bryla(zPliku);

    for (const strona of [-1, 1]) {
      const podOkapem = b.podbitki.find((p) => p.przekroj.every(([z]) => strona * z >= 3.7 - 1e-9));
      const z = podOkapem!.przekroj.map(([z]) => Math.abs(z));
      expect(Math.min(...z)).toBeCloseTo(3.7);
      expect(Math.max(...z)).toBeCloseTo(4.2);
      expect(podOkapem!.dlugosc).toBeCloseTo(12.8);
    }
    const przySzczytach = b.podbitki.filter((p) => p.srodekX).map((p) => [p.srodekX, p.dlugosc]);
    expect(przySzczytach).toEqual([
      [expect.closeTo(-6.2), expect.closeTo(0.4)],
      [expect.closeTo(6.2), expect.closeTo(0.4)],
    ]);
  });
});

describe("okna dachowe", () => {
  const zmienOknoDachowe = (nazwa: string, zmiana: Partial<Parametry["oknaDachowe"][number]>): Parametry => ({
    ...zPliku,
    oknaDachowe: zPliku.oknaDachowe.map((o) => (o.nazwa === nazwa ? { ...o, ...zmiana } : o)),
  });

  it("leżą na wierzchu połaci: okno sypialni od północy 1,40 m w poziomie od lica ściany", () => {
    const okno = bryla(zPliku).oknaDachowe.find((o) => o.nazwa === "okno dachowe sypialni północne")!;

    expect(okno.srodek[0]).toBeCloseTo(1.95 - 6);
    expect(okno.srodek[2]).toBeCloseTo(-(3.7 - 1.4));
    // spód połaci 3,50 + 1,40 · tg 45° i grubość połaci w pionie 0,35 / cos 45°
    expect(okno.srodek[1]).toBeCloseTo(4.9 + 0.495, 3);
    expect(okno.nachylenie).toBe(45);
    expect(okno.strona).toBe(-1);
  });

  it("po przesunięciu w parametrach przesuwają się wzdłuż kalenicy", () => {
    const okno = bryla(zmienOknoDachowe("okno dachowe sypialni północne", { srodek: 2.45 })).oknaDachowe[0]!;

    expect(okno.srodek[0]).toBeCloseTo(2.45 - 6);
  });

  it("odrzuca okno dachowe, które wychodzi za kalenicę", () => {
    expect(() => bryla(zmienOknoDachowe("okno dachowe sypialni północne", { odSciany: 3.5 }))).toThrow(
      "okno dachowe sypialni północne",
    );
  });
});

describe("komin", () => {
  it("stoi w północnej połaci nad kominkiem i wystaje ponad kalenicę", () => {
    const { komin } = bryla(zPliku);

    // Kominek na Rzucie parteru: 7,90 m od narożnika zachodniego, 2,45 m od lica ściany północnej.
    expect((komin.od[0] + komin.do[0]) / 2).toBeCloseTo(7.9 - 6);
    expect((komin.od[2] + komin.do[2]) / 2).toBeCloseTo(-3.7 + 2.45);
    expect(komin.od[2]).toBeGreaterThan(-3.7);
    expect(komin.do[2]).toBeLessThan(0);
    expect(komin.do[1]).toBeCloseTo(7.695 + 0.4, 3);
  });

  it("odrzuca komin, który przechodzi przez kalenicę", () => {
    expect(() => bryla({ ...zPliku, komin: { ...zPliku.komin, odScianyPolnocnej: 3.5 } })).toThrow("Komin");
  });
});

describe("ozdobny wiązar", () => {
  it("stoi w obu szczytach, na końcu wysięgu dachu, pod połaciami", () => {
    const b = bryla(zPliku);

    for (const strona of [-1, 1]) {
      const belki = b.wiazary.filter((belka) => strona * belka.od[0] > 6);
      expect(belki.length).toBeGreaterThanOrEqual(4);
      for (const belka of belki) {
        expect(Math.abs(belka.od[0])).toBeLessThanOrEqual(6.4);
        expect(Math.abs(belka.od[0])).toBeGreaterThan(6.0);
        for (const [, y, z] of [belka.od, belka.do]) expect(y).toBeLessThan(3.5 + (3.7 - Math.abs(z)));
      }
      const pionowe = belki.filter((belka) => belka.od[2] === 0 && belka.do[2] === 0);
      expect(pionowe).toHaveLength(1);
      const poziome = belki.filter((belka) => belka.od[1] === belka.do[1]);
      expect(poziome).toHaveLength(1);
    }
  });
});

describe("sprawdzanie dachu", () => {
  it("odrzuca okno dachowe nad okapem, poza obrysem domu", () => {
    const p = { ...zPliku, oknaDachowe: [{ ...zPliku.oknaDachowe[0]!, odSciany: 0.3 }] };
    expect(() => bryla(p)).toThrow(zPliku.oknaDachowe[0]!.nazwa);
  });

  it("odrzuca okno dachowe, które zachodzi na komin", () => {
    const p = {
      ...zPliku,
      oknaDachowe: [{ ...zPliku.oknaDachowe[1]!, srodek: 7.9, odSciany: 2.45 }],
    };
    expect(() => bryla(p)).toThrow(/komin/);
  });

  it("bez wysięgu okapu nie tworzy pustej podbitki", () => {
    const b = bryla({ ...zPliku, okap: { ...zPliku.okap, wzdluzScian: 0 } });
    expect(b.podbitki.every((p) => p.srodekX)).toBe(true);
  });

  it("odrzuca wysięg przy szczytach mniejszy niż belka wiązara", () => {
    expect(() => bryla({ ...zPliku, okap: { ...zPliku.okap, przySzczytach: 0.1 } })).toThrow("okap.przySzczytach");
  });
});
