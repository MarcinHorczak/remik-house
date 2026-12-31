import type { Otwor, Parametry, RodzajOtworu, Sciana, Skrzydlo } from "./parametry";
import { tarasy, type Taras } from "./tarasy";

/** Punkt przekroju poprzecznego: [z, y] w metrach; y = 0 to ±0,00 parteru. */
export type Punkt = [z: number, y: number];
/** Punkt na licu ściany: [u, v]; u wzdłuż ściany od narożnika, v w górę od ±0,00. */
export type PunktSciany = [u: number, v: number];
export type Punkt3 = [x: number, y: number, z: number];

/** Wielokąt przekroju poprzecznego wyciągnięty wzdłuż osi x na długość `dlugosc`, wyśrodkowany w x = `srodekX` (domyślnie 0). */
export interface Pryzma {
  przekroj: Punkt[];
  dlugosc: number;
  srodekX?: number;
}

/** Połać dachu: płyta o grubości `grubosc` leżąca na linii od okapu do osi kalenicy. */
export interface Polac extends Pryzma {
  /** Kąt nachylenia połaci w stopniach. */
  nachylenie: number;
}

export interface Prostokat {
  od: PunktSciany;
  do: PunktSciany;
}

/**
 * Ściana jako płyta: wielokąt `obrys` z otworami w układzie (u, v) lica,
 * wyciągnięty o `grubosc` w kierunku w = u × v.
 * Punkt (u, v, w) leży w świecie w `poczatek` + u·`kierunek` + v·(0, 1, 0) + w·(u × v).
 */
export interface ScianaBryly {
  obrys: PunktSciany[];
  otwory: Prostokat[];
  grubosc: number;
  poczatek: Punkt3;
  /** Kierunek osi u w płaszczyźnie poziomej: [x, z]. */
  kierunek: [x: number, z: number];
  /** Położenie lica zewnętrznego na osi w: 0 albo `grubosc`. */
  licoZewnetrzne: number;
}

export interface OtworBryly {
  nazwa: string;
  rodzaj: RodzajOtworu;
  sciana: Sciana;
  /** Otwór w układzie (u, v) swojej ściany. */
  prostokat: Prostokat;
  /** Środek otworu na licu zewnętrznym ściany, w świecie. */
  srodek: Punkt3;
  /** Przejście w Spacerze: zakres u na ścianie i skrzydło, jeśli przejście zamyka otwarte skrzydło. */
  przejscie?: { zakres: [u0: number, u1: number]; skrzydlo?: Skrzydlo };
}

export interface OknoDachoweBryly {
  nazwa: string;
  /** −1 dla połaci północnej (z < 0), 1 dla południowej. */
  strona: 1 | -1;
  /** Środek okna na wierzchu połaci, w świecie. */
  srodek: Punkt3;
  szerokosc: number;
  /** Wzdłuż spadku połaci. */
  dlugosc: number;
  nachylenie: number;
}

/** Prostopadłościan o krawędziach równoległych do osi, od narożnika `od` (najmniejsze x, y, z) do `do`. */
export interface Prostopadloscian {
  od: Punkt3;
  do: Punkt3;
}

/** Belka o przekroju `przekroj` × `przekroj`, której oś biegnie od `od` do `do`. */
export interface Belka {
  od: Punkt3;
  do: Punkt3;
  przekroj: number;
}

/** Okładzina z deski na licu zewnętrznym ściany `sciana`: wielokąt w układzie (u, v) tej ściany, z otworami. */
export interface Okladzina {
  sciana: Sciana;
  obrys: PunktSciany[];
  otwory: Prostokat[];
  grubosc: number;
}

/** Rura o średnicy `srednica` biegnąca łamaną przez `punkty`. */
export interface Rura {
  punkty: Punkt3[];
  srednica: number;
}

