import type { Bryla, Prostopadloscian, Punkt3 } from "./bryla";
import type { SkrzydloDrzwi } from "./drzwi";
import { odlegloscOdWielokata, wWielokacie } from "./okolica";
import type { Parametry } from "./parametry";
import { parter, type Parter } from "./parter";
import { poddasze, type Poddasze } from "./poddasze";
import type { PunktRzutu } from "./tarasy";
import type { Wystroj } from "./wystroj";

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
export const PROMIEN = 0.3;
/** Najwyższy stopień, na który się wchodzi; wyżej jest już krawędź, np. podestu tarasu 30 cm nad terenem. */
export const NAJWYZSZY_STOPIEN = 0.2;
/** Najniższy strop nad stopami, pod którym się staje: oczy z zapasem na bliską płaszczyznę kamery. */
export const NAJNIZSZY_STROP = WYSOKOSC_OCZU + 0.25;
/** Najniższy skos nad stopami w zasięgu oglądającego; w środku, przy oczach, skos 45° jest wtedy wyżej o `PROMIEN`. */
export const NAJNIZSZY_SKOS = 1.6;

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

/** Skos nad głową, np. połać dachu nad poddaszem: obrys w rzucie i spód `spod[0] + spod[1]·x + spod[2]·z` od ±0,00. */
export interface Skos {
  obrys: PunktRzutu[];
  spod: [y: number, naX: number, naZ: number];
}

/**
 * Przeszkoda w rzucie. Z `dol` i `gora` (od ±0,00) zatrzymuje tylko tego, komu zastępuje drogę: nie jest niższa niż
 * stopień, na który się wchodzi, i nie jest wyżej niż strop, pod którym się przechodzi. Bez nich zatrzymuje każdego.
 */
export type Przeszkoda = PunktRzutu[] | { obrys: PunktRzutu[]; dol: number; gora: number };

export interface SwiatSpaceru {
  teren(x: number, z: number): number;
  przeszkody: (Obrys & { dol: number; gora: number })[];
  podesty: (Obrys & { wierzch: number })[];
  stropy: (Obrys & { spod: number })[];
  skosy: (Obrys & { spod: Skos["spod"] })[];
  ruchome: () => Przeszkoda[];
  obszar?: PunktRzutu[];
}

export interface OpisSwiataSpaceru {
  /** Wysokość terenu w punkcie rzutu, od ±0,00. */
  teren(x: number, z: number): number;
  /** Obrysy, przez które nie da się przejść: dom, słupy, sąsiednie budynki. */
  przeszkody?: Przeszkoda[];
  /** Powierzchnie nad terenem, na które wchodzi się stopniami nie wyższymi niż `NAJWYZSZY_STOPIEN`. */
  podesty?: Podest[];
  /** Stropy, pod którymi staje się tylko, gdy nad stopami jest co najmniej `NAJNIZSZY_STROP`. */
  stropy?: Strop[];
  /** Skosy, pod którymi staje się tylko tam, gdzie w zasięgu oglądającego są co najmniej `NAJNIZSZY_SKOS` nad stopami. */
  skosy?: Skos[];
  /** Obszar, po którym się chodzi, np. Okolica; bez niego chodzi się wszędzie. */
  obszar?: PunktRzutu[];
  /** Przeszkody, które się ruszają, np. skrzydła drzwi: w każdym kroku w obecnym położeniu. */
  ruchome?: () => Przeszkoda[];
}

const obrys = (punkty: PunktRzutu[]): Obrys => ({
  punkty,
  min: [Math.min(...punkty.map(([x]) => x)), Math.min(...punkty.map(([, z]) => z))],
  max: [Math.max(...punkty.map(([x]) => x)), Math.max(...punkty.map(([, z]) => z))],
});

const przeszkoda = (p: Przeszkoda) =>
  Array.isArray(p) ? { ...obrys(p), dol: -Infinity, gora: Infinity } : { ...obrys(p.obrys), dol: p.dol, gora: p.gora };

export function swiatSpaceru({ teren, przeszkody = [], podesty = [], stropy = [], skosy = [], obszar, ruchome = () => [] }: OpisSwiataSpaceru): SwiatSpaceru {
  return {
    teren,
    przeszkody: przeszkody.map(przeszkoda),
    ruchome,
    podesty: podesty.map((p) => ({ ...obrys(p.obrys), wierzch: p.wierzch })),
    stropy: stropy.map((s) => ({ ...obrys(s.obrys), spod: s.spod })),
    skosy: skosy.map((s) => ({ ...obrys(s.obrys), spod: s.spod })),
    obszar,
  };
}

/** Czy oglądający stojący w (x, z) dotyka obrysu. */
function dotyka({ punkty, min, max }: Obrys, x: number, z: number): boolean {
  if (x < min[0] - PROMIEN || x > max[0] + PROMIEN || z < min[1] - PROMIEN || z > max[1] + PROMIEN) return false;
  return odlegloscOdWielokata([x, z], punkty) < PROMIEN;
}

/**
 * Stopy w (x, z), gdy oglądający stoi na wysokości `y` (bez `y` na terenie, na który wchodzi się z góry), albo null,
 * gdy nie da się tam stanąć: poza obszarem, przy przeszkodzie, przy podeście wyższym o więcej niż `NAJWYZSZY_STOPIEN`
 * albo pod za niskim stropem czy skosem. Oglądający stoi na najwyższym podeście, którego dotyka, poza podestami
 * nad głową (np. podłogą poddasza nad parterem).
 */
