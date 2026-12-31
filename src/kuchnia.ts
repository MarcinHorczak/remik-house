import type { Punkt3, Rura } from "./bryla";
import type { CiagKuchenny, ElementDomu, Kuchnia, Parametry, PunktRzutuParteru, Slupek, StronaSwiata } from "./parametry";
import type { CzescWnetrza, MebelParteru, Posadzka } from "./parter";

/**
 * Kuchnia parteru w stylu Verdi (Uwaga Klienta): Ciągi kuchenne z Modułów i słupki, w układzie lokalnym bryły.
 * `rury` to baterie zlewów, a `swiatla` to miejsca, z których listwy LED pod szafkami górnymi świecą po zmroku.
 */
export interface KuchniaParteru {
  meble: MebelParteru[];
  /** Jasne płytki na podłodze kuchni, na desce. */
  posadzka: Posadzka;
  rury: Rura[];
  swiatla: Punkt3[];
}

/** Grubość frontu, cofnięcie płyciny od lica i szerokość ramki frontu. */
const FRONT = { grubosc: 0.019, plycina: 0.006, ramka: 0.065, profil: 0.008 };
/** Odstęp między frontami. */
const SZCZELINA = 0.003;
/** Blat wystaje przed fronty dolnych szafek. */
const WYSTEP_BLATU = 0.02;
/** Listwa wieńcząca u góry szafek: wysokość i wysunięcie przed fronty. */
const LISTWA = { wysokosc: 0.06, wysuniecie: 0.02 };
/** Cokół cofnięty od lica frontów. */
const COFNIECIE_COKOLU = 0.05;
/** Okładzina nad blatem: grubość deski na ścianie. */
const OKLADZINA = 0.012;
/** Komora zlewu: wymiary w rzucie, głębokość i grubość ścianek; bateria za komorą. */
const ZLEW = { szerokosc: 0.5, glebokosc: 0.42, odPrzodu: 0.08, dno: 0.2, scianka: 0.012 };

const zaokraglij = (x: number) => Math.round(x * 1e4) / 1e4;

/**
 * Układ Ciągu kuchennego: `a` biegnie wzdłuż ciągu od mniejszej współrzędnej, `d` w głąb od przedniej krawędzi
 * prostokąta, y w górę od podłogi.
 */
interface Uklad {
  /** Prostopadłościan w układzie ciągu jako część wnętrza bryły. */
  pudlo(a0: number, a1: number, d0: number, d1: number, y0: number, y1: number, element: ElementDomu, zaokraglenie?: number): CzescWnetrza;
  punkt(a: number, d: number, y: number): Punkt3;
  /** Zakres ciągu wzdłuż `a` i głębokość prostokąta. */
  a0: number;
  a1: number;
  glebokosc: number;
  /** Współrzędna `a` punktu Rzutu (u albo v) w układzie ciągu. */
  naA(rzut: number): number;
}

function uklad(p: Parametry, od: PunktRzutuParteru, d: PunktRzutuParteru, przod: StronaSwiata): Uklad {
  const [X, Z] = [p.obrys.dlugosc / 2, p.obrys.szerokosc / 2];
  const [x0, z0, x1, z1] = [od[0] - X, od[1] - Z, d[0] - X, d[1] - Z];
  const wzdluzX = przod === "polnoc" || przod === "poludnie";
  /** Punkt (a, d) w rzucie bryły: [x, z]. */
  const naRzut = (a: number, g: number): [number, number] => {
    switch (przod) {
      case "poludnie":
        return [a, z1 - g];
      case "polnoc":
        return [a, z0 + g];
      case "wschod":
        return [x1 - g, a];
      case "zachod":
        return [x0 + g, a];
    }
  };
  return {
    a0: wzdluzX ? x0 : z0,
    a1: wzdluzX ? x1 : z1,
    glebokosc: wzdluzX ? z1 - z0 : x1 - x0,
    naA: (rzut) => rzut - (wzdluzX ? X : Z),
    punkt(a, g, y) {
      const [x, z] = naRzut(a, g);
      return [zaokraglij(x), zaokraglij(y), zaokraglij(z)];
    },
    pudlo(a0, a1, g0, g1, y0, y1, element, zaokraglenie = 0) {
      const [[xa, za], [xb, zb]] = [naRzut(a0, g0), naRzut(a1, g1)];
      return {
        od: [zaokraglij(Math.min(xa, xb)), zaokraglij(y0), zaokraglij(Math.min(za, zb))],
        do: [zaokraglij(Math.max(xa, xb)), zaokraglij(y1), zaokraglij(Math.max(za, zb))],
        element,
        ...(zaokraglenie > 0 ? { zaokraglenie } : {}),
      };
    },
  };
}