export interface Bryla {
  /** Szczyty biegną przez całą szerokość domu, ściany podłużne między nimi. */
  sciany: Record<Sciana, ScianaBryly>;
  otwory: OtworBryly[];
  polacie: [Polac, Polac];
  /** Połacie w pasach wzdłuż kalenicy, z otworami na okna dachowe, przez które światło wpada na poddasze. */
  polacieZOtworami: Pryzma[];
  /** Pionowa deska na fragmencie ściany południowej i w trójkątach szczytów. */
  okladziny: Okladzina[];
  /** Deski pod okapami: poziome wzdłuż ścian podłużnych, pochyłe pod wysięgiem dachu przy szczytach. */
  podbitki: Pryzma[];
  /** Rynny wzdłuż okapów: najpierw północna, potem południowa. */
  rynny: Rura[];
  /** Rury spustowe od rynny pod okapem do ściany i wzdłuż niej do wyrównanego terenu. */
  rurySpustowe: Rura[];
  oknaDachowe: OknoDachoweBryly[];
  /** Komin od ±0,00 (przy Piecu kuchennym na parterze) ponad dach: obrys do Spaceru i do sprawdzania okien dachowych. */
  komin: Prostopadloscian;
  /**
   * Komin według kondygnacji, do rysowania i Przekroju: otynkowany trzon na parterze (do wierzchu stropu) i na poddaszu
   * (do spodu połaci, przekrój w (z, y) wyciągnięty wzdłuż x), a nad spodem połaci cegła aż do wylotu.
   */
  trzonKomina: { parter: Prostopadloscian; poddasze: Pryzma; nadDachem: Pryzma };
  /** Belki ozdobnych wiązarów w obu szczytach. */
  wiazary: Belka[];
  kalenica: { os: "x"; /** Wierzch kalenicy nad ±0,00. */ wysokosc: number };
  /** Wyrównany teren pod domem i tarasami, względem ±0,00. */
  teren: number;
  tarasy: Taras[];
}

const zaokraglij = (x: number) => Math.round(x * 1e4) / 1e4;
const EPS = 1e-6;

/** Przekrój dachu: spód połaci przechodzi przez zewnętrzną krawędź wierzchu ściany podłużnej. */
export interface GeometriaDachu {
  /** Wierzch ścian podłużnych nad ±0,00 (ścianka kolankowa liczona od wierzchu stropu). */
  wierzchSciany: number;
  /** Spód połaci w kalenicy nad ±0,00. */
  szczyt: number;
  tg: number;
  cos: number;
  /** Spód połaci nad ±0,00 w odległości `z` od kalenicy (w poziomie). */
  spod(z: number): number;
}

export function geometriaDachu(p: Parametry): GeometriaDachu {
  const pol = p.obrys.szerokosc / 2;
  const rad = (p.dach.kat * Math.PI) / 180;
  const tg = Math.tan(rad);
  const wierzchSciany = p.parter.wysokoscWSwietle + p.strop.grubosc + p.scianaKolankowa.wysokosc;
  const szczyt = wierzchSciany + pol * tg;
  return { wierzchSciany, szczyt, tg, cos: Math.cos(rad), spod: (z) => szczyt - Math.abs(z) * tg };
}

/** Prostokąt w rzucie, który pas połaci omija: x wzdłuż kalenicy, z w poziomie od kalenicy (|z|). */
export interface OtworWPolaci {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}

/** Pas połaci: od `x0` do `x1` wzdłuż kalenicy i od `z0` do `z1` od kalenicy. */
export type PasPolaci = OtworWPolaci;

/**
 * Pasy, które pokrywają prostokąt `x0`–`x1` × `z0`–`z1` z pominięciem otworów. Prostokąt dzieli się w x na krawędziach
 * otworów, a każdy kawałek w z między otworami, które go przykrywają (otwory mogą leżeć jeden nad drugim).
 */
export function pasyZOtworami(x0: number, x1: number, z0: number, z1: number, otwory: OtworWPolaci[]): PasPolaci[] {
  const krawedzie = [x0, x1, ...otwory.flatMap((o) => [o.x0, o.x1])].filter((x) => x >= x0 && x <= x1).sort((a, b) => a - b);
  const pasy: PasPolaci[] = [];
  for (const [i, a] of krawedzie.slice(0, -1).entries()) {
    const b = krawedzie[i + 1]!;
    if (b <= a + EPS) continue;
    let z = z0;
    for (const o of otwory.filter((o) => o.x0 <= a + EPS && o.x1 >= b - EPS).sort((p, q) => p.z0 - q.z0)) {
      if (o.z0 > z + EPS) pasy.push({ x0: a, x1: b, z0: z, z1: Math.min(o.z0, z1) });
      z = Math.max(z, o.z1);
    }
    if (z1 > z + EPS) pasy.push({ x0: a, x1: b, z0: z, z1 });
  }
  return pasy;
}

