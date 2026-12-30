import type { Bryla, Prostopadloscian, Punkt3 } from "./bryla";
import { odlegloscOdWielokata, wWielokacie } from "./okolica";
import type { Parametry } from "./parametry";
import { parter, type Parter } from "./parter";
import type { PunktRzutu } from "./tarasy";

/** Miejsce stóp w Spacerze: układ lokalny domu, y w metrach od ±0,00 parteru. */
export interface Stopy {
  x: number;
  y: number;
  z: number;
}

/** Wysokość oczu nad podłożem w Spacerze, w metrach. */
export const WYSOKOSC_OCZU = 1.65;
/**
 * Promień oglądającego w rzucie: tyle metrów od ściany się zatrzymuje. Z zapasem na okładzinę i na narożniki bliskiej
 * płaszczyzny kamery, które przy szerokim kącie widzenia telefonu sięgają ok. 0,2 m od oka.
 */
const PROMIEN = 0.3;
/** Najwyższy stopień, na który się wchodzi; wyżej jest już krawędź, np. podestu tarasu 30 cm nad terenem. */
export const NAJWYZSZY_STOPIEN = 0.2;
/** Najniższy strop nad stopami, pod którym się staje: oczy z zapasem na bliską płaszczyznę kamery. */
export const NAJNIZSZY_STROP = WYSOKOSC_OCZU + 0.25;

/** Wielokąt w rzucie z prostokątem, który go obejmuje, żeby szybko pomijać dalekie. */
interface Obrys {
  punkty: PunktRzutu[];
  min: PunktRzutu;
  max: PunktRzutu;
}

/** Powierzchnia, na której się staje, np. podest albo stopień tarasu: obrys w rzucie i wierzch od ±0,00. */
export interface Podest {
  obrys: PunktRzutu[];
  wierzch: number;
}

/** Strop nad głową: obrys w rzucie i spód od ±0,00. */
export interface Strop {
  obrys: PunktRzutu[];
  spod: number;
}

export interface SwiatSpaceru {
  teren(x: number, z: number): number;
  przeszkody: Obrys[];
  podesty: (Obrys & { wierzch: number })[];
  stropy: (Obrys & { spod: number })[];
  obszar?: PunktRzutu[];
}

export interface OpisSwiataSpaceru {
  /** Wysokość terenu w punkcie rzutu, od ±0,00. */
  teren(x: number, z: number): number;
  /** Obrysy, przez które nie da się przejść: dom, słupy, sąsiednie budynki. */
  przeszkody?: PunktRzutu[][];
  /** Powierzchnie nad terenem, na które wchodzi się stopniami nie wyższymi niż `NAJWYZSZY_STOPIEN`. */
  podesty?: Podest[];
  /** Stropy, pod którymi staje się tylko, gdy nad stopami jest co najmniej `NAJNIZSZY_STROP`. */
  stropy?: Strop[];
  /** Obszar, po którym się chodzi, np. Okolica; bez niego chodzi się wszędzie. */
  obszar?: PunktRzutu[];
}

const obrys = (punkty: PunktRzutu[]): Obrys => ({
  punkty,
  min: [Math.min(...punkty.map(([x]) => x)), Math.min(...punkty.map(([, z]) => z))],
  max: [Math.max(...punkty.map(([x]) => x)), Math.max(...punkty.map(([, z]) => z))],
});

export function swiatSpaceru({ teren, przeszkody = [], podesty = [], stropy = [], obszar }: OpisSwiataSpaceru): SwiatSpaceru {
  return {
    teren,
    przeszkody: przeszkody.map(obrys),
    podesty: podesty.map((p) => ({ ...obrys(p.obrys), wierzch: p.wierzch })),
    stropy: stropy.map((s) => ({ ...obrys(s.obrys), spod: s.spod })),
    obszar,
  };
}

/** Czy oglądający stojący w (x, z) dotyka obrysu. */
function dotyka({ punkty, min, max }: Obrys, x: number, z: number): boolean {
  if (x < min[0] - PROMIEN || x > max[0] + PROMIEN || z < min[1] - PROMIEN || z > max[1] + PROMIEN) return false;
  return odlegloscOdWielokata([x, z], punkty) < PROMIEN;
}

