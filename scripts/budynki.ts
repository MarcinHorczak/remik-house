/**
 * Sąsiednie budynki Okolicy z danych GUGiK: modele LOD2 (CityGML 2.0) i obrysy budynków z BDOT10k.
 */
import type { Budynek, PunktBudynku } from "../src/budynki.ts";
import { odlegloscOdLamanej, wWielokacie, type Punkt2180 } from "../src/okolica.ts";
import type { ObrazRgb } from "./png.ts";
import type { Nmpt } from "./wykrywanieDrzew.ts";

/** Pierścienie wielokątów z fragmentu GML: punkty `gml:pos` albo `gml:posList`, bez powtórzonego punktu zamykającego. */
function pierscienie(gml: string, wymiar: 2 | 3): number[][][] {
  const wynik: number[][][] = [];
  for (const [, pierscien] of gml.matchAll(/<gml:LinearRing>([\s\S]*?)<\/gml:LinearRing>/g)) {
    const liczby = [...pierscien!.matchAll(/<gml:pos(?:List)?[^>]*>([^<]*)</g)].flatMap(([, t]) => t!.trim().split(/\s+/).map(Number));
    const punkty: number[][] = [];
    for (let i = 0; i + wymiar <= liczby.length; i += wymiar) punkty.push(liczby.slice(i, i + wymiar));
    const [pierwszy, ostatni] = [punkty[0], punkty.at(-1)];
    if (punkty.length > 1 && pierwszy!.every((x, k) => x === ostatni![k])) punkty.pop();
    if (punkty.length >= 3) wynik.push(punkty);
  }
  return wynik;
}

/** Budynki z pliku CityGML LOD2: obrys i grunt z GroundSurface, ściany z WallSurface, dachy z RoofSurface. */
export function budynkiLod2(gml: string): Budynek[] {
  const budynki: Budynek[] = [];
  for (const [, tresc] of gml.matchAll(/<bldg:Building\b[^>]*>([\s\S]*?)<\/bldg:Building>/g)) {
    const powierzchnie = (rodzaj: string) =>
      [...tresc!.matchAll(new RegExp(`<bldg:${rodzaj}\\b[^>]*>([\\s\\S]*?)</bldg:${rodzaj}>`, "g"))].flatMap(([, s]) =>
        pierscienie(s!, 3),
      ) as PunktBudynku[][];
    const grunty = powierzchnie("GroundSurface");
    if (grunty.length === 0) continue;
    const obrys = grunty.reduce((a, b) => (pole(b) > pole(a) ? b : a));
    budynki.push({
      zrodlo: "lod2",
      grunt: Math.min(...grunty.flat().map(([, , h]) => h)),
      obrys: obrys.map(([e, n]): Punkt2180 => [e, n]),
      sciany: powierzchnie("WallSurface"),
      dachy: powierzchnie("RoofSurface"),
    });
  }
  return budynki;
}

/** Pole wielokąta w rzucie poziomym, w m². */
function pole(punkty: number[][]): number {
  let suma = 0;
  for (let i = 0, j = punkty.length - 1; i < punkty.length; j = i++) suma += punkty[j]![0]! * punkty[i]![1]! - punkty[i]![0]! * punkty[j]![1]!;
  return Math.abs(suma) / 2;
}

/** Budynek z BDOT10k: obrys (zewnętrzny pierścień) i liczba kondygnacji nadziemnych, gdy jest podana. */
export interface ObrysBdot {
  obrys: Punkt2180[];
  kondygnacje: number | undefined;
}

/** Budynki z warstwy OT_BUBD_A BDOT10k, bez budynków zniszczonych. */
export function obrysyBdot(xml: string): ObrysBdot[] {
  const budynki: ObrysBdot[] = [];
  for (const [, tresc] of xml.matchAll(/<ot:OT_BUBD_A\b[^>]*>([\s\S]*?)<\/ot:OT_BUBD_A>/g)) {
    if (/<ot:kategoriaIstnienia>\s*zniszczony\s*</.test(tresc!)) continue;
    const zewnetrzny = tresc!.match(/<gml:exterior>([\s\S]*?)<\/gml:exterior>/)?.[1];
    const [obrys] = zewnetrzny ? pierscienie(zewnetrzny, 2) : [];
    if (!obrys) continue;
    const kondygnacje = tresc!.match(/<ot:liczbaKondygnacji>\s*(\d+)\s*</)?.[1];
    budynki.push({ obrys: obrys as Punkt2180[], kondygnacje: kondygnacje ? Number(kondygnacje) : undefined });
  }
  return budynki;
}