/** Uchwyt frontu: gałka, poziomy albo pionowy pręt na dwóch wspornikach. */
type Uchwyt = { rodzaj: "galka" | "poziomy" | "pionowy"; a: number; y: number; dlugosc?: number } | null;

/**
 * Front z frezowaną ramką: płycina cofnięta o `FRONT.plycina` od lica i ramka z drobnym profilem od środka.
 * Lico leży na głębokości `lico`, a front biegnie od niego w stronę `wglab` (1 to w głąb ciągu, −1 do przodu).
 * Uchwyt wystaje przed lico.
 */
function front(u: Uklad, a0: number, a1: number, y0: number, y1: number, lico: number, wglab: 1 | -1, uchwyt: Uchwyt): CzescWnetrza[] {
  const g = (od: number, d: number): [number, number] => {
    const [p, q] = [lico + wglab * od, lico + wglab * d];
    return [Math.min(p, q), Math.max(p, q)];
  };
  const r = Math.min(FRONT.ramka, (a1 - a0) / 4, (y1 - y0) / 4);
  const pr = FRONT.profil;
  const ramka = (b0: number, b1: number, c0: number, c1: number, szer: number, glebokosc: [number, number], zaokr: number) => [
    u.pudlo(b0, b0 + szer, ...glebokosc, c0, c1, "frontyKuchni", zaokr),
    u.pudlo(b1 - szer, b1, ...glebokosc, c0, c1, "frontyKuchni", zaokr),
    u.pudlo(b0 + szer, b1 - szer, ...glebokosc, c0, c0 + szer, "frontyKuchni", zaokr),
    u.pudlo(b0 + szer, b1 - szer, ...glebokosc, c1 - szer, c1, "frontyKuchni", zaokr),
  ];
  const czesci = [
    u.pudlo(a0, a1, ...g(FRONT.plycina, FRONT.grubosc), y0, y1, "frontyKuchni"),
    ...ramka(a0, a1, y0, y1, r, g(0, FRONT.grubosc), 0.002),
    // Profil frezowania: wąski stopień między ramką a płyciną.
    ...ramka(a0 + r, a1 - r, y0 + r, y1 - r, pr, g(FRONT.plycina / 2, FRONT.grubosc), 0.001),
  ];
  if (uchwyt) czesci.push(...uchwytFrontu(u, uchwyt, lico, wglab));
  return czesci;
}

/** Czarny uchwyt przed licem frontu. */
function uchwytFrontu(u: Uklad, { rodzaj, a, y, dlugosc = 0.128 }: NonNullable<Uchwyt>, lico: number, wglab: 1 | -1): CzescWnetrza[] {
  const g = (od: number, d: number): [number, number] => {
    const [p, q] = [lico - wglab * od, lico - wglab * d];
    return [Math.min(p, q), Math.max(p, q)];
  };
  if (rodzaj === "galka") {
    return [u.pudlo(a - 0.006, a + 0.006, ...g(0, 0.012), y - 0.006, y + 0.006, "akcenty"), u.pudlo(a - 0.015, a + 0.015, ...g(0.01, 0.03), y - 0.015, y + 0.015, "akcenty", 0.0125)];
  }
  const h = dlugosc / 2;
  const [pret, wspornik] = [0.011, 0.009];
  if (rodzaj === "poziomy") {
    return [
      u.pudlo(a - h - 0.01, a + h + 0.01, ...g(0.024, 0.024 + pret), y - pret / 2, y + pret / 2, "akcenty", 0.005),
      ...[a - h, a + h].map((s) => u.pudlo(s - wspornik / 2, s + wspornik / 2, ...g(0, 0.025), y - wspornik / 2, y + wspornik / 2, "akcenty")),
    ];
  }
  return [
    u.pudlo(a - pret / 2, a + pret / 2, ...g(0.024, 0.024 + pret), y - h - 0.01, y + h + 0.01, "akcenty", 0.005),
    ...[y - h, y + h].map((s) => u.pudlo(a - wspornik / 2, a + wspornik / 2, ...g(0, 0.025), s - wspornik / 2, s + wspornik / 2, "akcenty")),
  ];
}

