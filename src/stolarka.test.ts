import { describe, expect, it } from "vitest";
import { ramaOkna, skrzydloDrzwi, skrzydloOkna, type Profil } from "./stolarka";

/** Wymiary profilu: szerokość w licu (mniejszy z boków w płaszczyźnie okna) i głębokość. */
const przekroj = ({ od, do: d }: Profil) => [Math.round(Math.min(d[0] - od[0], d[1] - od[1]) * 1000), Math.round((d[2] - od[2]) * 1000)];

describe("rama okna", () => {
  it("ma cztery profile ościeżnicy z fazą, o tym samym przekroju niezależnie od wymiaru okna", () => {
    const waskie = ramaOkna(0.6, 0.8);
    const szerokie = ramaOkna(1.4, 1.25);

    expect(waskie).toHaveLength(4);
    expect(waskie.every((p) => p.faza > 0 && p.element === "stolarka")).toBe(true);
    expect(szerokie.map(przekroj)).toEqual(waskie.map(przekroj));
  });

  it("leży w otworze: od 0 do szerokości i wysokości", () => {
    const rama = ramaOkna(1.4, 1.25);

    expect(Math.min(...rama.map((p) => p.od[0]))).toBe(0);
    expect(Math.max(...rama.map((p) => p.do[0]))).toBeCloseTo(1.4);
    expect(Math.max(...rama.map((p) => p.do[1]))).toBeCloseTo(1.25);
  });
});

describe("skrzydło okna", () => {
  it("ma profile ramy skrzydła o stałym przekroju i szybę, która rośnie razem z oknem", () => {
    const waskie = skrzydloOkna(0.6, 0.8);
    const szerokie = skrzydloOkna(1.4, 1.25);
    const szyba = (s: typeof waskie) => s.czesci.find((p) => p.element === "szyby")!;

    expect(szerokie.czesci.filter((p) => p.element === "stolarka").map(przekroj)).toEqual(
      waskie.czesci.filter((p) => p.element === "stolarka").map(przekroj),
    );
    expect(szyba(szerokie).do[0] - szyba(szerokie).od[0]).toBeCloseTo(szyba(waskie).do[0] - szyba(waskie).od[0] + 0.8);
  });

  it("ma klamkę od wnętrza na środku wysokości, zawsze tak samo daleko od krawędzi", () => {
    const [waska] = skrzydloOkna(0.6, 0.8).okucia;
    const [szeroka] = skrzydloOkna(1.4, 1.25).okucia;

    expect(waska!.model).toBe("klamka");
    expect(0.6 - waska!.polozenie[0]).toBeCloseTo(1.4 - szeroka!.polozenie[0]);
    expect(szeroka!.polozenie[1]).toBeCloseTo(1.25 / 2);
    expect(szeroka!.strona).toBe(1);
  });
});

describe("skrzydło drzwi", () => {
  it("drzwi pełne mają płyciny, a szklane ramę i szybę", () => {
    const pelne = skrzydloDrzwi(0.8, 2.0, 0.04, "pelne");
    const szklane = skrzydloDrzwi(0.85, 2.3, 0.04, "szklane");

    expect(pelne.czesci.length).toBeGreaterThan(6);
    expect(pelne.czesci.some((p) => p.element === "szyby")).toBe(false);
    expect(szklane.czesci.filter((p) => p.element === "szyby")).toHaveLength(1);
  });

  it("ma klamki po obu stronach przy krawędzi z zamkiem i trzy zawiasy przy krawędzi z zawiasami", () => {
    const { okucia } = skrzydloDrzwi(0.8, 2.0, 0.04, "pelne");
    const klamki = okucia.filter((o) => o.model === "klamka");
    const zawiasy = okucia.filter((o) => o.model === "zawias");

    expect(klamki.map((k) => k.strona).sort()).toEqual([-1, 1]);
    expect(klamki.every((k) => k.polozenie[0] > 0.6 && Math.abs(k.polozenie[1] - 1.0) < 0.05)).toBe(true);
    expect(zawiasy).toHaveLength(3);
    expect(zawiasy.every((z) => z.polozenie[0] === 0)).toBe(true);
  });

  it("szersze drzwi nie zmieniają ram ani okuć, tylko płyciny i ich położenie", () => {
    const [a, b] = [skrzydloDrzwi(0.8, 2.0, 0.04, "pelne"), skrzydloDrzwi(1.0, 2.0, 0.04, "pelne")];
    const odKrawedzi = (s: typeof a, szer: number) => s.okucia.filter((o) => o.model === "klamka").map((k) => szer - k.polozenie[0]);

    expect(odKrawedzi(b, 1.0)).toEqual(odKrawedzi(a, 0.8));
    expect(b.okucia.filter((o) => o.model === "zawias").map((z) => z.polozenie[1])).toEqual(
      a.okucia.filter((o) => o.model === "zawias").map((z) => z.polozenie[1]),
    );
  });
});
