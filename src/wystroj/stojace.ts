import type { ElementDomu } from "../parametry";
import { wczytajProstokat, type Czytnik } from "../parametry/czytnik";
import type { CzescWnetrza } from "../parter";
import { czesc, generator, prostokat, wpisWystroju, wRzucie, wzdluzDluzszego } from "./wspolne";

/** Dywan w prostokącie `od`–`do`; chodzi się po nim w Spacerze. */
export const dywan = wpisWystroju({
  wczytaj: (c, s, opis, nazwa) => ({ nazwa, rodzaj: "dywan" as const, ...wczytajProstokat(c, s, opis) }),
  zbuduj: (e, k) => {
    const [x0, z0, x1, z1] = wRzucie(k, e);
    return { ...k.pusty, czesci: k.naKondygnacje([czesc(x0, 0.01, z0, x1, 0.022, z1, "dywan", 0.005)]) };
  },
});

/** Element w prostokącie `od`–`do`, wysoki na `wysokosc`, zbudowany przez `bryla`; w Spacerze się w niego nie wchodzi. */
const zWysokoscia = <R extends string>(rodzaj: R, bryla: (nazwa: string, x0: number, z0: number, x1: number, z1: number, h: number) => CzescWnetrza[]) =>
  wpisWystroju({
    wczytaj: (c, s, opis, nazwa) => ({ nazwa, rodzaj, ...wczytajProstokat(c, s, opis), wysokosc: c.liczba(`${s}.wysokosc`, "dodatnia", opis) }),
    zbuduj: (e, k) => {
      const [x0, z0, x1, z1] = wRzucie(k, e);
      return { ...k.pusty, czesci: k.naKondygnacje(bryla(e.nazwa, x0, z0, x1, z1, e.wysokosc)), przeszkoda: k.naPodlodze(prostokat(x0, z0, x1, z1), e.wysokosc) };
    },
  });

/** Elementy, których kolory mają ubrania na wieszaku: len, biel lnu, szałwia, juta i czerń. */
const UBRANIA: readonly ElementDomu[] = ["tapicerka", "posciel", "recznik", "dywan", "akcenty", "posciel", "tapicerka"];

/**
 * Wieszak na ubrania: dwa czarne słupki ze stopkami na końcach dłuższego boku i drążek pod wierzchem, a na nim
 * ubrania różnej długości i grubości (zawsze takie same dla tej samej nazwy).
 */
export const wieszak = zWysokoscia("wieszak", (nazwa, x0, z0, x1, z1, h) => {
  const { a0, a1, glebokosc: g, pudlo } = wzdluzDluzszego(x0, z0, x1, z1);
  const [s, w] = [0.025, g / 2];
  const czesci: CzescWnetrza[] = [];
  for (const a of [a0, a1 - s]) {
    czesci.push(pudlo(a, a + s, w - s / 2, w + s / 2, 0, h, "akcenty"), pudlo(a, a + s, 0, g, 0, 0.025, "akcenty", 0.008));
  }
  czesci.push(pudlo(a0, a1, w - 0.012, w + 0.012, h - 0.04, h - 0.016, "akcenty", 0.01));
  const losuj = generator(nazwa);
  let a = a0 + 0.07;
  while (true) {
    const grubosc = 0.025 + losuj() * 0.03;
    if (a + grubosc > a1 - 0.07) break;
    const dlugosc = 0.55 + losuj() * 0.5;
    const element = UBRANIA[Math.floor(losuj() * UBRANIA.length)]!;
    czesci.push(pudlo(a, a + grubosc, 0.03, g - 0.03, Math.max(0.15, h - 0.05 - dlugosc), h - 0.05, element, 0.01));
    a += grubosc + 0.012 + losuj() * 0.02;
  }
  return czesci;
});

