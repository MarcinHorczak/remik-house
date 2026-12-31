import type { Prostopadloscian, Punkt3 } from "./bryla";
import type { ElementDomu, ElementWystrojuParametrow, Parametry, PunktRzutuParteru } from "./parametry";
import type { CzescWnetrza, Kondygnacja } from "./parter";
import { kondygnacjaPoddasza } from "./poddasze";
import type { Przeszkoda } from "./spacer";
import type { PunktRzutu } from "./tarasy";

/** Rozmiar gotowego modelu po wczytaniu (szerokość wzdłuż x, wysokość, głębokość wzdłuż z), w metrach. */
export type RozmiaryModeli = Record<string, [szerokosc: number, wysokosc: number, glebokosc: number]>;

/** Książka w regale: prostopadłościan z kolorem grzbietu (#rrggbb). */
export interface Ksiazka extends Prostopadloscian {
  kolor: string;
}

/**
 * Gotowy model CC0 w Modelu: środek podstawy w `polozenie`, skalowany proporcjonalnie o `skala`
 * i obrócony o `obrot` radianów wokół osi pionowej (jak `rotation.y` w three.js).
 */
export interface ModelWystroju {
  nazwa: string;
  polozenie: Punkt3;
  skala: number;
  obrot: number;
}

/** Element Wystroju w układzie domu (x na wschód, z na południe, y w górę od ±0,00). */
export interface ElementWystroju {
  nazwa: string;
  /** Bryły powstające w kodzie (regał, dywan, lampa, lustro…). */
  czesci: CzescWnetrza[];
  /** Książki w regale; puste poza regałami. */
  ksiazki: Ksiazka[];
  model?: ModelWystroju;
  /** Obrys, w który nie wchodzi się w Spacerze; tylko dla elementów stojących na podłodze (bez dywanów). */
  przeszkoda?: Przeszkoda;
  /** Gdzie świeci żarówka lampy po zmroku. */
  swiatlo?: Punkt3;
}

export interface Wystroj {
  parter: ElementWystroju[];
  poddasze: ElementWystroju[];
}

const EPS = 1e-6;
const zaokraglij = (x: number) => Math.round(x * 1e4) / 1e4;
const bryla3 = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Prostopadloscian => ({
  od: [zaokraglij(x0), zaokraglij(y0), zaokraglij(z0)],
  do: [zaokraglij(x1), zaokraglij(y1), zaokraglij(z1)],
});
const czesc = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, element: ElementDomu, zaokraglenie = 0): CzescWnetrza => ({
  ...bryla3(x0, y0, z0, x1, y1, z1),
  element,
  ...(zaokraglenie > 0 ? { zaokraglenie } : {}),
});
const prostokat = (x0: number, z0: number, x1: number, z1: number): PunktRzutu[] => [
  [zaokraglij(x0), zaokraglij(z0)],
  [zaokraglij(x1), zaokraglij(z0)],
  [zaokraglij(x1), zaokraglij(z1)],
  [zaokraglij(x0), zaokraglij(z1)],
];

/** Grubość płyt regału, wysokość cokołu i największy rozstaw przegród. */
const REGAL = { plyta: 0.02, cokol: 0.06, maksPrzegroda: 0.8 };
/** Najmniejszy prześwit między półkami, w którym stoją książki. */
const NAJNIZSZA_POLKA = 0.12;

/**
 * Wystrój parteru i poddasza z parametrów; gotowe modele mają rozmiary `rozmiary` (z wczytanych plików).
 * Rzuca błąd z nazwą elementu, który wychodzi poza dom, nie mieści się pod stropem albo skosem albo nie ma modelu.
 */
export function wystroj(p: Parametry, rozmiary: RozmiaryModeli): Wystroj {
  const parter: Kondygnacja = { poziom: 0, wysokosc: () => p.parter.wysokoscWSwietle, sufit: "stropem" };
  return {
    parter: p.wystroj.parter.map((e) => element(p, e, parter, rozmiary)),
    poddasze: p.wystroj.poddasze.map((e) => element(p, e, kondygnacjaPoddasza(p), rozmiary)),
  };
}

