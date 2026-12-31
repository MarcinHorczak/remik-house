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

  it("kuchnia ma fronty w kolorze szałwii, czarne uchwyty, dębowy blat i przeszklone szafki górne", () => {
    expect(elementy("ciąg północny")).toEqual(new Set(["frontyKuchni", "akcenty", "blat", "zlew", "szyby", "led"]));
    expect(elementy("słupek lodówki")).toEqual(new Set(["frontyKuchni", "akcenty", "blat"]));
  });
});

describe("posadzki", () => {
  it("łazienka, kotłownia i wiatrołap mają płytki zamiast deski", () => {
    const { posadzki } = parter(zPliku, bryla(zPliku));

    const zPlytkami = posadzki.filter((p) => p.nazwa !== "kuchnia");
    expect(zPlytkami.map((p) => p.nazwa).sort()).toEqual(["kotłownia", "wiatrołap", "łazienka"]);
    expect(zPlytkami.every((p) => p.czesci.every((c) => c.od[1] >= 0.01 && c.element === "plytki"))).toBe(true);
  });

  it("kuchnia ma jasne płytki na podłodze pod ciągami, półwyspem i hokerami", () => {
    const { posadzki } = parter(zPliku, bryla(zPliku));
    const kuchnia = posadzki.find((p) => p.nazwa === "kuchnia")!;
    const [L, W] = [zPliku.obrys.dlugosc, zPliku.obrys.szerokosc];
    const pod = (u: number, v: number) => kuchnia.czesci.some((c) => c.od[0] < u - L / 2 && u - L / 2 < c.do[0] && c.od[2] < v - W / 2 && v - W / 2 < c.do[2]);

    expect(kuchnia.czesci.every((c) => c.element === "posadzkaKuchni" && c.od[1] >= 0.01)).toBe(true);
    expect(pod(9.9, 1.5)).toBe(true);
    expect(pod(10.9, 3.3)).toBe(true);
    expect(pod(6.0, 5.0)).toBe(false);
  });
});

describe("kuchnia na parterze", () => {
  const { meble } = parter(zPliku, bryla(zPliku));
  const ciag = (nazwa: string) => meble.find((m) => m.nazwa === nazwa)!;
  const [L, W] = [zPliku.obrys.dlugosc, zPliku.obrys.szerokosc];
  /** Czy część zawiera punkt (x, y, z) Rzutu: x i z liczone jak na Rzucie, y nad podłogą. */
  const zawiera = (c: { od: number[]; do: number[] }, [u, y, v]: [number, number, number]) => {
    const [x, z] = [u - L / 2, v - W / 2];
    return c.od[0]! < x && x < c.do[0]! && c.od[1]! < y && y < c.do[1]! && c.od[2]! < z && z < c.do[2]!;
  };

  it("ma zlew pod środkiem okna kuchni, w otworze blatu", () => {
    const polnocny = ciag("ciąg północny");
    const zlew = polnocny.czesci.filter((c) => c.element === "zlew");
    const srodekZlewu = (Math.min(...zlew.map((c) => c.od[0])) + Math.max(...zlew.map((c) => c.do[0]))) / 2;

    expect(srodekZlewu + L / 2).toBeCloseTo(9.9, 2);
    expect(Math.max(...zlew.map((c) => c.do[1]))).toBeLessThanOrEqual(0.9 + 1e-9);
    // W środku komory zlewu, tuż pod wierzchem blatu, nie ma blatu.
    expect(polnocny.czesci.some((c) => zawiera(c, [9.9, 0.88, 0.65]))).toBe(false);
    expect(polnocny.czesci.some((c) => c.element === "blat" && zawiera(c, [9.0, 0.88, 0.65]))).toBe(true);
  });

  it("ma uchwyty dolnych szafek od strony kuchni, przed licem frontów", () => {
    const uchwyty = (nazwa: string) => ciag(nazwa).czesci.filter((c) => c.element === "akcenty" && c.do[1] < 0.86);
    // Lico frontów jest 2 cm za przednią krawędzią blatu.
    const [poludniowaKrawedz, zachodniaKrawedz, polnocnaKrawedz] = [0.95 - W / 2, 11.05 - L / 2, 2.3 - W / 2];

    expect(uchwyty("ciąg północny").length).toBeGreaterThan(0);
    expect(uchwyty("ciąg północny").every((c) => c.do[2] > poludniowaKrawedz - 0.02)).toBe(true);
    expect(uchwyty("ciąg wschodni").every((c) => c.od[0] < zachodniaKrawedz + 0.02)).toBe(true);
    expect(uchwyty("półwysep").every((c) => c.od[2] < polnocnaKrawedz + 0.02)).toBe(true);
  });

  it("ma szafki górne i słupek lodówki do sufitu", () => {
    for (const nazwa of ["ciąg północny", "ciąg wschodni", "słupek lodówki"]) {
      expect(Math.max(...ciag(nazwa).czesci.map((c) => c.do[1]))).toBeCloseTo(zPliku.parter.wysokoscWSwietle);
    }
    expect(Math.max(...ciag("półwysep").czesci.map((c) => c.do[1]))).toBeCloseTo(0.9);
  });

  it("ma półwysep złączony z ciągiem wschodnim wspólnym blatem", () => {
    const blat = (nazwa: string) => ciag(nazwa).czesci.filter((c) => c.element === "blat" && c.do[1] === 0.9);

    expect(Math.min(...blat("półwysep").map((c) => c.od[2]))).toBeCloseTo(Math.max(...blat("ciąg wschodni").map((c) => c.do[2])));
    expect(Math.max(...blat("półwysep").map((c) => c.do[0]))).toBeCloseTo(Math.max(...blat("ciąg wschodni").map((c) => c.do[0])));
  });

  it("świeci listwami LED spod szafek górnych każdego ciągu, między blatem a szafkami", () => {
    const { swiatla } = parter(zPliku, bryla(zPliku));

    expect(swiatla).toHaveLength(2);
    expect(swiatla.every(([, y]) => y > 0.9 && y < zPliku.parter.kuchnia.gorne.spod)).toBe(true);
  });

  it("ma kuchenkę gazową w ciągu wschodnim: stalową, równo z blatem, z rusztami, a blat ma na nią przerwę", () => {
    const czesci = ciag("ciąg wschodni").czesci;
    const stal = czesci.filter((c) => c.element === "stal");
    expect(stal.length).toBeGreaterThanOrEqual(5);
    // W zakresie kuchenki (v 0,95–1,55) nie ma blatu ani frontów Modułu; okładzina ściany i szafki górne są nad blatem.
    const [z0, z1] = [0.95 - 3.7, 1.55 - 3.7];
    const wZakresie = (c: { od: number[]; do: number[] }) => c.od[2]! > z0 + 0.001 && c.do[2]! < z1 - 0.001;
    expect(czesci.filter((c) => wZakresie(c) && (c.element === "blat" || c.element === "frontyKuchni")).filter((c) => c.do[1] > 0.2 && c.do[1] <= 0.9)).toHaveLength(0);
    expect(Math.max(...stal.map((c) => c.do[1]))).toBeCloseTo(0.9 - 0.004, 3);
    expect(czesci.filter((c) => wZakresie(c) && c.element === "akcenty" && c.od[1] > 0.9).length).toBeGreaterThanOrEqual(12);
  });

  it("odrzuca szafki górne, które nie mieszczą się pod stropem", () => {
    expect(() => zmien((d) => (d.parter.kuchnia.gorne.spod = 2.65))).toThrow(/nie mieszczą się pod stropem/);
  });

  it("odrzuca ciąg, który wychodzi poza wnętrze domu", () => {
    // Przesunięty o 25 cm na wschód, z tą samą długością.
    const przesun = (d: Record<string, any>) => Object.assign(d.parter.kuchnia.ciagi[2], { od: [9.9, 2.3], do: [11.9, 3.2] });

    expect(() => zmien(przesun)).toThrow(/Kuchnia: „półwysep” wychodzi poza wnętrze domu/);
  });
});

