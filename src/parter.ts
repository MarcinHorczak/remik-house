import type { Bryla, Prostopadloscian, Punkt3, PunktSciany, Rura, ScianaBryly } from "./bryla";
import { kuchnia } from "./kuchnia";
import { czesciMebla, ruryMebla } from "./meble";
import type {
  DrzwiWewnetrzne,
  ElementDomu,
  Mebel,
  Parametry,
  Pomieszczenie,
  PunktRzutuParteru,
  Sciana,
  ScianaDzialowa,
  Skrzydlo,
  StronaSwiata,
} from "./parametry";
import type { SkrzydloDrzwi } from "./drzwi";
import type { Przeszkoda } from "./spacer";
import type { PunktRzutu } from "./tarasy";

/** Część bryły mebla albo innego elementu wnętrza z materiałem elementu domu i promieniem zaokrąglenia krawędzi. */
export interface CzescWnetrza extends Prostopadloscian {
  element: ElementDomu;
  zaokraglenie?: number;
}

/** Posadzka pomieszczenia inna niż deska, np. płytki, leżąca na podłodze. */
export interface Posadzka {
  nazwa: string;
  czesci: CzescWnetrza[];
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

/** Ściany działowe z drzwiami i meble jednej kondygnacji, w układzie lokalnym bryły. */
export interface Wnetrze {
  /** Ściany działowe jako płyty z otworami drzwi, do rysowania tak jak ściany zewnętrzne. */
  scianyDzialowe: ScianaBryly[];
  /** Ościeżnice drzwi i tunele Przejść w ścianach działowych. */
  oscieznice: Prostopadloscian[];
  /** Skrzydła drzwi w ścianach działowych, które otwiera się w Spacerze. */
  drzwi: SkrzydloDrzwi[];
  /** Ściany w rzucie z zakresem wysokości, bez przejść i skrzydeł drzwi: przez nie nie przechodzi się w Spacerze. */
  scianyWRzucie: Przeszkoda[];
  meble: MebelParteru[];
  /** Płytki w pomieszczeniach, które mają je zamiast deski. */
  posadzki: Posadzka[];
}

/** Kondygnacja, na której stoją ściany działowe i meble. */
export interface Kondygnacja {
  /** Podłoga nad ±0,00. */
  poziom: number;
  /** Wysokość w świetle nad podłogą w punkcie rzutu o współrzędnej z (np. pod skosem zależy od odległości od kalenicy). */
  wysokosc(z: number): number;
  /** Co jest nad kondygnacją, w komunikatach: „stropem”, „skosem”. */
  sufit: string;
}

/** Wnętrza parteru i schodek przed wejściem, w układzie lokalnym bryły (x na wschód, z na południe, y w górę od ±0,00). */
export interface Parter extends Wnetrze {
  /** Skrzydła drzwi wewnętrznych i przejść w ścianach zewnętrznych, także przesuwne drzwi tarasowe. */
  drzwi: SkrzydloDrzwi[];
  podloga: Prostopadloscian;
  /** Strop nad parterem: spód na wysokości parteru w świetle, z otworem nad schodami. */
  strop: Prostopadloscian[];
  /** Stopnie od najniższego; ostatnie podniesienie prowadzi z najwyższego na podłogę poddasza. */
  schody: StopienSchodow[];
  /** Podest przed wejściem na wysokości ±0,00 i stopnie od najwyższego, każdy od terenu w górę. */
  przedWejsciem: Prostopadloscian[];
  /** Czarne baterie zlewów w kuchni. */
  rury: Rura[];
  /** Miejsca, z których listwy LED pod szafkami górnymi kuchni świecą po zmroku. */
  swiatla: Punkt3[];
}

const EPS = 1e-6;
const zaokraglij = (x: number) => Math.round(x * 1e4) / 1e4;
const GRUBOSC_SKRZYDLA = 0.04;
const SZEROKOSC_OSCIEZNICY = 0.05;
/** Tunel w Przejściu: grubość okładziny otworu oraz szerokość i grubość płaskich opasek na licach ściany. */
const GRUBOSC_TUNELU = 0.02;
const SZEROKOSC_OPASKI = 0.07;
const GRUBOSC_OPASKI = 0.015;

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

/**
 * Skrzydło w zakresie [a, b] pasa: zamknięte leży w otworze przy licu ściany po stronie `otwieraDo`, a otwiera się
 * o 90° na zawiasie przy końcu `zawias`, w stronę `otwieraDo`.
 */
function skrzydlo(
  nazwa: string,
  element: ElementDomu,
  pas: PasSciany,
  [a, b]: [number, number],
  s: Skrzydlo,
  poziom: number,
  wysokosc: number,
): SkrzydloDrzwi {
  const [c0, c1] = pas.poprzek;
  const naZewnatrz = ZNAK[s.otwieraDo];
  const [w0, w1] = naZewnatrz > 0 ? [c1 - GRUBOSC_SKRZYDLA, c1] : [c0, c0 + GRUBOSC_SKRZYDLA];
  const [h, hw] = [ZNAK[s.zawias] < 0 ? a : b, naZewnatrz > 0 ? c1 : c0];
  const [y0, y1] = [poziom, poziom + wysokosc];
  const naRzut = (u: number, w: number): PunktRzutu => (pas.os === "x" ? [u, w] : [w, u]);
  // Skrzydło zamknięte biegnie od zawiasu wzdłuż ściany, a otwarte w poprzek niej; kąt obrotu to ±90°.
  const [zamkniete, otwarte] = [naRzut(ZNAK[s.zawias] < 0 ? 1 : -1, 0), naRzut(0, naZewnatrz)];
  // Obrót o +90° wokół osi y (jak w three.js) przenosi kierunek (x, z) na (z, −x).
  const kat = zamkniete[1] === otwarte[0] && -zamkniete[0] === otwarte[1] ? Math.PI / 2 : -Math.PI / 2;
  return {
    nazwa,
    element,
    zamkniete: pas.os === "x" ? bryla3(a, y0, w0, b, y1, w1) : bryla3(w0, y0, a, w1, y1, b),
    ruch: { rodzaj: "obrot", zawias: naRzut(zaokraglij(h), zaokraglij(hw)), kat },
  };
}

/** Odległość tafli drzwi przesuwnych od lica zewnętrznego ściany i jej grubość. */
const TAFLA = { odLica: 0.19, grubosc: 0.04 };

/**
 * Tafla drzwi przesuwnych w przejściu [p0, p1] otworu [u0, u1] ściany zewnętrznej: zamknięta zakrywa przejście,
 * a otwarta stoi za dłuższą częścią stałą otworu, od wnętrza.
 */
function przesuwne(nazwa: string, pas: PasSciany, licoZewnetrzne: number, doWnetrza: 1 | -1, [u0, u1]: [number, number], [p0, p1]: [number, number], wysokosc: number): SkrzydloDrzwi {
  const w = licoZewnetrzne + doWnetrza * TAFLA.odLica;
  const [w0, w1] = [w - TAFLA.grubosc / 2, w + TAFLA.grubosc / 2];
  const przesuniecie = (u1 - p1 >= p0 - u0 ? 1 : -1) * (p1 - p0);
  return {
    nazwa,
    element: "szyby",
    zamkniete: pas.os === "x" ? bryla3(p0, 0, w0, p1, wysokosc, w1) : bryla3(w0, 0, p0, w1, wysokosc, p1),
    ruch: { rodzaj: "przesuw", przesuniecie: pas.os === "x" ? [zaokraglij(przesuniecie), 0] : [0, zaokraglij(przesuniecie)] },
  };
}

/** Obrys prostopadłościanu w rzucie, np. skrzydła drzwi jako przeszkody w Spacerze. */
export const wRzucie = ({ od, do: d }: Prostopadloscian): PunktRzutu[] => prostokat(od[0], od[2], d[0], d[2]);

/** Punkt Rzutu (u od lica ściany zachodniej, v od lica północnej) w rzucie bryły. */
const naRzutDomu = (p: Parametry) => ([u, v]: PunktRzutuParteru): PunktRzutu => [u - p.obrys.dlugosc / 2, v - p.obrys.szerokosc / 2];
const wewnatrzDomu = (p: Parametry) => ([x, z]: PunktRzutu) =>
  Math.abs(x) <= p.obrys.dlugosc / 2 - p.sciany.grubosc + EPS && Math.abs(z) <= p.obrys.szerokosc / 2 - p.sciany.grubosc + EPS;

/**
 * Parter z parametrów: ściany działowe z drzwiami, przejścia przez ściany zewnętrzne, podłoga, strop, schody,
 * meble i schodek przed wejściem. Rzuca błąd z nazwą elementu, który nie mieści się w domu.
 */
export function parter(p: Parametry, b: Bryla): Parter {
  const [L, W, t] = [p.obrys.dlugosc, p.obrys.szerokosc, p.sciany.grubosc];
  const wysokosc = p.parter.wysokoscWSwietle;
  const teren = -p.parter.nadTerenem;

  // Ściany zewnętrzne: przejścia z otworów, ze skrzydłami albo przesuwnymi taflami.
  const scianyWRzucie: Przeszkoda[] = [];
  const drzwi: SkrzydloDrzwi[] = [];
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
    // Lico zewnętrzne: na północy i zachodzie przy mniejszej współrzędnej pasa.
    const doWnetrza = sciana === "polnocna" || sciana === "zachodnia" ? 1 : -1;
    const licoZewnetrzne = doWnetrza > 0 ? pas.poprzek[0] : pas.poprzek[1];
    for (const o of przejscia) {
      const s = o.przejscie!.skrzydlo;
      const zakres = zakresPrzejscia(sciana, ...o.przejscie!.zakres);
      if (s) drzwi.push(skrzydlo(o.nazwa, o.rodzaj === "przeszklenie" ? "szyby" : "stolarka", pas, zakres, s, 0, o.prostokat.do[1]));
      else drzwi.push(przesuwne(o.nazwa, pas, licoZewnetrzne, doWnetrza, zakresPrzejscia(sciana, o.prostokat.od[0], o.prostokat.do[0]), zakres, o.prostokat.do[1]));
    }
  }