/** Drzwi szafki w zakresie [a0, a1]: jedno skrzydło albo dwa przy szerokości ponad 60 cm, z gałkami przy krawędziach otwierania. */
function drzwi(u: Uklad, a0: number, a1: number, y0: number, y1: number, lico: number, galkaY: number): CzescWnetrza[] {
  const s = SZCZELINA / 2;
  if (a1 - a0 <= 0.6 + 1e-6) return front(u, a0 + s, a1 - s, y0, y1, lico, 1, { rodzaj: "galka", a: a1 - 0.045, y: galkaY });
  const srodek = (a0 + a1) / 2;
  return [
    ...front(u, a0 + s, srodek - s, y0, y1, lico, 1, { rodzaj: "galka", a: srodek - 0.045, y: galkaY }),
    ...front(u, srodek + s, a1 - s, y0, y1, lico, 1, { rodzaj: "galka", a: srodek + 0.045, y: galkaY }),
  ];
}

/** Fronty szuflad od góry: górna niższa, dwie dolne głębokie, z poziomymi uchwytami pośrodku. */
function szuflady(u: Uklad, a0: number, a1: number, y0: number, y1: number, lico: number, udzialy = [0.38, 0.38, 0.24]): CzescWnetrza[] {
  const s = SZCZELINA / 2;
  const czesci: CzescWnetrza[] = [];
  let dol = y0;
  for (const udzial of udzialy) {
    const gora = dol + (y1 - y0) * udzial;
    czesci.push(...front(u, a0 + s, a1 - s, dol + s, gora - s, lico, 1, { rodzaj: "poziomy", a: (a0 + a1) / 2, y: gora - Math.min(0.06, (gora - dol) / 2) }));
    dol = gora;
  }
  return czesci;
}

