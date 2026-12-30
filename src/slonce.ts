import type { Punkt3 } from "./bryla";
import type { Punkt2180 } from "./okolica";

/** Położenie na Ziemi w stopniach; `zbieznosc` to kąt od północy geograficznej do północy siatki PL-1992, dodatni na wschód. */
export interface Geografia {
  szerokosc: number;
  dlugosc: number;
  zbieznosc: number;
}

const STOPIEN = Math.PI / 180;

/** PL-1992 (EPSG:2180): odwzorowanie Gaussa-Krügera na elipsoidzie GRS80. */
const PL1992 = { a: 6378137, f: 1 / 298.257222101, k0: 0.9993, poludnikOsiowy: 19, wschod0: 500000, polnoc0: -5300000 };

/** Przelicza punkt z PL-1992 na szerokość i długość geograficzną (wzory odwrotne odwzorowania poprzecznego Merkatora wg Snydera). */
export function geografia([wschod, polnoc]: Punkt2180): Geografia {
  const { a, f, k0, poludnikOsiowy, wschod0, polnoc0 } = PL1992;
  const e2 = f * (2 - f);
  const e2p = e2 / (1 - e2);
  const e1 = (1 - Math.sqrt(1 - e2)) / (1 + Math.sqrt(1 - e2));
  // Szerokość punktu na południku osiowym o tej samej długości łuku.
  const m = (polnoc - polnoc0) / k0;
  const mu = m / (a * (1 - e2 / 4 - (3 * e2 ** 2) / 64 - (5 * e2 ** 3) / 256));
  const fi1 =
    mu +
    ((3 * e1) / 2 - (27 * e1 ** 3) / 32) * Math.sin(2 * mu) +
    ((21 * e1 ** 2) / 16 - (55 * e1 ** 4) / 32) * Math.sin(4 * mu) +
    ((151 * e1 ** 3) / 96) * Math.sin(6 * mu) +
    ((1097 * e1 ** 4) / 512) * Math.sin(8 * mu);
  const [sin1, cos1, tan1] = [Math.sin(fi1), Math.cos(fi1), Math.tan(fi1)];
  const c1 = e2p * cos1 ** 2;
  const t1 = tan1 ** 2;
  const n1 = a / Math.sqrt(1 - e2 * sin1 ** 2);
  const r1 = (a * (1 - e2)) / (1 - e2 * sin1 ** 2) ** 1.5;
  const d = (wschod - wschod0) / (n1 * k0);
  const fi =
    fi1 -
    ((n1 * tan1) / r1) *
      (d ** 2 / 2 -
        ((5 + 3 * t1 + 10 * c1 - 4 * c1 ** 2 - 9 * e2p) * d ** 4) / 24 +
        ((61 + 90 * t1 + 298 * c1 + 45 * t1 ** 2 - 252 * e2p - 3 * c1 ** 2) * d ** 6) / 720);
  const dl =
    (d - ((1 + 2 * t1 + c1) * d ** 3) / 6 + ((5 - 2 * c1 + 28 * t1 - 3 * c1 ** 2 + 8 * e2p + 24 * t1 ** 2) * d ** 5) / 120) / cos1;
  return {
    szerokosc: fi / STOPIEN,
    dlugosc: poludnikOsiowy + dl / STOPIEN,
    zbieznosc: Math.atan(Math.tan(dl) * Math.sin(fi)) / STOPIEN,
  };
}

const GODZINA = 3600_000;

/** Ostatnia niedziela miesiąca `miesiac` (0–11) o 01:00 UTC: wtedy w Unii Europejskiej zmienia się czas. */
function zmianaCzasu(rok: number, miesiac: number): number {
  const ostatni = new Date(Date.UTC(rok, miesiac + 1, 0));
  return Date.UTC(rok, miesiac, ostatni.getUTCDate() - ostatni.getUTCDay(), 1);
}