/** Otwory okien dachowych połaci `strona` (−1 północna, 1 południowa) w rzucie, w układzie domu. */
export function otworyOkienDachowych(p: Parametry, strona: 1 | -1): OtworWPolaci[] {
  const { cos } = geometriaDachu(p);
  const pol = p.obrys.szerokosc / 2;
  return p.oknaDachowe
    .filter((o) => (o.polac === "polnocna" ? -1 : 1) === strona)
    .map((o) => {
      const z = pol - o.odSciany;
      const zasieg = (o.dlugosc * cos) / 2;
      return {
        x0: o.srodek - o.szerokosc / 2 - p.obrys.dlugosc / 2,
        x1: o.srodek + o.szerokosc / 2 - p.obrys.dlugosc / 2,
        z0: z - zasieg,
        z1: z + zasieg,
      };
    });
}

/**
 * Pryzma pasa warstwy pod (albo nad) spodem połaci `strona`: od `pas.z0` do `pas.z1` od kalenicy, grubości `wPionie`
 * mierzonej w pionie; `odSpodu` to przesunięcie w pionie spodu warstwy względem linii `spod`.
 */
export function pryzmaPasa(pas: PasPolaci, strona: 1 | -1, spod: (z: number) => number, wPionie: number, odSpodu = 0): Pryzma {
  const y = (z: number) => spod(z) + odSpodu;
  return {
    dlugosc: zaokraglij(pas.x1 - pas.x0),
    srodekX: zaokraglij((pas.x0 + pas.x1) / 2),
    przekroj: [
      [zaokraglij(strona * pas.z0), zaokraglij(y(pas.z0))],
      [zaokraglij(strona * pas.z1), zaokraglij(y(pas.z1))],
      [zaokraglij(strona * pas.z1), zaokraglij(y(pas.z1) + wPionie)],
      [zaokraglij(strona * pas.z0), zaokraglij(y(pas.z0) + wPionie)],
    ],
  };
}

/**
 * Bryła domu w układzie lokalnym: x wzdłuż dłuższej osi (kalenicy) na wschód,
 * z w poprzek na południe, y w górę, środek obrysu w (0, 0, 0).
 */
