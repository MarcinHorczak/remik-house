import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import opis from "../model/okolica/okolica.json";
import plik from "../model/parametry.json";
import { bryla } from "./bryla";
import { dojazd, osDojazdu } from "./dojazd";
import { odlegloscOdLamanej, odlegloscOdWielokata, okolica, wWielokacie, wysokoscTerenu, type Punkt2180 } from "./okolica";
import { wczytajParametry, type Parametry } from "./parametry";
import { posadowienie } from "./posadowienie";

const bajty = readFileSync(new URL("../model/okolica/teren.bin", import.meta.url));
const zPlikow = okolica(opis, new Float32Array(bajty.buffer.slice(bajty.byteOffset, bajty.byteOffset + bajty.byteLength)));
const parametry = wczytajParametry(plik);

const dojazdNaDzialce = (p: Parametry = parametry) => {
  const d = posadowienie(p, bryla(p), zPlikow);
  return { d, pas: dojazd(p.dojazd, zPlikow, d) };
};

/** Koniec wąskiego klina Działki przy ul. Długiej i klin jako trójkąt z jego nasadą przy głównej części (ULDK, PL-1992). */
const KONIEC_KLINA: Punkt2180 = [516189.937, 256169.724];
const KLIN: Punkt2180[] = [KONIEC_KLINA, [516170.757, 256138.241], [516166.433, 256143.016]];