/**
 * Chwila, w której w Polsce jest `minuty` po północy w `dzien` (od 1) roku `rok`.
 * Czas letni (UTC+2) obowiązuje od ostatniej niedzieli marca do ostatniej niedzieli października, poza nim zimowy (UTC+1).
 */
export function czasUrzedowy(rok: number, dzien: number, minuty: number): Date {
  const lokalnie = Date.UTC(rok, 0, dzien) + minuty * 60_000;
  const latem = lokalnie - 2 * GODZINA;
  const letni = latem >= zmianaCzasu(rok, 2) && latem < zmianaCzasu(rok, 9);
  return new Date(letni ? latem : lokalnie - GODZINA);
}

/** Położenie słońca na niebie w stopniach: azymut od północy geograficznej przez wschód, wysokość nad horyzontem. */
export interface PolozenieSlonca {
  azymut: number;
  wysokosc: number;
}

/**
 * Geometryczne położenie słońca (bez refrakcji) w chwili `chwila` dla miejsca `miejsce`,
 * według algorytmu NOAA opartego na wzorach Meeusa; dokładność rzędu 0,01°.
 */
export function polozenieSlonca(chwila: Date, { szerokosc, dlugosc }: Pick<Geografia, "szerokosc" | "dlugosc">): PolozenieSlonca {
  // Stulecia juliańskie od J2000.0.
  const t = (chwila.getTime() / 86400_000 + 2440587.5 - 2451545) / 36525;
  const l0 = (280.46646 + t * (36000.76983 + t * 0.0003032)) % 360;
  const m = (357.52911 + t * (35999.05029 - 0.0001537 * t)) * STOPIEN;
  const e = 0.016708634 - t * (0.000042037 + 0.0000001267 * t);
  const srodek = Math.sin(m) * (1.914602 - t * (0.004817 + 0.000014 * t)) + Math.sin(2 * m) * (0.019993 - 0.000101 * t) + Math.sin(3 * m) * 0.000289;
  const omega = (125.04 - 1934.136 * t) * STOPIEN;
  const dlugoscPozorna = (l0 + srodek - 0.00569 - 0.00478 * Math.sin(omega)) * STOPIEN;
  const nachylenieSrednie = 23 + (26 + (21.448 - t * (46.815 + t * (0.00059 - t * 0.001813))) / 60) / 60;
  const nachylenie = (nachylenieSrednie + 0.00256 * Math.cos(omega)) * STOPIEN;
  const deklinacja = Math.asin(Math.sin(nachylenie) * Math.sin(dlugoscPozorna));

  // Równanie czasu w minutach.
  const y = Math.tan(nachylenie / 2) ** 2;
  const l0r = l0 * STOPIEN;
  const rownanieCzasu =
    (4 / STOPIEN) *
    (y * Math.sin(2 * l0r) -
      2 * e * Math.sin(m) +
      4 * e * y * Math.sin(m) * Math.cos(2 * l0r) -
      0.5 * y * y * Math.sin(4 * l0r) -
      1.25 * e * e * Math.sin(2 * m));

  const minutyUtc = (((chwila.getTime() / 60_000) % 1440) + 1440) % 1440;
  const czasSloneczny = minutyUtc + rownanieCzasu + 4 * dlugosc;
  const katGodzinny = (czasSloneczny / 4 - 180) * STOPIEN;

  const fi = szerokosc * STOPIEN;
  const wysokosc = Math.asin(Math.sin(fi) * Math.sin(deklinacja) + Math.cos(fi) * Math.cos(deklinacja) * Math.cos(katGodzinny));
  const azymut = Math.atan2(
    Math.sin(katGodzinny),
    Math.cos(katGodzinny) * Math.sin(fi) - Math.tan(deklinacja) * Math.cos(fi),
  );
  return { azymut: (azymut / STOPIEN + 180 + 360) % 360, wysokosc: wysokosc / STOPIEN };
}