/** Część obrysu z BDOT10k pokryta budynkami LOD2, powyżej której obrys uznaje się za ten sam budynek. */
const POKRYCIE_LOD2 = 0.5;
/** Najniższa bryła z obrysu, w metrach nad gruntem: budynek parterowy, którego nie widać w NMPT. */
const MIN_WYSOKOSC = 3;
/** Pas przy krawędzi obrysu pomijany przy wysokości z NMPT, bo miesza się w nim ściana z gruntem, w metrach. */
const PAS_KRAWEDZI = 0.5;
/** Wysokość kondygnacji i dachu nad ostatnią z nich, w metrach: górna granica bryły, gdy nad budynkiem są drzewa. */
const KONDYGNACJA = 3;
const DACH = 4;
/** Liczba kondygnacji przyjmowana, gdy BDOT10k jej nie podaje. */
const DOMYSLNE_KONDYGNACJE = 2;
/** Percentyl NMPT we wnętrzu obrysu, który wyznacza płaski dach bryły: między okapem a kalenicą. */
const PERCENTYL_DACHU = 0.75;

/**
 * Bryły z obrysów BDOT10k dla budynków, których nie ma w LOD2: ściany od najniższego punktu terenu na obrysie
 * i płaski dach na wysokości z NMPT, nie wyżej niż pozwala liczba kondygnacji (korony drzew nad budynkiem).
 */
export function budynkiZObrysow(
  obrysy: ObrysBdot[],
  lod2: Budynek[],
  nmpt: Nmpt,
  nmt: (e: number, n: number) => number,
): Budynek[] {
  const budynki: Budynek[] = [];
  for (const { obrys, kondygnacje = DOMYSLNE_KONDYGNACJE } of obrysy) {
    const probki = punktyWObrysie(obrys, nmpt);
    const pokryte = probki.filter((p) => lod2.some((b) => wWielokacie(p, b.obrys))).length;
    if (probki.length > 0 && pokryte / probki.length > POKRYCIE_LOD2) continue;

    const grunt = Math.min(...obrys.map(([e, n]) => nmt(e, n)));
    const wnetrze = probki.filter((p) => odlegloscOdKrawedzi(p, obrys) >= PAS_KRAWEDZI);
    const nad = (wnetrze.length > 0 ? wnetrze : probki).map(([e, n]) => wysokoscNmpt(nmpt, e, n)).sort((a, b) => a - b);
    const dach = nad.length > 0 ? nad[Math.min(nad.length - 1, Math.floor(nad.length * PERCENTYL_DACHU))]! : grunt;
    const gora = Math.min(Math.max(dach, grunt + MIN_WYSOKOSC), grunt + kondygnacje * KONDYGNACJA + DACH);

    const sciany = obrys.map(([e, n], i): PunktBudynku[] => {
      const [e1, n1] = obrys[(i + 1) % obrys.length]!;
      return [
        [e, n, grunt],
        [e1, n1, grunt],
        [e1, n1, gora],
        [e, n, gora],
      ];
    });
    budynki.push({ zrodlo: "bdot", grunt, obrys, sciany, dachy: [obrys.map(([e, n]): PunktBudynku => [e, n, gora])] });
  }
  return budynki;
}

/** Środki komórek NMPT wewnątrz obrysu. */
function punktyWObrysie(obrys: Punkt2180[], { zachod, polnoc, krok, kolumny, wiersze }: Nmpt): Punkt2180[] {
  const e = obrys.map(([x]) => x);
  const n = obrys.map(([, y]) => y);
  const punkty: Punkt2180[] = [];
  const [k0, k1] = [Math.max(0, Math.floor((Math.min(...e) - zachod) / krok)), Math.min(kolumny - 1, Math.floor((Math.max(...e) - zachod) / krok))];
  const [w0, w1] = [Math.max(0, Math.floor((polnoc - Math.max(...n)) / krok)), Math.min(wiersze - 1, Math.floor((polnoc - Math.min(...n)) / krok))];
  for (let w = w0; w <= w1; w++) {
    for (let k = k0; k <= k1; k++) {
      const punkt: Punkt2180 = [zachod + (k + 0.5) * krok, polnoc - (w + 0.5) * krok];
      if (wWielokacie(punkt, obrys)) punkty.push(punkt);
    }
  }
  return punkty;
}

