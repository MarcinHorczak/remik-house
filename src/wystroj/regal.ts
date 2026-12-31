import { calkowita, STRONY_SWIATA, wczytajProstokat, type StronaSwiata } from "../parametry/czytnik";
import type { CzescWnetrza } from "../parter";
import { generator, przesun, prostokat, wRzucie, wpisWystroju, type Ksiazka } from "./wspolne";
import { EPS, bryla3 } from "../zaokraglanie";

/** Grubość płyt regału, wysokość cokołu i największy rozstaw przegród. */
const REGAL = { plyta: 0.02, cokol: 0.06, maksPrzegroda: 0.8 };
/** Najmniejszy prześwit między półkami, w którym stoją książki. */
const NAJNIZSZA_POLKA = 0.12;

/** Regał z książkami w prostokącie `od`–`do`, plecami do strony `tyl`, wysoki na `wysokosc`, z `polki` rzędami książek. */
export const regal = wpisWystroju({
  wczytaj(c, s, opis, nazwa) {
    const polki = calkowita(`${s}.polki`, c.liczba(`${s}.polki`, "dodatnia", opis), opis);
    return {
      nazwa,
      rodzaj: "regal" as const,
      ...wczytajProstokat(c, s, opis),
      tyl: c.jeden(`${s}.tyl`, STRONY_SWIATA, opis),
      wysokosc: c.liczba(`${s}.wysokosc`, "dodatnia", opis),
      polki,
    };
  },
  zbuduj(e, k) {
    const [x0, z0, x1, z1] = wRzucie(k, e);
    const { czesci, ksiazki } = bryla(e.nazwa, x0, z0, x1, z1, e.tyl, e.wysokosc, e.polki, k.grzbietyKsiazek);
    return {
      ...k.pusty,
      czesci: k.naKondygnacje(czesci),
      ksiazki: ksiazki.map((b) => ({ ...b, od: przesun(b.od, k.poziom), do: przesun(b.do, k.poziom) })),
      przeszkoda: k.naPodlodze(prostokat(x0, z0, x1, z1), e.wysokosc),
    };
  },
});

/**
 * Regał w prostokącie rzutu tyłem do `tyl`: boki, plecy, cokół, `polki` przegródek na książki jedna nad drugą
 * i pionowe przegrody co najwyżej co `REGAL.maksPrzegroda` m. Książki stoją grzbietami do pokoju, przy krawędzi półki,
 * i różnią się grubością, wysokością, głębokością i kolorem; czasem zostaje między nimi luka.
 */
function bryla(
  nazwa: string,
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  tyl: StronaSwiata,
  h: number,
  polki: number,
  kolory: string[],
): { czesci: CzescWnetrza[]; ksiazki: Ksiazka[] } {
  const wzdluzX = tyl === "polnoc" || tyl === "poludnie";
  const [u0, u1] = wzdluzX ? [x0, x1] : [z0, z1];
  // w biegnie od pleców (0) do frontu (glebokosc).
  const glebokosc = wzdluzX ? z1 - z0 : x1 - x0;
  const plecy = tyl === "polnoc" ? z0 : tyl === "poludnie" ? z1 : tyl === "zachod" ? x0 : x1;
  const doFrontu = tyl === "polnoc" || tyl === "zachod" ? 1 : -1;
  /** Bryła od u do u', od w do w' (od pleców) i od y do y'. */
  const pudlo = (ua: number, ub: number, ya: number, yb: number, wa: number, wb: number) => {
    const [a, b] = [plecy + doFrontu * wa, plecy + doFrontu * wb];
    const [c0, c1] = [Math.min(a, b), Math.max(a, b)];
    return wzdluzX ? bryla3(ua, ya, c0, ub, yb, c1) : bryla3(c0, ya, ua, c1, yb, ub);
  };
  const plyta = (ua: number, ub: number, ya: number, yb: number, wa = 0, wb = glebokosc): CzescWnetrza => ({
    ...pudlo(ua, ub, ya, yb, wa, wb),
    element: "meble",
  });
  const { plyta: g, cokol } = REGAL;
  const przegrody = Math.ceil((u1 - u0 - g) / REGAL.maksPrzegroda - EPS);
  const krok = (u1 - u0 - g) / przegrody;
  const poziomy = Array.from({ length: polki + 1 }, (_, i) => cokol + (i * (h - cokol - g)) / polki);
  if (poziomy[1]! - poziomy[0]! - g < NAJNIZSZA_POLKA) {
    throw new Error(`Regał „${nazwa}” ma za dużo półek na swoją wysokość: książki się nie zmieszczą.`);
  }

  const czesci: CzescWnetrza[] = [
    { ...pudlo(u0 + g, u1 - g, 0, cokol, 0, glebokosc - 0.02), element: "akcenty" },
    plyta(u0, u1, cokol, h, 0, 0.01),
    ...Array.from({ length: przegrody + 1 }, (_, i) => plyta(u0 + i * krok, u0 + i * krok + g, 0, h)),
    ...poziomy.map((y) => plyta(u0 + g, u1 - g, y, y + g)),
  ];

  const losuj = generator(nazwa);
  const ksiazki: Ksiazka[] = [];
  for (const [i, y] of poziomy.slice(0, -1).entries()) {
    const wnetrze = poziomy[i + 1]! - y - g;
    for (let n = 0; n < przegrody; n++) {
      const koniec = u0 + (n + 1) * krok - 0.005;
      let u = u0 + n * krok + g + 0.005;
      while (true) {
        if (losuj() < 0.07) u += 0.04 + losuj() * 0.08;
        const grubosc = 0.018 + losuj() * 0.032;
        if (u + grubosc > koniec) break;
        const wysokosc = Math.min(0.34, wnetrze - 0.02) * (0.62 + losuj() * 0.36);
        const gleboka = (glebokosc - 0.03) * (0.65 + losuj() * 0.33);
        ksiazki.push({
          ...pudlo(u, u + grubosc, y + g, y + g + wysokosc, glebokosc - 0.01 - gleboka, glebokosc - 0.01),
          kolor: kolory[Math.floor(losuj() * kolory.length)]!,
        });
        u += grubosc + 0.001;
      }
    }
  }
  return { czesci, ksiazki };
}