/** Ciąg kuchenny: cokół, korpus, fronty Modułów, blat, a przy ścianie szafki górne z listwą LED i okładzina nad blatem. */
function ciag(p: Parametry, k: Kuchnia, c: CiagKuchenny, sufit: number, rury: Rura[], swiatla: Punkt3[]): MebelParteru {
  const u = uklad(p, c.od, c.do, c.przod);
  const { wierzch, grubosc } = k.blat;
  const G = k.glebokoscKorpusu;
  const D = u.glebokosc;
  const lico = WYSTEP_BLATU;
  const [y0, y1] = [k.cokol + SZCZELINA, wierzch - grubosc - SZCZELINA];
  const czesci: CzescWnetrza[] = [u.pudlo(u.a0, u.a1, lico + COFNIECIE_COKOLU, G - 0.02, 0, k.cokol, "blat")];

  // Blat z otworami na komory zlewów.
  const otwory: [number, number][] = [];
  let a = u.a0;
  for (const m of c.moduly) {
    const [m0, m1] = [a, a + m.szerokosc];
    a = m1;
    const srodek = (m0 + m1) / 2;
    // Korpus Modułu; pod zlewem kończy się pod dnem komory.
    if (m.rodzaj !== "kuchenkaGazowa") {
      czesci.push(u.pudlo(m0, m1, lico + FRONT.grubosc, G, k.cokol, m.rodzaj === "zlew" ? wierzch - ZLEW.dno : wierzch - grubosc, "frontyKuchni"));
    }
    switch (m.rodzaj) {
      case "szuflady":
        czesci.push(...szuflady(u, m0, m1, y0, y1, lico));
        break;
      case "drzwi":
        czesci.push(...drzwi(u, m0, m1, y0, y1, lico, y1 - 0.07));
        break;
      case "cargo":
      case "zmywarka":
        czesci.push(...front(u, m0 + SZCZELINA / 2, m1 - SZCZELINA / 2, y0, y1, lico, 1, { rodzaj: "poziomy", a: srodek, y: y1 - 0.06 }));
        break;
      case "zlew": {
        czesci.push(...drzwi(u, m0, m1, y0, y1, lico, y1 - 0.07));
        const z = ZLEW;
        const [b0, b1, g0, g1] = [srodek - z.szerokosc / 2, srodek + z.szerokosc / 2, z.odPrzodu, z.odPrzodu + z.glebokosc];
        const [dno, s] = [wierzch - z.dno, z.scianka];
        otwory.push([b0, b1]);
        czesci.push(
          u.pudlo(b0, b1, g0, g1, dno, dno + s, "zlew"),
          u.pudlo(b0, b0 + s, g0, g1, dno, wierzch, "zlew"),
          u.pudlo(b1 - s, b1, g0, g1, dno, wierzch, "zlew"),
          u.pudlo(b0 + s, b1 - s, g0, g0 + s, dno, wierzch, "zlew"),
          u.pudlo(b0 + s, b1 - s, g1 - s, g1, dno, wierzch, "zlew"),
          u.pudlo(b0, b1, 0, g0, wierzch - grubosc, wierzch, "blat"),
          u.pudlo(b0, b1, g1, D, wierzch - grubosc, wierzch, "blat"),
        );
        // Bateria z wysoką wylewką łukiem nad komorę, za komorą zlewu.
        const [gB, wys, promien] = [g1 + 0.05, 0.32, 0.09];
        const luk = Array.from({ length: 7 }, (_, i): Punkt3 => {
          const kat = (Math.PI * i) / 6;
          return u.punkt(srodek, gB - promien + promien * Math.cos(kat), wierzch + wys + promien * Math.sin(kat));
        });
        rury.push({ punkty: [u.punkt(srodek, gB, wierzch), ...luk, u.punkt(srodek, gB - 2 * promien, wierzch + wys - 0.07)], srednica: 0.022 });
        czesci.push(u.pudlo(srodek - 0.035, srodek - 0.015, gB - 0.008, gB + 0.008, wierzch + 0.12, wierzch + 0.135, "akcenty", 0.004));
        break;
      }
      case "kuchenkaGazowa":
        // Wolnostojąca kuchenka zamiast korpusu i blatu Modułu (zobacz `kuchenkaGazowa`).
        otwory.push([m0, m1]);
        czesci.push(...kuchenkaGazowa(u, m0, m1, wierzch, G));
        break;
      case "slepy":
        // Narożnik zasłonięty sąsiednim ciągiem: korpus aż do lica, bez frontu.
        czesci.push(u.pudlo(m0, m1, lico, lico + FRONT.grubosc, k.cokol, wierzch - grubosc, "frontyKuchni"));
        break;
    }
  }
  let poczatek = u.a0;
  for (const [b0, b1] of [...otwory, [u.a1, u.a1] as [number, number]]) {
    if (b0 > poczatek + 1e-6) czesci.push(u.pudlo(poczatek, b0, 0, D, wierzch - grubosc, wierzch, "blat"));
    poczatek = b1;
  }

  // Nawis blatu (półwysep): od strony nawisu korpus zamykają fronty bez uchwytów.
  if (D > G + 1e-6) {
    let b = u.a0;
    for (const m of c.moduly) {
      czesci.push(...front(u, b + SZCZELINA / 2, b + m.szerokosc - SZCZELINA / 2, k.cokol, wierzch - grubosc, G + FRONT.grubosc, -1, null));
      b += m.szerokosc;
    }
  }

  if (c.gorne) czesci.push(...gorne(u, k, c.gorne, D, sufit, swiatla));
  return { nazwa: c.nazwa, obrys: obrys(u, Math.min(u.a0, c.gorne ? u.naA(c.gorne.od) : u.a0), Math.max(u.a1, c.gorne ? u.naA(c.gorne.do) : u.a1), D), czesci };
}

/**
 * Wolnostojąca kuchenka gazowa szerokości Modułu, równo z blatem: stalowa obudowa, cztery palniki pod żeliwnymi
 * rusztami, pokrętła nad drzwiami piekarnika z szybą i szuflada na dole. Stoi na podłodze, przed cokołem ciągu.
 */
