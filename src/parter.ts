import type { Bryla, Prostopadloscian, ScianaBryly } from "./bryla";
import type { ElementDomu, Mebel, Parametry, PunktRzutuParteru, Sciana, Skrzydlo, StronaSwiata } from "./parametry";
import type { PunktRzutu } from "./tarasy";

/** Część bryły mebla albo innego elementu wnętrza z materiałem elementu domu. */
export interface CzescWnetrza extends Prostopadloscian {
  element: ElementDomu;
}

export interface MebelParteru {
  nazwa: string;
  /** Obrys mebla w rzucie: w niego nie wchodzi się w Spacerze. */
  obrys: PunktRzutu[];
  czesci: CzescWnetrza[];
}

/** Stopień schodów: obrys w rzucie (prostokąt albo trójkąt stopnia zabiegowego) i wierzch od ±0,00. */
export interface StopienSchodow {
  obrys: PunktRzutu[];
  wierzch: number;
}

/** Wnętrza parteru i schodek przed wejściem, w układzie lokalnym bryły (x na wschód, z na południe, y w górę od ±0,00). */
export interface Parter {
  /** Ściany działowe jako płyty z otworami drzwi, do rysowania tak jak ściany zewnętrzne. */
  scianyDzialowe: ScianaBryly[];
  /** Ościeżnice drzwi w ścianach działowych. */
  oscieznice: Prostopadloscian[];
  /** Otwarte skrzydła drzwi wewnętrznych i przejść w ścianach zewnętrznych. */
  skrzydla: CzescWnetrza[];
  /** Ściany zewnętrzne i działowe w rzucie, bez przejść i drzwi: przez nie nie przechodzi się w Spacerze. */
  scianyWRzucie: PunktRzutu[][];
  podloga: Prostopadloscian;
  /** Strop nad parterem: spód na wysokości parteru w świetle. */
  strop: Prostopadloscian;
  /** Stopnie od najniższego; ostatnie, które sięgałyby ponad strop, kończą się na nim. */
  schody: StopienSchodow[];
  meble: MebelParteru[];
  /** Podest przed wejściem na wysokości ±0,00 i stopnie od najwyższego, każdy od terenu w górę. */
  przedWejsciem: Prostopadloscian[];
}

const EPS = 1e-6;
const zaokraglij = (x: number) => Math.round(x * 1e4) / 1e4;
const GRUBOSC_SKRZYDLA = 0.04;
const SZEROKOSC_OSCIEZNICY = 0.05;

const prostokat = (x0: number, z0: number, x1: number, z1: number): PunktRzutu[] => [
  [zaokraglij(x0), zaokraglij(z0)],
  [zaokraglij(x1), zaokraglij(z0)],
  [zaokraglij(x1), zaokraglij(z1)],
  [zaokraglij(x0), zaokraglij(z1)],
];
const bryla3 = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Prostopadloscian => ({
  od: [zaokraglij(x0), zaokraglij(y0), zaokraglij(z0)],
  do: [zaokraglij(x1), zaokraglij(y1), zaokraglij(z1)],
});

/**
 * Pas ściany w rzucie: biegnie wzdłuż osi `os` od `od` do `do`, a w poprzek zajmuje `poprzek`.
 * Otwory (np. drzwi) to zakresy wzdłuż osi.
 */
interface PasSciany {
  os: "x" | "z";
  od: number;
  do: number;
  poprzek: [number, number];
}

/** Prostokąty pasa ściany w rzucie bez zakresów `przerwy`. */
function odcinki(pas: PasSciany, przerwy: [number, number][]): PunktRzutu[][] {
  const wynik: PunktRzutu[][] = [];
  let poczatek = pas.od;
  for (const [a, b] of [...przerwy].sort(([a], [b]) => a - b)) {
    if (a > poczatek + EPS) wynik.push(prostokatPasa(pas, poczatek, a));
    poczatek = Math.max(poczatek, b);
  }
  if (pas.do > poczatek + EPS) wynik.push(prostokatPasa(pas, poczatek, pas.do));
  return wynik;
}