/**
 * Stopy w (x, z), gdy oglądający stoi na wysokości `y` (bez `y` dowolnej), albo null, gdy nie da się tam stanąć:
 * poza obszarem, przy przeszkodzie albo przy podeście wyższym o więcej niż `NAJWYZSZY_STOPIEN`.
 * Oglądający stoi na najwyższym podeście, którego dotyka.
 */
function stan(swiat: SwiatSpaceru, x: number, z: number, y = Infinity): Stopy | null {
  if (swiat.obszar && !wWielokacie([x, z], swiat.obszar)) return null;
  if (swiat.przeszkody.some((p) => dotyka(p, x, z))) return null;
  const teren = swiat.teren(x, z);
  let wysokosc = teren;
  for (const p of swiat.podesty) if (p.wierzch > wysokosc && dotyka(p, x, z)) wysokosc = p.wierzch;
  // Stromy teren nie zatrzymuje, tylko krawędź podestu.
  if (wysokosc > teren && wysokosc - y > NAJWYZSZY_STOPIEN + 1e-6) return null;
  if (swiat.stropy.some((s) => s.spod - wysokosc < NAJNIZSZY_STROP && dotyka(s, x, z))) return null;
  return { x, y: wysokosc, z };
}

/** Stopy oglądającego, który zaczyna Spacer w (x, z), albo null, gdy tam nie da się stanąć (w domu, poza Okolicą). */
export function stopyNaStart(swiat: SwiatSpaceru, x: number, z: number): Stopy | null {
  return stan(swiat, x, z);
}

/** Ruch obrócony o kąt `kat` i skrócony do części wzdłuż nowego kierunku. */
const obrocony = ([dx, dz]: [number, number], kat: number): [number, number] => {
  const [sin, cos] = [Math.sin(kat), Math.cos(kat)];
  return [(dx * cos - dz * sin) * cos, (dx * sin + dz * cos) * cos];
};

/**
 * Stopy po kroku o `ruch` [dx, dz] w rzucie. Gdy na drodze jest przeszkoda, oglądający przesuwa się wzdłuż niej
 * (osobno w x albo w z), potem próbuje obejść jej narożnik ukosem (np. ościeżnicę w drzwiach), a gdy i to się nie da, stoi.
 */
export function krok(swiat: SwiatSpaceru, stopy: Stopy, [dx, dz]: [number, number]): Stopy {
  const sproboj = ([x, z]: [number, number]) => (x !== 0 || z !== 0 ? stan(swiat, stopy.x + x, stopy.z + z, stopy.y) : null);
  return (
    sproboj([dx, dz]) ??
    sproboj([dx, 0]) ??
    sproboj([0, dz]) ??
    sproboj(obrocony([dx, dz], Math.PI / 4)) ??
    sproboj(obrocony([dx, dz], -Math.PI / 4)) ??
    stopy
  );
}

/** Kierunek patrzenia: odchylenie w lewo od osi −z i pochylenie w górę od poziomu, w radianach (jak obrót kamery w kolejności YXZ). */
export interface Wzrok {
  odchylenie: number;
  pochylenie: number;
}

/** Ile radianów obraca przeciągnięcie o jeden piksel. */
const CZULOSC = 0.004;
/** Najbardziej strome spojrzenie w górę i w dół, w radianach. */
const NAJWIEKSZE_POCHYLENIE = Math.PI / 2 - 0.05;
/** Wychylenie joysticka (część promienia), poniżej którego oglądający stoi. */
const MARTWA_STREFA = 0.15;

/**
 * Przesunięcie w rzucie o `dlugosc` m przy wzroku odchylonym o `odchylenie`: `naprzod` wzdłuż kierunku patrzenia,
 * `wBok` w prawo od niego (każde od −1 do 1). Ukośnie oglądający idzie tak samo szybko jak prosto.
 */
