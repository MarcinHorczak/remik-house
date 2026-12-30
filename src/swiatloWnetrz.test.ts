import { describe, expect, it } from "vitest";
import plik from "../model/parametry.json";
import { bryla } from "./bryla";
import { wczytajParametry } from "./parametry";
import { swiatloWnetrz } from "./swiatloWnetrz";

const p = wczytajParametry(plik);
const [L, W, t] = [p.obrys.dlugosc, p.obrys.szerokosc, p.sciany.grubosc];
const sw = swiatloWnetrz(p, bryla(p));
/** Punkt Rzutu [u, v] na wysokości y nad ±0,00, w układzie domu. */
const punkt = (u: number, v: number, y: number): [number, number, number] => [u - L / 2, y, v - W / 2];

describe("światło we wnętrzach", () => {
  it("rozpoznaje pomieszczenie punktu, a na zewnątrz domu i w ścianie zewnętrznej nie ma pomieszczenia", () => {
    expect(sw.pomieszczenia[sw.pomieszczenieW(punkt(1.5, 5, 1))]?.nazwa).toBe("pokój");
    expect(sw.pomieszczenia[sw.pomieszczenieW(punkt(10, 4, 4))]?.nazwa).toBe("biblioteczka");
    expect(sw.pomieszczenieW(punkt(1.5, -0.5, 1))).toBe(-1);
    expect(sw.pomieszczenieW(punkt(1.5, t / 2, 1))).toBe(-1);
  });

  it("w dzień ściana przy oknie jest jaśniejsza niż ściana naprzeciw okna", () => {
    // Pokój: okno do podłogi w ścianie południowej; obok niego ściana zachodnia, naprzeciw ściana północna.
    const przyOknie = sw.zOkien(punkt(t, 6.6, 1.2), [1, 0, 0]);
    const naprzeciw = sw.zOkien(punkt(1.6, 2.81, 1.2), [0, 0, 1]);

    expect(przyOknie).toBeGreaterThan(1.5 * naprzeciw);
    expect(naprzeciw).toBeGreaterThan(0);
  });

  it("dwie ściany stykające się w narożniku dostają różne światło", () => {
    // Narożnik pokoju przy ścianie zachodniej i północnej.
    const zachodnia = sw.zOkien(punkt(t, 3.2, 1.2), [1, 0, 0]);
    const polnocna = sw.zOkien(punkt(0.75, 2.81, 1.2), [0, 0, 1]);

    expect(Math.abs(zachodnia - polnocna)).toBeGreaterThan(0.1 * Math.max(zachodnia, polnocna));
  });

  it("okno nie świeci do innego pomieszczenia", () => {
    // Kotłownia nie ma okna, a obok jest okno łazienki.
    expect(sw.zOkien(punkt(1.9, 1.2, 1.2), [1, 0, 0])).toBe(0);
    expect(sw.zOkien(punkt(1.2, 1.5, 0.01), [0, 1, 0])).toBe(0);
  });

  it("okna dachowe oświetlają podłogę poddasza pod sobą", () => {
    const podOknem = sw.zOkien(punkt(1.95, 1.5, 3.01), [0, 1, 0]);

    expect(podOknem).toBeGreaterThan(0);
  });

  it("nie świecą drzwi z pełnym skrzydłem", () => {
    expect(sw.okna.map((o) => o.nazwa)).not.toContain("wejście");
    expect(sw.okna.map((o) => o.nazwa)).toContain("okno pokoju");
    expect(sw.okna.map((o) => o.nazwa)).toContain("okno dachowe biblioteczki");
  });
});

describe("pomieszczenia w parametrach", () => {
  const zmien = (zmiana: (dane: Record<string, any>) => void) => {
    const dane = structuredClone(plik) as Record<string, any>;
    zmiana(dane);
    const q = wczytajParametry(dane);
    return () => swiatloWnetrz(q, bryla(q));
  };

  it("pomieszczenie wychodzące poza wnętrze domu daje błąd z nazwą", () => {
    expect(
      zmien((d) => {
        d.parter.pomieszczenia[0].prostokaty[0].do = [12.5, 2];
      }),
    ).toThrow(/Pomieszczenie „kotłownia” wychodzi poza wnętrze domu/);
  });

  it("prostokąt pomieszczenia musi mieć `od` na północny zachód od `do`", () => {
    expect(() =>
      wczytajParametry({
        ...plik,
        parter: { ...plik.parter, pomieszczenia: [{ nazwa: "x", prostokaty: [{ od: [2, 2], do: [1, 3] }] }] },
      }),
    ).toThrow(/parter\.pomieszczenia\[0\]\.prostokaty\[0\] \(x\) musi mieć `od` na północny zachód od `do`/);
  });
});