function prostokatPasa({ os, poprzek: [c0, c1] }: PasSciany, a: number, b: number): PunktRzutu[] {
  return os === "x" ? prostokat(a, c0, b, c1) : prostokat(c0, a, c1, b);
}

/** Kierunek strony świata w rzucie: północ to −z, wschód to +x. */
const ZNAK: Record<StronaSwiata, 1 | -1> = { polnoc: -1, poludnie: 1, wschod: 1, zachod: -1 };

/** Skrzydło otwarte o 90°: przy zawiasie na końcu zakresu [a, b], prostopadle do pasa, po stronie `otwieraDo`. */
function skrzydlo(pas: PasSciany, [a, b]: [number, number], s: Skrzydlo, wysokosc: number): Prostopadloscian {
  const h = ZNAK[s.zawias] < 0 ? a : b;
  const [u0, u1] = ZNAK[s.zawias] < 0 ? [h, h + GRUBOSC_SKRZYDLA] : [h - GRUBOSC_SKRZYDLA, h];
  const szerokosc = b - a;
  const [c0, c1] = pas.poprzek;
  const [w0, w1] = ZNAK[s.otwieraDo] > 0 ? [c1, c1 + szerokosc] : [c0 - szerokosc, c0];
  return pas.os === "x" ? bryla3(u0, 0, w0, u1, wysokosc, w1) : bryla3(w0, 0, u0, w1, wysokosc, u1);
}

/** Obrys prostopadłościanu w rzucie, np. skrzydła drzwi jako przeszkody w Spacerze. */
export const wRzucie = ({ od, do: d }: Prostopadloscian): PunktRzutu[] => prostokat(od[0], od[2], d[0], d[2]);

/**
 * Parter z parametrów: ściany działowe z drzwiami, przejścia przez ściany zewnętrzne, podłoga, strop, schody,
 * meble i schodek przed wejściem. Rzuca błąd z nazwą elementu, który nie mieści się w domu.
 */