function element(p: Parametry, e: ElementWystrojuParametrow, k: Kondygnacja, rozmiary: RozmiaryModeli): ElementWystroju {
  const [X, Z] = [p.obrys.dlugosc / 2 - p.sciany.grubosc, p.obrys.szerokosc / 2 - p.sciany.grubosc];
  const naRzut = ([u, v]: PunktRzutuParteru): PunktRzutu => [u - p.obrys.dlugosc / 2, v - p.obrys.szerokosc / 2];
  /** Sprawdza, czy prostokąt rzutu z bryłą do wysokości `gora` nad podłogą mieści się w domu i pod sufitem. */
  const sprawdz = (obrys: PunktRzutu[], gora: number) => {
    if (obrys.some(([x, z]) => Math.abs(x) > X + EPS || Math.abs(z) > Z + EPS)) {
      throw new Error(`Wystrój „${e.nazwa}” wychodzi poza wnętrze domu.`);
    }
    if (obrys.some(([, z]) => gora > k.wysokosc(z) + EPS)) throw new Error(`Wystrój „${e.nazwa}” nie mieści się pod ${k.sufit}.`);
  };
  /** Części z wysokościami nad podłogą przeniesione na kondygnację, po sprawdzeniu. */
  const naKondygnacje = (czesci: CzescWnetrza[]) => {
    for (const c of czesci) sprawdz(prostokat(c.od[0], c.od[2], c.do[0], c.do[2]), c.do[1]);
    return czesci.map((c) => ({ ...c, od: przesun(c.od, k.poziom), do: przesun(c.do, k.poziom) }));
  };
  const naPodlodze = (obrys: PunktRzutu[], gora: number): Przeszkoda => ({ obrys, dol: k.poziom, gora: zaokraglij(k.poziom + gora) });
  const pusty = { nazwa: e.nazwa, czesci: [], ksiazki: [] };

  switch (e.rodzaj) {
    case "regal": {
      const [x0, z0] = naRzut(e.od);
      const [x1, z1] = naRzut(e.do);
      const { czesci, ksiazki } = regal(e.nazwa, x0, z0, x1, z1, e.tyl, e.wysokosc, e.polki, p.wystroj.grzbietyKsiazek);
      return {
        ...pusty,
        czesci: naKondygnacje(czesci),
        ksiazki: ksiazki.map((b) => ({ ...b, od: przesun(b.od, k.poziom), do: przesun(b.do, k.poziom) })),
        przeszkoda: naPodlodze(prostokat(x0, z0, x1, z1), e.wysokosc),
      };
    }
    case "dywan": {
      const [x0, z0] = naRzut(e.od);
      const [x1, z1] = naRzut(e.do);
      return { ...pusty, czesci: naKondygnacje([czesc(x0, 0.01, z0, x1, 0.022, z1, "dywan", 0.005)]) };
    }
    case "wieszak":
    case "polana": {
      const [x0, z0] = naRzut(e.od);
      const [x1, z1] = naRzut(e.do);
      const czesci = (e.rodzaj === "wieszak" ? wieszak : polana)(e.nazwa, x0, z0, x1, z1, e.wysokosc);
      return { ...pusty, czesci: naKondygnacje(czesci), przeszkoda: naPodlodze(prostokat(x0, z0, x1, z1), e.wysokosc) };
    }
    case "koc": {
      // Koc przewieszony przez podłokietnik: wierzch na podłokietniku i zwisy wzdłuż obu dłuższych boków aż do `nad`.
      const [x0, z0] = naRzut(e.od);
      const [x1, z1] = naRzut(e.do);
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
        ...pusty,
        czesci: naKondygnacje([
          czesc(x0, gora - 0.025, z0, x1, gora, z1, "posciel", 0.01),
          ...zwisy.map(([a, b, c, d]) => czesc(a, e.nad, b, c, gora, d, "posciel", 0.008)),
        ]),
      };
    }
    case "pufa": {
      const [x0, z0] = naRzut(e.od);
      const [x1, z1] = naRzut(e.do);
      const h = e.wysokosc;
      const nogi = [
        [x0 + 0.04, z0 + 0.04],
        [x1 - 0.07, z0 + 0.04],
        [x0 + 0.04, z1 - 0.07],
        [x1 - 0.07, z1 - 0.07],
      ].map(([x, z]) => czesc(x!, 0, z!, x! + 0.03, 0.09, z! + 0.03, "meble"));
      return {
        ...pusty,
        czesci: naKondygnacje([...nogi, czesc(x0, 0.08, z0, x1, h, z1, "tapicerka", 0.06)]),
        przeszkoda: naPodlodze(prostokat(x0, z0, x1, z1), h),
      };
    }
    case "obraz": {
      // Rama, passe-partout i grafika jedna przed drugą, w płaszczyźnie ściany (cienka oś prostokąta to grubość).
      const [x0, z0] = naRzut(e.od);
      const [x1, z1] = naRzut(e.do);
      const wzdluzX = x1 - x0 >= z1 - z0;
      const warstwa = (wciecie: number, dalej: number, y0: number, y1: number, element: ElementDomu) =>
        wzdluzX
          ? czesc(x0 + wciecie, y0, z0 - dalej, x1 - wciecie, y1, z1 + dalej, element)
          : czesc(x0 - dalej, y0, z0 + wciecie, x1 + dalej, y1, z1 - wciecie, element);
      const [y0, y1] = [e.nad, e.nad + e.wysokosc];
      return {
        ...pusty,
        czesci: naKondygnacje([
          warstwa(0, 0, y0, y1, "akcenty"),
          warstwa(0.025, 0.002, y0 + 0.025, y1 - 0.025, "ceramika"),
          warstwa(0.09, 0.004, y0 + 0.09, y1 - 0.09, "recznik"),
        ]),
      };
    }
    case "lustro":
    case "recznik": {
      const [x0, z0] = naRzut(e.od);
      const [x1, z1] = naRzut(e.do);
      const zaokraglenie = e.rodzaj === "lustro" ? 0 : 0.01;
      return { ...pusty, czesci: naKondygnacje([czesc(x0, e.nad, z0, x1, e.nad + e.wysokosc, z1, e.rodzaj, zaokraglenie)]) };
    }
    case "lampaStojaca": {
      const [x, z] = naRzut(e.miejsce);
      const h = e.wysokosc;
      const czesci = naKondygnacje([
        czesc(x - 0.14, 0, z - 0.14, x + 0.14, 0.03, z + 0.14, "akcenty", 0.01),
        czesc(x - 0.0125, 0.03, z - 0.0125, x + 0.0125, h - 0.3, z + 0.0125, "akcenty"),
        czesc(x - 0.18, h - 0.32, z - 0.18, x + 0.18, h - 0.02, z + 0.18, "abazur", 0.03),
      ]);
      return {
        ...pusty,
        czesci,
        przeszkoda: naPodlodze(prostokat(x - 0.18, z - 0.18, x + 0.18, z + 0.18), h),
        swiatlo: [zaokraglij(x), zaokraglij(k.poziom + h - 0.2), zaokraglij(z)],
      };
    }
    case "lampkaNocna": {
      const [x, z] = naRzut(e.miejsce);
      const czesci = naKondygnacje([
        czesc(x - 0.06, e.nad, z - 0.06, x + 0.06, e.nad + 0.18, z + 0.06, "ceramika", 0.03),
        czesc(x - 0.12, e.nad + 0.16, z - 0.12, x + 0.12, e.nad + 0.36, z + 0.12, "abazur", 0.03),
      ]);
      return { ...pusty, czesci, swiatlo: [zaokraglij(x), zaokraglij(k.poziom + e.nad + 0.28), zaokraglij(z)] };
    }
    case "model": {
      const rozmiar = rozmiary[e.model];
      if (!rozmiar) throw new Error(`Wystrój „${e.nazwa}” wskazuje model „${e.model}”, którego nie ma.`);
      const [x, z] = naRzut(e.miejsce);
      const skala = e.wysokosc / rozmiar[1];
      const obrot = (e.obrot * Math.PI) / 180;
      const [a, b] = [(rozmiar[0] * skala) / 2, (rozmiar[2] * skala) / 2];
      // Obrót o kąt θ wokół osi y (jak w three.js) przenosi (u, w) na (u cos θ + w sin θ, −u sin θ + w cos θ).
      const obrys = (
        [
          [-a, -b],
          [a, -b],
          [a, b],
          [-a, b],
        ] as const
      ).map(([u, w]): PunktRzutu => [zaokraglij(x + u * Math.cos(obrot) + w * Math.sin(obrot)), zaokraglij(z - u * Math.sin(obrot) + w * Math.cos(obrot))]);
      sprawdz(obrys, e.nad + e.wysokosc);
      return {
        ...pusty,
        model: { nazwa: e.model, polozenie: [zaokraglij(x), zaokraglij(k.poziom + e.nad), zaokraglij(z)], skala, obrot },
        ...(e.nad === 0 ? { przeszkoda: naPodlodze(obrys, e.wysokosc) } : {}),
        ...(e.swiatlo ? { swiatlo: [zaokraglij(x), zaokraglij(k.poziom + e.nad + 0.85 * e.wysokosc), zaokraglij(z)] as Punkt3 } : {}),
      };
    }
  }
}

