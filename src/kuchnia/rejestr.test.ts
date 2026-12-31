import { describe, expect, it } from "vitest";
import plik from "../../model/parametry.json";
import { wczytajParametry } from "../parametry";
import { kuchnia } from ".";
import { RODZAJE_GORNYCH } from "./gorne";
import { RODZAJE_MODULOW } from "./moduly";

/** Sufit parteru nad podłogą, w metrach. */
const SUFIT = 2.7;
/** Ciąg północny z pliku: od u = 8,72 do 11,05 (2,33 m), fronty od południa; szafki górne od 8,72 do 11,65. */
const DLUGOSC_CIAGU = 2.33;
const ZAKRES_GORNYCH = 11.65 - 8.72;

const zCiagiem = (zmiana: (ciag: Record<string, any>) => void) => {
  const dane = structuredClone(plik) as Record<string, any>;
  zmiana(dane.parter.kuchnia.ciagi[0]);
  return wczytajParametry(dane);
};

describe("rejestr Modułów kuchni", () => {
  it("zna rodzaje Modułów pod blatem i szafek górnych", () => {
    expect([...RODZAJE_MODULOW]).toEqual(["szuflady", "drzwi", "cargo", "zmywarka", "zlew", "kuchenkaGazowa", "slepy"]);
    expect([...RODZAJE_GORNYCH]).toEqual(["drzwi", "przeszklona", "okap", "przerwa"]);
  });

  it("nieznany rodzaj Modułu daje błąd z listą rodzajów z rejestru", () => {
    expect(() => zCiagiem((c) => (c.moduly[0].rodzaj = "barek"))).toThrow(
      `Parametr parter.kuchnia.ciagi[0].moduly[0].rodzaj (ciąg północny) musi być jednym z: ${RODZAJE_MODULOW.join(", ")}, a jest: "barek"`,
    );
  });

  it("przerwa w szafkach górnych wymaga wysokości okładziny", () => {
    expect(() => zCiagiem((c) => delete c.gorne.moduly[1].okladzinaDo)).toThrow("parter.kuchnia.ciagi[0].gorne.moduly[1].okladzinaDo (ciąg północny)");
  });

  describe.each(RODZAJE_MODULOW)("Moduł %s na całą długość ciągu", (rodzaj) => {
    const p = zCiagiem((c) => (c.moduly = [{ rodzaj, szerokosc: DLUGOSC_CIAGU }]));
    const { meble, rury } = kuchnia(p, SUFIT);
    const ciag = meble[0]!;

    it("wczytuje się z pliku parametrów", () => {
      expect(p.parter.kuchnia.ciagi[0]!.moduly).toEqual([{ rodzaj, szerokosc: DLUGOSC_CIAGU }]);
    });

    it("ma bryłę w obrysie ciągu z szafkami górnymi, pod sufitem", () => {
      const [xs, zs] = [ciag.obrys.map(([x]) => x), ciag.obrys.map(([, z]) => z)];
      for (const c of ciag.czesci) {
        expect(c.od[0]).toBeGreaterThanOrEqual(Math.min(...xs) - 1e-9);
        expect(c.do[0]).toBeLessThanOrEqual(Math.max(...xs) + 1e-9);
        // Uchwyty, kuchenka i bateria wystają do 6 cm przed blat.
        expect(c.od[2]).toBeGreaterThanOrEqual(Math.min(...zs) - 1e-9);
        expect(c.do[2]).toBeLessThanOrEqual(Math.max(...zs) + 0.06);
        expect(c.do[1]).toBeLessThanOrEqual(SUFIT + 1e-9);
      }
    });

    it("zlew ma baterię, a inne Moduły nie", () => {
      // Wszystkie zlewy w kuchni: ten jeden na całą długość ciągu, w innych ciągach zlewów nie ma.
      expect(rury.length).toBe(rodzaj === "zlew" ? 1 : 0);
    });
  });

  describe.each(RODZAJE_GORNYCH)("szafka górna %s na cały zakres szafek", (rodzaj) => {
    const modul = rodzaj === "przerwa" ? { rodzaj, szerokosc: ZAKRES_GORNYCH, okladzinaDo: 1.45 } : { rodzaj, szerokosc: ZAKRES_GORNYCH };
    const p = zCiagiem((c) => (c.gorne.moduly = [modul]));
    const ciag = kuchnia(p, SUFIT).meble[0]!;
    /** Części ciągu nad spodem szafek górnych (1,45 m), czyli szafki z listwami i światło LED pod nimi. */
    const nadBlatem = ciag.czesci.filter((c) => c.do[1] > 1.45 + 1e-6 && c.od[1] >= 1.45 - 0.03);

    it("wczytuje się z pliku parametrów", () => {
      expect(p.parter.kuchnia.ciagi[0]!.gorne!.moduly).toEqual([modul]);
    });

    it(rodzaj === "przerwa" ? "nie ma szafki, tylko okładzinę" : "ma szafkę do sufitu", () => {
      const szafka = nadBlatem.filter((c) => c.element === "frontyKuchni");
      if (rodzaj === "przerwa") expect(szafka).toEqual([]);
      else expect(Math.max(...szafka.map((c) => c.do[1]))).toBeCloseTo(SUFIT, 6);
    });

    it(rodzaj === "okap" || rodzaj === "przerwa" ? "nie ma listwy LED" : "ma listwę LED pod spodem", () => {
      expect(ciag.czesci.some((c) => c.element === "led")).toBe(rodzaj !== "okap" && rodzaj !== "przerwa");
    });
  });
});