/**
 * Jednostkowy wektor od domu ku słońcu w układzie lokalnym domu (x, y w górę, z), jak w `posadowienie`:
 * oś x wskazuje azymut siatki `obrot`, a oś z azymut `obrot` + 90°. Azymut słońca jest od północy geograficznej,
 * więc odejmuje się od niego `zbieznosc`, żeby był od północy siatki PL-1992.
 */
export function kierunekDoSlonca({ azymut, wysokosc }: PolozenieSlonca, zbieznosc: number, obrot: number): Punkt3 {
  const wzgledemDomu = (azymut - zbieznosc - obrot) * STOPIEN;
  const poziomo = Math.cos(wysokosc * STOPIEN);
  return [Math.cos(wzgledemDomu) * poziomo, Math.sin(wysokosc * STOPIEN), Math.sin(wzgledemDomu) * poziomo];
}

type Kolor = [r: number, g: number, b: number];

/** Natężenie i kolor światła oraz kolor tła sceny przy danej wysokości słońca. */
export interface Oswietlenie {
  /** Natężenie światła kierunkowego od słońca. */
  slonce: number;
  kolorSlonca: Kolor;
  /** Natężenie rozproszonego światła nieba. */
  niebo: number;
  tlo: Kolor;
  /** Jasność lamp z Wystroju od 0 (wyłączone) do 1: włączają się, gdy słońce schodzi pod horyzont. */
  lampy: number;
}

/** Pełny dzień: tak scena była oświetlona przed suwakami Słońca. */
const DZIEN = { slonce: 1.6, niebo: 1.2, tlo: [0xdf / 255, 0xe8 / 255, 0xef / 255] as Kolor };
const NOC = { niebo: 0.3, tlo: [0.11, 0.14, 0.22] as Kolor };
const ZACHOD: Kolor = [1, 0.62, 0.38];

/** Płynne przejście z 0 do 1, gdy `x` rośnie od `od` do `do`. */
function przejscie(od: number, d: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - od) / (d - od)));
  return t * t * (3 - 2 * t);
}

const mieszaj = (a: Kolor, b: Kolor, t: number): Kolor => a.map((v, i) => v + (b[i]! - v) * t) as Kolor;

/**
 * Oświetlenie przy wysokości słońca `wysokosc` w stopniach: słońce gaśnie tuż pod horyzontem i ciepleje nisko nad nim,
 * a niebo i tło ciemnieją przez zmierzch cywilny (do −6°) aż do nocy.
 */
export function oswietlenie(wysokosc: number): Oswietlenie {
  const zmierzch = przejscie(-8, 10, wysokosc);
  return {
    slonce: DZIEN.slonce * przejscie(-1, 8, wysokosc),
    kolorSlonca: mieszaj(ZACHOD, [1, 1, 1], przejscie(0, 25, wysokosc)),
    niebo: NOC.niebo + (DZIEN.niebo - NOC.niebo) * zmierzch,
    tlo: mieszaj(NOC.tlo, DZIEN.tlo, zmierzch),
    lampy: 1 - przejscie(-3, 0, wysokosc),
  };
}

const MIESIACE = ["stycznia", "lutego", "marca", "kwietnia", "maja", "czerwca", "lipca", "sierpnia", "września", "października", "listopada", "grudnia"];

/** Dzień roku (od 1) dla dnia `dzien` miesiąca `miesiac` (1–12). */
export function dzienRoku(rok: number, miesiac: number, dzien: number): number {
  return (Date.UTC(rok, miesiac - 1, dzien) - Date.UTC(rok, 0, 0)) / 86400_000;
}

/** Dzień roku jako np. „21 czerwca”. */
export function opisDnia(rok: number, dzien: number): string {
  const data = new Date(Date.UTC(rok, 0, dzien));
  return `${data.getUTCDate()} ${MIESIACE[data.getUTCMonth()]}`;
}

/** Minuty po północy jako np. „9:05”. */
export function opisGodziny(minuty: number): string {
  return `${Math.floor(minuty / 60)}:${String(minuty % 60).padStart(2, "0")}`;
}
