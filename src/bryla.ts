import type { Otwor, Parametry, RodzajOtworu, Sciana } from "./parametry";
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

export interface Bryla {
  /** Szczyty biegną przez całą szerokość domu, ściany podłużne między nimi. */
  sciany: Record<Sciana, ScianaBryly>;
  otwory: OtworBryly[];
  polacie: [Polac, Polac];
  /** Deski pod okapami: poziome wzdłuż ścian podłużnych, pochyłe pod wysięgiem dachu przy szczytach. */
  podbitki: Pryzma[];
  oknaDachowe: OknoDachoweBryly[];
  /** Trzon komina od ±0,00 (kominek na parterze) ponad dach. */
  komin: Prostopadloscian;
  /** Belki ozdobnych wiązarów w obu szczytach. */
  wiazary: Belka[];
  kalenica: { os: "x"; /** Wierzch kalenicy nad ±0,00. */ wysokosc: number };
  /** Wyrównany teren pod domem i tarasami, względem ±0,00. */
  teren: number;
  tarasy: Taras[];
}

const zaokraglij = (x: number) => Math.round(x * 1e4) / 1e4;
const EPS = 1e-6;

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

  const otwory = p.otwory.map((o): OtworBryly => {
    const s = sciany[o.sciana];
    const prostokat: Prostokat = {
      od: [zaokraglij(o.srodek - o.szerokosc / 2), zaokraglij(o.parapet)],
      do: [zaokraglij(o.srodek + o.szerokosc / 2), zaokraglij(o.parapet + o.wysokosc)],
    };
    sprawdzMiejsce(o, prostokat, s, o.sciana === "wschodnia" || o.sciana === "zachodnia" ? spodDachuWSzczycie : () => wierzchSciany);
    s.otwory.push(prostokat);

    const u = o.srodek;
    const w = s.licoZewnetrzne;
    const [kx, kz] = s.kierunek;
    // Oś w = u × v = (−kz, 0, kx).
    return {
      nazwa: o.nazwa,
      rodzaj: o.rodzaj,
      sciana: o.sciana,
      prostokat,
      srodek: [
        zaokraglij(s.poczatek[0] + u * kx - w * kz),
        zaokraglij(o.parapet + o.wysokosc / 2),
        zaokraglij(s.poczatek[2] + u * kz + w * kx),
      ],
    };
  });
  sprawdzZachodzenie(p.otwory);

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
    podbitki,
    oknaDachowe,
    komin,
    wiazary,
    kalenica: { os: "x", wysokosc: szczyt + gruboscWPionie },
    teren: -p.parter.nadTerenem,
    // Spód krokwi wiązara, który stoi najniżej przy szczycie; dalej niż koniec krokwi wiązara jest już tylko okap.
    tarasy: tarasy(p, (z) => osKrokwi(Math.min(Math.abs(z), koniecKrokwi)) - b / 2 / cos),
  };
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