const przesun = ([x, y, z]: Punkt3, dy: number): Punkt3 => [x, zaokraglij(y + dy), z];

/**
 * Regał w prostokącie rzutu tyłem do `tyl`: boki, plecy, cokół, `polki` przegródek na książki jedna nad drugą
 * i pionowe przegrody co najwyżej co `REGAL.maksPrzegroda` m. Książki stoją grzbietami do pokoju, przy krawędzi półki,
 * i różnią się grubością, wysokością, głębokością i kolorem; czasem zostaje między nimi luka.
 */
function regal(
  nazwa: string,
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  tyl: "polnoc" | "poludnie" | "wschod" | "zachod",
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

/**
 * Prostopadłościany w prostokącie rzutu w układzie (a wzdłuż dłuższego boku, w w poprzek od jego początku).
 */
function wzdluzDluzszego(x0: number, z0: number, x1: number, z1: number) {
  const wzdluzX = x1 - x0 >= z1 - z0;
  const [a0, a1, glebokosc] = wzdluzX ? [x0, x1, z1 - z0] : [z0, z1, x1 - x0];
  const pudlo = (a: number, b: number, w0: number, w1: number, y0: number, y1: number, element: ElementDomu, zaokraglenie = 0) =>
    wzdluzX ? czesc(a, y0, z0 + w0, b, y1, z0 + w1, element, zaokraglenie) : czesc(x0 + w0, y0, a, x0 + w1, y1, b, element, zaokraglenie);
  return { a0, a1, glebokosc, pudlo };
}

/** Elementy, których kolory mają ubrania na wieszaku: len, biel lnu, szałwia, juta i czerń. */
const UBRANIA: readonly ElementDomu[] = ["tapicerka", "posciel", "recznik", "dywan", "akcenty", "posciel", "tapicerka"];

/**
 * Wieszak na ubrania: dwa czarne słupki ze stopkami na końcach dłuższego boku i drążek pod wierzchem, a na nim
 * ubrania różnej długości i grubości (zawsze takie same dla tej samej nazwy).
 */
function wieszak(nazwa: string, x0: number, z0: number, x1: number, z1: number, h: number): CzescWnetrza[] {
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
}

/** Stojak na drewno: czarna rama z dwoma bokami i podstawą, a w niej polana ułożone warstwami do wierzchu. */
function polana(nazwa: string, x0: number, z0: number, x1: number, z1: number, h: number): CzescWnetrza[] {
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
}

/** Powtarzalny generator liczb z [0, 1) z ziarnem z nazwy (mulberry32), żeby regał wyglądał tak samo przy każdym wczytaniu. */
function generator(ziarno: string): () => number {
  let a = [...ziarno].reduce((h, znak) => Math.imul(h ^ znak.charCodeAt(0), 2654435761) >>> 0, 1779033703);
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