export function parter(p: Parametry, b: Bryla): Parter {
  const [L, W, t] = [p.obrys.dlugosc, p.obrys.szerokosc, p.sciany.grubosc];
  const wysokosc = p.parter.wysokoscWSwietle;
  const teren = -p.parter.nadTerenem;
  /** Punkt Rzutu (u od lica ściany zachodniej, v od lica północnej) w rzucie bryły. */
  const naRzut = ([u, v]: PunktRzutuParteru): PunktRzutu => [u - L / 2, v - W / 2];
  const wewnatrz = ([x, z]: PunktRzutu) => Math.abs(x) <= L / 2 - t + EPS && Math.abs(z) <= W / 2 - t + EPS;

  // Ściany zewnętrzne: przejścia z otworów, ze skrzydłami.
  const scianyWRzucie: PunktRzutu[][] = [];
  const skrzydla: Parter["skrzydla"] = [];
  const pasZewnetrzny: Record<Sciana, PasSciany> = {
    polnocna: { os: "x", od: -L / 2, do: L / 2, poprzek: [-W / 2, -W / 2 + t] },
    poludniowa: { os: "x", od: -L / 2, do: L / 2, poprzek: [W / 2 - t, W / 2] },
    zachodnia: { os: "z", od: -W / 2, do: W / 2, poprzek: [-L / 2, -L / 2 + t] },
    wschodnia: { os: "z", od: -W / 2, do: W / 2, poprzek: [L / 2 - t, L / 2] },
  };
  /** Zakres przejścia wzdłuż pasa ściany zewnętrznej. */
  const zakresPrzejscia = (sciana: Sciana, u0: number, u1: number): [number, number] => {
    const przesuniecie = pasZewnetrzny[sciana].os === "x" ? L / 2 : W / 2;
    return [zaokraglij(u0 - przesuniecie), zaokraglij(u1 - przesuniecie)];
  };
  for (const sciana of Object.keys(pasZewnetrzny) as Sciana[]) {
    const pas = pasZewnetrzny[sciana];
    const przejscia = b.otwory.filter((o) => o.sciana === sciana && o.przejscie);
    scianyWRzucie.push(...odcinki(pas, przejscia.map((o) => zakresPrzejscia(sciana, ...o.przejscie!.zakres))));
    for (const o of przejscia) {
      const s = o.przejscie!.skrzydlo;
      if (s) skrzydla.push({
        ...skrzydlo(pas, zakresPrzejscia(sciana, ...o.przejscie!.zakres), s, o.prostokat.do[1]),
        element: o.rodzaj === "przeszklenie" ? "szyby" : "stolarka",
      });
    }
  }

  // Ściany działowe z drzwiami.
  const scianyDzialowe: ScianaBryly[] = [];
  const oscieznice: Prostopadloscian[] = [];
  for (const sd of p.parter.scianyDzialowe) {
    const [a, c] = [naRzut(sd.od), naRzut(sd.do)];
    if (!wewnatrz(a) || !wewnatrz(c)) {
      throw new Error(`Ściana działowa „${sd.nazwa}” wychodzi poza wnętrze domu.`);
    }
    const os = a[1] === c[1] ? "x" : "z";
    const [i, j] = os === "x" ? [0, 1] : [1, 0];
    const [od, d] = [Math.min(a[i]!, c[i]!), Math.max(a[i]!, c[i]!)];
    const srodek = a[j]!;
    const pas: PasSciany = { os, od, do: d, poprzek: [srodek - sd.grubosc / 2, srodek + sd.grubosc / 2] };
    const drzwi = p.parter.drzwi
      .filter((dr) => dr.sciana === sd.nazwa)
      .map((dr) => {
        const s = dr.srodek - (os === "x" ? L / 2 : W / 2);
        const zakres: [number, number] = [zaokraglij(s - dr.szerokosc / 2), zaokraglij(s + dr.szerokosc / 2)];
        if (zakres[0] < od - EPS || zakres[1] > d + EPS) throw new Error(`Drzwi „${dr.nazwa}” wychodzą poza ścianę „${sd.nazwa}”.`);
        if (dr.wysokosc > wysokosc + EPS) throw new Error(`Drzwi „${dr.nazwa}” są wyższe niż parter w świetle.`);
        return { ...dr, zakres };
      });
    for (const [k, x] of drzwi.entries()) {
      for (const y of drzwi.slice(k + 1)) {
        if (x.zakres[0] < y.zakres[1] - EPS && y.zakres[0] < x.zakres[1] - EPS) {
          throw new Error(`Drzwi „${x.nazwa}” i „${y.nazwa}” w ścianie „${sd.nazwa}” zachodzą na siebie.`);
        }
      }
    }
    scianyWRzucie.push(...odcinki(pas, drzwi.map((dr) => dr.zakres)));

    // Płyta w układzie (u, v, w): u wzdłuż ściany od `od`, w = u × v (dla u wzdłuż x to +z, wzdłuż z to −x).
    const [c0, c1] = pas.poprzek;
    scianyDzialowe.push({
      obrys: [
        [0, 0],
        [zaokraglij(d - od), 0],
        [zaokraglij(d - od), wysokosc],
        [0, wysokosc],
      ],
      otwory: drzwi.map((dr) => ({
        od: [zaokraglij(dr.zakres[0] - od), 0],
        do: [zaokraglij(dr.zakres[1] - od), dr.wysokosc],
      })),
      grubosc: sd.grubosc,
      poczatek: os === "x" ? [od, 0, zaokraglij(c0)] : [zaokraglij(c1), 0, od],
      kierunek: os === "x" ? [1, 0] : [0, 1],
      licoZewnetrzne: 0,
    });

    for (const dr of drzwi) {
      const [u0, u1] = dr.zakres;
      const [w0, w1] = [c0 - 0.015, c1 + 0.015];
      const s = SZEROKOSC_OSCIEZNICY;
      for (const [a0, a1, y0, y1] of [
        [u0, u0 + s, 0, dr.wysokosc],
        [u1 - s, u1, 0, dr.wysokosc],
        [u0, u1, dr.wysokosc - s, dr.wysokosc],
      ] as const) {
        oscieznice.push(os === "x" ? bryla3(a0, y0, w0, a1, y1, w1) : bryla3(w0, y0, a0, w1, y1, a1));
      }
      if (dr.skrzydlo) skrzydla.push({ ...skrzydlo(pas, [u0 + s, u1 - s], dr.skrzydlo, dr.wysokosc - s), element: "meble" });
    }
  }

  const meble = p.parter.meble.map((m): MebelParteru => {
    const [x0, z0] = naRzut(m.od);
    const [x1, z1] = naRzut(m.do);
    if (!wewnatrz([x0, z0]) || !wewnatrz([x1, z1])) throw new Error(`Mebel „${m.nazwa}” wychodzi poza wnętrze domu.`);
    return { nazwa: m.nazwa, obrys: prostokat(x0, z0, x1, z1), czesci: czesciMebla(m, x0, z0, x1, z1) };
  });

  return {
    scianyDzialowe,
    oscieznice,
    skrzydla,
    scianyWRzucie,
    podloga: bryla3(-L / 2 + t, 0, -W / 2 + t, L / 2 - t, 0.01, W / 2 - t),
    strop: bryla3(-L / 2 + t, wysokosc, -W / 2 + t, L / 2 - t, wysokosc + p.strop.grubosc, W / 2 - t),
    schody: schody(p, naRzut, wewnatrz),
    meble,
    przedWejsciem: przedWejsciem(p, b, teren),
  };
}

