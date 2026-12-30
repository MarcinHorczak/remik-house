import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import plikBudynkow from "../model/okolica/budynki.json";
import plikDrzew from "../model/okolica/drzewa.json";
import opis from "../model/okolica/okolica.json";
import plik from "../model/parametry.json";
import { bryla } from "./bryla";
import type { Budynek } from "./budynki";
import { osDojazdu } from "./dojazd";
import { drzewaPozaBudynkami, drzewaPozaDojazdem, drzewaPozaDomem, drzewaPozaPasemPrzyLesie, type Drzewo } from "./drzewa";
import { odlegloscOdLamanej, odlegloscOdWielokata, okolica, wWielokacie, type Punkt2180 } from "./okolica";
import { wczytajParametry, type Parametry } from "./parametry";
import { posadowienie } from "./posadowienie";

const bajty = readFileSync(new URL("../model/okolica/teren.bin", import.meta.url));
const zPlikow = okolica(opis, new Float32Array(bajty.buffer.slice(bajty.byteOffset, bajty.byteOffset + bajty.byteLength)));
const wszystkie = plikDrzew as Drzewo[];
const parametry = wczytajParametry(plik);

const drzewaWokolDomu = (p: Parametry = parametry) => {
  const d = posadowienie(p, bryla(p), zPlikow);
  return { d, drzewa: drzewaPozaDomem(wszystkie, d.obrysy, p.posadowienie.buforDrzew) };
};
const odDomu = (obrysy: { punkty: Punkt2180[] }[], [e, n]: Drzewo) =>
  Math.min(...obrysy.map((o) => odlegloscOdWielokata([e, n], o.punkty)));

describe("drzewa wokół domu", () => {
  it("nie stoją w obrysie domu i tarasów ani w buforze 2 m wokół nich", () => {
    const { d, drzewa } = drzewaWokolDomu();

    expect(parametry.posadowienie.buforDrzew).toBe(2);
    expect(wszystkie.filter((t) => odDomu(d.obrysy, t) < 2).length).toBeGreaterThan(0);
    for (const t of drzewa) expect(odDomu(d.obrysy, t)).toBeGreaterThanOrEqual(2);
  });

  it("pozostałe drzewa zostają: wycięte są tylko te przy domu", () => {
    const { d, drzewa } = drzewaWokolDomu();

    const wyciete = wszystkie.filter((t) => !drzewa.includes(t));
    expect(wyciete.length).toBeGreaterThan(0);
    expect(wyciete.length).toBeLessThan(15);
    for (const t of wyciete) expect(odDomu(d.obrysy, t)).toBeLessThan(2);
  });

  it("po przesunięciu domu są usuwane w nowym miejscu, a w starym wracają", () => {
    const przed = drzewaWokolDomu();
    const p = structuredClone(parametry);
    p.posadowienie.wschod -= 4;
    p.posadowienie.polnoc -= 8;
    const po = drzewaWokolDomu(p);

    const wNowymMiejscu = wszystkie.filter((t) => odDomu(po.d.obrysy, t) < 2 && odDomu(przed.d.obrysy, t) >= 2);
    const wStarymMiejscu = wszystkie.filter((t) => odDomu(przed.d.obrysy, t) < 2 && odDomu(po.d.obrysy, t) >= 2);
    expect(wNowymMiejscu.length).toBeGreaterThan(0);
    expect(wStarymMiejscu.length).toBeGreaterThan(0);
    for (const t of wNowymMiejscu) expect(po.drzewa).not.toContainEqual(t);
    for (const t of wStarymMiejscu) expect(po.drzewa).toContainEqual(t);
  });
});

describe("drzewa przy Dojeździe", () => {
  const odOsi = ([e, n]: Drzewo, przebieg: Punkt2180[]) => odlegloscOdLamanej([e, n], przebieg);

  it("nie stoją na Dojeździe, także na łukach, a pozostałe drzewa zostają", () => {
    // Oś, którą biegnie narysowana droga, z zaokrąglonymi narożnikami.
    const przebieg = osDojazdu(parametry.dojazd);
    const drzewa = drzewaPozaDojazdem(wszystkie, parametry.dojazd);
    const wyciete = wszystkie.filter((t) => !drzewa.includes(t));

    expect(wszystkie.filter((t) => odOsi(t, przebieg) < 2.5).length).toBeGreaterThan(0);
    for (const t of drzewa) expect(odOsi(t, przebieg)).toBeGreaterThanOrEqual(2.5);
    expect(wyciete.length).toBeLessThan(30);
    // Wycięte są tylko drzewa na drodze i tuż przy jej krawędzi.
    for (const t of wyciete) expect(odOsi(t, przebieg)).toBeLessThan(4);
  });

  it("po zmianie przebiegu są usuwane wzdłuż nowego przebiegu", () => {
    const p = structuredClone(parametry);
    p.dojazd.przebieg = [
      [516150, 256230],
      [516150, 256170],
    ];
    const drzewa = new Set(drzewaPozaDojazdem(wszystkie, p.dojazd));

    const naNowym = wszystkie.filter((t) => odOsi(t, p.dojazd.przebieg) < 2.5);
    expect(naNowym.length).toBeGreaterThan(0);
    expect(naNowym.filter((t) => drzewa.has(t))).toEqual([]);
    expect(wszystkie.filter((t) => odOsi(t, p.dojazd.przebieg) >= 4 && !drzewa.has(t))).toEqual([]);
  });
});