function stan(swiat: SwiatSpaceru, x: number, z: number, y?: number, zRuchomymi = true): Stopy | null {
  if (swiat.obszar && !wWielokacie([x, z], swiat.obszar)) return null;
  const teren = swiat.teren(x, z);
  const nadGlowa = (y ?? teren) + NAJNIZSZY_STROP;
  let wysokosc = teren;
  for (const p of swiat.podesty) if (p.wierzch > wysokosc && p.wierzch < nadGlowa && dotyka(p, x, z)) wysokosc = p.wierzch;
  // Stromy teren nie zatrzymuje, tylko krawędź podestu.
  if (y !== undefined && wysokosc > teren && wysokosc - y > NAJWYZSZY_STOPIEN + 1e-6) return null;
  const [stopien, glowa] = [wysokosc + NAJWYZSZY_STOPIEN, wysokosc + NAJNIZSZY_STROP];
  const zastepuje = (p: Obrys & { dol: number; gora: number }) => p.gora > stopien && p.dol < glowa && dotyka(p, x, z);
  if (swiat.przeszkody.some(zastepuje)) return null;
  if (zRuchomymi && swiat.ruchome().map(przeszkoda).some(zastepuje)) return null;
  if (swiat.stropy.some((s) => s.spod > wysokosc && s.spod - wysokosc < NAJNIZSZY_STROP && dotyka(s, x, z))) return null;
  for (const s of swiat.skosy) {
    const [y0, nx, nz] = s.spod;
    const spod = y0 + nx * x + nz * z;
    if (spod > wysokosc && spod - PROMIEN * Math.hypot(nx, nz) - wysokosc < NAJNIZSZY_SKOS && dotyka(s, x, z)) return null;
  }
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
  // Kogo zahaczyła ruszająca się przeszkoda (np. skrzydło drzwi w trakcie ruchu), ten może z niej zejść.
  const zRuchomymi = stan(swiat, stopy.x, stopy.z, stopy.y) !== null;
  const sproboj = ([x, z]: [number, number]) => (x !== 0 || z !== 0 ? stan(swiat, stopy.x + x, stopy.z + z, stopy.y, zRuchomymi) : null);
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
 * Dom do chodzenia: ściany zewnętrzne z przejściami, ściany działowe z drzwiami, komin, meble,
 * ścianka i barierka przy schodach oraz słupy zadaszenia jako przeszkody; podłogi parteru i poddasza, schody, schodek
 * przed wejściem i tarasy jako powierzchnie, na które się wchodzi; strop nad parterem i skosy poddasza; skrzydła drzwi.
 */
export function opisDomu(
  p: Parametry,
  b: Bryla,
  wnetrza: Parter = parter(p, b),
  gora: Poddasze = poddasze(p, b),
  wystrojDomu: Wystroj = { parter: [], poddasze: [] },
): Required<Pick<OpisSwiataSpaceru, "przeszkody" | "podesty" | "stropy" | "skosy">> & { drzwi: SkrzydloDrzwi[] } {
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
      ...gora.scianyWRzucie,
      rzut(b.komin),
      ...b.tarasy.flatMap((t) => (t.zadaszenie?.slupy ?? []).map(rzut)),
      ...[...wystrojDomu.parter, ...wystrojDomu.poddasze].flatMap((e) => (e.przeszkoda ? [e.przeszkoda] : [])),
    ],
    podesty: [
      { obrys: dom, wierzch: 0 },
      ...wnetrza.schody,
      ...gora.podloga.map((s) => ({ obrys: rzut(s), wierzch: gora.poziom })),
      ...wnetrza.przedWejsciem.map(naWierzchu),
      ...b.tarasy.flatMap((t) => [t.podest, ...t.stopnie].map(naWierzchu)),
    ],
    stropy: wnetrza.strop.map((s) => ({ obrys: rzut(s), spod: s.od[1] })),
    skosy: gora.skosy,
    // Skrzydła drzwi zasłaniają przejście tam, gdzie akurat stoją: dodaje je świat Spaceru jako przeszkody ruchome.
    drzwi: [...wnetrza.drzwi, ...gora.drzwi],
  };
}

/**
 * Kierunek chodu z wciśniętych klawiszy (`KeyboardEvent.code`: W, S, A, D albo strzałki) i wychylenia joysticka;
 * `szybko`, gdy wciśnięty jest Shift.
 */
export function chodZKlawiszy(wcisniete: ReadonlySet<string>, wychylenie: { naprzod: number; wBok: number }) {
  const klawisz = (...kody: string[]) => (kody.some((k) => wcisniete.has(k)) ? 1 : 0);
  return {
    naprzod: klawisz("KeyW", "ArrowUp") - klawisz("KeyS", "ArrowDown") + wychylenie.naprzod,
    wBok: klawisz("KeyD", "ArrowRight") - klawisz("KeyA", "ArrowLeft") + wychylenie.wBok,
    szybko: wcisniete.has("ShiftLeft") || wcisniete.has("ShiftRight"),
  };
}
