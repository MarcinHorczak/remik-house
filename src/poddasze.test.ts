import { describe, expect, it } from "vitest";
import plik from "../model/parametry.json";
import { bryla, type Pryzma } from "./bryla";
import { wczytajParametry } from "./parametry";
import { poddasze } from "./poddasze";

const zPliku = wczytajParametry(plik);
const zmien = (zmiana: (dane: Record<string, any>) => void) => {
  const dane = structuredClone(plik) as Record<string, any>;
  zmiana(dane);
  const p = wczytajParametry(dane);
  return poddasze(p, bryla(p));
};
const [L, W] = [zPliku.obrys.dlugosc, zPliku.obrys.szerokosc];
/** Środki okien dachowych w rzucie domu. */
const oknaDachowe = bryla(zPliku).oknaDachowe.map((o) => ({ x: o.srodek[0], z: o.srodek[2], szerokosc: o.szerokosc, strona: o.strona }));
/** Czy pryzma wzdłuż x przykrywa punkt rzutu (x, z) po stronie `strona` kalenicy. */
const przykrywa = (pryzma: Pryzma, x: number, z: number) => {
  const zs = pryzma.przekroj.map(([z]) => z);
  const srodek = pryzma.srodekX ?? 0;
  return Math.abs(x - srodek) < pryzma.dlugosc / 2 && z > Math.min(...zs) && z < Math.max(...zs);
};

describe("poddasze", () => {
  const pd = poddasze(zPliku, bryla(zPliku));

  it("stoi na stropie nad parterem: podłoga 3,00 m nad ±0,00 z otworem nad schodami", () => {
    expect(pd.poziom).toBe(3);
    const [x, z] = [3.5 - L / 2, 5 - W / 2];
    expect(pd.podloga.some((s) => x > s.od[0] && x < s.do[0] && z > s.od[2] && z < s.do[2])).toBe(false);
  });

  it("ściana działowa przy ściance kolankowej sięga obicia skosu, a pod kalenicą jest najwyższa", () => {
    // Spód połaci przy licu wewnętrznym: 3,50 + 0,35 = 3,85 m; obicie 0,02 m to w pionie 0,0283 m przy 45°.
    const sciana = pd.scianyDzialowe.find((s) => s.poczatek[2] === 0.35 - W / 2 && s.kierunek[1] === 1)!;
    const wysokosci = sciana.obrys.map(([, v]) => v);

    expect(sciana.poczatek[1]).toBe(3);
    expect(sciana.obrys.find(([u, v]) => u === 0 && v > 0)![1]).toBeCloseTo(0.8217, 3);
    expect(Math.max(...wysokosci)).toBeCloseTo(7.2 - 0.0283 - 3, 3);
  });

  it("krokwie i obicie omijają okna dachowe, przez które wpada światło", () => {
    for (const o of oknaDachowe) {
      const naOknie = pd.krokwie.filter((k) => Math.sign(k.od[2]) === o.strona && Math.abs(k.od[0] - o.x) < o.szerokosc / 2);
      expect(naOknie).toEqual([]);
      expect(pd.obicie.some((pryzma) => przykrywa(pryzma, o.x, o.z))).toBe(false);
    }
    expect(pd.obicie.some((pryzma) => przykrywa(pryzma, 0, -1))).toBe(true);
  });

  it("ma krokwie nie rzadziej niż co maksymalny rozstaw, poza oknami i kominem, i jętki nad głową", () => {
    const komin = bryla(zPliku).komin;
    for (const strona of [-1, 1]) {
      const xs = pd.krokwie.filter((k) => Math.sign(k.od[2]) === strona).map((k) => k.od[0]).sort((a, b) => a - b);
      const przerwy = [...oknaDachowe.filter((o) => o.strona === strona).map((o) => o.x), ...(strona < 0 ? [(komin.od[0] + komin.do[0]) / 2] : [])];
      for (const [i, x] of xs.slice(1).entries()) {
        if (przerwy.some((p) => p > xs[i]! && p < x)) continue;
        expect(x - xs[i]!).toBeLessThanOrEqual(zPliku.poddasze.skosy.krokwie.maksRozstaw + 1e-9);
      }
      expect(xs.at(-1)! - xs[0]!).toBeGreaterThan(L - 1);
    }
    expect(pd.jetki.length).toBeGreaterThan(0);
    for (const j of pd.jetki) expect(j.od[1] - j.przekroj / 2 - pd.poziom).toBeCloseTo(2.6);
  });

  it("odrzuca mebel, który nie mieści się pod skosem, i podaje jego nazwę", () => {
    expect(() =>
      zmien((d) => {
        d.poddasze.meble.find((m: { nazwa: string }) => m.nazwa === "szafa w sypialni").od = [2.45, 0.5];
      }),
    ).toThrow(/szafa w sypialni.*skosem/);
  });

  it("odrzuca drzwi, które nie mieszczą się pod skosem", () => {
    expect(() =>
      zmien((d) => {
        d.poddasze.drzwi[0].srodek = 0.8;
      }),
    ).toThrow(/drzwi sypialni.*skosem/);
  });

  it("do biblioteczki prowadzi Przejście 1,0 × 2,05 m bez skrzydła, z tunelem i opaskami, które nie zachodzą na szafy", () => {
    // Ściana „korytarz i łazienka–biblioteczka”: oś x 8,07, grubość 0,13, czyli lica w 8,005 i 8,135 na Rzucie.
    // Otwór 2,91–3,91 w z; szafy w biblioteczce kończą się w 2,82 i zaczynają w 4,00.
    expect(pd.drzwi.map((d) => d.nazwa)).not.toContain("drzwi biblioteczki");
    expect(pd.drzwi.map((d) => d.nazwa)).not.toContain("przejście do biblioteczki");
    const przyScianie = pd.oscieznice
      .map((o) => ({ x0: o.od[0] + L / 2, x1: o.do[0] + L / 2, y1: o.do[1] - pd.poziom, z0: o.od[2] + W / 2, z1: o.do[2] + W / 2 }))
      .filter((o) => o.x1 > 7.9 && o.x0 < 8.25);
    const tunel = przyScianie.filter((o) => o.x0 <= 8.005 + 1e-6 && o.x1 >= 8.135 - 1e-6);
    const opaskiKorytarza = przyScianie.filter((o) => o.x1 <= 8.005 + 1e-6);
    const opaskiBiblioteczki = przyScianie.filter((o) => o.x0 >= 8.135 - 1e-6);

    expect(tunel.map((o) => [o.z0, o.z1, o.y1].map((n) => Math.round(n * 100) / 100))).toEqual(
      expect.arrayContaining([expect.arrayContaining([2.91]), expect.arrayContaining([3.91]), expect.arrayContaining([2.05])]),
    );
    expect(opaskiKorytarza).toHaveLength(3);
    expect(opaskiBiblioteczki).toHaveLength(3);
    for (const o of przyScianie) {
      expect(o.z0).toBeGreaterThanOrEqual(2.82);
      expect(o.z1).toBeLessThanOrEqual(4.0);
    }
  });

  it("łazienka na poddaszu ma płytki na podłodze poddasza", () => {
    expect(pd.posadzki.map((p) => p.nazwa)).toEqual(["łazienka"]);
    expect(pd.posadzki[0]!.czesci.every((c) => c.od[1] >= pd.poziom + 0.01)).toBe(true);
  });
});