export function bryla(p: Parametry): Bryla {
  const pol = p.obrys.szerokosc / 2;
  const dlugosc = p.obrys.dlugosc;
  const t = p.sciany.grubosc;
  const tg = Math.tan((p.dach.kat * Math.PI) / 180);

  // Ścianka kolankowa liczona od wierzchu stropu do wierzchu ściany na zewnętrznym licu.
  const wierzchSciany = p.parter.wysokoscWSwietle + p.strop.grubosc + p.scianaKolankowa.wysokosc;
  // Spód połaci przechodzi przez zewnętrzną krawędź wierzchu ściany.
  const szczyt = wierzchSciany + pol * tg;
  // Grubość połaci mierzona prostopadle do niej, przeliczona na pion.
  const gruboscWPionie = p.dach.grubosc / Math.cos((p.dach.kat * Math.PI) / 180);

  /** Spód połaci nad punktem szczytu odległym o u od narożnika północnego. */
  const spodDachuWSzczycie = (u: number) => wierzchSciany + (pol - Math.abs(u - pol)) * tg;

  const podluzna = (poczatek: Punkt3, licoZewnetrzne: number): ScianaBryly => ({
    obrys: [
      [t, 0],
      [dlugosc - t, 0],
      [dlugosc - t, wierzchSciany],
      [t, wierzchSciany],
    ],
    otwory: [],
    grubosc: t,
    poczatek,
    kierunek: [1, 0],
    licoZewnetrzne,
  });
  const szczytowa = (poczatek: Punkt3, licoZewnetrzne: number): ScianaBryly => ({
    obrys: [
      [0, 0],
      [p.obrys.szerokosc, 0],
      [p.obrys.szerokosc, wierzchSciany],
      [pol, szczyt],
      [0, wierzchSciany],
    ],
    otwory: [],
    grubosc: t,
    poczatek,
    kierunek: [0, 1],
    licoZewnetrzne,
  });

  // w = u × v: dla u wzdłuż x to +z, dla u wzdłuż z to −x.
  const sciany: Record<Sciana, ScianaBryly> = {
    polnocna: podluzna([-dlugosc / 2, 0, -pol], 0),
    poludniowa: podluzna([-dlugosc / 2, 0, pol - t], t),
    wschodnia: szczytowa([dlugosc / 2, 0, -pol], 0),
    zachodnia: szczytowa([-dlugosc / 2 + t, 0, -pol], t),
  };

  sprawdzZachodzenie(p.otwory);
  const otwory = p.otwory.map((o): OtworBryly => {
    const s = sciany[o.sciana];
    const prostokat: Prostokat = {
      od: [zaokraglij(o.srodek - o.szerokosc / 2), zaokraglij(o.parapet)],
      do: [zaokraglij(o.srodek + o.szerokosc / 2), zaokraglij(o.parapet + o.wysokosc)],
    };
    sprawdzMiejsce(o, prostokat, s, o.sciana === "wschodnia" || o.sciana === "zachodnia" ? spodDachuWSzczycie : () => wierzchSciany);
    s.otwory.push(prostokat);

    let przejscie: OtworBryly["przejscie"];
    if (o.przejscie) {
      const zakres: [number, number] = [
        zaokraglij(o.przejscie.srodek - o.przejscie.szerokosc / 2),
        zaokraglij(o.przejscie.srodek + o.przejscie.szerokosc / 2),
      ];
      if (zakres[0] < prostokat.od[0] - EPS || zakres[1] > prostokat.do[0] + EPS || o.parapet > EPS) {
        throw new Error(`Przejście otworu „${o.nazwa}” musi leżeć w otworze sięgającym podłogi (${prostokat.od[0]}–${prostokat.do[0]} m).`);
      }
      przejscie = o.przejscie.skrzydlo ? { zakres, skrzydlo: o.przejscie.skrzydlo } : { zakres };
    }

    const u = o.srodek;
    const w = s.licoZewnetrzne;
    const [kx, kz] = s.kierunek;
    // Oś w = u × v = (−kz, 0, kx).
    return {
      nazwa: o.nazwa,
      rodzaj: o.rodzaj,
      sciana: o.sciana,
      prostokat,
      ...(przejscie ? { przejscie } : {}),
      srodek: [
        zaokraglij(s.poczatek[0] + u * kx - w * kz),
        zaokraglij(o.parapet + o.wysokosc / 2),
        zaokraglij(s.poczatek[2] + u * kz + w * kx),
      ],
    };
  });

  const okladziny = okladzinyBryly(p, otwory, wierzchSciany, szczyt);

  const { wzdluzScian: wysiegBok, przySzczytach: wysiegSzczyt, gruboscPodbitki } = p.okap;
  const krawedzOkapu: Punkt = [pol + wysiegBok, wierzchSciany - wysiegBok * tg];
  const dlugoscDachu = dlugosc + 2 * wysiegSzczyt;

  const polac = (strona: 1 | -1): Polac => ({
    dlugosc: dlugoscDachu,
    nachylenie: p.dach.kat,
    przekroj: [
      [strona * krawedzOkapu[0], krawedzOkapu[1]],
      [0, szczyt],
      [0, szczyt + gruboscWPionie],
      [strona * krawedzOkapu[0], krawedzOkapu[1] + gruboscWPionie],
    ],
  });

  const podbitkaPodOkapem = (strona: 1 | -1): Pryzma => ({
    dlugosc: dlugoscDachu,
    przekroj: [
      [strona * pol, krawedzOkapu[1] - gruboscPodbitki],
      [strona * krawedzOkapu[0], krawedzOkapu[1] - gruboscPodbitki],
      [strona * krawedzOkapu[0], krawedzOkapu[1]],
      [strona * pol, krawedzOkapu[1]],
    ],
  });
  // Pod pochyłym wysięgiem dachu przy szczycie: daszek w kształcie odwróconego V tuż pod połaciami.
  const podbitkaPrzySzczycie = (strona: 1 | -1): Pryzma => {
    const wPionie = gruboscPodbitki / Math.cos((p.dach.kat * Math.PI) / 180);
    const [ze, ye] = krawedzOkapu;
    return {
      dlugosc: wysiegSzczyt,
      srodekX: strona * (dlugosc / 2 + wysiegSzczyt / 2),
      przekroj: [
        [-ze, ye - wPionie],
        [0, szczyt - wPionie],
        [ze, ye - wPionie],
        [ze, ye],
        [0, szczyt],
        [-ze, ye],
      ],
    };
  };
  const podbitki = wysiegBok > 0 ? [podbitkaPodOkapem(-1), podbitkaPodOkapem(1)] : [];
  if (wysiegSzczyt > 0) podbitki.push(podbitkaPrzySzczycie(-1), podbitkaPrzySzczycie(1));

  // Rynna wisi przed krawędzią okapu, wierzchem na wysokości spodu połaci przy krawędzi.
  const r = p.rynny.srednica / 2;
  const R = p.rynny.srednicaRury / 2;
  const yRynny = krawedzOkapu[1] - r;
  const zRynny = krawedzOkapu[0] + r;
  const rynny = ([-1, 1] as const).map(
    (strona): Rura => ({
      punkty: [
        [zaokraglij(-dlugoscDachu / 2), zaokraglij(yRynny), zaokraglij(strona * zRynny)],
        [zaokraglij(dlugoscDachu / 2), zaokraglij(yRynny), zaokraglij(strona * zRynny)],
      ],
      srednica: p.rynny.srednica,
    }),
  );
  // Z rynny w dół pod podbitkę, pod kątem 45° do ściany i wzdłuż niej do terenu.
  const zRury = pol + R + 0.03;
  const yKolana = krawedzOkapu[1] - gruboscPodbitki - R - 0.05;
  const rurySpustowe = p.rynny.rurySpustowe.map((rura, i): Rura => {
    const parametr = `rynny.rurySpustowe[${i}]`;
    if (rura.srodek - R < -EPS || rura.srodek + R > dlugosc + EPS) {
      throw new Error(`Parametr ${parametr}.srodek (${rura.srodek} m) umieszcza rurę spustową poza ścianą ${rura.sciana} (0–${dlugosc} m).`);
    }
    const naOtworze = p.otwory.find(
      (o) => o.sciana === rura.sciana && Math.abs(o.srodek - rura.srodek) < o.szerokosc / 2 + R - EPS,
    );
    if (naOtworze) {
      throw new Error(`Parametr ${parametr} umieszcza rurę spustową na otworze „${naOtworze.nazwa}” w ścianie ${rura.sciana}.`);
    }
    const strona = rura.sciana === "polnocna" ? -1 : 1;
    const x = zaokraglij(rura.srodek - dlugosc / 2);
    const punkt = (y: number, z: number): Punkt3 => [x, zaokraglij(y), zaokraglij(strona * z)];
    return {
      punkty: [
        punkt(yRynny, zRynny),
        punkt(yKolana, zRynny),
        punkt(yKolana - (zRynny - zRury), zRury),
        punkt(-p.parter.nadTerenem, zRury),
      ],
      srednica: p.rynny.srednicaRury,
    };
  });

  const cos = Math.cos((p.dach.kat * Math.PI) / 180);
  const oknaDachowe = p.oknaDachowe.map((o): OknoDachoweBryly => {
    const zasieg = (o.dlugosc * cos) / 2;
    if (o.odSciany - zasieg < -EPS || o.odSciany + zasieg > pol + EPS) {
      throw new Error(`Okno dachowe „${o.nazwa}” nie mieści się w połaci ${o.polac} między okapem a kalenicą.`);
    }
    if (o.srodek - o.szerokosc / 2 < -EPS || o.srodek + o.szerokosc / 2 > dlugosc + EPS) {
      throw new Error(`Okno dachowe „${o.nazwa}” wychodzi poza obrys domu wzdłuż kalenicy.`);
    }
    const strona = o.polac === "polnocna" ? -1 : 1;
    return {
      nazwa: o.nazwa,
      strona,
      srodek: [
        zaokraglij(o.srodek - dlugosc / 2),
        zaokraglij(wierzchSciany + o.odSciany * tg + gruboscWPionie),
        zaokraglij(strona * (pol - o.odSciany)),
      ],
      szerokosc: o.szerokosc,
      dlugosc: o.dlugosc,
      nachylenie: p.dach.kat,
    };
  });

  const k = p.komin;
  if (k.odScianyPolnocnej - k.glebokosc / 2 < 0 || k.odScianyPolnocnej + k.glebokosc / 2 > pol - EPS) {
    throw new Error("Komin musi stać w połaci północnej, między licem ściany północnej a kalenicą.");
  }
  if (k.srodek - k.szerokosc / 2 < 0 || k.srodek + k.szerokosc / 2 > dlugosc) {
    throw new Error("Komin musi stać w obrysie domu.");
  }
  const komin: Prostopadloscian = {
    od: [zaokraglij(k.srodek - k.szerokosc / 2 - dlugosc / 2), 0, zaokraglij(k.odScianyPolnocnej - k.glebokosc / 2 - pol)],
    do: [
      zaokraglij(k.srodek + k.szerokosc / 2 - dlugosc / 2),
      zaokraglij(szczyt + gruboscWPionie + k.nadKalenice),
      zaokraglij(k.odScianyPolnocnej + k.glebokosc / 2 - pol),
    ],
  };

  const [kx0, kx1, kz0, kz1] = [komin.od[0], komin.do[0], komin.od[2], komin.do[2]];
  const strop = p.parter.wysokoscWSwietle + p.strop.grubosc;
  const spodPolaci = (z: number) => zaokraglij(szczyt - Math.abs(z) * tg);
  const pryzmaKomina = (przekroj: Punkt[]): Pryzma => ({ przekroj, dlugosc: zaokraglij(kx1 - kx0), srodekX: zaokraglij((kx0 + kx1) / 2) });
  const trzonKomina = {
    parter: { od: komin.od, do: [kx1, strop, kz1] as Punkt3 },
    poddasze: pryzmaKomina([
      [kz0, strop],
      [kz1, strop],
      [kz1, spodPolaci(kz1)],
      [kz0, spodPolaci(kz0)],
    ]),
    nadDachem: pryzmaKomina([
      [kz0, spodPolaci(kz0)],
      [kz1, spodPolaci(kz1)],
      [kz1, komin.do[1]],
      [kz0, komin.do[1]],
    ]),
  };

  sprawdzOknaDachowe(p);

  // Wiązar na końcu wysięgu dachu, tuż pod podbitką: dwie krokwie wzdłuż krawędzi dachu, jętka i słupek pod kalenicą.
  const b = p.wiazar.belka;
  if (wysiegSzczyt < b) {
    throw new Error("Parametr okap.przySzczytach musi być co najmniej taki jak wiazar.belka, żeby wiązar stał przed szczytem.");
  }
  const podPodbitka = (gruboscPodbitki + b / 2) / cos;
  const osKrokwi = (z: number) => szczyt - podPodbitka - Math.abs(z) * tg;
  const koniecKrokwi = krawedzOkapu[0] - b / 2;
  const jetka = szczyt - p.wiazar.jetkaPodKalenica;
  const zJetki = (osKrokwi(0) - jetka) / tg;
  if (zJetki <= 0 || zJetki >= koniecKrokwi) {
    throw new Error("Parametr wiazar.jetkaPodKalenica umieszcza jętkę poza wiązarem.");
  }
  const wiazary = ([-1, 1] as const).flatMap((strona): Belka[] => {
    const x = zaokraglij(strona * (dlugosc / 2 + wysiegSzczyt - b / 2));
    const punkt = (y: number, z: number): Punkt3 => [x, zaokraglij(y), zaokraglij(z)];
    return [
      { od: punkt(osKrokwi(koniecKrokwi), -koniecKrokwi), do: punkt(osKrokwi(0), 0), przekroj: b },
      { od: punkt(osKrokwi(koniecKrokwi), koniecKrokwi), do: punkt(osKrokwi(0), 0), przekroj: b },
      { od: punkt(jetka, -zJetki), do: punkt(jetka, zJetki), przekroj: b },
      { od: punkt(jetka, 0), do: punkt(osKrokwi(0), 0), przekroj: b },
    ];
  });

  return {
    sciany,
    otwory,
    polacie: [polac(-1), polac(1)],
    polacieZOtworami: ([-1, 1] as const).flatMap((strona) =>
      pasyZOtworami(-dlugoscDachu / 2, dlugoscDachu / 2, 0, krawedzOkapu[0], otworyOkienDachowych(p, strona)).map((pas) =>
        pryzmaPasa(pas, strona, geometriaDachu(p).spod, gruboscWPionie),
      ),
    ),
    okladziny,
    podbitki,
    rynny,
    rurySpustowe,
    oknaDachowe,
    komin,
    trzonKomina,
    wiazary,
    kalenica: { os: "x", wysokosc: szczyt + gruboscWPionie },
    teren: -p.parter.nadTerenem,
    // Spód krokwi wiązara, który stoi najniżej przy szczycie; dalej niż koniec krokwi wiązara jest już tylko okap.
    tarasy: tarasy(p, (z) => osKrokwi(Math.min(Math.abs(z), koniecKrokwi)) - b / 2 / cos),
  };
}

