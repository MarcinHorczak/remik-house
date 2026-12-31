import type { Prostopadloscian, Punkt3 } from "./bryla";
import { odlegloscOdWielokata } from "./okolica";
import type { ElementDomu } from "./parametry";
import { PROMIEN, type Przeszkoda, type Stopy } from "./spacer";
import type { PunktRzutu } from "./tarasy";

/**
 * Skrzydło drzwi, które otwiera się w Spacerze. `zamkniete` to skrzydło zamknięte w otworze, w układzie domu.
 * Skrzydło obrotowe obraca się o `kat` (radiany, wokół osi y jak w three.js) wokół pionowej osi zawiasu `zawias`,
 * a przesuwne przesuwa się o `przesuniecie` w rzucie.
 */
export interface SkrzydloDrzwi {
  nazwa: string;
  element: ElementDomu;
  zamkniete: Prostopadloscian;
  ruch: { rodzaj: "obrot"; zawias: PunktRzutu; kat: number } | { rodzaj: "przesuw"; przesuniecie: PunktRzutu };
}

/** Czas otwierania i zamykania skrzydła w ms. */
export const CZAS_RUCHU = 500;
/** Z jakiej odległości w rzucie (m) otwiera się drzwi i jak daleko od kierunku patrzenia (radiany) mogą leżeć. */
const ZASIEG = 2;
const KAT_ZASIEGU = (35 * Math.PI) / 180;

/** Obrót punktu (x, z) o kąt `kat` wokół osi y, jak w three.js: x' = x cos + z sin, z' = −x sin + z cos. */
const obroc = ([x, z]: PunktRzutu, kat: number): PunktRzutu => [x * Math.cos(kat) + z * Math.sin(kat), -x * Math.sin(kat) + z * Math.cos(kat)];

/** Obrys skrzydła w rzucie przy otwarciu `otwarcie` od 0 (zamknięte) do 1 (otwarte). */
export function obrysSkrzydla(s: SkrzydloDrzwi, otwarcie: number): PunktRzutu[] {
  const { od, do: d } = s.zamkniete;
  const naroza: PunktRzutu[] = [
    [od[0], od[2]],
    [d[0], od[2]],
    [d[0], d[2]],
    [od[0], d[2]],
  ];
  if (s.ruch.rodzaj === "przesuw") {
    const [dx, dz] = s.ruch.przesuniecie;
    return naroza.map(([x, z]) => [x + dx * otwarcie, z + dz * otwarcie]);
  }
  const [zx, zz] = s.ruch.zawias;
  const kat = s.ruch.kat * otwarcie;
  return naroza.map(([x, z]) => {
    const [ox, oz] = obroc([x - zx, z - zz], kat);
    return [zx + ox, zz + oz];
  });
}

/** Przeszkoda skrzydła w Spacerze przy danym otwarciu: zasłania drogę tylko tam, gdzie akurat stoi. */
export const przeszkodaSkrzydla = (s: SkrzydloDrzwi, otwarcie: number): Exclude<Przeszkoda, PunktRzutu[]> => ({
  obrys: obrysSkrzydla(s, otwarcie),
  dol: s.zamkniete.od[1],
  gora: s.zamkniete.do[1],
});

/**
 * Otwarcie i zamknięcie `liczba` drzwi w czasie (ms): wszystkie zaczynają zamknięte, a przełączone ruszają płynnie
 * od miejsca, w którym są, i dochodzą do końca po `CZAS_RUCHU`.
 */
export function stanDrzwi(liczba: number) {
  const cel = Array<number>(liczba).fill(0);
  const poczatek = Array<number>(liczba).fill(0);
  const start = Array<number>(liczba).fill(-Infinity);
  const otwarcie = (i: number, czas: number) => {
    const t = Math.min(1, Math.max(0, (czas - start[i]!) / CZAS_RUCHU));
    const gladko = t * t * (3 - 2 * t);
    return poczatek[i]! + (cel[i]! - poczatek[i]!) * gladko;
  };
  return {
    otwarcie,
    /** Czy drzwi są otwarte albo właśnie się otwierają. */
    otwarte: (i: number) => cel[i] === 1,
    przelacz(i: number, czas: number) {
      poczatek[i] = otwarcie(i, czas);
      cel[i] = 1 - cel[i]!;
      start[i] = czas;
    },
  };
}

/**
 * Indeks drzwi, które otwiera klawisz E: skrzydło (albo przejście, które zamyka) najbliżej kierunku patrzenia,
 * nie dalej niż ok. 2 m w rzucie od oka w `oko` patrzącego w `kierunek`; −1, gdy takich nie ma.
 */
export function drzwiWZasiegu(drzwi: SkrzydloDrzwi[], otwarcia: number[], oko: Punkt3, kierunek: Punkt3): number {
  const dlugosc = Math.hypot(kierunek[0], kierunek[2]);
  if (dlugosc < 1e-6) return -1;
  let najlepsze = -1;
  let najmniejszyKat = KAT_ZASIEGU;
  for (const [i, s] of drzwi.entries()) {
    if (oko[1] < s.zamkniete.od[1] || oko[1] > s.zamkniete.do[1] + 1) continue;
    // Skrzydło w obecnym położeniu albo przejście, które zamyka (skrzydło mogło z niego odjechać).
    for (const obrys of [obrysSkrzydla(s, otwarcia[i]!), obrysSkrzydla(s, 0)]) {
      if (odlegloscOdWielokata([oko[0], oko[2]], obrys) > ZASIEG) continue;
      const [sx, sz] = [obrys.reduce((a, [x]) => a + x, 0) / obrys.length, obrys.reduce((a, [, z]) => a + z, 0) / obrys.length];
      const [dx, dz] = [sx - oko[0], sz - oko[2]];
      const kat = Math.acos(Math.max(-1, Math.min(1, (dx * kierunek[0] + dz * kierunek[2]) / (Math.hypot(dx, dz) * dlugosc || 1))));
      if (kat < najmniejszyKat) [najlepsze, najmniejszyKat] = [i, kat];
    }
  }
  return najlepsze;
}

/**
 * Czy skrzydło może przejść od otwarcia `od` do `doOtwarcia`, nie zahaczając o oglądającego w `stopy`;
 * inaczej zamknęłoby go w sobie albo przesunęło przez niego.
 */
export function moznaPrzelozyc(s: SkrzydloDrzwi, stopy: Stopy, od: number, doOtwarcia: number): boolean {
  if (stopy.y + 0.2 < s.zamkniete.od[1] || stopy.y > s.zamkniete.do[1]) return true;
  for (let k = 0; k <= 12; k++) {
    const otwarcie = od + ((doOtwarcia - od) * k) / 12;
    if (odlegloscOdWielokata([stopy.x, stopy.z], obrysSkrzydla(s, otwarcie)) < PROMIEN) return false;
  }
  return true;
}

/**
 * Napis przycisku drzwi: na telefonie to główny sposób otwierania, na komputerze podpowiedź klawisza E.
 * `odsunSie`, gdy skrzydło przed chwilą nie ruszyło, bo zahaczyłoby o oglądającego.
 */
export function napisDrzwi({ otwarte, dotyk, odsunSie }: { otwarte: boolean; dotyk: boolean; odsunSie: boolean }): string {
  if (odsunSie) return "Odsuń się od skrzydła";
  if (dotyk) return otwarte ? "Zamknij drzwi" : "Otwórz drzwi";
  return otwarte ? "E – zamknij" : "E – otwórz";
}
