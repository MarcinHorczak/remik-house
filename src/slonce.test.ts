import { describe, expect, it } from "vitest";
import { czasUrzedowy, dzienRoku, geografia, kierunekDoSlonca, opisDnia, opisGodziny, oswietlenie, polozenieSlonca } from "./slonce";

describe("położenie geograficzne", () => {
  it("przelicza punkt z PL-1992 na szerokość i długość geograficzną (wartości z PROJ)", () => {
    const dzialka = geografia([516149.4, 256139.4]);
    expect(dzialka.szerokosc).toBeCloseTo(50.17225348, 6);
    expect(dzialka.dlugosc).toBeCloseTo(19.22621622, 6);

    const daleko = geografia([600000, 500000]);
    expect(daleko.szerokosc).toBeCloseTo(52.35681902, 6);
    expect(daleko.dlugosc).toBeCloseTo(20.46883742, 6);
  });

  it("na południku osiowym 19° północ siatki to północ geograficzna, a na wschód od niego siatka jest obrócona", () => {
    expect(geografia([500000, 256139.4]).zbieznosc).toBeCloseTo(0, 6);
    // Zbieżność południków ≈ Δλ · sin φ = 0,2262° · sin 50,17°.
    expect(geografia([516149.4, 256139.4]).zbieznosc).toBeCloseTo(0.1738, 3);
  });
});

describe("czas urzędowy w Polsce", () => {
  const utc = (rok: number, dzien: number, minuty: number) => czasUrzedowy(rok, dzien, minuty).toISOString();

  it("latem jest o 2 godziny przed UTC, a zimą o godzinę", () => {
    // 21 czerwca 2027 to 172. dzień roku, 21 grudnia to 355.
    expect(utc(2027, 172, 12 * 60)).toBe("2027-06-21T10:00:00.000Z");
    expect(utc(2027, 355, 12 * 60)).toBe("2027-12-21T11:00:00.000Z");
  });

  it("zmienia się w ostatnią niedzielę marca i października", () => {
    // 2027: 28 marca to 87. dzień, 31 października to 304.
    expect(utc(2027, 87, 1 * 60 + 30)).toBe("2027-03-28T00:30:00.000Z");
    expect(utc(2027, 87, 4 * 60)).toBe("2027-03-28T02:00:00.000Z");
    expect(utc(2027, 304, 1 * 60 + 30)).toBe("2027-10-30T23:30:00.000Z");
    expect(utc(2027, 304, 4 * 60)).toBe("2027-10-31T03:00:00.000Z");
  });
});

describe("położenie słońca nad Działką", () => {
  const dzialka = geografia([516149.4, 256139.4]);
  // Wartości odniesienia z niezależnego wzoru Astronomical Almanac (dokładność ok. 0,01°), a dla południa także
  // z wysokości górowania 90° − φ ± 23,44°: 63,3° w przesilenie letnie i 16,4° w zimowe.
  const przypadki = [
    { opis: "przesilenie letnie, 12:00 czasu letniego", chwila: "2027-06-21T10:00:00Z", azymut: 157.77, wysokosc: 61.87 },
    { opis: "przesilenie zimowe, 12:00 czasu zimowego", chwila: "2027-12-21T11:00:00Z", azymut: 184.54, wysokosc: 16.27 },
    { opis: "równonoc, 12:00", chwila: "2027-03-20T11:00:00Z", azymut: 183.04, wysokosc: 39.63 },
    { opis: "przesilenie letnie, tuż po wschodzie", chwila: "2027-06-21T03:00:00Z", azymut: 55.5, wysokosc: 2.64 },
    { opis: "przesilenie letnie, wieczorem", chwila: "2027-06-21T17:00:00Z", azymut: 288.2, wysokosc: 15.47 },
    { opis: "przesilenie zimowe, tuż po wschodzie", chwila: "2027-12-21T07:00:00Z", azymut: 131.06, wysokosc: 1.7 },
  ];

  for (const { opis, chwila, azymut, wysokosc } of przypadki) {
    it(`zgadza się z obliczeniami astronomicznymi: ${opis}`, () => {
      const slonce = polozenieSlonca(new Date(chwila), dzialka);
      expect(Math.abs(slonce.azymut - azymut)).toBeLessThan(0.2);
      expect(Math.abs(slonce.wysokosc - wysokosc)).toBeLessThan(0.2);
    });
  }

  it("w nocy jest pod horyzontem", () => {
    expect(polozenieSlonca(new Date("2027-12-21T23:00:00Z"), dzialka).wysokosc).toBeLessThan(-50);
  });
});

