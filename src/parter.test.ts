import { describe, expect, it } from "vitest";
import plik from "../model/parametry.json";
import { bryla } from "./bryla";
import { wczytajParametry } from "./parametry";
import { obrysSkrzydla } from "./drzwi";
import { parter } from "./parter";
import { NAJWYZSZY_STOPIEN } from "./spacer";

const zPliku = wczytajParametry(plik);
const zmien = (zmiana: (dane: Record<string, any>) => void) => {
  const dane = structuredClone(plik) as Record<string, any>;
  zmiana(dane);
  const p = wczytajParametry(dane);
  return parter(p, bryla(p));
};

describe("schody na parterze", () => {
  const { schody } = parter(zPliku, bryla(zPliku));

  it("mają równe stopnie, na które się wchodzi, a ostatnie podniesienie prowadzi na podłogę poddasza", () => {
    // 2 biegi po 7 stopni i 4 zabiegowe; 19. podniesienie prowadzi na poddasze, 3,00 m nad ±0,00.
    expect(schody).toHaveLength(18);
    expect(schody[0]!.wierzch).toBeCloseTo(3 / 19);
    for (const [i, s] of schody.slice(1).entries()) {
      expect(s.wierzch - schody[i]!.wierzch).toBeCloseTo(3 / 19);
    }
    expect(3 - schody.at(-1)!.wierzch).toBeCloseTo(3 / 19);
    expect(3 / 19).toBeLessThanOrEqual(NAJWYZSZY_STOPIEN);
  });

  it("zaczynają się od północy w biegu wschodnim, a kończą od północy w biegu zachodnim", () => {
    const srodek = (i: number) => {
      const o = schody[i]!.obrys;
      return [o.reduce((s, [x]) => s + x, 0) / o.length, o.reduce((s, [, z]) => s + z, 0) / o.length] as const;
    };
    const [pierwszy, ostatni] = [srodek(0), srodek(schody.length - 1)];

    expect(pierwszy[0]).toBeGreaterThan(ostatni[0]);
    expect(pierwszy[1]).toBeCloseTo(ostatni[1]);
    expect(srodek(9)[1]).toBeGreaterThan(pierwszy[1] + 1.5);
  });
});

describe("schodek przed wejściem", () => {
  const { przedWejsciem } = parter(zPliku, bryla(zPliku));

  it("ma podest na ±0,00 przed ścianą północną i niższe stopnie dalej od niej, nie wyższe niż stopnie tarasów", () => {
    const [podest, ...stopnie] = przedWejsciem;

    expect(podest!.do[1]).toBe(0);
    expect(podest!.do[2]).toBe(-zPliku.obrys.szerokosc / 2);
    for (const [i, s] of stopnie.entries()) {
      const wyzszy = przedWejsciem[i]!;
      expect(wyzszy.do[1] - s.do[1]).toBeLessThanOrEqual(zPliku.tarasy.stopnie.maksWysokosc + 1e-9);
      expect(s.od[2]).toBeLessThan(wyzszy.od[2]);
    }
    expect(stopnie.at(-1)!.do[1] + zPliku.parter.nadTerenem).toBeLessThanOrEqual(zPliku.tarasy.stopnie.maksWysokosc + 1e-9);
  });
});

describe("drzwi i meble", () => {
  it("skrzydła drzwi zewnętrznych otwierają się na zewnątrz tylko przy wejściu i kotłowni, nad terenem przed ścianą północną", () => {
    const { drzwi } = parter(zPliku, bryla(zPliku));
    const naZewnatrz = drzwi.filter((d) => obrysSkrzydla(d, 1).every(([, z]) => z <= -zPliku.obrys.szerokosc / 2 + 1e-9));

    expect(naZewnatrz.map((d) => d.nazwa).sort()).toEqual(["drzwi kotłowni", "wejście"]);
  });

  it("odrzuca drzwi poza swoją ścianą działową i podaje nazwy", () => {
    expect(() =>
      zmien((d) => {
        d.parter.drzwi[0].srodek = 9;
      }),
    ).toThrow(/drzwi łazienki.*północna strona holu/);
  });

  it("odrzuca mebel poza wnętrzem domu i podaje jego nazwę", () => {
    expect(() =>
      zmien((d) => {
        d.parter.meble[0].od = [0.1, 0.55];
      }),
    ).toThrow("kocioł");
  });
});

