import { describe, expect, it } from "vitest";
import plik from "../../model/parametry.json";
import { wczytajParametry } from "../parametry";
import { wystroj } from ".";
import { RODZAJE_WYSTROJU } from "./rejestr";

/** Salon parteru w układzie Rzutu (u, v), z dala od ścian i mebli. */
const PROSTOKAT = { od: [9, 4.2], do: [10, 5] };
const MIEJSCE = [9.5, 4.6];

/**
 * Próbny element każdego rodzaju Wystroju w pliku parametrów i wierzch jego brył nad podłogą parteru, w metrach.
 * Model ma tylko gotowy model, bez brył.
 */
const PROBY = {
  regal: { element: { ...PROSTOKAT, tyl: "polnoc", wysokosc: 1.8, polki: 4 }, wierzch: 1.8 },
  dywan: { element: PROSTOKAT, wierzch: 0.022 },
  wieszak: { element: { ...PROSTOKAT, wysokosc: 1.6 }, wierzch: 1.6 },
  polana: { element: { ...PROSTOKAT, wysokosc: 0.7 }, wierzch: 0.7 },
  koc: { element: { ...PROSTOKAT, nad: 0.4, wysokosc: 0.2 }, wierzch: 0.6 },
  pufa: { element: { ...PROSTOKAT, wysokosc: 0.45 }, wierzch: 0.45 },
  obraz: { element: { od: [9, 4.2], do: [10, 4.23], nad: 1.2, wysokosc: 0.6 }, wierzch: 1.8 },
  lustro: { element: { od: [9, 4.2], do: [9.6, 4.22], nad: 1.0, wysokosc: 0.8 }, wierzch: 1.8 },
  recznik: { element: { od: [9, 4.2], do: [9.4, 4.25], nad: 0.9, wysokosc: 0.5 }, wierzch: 1.4 },
  lampaStojaca: { element: { miejsce: MIEJSCE, wysokosc: 1.6 }, wierzch: 1.58 },
  lampkaNocna: { element: { miejsce: MIEJSCE, nad: 0.5 }, wierzch: 0.86 },
  model: { element: { model: "potted_plant_02", miejsce: MIEJSCE, wysokosc: 0.84 }, wierzch: null },
} as const;

const zElementem = (element: object) => ({ ...plik, wystroj: { ...plik.wystroj, parter: [element], poddasze: [] } });

describe("rejestr Wystroju", () => {
  it("zna wszystkie rodzaje Wystroju", () => {
    expect([...RODZAJE_WYSTROJU].sort()).toEqual(Object.keys(PROBY).sort());
  });

  it("nieznany rodzaj daje błąd z listą rodzajów z rejestru", () => {
    expect(() => wczytajParametry(zElementem({ nazwa: "próbna waza", rodzaj: "waza", ...PROSTOKAT }))).toThrow(
      `Parametr wystroj.parter[0].rodzaj (próbna waza) musi być jednym z: ${RODZAJE_WYSTROJU.join(", ")}, a jest: "waza"`,
    );
  });

  describe.each(Object.entries(PROBY))("%s", (rodzaj, { element, wierzch }) => {
    const plikZElementem = zElementem({ nazwa: `próbny ${rodzaj}`, rodzaj, ...element });
    const p = () => wczytajParametry(plikZElementem);

    it("wczytuje się z pliku parametrów", () => {
      expect(p().wystroj.parter[0]).toMatchObject({ nazwa: `próbny ${rodzaj}`, rodzaj, ...element });
    });

    it("stoi w swoim miejscu w salonie, od podłogi do swojej wysokości", () => {
      const [e] = wystroj(p(), { potted_plant_02: [0.7, 0.84, 0.66] }).parter;
      const L = p().obrys.dlugosc;
      if (wierzch === null) {
        // Miejsce [9,5; 4,6] na Rzucie to środek podstawy w rzucie domu: 9,5 − 12 / 2 i 4,6 − 7,4 / 2.
        expect(e!.model).toMatchObject({ nazwa: "potted_plant_02", polozenie: [3.5, 0, 0.9], skala: 1 });
        return;
      }
      expect(e!.czesci.length).toBeGreaterThan(0);
      for (const c of e!.czesci) {
        expect(c.od[0]).toBeGreaterThanOrEqual(9 - L / 2 - 0.2);
        expect(c.do[0]).toBeLessThanOrEqual(10 - L / 2 + 0.2);
        expect(c.od[1]).toBeGreaterThanOrEqual(0);
      }
      expect(Math.max(...e!.czesci.map((c) => c.do[1]))).toBeCloseTo(wierzch, 6);
    });
  });
});