describe("drzewa z NMPT", () => {
  /** Działka 247001_1.0003.1472 z ULDK (PL-1992): sąsiednia od pd.-zach., z zalesionym stokiem. */
  const DZIALKA_1472: Punkt2180[] = [
    [516073.48, 256051.93],
    [516084.12, 256074.53],
    [516087.85, 256083.72],
    [516106.27, 256109.67],
    [516135.39, 256089.49],
    [516102.03, 256032.14],
  ];

  it("las na stoku sąsiedniej działki od południowego zachodu zostaje, z drzewami do kilkunastu metrów", () => {
    const naStoku = wszystkie.filter(([e, n]) => wWielokacie([e, n], DZIALKA_1472));
    const { drzewa } = drzewaWokolDomu();

    expect(naStoku.length).toBeGreaterThan(30);
    expect(Math.max(...naStoku.map(([, , h]) => h))).toBeGreaterThan(12);
    for (const t of naStoku) expect(drzewa).toContainEqual(t);
  });

  it("rozpoznaje rodzaj: modrzewie na pd. od Działki są iglaste, a drzewa w ogrodach na pn.-zach. głównie liściaste", () => {
    const w = (e0: number, e1: number, n0: number, n1: number) => wszystkie.filter(([e, n]) => e >= e0 && e < e1 && n >= n0 && n < n1);
    const iglastych = (drzewa: Drzewo[]) => drzewa.filter((t) => t[4] === "iglaste").length / drzewa.length;

    // Zwarty drzewostan modrzewia widoczny na ortofotomapach z 2017 i 2022 r.
    expect(iglastych(w(516130, 516160, 256064, 256101))).toBeGreaterThan(0.7);
    expect(iglastych(w(515950, 516050, 256250, 256370))).toBeLessThan(0.4);
  });

  it("wysokości drzew są realne: od 3 do ok. 40 m nad terenem", () => {
    for (const [, , h, r] of wszystkie) {
      expect(h).toBeGreaterThanOrEqual(3);
      expect(h).toBeLessThan(45);
      expect(r).toBeGreaterThan(0);
    }
  });
});

describe("drzewa przy lesie", () => {
  const pas = parametry.drzewaPrzyLesie;
  const naDzialce = ([e, n]: Drzewo) => wWielokacie([e, n], zPlikow.granica);
  const odLasu = ([e, n]: Drzewo) => odlegloscOdLamanej([e, n], pas.granica);

  it("na Działce nie ma drzew bliżej niż 15 m od granicy z lasem", () => {
    const drzewa = drzewaPozaPasemPrzyLesie(wszystkie, zPlikow.granica, pas);

    expect(pas.szerokosc).toBe(15);
    expect(drzewa.filter((t) => naDzialce(t) && odLasu(t) < 15)).toEqual([]);
  });

  it("usuwa tylko te kilka drzew z Działki, a las za granicą i reszta Działki zostają", () => {
    const drzewa = drzewaPozaPasemPrzyLesie(wszystkie, zPlikow.granica, pas);
    const usuniete = wszystkie.filter((t) => !drzewa.includes(t));

    expect(usuniete.length).toBe(10);
    for (const t of usuniete) expect(naDzialce(t)).toBe(true);
    const lasZaGranica = wszystkie.filter((t) => !naDzialce(t) && odLasu(t) < 15);
    expect(lasZaGranica.length).toBeGreaterThan(20);
    for (const t of lasZaGranica) expect(drzewa).toContainEqual(t);
    expect(drzewa.filter(naDzialce).length).toBeGreaterThan(0);
  });
});

describe("drzewa przy sąsiednich budynkach", () => {
  const budynki = plikBudynkow as Budynek[];
  const wBudynku = ([e, n]: Drzewo) => budynki.some((b) => wWielokacie([e, n], b.obrys));

  it("nie stoją w obrysach budynków, a drzewa obok budynków zostają", () => {
    const drzewa = drzewaPozaBudynkami(wszystkie, budynki);
    const wyciete = wszystkie.filter((t) => !drzewa.includes(t));

    expect(wszystkie.filter(wBudynku).length).toBeGreaterThan(0);
    expect(drzewa.filter(wBudynku)).toEqual([]);
    for (const t of wyciete) expect(wBudynku(t)).toBe(true);
  });
});