describe("styl wnętrz i meble", () => {
  const wn = parter(zPliku, bryla(zPliku));
  const mebel = (nazwa: string) => wn.meble.find((m) => m.nazwa === nazwa)!;
  const elementy = (nazwa: string) => new Set(mebel(nazwa).czesci.map((c) => c.element));

  it("każdy mebel stoi w swoim prostokącie z Rzutu", () => {
    for (const m of [...zPliku.parter.meble]) {
      const [x0, z0] = [m.od[0] - zPliku.obrys.dlugosc / 2, m.od[1] - zPliku.obrys.szerokosc / 2];
      const [x1, z1] = [m.do[0] - zPliku.obrys.dlugosc / 2, m.do[1] - zPliku.obrys.szerokosc / 2];
      for (const c of mebel(m.nazwa).czesci) {
        expect(c.od[0], m.nazwa).toBeGreaterThanOrEqual(x0 - 1e-9);
        expect(c.do[0], m.nazwa).toBeLessThanOrEqual(x1 + 1e-9);
        expect(c.od[2], m.nazwa).toBeGreaterThanOrEqual(z0 - 1e-9);
        expect(c.do[2], m.nazwa).toBeLessThanOrEqual(z1 + 1e-9);
      }
    }
  });

  it("sofa i fotel mają tapicerkę z poduszkami, zaokrąglone, na osobnych nogach", () => {
    for (const nazwa of ["sofa", "fotel"]) {
      const czesci = mebel(nazwa).czesci;
      expect(czesci.filter((c) => c.element === "tapicerka").length, nazwa).toBeGreaterThanOrEqual(4);
      expect(czesci.filter((c) => c.element === "tapicerka").every((c) => (c.zaokraglenie ?? 0) > 0), nazwa).toBe(true);
      expect(czesci.filter((c) => c.element !== "tapicerka" && c.od[1] === 0), nazwa).toHaveLength(4);
    }
    expect(mebel("sofa").czesci.filter((c) => c.element === "tapicerka" && c.od[1] >= 0.4 && c.do[1] <= 0.55).length).toBeGreaterThanOrEqual(2);
  });

  it("łóżko ma drewnianą ramę, materac i poduszki z pościeli oraz tapicerowane wezgłowie", () => {
    expect(elementy("łóżko")).toEqual(new Set(["meble", "posciel", "tapicerka"]));
    expect(mebel("łóżko").czesci.filter((c) => c.element === "posciel").length).toBeGreaterThanOrEqual(4);
  });

  it("krzesło jest z drewna, na czterech nogach, z oparciem po stronie `tyl`", () => {
    const czesci = mebel("krzesło północno-zachodnie").czesci;

    expect(elementy("krzesło północno-zachodnie")).toEqual(new Set(["meble"]));
    expect(czesci.filter((c) => c.od[1] === 0)).toHaveLength(4);
    const oparcie = czesci.filter((c) => c.od[1] > 0.45);
    expect(Math.max(...oparcie.map((c) => c.do[2]))).toBeLessThan(mebel("krzesło północno-zachodnie").obrys[2]![1] - 0.2);
  });

  it("zabudowa kuchenna ma matowe fronty, blat i cokół", () => {
    expect(elementy("zabudowa kuchenna północna")).toEqual(new Set(["fronty", "blat", "akcenty"]));
    expect(elementy("lodówka")).toEqual(new Set(["fronty", "akcenty"]));
  });
});

describe("posadzki", () => {
  it("łazienka, kotłownia i wiatrołap mają płytki zamiast deski", () => {
    const { posadzki } = parter(zPliku, bryla(zPliku));

    expect(posadzki.map((p) => p.nazwa).sort()).toEqual(["kotłownia", "wiatrołap", "łazienka"]);
    expect(posadzki.every((p) => p.czesci.every((c) => c.od[1] >= 0.01 && c.element === "plytki"))).toBe(true);
  });
});