describe("Dojazd", () => {
  it("ma 5 m szerokości na całej długości", () => {
    const { pas } = dojazdNaDzialce();

    expect(pas.przekroje.length).toBeGreaterThan(50);
    for (const przekroj of pas.przekroje) {
      const [[x0, , z0], [x1, , z1]] = [przekroj[0]!, przekroj.at(-1)!];
      expect(Math.hypot(x1 - x0, z1 - z0)).toBeCloseTo(5, 1);
    }
  });

  it("leży na terenie i podąża za jego spadkiem", () => {
    const { d, pas } = dojazdNaDzialce();

    for (const punkt of pas.przekroje.flat()) {
      const teren = wysokoscTerenu(zPlikow, d.doSwiata([punkt[0], punkt[2]]), d.teren) - d.poziomZero;
      expect(punkt[1] - teren).toBeGreaterThan(0);
      expect(punkt[1] - teren).toBeLessThan(0.15);
    }
    // Od ul. Długiej do domu teren wznosi się o kilka metrów, a Dojazd razem z nim.
    const wysokosci = pas.przekroje.map((p) => p[Math.floor(p.length / 2)]![1]);
    expect(wysokosci.at(-1)! - wysokosci[0]!).toBeGreaterThan(2);
  });

  it("łączy ul. Długą z domem przez klin Działki od północnego wschodu", () => {
    const { d, pas } = dojazdNaDzialce();
    const os = pas.przekroje.map((p) => d.doSwiata([p[Math.floor(p.length / 2)]![0], p[Math.floor(p.length / 2)]![2]]));
    const [poczatek, koniec] = [os[0]!, os.at(-1)!];

    // Zaczyna się poza Działką, za końcem klina, na ul. Długiej.
    expect(wWielokacie(poczatek, zPlikow.granica)).toBe(false);
    expect(odlegloscOdWielokata(poczatek, zPlikow.granica)).toBeGreaterThan(15);
    expect(poczatek[0]).toBeGreaterThan(KONIEC_KLINA[0]);
    expect(poczatek[1]).toBeGreaterThan(KONIEC_KLINA[1]);
    // Biegnie wąskim klinem.
    expect(os.filter((punkt) => wWielokacie(punkt, KLIN)).length).toBeGreaterThan(40);
    // Kończy się przy wejściu w ścianie północnej, dojeżdżając prosto do niej, i nie wjeżdża w dom.
    const wejscie = parametry.otwory.find((o) => o.nazwa === "wejście")!;
    const [x, z] = d.zeSwiata(koniec);
    const [xPrzed, zPrzed] = d.zeSwiata(os.at(-3)!);
    expect(x).toBeCloseTo(wejscie.srodek - parametry.obrys.dlugosc / 2, 0);
    expect(-z - parametry.obrys.szerokosc / 2).toBeGreaterThan(0);
    expect(-z - parametry.obrys.szerokosc / 2).toBeLessThan(1.5);
    expect(Math.abs(x - xPrzed)).toBeLessThan(0.05);
    expect(z).toBeGreaterThan(zPrzed);
    const dom = d.obrysy.find((o) => o.nazwa === "dom")!.punkty;
    for (const [px, , pz] of pas.przekroje.flat()) expect(wWielokacie(d.doSwiata([px, pz]), dom)).toBe(false);
  });

  it("w klinie, tam gdzie ma on co najmniej 5 m szerokości, mieści się w jego granicach", () => {
    const { d, pas } = dojazdNaDzialce();
    // Klin ma ok. 6,4 m przy głównej części i zwęża się do zera, więc 5 m mieści się tylko na pierwszych ok. 6 m.
    const uNasady = (punkt: Punkt2180) => wWielokacie(punkt, KLIN) && odlegloscOdWielokata(punkt, [KLIN[1]!, KLIN[2]!]) < 6;
    const przekroje = pas.przekroje
      .map((p) => p.map(([x, , z]) => d.doSwiata([x, z])))
      .filter((p) => uNasady(p[Math.floor(p.length / 2)]!));

    expect(przekroje.length).toBeGreaterThan(5);
    for (const punkt of przekroje.flat()) expect(wWielokacie(punkt, zPlikow.granica)).toBe(true);
  });

  it("skręca łagodnymi łukami, bez ostrych załamań", () => {
    const { d, pas } = dojazdNaDzialce();
    const os = pas.przekroje.map((p) => d.doSwiata([p[Math.floor(p.length / 2)]![0], p[Math.floor(p.length / 2)]![2]]));
    const azymut = ([ea, na]: Punkt2180, [eb, nb]: Punkt2180) => Math.atan2(eb - ea, nb - na);

    // Krzywizna osi: zmiana kierunku na metr nie większa niż przy łuku o promieniu 4 m (z zapasem na próbkowanie).
    for (let i = 1; i < os.length - 1; i++) {
      let skret = Math.abs(azymut(os[i]!, os[i + 1]!) - azymut(os[i - 1]!, os[i]!));
      skret = Math.min(skret, 2 * Math.PI - skret);
      const krok = (Math.hypot(os[i + 1]![0] - os[i]![0], os[i + 1]![1] - os[i]![1]) + Math.hypot(os[i]![0] - os[i - 1]![0], os[i]![1] - os[i - 1]![1])) / 2;
      expect(skret / krok).toBeLessThan(1 / 3.9);
    }
  });

  it("zmiana przebiegu w parametrach zmienia Dojazd w Modelu", () => {
    const przed = dojazdNaDzialce();
    const p = structuredClone(parametry);
    p.dojazd.przebieg[1]![0] += 3;
    p.dojazd.szerokosc = 4;
    const po = dojazdNaDzialce(p);

    const os = (pas: typeof po.pas, d: typeof po.d) =>
      pas.przekroje.map((q) => d.doSwiata([q[Math.floor(q.length / 2)]![0], q[Math.floor(q.length / 2)]![2]]));
    const osPrzed = os(przed.pas, przed.d);
    const osPo = os(po.pas, po.d);
    expect(Math.max(...osPo.map((punkt) => odlegloscOdLamanej(punkt, osPrzed)))).toBeGreaterThan(2);
    // Koniec przy domu zostaje na miejscu, bo jego punkt przebiegu się nie zmienił.
    expect(Math.hypot(osPo.at(-1)![0] - osPrzed.at(-1)![0], osPo.at(-1)![1] - osPrzed.at(-1)![1])).toBeLessThan(0.01);
    const [l, r] = [po.pas.przekroje[0]![0]!, po.pas.przekroje[0]!.at(-1)!];
    expect(Math.hypot(r[0] - l[0], r[2] - l[2])).toBeCloseTo(4, 2);
  });

  it("powtórzony punkt przebiegu nie psuje drogi", () => {
    const p = structuredClone(parametry);
    p.dojazd.przebieg.splice(2, 0, [...p.dojazd.przebieg[2]!]);
    const { pas } = dojazdNaDzialce(p);

    for (const punkt of pas.przekroje.flat()) for (const v of punkt) expect(Number.isFinite(v)).toBe(true);
  });

  it("odrzuca odcinek za krótki na łuk, przy którym wewnętrzna krawędź by się zawinęła", () => {
    const p = structuredClone(parametry);
    const [v, koniec] = [p.dojazd.przebieg.at(-2)!, p.dojazd.przebieg.at(-1)!];
    // Koniec 1,5 m za ostatnim skrętem: łuk musiałby mieć promień mniejszy niż połowa szerokości drogi.
    const dl = Math.hypot(koniec[0] - v[0], koniec[1] - v[1]);
    p.dojazd.przebieg[p.dojazd.przebieg.length - 1] = [v[0] + ((koniec[0] - v[0]) * 1.5) / dl, v[1] + ((koniec[1] - v[1]) * 1.5) / dl];

    expect(() => dojazdNaDzialce(p)).toThrow("dojazd.przebieg");
  });

  it("oś Dojazdu biegnie środkiem pasa, także na łukach", () => {
    const { d, pas } = dojazdNaDzialce();
    const os = osDojazdu(parametry.dojazd);

    expect(os).toHaveLength(pas.przekroje.length);
    for (const [i, przekroj] of pas.przekroje.entries()) {
      const [x, , z] = przekroj[Math.floor(przekroj.length / 2)]!;
      const [e, n] = d.doSwiata([x, z]);
      expect(Math.hypot(e - os[i]![0], n - os[i]![1])).toBeLessThan(0.01);
    }
  });
});
