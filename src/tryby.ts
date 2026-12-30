import type { Punkt3 } from "./bryla";
import type { Sciana } from "./parametry";
import type { Ujecie } from "./widok";

/** Tryb oglądania Modelu. */
export type Tryb = "orbita" | "spacer";

/** Tryby w kolejności przełącznika, z nazwami na ekranie. */
export const TRYBY: readonly { tryb: Tryb; nazwa: string }[] = [
  { tryb: "orbita", nazwa: "Orbita" },
  { tryb: "spacer", nazwa: "Spacer" },
];

/** Ustawienia OrbitControls w Orbicie; w Spacerze kamera chodzi po terenie (zobacz spacer.ts). */
export interface Sterowanie {
  enableZoom: boolean;
  enablePan: boolean;
  rotateSpeed: number;
  minDistance: number;
  maxDistance: number;
  minPolarAngle: number;
  maxPolarAngle: number;
}

/** Punkt, wokół którego obraca się Orbita: środek obrysu domu, mniej więcej w połowie jego wysokości. */
export const SRODEK_DOMU: Punkt3 = [0, 3, 0];

/** Najmniejszy kąt, o jaki kamera w Orbicie patrzy w dół na cel, w radianach; trochę większy niż zapas w maxPolarAngle. */
const W_DOL_NA_CEL = 0.03;

/** Orbita obraca, przybliża i przesuwa kamerę wokół celu, ale nie schodzi pod jego horyzont. */
export const STEROWANIE_ORBITY: Sterowanie = {
  enableZoom: true,
  enablePan: true,
  rotateSpeed: 1,
  minDistance: 3,
  maxDistance: 500,
  minPolarAngle: 0,
  maxPolarAngle: Math.PI / 2 - 0.02,
};

/**
 * Cel Orbity po powrocie ze Spaceru z okiem w `miejsce`: środek domu, a gdy oko jest niżej, punkt nad środkiem obrysu
 * tak nisko, żeby kamera patrzyła na niego lekko w dół. Inaczej Orbita, która nie schodzi pod horyzont celu,
 * podniosłaby kamerę skokiem zaraz po przylocie.
 */
export function celOrbity(miejsce: Punkt3): Punkt3 {
  const wPoziomie = Math.hypot(miejsce[0] - SRODEK_DOMU[0], miejsce[2] - SRODEK_DOMU[2]);
  return [SRODEK_DOMU[0], Math.min(SRODEK_DOMU[1], miejsce[1] - wPoziomie * Math.tan(W_DOL_NA_CEL)), SRODEK_DOMU[2]];
}

/** Pionowy kąt widzenia Orbity w stopniach i najmniejszy poziomy na wąskim ekranie. */
const ORBITA = { pionowe: 45, najmniejszePoziome: 55 };
/** Poziomy kąt widzenia Spaceru w stopniach, wewnątrz i na zewnątrz, na każdym ekranie. */
const SPACER_POZIOME = 80;

const pionoweZPoziomego = (poziome: number, proporcja: number) =>
  (2 * Math.atan(Math.tan((poziome * Math.PI) / 360) / proporcja) * 180) / Math.PI;

/**
 * Pionowy kąt widzenia kamery w stopniach przy ekranie o proporcji `proporcja` (szerokość / wysokość).
 * W Spacerze w poziomie widać zawsze ok. 80°, więc w małym pomieszczeniu prawie cały pokój. W Orbicie kąt pionowy
 * jest stały, a na wąskim, pionowym ekranie rośnie, żeby w poziomie widać było co najmniej tyle co na komputerze.
 */
export function poleWidzenia(tryb: Tryb, proporcja: number): number {
  if (tryb === "spacer") return pionoweZPoziomego(SPACER_POZIOME, proporcja);
  return Math.max(ORBITA.pionowe, pionoweZPoziomego(ORBITA.najmniejszePoziome, proporcja));
}