/** Dwubiegowe schody zabiegowe (zobacz `SchodyParteru`): stopnie od najniższego. */
function schody(
  p: Parametry,
  naRzut: (punkt: PunktRzutuParteru) => PunktRzutu,
  wewnatrz: (punkt: PunktRzutu) => boolean,
): StopienSchodow[] {
  const { od, do: d, stopnieWBiegu: n } = p.parter.schody;
  const [a, c] = naRzut(od);
  const [b, e] = naRzut(d);
  if (!wewnatrz([a, c]) || !wewnatrz([b, e]) || a >= b || c >= e) {
    throw new Error("Parametr parter.schody musi być prostokątem we wnętrzu domu, z `od` na północny zachód od `do`.");
  }
  const polowa = (b - a) / 2;
  const [px, pz] = [a + polowa, e - polowa];
  if (pz <= c + EPS) throw new Error("Schody z parametru parter.schody są za krótkie na stopnie zabiegowe.");
  // Ostatnie podniesienie prowadzi ze stopnia na strop.
  const wysokoscKondygnacji = p.parter.wysokoscWSwietle + p.strop.grubosc;
  const podniesienie = wysokoscKondygnacji / (2 * n + 4 + 1);
  const glebokosc = (pz - c) / n;

  const obrysy: PunktRzutu[][] = [
    ...Array.from({ length: n }, (_, i) => prostokat(px, c + i * glebokosc, b, c + (i + 1) * glebokosc)),
    // Zabiegowe: wokół środka (px, pz) od wschodu przez południe na zachód, co 45°.
    [[px, pz], [b, pz], [b, e]] as PunktRzutu[],
    [[px, pz], [b, e], [px, e]],
    [[px, pz], [px, e], [a, e]],
    [[px, pz], [a, e], [a, pz]],
    ...Array.from({ length: n }, (_, i) => prostokat(a, pz - (i + 1) * glebokosc, px, pz - i * glebokosc)),
  ].map((obrys) => obrys.map(([x, z]) => [zaokraglij(x!), zaokraglij(z!)] as PunktRzutu));
  return obrysy.map((obrys, i) => ({
    obrys,
    wierzch: zaokraglij(Math.min((i + 1) * podniesienie, p.parter.wysokoscWSwietle)),
  }));
}

