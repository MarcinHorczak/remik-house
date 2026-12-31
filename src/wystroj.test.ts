import { describe, expect, it } from "vitest";
import plik from "../model/parametry.json";
import { bryla } from "./bryla";
import { wczytajParametry } from "./parametry";
import { krok, opisDomu, PROMIEN, swiatSpaceru, type Stopy } from "./spacer";
import { wystroj, type RozmiaryModeli } from "./wystroj";

const zPliku = wczytajParametry(plik);
const [L, W, t] = [zPliku.obrys.dlugosc, zPliku.obrys.szerokosc, zPliku.sciany.grubosc];
/** Rozmiary gotowych modeli (szerokość, wysokość, głębokość) jak po wczytaniu, w metrach. */
const ROZMIARY: RozmiaryModeli = {
  ceramic_vase_01: [0.204, 0.4, 0.204],
  desk_lamp_arm_01: [0.202, 0.893, 0.614],
  potted_plant_02: [0.701, 0.841, 0.657],
  potted_plant_04: [0.168, 0.267, 0.185],
  throw_pillows_01: [1.0, 0.42, 0.579],
  wicker_basket_01: [0.383, 0.117, 0.295],
  wicker_basket_02: [0.365, 0.2, 0.25],
  wooden_bowl_01: [0.313, 0.094, 0.309],
};
const zmien = (zmiana: (dane: Record<string, any>) => void) => {
  const dane = structuredClone(plik) as Record<string, any>;
  zmiana(dane);
  return wystroj(wczytajParametry(dane), ROZMIARY);
};
/** Biblioteczka w rzucie domu (x na wschód, z na południe). */
const biblioteczka = (() => {
  const { od, do: d } = zPliku.poddasze.pomieszczenia.find((p) => p.nazwa === "biblioteczka")!.prostokaty[0]!;
  return { x0: od[0] - L / 2, z0: od[1] - W / 2, x1: d[0] - L / 2, z1: d[1] - W / 2 };
})();

describe("Wystrój biblioteczki", () => {
  const { poddasze } = wystroj(zPliku, ROZMIARY);
  const regaly = poddasze.filter((e) => e.ksiazki.length > 0);

  it("ma regały z książkami wzdłuż obu ścianek kolankowych, w biblioteczce", () => {
    const przyScianie = (z: number) =>
      regaly.filter((r) => r.czesci.some((c) => Math.abs(c.od[2] - z) < 1e-6 || Math.abs(c.do[2] - z) < 1e-6));
    expect(przyScianie(-(W / 2 - t)).length).toBeGreaterThan(0);
    expect(przyScianie(W / 2 - t).length).toBeGreaterThan(0);
    for (const r of regaly) {
      for (const c of r.czesci) {
        expect(c.od[0]).toBeGreaterThanOrEqual(biblioteczka.x0 - 1e-6);
        expect(c.do[0]).toBeLessThanOrEqual(biblioteczka.x1 + 1e-6);
      }
    }
  });
});

describe("książki w regałach", () => {
  const ksiazki = wystroj(zPliku, ROZMIARY).poddasze.flatMap((e) => e.ksiazki);
  const rozne = (wartosci: number[]) => Math.max(...wartosci) - Math.min(...wartosci);

  it("różnią się wysokością, grubością i kolorem grzbietów", () => {
    expect(ksiazki.length).toBeGreaterThan(100);
    expect(rozne(ksiazki.map((k) => k.do[1] - k.od[1]))).toBeGreaterThan(0.08);
    expect(rozne(ksiazki.map((k) => Math.min(k.do[0] - k.od[0], k.do[2] - k.od[2])))).toBeGreaterThan(0.02);
    expect(new Set(ksiazki.map((k) => k.kolor)).size).toBeGreaterThan(5);
  });

  it("wyglądają tak samo przy każdym wczytaniu", () => {
    expect(wystroj(zPliku, ROZMIARY).poddasze.flatMap((e) => e.ksiazki)).toEqual(ksiazki);
  });
});