  const w = wnetrze(p, p.parter, { poziom: 0, wysokosc: () => wysokosc, sufit: "stropem" });
  const k = kuchnia(p, wysokosc);
  for (const m of k.meble) {
    if (!m.obrys.every(wewnatrzDomu(p))) throw new Error(`Kuchnia: „${m.nazwa}” wychodzi poza wnętrze domu.`);
    const [dol, gora] = [Math.min(...m.czesci.map((c) => c.od[1])), Math.max(...m.czesci.map((c) => c.do[1]))];
    scianyWRzucie.push({ obrys: m.obrys, dol, gora });
  }
  return {
    scianyDzialowe: w.scianyDzialowe,
    oscieznice: w.oscieznice,
    drzwi: [...drzwi, ...w.drzwi],
    scianyWRzucie: [...scianyWRzucie, ...w.scianyWRzucie],
    podloga: bryla3(-L / 2 + t, 0, -W / 2 + t, L / 2 - t, 0.01, W / 2 - t),
    strop: wokolSchodow(p, wysokosc, wysokosc + p.strop.grubosc),
    schody: schody(p, naRzutDomu(p), wewnatrzDomu(p)),
    meble: [...w.meble, ...k.meble],
    posadzki: [...w.posadzki, k.posadzka],
    przedWejsciem: przedWejsciem(p, b, teren),
    rury: [...k.rury, ...ruryDymowe(p, b)],
    swiatla: k.swiatla,
  };
}