describe("Piec kuchenny", () => {
  const w = parter(zPliku, bryla(zPliku));
  const piec = w.meble.find((m) => m.nazwa === "piec kuchenny")!;
  const komin = bryla(zPliku).komin;

  it("ma wymiary kuchni MAJA 7,1 kW: 0,84 × 0,52 × 0,92 m, z płytą, relingiem, szybkami i nogami", () => {
    const czesci = piec.czesci;
    const [xs, zs] = [czesci.flatMap((c) => [c.od[0], c.do[0]]), czesci.flatMap((c) => [c.od[2], c.do[2]])];
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(0.52, 2);
    expect(Math.max(...zs) - Math.min(...zs)).toBeCloseTo(0.84, 2);
    expect(Math.max(...czesci.map((c) => c.do[1]))).toBeCloseTo(0.92 + 0.04, 2);
    expect(new Set(czesci.map((c) => c.element))).toEqual(new Set(["akcenty", "zeliwo", "stal", "plyta"]));
    // Nogi: korpus nie stoi na podłodze.
    expect(czesci.filter((c) => c.od[1] === 0)).toHaveLength(4);
  });

  it("ma rurę dymową z wylotu na płycie w górę i kolanem w trzon komina", () => {
    const rura = w.rury.find((r) => r.srednica === 0.13)!;
    const [wylot, kolano, koniec] = rura.punkty as [[number, number, number], [number, number, number], [number, number, number]];

    // Wylot z prawej strony patrząc na front, czyli od północy, z tyłu płyty.
    expect(wylot[1]).toBeCloseTo(0.96);
    expect(wylot[2]).toBeLessThan((piec.obrys[0]![1] + piec.obrys[2]![1]) / 2);
    expect([kolano[0], kolano[2]]).toEqual([wylot[0], wylot[2]]);
    expect(kolano[1]).toBeCloseTo(1.36);
    expect(koniec[1]).toBe(kolano[1]);
    expect(koniec[0]).toBeLessThan(komin.do[0]);
    expect(koniec[0]).toBeGreaterThan(komin.od[0]);
    expect(koniec[2] - 0.065).toBeGreaterThanOrEqual(komin.od[2]);
    expect(koniec[2] + 0.065).toBeLessThanOrEqual(komin.do[2]);
  });

  it("odrzuca piec, którego rura nie trafia w komin", () => {
    expect(() =>
      zmien((d) => Object.assign(d.parter.meble.find((m: { nazwa: string }) => m.nazwa === "piec kuchenny"), { od: [8.35, 2.6], do: [8.87, 3.44] })),
    ).toThrow(/Rura dymowa pieca „piec kuchenny” nie trafia w komin/);
  });
});