/** Przekrój w Orbicie: cały dom albo dom bez dachu albo bez dachu i poddasza. */
export type Przekroj = "calosc" | "poddasze" | "parter";

/** Przekroje w kolejności przełącznika, z nazwami na ekranie. */
export const PRZEKROJE: readonly { przekroj: Przekroj; nazwa: string }[] = [
  { przekroj: "calosc", nazwa: "Całość" },
  { przekroj: "poddasze", nazwa: "Poddasze" },
  { przekroj: "parter", nazwa: "Parter" },
];

/**
 * Co zdejmuje Przekrój: dach (z obiciem skosów, krokwiami i jętkami), poddasze (z podłogą i stropem nad parterem)
 * oraz wszystko w domu `ponad` danym poziomem, np. szczyty i ścianki kolankowe nad podłogą poddasza `poziomPoddasza`.
 */
export function zdjete(przekroj: Przekroj, poziomPoddasza: number): { dach: boolean; poddasze: boolean; ponad: number } {
  return {
    dach: przekroj !== "calosc",
    poddasze: przekroj === "parter",
    ponad: przekroj === "parter" ? poziomPoddasza : Infinity,
  };
}

/** Poziomy kierunek (x, z) od środka domu do każdej ściany zewnętrznej: północ to −z, wschód to +x. */
const DO_SCIANY: Record<Sciana, [number, number]> = {
  polnocna: [0, -1],
  poludniowa: [0, 1],
  zachodnia: [-1, 0],
  wschodnia: [1, 0],
};

/**
 * Ile razy połowa obrysu jest mniejsza od połowy kadru w Widoku z góry. Zapas obejmuje okap i ściany kondygnacji,
 * których wierzch jest bliżej kamery niż podłoga, więc na ekranie wychodzi szerzej.
 */
const ZAPAS_KADRU = 1.3;
/**
 * Odchylenie kamery od pionu w Widoku z góry, w radianach: na oko zero, ale wyznacza, która strona domu jest u dołu
 * ekranu. Kamera dokładnie w pionie nad celem nie ma kierunku, a Orbita i tak trzyma ją odrobinę od bieguna.
 */
const OD_PIONU = 0.001;

/**
 * Widok z góry: kamera nad środkiem domu patrzy pionowo w dół na podłogę kondygnacji na wysokości `podloga`,
 * z wejściem w ścianie `wejscie` u dołu ekranu. Jest tak wysoko, żeby obrys mieścił się w kadrze o proporcji `proporcja`
 * przy polu widzenia Orbity.
 */
export function ujecieZGory({
  obrys,
  wejscie,
  podloga,
  proporcja,
}: {
  obrys: { dlugosc: number; szerokosc: number };
  wejscie: Sciana;
  podloga: number;
  proporcja: number;
}): Ujecie {
  const [x, z] = DO_SCIANY[wejscie];
  // Od wejścia ku górze ekranu biegnie oś x, gdy wejście jest w szczycie, a oś z, gdy w ścianie podłużnej.
  const [wPionie, wPoziomie] = x === 0 ? [obrys.szerokosc, obrys.dlugosc] : [obrys.dlugosc, obrys.szerokosc];
  const tangens = Math.tan((poleWidzenia("orbita", proporcja) * Math.PI) / 360);
  const wysokosc = (ZAPAS_KADRU / 2) * Math.max(wPionie / tangens, wPoziomie / (tangens * proporcja));
  // Kamera odsunięta odrobinę w stronę wejścia patrzy od niego, więc wejście ląduje u dołu ekranu.
  const odsuniecie = wysokosc * Math.tan(OD_PIONU);
  return { miejsce: [x * odsuniecie, podloga + wysokosc, z * odsuniecie], cel: [0, podloga, 0] };
}

/** Przekrój po przejściu do Widoku z góry: z góry „Całość” to sam dach, więc zdejmuje się go, żeby widać było poddasze. */
export function przekrojZGory(p: Przekroj): Przekroj {
  return p === "calosc" ? "poddasze" : p;
}