/** Podest przed otworem `przedWejsciem.otwor` z wierzchem na ±0,00 i stopniami przez całą jego szerokość. */
function przedWejsciem(p: Parametry, b: Bryla, teren: number): Prostopadloscian[] {
  const { otwor: nazwa, szerokosc, glebokosc } = p.parter.przedWejsciem;
  const otwor = b.otwory.find((o) => o.nazwa === nazwa)!;
  if (!otwor.przejscie) throw new Error(`Parametr parter.przedWejsciem.otwor wskazuje otwór „${nazwa}”, przez który nie da się przejść.`);
  const [L, W] = [p.obrys.dlugosc, p.obrys.szerokosc];
  const podniesienia = Math.ceil(p.parter.nadTerenem / p.tarasy.stopnie.maksWysokosc - EPS);
  const podniesienie = p.parter.nadTerenem / podniesienia;
  // Na zewnątrz ściany: o ile metrów od lica w głąb terenu, i od której wysokości.
  const warstwy = Array.from({ length: podniesienia }, (_, i) => ({
    zasieg: glebokosc + i * p.tarasy.stopnie.glebokosc,
    wierzch: i === 0 ? 0 : -i * podniesienie,
  }));
  // Wyśrodkowany na przejściu, wzdłuż ściany.
  const wzdluzX = otwor.sciana === "polnocna" || otwor.sciana === "poludniowa";
  const srodek = (otwor.przejscie.zakres[0] + otwor.przejscie.zakres[1]) / 2 - (wzdluzX ? L / 2 : W / 2);
  const [a, bb] = [srodek - szerokosc / 2, srodek + szerokosc / 2];
  return warstwy.map(({ zasieg, wierzch }) => {
    switch (otwor.sciana) {
      case "polnocna":
        return bryla3(a, teren, -W / 2 - zasieg, bb, wierzch, -W / 2);
      case "poludniowa":
        return bryla3(a, teren, W / 2, bb, wierzch, W / 2 + zasieg);
      case "zachodnia":
        return bryla3(-L / 2 - zasieg, teren, a, -L / 2, wierzch, bb);
      case "wschodnia":
        return bryla3(L / 2, teren, a, L / 2 + zasieg, wierzch, bb);
    }
  });
}

/** Pas przy stronie `strona` prostokąta, głęboki na `glebokosc`. */
function pasPrzy(strona: StronaSwiata, x0: number, z0: number, x1: number, z1: number, glebokosc: number): [number, number, number, number] {
  switch (strona) {
    case "polnoc":
      return [x0, z0, x1, z0 + glebokosc];
    case "poludnie":
      return [x0, z1 - glebokosc, x1, z1];
    case "zachod":
      return [x0, z0, x0 + glebokosc, z1];
    case "wschod":
      return [x1 - glebokosc, z0, x1, z1];
  }
}
const BOKI: Record<StronaSwiata, [StronaSwiata, StronaSwiata]> = {
  polnoc: ["zachod", "wschod"],
  poludnie: ["zachod", "wschod"],
  wschod: ["polnoc", "poludnie"],
  zachod: ["polnoc", "poludnie"],
};
const PRZECIWNA: Record<StronaSwiata, StronaSwiata> = { polnoc: "poludnie", poludnie: "polnoc", wschod: "zachod", zachod: "wschod" };