describe("Wystrój biblioteczki poza regałami", () => {
  const { poddasze } = wystroj(zPliku, ROZMIARY);
  const wBiblioteczce = poddasze.filter((e) => {
    const [x, , z] = e.model?.polozenie ?? e.swiatlo ?? e.czesci[0]!.od;
    return x >= biblioteczka.x0 && x <= biblioteczka.x1 && z >= biblioteczka.z0 && z <= biblioteczka.z1;
  });
  const modele = new Set(wBiblioteczce.flatMap((e) => (e.model ? [e.model.nazwa] : [])));
  const zMaterialu = (element: string) => wBiblioteczce.filter((e) => e.czesci.some((c) => c.element === element));

  it("ma dywan, koc, pufę, poduszkę, rośliny i kosze", () => {
    expect(zMaterialu("dywan")).toHaveLength(1);
    expect(wBiblioteczce.some((e) => e.nazwa.includes("koc"))).toBe(true);
    expect(wBiblioteczce.some((e) => e.nazwa === "pufa" && e.przeszkoda)).toBe(true);
    for (const model of ["throw_pillows_01", "potted_plant_02", "potted_plant_04", "wicker_basket_01", "wicker_basket_02"]) {
      expect(modele).toContain(model);
    }
  });

  it("ma lampę stojącą i lampkę na biurku, które świecą", () => {
    const lampy = wBiblioteczce.filter((e) => e.swiatlo);
    expect(lampy.map((e) => e.nazwa)).toEqual(expect.arrayContaining(["lampa stojąca w biblioteczce", "lampka na biurku"]));
    expect(zMaterialu("abazur").length).toBeGreaterThan(0);
  });
});

describe("Wystrój w Spacerze", () => {
  const b = bryla(zPliku);
  const swiat = swiatSpaceru({ teren: () => -zPliku.parter.nadTerenem, ...opisDomu(zPliku, b, undefined, undefined, wystroj(zPliku, ROZMIARY)) });
  const poziomPoddasza = zPliku.parter.wysokoscWSwietle + zPliku.strop.grubosc;
  const naRzucie = (u: number, v: number, y: number): Stopy => ({ x: u - L / 2, y, z: v - W / 2 });
  const idz = (stopy: Stopy, kroki: number, ruch: [number, number]) => {
    for (let i = 0; i < kroki; i++) stopy = krok(swiat, stopy, ruch);
    return stopy;
  };

  it("nie przechodzi przez regał ani przez pufę w biblioteczce", () => {
    const przyRegale = idz(naRzucie(9, 1.6, poziomPoddasza), 20, [0, -0.1]);
    expect(przyRegale.z + W / 2).toBeGreaterThanOrEqual(0.7 + PROMIEN - 1e-6);

    const przyPufie = idz(naRzucie(9, 2.2, poziomPoddasza), 20, [0.1, 0]);
    expect(przyPufie.x + L / 2).toBeLessThan(9.75 - 0.3 + 1e-6);
  });

  it("chodzi po dywanie", () => {
    // Dywan leży od v = 1,3 do 3,3; idzie się w poprzek niego między pufą a fotelem.
    const naDywanie = idz(naRzucie(10, 2.85, poziomPoddasza), 3, [0, 0.1]);
    expect(naDywanie.z + W / 2).toBeCloseTo(3.15);
    expect(naDywanie.y).toBeCloseTo(poziomPoddasza);
  });
});

describe("błędy Wystroju", () => {
  it("podaje nazwę elementu, który nie mieści się pod skosem", () => {
    expect(() =>
      zmien((d) => {
        d.wystroj.poddasze.find((e: { nazwa: string }) => e.nazwa === "regał północny").wysokosc = 1.2;
      }),
    ).toThrow("Wystrój „regał północny” nie mieści się pod skosem.");
  });

  it("nie pozwala na regał z półkami, między którymi nie zmieszczą się książki", () => {
    expect(() =>
      zmien((d) => {
        d.wystroj.poddasze.find((e: { nazwa: string }) => e.nazwa === "regał północny").polki = 6;
      }),
    ).toThrow("Regał „regał północny” ma za dużo półek");
  });

  it("wymaga true albo false w `swiatlo`", () => {
    expect(() =>
      zmien((d) => {
        d.wystroj.poddasze.find((e: { nazwa: string }) => e.nazwa === "lampka na biurku").swiatlo = "true";
      }),
    ).toThrow("swiatlo (lampka na biurku) musi być true albo false");
  });

  it("podaje nazwę elementu, który wskazuje brakujący model", () => {
    expect(() => wystroj(zPliku, { ...ROZMIARY, wooden_bowl_01: undefined! })).toThrow("Wystrój „misa na blacie” wskazuje model „wooden_bowl_01”, którego nie ma.");
  });
});