function kuchenkaGazowa(u: Uklad, m0: number, m1: number, wierzch: number, G: number): CzescWnetrza[] {
  const [a0, a1] = [m0 + 0.002, m1 - 0.002];
  const srodek = (a0 + a1) / 2;
  const [przod, tyl] = [0.005, G];
  const blat = wierzch - 0.012;
  const czesci: CzescWnetrza[] = [
    u.pudlo(a0, a1, przod + 0.02, tyl, 0, blat, "stal", 0.004),
    u.pudlo(a0, a1, przod, tyl, blat, wierzch - 0.004, "stal", 0.003),
    // Panel z pokrętłami, drzwi piekarnika z szybą i uchwytem, szuflada.
    u.pudlo(a0 + 0.005, a1 - 0.005, przod, przod + 0.02, blat - 0.1, blat - 0.005, "stal", 0.003),
    u.pudlo(a0 + 0.005, a1 - 0.005, przod, przod + 0.02, 0.17, blat - 0.105, "stal", 0.004),
    u.pudlo(a0 + 0.06, a1 - 0.06, przod - 0.003, przod + 0.001, 0.3, blat - 0.2, "plyta"),
    u.pudlo(a0 + 0.05, a1 - 0.05, przod - 0.035, przod - 0.02, blat - 0.15, blat - 0.135, "stal", 0.006),
    u.pudlo(a0 + 0.04, a1 - 0.04, przod - 0.02, przod, blat - 0.15, blat - 0.135, "akcenty"),
    u.pudlo(a0 + 0.005, a1 - 0.005, przod, przod + 0.02, 0.02, 0.165, "stal", 0.004),
    u.pudlo(srodek - 0.06, srodek + 0.06, przod - 0.015, przod, 0.12, 0.135, "akcenty", 0.004),
  ];
  for (const i of [0, 1, 2, 3, 4]) {
    const a = a0 + 0.07 + (i * (a1 - a0 - 0.14)) / 4;
    czesci.push(u.pudlo(a - 0.016, a + 0.016, przod - 0.022, przod, blat - 0.068, blat - 0.036, "akcenty", 0.01));
  }
  // Cztery palniki i dwa żeliwne ruszty, każdy nad parą palników.
  const [g0, g1] = [przod + 0.07, tyl - 0.05];
  for (const [a, g, r] of [
    [a0 + 0.15, g0 + 0.13, 0.05],
    [a1 - 0.15, g0 + 0.11, 0.04],
    [a0 + 0.15, g1 - 0.12, 0.04],
    [a1 - 0.15, g1 - 0.13, 0.055],
  ] as const) {
    czesci.push(u.pudlo(a - r, a + r, g - r, g + r, wierzch - 0.004, wierzch + 0.012, "akcenty", 0.01), u.pudlo(a - r * 0.6, a + r * 0.6, g - r * 0.6, g + r * 0.6, wierzch + 0.012, wierzch + 0.02, "zeliwo", 0.008));
  }
  const ruszt = 0.012;
  for (const [b0, b1] of [
    [a0 + 0.02, srodek - 0.005],
    [srodek + 0.005, a1 - 0.02],
  ] as const) {
    const y = [wierzch + 0.02, wierzch + 0.035] as const;
    czesci.push(
      u.pudlo(b0, b0 + ruszt, g0 - 0.03, g1, ...y, "akcenty"),
      u.pudlo(b1 - ruszt, b1, g0 - 0.03, g1, ...y, "akcenty"),
      u.pudlo(b0, b1, g0 - 0.03, g0 - 0.03 + ruszt, ...y, "akcenty"),
      u.pudlo(b0, b1, g1 - ruszt, g1, ...y, "akcenty"),
      u.pudlo(b0, b1, (g0 + g1) / 2 - ruszt / 2, (g0 + g1) / 2 + ruszt / 2, ...y, "akcenty"),
      u.pudlo((b0 + b1) / 2 - ruszt / 2, (b0 + b1) / 2 + ruszt / 2, g0 - 0.03, g1, ...y, "akcenty"),
    );
  }
  return czesci;
}

/** Obrys ciągu w rzucie bryły. */
function obrys(u: Uklad, a0: number, a1: number, D: number) {
  const c = u.pudlo(a0, a1, 0, D, 0, 0, "blat");
  return [
    [c.od[0], c.od[2]],
    [c.do[0], c.od[2]],
    [c.do[0], c.do[2]],
    [c.od[0], c.do[2]],
  ] as [number, number][];
}