/** Odległość punktu od najbliższej krawędzi wielokąta, także od środka. */
function odlegloscOdKrawedzi(punkt: Punkt2180, obrys: Punkt2180[]): number {
  return odlegloscOdLamanej(punkt, [...obrys, obrys[0]!]);
}

function wysokoscNmpt({ zachod, polnoc, krok, kolumny, wysokosci }: Nmpt, e: number, n: number): number {
  return wysokosci[Math.floor((polnoc - n) / krok) * kolumny + Math.floor((e - zachod) / krok)]!;
}

/** Pas przy krawędzi obrysu pomijany przy kolorze dachu (okap, rynna, cień ściany, przesunięcie ortofotomapy), w metrach. */
const PAS_KOLORU = 0.75;
/** Część pikseli dachu, która nie może być zielenią, żeby zieleń uznać za korony drzew nad dachem, a nie za kolor dachu. */
const MIN_BEZ_ZIELENI = 0.3;
/** Piksel jest zielenią (korona, trawa), gdy kanał zielony przewyższa oba pozostałe o tyle. */
const PRZEWAGA_ZIELENI = 10;

/**
 * Kolor dachu (#rrggbb) z ortofotomapy pokrywającej `zasieg`: mediana kanałów z jaśniejszej połowy pikseli wnętrza obrysu,
 * czyli z połaci w słońcu. Korony drzew nad dachem są pomijane, o ile obok nich widać dach.
 * Bez pikseli we wnętrzu obrysu zwraca `undefined`.
 */
export function kolorDachu(
  obrys: Punkt2180[],
  orto: ObrazRgb,
  { zachod, poludnie, wschod, polnoc }: { zachod: number; poludnie: number; wschod: number; polnoc: number },
): string | undefined {
  const [naMetrX, naMetrY] = [orto.szerokosc / (wschod - zachod), orto.wysokosc / (polnoc - poludnie)];
  const e = obrys.map(([x]) => x);
  const n = obrys.map(([, y]) => y);
  const piksele: [number, number, number][] = [];
  const [k0, k1] = [Math.max(0, Math.floor((Math.min(...e) - zachod) * naMetrX)), Math.min(orto.szerokosc - 1, Math.floor((Math.max(...e) - zachod) * naMetrX))];
  const [w0, w1] = [Math.max(0, Math.floor((polnoc - Math.max(...n)) * naMetrY)), Math.min(orto.wysokosc - 1, Math.floor((polnoc - Math.min(...n)) * naMetrY))];
  for (let w = w0; w <= w1; w++) {
    for (let k = k0; k <= k1; k++) {
      const punkt: Punkt2180 = [zachod + (k + 0.5) / naMetrX, polnoc - (w + 0.5) / naMetrY];
      if (!wWielokacie(punkt, obrys) || odlegloscOdKrawedzi(punkt, obrys) < PAS_KOLORU) continue;
      const i = (w * orto.szerokosc + k) * 3;
      piksele.push([orto.piksele[i]!, orto.piksele[i + 1]!, orto.piksele[i + 2]!]);
    }
  }
  if (piksele.length === 0) return undefined;

  const bezZieleni = piksele.filter(([r, g, b]) => !(g > r + PRZEWAGA_ZIELENI && g > b + PRZEWAGA_ZIELENI));
  const dach = bezZieleni.length >= piksele.length * MIN_BEZ_ZIELENI ? bezZieleni : piksele;
  const jasne = dach.sort((a, b) => b[0] + b[1] + b[2] - (a[0] + a[1] + a[2])).slice(0, Math.ceil(dach.length / 2));
  const mediana = (c: number) => jasne.map((p) => p[c]!).sort((a, b) => a - b)[jasne.length >> 1]!;
  return `#${[0, 1, 2].map((c) => mediana(c).toString(16).padStart(2, "0")).join("")}`;
}