describe("kierunek do słońca w układzie domu", () => {
  const blisko = (a: number[], b: number[]) => a.forEach((v, i) => expect(v).toBeCloseTo(b[i]!, 6));

  it("w południe nad horyzontem świeci od strony, w którą patrzy oś z domu, gdy dom stoi wzdłuż osi wschód–zachód", () => {
    // Obrót 90°: oś x domu na wschód, oś z na południe.
    blisko(kierunekDoSlonca({ azymut: 180, wysokosc: 0 }, 0, 90), [0, 0, 1]);
    blisko(kierunekDoSlonca({ azymut: 90, wysokosc: 30 }, 0, 90), [Math.cos(Math.PI / 6), 0.5, 0]);
    blisko(kierunekDoSlonca({ azymut: 0, wysokosc: 90 }, 0, 90), [0, 1, 0]);
  });

  it("uwzględnia obrót domu: przy obrocie 125° słońce z azymutu 215° świeci prosto na ścianę południową Rzutu", () => {
    blisko(kierunekDoSlonca({ azymut: 215, wysokosc: 0 }, 0, 125), [0, 0, 1]);
    blisko(kierunekDoSlonca({ azymut: 125, wysokosc: 0 }, 0, 125), [1, 0, 0]);
  });

  it("odejmuje zbieżność południków, bo dom jest obrócony względem północy siatki PL-1992", () => {
    blisko(kierunekDoSlonca({ azymut: 180.5, wysokosc: 0 }, 0.5, 90), [0, 0, 1]);
  });
});

describe("oświetlenie zależne od wysokości słońca", () => {
  const jasnosc = ([r, g, b]: [number, number, number]) => r + g + b;

  it("w dzień świeci jak dotąd: białe słońce, jasne niebo i jasne tło", () => {
    const dzien = oswietlenie(45);
    expect(dzien.slonce).toBeCloseTo(1.6);
    expect(dzien.niebo).toBeCloseTo(1.2);
    expect(dzien.kolorSlonca).toEqual([1, 1, 1]);
    expect(dzien.tlo.map((c) => Math.round(c * 255))).toEqual([0xdf, 0xe8, 0xef]);
  });

  it("w nocy słońce nie świeci, ale Model dalej widać w świetle nieba", () => {
    const noc = oswietlenie(-30);
    expect(noc.slonce).toBe(0);
    expect(noc.niebo).toBeGreaterThan(0.2);
    expect(jasnosc(noc.tlo)).toBeLessThan(jasnosc(oswietlenie(45).tlo) / 2);
  });

  it("lampy z Wystroju są wyłączone w dzień i świecą w pełni po zachodzie słońca", () => {
    expect(oswietlenie(45).lampy).toBe(0);
    expect(oswietlenie(0.5).lampy).toBe(0);
    expect(oswietlenie(-4).lampy).toBe(1);
    expect(oswietlenie(-30).lampy).toBe(1);
    expect(oswietlenie(-1.5).lampy).toBeGreaterThan(0);
    expect(oswietlenie(-1.5).lampy).toBeLessThan(1);
  });

  it("nisko nad horyzontem słońce jest słabsze i cieplejsze", () => {
    const nisko = oswietlenie(3);
    expect(nisko.slonce).toBeGreaterThan(0);
    expect(nisko.slonce).toBeLessThan(1.6);
    expect(nisko.kolorSlonca[0]).toBeGreaterThan(nisko.kolorSlonca[2]);
  });

  it("im wyżej słońce, tym jaśniej", () => {
    let poprzednie = oswietlenie(-90);
    for (let h = -89; h <= 90; h++) {
      const teraz = oswietlenie(h);
      expect(teraz.slonce).toBeGreaterThanOrEqual(poprzednie.slonce);
      expect(teraz.niebo).toBeGreaterThanOrEqual(poprzednie.niebo);
      poprzednie = teraz;
    }
  });
});

describe("opis suwaków Słońca", () => {
  it("zamienia dzień miesiąca na dzień roku i z powrotem na polski opis", () => {
    expect(dzienRoku(2027, 6, 21)).toBe(172);
    expect(dzienRoku(2028, 12, 31)).toBe(366);
    expect(opisDnia(2027, 172)).toBe("21 czerwca");
    expect(opisDnia(2027, 1)).toBe("1 stycznia");
    expect(opisDnia(2027, 365)).toBe("31 grudnia");
  });

  it("pokazuje godzinę jak na zegarze", () => {
    expect(opisGodziny(0)).toBe("0:00");
    expect(opisGodziny(9 * 60 + 5)).toBe("9:05");
    expect(opisGodziny(23 * 60 + 45)).toBe("23:45");
  });
});