describe("Wystrój reszty domu", () => {
  const w = wystroj(zPliku, ROZMIARY);
  /** Elementy Wystroju w pomieszczeniu `nazwa` kondygnacji `k`, według środka elementu w rzucie. */
  const w_pomieszczeniu = (k: "parter" | "poddasze", nazwa: string) => {
    const pom = zPliku[k].pomieszczenia.find((p) => p.nazwa === nazwa)!;
    return w[k].filter((e) => {
      const c = e.czesci[0];
      const [x, z] = e.model ? [e.model.polozenie[0], e.model.polozenie[2]] : [(c!.od[0] + c!.do[0]) / 2, (c!.od[2] + c!.do[2]) / 2];
      const [u, v] = [x + L / 2, z + W / 2];
      return pom.prostokaty.some(({ od, do: d }) => u >= od[0] - 0.05 && u <= d[0] + 0.05 && v >= od[1] - 0.05 && v <= d[1] + 0.05);
    });
  };
  const rodzaje = (elementy: ReturnType<typeof w_pomieszczeniu>) =>
    new Set(elementy.flatMap((e) => [...(e.model ? [e.model.nazwa] : []), ...e.czesci.map((c) => c.element), ...(e.swiatlo ? ["swiatlo"] : [])]));

  it("w salonie jest dywan, lampa stojąca, rośliny, poduszki i obraz, a w kuchni drobiazgi na blacie", () => {
    const salon = rodzaje(w_pomieszczeniu("parter", "salon z kuchnią"));
    for (const r of ["dywan", "abazur", "swiatlo", "potted_plant_02", "throw_pillows_01", "wooden_bowl_01", "ceramic_vase_01"]) {
      expect(salon).toContain(r);
    }
    expect(w_pomieszczeniu("parter", "salon z kuchnią").some((e) => e.nazwa === "obraz w salonie" && e.czesci.length > 0)).toBe(true);
    const naBlacie = w.parter.filter((e) => e.model && Math.abs(e.model.polozenie[1] - 0.9) < 1e-6);
    expect(naBlacie.length).toBeGreaterThanOrEqual(2);
  });

  it("w obu sypialniach jest dywan i dwie świecące lampki nocne", () => {
    for (const [k, nazwa] of [["parter", "pokój"], ["poddasze", "sypialnia"]] as const) {
      const elementy = w_pomieszczeniu(k, nazwa);
      expect(rodzaje(elementy)).toContain("dywan");
      expect(elementy.filter((e) => e.swiatlo)).toHaveLength(2);
    }
  });

  it("w obu łazienkach jest lustro i ręcznik", () => {
    for (const [k, nazwa] of [["parter", "łazienka"], ["poddasze", "łazienka"]] as const) {
      const r = rodzaje(w_pomieszczeniu(k, nazwa));
      expect(r).toContain("lustro");
      expect(r).toContain("recznik");
    }
  });
});

describe("Wystrój garderoby i salonu", () => {
  const w = wystroj(zPliku, ROZMIARY);

  it("w garderobie wiszą ubrania na wieszaku pod wyższą częścią skosu, a na zabudowie stoją kosze", () => {
    const ubrania = w.poddasze.find((e) => e.nazwa === "ubrania w garderobie")!;
    const tkaniny = ubrania.czesci.filter((c) => c.element !== "akcenty");
    expect(tkaniny.length).toBeGreaterThanOrEqual(20);
    expect(new Set(tkaniny.map((c) => c.element)).size).toBeGreaterThanOrEqual(3);
    expect(ubrania.przeszkoda).toBeDefined();
    expect(w.poddasze.filter((e) => e.nazwa.includes("kosz na zabudowie")).length).toBeGreaterThanOrEqual(3);
  });

  it("w salonie, w miejscu po kominku, stoi stojak z polanami w czarnej ramie", () => {
    const polana = w.parter.find((e) => e.nazwa === "polana w salonie")!;
    expect(polana.czesci.filter((c) => c.element === "krokwie").length).toBeGreaterThanOrEqual(12);
    expect(polana.czesci.some((c) => c.element === "akcenty")).toBe(true);
    expect(Math.max(...polana.czesci.map((c) => c.do[1]))).toBeLessThanOrEqual(0.7 + 1e-9);
  });

  it("odrzuca wieszak, który nie mieści się pod skosem", () => {
    expect(() =>
      zmien((d) => Object.assign(d.wystroj.poddasze.find((e: { nazwa: string }) => e.nazwa === "ubrania w garderobie"), { od: [4.0, 0.6], do: [7.5, 1.0] })),
    ).toThrow(/Wystrój „ubrania w garderobie” nie mieści się pod skosem/);
  });
});
