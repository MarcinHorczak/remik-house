import type { Punkt3 } from "./bryla";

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