/** Szafki górne do sufitu z listwą wieńczącą i listwą LED pod spodem oraz okładzina z dębu nad blatem. */
function gorne(u: Uklad, k: Kuchnia, g: NonNullable<CiagKuchenny["gorne"]>, D: number, sufit: number, swiatla: Punkt3[]): CzescWnetrza[] {
  const { spod, glebokosc } = k.gorne;
  const lico = D - glebokosc;
  const gora = sufit - LISTWA.wysokosc;
  const czesci: CzescWnetrza[] = [];
  const [g0, g1] = [u.naA(g.od), u.naA(g.do)];

  // Okładzina: pod szafkami do ich spodu, w przerwach do `okladzinaDo`, a w reszcie ciągu też do spodu szafek.
  const odcinki: [number, number, number][] = [];
  // Przed szafkami górnymi ciągu jest narożnik pod szafkami sąsiedniego ciągu, którego okładzina zajmuje róg.
  if (u.a0 < g0 - 1e-6) odcinki.push([u.a0 + OKLADZINA, g0, spod]);
  let a = g0;
  for (const m of g.moduly) {
    odcinki.push([a, a + m.szerokosc, m.rodzaj === "przerwa" ? m.okladzinaDo! : spod]);
    a += m.szerokosc;
  }
  if (u.a1 > g1 + 1e-6) odcinki.push([g1, u.a1, spod]);
  for (const [b0, b1, do_] of odcinki) czesci.push(u.pudlo(b0, b1, D - OKLADZINA, D, k.blat.wierzch, do_, "blat"));

  a = g0;
  for (const m of g.moduly) {
    const [m0, m1] = [a, a + m.szerokosc];
    a = m1;
    if (m.rodzaj === "przerwa") continue;
    const s = SZCZELINA / 2;
    const galkaY = spod + 0.07;
    czesci.push(u.pudlo(m0, m1, lico - LISTWA.wysuniecie, D, gora, sufit, "frontyKuchni", 0.003));
    switch (m.rodzaj) {
      case "drzwi":
      case "okap":
        czesci.push(u.pudlo(m0, m1, lico + FRONT.grubosc, D, spod, gora, "frontyKuchni"), ...drzwi(u, m0, m1, spod + s, gora - s, lico, galkaY));
        if (m.rodzaj === "okap") czesci.push(u.pudlo(m0 + 0.02, m1 - 0.02, lico + 0.01, D - 0.03, spod - 0.025, spod, "plyta", 0.003));
        break;
      case "przeszklona": {
        // Korpus otwarty od przodu z dwiema półkami, za szybą ze szprosami.
        const [wn0, wn1] = [lico + FRONT.grubosc, D - 0.012];
        const bok = 0.018;
        czesci.push(
          u.pudlo(m0, m1, wn1, D, spod, gora, "frontyKuchni"),
          u.pudlo(m0, m0 + bok, wn0, wn1, spod, gora, "frontyKuchni"),
          u.pudlo(m1 - bok, m1, wn0, wn1, spod, gora, "frontyKuchni"),
          u.pudlo(m0 + bok, m1 - bok, wn0, wn1, spod, spod + bok, "frontyKuchni"),
          u.pudlo(m0 + bok, m1 - bok, wn0, wn1, gora - bok, gora, "frontyKuchni"),
          ...[1, 2].map((i) => {
            const y = spod + ((gora - spod) * i) / 3;
            return u.pudlo(m0 + bok, m1 - bok, wn0 + 0.02, wn1, y - 0.009, y + 0.009, "frontyKuchni");
          }),
          ...szklo(u, m0 + s, m1 - s, spod + s, gora - s, lico, galkaY),
        );
        break;
      }
    }
    // Listwa LED pod przednią krawędzią szafki; pod okapem świeci jego panel, więc tam jej nie ma.
    if (m.rodzaj !== "okap") czesci.push(u.pudlo(m0 + 0.02, m1 - 0.02, lico + 0.03, lico + 0.05, spod - 0.008, spod, "led"));
  }
  // Listwy jednego ciągu świecą razem jak jedna lampa przed szafkami, pośrodku ich zakresu; tuż przy okładzinie
  // światło żarówki byłoby za jasne.
  swiatla.push(u.punkt((g0 + g1) / 2, lico - 0.25, spod - 0.2));
  return czesci;
}

