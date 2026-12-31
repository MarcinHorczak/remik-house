import { describe, expect, it } from "vitest";
import plik from "../model/parametry.json";
import { bryla } from "./bryla";
import { CZAS_RUCHU, drzwiWZasiegu, moznaPrzelozyc, napisDrzwi, obrysSkrzydla, stanDrzwi, type SkrzydloDrzwi } from "./drzwi";
import { wczytajParametry } from "./parametry";
import { opisDomu } from "./spacer";

const p = wczytajParametry(plik);
const b = bryla(p);
const { drzwi } = opisDomu(p, b);
const [L, W] = [p.obrys.dlugosc, p.obrys.szerokosc];
const jedne = (nazwa: string) => drzwi.find((d) => d.nazwa === nazwa)!;
/** Prostokąt obejmujący obrys w rzucie, w punktach Rzutu [u, v]. */
const zasieg = (s: SkrzydloDrzwi, otwarcie: number) => {
  const o = obrysSkrzydla(s, otwarcie).map(([x, z]) => [x + L / 2, z + W / 2]);
  const r = (n: number) => Math.round(n * 100) / 100;
  const u = o.map(([u]) => u!);
  const v = o.map(([, v]) => v!);
  return { u: [r(Math.min(...u)), r(Math.max(...u))] as const, v: [r(Math.min(...v)), r(Math.max(...v))] as const };
};

describe("drzwi z Rzutu", () => {
  it("każde drzwi skrzydłowe da się otwierać, drzwi tarasowe się przesuwają, a przejścia do spiżarni i biblioteczki nie mają skrzydła", () => {
    const nazwy = drzwi.map((d) => `${d.nazwa}: ${d.ruch.rodzaj}`).sort();

    expect(nazwy).toEqual(
      [
        "drzwi kotłowni: obrot",
        "drzwi na taras z doświetlem: obrot",
        "drzwi pokoju: obrot",
        "drzwi sypialni: obrot",
        "drzwi wiatrołapu: obrot",
        "drzwi łazienki na poddaszu: obrot",
        "drzwi łazienki: obrot",
        "przeszklenie na taras zadaszony: przesuw",
        "przeszklenie salonu na taras: przesuw",
        "wejście: obrot",
      ].sort(),
    );
  });

  it("zamknięte skrzydło wejścia leży w otworze, a otwarte obraca się na zawiasie od zachodu na północ, nad schodek", () => {
    const wejscie = jedne("wejście");

    // Otwór wejścia: 5,25–6,15 m od narożnika zachodniego, w ścianie północnej (v 0–0,35).
    expect(zasieg(wejscie, 0).u).toEqual([5.25, 6.15]);
    expect(zasieg(wejscie, 0).v[0]).toBeGreaterThanOrEqual(0);
    expect(zasieg(wejscie, 0).v[1]).toBeLessThanOrEqual(0.35);
    expect(zasieg(wejscie, 1).u[0]).toBe(5.25);
    expect(zasieg(wejscie, 1).u[1]).toBeLessThan(5.35);
    expect(zasieg(wejscie, 1).v[0]).toBeCloseTo(-0.9 + zasieg(wejscie, 0).v[0], 1);
  });

  it("w połowie ruchu skrzydło stoi ukośnie, między położeniem zamkniętym a otwartym", () => {
    const polowa = zasieg(jedne("wejście"), 0.5);

    expect(polowa.u[1] - polowa.u[0]).toBeGreaterThan(0.5);
    expect(polowa.v[0]).toBeLessThan(-0.5);
  });

  it("drzwi tarasowe salonu przesuwają się w bok za część stałą przeszklenia", () => {
    const tarasowe = jedne("przeszklenie salonu na taras");

    // Przejście 9,05–10,20 m, część stała 10,20–11,35 m.
    expect(zasieg(tarasowe, 0).u).toEqual([9.05, 10.2]);
    expect(zasieg(tarasowe, 1).u).toEqual([10.2, 11.35]);
    expect(zasieg(tarasowe, 1).v).toEqual(zasieg(tarasowe, 0).v);
  });
});