/**
 * Rury z mebli parteru do komina (rura dymowa Pieca kuchennego, zobacz rejestr mebli). Rzuca błąd, gdy rura nie
 * trafia w komin.
 */
function ruryDymowe(p: Parametry, b: Bryla): Rura[] {
  const naRzut = naRzutDomu(p);
  return p.parter.meble.flatMap((m) => {
    const [x0, z0] = naRzut(m.od);
    const [x1, z1] = naRzut(m.do);
    return ruryMebla(m, x0, z0, x1, z1, b.komin);
  });
}

/** Otwór nad schodami z parametru parter.schody w rzucie: [x0, z0, x1, z1]. */
export function otworSchodow(p: Parametry): [number, number, number, number] {
  const [x0, z0] = naRzutDomu(p)(p.parter.schody.od);
  const [x1, z1] = naRzutDomu(p)(p.parter.schody.do);
  return [x0, z0, x1, z1];
}

/** Płyta przez całe wnętrze domu od `y0` do `y1`, z otworem nad schodami: trzy prostopadłościany. */
export function wokolSchodow(p: Parametry, y0: number, y1: number): Prostopadloscian[] {
  const [X, Z] = [p.obrys.dlugosc / 2 - p.sciany.grubosc, p.obrys.szerokosc / 2 - p.sciany.grubosc];
  const [x0, z0, x1] = otworSchodow(p);
  return [bryla3(-X, y0, -Z, x0, y1, Z), bryla3(x1, y0, -Z, X, y1, Z), bryla3(x0, y0, -Z, x1, y1, z0)];
}

/**
 * Ściany działowe z drzwiami i meble kondygnacji `k`. Ściana sięga od podłogi do sufitu (pod skosem jej góra biegnie
 * wzdłuż skosu). Rzuca błąd z nazwą elementu, który nie mieści się w domu albo pod sufitem.
 */