/** Drzwi przeszklone: ramka frontu, szyba i szprosy dzielące ją na sześć pól. */
function szklo(u: Uklad, a0: number, a1: number, y0: number, y1: number, lico: number, galkaY: number): CzescWnetrza[] {
  const r = Math.min(FRONT.ramka, (a1 - a0) / 4);
  const g = (od: number, d: number): [number, number] => [lico + od, lico + d];
  const szpros = 0.018;
  const [srodekA, y13, y23] = [(a0 + a1) / 2, y0 + (y1 - y0) / 3, y0 + (2 * (y1 - y0)) / 3];
  return [
    u.pudlo(a0, a0 + r, ...g(0, FRONT.grubosc), y0, y1, "frontyKuchni", 0.002),
    u.pudlo(a1 - r, a1, ...g(0, FRONT.grubosc), y0, y1, "frontyKuchni", 0.002),
    u.pudlo(a0 + r, a1 - r, ...g(0, FRONT.grubosc), y0, y0 + r, "frontyKuchni", 0.002),
    u.pudlo(a0 + r, a1 - r, ...g(0, FRONT.grubosc), y1 - r, y1, "frontyKuchni", 0.002),
    u.pudlo(a0 + r - 0.006, a1 - r + 0.006, ...g(0.01, 0.014), y0 + r - 0.006, y1 - r + 0.006, "szyby"),
    u.pudlo(srodekA - szpros / 2, srodekA + szpros / 2, ...g(0.003, 0.01), y0 + r, y1 - r, "frontyKuchni", 0.001),
    ...[y13, y23].map((y) => u.pudlo(a0 + r, a1 - r, ...g(0.003, 0.01), y - szpros / 2, y + szpros / 2, "frontyKuchni", 0.001)),
    ...uchwytFrontu(u, { rodzaj: "galka", a: a1 - 0.035, y: galkaY }, lico, 1),
  ];
}

/** Słupek do sufitu: cokół, korpus, fronty między podziałami z pionowymi uchwytami i listwa wieńcząca. */
function slupek(p: Parametry, k: Kuchnia, s: Slupek, sufit: number): MebelParteru {
  const u = uklad(p, s.od, s.do, s.przod);
  const D = u.glebokosc;
  const gora = sufit - LISTWA.wysokosc;
  const czesci: CzescWnetrza[] = [
    u.pudlo(u.a0, u.a1, COFNIECIE_COKOLU, D - 0.02, 0, k.cokol, "blat"),
    u.pudlo(u.a0, u.a1, FRONT.grubosc, D, k.cokol, gora, "frontyKuchni"),
    u.pudlo(u.a0, u.a1, -LISTWA.wysuniecie, D, gora, sufit, "frontyKuchni", 0.003),
  ];
  const granice = [k.cokol, ...s.podzialy, gora];
  const z = SZCZELINA / 2;
  for (const [i, dol] of granice.slice(0, -1).entries()) {
    const gorna = granice[i + 1]!;
    const najwyzszy = i === granice.length - 2;
    const uchwyt: Uchwyt = najwyzszy
      ? { rodzaj: "galka", a: u.a1 - 0.045, y: dol + 0.07 }
      : { rodzaj: "pionowy", a: u.a1 - 0.045, y: i === 0 ? gorna - 0.2 : dol + 0.25, dlugosc: 0.3 };
    czesci.push(...front(u, u.a0 + z, u.a1 - z, dol + z, gorna - z, 0, 1, uchwyt));
  }
  return { nazwa: s.nazwa, obrys: obrys(u, u.a0, u.a1, D), czesci };
}

/** Kuchnia z parametrów parteru; szafki górne i słupki sięgają sufitu na wysokości `sufit` nad podłogą. */
export function kuchnia(p: Parametry, sufit: number): KuchniaParteru {
  const k = p.parter.kuchnia;
  const rury: Rura[] = [];
  const swiatla: Punkt3[] = [];
  if (k.gorne.spod >= sufit - LISTWA.wysokosc || k.slupki.some((s) => s.podzialy.at(-1)! >= sufit - LISTWA.wysokosc)) {
    throw new Error("Szafki górne albo słupki kuchni nie mieszczą się pod stropem.");
  }
  const meble = [...k.ciagi.map((c) => ciag(p, k, c, sufit, rury, swiatla)), ...k.slupki.map((s) => slupek(p, k, s, sufit))];
  const [X, Z] = [p.obrys.dlugosc / 2, p.obrys.szerokosc / 2];
  const { od, do: d } = k.posadzka;
  const posadzka: Posadzka = {
    nazwa: "kuchnia",
    czesci: [{ od: [zaokraglij(od[0] - X), 0.01, zaokraglij(od[1] - Z)], do: [zaokraglij(d[0] - X), 0.014, zaokraglij(d[1] - Z)], element: "posadzkaKuchni" }],
  };
  return { meble, posadzka, rury, swiatla };
}