/** Stojak na drewno: czarna rama z dwoma bokami i podstawą, a w niej polana ułożone warstwami do wierzchu. */
export const polana = zWysokoscia("polana", (nazwa, x0, z0, x1, z1, h) => {
  const { a0, a1, glebokosc: g, pudlo } = wzdluzDluzszego(x0, z0, x1, z1);
  const s = 0.02;
  const czesci: CzescWnetrza[] = [];
  for (const a of [a0, a1 - s]) {
    for (const w of [0, g - s]) czesci.push(pudlo(a, a + s, w, w + s, 0, h, "akcenty"));
    czesci.push(pudlo(a, a + s, 0, g, 0.04, 0.04 + s, "akcenty"));
  }
  for (const w of [0, g - s]) czesci.push(pudlo(a0, a1, w, w + s, 0.04, 0.04 + s, "akcenty"));
  const losuj = generator(nazwa);
  const srednica = 0.09;
  let y = 0.06;
  for (let warstwa = 0; y + srednica <= h - 0.02; warstwa++, y += srednica - 0.01) {
    const przesuniecie = warstwa % 2 === 0 ? 0 : srednica / 2;
    for (let w = s + 0.005 + przesuniecie; w + srednica <= g - s; w += srednica + 0.005) {
      const [k0, k1] = [a0 + s + 0.01 + losuj() * 0.04, a1 - s - 0.01 - losuj() * 0.04];
      czesci.push(pudlo(k0, k1, w, w + srednica, y, y + srednica, "krokwie", 0.04));
    }
  }
  return czesci;
});

/** Pufa na czterech nóżkach z tapicerowanym siedziskiem do `wysokosc`; w Spacerze się w nią nie wchodzi. */
export const pufa = wpisWystroju({
  wczytaj: (c, s, opis, nazwa) => wczytajZNad(c, s, opis, nazwa, "pufa" as const),
  zbuduj: (e, k) => {
    const [x0, z0, x1, z1] = wRzucie(k, e);
    const h = e.wysokosc;
    const nogi = [
      [x0 + 0.04, z0 + 0.04],
      [x1 - 0.07, z0 + 0.04],
      [x0 + 0.04, z1 - 0.07],
      [x1 - 0.07, z1 - 0.07],
    ].map(([x, z]) => czesc(x!, 0, z!, x! + 0.03, 0.09, z! + 0.03, "meble"));
    return {
      ...k.pusty,
      czesci: k.naKondygnacje([...nogi, czesc(x0, 0.08, z0, x1, h, z1, "tapicerka", 0.06)]),
      przeszkoda: k.naPodlodze(prostokat(x0, z0, x1, z1), h),
    };
  },
});

/** Koc przewieszony przez podłokietnik: wierzch na podłokietniku i zwisy wzdłuż obu dłuższych boków aż do `nad`. */
export const koc = wpisWystroju({
  wczytaj: (c, s, opis, nazwa) => wczytajZNad(c, s, opis, nazwa, "koc" as const),
  zbuduj: (e, k) => {
    const [x0, z0, x1, z1] = wRzucie(k, e);
    const gora = e.nad + e.wysokosc;
    const g = 0.02;
    const zwisy: [number, number, number, number][] =
      x1 - x0 >= z1 - z0
        ? [
            [x0, z0, x1, z0 + g],
            [x0, z1 - g, x1, z1],
          ]
        : [
            [x0, z0, x0 + g, z1],
            [x1 - g, z0, x1, z1],
          ];
    return {
      ...k.pusty,
      czesci: k.naKondygnacje([
        czesc(x0, gora - 0.025, z0, x1, gora, z1, "posciel", 0.01),
        ...zwisy.map(([a, b, cc, d]) => czesc(a, e.nad, b, cc, gora, d, "posciel", 0.008)),
      ]),
    };
  },
});

/** Bryła w prostokącie `od`–`do` od wysokości `nad` nad podłogą (bez niej od podłogi), wysoka na `wysokosc`. */
export function wczytajZNad<R extends string>(c: Czytnik, s: string, opis: string, nazwa: string, rodzaj: R) {
  return {
    nazwa,
    rodzaj,
    ...wczytajProstokat(c, s, opis),
    nad: c.jest(`${s}.nad`) ? c.liczba(`${s}.nad`, "nieujemna", opis) : 0,
    wysokosc: c.liczba(`${s}.wysokosc`, "dodatnia", opis),
  };
}