describe("ruch skrzydła", () => {
  it("na starcie wszystkie drzwi są zamknięte", () => {
    const stan = stanDrzwi(drzwi.length);

    expect(drzwi.map((_, i) => stan.otwarcie(i, 0))).toEqual(drzwi.map(() => 0));
  });

  it("skrzydło otwiera się płynnie w ok. 0,5 s i tak samo się zamyka", () => {
    const stan = stanDrzwi(1);
    stan.przelacz(0, 1000);

    expect(CZAS_RUCHU).toBeCloseTo(500, -2);
    expect(stan.otwarcie(0, 1000)).toBe(0);
    expect(stan.otwarcie(0, 1000 + CZAS_RUCHU / 2)).toBeGreaterThan(0.2);
    expect(stan.otwarcie(0, 1000 + CZAS_RUCHU / 2)).toBeLessThan(0.8);
    expect(stan.otwarcie(0, 1000 + CZAS_RUCHU)).toBe(1);
    expect(stan.otwarte(0)).toBe(true);

    stan.przelacz(0, 3000);
    expect(stan.otwarcie(0, 3000 + CZAS_RUCHU)).toBe(0);
    expect(stan.otwarte(0)).toBe(false);
  });

  it("przełączone w trakcie ruchu wraca od miejsca, w którym jest", () => {
    const stan = stanDrzwi(1);
    stan.przelacz(0, 0);
    const wPolowie = stan.otwarcie(0, CZAS_RUCHU / 2);
    stan.przelacz(0, CZAS_RUCHU / 2);

    expect(stan.otwarcie(0, CZAS_RUCHU / 2)).toBeCloseTo(wPolowie);
    expect(stan.otwarcie(0, CZAS_RUCHU / 2 + CZAS_RUCHU)).toBe(0);
  });
});

describe("drzwi w zasięgu", () => {
  const oko = (u: number, v: number): [number, number, number] => [u - L / 2, 1.65, v - W / 2];
  const naPoludnie: [number, number, number] = [0, 0, 1];
  const zamkniete = drzwi.map(() => 0);
  const indeks = (nazwa: string) => drzwi.findIndex((d) => d.nazwa === nazwa);

  it("wskazuje drzwi, na które się patrzy z odległości do ok. 2 m", () => {
    // Z wiatrołapu na południe, na drzwi do holu (u = 5,7).
    expect(drzwiWZasiegu(drzwi, zamkniete, oko(5.7, 1.2), naPoludnie)).toBe(indeks("drzwi wiatrołapu"));
  });

  it("otwarte drzwi wskazuje też, gdy patrzy się na przejście, z którego skrzydło odjechało", () => {
    const otwarte = drzwi.map(() => 1);

    // Z salonu na południe, na przejście drzwi przesuwnych (u = 9,05–10,20).
    expect(drzwiWZasiegu(drzwi, otwarte, oko(9.6, 6), naPoludnie)).toBe(indeks("przeszklenie salonu na taras"));
  });

  it("nie wskazuje drzwi dalej niż ok. 2 m ani drzwi za plecami", () => {
    expect(drzwiWZasiegu(drzwi, zamkniete, oko(5.7, 0.4), naPoludnie)).toBe(-1);
    expect(drzwiWZasiegu(drzwi, zamkniete, oko(10, 5), naPoludnie)).toBe(-1);
    expect(drzwiWZasiegu(drzwi, zamkniete, oko(5.7, 1.2), [0, 0, -1])).not.toBe(indeks("drzwi wiatrołapu"));
  });
});

describe("drzwi w Spacerze", () => {
  it("nie da się zamknąć skrzydła na stojącym w jego zasięgu, a z dala od drzwi tak", () => {
    const wejscie = jedne("wejście");
    // Przed wejściem, tam gdzie stoi otwarte skrzydło.
    const naSkrzydle = { x: 5.4 - L / 2, y: 0, z: -0.5 - W / 2 };
    const zDala = { x: 8 - L / 2, y: 0, z: -2 - W / 2 };

    expect(moznaPrzelozyc(wejscie, naSkrzydle, 1, 0)).toBe(false);
    expect(moznaPrzelozyc(wejscie, zDala, 1, 0)).toBe(true);
  });
});

describe("napis przycisku drzwi", () => {
  it("na komputerze podpowiada klawisz E, a na telefonie mówi, co zrobi stuknięcie", () => {
    expect(napisDrzwi({ otwarte: false, dotyk: false, odsunSie: false })).toBe("E – otwórz");
    expect(napisDrzwi({ otwarte: true, dotyk: false, odsunSie: false })).toBe("E – zamknij");
    expect(napisDrzwi({ otwarte: false, dotyk: true, odsunSie: false })).toBe("Otwórz drzwi");
    expect(napisDrzwi({ otwarte: true, dotyk: true, odsunSie: false })).toBe("Zamknij drzwi");
  });

  it("gdy skrzydło zahaczyłoby o oglądającego, prosi, żeby się odsunąć", () => {
    expect(napisDrzwi({ otwarte: true, dotyk: true, odsunSie: true })).toBe("Odsuń się od skrzydła");
  });
});