export function kierunekRuchu(odchylenie: number, naprzod: number, wBok: number, dlugosc: number): [number, number] {
  const [sin, cos] = [Math.sin(odchylenie), Math.cos(odchylenie)];
  const [x, z] = [-sin * naprzod + cos * wBok, -cos * naprzod - sin * wBok];
  const skala = dlugosc / Math.max(1, Math.hypot(x, z));
  return [x * skala, z * skala];
}

/** Wzrok z oka w `miejsce` na `cel`. */
export function wzrokNaCel(miejsce: Punkt3, cel: Punkt3): Wzrok {
  const [x, y, z] = [cel[0] - miejsce[0], cel[1] - miejsce[1], cel[2] - miejsce[2]];
  return { odchylenie: Math.atan2(-x, -z) + 0, pochylenie: Math.atan2(y, Math.hypot(x, z)) };
}

/** Wzrok po przeciągnięciu o (dx, dy) pikseli: widok przesuwa się razem z palcem, jak przy rozglądaniu się w Punktach widokowych. */
export function obrocWzrok({ odchylenie, pochylenie }: Wzrok, dx: number, dy: number): Wzrok {
  return {
    odchylenie: odchylenie + dx * CZULOSC,
    pochylenie: Math.min(NAJWIEKSZE_POCHYLENIE, Math.max(-NAJWIEKSZE_POCHYLENIE, pochylenie + dy * CZULOSC)),
  };
}

/**
 * Ruch z joysticka wychylonego o (dx, dy) pikseli na ekranie (y w dół) przy promieniu `promien`: w górę to naprzód,
 * w prawo to w bok. Wychylenie poza promień liczy się jak pełne, a bardzo małe jak brak ruchu.
 */
export function wychylenieJoysticka(dx: number, dy: number, promien: number): { naprzod: number; wBok: number } {
  const wychylenie = Math.hypot(dx, dy) / promien;
  if (wychylenie < MARTWA_STREFA) return { naprzod: 0, wBok: 0 };
  const skala = 1 / (promien * Math.max(1, wychylenie));
  return { naprzod: -dy * skala, wBok: dx * skala };
}

/** Rzut prostopadłościanu na teren. */
const rzut = ({ od, do: d }: Prostopadloscian): PunktRzutu[] => [
  [od[0], od[2]],
  [d[0], od[2]],
  [d[0], d[2]],
  [od[0], d[2]],
];

/**
 * Dom do chodzenia: ściany zewnętrzne z przejściami, ściany działowe z drzwiami, otwarte skrzydła, komin, meble
 * i słupy zadaszenia jako przeszkody; podłoga parteru, schody, schodek przed wejściem i tarasy jako powierzchnie,
 * na które się wchodzi; strop nad parterem.
 */
export function opisDomu(p: Parametry, b: Bryla, wnetrza: Parter = parter(p, b)): Required<Pick<OpisSwiataSpaceru, "przeszkody" | "podesty" | "stropy">> {
  const [dx, dz] = [p.obrys.dlugosc / 2, p.obrys.szerokosc / 2];
  const dom: PunktRzutu[] = [
    [-dx, -dz],
    [dx, -dz],
    [dx, dz],
    [-dx, dz],
  ];
  const naWierzchu = (s: Prostopadloscian): Podest => ({ obrys: rzut(s), wierzch: s.do[1] });
  return {
    przeszkody: [
      ...wnetrza.scianyWRzucie,
      ...wnetrza.skrzydla.map(rzut),
      rzut(b.komin),
      ...wnetrza.meble.map((m) => m.obrys),
      ...b.tarasy.flatMap((t) => (t.zadaszenie?.slupy ?? []).map(rzut)),
    ],
    podesty: [
      { obrys: dom, wierzch: 0 },
      ...wnetrza.schody,
      ...wnetrza.przedWejsciem.map(naWierzchu),
      ...b.tarasy.flatMap((t) => [t.podest, ...t.stopnie].map(naWierzchu)),
    ],
    stropy: [{ obrys: dom, spod: p.parter.wysokoscWSwietle }],
  };
}