/**
 * Okładzina z deski: fragment ściany południowej i trójkąty obu szczytów według `p.okladzina`.
 * Otwory leżące w okładzinie stają się jej otworami, a otwór przecięty jej krawędzią jest błędem parametru.
 */
function okladzinyBryly(
  p: Parametry,
  otwory: OtworBryly[],
  wierzchSciany: number,
  szczyt: number,
): Okladzina[] {
  const { grubosc, poludniowa, szczytZachodniOd } = p.okladzina;
  const t = p.sciany.grubosc;
  if (poludniowa.od >= poludniowa.do || poludniowa.od < t - EPS || poludniowa.do > p.obrys.dlugosc - t + EPS) {
    throw new Error(
      `Parametr okladzina.poludniowa (${poludniowa.od}–${poludniowa.do} m) musi być zakresem w ścianie południowej, ${t}–${zaokraglij(p.obrys.dlugosc - t)} m.`,
    );
  }
  // Na szczycie wschodnim deska zaczyna się tam, gdzie dach tarasu dochodzi do ściany.
  const dachTarasu = p.tarasy.wschodni.dach;
  const szczytWschodniOd = dachTarasu.wysokoscPrzyScianie + dachTarasu.grubosc / Math.cos((dachTarasu.kat * Math.PI) / 180);
  for (const [parametr, od] of [
    ["okladzina.szczytZachodniOd", szczytZachodniOd],
    ["tarasy.wschodni.dach.wysokoscPrzyScianie", szczytWschodniOd],
  ] as const) {
    if (od > wierzchSciany + EPS) {
      throw new Error(
        `Parametr ${parametr} daje początek okładziny szczytu na ${zaokraglij(od)} m, wyżej niż wierzch ściany (${zaokraglij(wierzchSciany)} m).`,
      );
    }
  }

  const otworyW = (sciana: Sciana, parametr: string, od: PunktSciany, d: PunktSciany): Prostokat[] =>
    otwory
      .filter((o) => o.sciana === sciana)
      .filter((o) => {
        const { od: a, do: b } = o.prostokat;
        const rozlaczne = b[0] <= od[0] + EPS || a[0] >= d[0] - EPS || b[1] <= od[1] + EPS || a[1] >= d[1] - EPS;
        if (rozlaczne) return false;
        const wewnatrz = a[0] >= od[0] - EPS && b[0] <= d[0] + EPS && a[1] >= od[1] - EPS && b[1] <= d[1] + EPS;
        if (!wewnatrz) throw new Error(`Parametr ${parametr} przecina krawędzią okładziny otwór „${o.nazwa}” w ścianie ${sciana}.`);
        return true;
      })
      .map((o) => o.prostokat);

  const { od, do: d } = poludniowa;
  const szer = p.obrys.szerokosc;
  const trojkat = (sciana: Sciana, od: number, parametr: string): Okladzina => ({
    sciana,
    obrys: [
      [0, od],
      [szer, od],
      [szer, wierzchSciany],
      [szer / 2, szczyt],
      [0, wierzchSciany],
    ].map(([u, v]) => [zaokraglij(u!), zaokraglij(v!)] as PunktSciany),
    otwory: otworyW(sciana, parametr, [0, od], [szer, szczyt]),
    grubosc,
  });
  return [
    {
      sciana: "poludniowa",
      obrys: [
        [od, 0],
        [d, 0],
        [d, zaokraglij(wierzchSciany)],
        [od, zaokraglij(wierzchSciany)],
      ],
      otwory: otworyW("poludniowa", "okladzina.poludniowa", [od, 0], [d, wierzchSciany]),
      grubosc,
    },
    trojkat("wschodnia", szczytWschodniOd, "tarasy.wschodni.dach.wysokoscPrzyScianie"),
    trojkat("zachodnia", szczytZachodniOd, "okladzina.szczytZachodniOd"),
  ];
}

