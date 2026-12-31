import { describe, expect, it } from "vitest";
import plik from "../../model/parametry.json";
import { wczytajParametry, type Mebel } from "../parametry";
import { czesciMebla, RODZAJE_MEBLI } from ".";

/** Domyślna wysokość mebla każdego rodzaju (wierzch najwyższej części), w metrach. */
const WYSOKOSCI = {
  szafa: 2.2,
  szafka: 0.5,
  stolik: 0.45,
  lozko: 1.0,
  sofa: 0.8,
  fotel: 0.8,
  stol: 0.76,
  krzeslo: 0.85,
  hoker: 0.65,
  piec: 0.92,
  prysznic: 2.0,
  wanna: 0.55,
  wc: 0.85,
  umywalka: 0.85,
  pralka: 0.85,
  kociol: 0.85,
} as const;

/** Co wystaje ponad wysokość mebla: króciec wylotu spalin na płycie Pieca kuchennego. */
const NAD_WYSOKOSC: Record<string, number> = { piec: 0.04 };

/** Mebel rodzaju `rodzaj` w pliku parametrów, z tym, czego ten rodzaj wymaga. */
const mebelWPliku = (rodzaj: string, dodatki: object = {}) => ({ nazwa: `próbny ${rodzaj}`, rodzaj, od: [9, 4], do: [10.2, 5.6], ...dodatki });
const zMeblem = (mebel: object) => ({ ...plik, parter: { ...plik.parter, meble: [mebel] } });
const wymagane = (rodzaj: string) => ({ ...(["lozko", "sofa", "fotel", "krzeslo", "wc", "piec"].includes(rodzaj) ? { tyl: "zachod" } : {}), ...(rodzaj === "piec" ? { rura: 0.13 } : {}) });

describe("rejestr mebli", () => {
  it("zna wszystkie rodzaje mebli z Rzutu", () => {
    expect([...RODZAJE_MEBLI].sort()).toEqual(Object.keys(WYSOKOSCI).sort());
  });

  it("nieznany rodzaj daje błąd z listą rodzajów z rejestru", () => {
    expect(() => wczytajParametry(zMeblem(mebelWPliku("komoda")))).toThrow(
      `Parametr parter.meble[0].rodzaj (próbny komoda) musi być jednym z: ${RODZAJE_MEBLI.join(", ")}, a jest: "komoda"`,
    );
  });

  it("łóżko, sofa, fotel, krzesło, WC i piec wymagają strony `tyl`", () => {
    for (const rodzaj of ["lozko", "sofa", "fotel", "krzeslo", "wc", "piec"]) {
      expect(() => wczytajParametry(zMeblem(mebelWPliku(rodzaj, rodzaj === "piec" ? { rura: 0.13 } : {})))).toThrow(`parter.meble[0].tyl (próbny ${rodzaj})`);
    }
  });

  it("piec wymaga średnicy rury dymowej", () => {
    expect(() => wczytajParametry(zMeblem(mebelWPliku("piec", { tyl: "zachod" })))).toThrow("Parametr parter.meble[0].rura (próbny piec) musi być dodatnią liczbą");
  });

  it("Piec kuchenny stoi tylko na parterze, bo tylko tam rura trafia w komin", () => {
    const naPoddaszu = { ...plik, poddasze: { ...plik.poddasze, meble: [mebelWPliku("piec", { tyl: "zachod", rura: 0.13 })] } };
    expect(() => wczytajParametry(naPoddaszu)).toThrow("Parametr poddasze.meble[0].rodzaj (próbny piec): Piec kuchenny może stać tylko na parterze.");
  });

  describe.each(Object.entries(WYSOKOSCI))("%s", (rodzaj, wysokosc) => {
    const mebel = (dodatki: object = {}): Mebel => wczytajParametry(zMeblem(mebelWPliku(rodzaj, { ...wymagane(rodzaj), ...dodatki }))).parter.meble[0]!;
    const [x0, z0, x1, z1] = [1, 2, 2.2, 3.6];
    const wierzch = (m: Mebel) => Math.max(...czesciMebla(m, x0, z0, x1, z1).map((c) => c.do[1]));

    it("wczytuje się z pliku parametrów", () => {
      expect(mebel()).toMatchObject({ nazwa: `próbny ${rodzaj}`, rodzaj, od: [9, 4], do: [10.2, 5.6] });
    });

    it("mieści się w swoim prostokącie, od podłogi do domyślnej wysokości", () => {
      const czesci = czesciMebla(mebel(), x0, z0, x1, z1);
      expect(czesci.length).toBeGreaterThan(0);
      for (const c of czesci) {
        expect(c.od[0]).toBeGreaterThanOrEqual(x0 - 1e-9);
        expect(c.od[2]).toBeGreaterThanOrEqual(z0 - 1e-9);
        expect(c.do[0]).toBeLessThanOrEqual(x1 + 1e-9);
        expect(c.do[2]).toBeLessThanOrEqual(z1 + 1e-9);
        expect(c.od[1]).toBeGreaterThanOrEqual(0);
      }
      expect(wierzch(mebel())).toBeCloseTo(wysokosc + (NAD_WYSOKOSC[rodzaj] ?? 0), 6);
    });

    it("`wysokosc` zmienia jego wysokość", () => {
      expect(wierzch(mebel({ wysokosc: 1.1 }))).toBeCloseTo(1.1 + (NAD_WYSOKOSC[rodzaj] ?? 0), 6);
    });
  });
});