/** Uproszczona bryła mebla z prostopadłościanów w prostokącie (x0, z0)–(x1, z1) rzutu. */
function czesciMebla(m: Mebel, x0: number, z0: number, x1: number, z1: number): CzescWnetrza[] {
  const czesc = (r: [number, number, number, number], y0: number, y1: number, element: ElementDomu): CzescWnetrza => ({
    ...bryla3(r[0], y0, r[1], r[2], y1, r[3]),
    element,
  });
  const caly: [number, number, number, number] = [x0, z0, x1, z1];
  const wglab = (d: number): [number, number, number, number] => [x0 + d, z0 + d, x1 - d, z1 - d];
  const nogi = (wys: number, przekroj: number, element: ElementDomu) =>
    [
      [x0, z0],
      [x1 - przekroj, z0],
      [x0, z1 - przekroj],
      [x1 - przekroj, z1 - przekroj],
    ].map(([x, z]) => czesc([x!, z!, x! + przekroj, z! + przekroj], 0, wys, element));
  const tyl = m.tyl ?? "polnoc";
  const h = (domyslna: number) => m.wysokosc ?? domyslna;

  switch (m.rodzaj) {
    case "szafa":
      return [czesc(caly, 0, h(2.2), "meble")];
    case "szafka":
      return [czesc(caly, 0, h(0.5), "meble")];
    case "stolik":
      return [czesc(caly, 0, h(0.45), "meble")];
    case "zabudowa":
      return [czesc(caly, 0, h(0.9), "meble")];
    case "lodowka":
      return [czesc(caly, 0, h(2.0), "ceramika")];
    case "kominek":
      return [czesc(caly, 0, h(1.1), "komin")];
    case "piec":
      return [czesc(caly, 0, h(0.85), "komin")];
    case "umywalka":
    case "pralka":
    case "kociol":
      return [czesc(caly, 0, h(0.85), "ceramika")];
    case "lozko":
      return [
        czesc(caly, 0, 0.3, "meble"),
        czesc(wglab(0.03), 0.3, 0.5, "tapicerka"),
        czesc(pasPrzy(tyl, x0, z0, x1, z1, 0.06), 0, h(1.0), "meble"),
      ];
    case "sofa":
    case "fotel":
      return [
        czesc(caly, 0, 0.42, "tapicerka"),
        czesc(pasPrzy(tyl, x0, z0, x1, z1, 0.2), 0.42, h(0.8), "tapicerka"),
        ...BOKI[tyl].map((bok) => czesc(pasPrzy(bok, x0, z0, x1, z1, 0.15), 0.42, 0.6, "tapicerka")),
      ];
    case "stol":
      return [czesc(caly, h(0.76) - 0.04, h(0.76), "meble"), ...nogi(h(0.76) - 0.04, 0.06, "meble")];
    case "krzeslo":
      return [
        czesc(caly, 0.42, 0.46, "meble"),
        ...nogi(0.42, 0.04, "meble"),
        czesc(pasPrzy(tyl, x0, z0, x1, z1, 0.04), 0.46, h(0.9), "meble"),
      ];
    case "hoker": {
      const [sx, sz] = [(x0 + x1) / 2, (z0 + z1) / 2];
      return [czesc(caly, h(0.75) - 0.05, h(0.75), "meble"), czesc([sx - 0.03, sz - 0.03, sx + 0.03, sz + 0.03], 0, h(0.75) - 0.05, "meble")];
    }
    case "prysznic":
      return [czesc(caly, 0, 0.08, "ceramika"), czesc(wglab(0.01), 0.08, h(2.0), "szyby")];
    case "wc": {
      const dlugosc = tyl === "wschod" || tyl === "zachod" ? x1 - x0 : z1 - z0;
      return [
        czesc(pasPrzy(PRZECIWNA[tyl], x0, z0, x1, z1, dlugosc - 0.18), 0, 0.42, "ceramika"),
        czesc(pasPrzy(tyl, x0, z0, x1, z1, 0.18), 0, h(0.85), "ceramika"),
      ];
    }
  }
}