/** Otwór musi leżeć w części ściany między licami wewnętrznymi sąsiednich ścian i pod dachem. */
function sprawdzMiejsce(o: Otwor, { od, do: d }: Prostokat, s: ScianaBryly, wierzch: (u: number) => number) {
  const u = s.obrys.map(([u]) => u);
  const odU = Math.min(...u) === 0 ? s.grubosc : Math.min(...u);
  const doU = Math.min(...u) === 0 ? Math.max(...u) - s.grubosc : Math.max(...u);
  if (od[0] < odU - EPS || d[0] > doU + EPS) {
    throw new Error(
      `Otwór „${o.nazwa}” wystaje poza ścianę ${o.sciana}: zajmuje ${od[0]}–${d[0]} m, a mieści się w ${zaokraglij(odU)}–${zaokraglij(doU)} m.`,
    );
  }
  const dach = Math.min(wierzch(od[0]), wierzch(d[0]));
  if (d[1] > dach + EPS) {
    throw new Error(`Otwór „${o.nazwa}” sięga ${d[1]} m, a ściana ${o.sciana} kończy się tam na ${zaokraglij(dach)} m.`);
  }
}

function sprawdzZachodzenie(otwory: Otwor[]) {
  for (const [i, a] of otwory.entries()) {
    for (const b of otwory.slice(i + 1)) {
      if (a.sciana !== b.sciana) continue;
      const wPoziomie = Math.abs(a.srodek - b.srodek) < (a.szerokosc + b.szerokosc) / 2 - EPS;
      const wPionie = a.parapet < b.parapet + b.wysokosc - EPS && b.parapet < a.parapet + a.wysokosc - EPS;
      if (wPoziomie && wPionie) {
        throw new Error(`Otwory „${a.nazwa}” i „${b.nazwa}” w ścianie ${a.sciana} zachodzą na siebie.`);
      }
    }
  }
}

