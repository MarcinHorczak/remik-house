import type { Bryla } from "./bryla";
import { srodekKomorki, wWielokacie, wysokoscTerenu, type Okolica, type Punkt2180 } from "./okolica";
import type { Parametry } from "./parametry";
import type { PunktRzutu, Taras } from "./tarasy";

/** Obrys domu albo tarasu w PL-1992. */
export interface ObrysNaDzialce {
  nazwa: "dom" | Taras["nazwa"];
  punkty: Punkt2180[];
}

export interface Posadowienie {
  /** Przelicza punkt z układu lokalnego domu (x na wschód Rzutu, z na południe Rzutu, środek obrysu w 0) na PL-1992. */
  doSwiata(punkt: PunktRzutu): Punkt2180;
  /** Przelicza punkt z PL-1992 do układu lokalnego domu, w którym rysowany jest cały Model. */
  zeSwiata(punkt: Punkt2180): PunktRzutu;
  /** Obrysy domu i tarasów na Działce. */
  obrysy: ObrysNaDzialce[];
  /** ±0,00 parteru w m n.p.m.: średnia wysokość terenu z NMT pod obrysem domu + `parter.nadTerenem`. */
  poziomZero: number;
  /** Wyrównany teren pod domem i tarasami, w m n.p.m. */
  poziomTerenu: number;
  /** Teren Okolicy z wyrównaniem pod domem i tarasami, w siatce jak `Okolica.wysokosci`. */
  teren: Float32Array;
}

/** Odstęp punktów, w których uśrednia się teren pod obrysem domu, w metrach. */
const KROK_SREDNIEJ = 0.25;

/** Ustawia dom z tarasami na Działce według `p.posadowienie`; rzuca błąd, gdy dom z tarasami wychodzi poza Działkę. */
export function posadowienie(p: Parametry, b: Bryla, o: Okolica): Posadowienie {
  const { wschod, polnoc, obrot } = p.posadowienie;
  const [sin, cos] = [Math.sin((obrot * Math.PI) / 180), Math.cos((obrot * Math.PI) / 180)];
  // Oś x domu wskazuje azymut `obrot`, a oś z (południe Rzutu) azymut `obrot` + 90°.
  const doSwiata = ([x, z]: PunktRzutu): Punkt2180 => [wschod + x * sin + z * cos, polnoc + x * cos - z * sin];
  const zeSwiata = ([e, n]: Punkt2180): PunktRzutu => {
    const [de, dn] = [e - wschod, n - polnoc];
    return [de * sin + dn * cos, de * cos - dn * sin];
  };

  const [dx, dz] = [p.obrys.dlugosc / 2, p.obrys.szerokosc / 2];
  const dom: PunktRzutu[] = [
    [-dx, -dz],
    [dx, -dz],
    [dx, dz],
    [-dx, dz],
  ];
  const obrysy: ObrysNaDzialce[] = [
    { nazwa: "dom", punkty: dom.map(doSwiata) },
    ...b.tarasy.map((t) => ({ nazwa: t.nazwa, punkty: t.obrys.map(doSwiata) })),
  ];

  for (const { nazwa, punkty } of obrysy) {
    if (!punkty.every((punkt) => wWielokacie(punkt, o.granica))) {
      const co = nazwa === "dom" ? "Dom" : `Taras ${nazwa}`;
      throw new Error(`${co} wychodzi poza Działkę; zmień parametry posadowienie.wschod, posadowienie.polnoc albo posadowienie.obrot`);
    }
  }

  // Średnia z NMT w równo rozłożonych punktach obrysu domu.
  const wysokosci: number[] = [];
  for (let x = -dx + KROK_SREDNIEJ / 2; x < dx; x += KROK_SREDNIEJ) {
    for (let z = -dz + KROK_SREDNIEJ / 2; z < dz; z += KROK_SREDNIEJ) wysokosci.push(wysokoscTerenu(o, doSwiata([x, z])));
  }
  const poziomZero = wysokosci.reduce((s, h) => s + h, 0) / wysokosci.length + p.parter.nadTerenem;
  const poziomTerenu = poziomZero + b.teren;

  // Wyrównuje się też teren pod schodkami tarasów, które wystają poza podesty.
  const schodki = b.tarasy.flatMap((t) =>
    t.stopnie.map(({ od, do: d }): ObrysNaDzialce => ({
      nazwa: t.nazwa,
      punkty: ([[od[0], od[2]], [d[0], od[2]], [d[0], d[2]], [od[0], d[2]]] as PunktRzutu[]).map(doSwiata),
    })),
  );
  const teren = wyrownaj(o, [...obrysy, ...schodki], poziomTerenu, p.posadowienie.wyrownanie);

  return { doSwiata, zeSwiata, obrysy, poziomZero, poziomTerenu, teren };
}

/**
 * Teren w odległości do `margines` od obrysów jest na poziomie `poziom`, dalej przez `skarpa` m przechodzi
 * liniowo w teren z NMT, a jeszcze dalej zostaje bez zmian.
 */
function wyrownaj(
  o: Okolica,
  obrysy: ObrysNaDzialce[],
  poziom: number,
  { margines, skarpa }: Parametry["posadowienie"]["wyrownanie"],
): Float32Array {
  const teren = o.wysokosci.slice();
  const zasieg = margines + skarpa;
  const wszystkie = obrysy.flatMap((obrys) => obrys.punkty);
  const e = wszystkie.map(([x]) => x);
  const n = wszystkie.map(([, y]) => y);
  const kolumna = (x: number) => Math.floor((x - o.zasieg.zachod) / o.krok);
  const wiersz = (y: number) => Math.floor((o.zasieg.polnoc - y) / o.krok);
  for (let w = Math.max(0, wiersz(Math.max(...n) + zasieg)); w <= Math.min(o.wiersze - 1, wiersz(Math.min(...n) - zasieg)); w++) {
    for (let k = Math.max(0, kolumna(Math.min(...e) - zasieg)); k <= Math.min(o.kolumny - 1, kolumna(Math.max(...e) + zasieg)); k++) {
      const punkt = srodekKomorki(o, w, k);
      const odleglosc = Math.min(...obrysy.map((obrys) => odlegloscOdWielokata(punkt, obrys.punkty)));
      if (odleglosc >= zasieg) continue;
      const t = Math.max(0, (odleglosc - margines) / skarpa);
      const i = w * o.kolumny + k;
      teren[i] = poziom + (teren[i]! - poziom) * t;
    }
  }
  return teren;
}

/** Odległość punktu od wielokąta: 0 wewnątrz, poza nim odległość od najbliższej krawędzi. */
function odlegloscOdWielokata(punkt: Punkt2180, wielokat: Punkt2180[]): number {
  if (wWielokacie(punkt, wielokat)) return 0;
  const [px, py] = punkt;
  let min = Infinity;
  for (let i = 0, j = wielokat.length - 1; i < wielokat.length; j = i++) {
    const [ax, ay] = wielokat[j]!;
    const [bx, by] = wielokat[i]!;
    const [vx, vy] = [bx - ax, by - ay];
    const t = Math.min(1, Math.max(0, ((px - ax) * vx + (py - ay) * vy) / (vx * vx + vy * vy)));
    min = Math.min(min, Math.hypot(px - ax - t * vx, py - ay - t * vy));
  }
  return min;
}