export function wnetrze(
  p: Parametry,
  {
    pomieszczenia,
    scianyDzialowe: sciany,
    drzwi: wszystkieDrzwi,
    meble: mebleKondygnacji,
  }: { pomieszczenia: Pomieszczenie[]; scianyDzialowe: ScianaDzialowa[]; drzwi: DrzwiWewnetrzne[]; meble: Mebel[] },
  k: Kondygnacja,
): Wnetrze {
  const [L, W] = [p.obrys.dlugosc, p.obrys.szerokosc];
  const naRzut = naRzutDomu(p);
  const wewnatrz = wewnatrzDomu(p);
  /** Najmniejsza wysokość w świetle w pasie rzutu od z0 do z1 (sufit jest płaski albo najwyżej w kalenicy). */
  const wysokoscW = (z0: number, z1: number) => Math.min(k.wysokosc(z0), k.wysokosc(z1));

  const scianyDzialowe: ScianaBryly[] = [];
  const oscieznice: Prostopadloscian[] = [];
  const skrzydla: SkrzydloDrzwi[] = [];
  const scianyWRzucie: Przeszkoda[] = [];
  for (const sd of sciany) {
    const [a, c] = [naRzut(sd.od), naRzut(sd.do)];
    if (!wewnatrz(a) || !wewnatrz(c)) {
      throw new Error(`Ściana działowa „${sd.nazwa}” wychodzi poza wnętrze domu.`);
    }
    const os = a[1] === c[1] ? "x" : "z";
    const [i, j] = os === "x" ? [0, 1] : [1, 0];
    const [od, d] = [Math.min(a[i]!, c[i]!), Math.max(a[i]!, c[i]!)];
    const srodek = a[j]!;
    const pas: PasSciany = { os, od, do: d, poprzek: [srodek - sd.grubosc / 2, srodek + sd.grubosc / 2] };
    const [c0, c1] = pas.poprzek;
    /** Wysokość ściany w świetle w zakresie [u0, u1] wzdłuż niej. */
    const wysokoscSciany = (u0: number, u1: number) => (os === "x" ? wysokoscW(c0, c1) : wysokoscW(u0, u1));
    const drzwi = wszystkieDrzwi
      .filter((dr) => dr.sciana === sd.nazwa)
      .map((dr) => {
        const s = dr.srodek - (os === "x" ? L / 2 : W / 2);
        const zakres: [number, number] = [zaokraglij(s - dr.szerokosc / 2), zaokraglij(s + dr.szerokosc / 2)];
        if (zakres[0] < od - EPS || zakres[1] > d + EPS) throw new Error(`Drzwi „${dr.nazwa}” wychodzą poza ścianę „${sd.nazwa}”.`);
        if (dr.wysokosc > wysokoscSciany(...zakres) + EPS) throw new Error(`Drzwi „${dr.nazwa}” nie mieszczą się pod ${k.sufit}.`);
        return { ...dr, zakres };
      });
    for (const [n, x] of drzwi.entries()) {
      for (const y of drzwi.slice(n + 1)) {
        if (x.zakres[0] < y.zakres[1] - EPS && y.zakres[0] < x.zakres[1] - EPS) {
          throw new Error(`Drzwi „${x.nazwa}” i „${y.nazwa}” w ścianie „${sd.nazwa}” zachodzą na siebie.`);
        }
      }
    }
    const najwyzej = os === "x" ? wysokoscSciany(od, d) : Math.max(k.wysokosc(od), k.wysokosc(d), od < 0 && d > 0 ? k.wysokosc(0) : 0);
    for (const obrys of odcinki(pas, drzwi.map((dr) => dr.zakres))) {
      scianyWRzucie.push({ obrys, dol: k.poziom, gora: zaokraglij(k.poziom + najwyzej) });
    }

    // Płyta w układzie (u, v, w): u wzdłuż ściany od `od`, w = u × v (dla u wzdłuż x to +z, wzdłuż z to −x).
    // Góra ściany biegnie pod sufitem; w poprzek kalenicy załamuje się w niej.
    const gora: PunktSciany[] =
      os === "x"
        ? [
            [d - od, wysokoscSciany(od, d)],
            [0, wysokoscSciany(od, d)],
          ]
        : [[d - od, k.wysokosc(d)], ...(od < 0 && d > 0 ? [[-od, k.wysokosc(0)] as PunktSciany] : []), [0, k.wysokosc(od)]];
    scianyDzialowe.push({
      obrys: ([[0, 0], [d - od, 0], ...gora] as PunktSciany[]).map(([u, v]) => [zaokraglij(u), zaokraglij(v)] as PunktSciany),
      otwory: drzwi.map((dr) => ({
        od: [zaokraglij(dr.zakres[0] - od), 0],
        do: [zaokraglij(dr.zakres[1] - od), dr.wysokosc],
      })),
      grubosc: sd.grubosc,
      poczatek: os === "x" ? [od, k.poziom, zaokraglij(c0)] : [zaokraglij(c1), k.poziom, od],
      kierunek: os === "x" ? [1, 0] : [0, 1],
      licoZewnetrzne: 0,
    });

    for (const dr of drzwi) {
      const [u0, u1] = dr.zakres;
      const h = dr.wysokosc;
      const s = SZEROKOSC_OSCIEZNICY;
      /** Deski obróbki otworu jako [u0, u1, y0, y1, w0, w1] w układzie ściany (u wzdłuż niej, w w poprzek). */
      const deski: [number, number, number, number, number, number][] = [];
      if (dr.obrobka === "tunel") {
        const [t, o, g] = [GRUBOSC_TUNELU, SZEROKOSC_OPASKI, GRUBOSC_OPASKI];
        deski.push([u0, u0 + t, 0, h, c0, c1], [u1 - t, u1, 0, h, c0, c1], [u0 + t, u1 - t, h - t, h, c0, c1]);
        for (const [w0, w1] of [[c0 - g, c0], [c1, c1 + g]] as const) {
          deski.push([u0 - o, u0, 0, h + o, w0, w1], [u1, u1 + o, 0, h + o, w0, w1], [u0, u1, h, h + o, w0, w1]);
        }
      } else {
        const [w0, w1] = [c0 - 0.015, c1 + 0.015];
        deski.push([u0, u0 + s, 0, h, w0, w1], [u1 - s, u1, 0, h, w0, w1], [u0, u1, h - s, h, w0, w1]);
      }
      for (const [a0, a1, y0, y1, w0, w1] of deski) {
        const [g0, g1] = [k.poziom + y0, k.poziom + y1];
        oscieznice.push(os === "x" ? bryla3(a0, g0, w0, a1, g1, w1) : bryla3(w0, g0, a0, w1, g1, a1));
      }
      if (dr.skrzydlo) skrzydla.push(skrzydlo(dr.nazwa, "meble", pas, [u0 + s, u1 - s], dr.skrzydlo, k.poziom, dr.wysokosc - s));
    }
  }

  const meble = mebleKondygnacji.map((m): MebelParteru => {
    const [x0, z0] = naRzut(m.od);
    const [x1, z1] = naRzut(m.do);
    if (!wewnatrz([x0, z0]) || !wewnatrz([x1, z1])) throw new Error(`Mebel „${m.nazwa}” wychodzi poza wnętrze domu.`);
    const czesci = czesciMebla(m, x0, z0, x1, z1);
    for (const c of czesci) {
      if (c.do[1] > wysokoscW(c.od[2], c.do[2]) + EPS) throw new Error(`Mebel „${m.nazwa}” nie mieści się pod ${k.sufit}.`);
      c.od[1] = zaokraglij(c.od[1] + k.poziom);
      c.do[1] = zaokraglij(c.do[1] + k.poziom);
    }
    return { nazwa: m.nazwa, obrys: prostokat(x0, z0, x1, z1), czesci };
  });
  for (const m of meble) {
    scianyWRzucie.push({ obrys: m.obrys, dol: Math.min(...m.czesci.map((c) => c.od[1])), gora: Math.max(...m.czesci.map((c) => c.do[1])) });
  }
  // Płytki leżą na desce podłogi (1 cm), cienką warstwą w prostokątach pomieszczenia.
  const posadzki = pomieszczenia
    .filter((pom) => pom.posadzka === "plytki")
    .map((pom): Posadzka => ({
      nazwa: pom.nazwa,
      czesci: pom.prostokaty.map(({ od, do: d }) => {
        const [x0, z0] = naRzut(od);
        const [x1, z1] = naRzut(d);
        return { ...bryla3(x0, k.poziom + 0.01, z0, x1, k.poziom + 0.014, z1), element: "plytki" };
      }),
    }));

  return { scianyDzialowe, oscieznice, drzwi: skrzydla, scianyWRzucie, meble, posadzki };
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
    wierzch: zaokraglij((i + 1) * podniesienie),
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