/** Okna dachowe w jednej połaci nie mogą zachodzić na siebie ani na komin (w rzucie poziomym). */
function sprawdzOknaDachowe(p: Parametry) {
  const cos = Math.cos((p.dach.kat * Math.PI) / 180);
  const pol = p.obrys.szerokosc / 2;
  // Prostokąty w rzucie: x od narożnika zachodniego, z od lica ściany północnej.
  const wRzucie = p.oknaDachowe.map((o) => {
    const zSrodka = o.polac === "polnocna" ? o.odSciany : 2 * pol - o.odSciany;
    const glebokosc = o.dlugosc * cos;
    return { nazwa: `okno dachowe „${o.nazwa}”`, x: o.srodek, z: zSrodka, sx: o.szerokosc, sz: glebokosc };
  });
  const k = p.komin;
  const elementy = [
    ...wRzucie,
    { nazwa: "komin", x: k.srodek, z: k.odScianyPolnocnej, sx: k.szerokosc, sz: k.glebokosc },
  ];
  for (const [i, a] of elementy.entries()) {
    for (const b of elementy.slice(i + 1)) {
      const wX = Math.abs(a.x - b.x) < (a.sx + b.sx) / 2 - EPS;
      const wZ = Math.abs(a.z - b.z) < (a.sz + b.sz) / 2 - EPS;
      if (wX && wZ) throw new Error(`Na dachu zachodzą na siebie: ${a.nazwa} i ${b.nazwa}.`);
    }
  }
}
